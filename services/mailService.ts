const MAIL_API = '/api/mail';

export interface MailConnectionPayload {
    label: string;
    imap_host: string;
    imap_port: number;
    username: string;
    password: string;
    use_tls: boolean;
    folder: string;
    poll_interval_seconds: number;
}

export const testMailConnection = async (payload: Pick<MailConnectionPayload, 'imap_host' | 'imap_port' | 'username' | 'password' | 'use_tls'>): Promise<{ success: boolean; message: string }> => {
    const res = await fetch(`${MAIL_API}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return res.json();
};

export const addMailConnection = async (payload: MailConnectionPayload): Promise<any> => {
    const res = await fetch(`${MAIL_API}/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

export const getMailConnections = async (): Promise<any[]> => {
    const res = await fetch(`${MAIL_API}/connections`);
    if (!res.ok) return [];
    return res.json();
};

export const toggleMailConnection = async (id: string): Promise<{ success: boolean; is_active: boolean }> => {
    const res = await fetch(`${MAIL_API}/connections/${id}/toggle`, { method: 'POST' });
    return res.json();
};

export const deleteMailConnection = async (id: string): Promise<void> => {
    await fetch(`${MAIL_API}/connections/${id}`, { method: 'DELETE' });
};
