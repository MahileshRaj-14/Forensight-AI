import { ImapFlow } from 'imapflow';
import { simpleParser, AddressObject } from 'mailparser';
import { createClient } from '@supabase/supabase-js';
import { createHighRiskAlert } from './alertService';

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_KEY || ''
);

const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Prevent any stray ECONNRESET / uncaught IMAP errors from killing the Node process.
// ImapFlow can emit 'error' events outside of promise chains on abrupt TLS drops.
process.on('uncaughtException', (err: any) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'ECONNREFUSED' || err?.syscall === 'read') {
        console.warn('[ImapWorker] Suppressed network error (will reconnect):', err.message);
    } else {
        // Re-throw anything that isn't a known transient network error
        console.error('[Server] Uncaught exception:', err);
        process.exit(1);
    }
});

interface MailConnection {
    id: string;
    label: string;
    imap_host: string;
    imap_port: number;
    username: string;
    password: string;
    use_tls: boolean;
    folder: string;
    poll_interval_seconds: number;
    last_uid: number | null;
}

// Active workers: each entry holds a stop-flag so we can signal teardown
const activeWorkers = new Map<string, { stop: () => void }>();

function getAddressText(addr: AddressObject | AddressObject[] | undefined): string {
    if (!addr) return '';
    const a = Array.isArray(addr) ? addr[0] : addr;
    return a?.text ?? a?.value?.[0]?.address ?? '';
}

async function processEmail(
    rawEmail: Buffer | string,
    connectionId: string,
    username: string
): Promise<void> {
    try {
        const parsed = await simpleParser(rawEmail);

        const sender = getAddressText(parsed.from) || username;
        const receiver = getAddressText(parsed.to) || '';
        const subject = parsed.subject || '(no subject)';
        const body = parsed.text || parsed.html || '';
        const rawContent = rawEmail.toString();
        const sentAt = parsed.date?.toISOString() || new Date().toISOString();

        // Save email to Supabase
        const { data: emailData, error: emailError } = await supabase
            .from('emails')
            .insert([{
                sender,
                receiver,
                subject,
                body,
                raw_content: rawContent,
                sent_at: sentAt,
                source: 'imap',
                mail_connection_id: connectionId
            }])
            .select()
            .single();

        if (emailError || !emailData) {
            console.error('[ImapWorker] Failed to save email:', emailError?.message);
            return;
        }

        // Call AI service for analysis
        let aiResponse: any = { error: 'AI analysis failed', risk_score: 0, risk_level: 'Low' };
        try {
            const response = await fetch(`${aiServiceUrl}/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: body, metadata: { sender, subject } })
            });
            if (response.ok) {
                aiResponse = await response.json();
            }
        } catch (aiError) {
            console.error('[ImapWorker] AI service error:', aiError);
        }

        // Save analysis results
        if (!aiResponse.error) {
            const { error: analysisError } = await supabase
                .from('analysis_results')
                .insert([{
                    email_id: emailData.id,
                    risk_score: aiResponse.risk_score,
                    risk_level: aiResponse.risk_level,
                    entities: aiResponse.entities,
                    topics: aiResponse.llm_analysis ? { llm_summary: aiResponse.llm_analysis } : {},
                    summary: typeof aiResponse.llm_analysis === 'string'
                        ? aiResponse.llm_analysis
                        : JSON.stringify(aiResponse.llm_analysis),
                    keyword_scores: aiResponse.keyword_scores || {}
                }]);

            if (analysisError) {
                console.error('[ImapWorker] Failed to save analysis:', analysisError.message);
            }

            // Auto-alert if HIGH risk
            const level = (aiResponse.risk_level || '').toLowerCase();
            if (level === 'high') {
                await createHighRiskAlert(
                    emailData.id,
                    subject,
                    sender,
                    aiResponse.risk_score
                );
            }
        }

        console.log(`[ImapWorker] ✅ Processed: "${subject}" from ${sender} — Risk: ${aiResponse.risk_level}`);

    } catch (err) {
        console.error('[ImapWorker] Error processing email:', err);
    }
}

/**
 * Fetch all unseen emails since last_uid and process them in parallel.
 * Returns the highest UID seen (or null if none).
 */
async function fetchUnseen(client: ImapFlow, conn: MailConnection): Promise<number | null> {
    const searchCriteria: any = conn.last_uid
        ? { seen: false, uid: `${conn.last_uid + 1}:*` }
        : { seen: false };

    const messages = client.fetch(searchCriteria, { source: true, uid: true });

    const tasks: Array<{ uid: number; raw: Buffer }> = [];

    for await (const msg of messages) {
        if (!msg.source) continue;
        tasks.push({ uid: Number(msg.uid), raw: msg.source });
    }

    if (tasks.length === 0) return null;

    // Process all new emails in parallel — much faster than sequential awaiting
    await Promise.all(tasks.map(t => processEmail(t.raw, conn.id, conn.username)));

    return Math.max(...tasks.map(t => t.uid));
}

/**
 * Main worker using IMAP IDLE (push-based).
 * The connection stays open; the server notifies us immediately when
 * a new message arrives, so there is no fixed polling delay.
 */
async function runIdleWorker(conn: MailConnection, isStopped: () => boolean): Promise<void> {
    // Fallback poll interval in ms — only used when IDLE is interrupted
    const FALLBACK_POLL_MS = Math.min(conn.poll_interval_seconds * 1000, 10_000);

    let retryDelay = FALLBACK_POLL_MS;

    while (!isStopped()) {
        const client = new ImapFlow({
            host: conn.imap_host,
            port: conn.imap_port,
            secure: conn.use_tls,
            auth: { user: conn.username, pass: conn.password },
            logger: false,
            tls: { rejectUnauthorized: false }
        });

        // Prevent stray ECONNRESET from becoming an unhandled rejection
        client.on('error', (err: any) => {
            console.warn(`[ImapWorker] Transport error for "${conn.label}" (will reconnect):`, err.message);
        });

        try {
            await client.connect();
            console.log(`[ImapWorker] 🔗 IDLE connected for "${conn.label}"`);

            // Re-fetch latest conn data to get updated last_uid
            const { data: fresh } = await supabase
                .from('mail_connections')
                .select('*')
                .eq('id', conn.id)
                .single();

            if (!fresh || !fresh.is_active) {
                await client.logout();
                break;
            }

            const currentConn: MailConnection = fresh as MailConnection;

            const lock = await client.getMailboxLock(currentConn.folder);
            try {
                // Immediately process any missed emails since last sync
                const latestUid = await fetchUnseen(client, currentConn);
                let lastUid = latestUid ?? currentConn.last_uid;

                if (latestUid && latestUid !== currentConn.last_uid) {
                    await supabase
                        .from('mail_connections')
                        .update({ last_uid: latestUid, last_synced_at: new Date().toISOString() })
                        .eq('id', conn.id);
                } else {
                    await supabase
                        .from('mail_connections')
                        .update({ last_synced_at: new Date().toISOString() })
                        .eq('id', conn.id);
                }

                // Listen for server push notifications (EXISTS = new mail)
                client.on('exists', async (data: any) => {
                    if (isStopped()) return;
                    try {
                        // Brief delay to let server finish delivering the message
                        await new Promise(r => setTimeout(r, 300));

                        const { data: connNow } = await supabase
                            .from('mail_connections')
                            .select('*')
                            .eq('id', conn.id)
                            .single();

                        if (!connNow) return;
                        const newUid = await fetchUnseen(client, { ...connNow, last_uid: lastUid } as MailConnection);

                        if (newUid && (!lastUid || newUid > lastUid)) {
                            lastUid = newUid;
                            await supabase
                                .from('mail_connections')
                                .update({ last_uid: newUid, last_synced_at: new Date().toISOString() })
                                .eq('id', conn.id);
                        }
                    } catch (e) {
                        console.error('[ImapWorker] EXISTS handler error:', e);
                    }
                });

                // Enter IDLE — this blocks until the server sends a notification
                // or the IDLE times out (typically 29 minutes). We loop to re-IDLE.
                while (!isStopped()) {
                    try {
                        await client.idle();
                    } catch {
                        // IDLE dropped — re-enter after short pause
                        if (!isStopped()) await new Promise(r => setTimeout(r, 1000));
                    }
                }

            } finally {
                lock.release();
            }

            await client.logout();

        } catch (err: any) {
            console.warn(`[ImapWorker] Connection error for "${conn.label}" (code: ${err.code ?? 'N/A'}): ${err.message}`);
            if (!isStopped()) {
                // Exponential backoff: 5s → 10s → 20s … max 60s
                await new Promise(r => setTimeout(r, retryDelay));
                retryDelay = Math.min(retryDelay * 2, 60_000);
            }
        } finally {
            // Reset backoff on a clean run
            retryDelay = FALLBACK_POLL_MS;
        }
    }

    console.log(`[ImapWorker] Worker stopped for "${conn.label}"`);
}

export async function startWorker(conn: MailConnection): Promise<void> {
    if (activeWorkers.has(conn.id)) {
        console.log(`[ImapWorker] Worker already running for "${conn.label}"`);
        return;
    }

    console.log(`[ImapWorker] 🚀 Starting IDLE worker for "${conn.label}"`);

    let stopped = false;
    const stop = () => { stopped = true; };

    activeWorkers.set(conn.id, { stop });

    // Run in background — do not await
    runIdleWorker(conn, () => stopped).catch(err =>
        console.error(`[ImapWorker] Unhandled error in worker "${conn.label}":`, err)
    );
}

export function stopWorker(connectionId: string): void {
    const worker = activeWorkers.get(connectionId);
    if (worker) {
        worker.stop();
        activeWorkers.delete(connectionId);
        console.log(`[ImapWorker] Signalled stop for connection ${connectionId}`);
    }
}

export function stopAllWorkers(): void {
    for (const [id, worker] of activeWorkers) {
        worker.stop();
        console.log(`[ImapWorker] Signalled stop for worker ${id}`);
    }
    activeWorkers.clear();
}

export async function startAllActiveWorkers(): Promise<void> {
    const { data: connections, error } = await supabase
        .from('mail_connections')
        .select('*')
        .eq('is_active', true);

    if (error) {
        console.error('[ImapWorker] Failed to load connections:', error.message);
        return;
    }

    if (!connections || connections.length === 0) {
        console.log('[ImapWorker] No active connections found on startup.');
        return;
    }

    for (const conn of connections) {
        await startWorker(conn as MailConnection);
    }
}

export function getActiveWorkerIds(): string[] {
    return Array.from(activeWorkers.keys());
}
