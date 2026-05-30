// ============================================
// Grand Apogee Academy Exam Portal - Type Definitions
// ============================================

export interface User {
  id: string;
  username: string;
  email: string;
  password: string; // bcrypt hashed
  fullName: string;
  role: 'admin' | 'staff';
  isVerified: boolean;
  verificationToken?: string;
  createdAt: string;
  createdBy?: string;
}

export interface SiteSettings {
  schoolName: string;
  portalName: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  smtpEmail: string;
  smtpPassword: string;
  smtpHost: string;
  smtpPort: number;
  currentSession: string; // e.g. "2024/2025"
  currentTerm: Term;
  customSubjects: string[]; // Admin-added subjects
}

export type Term = '1st Term' | '2nd Term' | '3rd Term';

export const TERMS: Term[] = ['1st Term', '2nd Term', '3rd Term'];

export interface Exam {
  id: string;
  title: string;
  subject: string;
  className: string; // JSS1-SS3
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  duration: number; // minutes
  totalScore: number; // 10, 60, 100, 400, etc.
  status: 'draft' | 'scheduled' | 'active' | 'completed';
  createdBy: string;
  createdByName: string;
  createdAt: string;
  questionCount: number;
  shuffleQuestions: boolean;
  instructions: string;
  session: string; // e.g. "2024/2025"
  term: string; // e.g. "1st Term"
}

export interface Question {
  id: string;
  examId: string;
  questionNumber: number;
  type: 'objective' | 'true_false' | 'fill_blank';
  questionText: string;
  imageUrl?: string;
  options: QuestionOption[];
  correctAnswer: string; // matches option label
}

export interface QuestionOption {
  label: string; // A, B, C, D, etc.
  value: string;
}

export interface ExamResult {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  className: string;
  studentName: string;
  studentClass: string;
  answers: Record<string, string>; // questionId -> selected answer
  score: number;
  totalScore: number;
  percentage: number;
  submittedAt: string;
  timeSpent: number; // seconds
  session: string; // e.g. "2024/2025"
  term: string; // e.g. "1st Term"
}

export interface Session {
  id: string;
  userId: string;
  role: 'admin' | 'staff';
  createdAt: string;
  expiresAt: string;
}

export interface StudentSession {
  fullName: string;
  className: string;
  enteredAt: string;
}

// Nigerian Secondary School Classes
export const SCHOOL_CLASSES = [
  'JSS1', 'JSS2', 'JSS3',
  'SS1', 'SS2', 'SS3',
] as const;

export type SchoolClass = typeof SCHOOL_CLASSES[number];

export const DEFAULT_SUBJECTS = [
  'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology',
  'Economics', 'Government', 'Literature', 'Geography', 'Civic Education',
  'Agricultural Science', 'Computer Science', 'Further Mathematics',
  'Technical Drawing', 'Food and Nutrition', 'Basic Science', 'Basic Technology',
  'Social Studies', 'Christian Religious Studies', 'Islamic Religious Studies',
  'French', 'Yoruba', 'Igbo', 'Hausa', 'History', 'Commerce',
  'Financial Accounting', 'Book Keeping', 'Home Economics',
];

export const SCORE_OPTIONS = [10, 20, 40, 50, 60, 100, 200, 400] as const;
