export type QuestionType = 'tf' | 'mcq' | 'short';

export type ChapterId =
  | 'core-cia'
  | 'threats-attacks'
  | 'scanning-risk'
  | 'defense-physical-gov'
  | 'architecture-defenses';

export type Tier = 'Easy' | 'Medium' | 'Hard';

export type DiagramId =
  | 'cia-triad'
  | 'mitm-flow'
  | 'risk-workflow'
  | 'physical-zones'
  | 'doc-hierarchy'
  | 'segmented-network';

export type LanguageMode = 'en' | 'bilingual' | 'ar';

export type ThemeMode = 'system' | 'dark' | 'light' | 'paper';

export type AccentPalette = 'cobalt' | 'emerald' | 'indigo' | 'amber';

export type ViewRoute = 'home' | 'study' | 'self-test' | 'exam' | 'results' | 'lab';

export interface ChapterMeta {
  id: ChapterId;
  number: number;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
}

export interface MCQOption {
  label: 'A' | 'B' | 'C' | 'D';
  textEn: string;
  textAr: string;
}

export interface BaseQuestion {
  id: string;
  sourceLabel: string; // e.g. "Q2"
  type: QuestionType;
  chapterId: ChapterId;
  tier?: Tier;
  tag?: string; // e.g. "[Define]", "[Draw a Diagram]"
  questionEn: string;
  questionAr: string;
  explanationEn: string;
  explanationAr: string;
  memoryHookAr?: string; // Authentic Basmaga memory tip from the cheat sheet PDF
  sourceNote?: string; // Transparent flag if source question/scale has nuance or ambiguity
  diagramId?: DiagramId;
}

export interface TFQuestion extends BaseQuestion {
  type: 'tf';
  answer: boolean;
  quickFixEn?: string;
  quickFixAr?: string;
}

export interface MCQQuestion extends BaseQuestion {
  type: 'mcq';
  options: MCQOption[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
}

export interface ShortAnswerQuestion extends BaseQuestion {
  type: 'short';
  modelAnswerEn: string;
  modelAnswerAr: string;
  filteredAnswerEn?: string; // Short exam-ready answer from Basmaga PDF
}

export type Question = TFQuestion | MCQQuestion | ShortAnswerQuestion;

export type SelfGrade = 'correct' | 'partial' | 'incorrect';

export interface UserResponse {
  tfAnswer?: boolean;
  mcqAnswer?: 'A' | 'B' | 'C' | 'D';
  shortText?: string;
  selfGrade?: SelfGrade;
}

export interface ExamSession {
  id: string;
  mode: 'exam' | 'self-test';
  title: string;
  questionIds: string[];
  responses: Record<string, UserResponse>;
  flaggedIds: string[];
  currentIndex: number;
  startedAt: number;
  durationSeconds: number; // 7200 for default Exam Simulation (120 mins), 0 for untimed
  endsAt: number; // epoch ms for refresh-safe countdown
  isTimed?: boolean; // false when user chooses No Timer
  doneIds?: string[]; // questions manually marked as Done / Finished
  mcqOrderMap?: Record<string, ('A' | 'B' | 'C' | 'D')[]>; // shuffled MCQ option order per question
  tfOrderMap?: Record<string, boolean[]>; // shuffled TRUE/FALSE display order per question
  warningsShown: {
    thirtyMin: boolean;
    fiveMin: boolean;
  };
  submittedAt?: number;
}

export interface SessionResult {
  id: string;
  mode: 'exam' | 'self-test';
  title: string;
  questionIds: string[];
  responses: Record<string, UserResponse>;
  submittedAt: number;
  timeTakenSeconds: number;
}

export interface ChapterScore {
  chapterId: ChapterId;
  earned: number;
  total: number;
  pendingShort: number;
  percentage: number;
  questionIds: string[];
}

export interface OverallScore {
  earned: number;
  total: number;
  objectiveEarned: number;
  objectiveTotal: number;
  shortEarned: number;
  shortTotal: number;
  shortPending: number;
  percentage: number;
  mistakeIds: string[];
  chapterScores: ChapterScore[];
}
