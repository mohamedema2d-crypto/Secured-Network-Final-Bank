import { ALL_QUESTIONS, CHAPTERS, QUESTION_MAP } from '../data/questions';
import type {
  ChapterId,
  ChapterScore,
  ExamSession,
  OverallScore,
  Question,
  QuestionType,
  Tier,
  UserResponse,
} from '../types';

export const EXAM_DURATION_SECONDS = 120 * 60; // 120 minutes
export const EXAM_COMPOSITION = {
  mcq: 20,
  tf: 20,
  short: 4,
} as const;

export const WARNING_THIRTY_MIN = 30 * 60;
export const WARNING_FIVE_MIN = 5 * 60;

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface StudyFilterOptions {
  chapterId?: ChapterId | 'all';
  type?: QuestionType | 'all';
  tier?: Tier | 'all';
  search?: string;
  bookmarkedOnly?: boolean;
  diagramsOnly?: boolean;
  flaggedNotesOnly?: boolean;
  bookmarkedIds?: string[];
}

export function filterQuestions(
  questions: Question[],
  options: StudyFilterOptions
): Question[] {
  const q = (options.search ?? '').trim().toLowerCase();
  const bookmarkSet = new Set(options.bookmarkedIds ?? []);

  return questions.filter((item) => {
    if (options.chapterId && options.chapterId !== 'all' && item.chapterId !== options.chapterId) {
      return false;
    }
    if (options.type && options.type !== 'all' && item.type !== options.type) {
      return false;
    }
    if (options.tier && options.tier !== 'all' && item.tier !== options.tier) {
      return false;
    }
    if (options.bookmarkedOnly && !bookmarkSet.has(item.id)) {
      return false;
    }
    if (options.diagramsOnly && !item.diagramId) {
      return false;
    }
    if (options.flaggedNotesOnly && !item.sourceNote) {
      return false;
    }
    if (q) {
      const haystacks: string[] = [
        item.id,
        item.sourceLabel,
        item.questionEn,
        item.questionAr,
        item.explanationEn,
        item.explanationAr,
        item.memoryHookAr ?? '',
        item.tag ?? '',
      ];
      if (item.type === 'mcq') {
        item.options.forEach((opt) => {
          haystacks.push(opt.textEn, opt.textAr);
        });
      } else if (item.type === 'tf') {
        haystacks.push(item.quickFixEn ?? '', item.quickFixAr ?? '');
      } else {
        haystacks.push(item.modelAnswerEn, item.modelAnswerAr);
      }
      if (!haystacks.some((text) => text.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });
}

export function generateExamQuestionIds(
  questions: Question[] = ALL_QUESTIONS,
  rng: () => number = Math.random
): string[] {
  const mcqs = shuffleArray(
    questions.filter((q) => q.type === 'mcq'),
    rng
  ).slice(0, EXAM_COMPOSITION.mcq);

  const tfs = shuffleArray(
    questions.filter((q) => q.type === 'tf'),
    rng
  ).slice(0, EXAM_COMPOSITION.tf);

  const shorts = shuffleArray(
    questions.filter((q) => q.type === 'short'),
    rng
  ).slice(0, EXAM_COMPOSITION.short);

  // Ordered cleanly by exam section: MCQ (20) -> True/False (20) -> Short Answer (4)
  return [...mcqs, ...tfs, ...shorts].map((q) => q.id);
}

export const TIMER_PRESET_MINUTES = [0, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180] as const;

export interface CustomTypeCounts {
  mcq: number;
  tf: number;
  short: number;
}

export function generateCustomSessionIds(
  counts: CustomTypeCounts,
  options?: {
    chapterId?: ChapterId | 'all';
    tier?: Tier | 'all';
    shuffle?: boolean;
    questions?: Question[];
    rng?: () => number;
  }
): string[] {
  const pool = options?.questions ?? ALL_QUESTIONS;
  const chapterId = options?.chapterId ?? 'all';
  const tier = options?.tier ?? 'all';
  const shouldShuffle = options?.shuffle ?? true;
  const rng = options?.rng ?? Math.random;

  const scoped = pool.filter((q) => chapterId === 'all' || q.chapterId === chapterId);

  const pick = (items: Question[], n: number) => {
    const safeN = Math.max(0, Math.min(Math.floor(n), items.length));
    if (safeN === 0) return [];
    return (shouldShuffle ? shuffleArray(items, rng) : items).slice(0, safeN);
  };

  const mcqs = pick(scoped.filter((q) => q.type === 'mcq'), counts.mcq);
  const tfs = pick(
    scoped.filter((q) => q.type === 'tf' && (tier === 'all' || q.tier === tier)),
    counts.tf
  );
  const shorts = pick(scoped.filter((q) => q.type === 'short'), counts.short);

  return [...mcqs, ...tfs, ...shorts].map((q) => q.id);
}

export function createExamSession(
  now: number = Date.now(),
  rng: () => number = Math.random
): ExamSession {
  return {
    id: `exam-${now}`,
    mode: 'exam',
    title: 'Secured Network Final Bank Exam Simulation',
    questionIds: generateExamQuestionIds(ALL_QUESTIONS, rng),
    responses: {},
    flaggedIds: [],
    doneIds: [],
    currentIndex: 0,
    startedAt: now,
    durationSeconds: EXAM_DURATION_SECONDS,
    endsAt: now + EXAM_DURATION_SECONDS * 1000,
    isTimed: true,
    warningsShown: {
      thirtyMin: false,
      fiveMin: false,
    },
  };
}

export function createCustomExamSession(
  counts: CustomTypeCounts,
  durationMinutes: number,
  options?: {
    chapterId?: ChapterId | 'all';
    tier?: Tier | 'all';
    shuffle?: boolean;
    now?: number;
    rng?: () => number;
  }
): ExamSession {
  const now = options?.now ?? Date.now();
  const safeMinutes = Math.max(0, Math.min(300, Math.round(durationMinutes)));
  const isTimed = safeMinutes > 0;
  const durationSeconds = safeMinutes * 60;
  const questionIds = generateCustomSessionIds(counts, {
    chapterId: options?.chapterId,
    tier: options?.tier,
    shuffle: options?.shuffle,
    rng: options?.rng,
  });

  const isOfficial =
    counts.mcq === EXAM_COMPOSITION.mcq &&
    counts.tf === EXAM_COMPOSITION.tf &&
    counts.short === EXAM_COMPOSITION.short &&
    safeMinutes === 120 &&
    (options?.chapterId ?? 'all') === 'all';

  return {
    id: `exam-${now}`,
    mode: 'exam',
    title: isOfficial
      ? 'Secured Network Final Bank Exam Simulation'
      : `Secured Network Final Bank Custom Exam (${questionIds.length} Qs)`,
    questionIds,
    responses: {},
    flaggedIds: [],
    doneIds: [],
    currentIndex: 0,
    startedAt: now,
    durationSeconds,
    endsAt: isTimed ? now + durationSeconds * 1000 : now + 365 * 24 * 3600 * 1000,
    isTimed,
    warningsShown: {
      thirtyMin: !isTimed || durationSeconds <= WARNING_THIRTY_MIN,
      fiveMin: !isTimed || durationSeconds <= WARNING_FIVE_MIN,
    },
  };
}

export function generateSelfTestQuestionIds(
  chapterId: ChapterId | 'all',
  types: QuestionType[],
  count: number,
  questions: Question[] = ALL_QUESTIONS,
  rng: () => number = Math.random
): string[] {
  const typeSet = new Set(types.length > 0 ? types : ['tf', 'mcq', 'short']);
  const pool = questions.filter(
    (q) => (chapterId === 'all' || q.chapterId === chapterId) && typeSet.has(q.type)
  );
  return shuffleArray(pool, rng)
    .slice(0, Math.max(1, Math.min(count, pool.length)))
    .map((q) => q.id);
}

export function isQuestionAnswered(question: Question, response?: UserResponse): boolean {
  if (!response) return false;
  if (question.type === 'tf') return typeof response.tfAnswer === 'boolean';
  if (question.type === 'mcq') return typeof response.mcqAnswer === 'string';
  return Boolean(response.shortText && response.shortText.trim().length > 0);
}

export function scoreSingleQuestion(question: Question, response?: UserResponse): {
  earned: number;
  max: number;
  pending: boolean;
  isMistake: boolean;
} {
  if (question.type === 'tf') {
    const correct = response?.tfAnswer === question.answer;
    return { earned: correct ? 1 : 0, max: 1, pending: false, isMistake: !correct };
  }
  if (question.type === 'mcq') {
    const correct = response?.mcqAnswer === question.correctLabel;
    return { earned: correct ? 1 : 0, max: 1, pending: false, isMistake: !correct };
  }
  // Short answer requires student self-grading
  if (!response?.selfGrade) {
    return { earned: 0, max: 1, pending: true, isMistake: false };
  }
  if (response.selfGrade === 'correct') {
    return { earned: 1, max: 1, pending: false, isMistake: false };
  }
  if (response.selfGrade === 'partial') {
    return { earned: 0.5, max: 1, pending: false, isMistake: true };
  }
  return { earned: 0, max: 1, pending: false, isMistake: true };
}

export function calculateSessionScore(
  questionIds: string[],
  responses: Record<string, UserResponse>,
  questionMap: Record<string, Question> = QUESTION_MAP
): OverallScore {
  let objectiveEarned = 0;
  let objectiveTotal = 0;
  let shortEarned = 0;
  let shortTotal = 0;
  let shortPending = 0;
  const mistakeIds: string[] = [];

  const chapterBuckets = new Map<ChapterId, {
    earned: number;
    total: number;
    pendingShort: number;
    questionIds: string[];
  }>();

  for (const ch of CHAPTERS) {
    chapterBuckets.set(ch.id, { earned: 0, total: 0, pendingShort: 0, questionIds: [] });
  }

  for (const id of questionIds) {
    const q = questionMap[id];
    if (!q) continue;
    const result = scoreSingleQuestion(q, responses[id]);

    if (q.type === 'short') {
      shortTotal += result.max;
      shortEarned += result.earned;
      if (result.pending) shortPending += 1;
    } else {
      objectiveTotal += result.max;
      objectiveEarned += result.earned;
    }

    if (result.isMistake) {
      mistakeIds.push(id);
    }

    const bucket = chapterBuckets.get(q.chapterId);
    if (bucket) {
      bucket.total += result.max;
      bucket.earned += result.earned;
      if (result.pending) bucket.pendingShort += 1;
      bucket.questionIds.push(id);
    }
  }

  const earned = objectiveEarned + shortEarned;
  const total = objectiveTotal + shortTotal;
  const gradedTotal = total - shortPending;
  const percentage = gradedTotal > 0 ? Math.round((earned / gradedTotal) * 100) : 0;

  const chapterScores: ChapterScore[] = CHAPTERS.map((ch) => {
    const b = chapterBuckets.get(ch.id)!;
    const chGraded = b.total - b.pendingShort;
    return {
      chapterId: ch.id,
      earned: b.earned,
      total: b.total,
      pendingShort: b.pendingShort,
      percentage: chGraded > 0 ? Math.round((b.earned / chGraded) * 100) : 0,
      questionIds: b.questionIds,
    };
  }).filter((c) => c.total > 0);

  return {
    earned,
    total,
    objectiveEarned,
    objectiveTotal,
    shortEarned,
    shortTotal,
    shortPending,
    percentage,
    mistakeIds,
    chapterScores,
  };
}

export function getRemainingSeconds(endsAt: number, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function evaluateTimerWarning(
  remainingSeconds: number,
  alreadyShown: { thirtyMin: boolean; fiveMin: boolean }
): 'thirty' | 'five' | null {
  if (remainingSeconds <= 0) return null;
  if (remainingSeconds <= WARNING_FIVE_MIN && !alreadyShown.fiveMin) {
    return 'five';
  }
  if (remainingSeconds <= WARNING_THIRTY_MIN && !alreadyShown.thirtyMin) {
    return 'thirty';
  }
  return null;
}

export function shouldCelebrateConfetti(score: OverallScore): boolean {
  return score.total > 0 && score.shortPending === 0 && score.percentage > 85;
}
