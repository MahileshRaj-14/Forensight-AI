import React, { useState, useEffect } from 'react';
import {
    Wifi, WifiOff, Plus, Trash2, Play, Square, CheckCircle, XCircle,
    Loader2, Mail, Settings, Clock, RefreshCw
} from 'lucide-react';
import {
    testMailConnection,
    addMailConnection,
    getMailConnections,
    toggleMailConnection,
    deleteMailConnection,
    MailConnectionPayload
} from '../services/mailService';
import { MailConnection } from '../types';

const PROVIDERS = [
    { name: 'Gmail', host: 'imap.gmail.com', port: 993, tls: true },
    { name: 'Outlook / Hotmail', host: 'outlook.office365.com', port: 993, tls: true },
    { name: 'Yahoo Mail', host: 'imap.mail.yahoo.com', port: 993, tls: true },
    { name: 'Custom / Corporate', host: '', port: 993, tls: true },
];

const DEFAULT_FORM: MailConnectionPayload = {
    label: '',
    imap_host: 'imap.gmail.com',
    imap_port: 993,
    username: '',
    password: '',
    use_tls: true,
    folder: 'INBOX',
    poll_interval_seconds: 15
};

export const MonitoringSettings: React.FC = () => {
    const [connections, setConnections] = useState<MailConnection[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState<MailConnectionPayload>(DEFAULT_FORM);
    const [selectedProvider, setSelectedProvider] = useState(0);
    const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
    const [testMessage, setTestMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const loadConnections = async () => {
        setLoading(true);
        const data = await getMailConnections();
        setConnections(data);
        setLoading(false);
    };

    useEffect(() => { loadConnections(); }, []);

    const handleProviderSelect = (idx: number) => {
        setSelectedProvider(idx);
        const p = PROVIDERS[idx];
        setForm(prev => ({
            ...prev,
            imap_host: p.host,
            imap_port: p.port,
            use_tls: p.tls,
            label: prev.label || p.name
        }));
        setTestStatus('idle');
    };

    const handleTest = async () => {
        setTestStatus('testing');
        setTestMessage('');
        const result = await testMailConnection({
            imap_host: form.imap_host,
            imap_port: form.imap_port,
            username: form.username,
            password: form.password,
            use_tls: form.use_tls
        });
        setTestStatus(result.success ? 'ok' : 'fail');
        setTestMessage(result.message);
    };

    const handleSave = async () => {
        if (!form.username || !form.password || !form.imap_host) {
            alert('Please fill in all required fields.');
            return;
        }
        setSaving(true);
        try {
            await addMailConnection(form);
            setShowForm(false);
            setForm(DEFAULT_FORM);
            setTestStatus('idle');
            await loadConnections();
        } catch (e: any) {
            alert('Failed to save: ' + e.message);
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = async (id: string) => {
        setTogglingId(id);
        const result = await toggleMailConnection(id);
        setConnections(prev =>
            prev.map(c => c.id === id ? { ...c, is_active: result.is_active, worker_running: result.is_active } : c)
        );
        setTogglingId(null);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Remove this mail connection?')) return;
        await deleteMailConnection(id);
        setConnections(prev => prev.filter(c => c.id !== id));
    };

    return (
        <div className="space-y-6 animate-fade-in">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-cyan-500" />
                        Email Monitoring
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Connect your Gmail account to monitor emails in real-time
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={loadConnections}
                        className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => { setShowForm(!showForm); setTestStatus('idle'); }}
                        className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-cyan-900/20"
                    >
                        <Plus className="w-4 h-4" />
                        Add Connection
                    </button>
                </div>
            </div>

            {/* Add Connection Form */}
            {showForm && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-cyan-500" />
                        New IMAP Connection
                    </h3>

                    {/* Provider Presets */}
                    <div className="mb-5">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Email Provider</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {PROVIDERS.map((p, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleProviderSelect(i)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${selectedProvider === i
                                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500'
                                        }`}
                                >
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Label */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Connection Label</label>
                            <input
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                                placeholder="e.g. My Gmail"
                                value={form.label}
                                onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                            />
                        </div>

                        {/* IMAP Host */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">IMAP Host</label>
                            <input
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                                placeholder="imap.gmail.com"
                                value={form.imap_host}
                                onChange={e => setForm(f => ({ ...f, imap_host: e.target.value }))}
                            />
                        </div>

                        {/* Email */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Email Address</label>
                            <input
                                type="email"
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                                placeholder="you@gmail.com"
                                value={form.username}
                                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                            />
                        </div>

                        {/* App Password */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                                App Password
                                <span className="ml-1 text-cyan-500 font-normal normal-case">(not your real password)</span>
                            </label>
                            <input
                                type="password"
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                                placeholder="xxxx xxxx xxxx xxxx"
                                value={form.password}
                                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                            />
                        </div>

                        {/* Port */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">Port</label>
                            <input
                                type="number"
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                                value={form.imap_port}
                                onChange={e => setForm(f => ({ ...f, imap_port: parseInt(e.target.value) }))}
                            />
                        </div>

                        {/* Poll Interval */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                                Poll Interval (seconds)
                            </label>
                            <div className="flex gap-2">
                                {[10, 15, 30, 60].map(s => (
                                    <button
                                        key={s}
                                        onClick={() => setForm(f => ({ ...f, poll_interval_seconds: s }))}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${form.poll_interval_seconds === s
                                            ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-400'
                                            }`}
                                    >
                                        {s}s
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Test Result */}
                    {testStatus !== 'idle' && (
                        <div className={`mt-4 flex items-center gap-2 p-3 rounded-lg text-sm ${testStatus === 'ok'
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : testStatus === 'fail'
                                ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                                : 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
                            }`}>
                            {testStatus === 'testing' && <Loader2 className="w-4 h-4 animate-spin" />}
                            {testStatus === 'ok' && <CheckCircle className="w-4 h-4" />}
                            {testStatus === 'fail' && <XCircle className="w-4 h-4" />}
                            <span>{testStatus === 'testing' ? 'Connecting to IMAP server...' : testMessage}</span>
                        </div>
                    )}

                    {/* Form Actions */}
                    <div className="flex justify-end gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
                        <button
                            onClick={() => { setShowForm(false); setTestStatus('idle'); }}
                            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleTest}
                            disabled={testStatus === 'testing' || !form.username || !form.password}
                            className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg disabled:opacity-50 transition-colors"
                        >
                            {testStatus === 'testing' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wifi className="w-3 h-3" />}
                            Test Connection
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || testStatus !== 'ok'}
                            className="flex items-center gap-2 px-5 py-2 text-sm bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors shadow-lg shadow-cyan-900/20"
                        >
                            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                            {saving ? 'Saving...' : 'Save & Start Monitoring'}
                        </button>
                    </div>
                </div>
            )}

            {/* Connections List */}
            <div className="space-y-3">
                {loading ? (
                    <div className="flex items-center justify-center py-16 text-slate-400">
                        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading connections...
                    </div>
                ) : connections.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                        <Mail className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-500 dark:text-slate-400 font-medium">No email connections yet</p>
                        <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Click "Add Connection" to start monitoring your Gmail inbox</p>
                    </div>
                ) : (
                    connections.map(conn => (
                        <div
                            key={conn.id}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4"
                        >
                            <div className="flex items-center gap-4 min-w-0">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${conn.is_active
                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                    }`}>
                                    {conn.is_active ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                                </div>
                                <div className="min-w-0">
                                    <div className="font-semibold text-slate-800 dark:text-slate-200">{conn.label}</div>
                                    <div className="text-xs text-slate-500 font-mono truncate">{conn.username}</div>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${conn.is_active
                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                            }`}>
                                            {conn.is_active ? '● MONITORING' : '○ STOPPED'}
                                        </span>
                                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            Every {conn.poll_interval_seconds}s
                                        </span>
                                        {conn.last_synced_at && (
                                            <span className="text-[10px] text-slate-400">
                                                Last sync: {new Date(conn.last_synced_at).toLocaleTimeString()}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    onClick={() => handleToggle(conn.id)}
                                    disabled={togglingId === conn.id}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${conn.is_active
                                        ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/40'
                                        : 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/40'
                                        } disabled:opacity-50`}
                                >
                                    {togglingId === conn.id
                                        ? <Loader2 className="w-3 h-3 animate-spin" />
                                        : conn.is_active ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />
                                    }
                                    {conn.is_active ? 'Stop' : 'Start'}
                                </button>
                                <button
                                    onClick={() => handleDelete(conn.id)}
                                    className="p-2 text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                    title="Delete connection"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>


        </div>
    );
};
