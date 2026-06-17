import { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { ImapFlow } from 'imapflow';
import { startWorker, stopWorker, getActiveWorkerIds } from '../services/imapWorker';

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_KEY || ''
);

// Add new IMAP connection
export const addConnection = async (req: Request, res: Response) => {
    try {
        const {
            label,
            imap_host,
            imap_port = 993,
            username,
            password,
            use_tls = true,
            folder = 'INBOX',
            poll_interval_seconds = 15
        } = req.body;

        if (!label || !imap_host || !username || !password) {
            return res.status(400).json({ error: 'label, imap_host, username, and password are required' });
        }

        const { data, error } = await supabase
            .from('mail_connections')
            .insert([{ label, imap_host, imap_port, username, password, use_tls, folder, poll_interval_seconds, is_active: false }])
            .select()
            .single();

        if (error) {
            console.error('[MailConfig] Insert error:', error.message);
            return res.status(500).json({ error: 'Failed to save connection' });
        }

        res.status(201).json({ success: true, connection: sanitize(data) });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// List all connections
export const listConnections = async (req: Request, res: Response) => {
    try {
        const { data, error } = await supabase
            .from('mail_connections')
            .select('id, label, imap_host, imap_port, username, use_tls, folder, poll_interval_seconds, is_active, last_synced_at, created_at')
            .order('created_at', { ascending: false });

        if (error) return res.status(500).json({ error: 'Failed to list connections' });

        const activeIds = getActiveWorkerIds();
        const result = (data || []).map(c => ({
            ...c,
            worker_running: activeIds.includes(c.id)
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Delete a connection
export const deleteConnection = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        stopWorker(id);

        const { error } = await supabase
            .from('mail_connections')
            .delete()
            .eq('id', id);

        if (error) return res.status(500).json({ error: 'Failed to delete connection' });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Test IMAP connectivity (does NOT save)
export const testConnection = async (req: Request, res: Response) => {
    const { imap_host, imap_port = 993, username, password, use_tls = true } = req.body;

    if (!imap_host || !username || !password) {
        return res.status(400).json({ error: 'imap_host, username, and password are required' });
    }

    const client = new ImapFlow({
        host: imap_host,
        port: imap_port,
        secure: use_tls,
        auth: { user: username, pass: password },
        logger: false
    });

    try {
        await client.connect();
        await client.logout();
        res.json({ success: true, message: 'Connection successful' });
    } catch (err: any) {
        res.status(400).json({ success: false, message: err.message || 'Connection failed' });
    }
};

// Toggle monitoring on/off for a connection
export const toggleConnection = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const { data: conn, error } = await supabase
            .from('mail_connections')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !conn) return res.status(404).json({ error: 'Connection not found' });

        const newActive = !conn.is_active;

        await supabase
            .from('mail_connections')
            .update({ is_active: newActive })
            .eq('id', id);

        if (newActive) {
            await startWorker({ ...conn, is_active: true });
        } else {
            stopWorker(id);
        }

        res.json({ success: true, is_active: newActive });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Update connection settings
export const updateConnection = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const { data, error } = await supabase
            .from('mail_connections')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) return res.status(500).json({ error: 'Failed to update connection' });
        res.json({ success: true, connection: sanitize(data) });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Strip password from responses
function sanitize(conn: any) {
    const { password, ...safe } = conn;
    return safe;
}
