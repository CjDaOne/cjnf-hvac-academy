export type ScoringMode = 'scaled-100-900' | 'percentage';

export interface ScoringConfig {
  mode: ScoringMode;
  passingScore: number; // e.g., 750 for scaled-100-900, or 70 for percentage
  maxScore: number;     // 900 for scaled-100-900, or 100 for percentage
  minScore: number;     // 100 for scaled-100-900, or 0 for percentage
}

export interface LabTask {
  id: string;
  label: string;
  verificationNote?: string;
}

export interface LabModule {
  id: string;
  title: string;
  labType: 'engineering' | 'field-diagnostic';
  objective: string;
  toolsRequired: string[];
  sourceRef: string;
  tasks: LabTask[];
}

export interface StudyModule {
  id: string;
  domainCode: string;
  title: string;
  weightPercent: number;
  sourceRef: string;
  keyTopics: string[];
}

export interface ExamQuestion {
  id: string;
  domainCode: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceRef: string;
  weight?: number;
}

export interface CurriculumData {
  modules: StudyModule[];
  labs: LabModule[];
  questions: ExamQuestion[];
}

export interface CourseConfig {
  courseSlug: string; // Unique namespace for localStorage and Supabase
  orgName: string;
  courseTitle: string;
  certificationCode: string;
  subtitle: string;
  scoring: ScoringConfig;
  labSectionTitle: string;
}
