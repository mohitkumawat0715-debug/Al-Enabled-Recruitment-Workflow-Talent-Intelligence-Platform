export type Stage = 'APPLIED' | 'OA' | 'INTERVIEW' | 'OFFER' | 'REJECTED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export const STAGES: Stage[] = [
  'APPLIED',
  'OA',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
];

export const STAGE_LABELS: Record<Stage, string> = {
  APPLIED: 'Applied',
  OA: 'Online Assessment',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
};

export const STAGE_COLORS: Record<Stage, string> = {
  APPLIED: 'bg-blue-50 text-blue-700 border-blue-200',
  OA: 'bg-amber-50 text-amber-700 border-amber-200',
  INTERVIEW: 'bg-purple-50 text-purple-700 border-purple-200',
  OFFER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Company {
  id: string;
  name: string;
  website?: string | null;
  industry?: string | null;
  location?: string | null;
}

export interface Contact {
  id: string;
  name: string;
  role?: string | null;
  email?: string | null;
  phone?: string | null;
  linkedinUrl?: string | null;
  company?: { id: string; name: string };
}

export interface StageHistoryItem {
  id: string;
  fromStage?: Stage | null;
  toStage: Stage;
  changedAt: string;
  reason?: string | null;
}

export interface TaskItem {
  id: string;
  applicationId: string;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  dueAt?: string | null;
  isCompleted: boolean;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  type: 'RESUME' | 'COVER_LETTER' | 'OTHER';
  title: string;
  version: string;
  fileUrl: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title?: string | null;
  content: string;
  createdAt: string;
}

export interface ApplicationSummary {
  id: string;
  role: string;
  jobUrl?: string | null;
  location?: string | null;
  salaryRange?: string | null;
  stage: Stage;
  appliedAt: string;
  createdAt: string;
  matchScore?: number | null;
  company: Company;
  contact?: Contact | null;
  _count?: {
    tasks: number;
    documents: number;
    notes: number;
  };
}

export interface ApplicationDetail extends ApplicationSummary {
  jdText?: string | null;
  extractedKeywords: string[];
  extractedSkills: string[];
  missingSkills: string[];
  tasks: TaskItem[];
  documents: DocumentItem[];
  notes: NoteItem[];
  stageHistory: StageHistoryItem[];
}

export interface QuickAddResponse {
  company: string | null;
  role: string | null;
  location: string | null;
  jobLink: string | null;
  jdText: string | null;
}

export interface AnalysisResponse {
  applicationId: string;
  company: string;
  role: string;
  keywords: string[];
  skills: string[];
  missingSkills: string[];
  matchScore: number | null;
  updatedAt: string;
}

export type AnalyticsRange = '7d' | '30d' | 'all';

export interface AnalyticsSummary {
  range: AnalyticsRange;
  totalApplications: number;
  byStage: Record<Stage, number>;
  funnel: Array<{ stage: Stage; count: number }>;
  applicationsPerWeek: Array<{ week: string; count: number }>;
  responseRate: number;
  offerRate: number;
  avgTimeToResponseDays: number;
  recentActivity: Array<{
    id: string;
    applicationId: string;
    company: string;
    role: string;
    fromStage?: Stage | null;
    toStage: Stage;
    reason?: string | null;
    changedAt: string;
  }>;
}
