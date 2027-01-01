import type {
  AccentPalette,
  ChapterId,
  ExamSession,
  LanguageMode,
  QuestionType,
  SessionResult,
  ThemeMode,
  Tier,
  UserResponse,
  ViewRoute,
} from '../types';

const KEYS = {
  theme: 'cst304_theme_v2',
  accent: 'cst304_accent_v1',
  language: 'cst304_lang_v2',
  bookmarks: 'cst304_bookmarks_v1',
  studiedIds: 'cst304_studied_v1',
  activeExam: 'cst304_active_exam_v1',
  activeSelfTest: 'cst304_active_selftest_v1',
  uiState: 'cst304_ui_state_v1',
  studyState: 'cst304_study_state_v1',
  lastResult: 'cst304_last_result_v1',
  history: 'cst304_history_v1',
  mistakes: 'cst304_mistakes_v1',
  notes: 'cst304_notes_v1',
  daily: 'cst304_daily_v1',
  sound: 'cst304_sound_v1',
  quizPrefs: 'cst304_quiz_prefs_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveEffectiveTheme(
  theme: ThemeMode,
  systemDark = getSystemPrefersDark()
): 'dark' | 'light' | 'paper' {
  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}

export function loadTheme(): ThemeMode {
  const saved = safeRead<string>(KEYS.theme, 'system');
  if (saved === 'dark') return 'dark';
  if (saved === 'paper') return 'paper';
  if (saved === 'light') return 'light';
  return 'system';
}

export function saveTheme(theme: ThemeMode): void {
  safeWrite(KEYS.theme, theme);
}

export function loadAccent(): AccentPalette {
  const saved = safeRead<string>(KEYS.accent, 'cobalt');
  if (saved === 'emerald' || saved === 'indigo' || saved === 'amber') return saved;
  return 'cobalt';
}

export function saveAccent(accent: AccentPalette): void {
  safeWrite(KEYS.accent, accent);
}

export function loadLanguage(): LanguageMode {
  const saved = safeRead<string>(KEYS.language, 'bilingual');
  if (saved === 'en' || saved === 'ar') return saved;
  return 'bilingual';
}

export function saveLanguage(lang: LanguageMode): void {
  safeWrite(KEYS.language, lang);
}

export function loadBookmarks(): string[] {
  const list = safeRead<unknown>(KEYS.bookmarks, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
}

export function saveBookmarks(ids: string[]): void {
  safeWrite(KEYS.bookmarks, ids);
}

export function loadStudiedIds(): string[] {
  const list = safeRead<unknown>(KEYS.studiedIds, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
}

export function saveStudiedIds(ids: string[]): void {
  safeWrite(KEYS.studiedIds, ids);
}

export function loadMistakes(): string[] {
  const list = safeRead<unknown>(KEYS.mistakes, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
}

export function saveMistakes(ids: string[]): void {
  safeWrite(KEYS.mistakes, ids);
}

export function loadNotes(): Record<string, string> {
  const map = safeRead<unknown>(KEYS.notes, {});
  if (!map || typeof map !== 'object' || Array.isArray(map)) return {};
  return map as Record<string, string>;
}

export function saveNotes(notes: Record<string, string>): void {
  safeWrite(KEYS.notes, notes);
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  count: number;
  streak: number;
  goal: number;
}

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function loadDailyProgress(): DailyProgress {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const saved = safeRead<Partial<DailyProgress> | null>(KEYS.daily, null);
  const goal = typeof saved?.goal === 'number' && saved.goal >= 5 ? saved.goal : 15;
  if (!saved || typeof saved.date !== 'string') {
    return { date: today, count: 0, streak: 0, goal };
  }
  if (saved.date === today) {
    return {
      date: today,
      count: typeof saved.count === 'number' ? saved.count : 0,
      streak: typeof saved.streak === 'number' ? saved.streak : 0,
      goal,
    };
  }
  if (saved.date === yesterday && (saved.count ?? 0) > 0) {
    return {
      date: today,
      count: 0,
      streak: typeof saved.streak === 'number' ? saved.streak : 0,
      goal,
    };
  }
  return { date: today, count: 0, streak: 0, goal };
}

export function bumpDailyProgress(current: DailyProgress, amount = 1): DailyProgress {
  const today = getTodayKey();
  const baseCount = current.date === today ? current.count : 0;
  const nextCount = baseCount + amount;
  const nextStreak =
    current.date === today && baseCount > 0
      ? current.streak
      : current.date === today || current.date === getYesterdayKey()
        ? Math.max(1, current.streak + (baseCount === 0 ? 1 : 0))
        : 1;
  const next: DailyProgress = {
    date: today,
    count: nextCount,
    streak: nextStreak,
    goal: current.goal,
  };
  safeWrite(KEYS.daily, next);
  return next;
}

export function saveDailyGoal(current: DailyProgress, goal: number): DailyProgress {
  const next = { ...current, goal: Math.max(5, Math.min(118, goal)) };
  safeWrite(KEYS.daily, next);
  return next;
}

export function loadSoundEnabled(): boolean {
  return safeRead<boolean>(KEYS.sound, true);
}

export function saveSoundEnabled(enabled: boolean): void {
  safeWrite(KEYS.sound, enabled);
}

export interface QuizPrefs {
  shuffleOptions: boolean;
  feedbackMode: 'instant' | 'deferred';
}

export function loadQuizPrefs(): QuizPrefs {
  const saved = safeRead<Partial<QuizPrefs>>(KEYS.quizPrefs, {});
  return {
    shuffleOptions: Boolean(saved?.shuffleOptions),
    feedbackMode: saved?.feedbackMode === 'deferred' ? 'deferred' : 'instant',
  };
}

export function saveQuizPrefs(prefs: QuizPrefs): void {
  safeWrite(KEYS.quizPrefs, prefs);
}

export function loadActiveExam(): ExamSession | null {
  const exam = safeRead<ExamSession | null>(KEYS.activeExam, null);
  if (
    !exam ||
    typeof exam !== 'object' ||
    !Array.isArray(exam.questionIds) ||
    exam.questionIds.length === 0 ||
    typeof exam.endsAt !== 'number'
  ) {
    return null;
  }
  return exam;
}

export function saveActiveExam(exam: ExamSession | null): void {
  if (!exam) {
    try {
      window.localStorage.removeItem(KEYS.activeExam);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.activeExam, exam);
}

export function loadLastResult(): SessionResult | null {
  const res = safeRead<SessionResult | null>(KEYS.lastResult, null);
  if (!res || !Array.isArray(res.questionIds)) return null;
  return res;
}

export function saveLastResult(result: SessionResult | null): void {
  if (!result) {
    try {
      window.localStorage.removeItem(KEYS.lastResult);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.lastResult, result);
}

export interface HistorySummary {
  id: string;
  mode: 'exam' | 'self-test';
  title: string;
  percentage: number;
  earned: number;
  total: number;
  submittedAt: number;
}

export function loadHistory(): HistorySummary[] {
  const list = safeRead<unknown>(KEYS.history, []);
  return Array.isArray(list) ? (list as HistorySummary[]).slice(0, 12) : [];
}

export function appendHistory(entry: HistorySummary): HistorySummary[] {
  const current = loadHistory().filter((item) => item.id !== entry.id);
  const next = [entry, ...current].slice(0, 12);
  safeWrite(KEYS.history, next);
  return next;
}

export interface PersistedUIState {
  activeView: ViewRoute;
  viewHistory: ViewRoute[];
  showWelcome: boolean;
  studyInitialChapter: ChapterId | 'all';
  selfTestFocus: string;
  selfTestInitialChapter: ChapterId | 'all';
}

const VALID_VIEWS = new Set<ViewRoute>(['home', 'study', 'self-test', 'exam', 'lab', 'results']);
const VALID_CHAPTERS = new Set<ChapterId | 'all'>([
  'all',
  'core-cia',
  'threats-attacks',
  'scanning-risk',
  'defense-physical-gov',
  'architecture-defenses',
]);

export function loadUIState(): PersistedUIState {
  const fallback: PersistedUIState = {
    activeView: 'home',
    viewHistory: ['home'],
    showWelcome: true,
    studyInitialChapter: 'all',
    selfTestFocus: 'mixed',
    selfTestInitialChapter: 'all',
  };
  const saved = safeRead<Partial<PersistedUIState> | null>(KEYS.uiState, null);
  if (!saved || typeof saved !== 'object') return fallback;
  const activeView =
    saved.activeView && VALID_VIEWS.has(saved.activeView) ? saved.activeView : 'home';
  const rawHistory = Array.isArray(saved.viewHistory)
    ? saved.viewHistory.filter((v): v is ViewRoute => VALID_VIEWS.has(v))
    : ['home' as ViewRoute];
  const viewHistory: ViewRoute[] = rawHistory.length > 0 ? rawHistory.slice(-15) : ['home'];
  const studyInitialChapter =
    saved.studyInitialChapter && VALID_CHAPTERS.has(saved.studyInitialChapter)
      ? saved.studyInitialChapter
      : 'all';
  const selfTestInitialChapter =
    saved.selfTestInitialChapter && VALID_CHAPTERS.has(saved.selfTestInitialChapter)
      ? saved.selfTestInitialChapter
      : 'all';
  return {
    activeView: activeView === 'results' && !loadLastResult() ? 'home' : activeView,
    viewHistory,
    showWelcome: typeof saved.showWelcome === 'boolean' ? saved.showWelcome : true,
    studyInitialChapter,
    selfTestFocus: typeof saved.selfTestFocus === 'string' ? saved.selfTestFocus : 'mixed',
    selfTestInitialChapter,
  };
}

export function saveUIState(state: PersistedUIState): void {
  safeWrite(KEYS.uiState, state);
}

export interface SavedSelfTestSession {
  sessionIds: string[];
  focus: string;
  selectedChapter: ChapterId | 'all';
  sessionFeedbackMode: 'instant' | 'deferred';
  mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>;
  tfOrderMap: Record<string, boolean[]>;
  sessionTimedSeconds: number;
  startedAt: number;
  currentIndex: number;
  responses: Record<string, UserResponse>;
  doneIds: string[];
  streak: number;
}

export function loadActiveSelfTest(): SavedSelfTestSession | null {
  const saved = safeRead<SavedSelfTestSession | null>(KEYS.activeSelfTest, null);
  if (
    !saved ||
    typeof saved !== 'object' ||
    !Array.isArray(saved.sessionIds) ||
    saved.sessionIds.length === 0 ||
    typeof saved.startedAt !== 'number'
  ) {
    return null;
  }
  const safeIndex =
    typeof saved.currentIndex === 'number'
      ? Math.max(0, Math.min(saved.sessionIds.length - 1, saved.currentIndex))
      : 0;
  return {
    sessionIds: saved.sessionIds.filter((id): id is string => typeof id === 'string'),
    focus: typeof saved.focus === 'string' ? saved.focus : 'mixed',
    selectedChapter:
      saved.selectedChapter && VALID_CHAPTERS.has(saved.selectedChapter)
        ? saved.selectedChapter
        : 'all',
    sessionFeedbackMode: saved.sessionFeedbackMode === 'deferred' ? 'deferred' : 'instant',
    mcqOrderMap: saved.mcqOrderMap && typeof saved.mcqOrderMap === 'object' ? saved.mcqOrderMap : {},
    tfOrderMap: saved.tfOrderMap && typeof saved.tfOrderMap === 'object' ? saved.tfOrderMap : {},
    sessionTimedSeconds:
      typeof saved.sessionTimedSeconds === 'number' && saved.sessionTimedSeconds > 0
        ? saved.sessionTimedSeconds
        : 0,
    startedAt: saved.startedAt,
    currentIndex: safeIndex,
    responses: saved.responses && typeof saved.responses === 'object' ? saved.responses : {},
    doneIds: Array.isArray(saved.doneIds)
      ? saved.doneIds.filter((id): id is string => typeof id === 'string')
      : [],
    streak: typeof saved.streak === 'number' ? saved.streak : 0,
  };
}

export function saveActiveSelfTest(session: SavedSelfTestSession | null): void {
  if (!session) {
    try {
      window.localStorage.removeItem(KEYS.activeSelfTest);
    } catch {
      // ignore
    }
    return;
  }
  safeWrite(KEYS.activeSelfTest, session);
}

export interface PersistedStudyState {
  chapterId: ChapterId | 'all';
  browseAll: boolean;
  typeFilter: QuestionType | 'all';
  tierFilter: Tier | 'all';
  viewMode: 'list' | 'flashcards';
  deckIndex: number;
  diagramsOnly: boolean;
  bookmarkedOnly: boolean;
  unstudiedOnly: boolean;
  notesOnly: boolean;
  flaggedNotesOnly: boolean;
  showCheatSheet: boolean;
}

export function loadStudyState(): PersistedStudyState | null {
  const saved = safeRead<Partial<PersistedStudyState> | null>(KEYS.studyState, null);
  if (!saved || typeof saved !== 'object') return null;
  const chapterId =
    saved.chapterId && VALID_CHAPTERS.has(saved.chapterId) ? saved.chapterId : 'all';
  const typeFilter =
    saved.typeFilter === 'tf' || saved.typeFilter === 'mcq' || saved.typeFilter === 'short'
      ? saved.typeFilter
      : 'all';
  const tierFilter =
    saved.tierFilter === 'Easy' || saved.tierFilter === 'Medium' || saved.tierFilter === 'Hard'
      ? saved.tierFilter
      : 'all';
  return {
    chapterId,
    browseAll: Boolean(saved.browseAll),
    typeFilter,
    tierFilter,
    viewMode: saved.viewMode === 'flashcards' ? 'flashcards' : 'list',
    deckIndex: typeof saved.deckIndex === 'number' && saved.deckIndex >= 0 ? saved.deckIndex : 0,
    diagramsOnly: Boolean(saved.diagramsOnly),
    bookmarkedOnly: Boolean(saved.bookmarkedOnly),
    unstudiedOnly: Boolean(saved.unstudiedOnly),
    notesOnly: Boolean(saved.notesOnly),
    flaggedNotesOnly: Boolean(saved.flaggedNotesOnly),
    showCheatSheet: Boolean(saved.showCheatSheet),
  };
}

export function saveStudyState(state: PersistedStudyState): void {
  safeWrite(KEYS.studyState, state);
}

export function clearAllProgress(): void {
  try {
    window.localStorage.removeItem(KEYS.bookmarks);
    window.localStorage.removeItem(KEYS.studiedIds);
    window.localStorage.removeItem(KEYS.activeExam);
    window.localStorage.removeItem(KEYS.activeSelfTest);
    window.localStorage.removeItem(KEYS.studyState);
    window.localStorage.removeItem(KEYS.lastResult);
    window.localStorage.removeItem(KEYS.history);
    window.localStorage.removeItem(KEYS.mistakes);
    window.localStorage.removeItem(KEYS.notes);
    window.localStorage.removeItem(KEYS.daily);
  } catch {
    // ignore
  }
}
