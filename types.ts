export interface EmailEntity {
  type: string;
  value: string;
  category: 'PERSON' | 'ORG' | 'LOCATION' | 'DIGITAL' | 'OTHER';
}

export interface EmailAnalysis {
  id: string;
  timestamp: string;
  subject: string;
  sender: string;
  recipient: string;
  body: string;
  summary: string;
  riskScore: number; // 0-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  topics: string[];
  entities: EmailEntity[];
  obfuscationDetected: boolean;
  flags: string[];
  reasoning: string;
  rawContent: string;
  source?: 'manual' | 'imap' | 'csv' | 'bulk';
}

export interface DashboardStats {
  totalAnalyzed: number;
  highRiskCount: number;
  avgRiskScore: number;
  topTopics: { name: string; count: number }[];
}

export interface MailConnection {
  id: string;
  label: string;
  imap_host: string;
  imap_port: number;
  username: string;
  use_tls: boolean;
  folder: string;
  poll_interval_seconds: number;
  is_active: boolean;
  worker_running: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export interface Alert {
  id: string;
  email_id: string;
  alert_type: string;
  description: string;
  is_resolved: boolean;
  created_at: string;
}

export type ViewState = 'DASHBOARD' | 'STREAM' | 'MONITORING';

export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}