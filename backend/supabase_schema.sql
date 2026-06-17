-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Emails Table
create table public.emails (
  id uuid default uuid_generate_v4() primary key,
  sender text not null,
  receiver text not null,
  subject text,
  body text,
  sent_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- Analysis Results Table
create table public.analysis_results (
  id uuid default uuid_generate_v4() primary key,
  email_id uuid references public.emails(id) on delete cascade not null,
  risk_score integer,
  risk_level text check (risk_level in ('Low', 'Medium', 'High')),
  entities jsonb,
  topics jsonb,
  summary text,
  created_at timestamp with time zone default now()
);

-- Alerts Table
create table public.alerts (
  id uuid default uuid_generate_v4() primary key,
  email_id uuid references public.emails(id) on delete cascade not null,
  alert_type text not null,
  description text,
  is_resolved boolean default false,
  created_at timestamp with time zone default now()
);

-- Indexes for performance
create index idx_emails_sender on public.emails(sender);
create index idx_emails_receiver on public.emails(receiver);
create index idx_analysis_risk_level on public.analysis_results(risk_level);
create index idx_alerts_is_resolved on public.alerts(is_resolved);
