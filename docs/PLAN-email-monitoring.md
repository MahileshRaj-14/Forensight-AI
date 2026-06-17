# PLAN: Real-Time Email Monitoring Integration

Connect a real mailbox (Gmail/Outlook/any IMAP) to ForenSight AI for automatic email ingestion and real-time dashboard updates, while preserving all existing manual workflows.

## User Review Required

> [!IMPORTANT]
> **Email Credentials:** The IMAP worker needs email credentials (host, port, username, password/app-password). These will be stored encrypted in Supabase. For Gmail, you'll need to generate an "App Password" (Settings → Security → 2-Step Verification → App Passwords).

> [!WARNING]
> **Ollama Dependency:** Each incoming email triggers the full AI pipeline (keyword scoring + NER + llama3.1). If Ollama is slow or offline, emails will queue but analysis will fail gracefully with fallback scores. Make sure Ollama is running during monitoring.

> [!CAUTION]
> **Rate Limiting:** If your mailbox receives 100+ emails/minute, the sequential processing will bottleneck. For this initial version, polling interval is configurable (default: 30s) and processes batch-wise. High-volume mailboxes may need a queue system in a future iteration.

---

## Proposed Changes

### Database Layer (Supabase)

New table and migration for storing mail connection configs and tracking processed emails.

#### [NEW] Migration: `mail_connections` table + `source` column on `emails`

```sql
-- New table to store IMAP connection configurations
CREATE TABLE public.mail_connections (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  label TEXT NOT NULL,
  imap_host TEXT NOT NULL,
  imap_port INTEGER DEFAULT 993,
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  use_tls BOOLEAN DEFAULT true,
  folder TEXT DEFAULT 'INBOX',
  poll_interval_seconds INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  last_uid TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.emails ADD COLUMN source TEXT DEFAULT 'manual';
ALTER TABLE public.emails ADD COLUMN mail_connection_id UUID REFERENCES public.mail_connections(id);

CREATE INDEX idx_mail_connections_active ON public.mail_connections(is_active);
CREATE INDEX idx_emails_source ON public.emails(source);
```

---

### Backend — Core Service (Express)

#### [NEW] `src/services/imapWorker.ts`

Background IMAP polling worker:
- Connects to IMAP mailboxes using `imapflow`
- Polls for UNSEEN messages at configured intervals
- Parses emails using `mailparser` (already installed)
- Sends each email through the existing analyze pipeline
- Handles reconnection, error backoff, graceful shutdown
- Tracks last processed UID to avoid re-processing

#### [NEW] `src/controllers/mailConfigController.ts`

REST API for mail connection management:
- `POST /api/mail/connect` — Add new IMAP connection
- `GET /api/mail/connections` — List all connections
- `PUT /api/mail/connections/:id` — Update settings
- `DELETE /api/mail/connections/:id` — Remove connection
- `POST /api/mail/connections/:id/test` — Test connectivity
- `POST /api/mail/connections/:id/toggle` — Start/stop

#### [NEW] `src/routes/mailRoutes.ts`

Express router for mail configuration endpoints.

#### [MODIFY] `src/server.ts`

- Mount `mailRoutes` at `/api/mail`
- Start IMAP workers on boot for active connections
- Graceful shutdown handler

#### [MODIFY] `src/controllers/emailController.ts`

- Add `source` and `mail_connection_id` fields to inserts
- Write to `alerts` table on HIGH risk
- Accept optional `source` parameter

#### [NEW] `src/services/alertService.ts`

Auto-alert on HIGH risk emails.

---

### Backend — Dependencies

#### [MODIFY] `package.json`

New: `imapflow` (modern IMAP client). `mailparser` already installed.

---

### Frontend (React)

#### [NEW] `components/MonitoringSettings.tsx`

Settings page for managing mail connections:
- Add form with presets for Gmail, Outlook, Yahoo
- Test connection button
- Active connections list with start/stop toggles

#### [MODIFY] `App.tsx`

- Add "Monitoring" nav item
- Add `MONITORING` to `ViewState`
- Supabase Realtime subscription for live updates
- Connection status indicator

#### [MODIFY] `Analyzer.tsx`

- Source badge (manual / imap / csv)
- Real-time new email animation

#### [MODIFY] `Dashboard.tsx`

- Monitoring status indicator
- Real alerts from `alerts` table

#### [MODIFY] `types.ts`

- Add `source?`, `MONITORING` view, `MailConnection`, `Alert` types

#### [NEW] `services/mailService.ts`

Frontend API for mail config CRUD.

#### [MODIFY] `services/apiService.ts`

- Map `source` field from backend

---

## Verification Plan

### Automated Tests

1. **IMAP Worker Test** — `cd backend/core-service && npx ts-node test_mail_config.ts`
   - CRUD operations for mail connections
   - Validation (invalid host, missing fields)

2. **Alert Generation Test** — `cd backend/core-service && npx ts-node test_alerts.ts`
   - HIGH risk email → alert created
   - LOW risk email → no alert

### Manual Verification

1. **Start services:** AI Service (port 8000), Core Service (port 4000), Frontend (Vite)
2. **Add connection:** Monitoring → Add → Gmail preset → enter email/app-password → Test → Save
3. **Test real-time:** Send email to monitored account → appears in Email Stream within 30s
4. **Test manual still works:** Paste email → Analyze → works with "Manual" badge
5. **Test alerts:** Send email with "bomb threat urgent" → appears in Dashboard Alerts
6. **Test stop:** Toggle off → send email → should NOT appear
