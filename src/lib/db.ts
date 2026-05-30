// ============================================
// Data Storage Utilities - JSON File Operations
// ============================================
import fs from 'fs';
import path from 'path';
import { User, Exam, Question, ExamResult, Session, SiteSettings } from './types';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

// Ensure directories exist
function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getFilePath(filename: string): string {
  ensureDir(DATA_DIR);
  return path.join(DATA_DIR, filename);
}

function readJSON<T>(filename: string, defaultValue: T): T {
  const filePath = getFilePath(filename);
  if (!fs.existsSync(filePath)) {
    writeJSON(filename, defaultValue);
    return defaultValue;
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch {
    return defaultValue;
  }
}

function writeJSON<T>(filename: string, data: T): void {
  const filePath = getFilePath(filename);
  ensureDir(DATA_DIR);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ============ SITE SETTINGS ============
const currentYear = new Date().getFullYear();
const DEFAULT_SETTINGS: SiteSettings = {
  schoolName: 'Grand Apogee Academy',
  portalName: 'Grand Apogee Academy Exam Portal',
  logoUrl: '',
  primaryColor: '#1a237e',
  accentColor: '#f5a623',
  smtpEmail: '',
  smtpPassword: '',
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  currentSession: `${currentYear - 1}/${currentYear}`,
  currentTerm: '1st Term',
  customSubjects: [],
};

export function getSettings(): SiteSettings {
  return readJSON<SiteSettings>('settings.json', DEFAULT_SETTINGS);
}

export function updateSettings(settings: Partial<SiteSettings>): SiteSettings {
  const current = getSettings();
  const updated = { ...current, ...settings };
  writeJSON('settings.json', updated);
  return updated;
}

// ============ USERS ============
export async function initializeDefaultAdmin(): Promise<void> {
  const users = getUsers();
  const adminExists = users.some(u => u.role === 'admin');
  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('Admin@123', 12);
    const admin: User = {
      id: uuidv4(),
      username: 'admin',
      email: 'admin@grandapogee.com',
      password: hashedPassword,
      fullName: 'System Administrator',
      role: 'admin',
      isVerified: true,
      createdAt: new Date().toISOString(),
    };
    users.push(admin);
    writeJSON('users.json', users);
  }
}

export function getUsers(): User[] {
  return readJSON<User[]>('users.json', []);
}

export function getUserById(id: string): User | undefined {
  return getUsers().find(u => u.id === id);
}

export function getUserByUsername(username: string): User | undefined {
  return getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
}

export function getUserByEmail(email: string): User | undefined {
  return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function getUserByVerificationToken(token: string): User | undefined {
  return getUsers().find(u => u.verificationToken === token);
}

export function createUser(user: User): User {
  const users = getUsers();
  users.push(user);
  writeJSON('users.json', users);
  return user;
}

export function updateUser(id: string, updates: Partial<User>): User | null {
  const users = getUsers();
  const index = users.findIndex(u => u.id === id);
  if (index === -1) return null;
  users[index] = { ...users[index], ...updates };
  writeJSON('users.json', users);
  return users[index];
}

export function deleteUser(id: string): boolean {
  const users = getUsers();
  const filtered = users.filter(u => u.id !== id);
  if (filtered.length === users.length) return false;
  writeJSON('users.json', filtered);
  return true;
}

// ============ SESSIONS ============
export function getSessions(): Session[] {
  return readJSON<Session[]>('sessions.json', []);
}

export function createSession(userId: string, role: 'admin' | 'staff'): Session {
  const sessions = getSessions();
  // Remove expired sessions
  const now = new Date();
  const validSessions = sessions.filter(s => new Date(s.expiresAt) > now);
  
  const session: Session = {
    id: uuidv4(),
    userId,
    role,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
  };
  validSessions.push(session);
  writeJSON('sessions.json', validSessions);
  return session;
}

export function getSessionById(id: string): Session | undefined {
  const sessions = getSessions();
  const session = sessions.find(s => s.id === id);
  if (session && new Date(session.expiresAt) > new Date()) {
    return session;
  }
  return undefined;
}

export function deleteSession(id: string): void {
  const sessions = getSessions();
  writeJSON('sessions.json', sessions.filter(s => s.id !== id));
}

// ============ EXAMS ============
export function getExams(): Exam[] {
  return readJSON<Exam[]>('exams.json', []);
}

export function getExamById(id: string): Exam | undefined {
  return getExams().find(e => e.id === id);
}

export function getExamsByCreator(userId: string): Exam[] {
  return getExams().filter(e => e.createdBy === userId);
}

export function getExamsByClass(className: string): Exam[] {
  return getExams().filter(e => e.className === className);
}

export function getExamsByDate(date: string): Exam[] {
  return getExams().filter(e => e.date === date);
}

export function getActiveExamsForClass(className: string, date: string): Exam[] {
  return getExams().filter(e => 
    e.className === className && 
    e.date === date && 
    (e.status === 'active' || e.status === 'scheduled')
  );
}

export function createExam(exam: Exam): Exam {
  const exams = getExams();
  exams.push(exam);
  writeJSON('exams.json', exams);
  return exam;
}

export function updateExam(id: string, updates: Partial<Exam>): Exam | null {
  const exams = getExams();
  const index = exams.findIndex(e => e.id === id);
  if (index === -1) return null;
  exams[index] = { ...exams[index], ...updates };
  writeJSON('exams.json', exams);
  return exams[index];
}

export function deleteExam(id: string): boolean {
  const exams = getExams();
  const filtered = exams.filter(e => e.id !== id);
  if (filtered.length === exams.length) return false;
  writeJSON('exams.json', filtered);
  // Also delete questions
  const questionsFile = path.join(DATA_DIR, 'questions', `${id}.json`);
  if (fs.existsSync(questionsFile)) {
    fs.unlinkSync(questionsFile);
  }
  return true;
}

// ============ QUESTIONS ============
export function getQuestions(examId: string): Question[] {
  ensureDir(path.join(DATA_DIR, 'questions'));
  return readJSON<Question[]>(`questions/${examId}.json`, []);
}

export function saveQuestions(examId: string, questions: Question[]): void {
  ensureDir(path.join(DATA_DIR, 'questions'));
  writeJSON(`questions/${examId}.json`, questions);
  // Update exam question count
  updateExam(examId, { questionCount: questions.length });
}

export function addQuestion(examId: string, question: Question): Question {
  const questions = getQuestions(examId);
  questions.push(question);
  saveQuestions(examId, questions);
  return question;
}

export function updateQuestion(examId: string, questionId: string, updates: Partial<Question>): Question | null {
  const questions = getQuestions(examId);
  const index = questions.findIndex(q => q.id === questionId);
  if (index === -1) return null;
  questions[index] = { ...questions[index], ...updates };
  saveQuestions(examId, questions);
  return questions[index];
}

export function deleteQuestion(examId: string, questionId: string): boolean {
  const questions = getQuestions(examId);
  const filtered = questions.filter(q => q.id !== questionId);
  if (filtered.length === questions.length) return false;
  // Renumber
  filtered.forEach((q, i) => q.questionNumber = i + 1);
  saveQuestions(examId, filtered);
  return true;
}

// ============ RESULTS ============
export function getResults(): ExamResult[] {
  return readJSON<ExamResult[]>('results.json', []);
}

export function getResultsByExam(examId: string): ExamResult[] {
  return getResults().filter(r => r.examId === examId);
}

export function getResultsByStudent(studentName: string, studentClass: string): ExamResult[] {
  return getResults().filter(r => 
    r.studentName.toLowerCase() === studentName.toLowerCase() && 
    r.studentClass === studentClass
  );
}

export function hasStudentAttempted(examId: string, studentName: string, studentClass: string): boolean {
  return getResults().some(r => 
    r.examId === examId && 
    r.studentName.toLowerCase() === studentName.toLowerCase() && 
    r.studentClass === studentClass
  );
}

export function deleteStudentResult(examId: string, studentName: string, studentClass: string): boolean {
  const results = getResults();
  const filtered = results.filter(r => 
    !(r.examId === examId && 
      r.studentName.toLowerCase() === studentName.toLowerCase() && 
      r.studentClass === studentClass)
  );
  if (filtered.length === results.length) return false;
  writeJSON('results.json', filtered);
  return true;
}

export function deleteResult(resultId: string): boolean {
  const results = getResults();
  const filtered = results.filter(r => r.id !== resultId);
  if (filtered.length === results.length) return false;
  writeJSON('results.json', filtered);
  return true;
}

export function submitResult(result: ExamResult): ExamResult {
  const results = getResults();
  results.push(result);
  writeJSON('results.json', results);
  return result;
}

// ============ UPLOADS ============
export function ensureUploadsDir(): string {
  ensureDir(UPLOADS_DIR);
  ensureDir(path.join(UPLOADS_DIR, 'images'));
  ensureDir(path.join(UPLOADS_DIR, 'logos'));
  return UPLOADS_DIR;
}

export function saveUploadedFile(buffer: Buffer, filename: string, subdir: string = 'images'): string {
  ensureUploadsDir();
  const ext = path.extname(filename);
  const uniqueName = `${uuidv4()}${ext}`;
  const filePath = path.join(UPLOADS_DIR, subdir, uniqueName);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${subdir}/${uniqueName}`;
}
