import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  CircleDot,
  Clock,
  EyeOff,
  FileDown,
  FileText,
  Flame,
  Grid2x2,
  ListChecks,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  ToggleLeft,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS, QUESTION_MAP } from '../data/questions';
import type {
  ChapterId,
  LanguageMode,
  Question,
  SelfGrade,
  SessionResult,
  Tier,
  UserResponse,
} from '../types';
import {
  formatClock,
  generateCustomSessionIds,
  shuffleArray,
} from '../utils/examLogic';
import { playCorrectSound, playWrongSound } from '../utils/sound';
import {
  loadActiveSelfTest,
  loadQuizPrefs,
  saveActiveSelfTest,
  saveQuizPrefs,
} from '../utils/storage';
import { BilingualText } from './BilingualText';
import { BubbleSheet, getObjectiveQuestionCount } from './BubbleSheet';
import { DiagramRenderer } from './DiagramRenderer';
import { PrintPdfModal } from './PrintPdfModal';
import testThreatScannerImg from '../assets/images/test_threat_scanner_1798579085714.jpg';

function buildOptionOrderMaps(
  ids: string[] | null | undefined,
  enabled: boolean
): {
  mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>;
  tfOrderMap: Record<string, boolean[]>;
} {
  const mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]> = {};
  const tfOrderMap: Record<string, boolean[]> = {};
  if (!enabled || !ids || ids.length === 0) return { mcqOrderMap, tfOrderMap };
  for (const id of ids) {
    const q = QUESTION_MAP[id];
    if (!q) continue;
    if (q.type === 'mcq') {
      mcqOrderMap[id] = shuffleArray(q.options.map((o) => o.label));
    } else if (q.type === 'tf') {
      tfOrderMap[id] = shuffleArray([true, false]);
    }
  }
  return { mcqOrderMap, tfOrderMap };
}

export type SelfTestFocus =
  | 'mixed'
  | 'tf'
  | 'mcq'
  | 'short'
  | 'diagrams'
  | 'hard'
  | 'bookmarks'
  | 'mistakes';

interface SelfTestViewProps {
  language: LanguageMode;
  initialQuestionIds?: string[] | null;
  initialFocus?: SelfTestFocus;
  initialChapter?: ChapterId | 'all';
  bookmarkedIds: string[];
  mistakeIds: string[];
  studiedIds?: string[];
  onToggleStudied?: (id: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRecordOutcome?: (questionId: string, isCorrect: boolean) => void;
  onFinish: (result: SessionResult) => void;
  onClearInitial?: () => void;
  onBack?: () => void;
}

const TEST_TIME_PRESETS = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120] as const;

const FOCUS_CARDS: {
  id: SelfTestFocus;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  icon: typeof Sparkles;
}[] = [
  {
    id: 'mixed',
    titleEn: 'Mixed Practice',
    titleAr: 'اختبار شامل (مخصص)',
    descEn: 'Pick exact counts per type',
    descAr: 'حدد عدد كل نوع بنفسك',
    icon: Sparkles,
  },
  {
    id: 'tf',
    titleEn: 'True / False',
    titleAr: 'صح وغلط فقط',
    descEn: 'Spot rule traps fast',
    descAr: 'أسئلة صح/غلط',
    icon: ToggleLeft,
  },
  {
    id: 'mcq',
    titleEn: 'Multiple Choice',
    titleAr: 'اختياري فقط',
    descEn: 'Elimination & recall',
    descAr: 'أسئلة الاختياري',
    icon: ListChecks,
  },
  {
    id: 'short',
    titleEn: 'Short Answer',
    titleAr: 'مقالي وتعاريف',
    descEn: 'Self-grade model answers',
    descAr: 'تقييم ذاتي للإجابة',
    icon: FileText,
  },
  {
    id: 'diagrams',
    titleEn: '6 Diagrams',
    titleAr: 'الرسومات الـ 6',
    descEn: 'Visual exam drawings',
    descAr: 'أسئلة الرسم فقط',
    icon: Grid2x2,
  },
  {
    id: 'hard',
    titleEn: 'Hard / Traps',
    titleAr: 'المستوى الصعب',
    descEn: 'Challenging T/F tier',
    descAr: 'الفخاخ والأسئلة الصعبة',
    icon: Zap,
  },
  {
    id: 'bookmarks',
    titleEn: 'Bookmarked',
    titleAr: 'المحفوظة',
    descEn: 'Your saved list',
    descAr: 'الأسئلة المحفوظة',
    icon: Bookmark,
  },
  {
    id: 'mistakes',
    titleEn: 'Mistakes Bank',
    titleAr: 'بنك الأخطاء',
    descEn: 'Fix weak spots',
    descAr: 'أخطاؤك السابقة فقط',
    icon: AlertCircle,
  },
];

function filterByFocus(
  questions: Question[],
  focus: SelfTestFocus,
  chapter: ChapterId | 'all',
  tier: Tier | 'all',
  bookmarkedIds: string[],
  mistakeIds: string[]
): Question[] {
  const bSet = new Set(bookmarkedIds);
  const mSet = new Set(mistakeIds);

  return questions.filter((q) => {
    if (chapter !== 'all' && q.chapterId !== chapter) return false;
    if (focus === 'tf') {
      if (q.type !== 'tf') return false;
      if (tier !== 'all' && q.tier !== tier) return false;
      return true;
    }
    if (focus === 'mcq') return q.type === 'mcq';
    if (focus === 'short') return q.type === 'short';
    if (focus === 'diagrams') return Boolean(q.diagramId);
    if (focus === 'hard') return q.tier === 'Hard';
    if (focus === 'bookmarks') return bSet.has(q.id);
    if (focus === 'mistakes') return mSet.has(q.id);
    if (tier !== 'all' && q.tier && q.tier !== tier) return false;
    return true;
  });
}

export function SelfTestView({
  language,
  initialQuestionIds = null,
  initialFocus = 'mixed',
  initialChapter = 'all',
  bookmarkedIds,
  mistakeIds,
  studiedIds = [],
  onToggleStudied,
  soundEnabled,
  onToggleSound,
  onRecordOutcome,
  onFinish,
  onClearInitial,
  onBack,
}: SelfTestViewProps) {
  const hasFreshInitial = Boolean(initialQuestionIds && initialQuestionIds.length > 0);
  const [savedSession] = useState(() => (hasFreshInitial ? null : loadActiveSelfTest()));
  const validFocusIds = useMemo(
    () => new Set<SelfTestFocus>(FOCUS_CARDS.map((c) => c.id)),
    []
  );
  const restoredFocus: SelfTestFocus =
    savedSession && validFocusIds.has(savedSession.focus as SelfTestFocus)
      ? (savedSession.focus as SelfTestFocus)
      : initialFocus;

  const [focus, setFocus] = useState<SelfTestFocus>(
    savedSession ? restoredFocus : initialFocus
  );
  const [selectedChapter, setSelectedChapter] = useState<ChapterId | 'all'>(
    savedSession ? savedSession.selectedChapter : initialChapter
  );
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>('all');
  const [requestedCount, setRequestedCount] = useState<number>(10);
  const [customMcq, setCustomMcq] = useState<number>(5);
  const [customTf, setCustomTf] = useState<number>(5);
  const [customShort, setCustomShort] = useState<number>(0);
  const [durationMinutes, setDurationMinutes] = useState<number>(0);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('0');
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(
    () => loadQuizPrefs().shuffleOptions
  );
  const [feedbackMode, setFeedbackMode] = useState<'instant' | 'deferred'>(
    () => loadQuizPrefs().feedbackMode
  );

  const [sessionIds, setSessionIds] = useState<string[] | null>(
    hasFreshInitial ? initialQuestionIds : (savedSession?.sessionIds ?? null)
  );
  const [sessionFeedbackMode, setSessionFeedbackMode] = useState<'instant' | 'deferred'>(() =>
    savedSession ? savedSession.sessionFeedbackMode : loadQuizPrefs().feedbackMode
  );
  const [orderMaps, setOrderMaps] = useState<{
    mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>;
    tfOrderMap: Record<string, boolean[]>;
  }>(() =>
    savedSession
      ? {
          mcqOrderMap: savedSession.mcqOrderMap,
          tfOrderMap: savedSession.tfOrderMap,
        }
      : buildOptionOrderMaps(initialQuestionIds, loadQuizPrefs().shuffleOptions)
  );
  const mcqOrderMap = orderMaps.mcqOrderMap;
  const tfOrderMap = orderMaps.tfOrderMap;
  const [sessionTimedSeconds, setSessionTimedSeconds] = useState<number>(
    savedSession ? savedSession.sessionTimedSeconds : 0
  );
  const [startedAt, setStartedAt] = useState<number>(() =>
    savedSession ? savedSession.startedAt : Date.now()
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (savedSession && savedSession.sessionTimedSeconds > 0) {
      const endsAt = savedSession.startedAt + savedSession.sessionTimedSeconds * 1000;
      return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    }
    return 0;
  });
  const [currentIndex, setCurrentIndex] = useState<number>(
    savedSession ? savedSession.currentIndex : 0
  );
  const [responses, setResponses] = useState<Record<string, UserResponse>>(
    savedSession ? savedSession.responses : {}
  );
  const [doneIds, setDoneIds] = useState<string[]>(savedSession ? savedSession.doneIds : []);
  const [revealedShort, setRevealedShort] = useState<boolean>(false);
  const [feedbackAnim, setFeedbackAnim] = useState<'pulse' | 'shake' | null>(null);
  const [streak, setStreak] = useState<number>(savedSession ? savedSession.streak : 0);
  const [showMobileBubble, setShowMobileBubble] = useState<boolean>(false);
  const [printOpen, setPrintOpen] = useState<boolean>(false);

  const finishedRef = useRef(false);
  const isDeferred = sessionFeedbackMode === 'deferred';

  // Persist active Self-Test progress so mobile Desktop/Mobile reloads never lose a quiz
  useEffect(() => {
    if (finishedRef.current) return;
    if (!sessionIds || sessionIds.length === 0) return;
    saveActiveSelfTest({
      sessionIds,
      focus,
      selectedChapter,
      sessionFeedbackMode,
      mcqOrderMap: orderMaps.mcqOrderMap,
      tfOrderMap: orderMaps.tfOrderMap,
      sessionTimedSeconds,
      startedAt,
      currentIndex,
      responses,
      doneIds,
      streak,
    });
  }, [
    sessionIds,
    focus,
    selectedChapter,
    sessionFeedbackMode,
    orderMaps,
    sessionTimedSeconds,
    startedAt,
    currentIndex,
    responses,
    doneIds,
    streak,
  ]);

  const updateShuffleOptions = useCallback((next: boolean) => {
    setShuffleOptions(next);
    saveQuizPrefs({ ...loadQuizPrefs(), shuffleOptions: next });
  }, []);

  const updateFeedbackMode = useCallback((next: 'instant' | 'deferred') => {
    setFeedbackMode(next);
    saveQuizPrefs({ ...loadQuizPrefs(), feedbackMode: next });
  }, []);

  const focusCounts = useMemo(() => {
    const out: Record<SelfTestFocus, number> = {
      mixed: 0,
      tf: 0,
      mcq: 0,
      short: 0,
      diagrams: 0,
      hard: 0,
      bookmarks: 0,
      mistakes: 0,
    };
    for (const card of FOCUS_CARDS) {
      out[card.id] = filterByFocus(
        ALL_QUESTIONS,
        card.id,
        selectedChapter,
        card.id === 'tf' ? tierFilter : 'all',
        bookmarkedIds,
        mistakeIds
      ).length;
    }
    return out;
  }, [selectedChapter, tierFilter, bookmarkedIds, mistakeIds]);

  const mixedMax = useMemo(() => {
    const scoped = ALL_QUESTIONS.filter(
      (q) => selectedChapter === 'all' || q.chapterId === selectedChapter
    );
    return {
      mcq: scoped.filter((q) => q.type === 'mcq').length,
      tf: scoped.filter((q) => q.type === 'tf' && (tierFilter === 'all' || q.tier === tierFilter)).length,
      short: scoped.filter((q) => q.type === 'short').length,
    };
  }, [selectedChapter, tierFilter]);

  const effMcq = Math.min(customMcq, mixedMax.mcq);
  const effTf = Math.min(customTf, mixedMax.tf);
  const effShort = Math.min(customShort, mixedMax.short);
  const mixedTotal = effMcq + effTf + effShort;

  const poolQuestions = useMemo(
    () =>
      filterByFocus(
        ALL_QUESTIONS,
        focus,
        selectedChapter,
        focus === 'tf' ? tierFilter : 'all',
        bookmarkedIds,
        mistakeIds
      ),
    [focus, selectedChapter, tierFilter, bookmarkedIds, mistakeIds]
  );

  const availablePoolCount = focus === 'mixed' ? mixedTotal : poolQuestions.length;
  const targetStartCount =
    focus === 'mixed'
      ? mixedTotal
      : Math.max(0, Math.min(requestedCount, poolQuestions.length));

  const completeSession = useCallback(() => {
    if (!sessionIds || sessionIds.length === 0 || finishedRef.current) return;
    finishedRef.current = true;
    const focusTitle = FOCUS_CARDS.find((c) => c.id === focus)?.titleEn ?? 'Self-Test';
    const result: SessionResult = {
      id: `selftest-${Date.now()}`,
      mode: 'self-test',
      title:
        selectedChapter === 'all'
          ? `Test · ${focusTitle}`
          : `Test · ${focusTitle} (${CHAPTERS.find((c) => c.id === selectedChapter)?.titleEn ?? ''})`,
      questionIds: sessionIds,
      responses,
      submittedAt: Date.now(),
      timeTakenSeconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
    };
    saveActiveSelfTest(null);
    onClearInitial?.();
    onFinish(result);
  }, [sessionIds, focus, selectedChapter, responses, startedAt, onClearInitial, onFinish]);

  // Optional Self-Test countdown timer
  useEffect(() => {
    if (!sessionIds || sessionIds.length === 0 || sessionTimedSeconds <= 0) return;
    const endsAt = startedAt + sessionTimedSeconds * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0 && !finishedRef.current) {
        completeSession();
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sessionIds, sessionTimedSeconds, startedAt, completeSession]);

  const startTest = () => {
    finishedRef.current = false;
    let ids: string[] = [];
    if (focus === 'mixed') {
      if (mixedTotal === 0) return;
      ids = generateCustomSessionIds(
        { mcq: effMcq, tf: effTf, short: effShort },
        { chapterId: selectedChapter, tier: tierFilter, shuffle: shuffleOrder }
      );
    } else {
      if (poolQuestions.length === 0) return;
      const count = Math.max(1, Math.min(requestedCount, poolQuestions.length));
      const ordered = shuffleOrder ? shuffleArray(poolQuestions) : poolQuestions;
      ids = ordered.slice(0, count).map((q) => q.id);
    }
    const secs = durationMinutes > 0 ? durationMinutes * 60 : 0;
    setSessionIds(ids);
    setSessionFeedbackMode(feedbackMode);
    setOrderMaps(buildOptionOrderMaps(ids, shuffleOptions));
    setSessionTimedSeconds(secs);
    setRemainingSeconds(secs);
    setStartedAt(Date.now());
    setCurrentIndex(0);
    setResponses({});
    setDoneIds([]);
    setRevealedShort(false);
    setFeedbackAnim(null);
    setStreak(0);
    onClearInitial?.();
  };

  const resetToSetup = () => {
    finishedRef.current = false;
    saveActiveSelfTest(null);
    setSessionIds(null);
    setSessionFeedbackMode(loadQuizPrefs().feedbackMode);
    setOrderMaps({ mcqOrderMap: {}, tfOrderMap: {} });
    setSessionTimedSeconds(0);
    setRemainingSeconds(0);
    setResponses({});
    setDoneIds([]);
    setCurrentIndex(0);
    setRevealedShort(false);
    setFeedbackAnim(null);
    setStreak(0);
    onClearInitial?.();
  };

  const hasSession = Boolean(sessionIds && sessionIds.length > 0);
  const currentId = hasSession ? sessionIds![currentIndex] : '';
  const question = hasSession ? QUESTION_MAP[currentId] : undefined;
  const currentResp = hasSession ? responses[currentId] : undefined;
  const isLast = hasSession ? currentIndex === sessionIds!.length - 1 : false;
  const progressPct = hasSession ? ((currentIndex + 1) / sessionIds!.length) * 100 : 0;
  const isDone = currentId ? doneIds.includes(currentId) || studiedIds.includes(currentId) : false;

  const isAnswered = question
    ? question.type === 'tf'
      ? typeof currentResp?.tfAnswer === 'boolean'
      : question.type === 'mcq'
        ? Boolean(currentResp?.mcqAnswer)
        : Boolean(currentResp?.selfGrade)
    : false;

  const toggleCurrentDone = useCallback(() => {
    if (!currentId) return;
    setDoneIds((prev) =>
      prev.includes(currentId) ? prev.filter((id) => id !== currentId) : [...prev, currentId]
    );
    onToggleStudied?.(currentId);
  }, [currentId, onToggleStudied]);

  const handleTFSelectById = useCallback(
    (qId: string, val: boolean, targetIndex: number) => {
      const targetQ = QUESTION_MAP[qId];
      if (!targetQ || targetQ.type !== 'tf') return;
      if (!isDeferred && typeof responses[qId]?.tfAnswer === 'boolean') return;
      setResponses((prev) => ({
        ...prev,
        [qId]: { ...prev[qId], tfAnswer: val },
      }));
      setRevealedShort(false);
      setCurrentIndex(targetIndex);
      if (isDeferred) {
        setFeedbackAnim(null);
        return;
      }
      const isCorrect = val === targetQ.answer;
      setFeedbackAnim(isCorrect ? 'pulse' : 'shake');
      setStreak((s) => (isCorrect ? s + 1 : 0));
      if (isCorrect) playCorrectSound(soundEnabled);
      else playWrongSound(soundEnabled);
      onRecordOutcome?.(qId, isCorrect);
    },
    [isDeferred, responses, soundEnabled, onRecordOutcome]
  );

  const handleMCQSelectById = useCallback(
    (qId: string, label: 'A' | 'B' | 'C' | 'D', targetIndex: number) => {
      const targetQ = QUESTION_MAP[qId];
      if (!targetQ || targetQ.type !== 'mcq') return;
      if (!isDeferred && responses[qId]?.mcqAnswer) return;
      setResponses((prev) => ({
        ...prev,
        [qId]: { ...prev[qId], mcqAnswer: label },
      }));
      setRevealedShort(false);
      setCurrentIndex(targetIndex);
      if (isDeferred) {
        setFeedbackAnim(null);
        return;
      }
      const isCorrect = label === targetQ.correctLabel;
      setFeedbackAnim(isCorrect ? 'pulse' : 'shake');
      setStreak((s) => (isCorrect ? s + 1 : 0));
      if (isCorrect) playCorrectSound(soundEnabled);
      else playWrongSound(soundEnabled);
      onRecordOutcome?.(qId, isCorrect);
    },
    [isDeferred, responses, soundEnabled, onRecordOutcome]
  );

  const handleTFSelect = useCallback(
    (val: boolean) => {
      if (!question || question.type !== 'tf') return;
      if (!isDeferred && isAnswered) return;
      handleTFSelectById(currentId, val, currentIndex);
    },
    [isDeferred, isAnswered, question, currentId, currentIndex, handleTFSelectById]
  );

  const handleMCQSelect = useCallback(
    (label: 'A' | 'B' | 'C' | 'D') => {
      if (!question || question.type !== 'mcq') return;
      if (!isDeferred && isAnswered) return;
      handleMCQSelectById(currentId, label, currentIndex);
    },
    [isDeferred, isAnswered, question, currentId, currentIndex, handleMCQSelectById]
  );

  const handleShortGrade = useCallback(
    (grade: SelfGrade) => {
      if (!currentId) return;
      setResponses((prev) => ({
        ...prev,
        [currentId]: { ...prev[currentId], selfGrade: grade },
      }));
      const ok = grade === 'correct';
      setFeedbackAnim(ok ? 'pulse' : 'shake');
      setStreak((s) => (ok ? s + 1 : 0));
      if (ok) playCorrectSound(soundEnabled);
      else playWrongSound(soundEnabled);
      onRecordOutcome?.(currentId, ok);
    },
    [currentId, soundEnabled, onRecordOutcome]
  );

  const handleNext = useCallback(() => {
    if (!sessionIds || sessionIds.length === 0) return;
    setFeedbackAnim(null);
    setRevealedShort(false);
    if (isLast) {
      completeSession();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }, [isLast, sessionIds, completeSession]);

  useEffect(() => {
    if (!hasSession || !question) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Enter' && isAnswered) {
        e.preventDefault();
        handleNext();
        return;
      }
      if ((isDeferred || !isAnswered) && question.type === 'tf') {
        if (e.key.toLowerCase() === 't') handleTFSelect(true);
        if (e.key.toLowerCase() === 'f') handleTFSelect(false);
      } else if ((isDeferred || !isAnswered) && question.type === 'mcq') {
        const idxMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        const pos = idxMap[e.key];
        if (pos !== undefined) {
          const orderForQ = mcqOrderMap[question.id];
          const canonicalLabel = orderForQ?.[pos] ?? question.options[pos]?.label;
          if (canonicalLabel) handleMCQSelect(canonicalLabel);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasSession, question, isDeferred, isAnswered, mcqOrderMap, handleNext, handleTFSelect, handleMCQSelect]);

  // Setup Screen
  if (!sessionIds || sessionIds.length === 0 || !question) {
    const countOptions = [5, 10, 15, 20, 30, poolQuestions.length].filter(
      (v, i, arr) => v > 0 && v <= poolQuestions.length && arr.indexOf(v) === i
    );

    const mixedRows = [
      {
        key: 'mcq' as const,
        labelEn: 'MCQ',
        labelAr: 'اختياري',
        value: effMcq,
        max: mixedMax.mcq,
        setter: setCustomMcq,
      },
      {
        key: 'tf' as const,
        labelEn: 'True / False',
        labelAr: 'صح / غلط',
        value: effTf,
        max: mixedMax.tf,
        setter: setCustomTf,
      },
      {
        key: 'short' as const,
        labelEn: 'Short Answer',
        labelAr: 'مقالي',
        value: effShort,
        max: mixedMax.short,
        setter: setCustomShort,
      },
    ];

    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 pb-24 lg:pb-16 space-y-6">
        <div className="masthead-dark rounded-3xl grid grid-cols-1 sm:grid-cols-12 items-stretch text-slate-100">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 h-60 w-60 rounded-full blur-[90px] opacity-30"
            style={{ background: 'radial-gradient(circle, var(--accent-secondary) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 sm:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-2.5">
            <p className="text-xs font-semibold" style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}>
              {language !== 'en'
                ? 'اختبار مخصص · تحكّم كامل في الوقت والعدد والنوع'
                : 'Targeted Self-Test · Custom Timer & Question Counts'}
            </p>
            <BilingualText
              as="h1"
              language={language}
              en="Test Mode"
              ar="وضع اختبار نفسك"
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              arClassName="text-sm sm:text-base font-medium text-slate-200"
            />
            <BilingualText
              as="p"
              language={language}
              en="Choose a category or mix exact counts of MCQ, T/F, and Short Answer with an optional countdown timer and Done checkmarks."
              ar="اختار نوعية معينة أو حدد عدد أسئلة كل نوع مع إمكانية ضبط الوقت ووضع علامة إنهاء لكل سؤال."
              className="text-sm text-slate-300 leading-relaxed pt-1"
              arClassName="text-sm text-slate-300"
            />
          </div>
          <div className="relative sm:col-span-5 min-h-[170px] bg-[#0C1722] border-t sm:border-t-0 sm:border-l border-white/10 overflow-hidden animate-scan-line">
            <img
              src={testThreatScannerImg}
              alt="Cybersecurity analyst monitor displaying network radar scan rings and packet waveform analysis"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover animate-ken-burns"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071022]/55 via-transparent to-transparent hidden sm:block"
            />
          </div>
        </div>

        <section className="clean-card rounded-3xl p-5 sm:p-7 space-y-6">
          {/* 1. Focus Category Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {language !== 'en'
                  ? '1. نوعية الأسئلة · Question Category'
                  : '1. Choose Question Category'}
              </h2>
              <span dir={language !== 'en' ? 'rtl' : 'ltr'} className="font-mono-num text-xs font-semibold text-brand">
                {availablePoolCount} {language !== 'en' ? 'سؤال' : 'selected'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FOCUS_CARDS.map((card) => {
                const Icon = card.icon;
                const count = focusCounts[card.id];
                const active = focus === card.id;
                const disabled = count === 0;
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setFocus(card.id);
                      if (card.id !== 'tf' && card.id !== 'mixed') setTierFilter('all');
                    }}
                    className={`rounded-2xl border p-3.5 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? 'border-[var(--accent-primary)] bg-brand-soft shadow-xs ring-1 ring-[var(--accent-primary)]/25'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-brand' : 'text-[var(--text-muted)]'}`}
                      />
                      <span
                        className={`font-mono-num text-[11px] font-bold ${
                          active ? 'text-brand' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-tight">
                        {language !== 'en' ? card.titleAr : card.titleEn}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {language !== 'en' ? card.descAr : card.descEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Chapter + Tier + Order controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2 border-t border-[var(--border-hairline)]">
            <div className={focus === 'tf' || focus === 'mixed' ? 'sm:col-span-5 space-y-1.5' : 'sm:col-span-8 space-y-1.5'}>
              <label
                htmlFor="selftest-chapter"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {language !== 'en' ? '2. الشابتر · Chapter' : '2. Chapter Scope'}
              </label>
              <select
                id="selftest-chapter"
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value as ChapterId | 'all')}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="all">All Chapters (Mixed)</option>
                {CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch {ch.number}: {ch.titleEn}
                  </option>
                ))}
              </select>
            </div>

            {(focus === 'tf' || focus === 'mixed') && (
              <div className="sm:col-span-3 space-y-1.5">
                <label
                  htmlFor="selftest-tier"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {language !== 'en' ? 'مستوى الصح/غلط' : 'T/F Tier'}
                </label>
                <select
                  id="selftest-tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as Tier | 'all')}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="all">All Tiers</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-4 space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                {language !== 'en' ? 'ترتيب الأسئلة' : 'Order'}
              </span>
              <button
                type="button"
                onClick={() => setShuffleOrder((s) => !s)}
                aria-pressed={shuffleOrder}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  shuffleOrder
                    ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>
                  {shuffleOrder
                    ? language !== 'en' ? 'عشوائي' : 'Shuffled'
                    : language !== 'en' ? 'بالترتيب' : 'Sequential'}
                </span>
              </button>
            </div>
          </div>

          {/* Optional Exam-Style Controls: Shuffle Choices & Deferred Grading */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)]">
            <div className="space-y-1.5">
              <span
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`block text-xs font-semibold text-[var(--text-secondary)] ${
                  language !== 'en' ? 'font-arabic text-right' : ''
                }`}
              >
                {language !== 'en'
                  ? 'أماكن الإجابات (الاختيارات + صح/خطأ)'
                  : 'Answer Choices Order (MCQ + T/F)'}
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => updateShuffleOptions(false)}
                  aria-pressed={!shuffleOptions}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    !shuffleOptions
                      ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'الترتيب الأصلي' : 'Original'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateShuffleOptions(true)}
                  aria-pressed={shuffleOptions}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    shuffleOptions
                      ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Shuffle className="h-3 w-3 shrink-0" />
                  <span className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'تبديل الأماكن' : 'Shuffle Choices'}
                  </span>
                </button>
              </div>
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-[11px] text-[var(--text-muted)] ${
                  language !== 'en' ? 'font-arabic text-right' : ''
                }`}
              >
                {language !== 'en'
                  ? 'يُحفظ تلقائياً ويُطبّق على كل الاختبارات، الشابترات، بنك الأخطاء، ومحاكاة الامتحان.'
                  : 'Saved automatically and applied to all quizzes, chapter tests, mistakes drills, and exams.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <span
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`block text-xs font-semibold text-[var(--text-secondary)] ${
                  language !== 'en' ? 'font-arabic text-right' : ''
                }`}
              >
                {language !== 'en'
                  ? 'موعد معرفة النتيجة'
                  : 'Feedback & Grading'}
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => updateFeedbackMode('instant')}
                  aria-pressed={feedbackMode === 'instant'}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    feedbackMode === 'instant'
                      ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Zap className="h-3 w-3 shrink-0" />
                  <span className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'تصحيح فوري' : 'Instant'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateFeedbackMode('deferred')}
                  aria-pressed={feedbackMode === 'deferred'}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    feedbackMode === 'deferred'
                      ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <EyeOff className="h-3 w-3 shrink-0" />
                  <span className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'بعد الانتهاء' : 'After Finish'}
                  </span>
                </button>
              </div>
              {feedbackMode === 'deferred' && (
                <p
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-[11px] text-[var(--text-muted)] ${
                    language !== 'en' ? 'font-arabic text-right' : ''
                  }`}
                >
                  {language !== 'en'
                    ? 'زي الامتحان: لا تظهر الإجابات أو التصحيح إلا بعد التسليم، وتقدر تغيّر إجابتك بحرية.'
                    : 'Exam-style: no answers or grading shown until you finish, and you can change choices freely.'}
                </p>
              )}
            </div>
          </div>

          {/* 3. Question Count Selection (per-type in Mixed mode, or preset chips for single category) */}
          {focus === 'mixed' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-primary)]">
                  {language !== 'en'
                    ? '3. عدد الأسئلة من كل نوع · Questions per Type'
                    : '3. Questions per Type'}
                </span>
                <span className="font-mono-num font-bold text-brand">
                  Total: {mixedTotal}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {mixedRows.map((row) => (
                  <div
                    key={row.key}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text-primary)]">
                        {language !== 'en' ? `${row.labelEn} · ${row.labelAr}` : row.labelEn}
                      </span>
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        /{row.max}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => row.setter(Math.max(0, row.value - 1))}
                        disabled={row.value <= 0}
                        aria-label={`Decrease ${row.labelEn}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={row.max}
                        value={row.value}
                        onChange={(e) => {
                          const n = parseInt(e.target.value, 10);
                          row.setter(Number.isNaN(n) ? 0 : Math.max(0, Math.min(row.max, n)));
                        }}
                        aria-label={`${row.labelEn} count`}
                        className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1 text-center font-mono-num text-sm font-bold text-[var(--text-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => row.setter(Math.min(row.max, row.value + 1))}
                        disabled={row.value >= row.max}
                        aria-label={`Increase ${row.labelEn}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={row.max}
                      value={row.value}
                      onChange={(e) => row.setter(Number(e.target.value))}
                      aria-label={`${row.labelEn} slider`}
                      className="w-full accent-[var(--accent-primary)] cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  {language !== 'en' ? '3. عدد الأسئلة' : '3. Number of Questions'}
                </span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {poolQuestions.length} available
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {countOptions.map((num) => {
                  const isAll = num === poolQuestions.length && ![5, 10, 15, 20, 30].includes(num);
                  const selected = Math.min(requestedCount, poolQuestions.length) === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRequestedCount(num)}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {isAll ? `All (${num})` : num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Time Limit Picker */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--text-primary)]">
                {language !== 'en' ? '4. الوقت المحدد · Timer' : '4. Timer (Optional)'}
              </span>
              <div className="flex items-center gap-2">
                <label htmlFor="selftest-custom-mins" className="text-[var(--text-muted)]">
                  {language !== 'en' ? 'دقائق مخصصة:' : 'Custom min:'}
                </label>
                <input
                  id="selftest-custom-mins"
                  type="number"
                  min={0}
                  max={240}
                  value={customMinutesInput}
                  onChange={(e) => {
                    setCustomMinutesInput(e.target.value);
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n) && n >= 0 && n <= 240) {
                      setDurationMinutes(n);
                    }
                  }}
                  className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-num text-xs font-bold text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {TEST_TIME_PRESETS.map((mins) => {
                const active = durationMinutes === mins;
                const label =
                  mins === 0
                    ? language !== 'en' ? 'بدون وقت' : 'No Timer'
                    : language !== 'en' ? `${mins} د` : `${mins}m`;
                return (
                  <button
                    key={mins}
                    type="button"
                    dir={language !== 'en' ? 'rtl' : 'ltr'}
                    onClick={() => {
                      setDurationMinutes(mins);
                      setCustomMinutesInput(String(mins));
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                {language !== 'en' ? 'رجوع' : 'Back'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/40 bg-brand-soft hover:bg-[var(--accent-primary)]/18 px-4 py-3 text-sm font-semibold text-brand transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="h-4 w-4" />
              <span className={language !== 'en' ? 'font-arabic' : ''}>
                {language !== 'en' ? 'طباعة PDF' : 'Print PDF'}
              </span>
            </button>
            <button
              type="button"
              onClick={startTest}
              disabled={targetStartCount === 0}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl btn-brand px-6 py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>
                {durationMinutes > 0
                  ? language !== 'en'
                    ? `ابدأ الاختبار (${targetStartCount} سؤال · ${durationMinutes} دقيقة)`
                    : `Start Self-Test (${targetStartCount} Qs · ${durationMinutes}m)`
                  : language !== 'en'
                    ? `ابدأ الاختبار (${targetStartCount} سؤال · بدون وقت)`
                    : `Start Self-Test (${targetStartCount} Questions)`}
              </span>
            </button>
          </div>
        </section>

        <PrintPdfModal
          open={printOpen}
          onClose={() => setPrintOpen(false)}
          language={language}
          bookmarkedIds={bookmarkedIds}
          mistakeIds={mistakeIds}
          preset={{
            chapterId: selectedChapter,
            typeFilter:
              focus === 'tf' || focus === 'mcq' || focus === 'short' ? focus : 'all',
            diagramsOnly: focus === 'diagrams',
            bookmarkedOnly: focus === 'bookmarks',
            mistakesOnly: focus === 'mistakes',
          }}
        />
      </div>
    );
  }

  // Active Self-Test runner
  const tfCorrect = question.type === 'tf' && currentResp?.tfAnswer === question.answer;
  const mcqCorrect = question.type === 'mcq' && currentResp?.mcqAnswer === question.correctLabel;
  const completedCount = sessionIds.filter(
    (id) => doneIds.includes(id) || studiedIds.includes(id)
  ).length;
  const isTimerLow = sessionTimedSeconds > 0 && remainingSeconds <= 120;
  const objectiveCount = getObjectiveQuestionCount(sessionIds);
  const showBubbleSheet = objectiveCount > 0;
  const combinedDoneIds = Array.from(new Set([...doneIds, ...studiedIds]));

  return (
    <div
      className={`mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-14 space-y-5 ${
        showBubbleSheet ? 'max-w-6xl' : 'max-w-3xl'
      }`}
    >
      {/* Top progress bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {language !== 'en' ? 'رجوع' : 'Setup'}
            </button>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {currentIndex + 1} / {sessionIds.length}
            </span>
            {sessionTimedSeconds > 0 && (
              <span
                className={`inline-flex items-center gap-1 font-mono-num text-xs font-bold ${
                  isTimerLow ? 'text-[#DC2626] dark:text-[#F87171]' : 'text-brand'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatClock(remainingSeconds)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] dark:text-[#34D399] tabular-nums">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedCount}/{sessionIds.length} {language !== 'en' ? 'تم' : 'done'}
            </span>
            {!isDeferred && streak >= 1 && (
              <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" />
                {streak}
              </span>
            )}
            {isDeferred && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-primary)]/35 bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                <EyeOff className="h-3 w-3" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'وضع الامتحان' : 'Exam-Style'}
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {showBubbleSheet && (
              <button
                type="button"
                onClick={() => setShowMobileBubble(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/45 bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand cursor-pointer"
              >
                <CircleDot className="h-3.5 w-3.5" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'بابل شيت' : 'Bubble Sheet'}
                </span>
              </button>
            )}
            {isDeferred && (
              <button
                type="button"
                onClick={completeSession}
                className="inline-flex items-center gap-1.5 rounded-lg btn-brand px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Send className="h-3 w-3" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'إنهاء وتسليم' : 'Submit'}
                </span>
              </button>
            )}
            {!isDeferred && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-brand transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={resetToSetup}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{language !== 'en' ? 'اختبار جديد' : 'New Test'}</span>
            </button>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.25 }}
            className="h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            }}
          />
        </div>

        {/* Compact jumpable question strip showing Done checkmarks */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {sessionIds.map((id, idx) => {
            const markedDone = doneIds.includes(id) || studiedIds.includes(id);
            const active = idx === currentIndex;
            const r = responses[id];
            const answered = Boolean(
              typeof r?.tfAnswer === 'boolean' || r?.mcqAnswer || r?.selfGrade
            );
            let cls =
              'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]';
            if (answered) {
              cls = 'border-[var(--accent-primary)]/40 bg-brand-soft text-brand';
            }
            if (markedDone) {
              cls =
                'border-[#059669]/60 bg-[#ECFDF5] dark:bg-[#064E3B]/35 text-[#047857] dark:text-[#6EE7B7]';
            }
            if (active) {
              cls = 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)]';
            }
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRevealedShort(false);
                  setFeedbackAnim(null);
                  setCurrentIndex(idx);
                }}
                aria-label={`Jump to question ${idx + 1}${markedDone ? ', done' : ''}`}
                className={`relative h-7 min-w-7 px-1.5 rounded-lg border font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${cls}`}
              >
                {idx + 1}
                {markedDone && (
                  <Check className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#059669] text-white p-[1px]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid (Question + Sticky Bubble Sheet when objective questions exist) */}
      <div
        className={
          showBubbleSheet
            ? 'grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start'
            : 'space-y-5'
        }
      >
      <div className="space-y-5 min-w-0">
      {/* Question Card */}
      <motion.article
        key={currentId}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22 }}
        className={`clean-card rounded-3xl p-5 sm:p-7 space-y-5 ${
          isDone ? 'border-[#059669]/45' : ''
        } ${
          feedbackAnim === 'pulse'
            ? 'animate-option-pulse'
            : feedbackAnim === 'shake'
              ? 'animate-option-shake'
              : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2">
            <span className="font-mono-num font-semibold text-brand">{question.id}</span>
            <span>·</span>
            <span>
              {question.type === 'tf'
                ? 'True / False'
                : question.type === 'mcq'
                  ? 'Multiple Choice'
                  : 'Short Answer'}
            </span>
            {question.tier && (
              <>
                <span>·</span>
                <span>{question.tier}</span>
              </>
            )}
            <span>·</span>
            <span>{CHAPTERS.find((c) => c.id === question.chapterId)?.titleEn}</span>
          </div>

          <button
            type="button"
            onClick={toggleCurrentDone}
            aria-pressed={isDone}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              isDone
                ? 'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 text-[#047857] dark:text-[#6EE7B7]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#059669]/60 hover:text-[#059669]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className={language !== 'en' ? 'font-arabic' : ''}>
              {isDone
                ? language !== 'en' ? 'خلصت' : 'Done'
                : language !== 'en' ? 'علّم كمنتهي' : 'Mark Done'}
            </span>
          </button>
        </div>

        <BilingualText
          as="h2"
          language={language}
          en={question.questionEn}
          ar={question.questionAr}
          className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug"
          arClassName="text-sm sm:text-base font-normal"
        />

        {question.sourceNote && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{question.sourceNote}</span>
          </div>
        )}

        {/* T/F choices */}
        {question.type === 'tf' && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            {(tfOrderMap[question.id] ?? [true, false]).map((val) => {
              const choice = val
                ? { val: true, en: 'TRUE', ar: 'صح' }
                : { val: false, en: 'FALSE', ar: 'خطأ' };
              const picked = currentResp?.tfAnswer === choice.val;
              const isRightChoice = question.answer === choice.val;
              let cls =
                'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]';
              if (isDeferred) {
                if (picked) {
                  cls = 'border-[var(--accent-primary)] bg-brand-soft text-brand';
                }
              } else if (isAnswered) {
                if (isRightChoice) {
                  cls =
                    'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 text-[#047857] dark:text-[#6EE7B7]';
                } else if (picked) {
                  cls =
                    'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B91C1C] dark:text-[#FCA5A5]';
                } else {
                  cls = 'border-[var(--border-hairline)] opacity-50';
                }
              }
              const locked = !isDeferred && isAnswered;
              return (
                <button
                  key={String(choice.val)}
                  type="button"
                  disabled={locked}
                  aria-pressed={picked}
                  onClick={() => handleTFSelect(choice.val)}
                  className={`rounded-2xl border-2 py-4 px-4 font-bold transition-all cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <div className="text-base sm:text-lg">{choice.en}</div>
                  {language !== 'en' && (
                    <div className="font-arabic text-xs font-normal mt-0.5 opacity-80">{choice.ar}</div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* MCQ choices */}
        {question.type === 'mcq' && (() => {
          const displayLabels: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
          const orderForQ = mcqOrderMap[question.id];
          const orderedOptions = orderForQ
            ? orderForQ
                .map((lbl) => question.options.find((o) => o.label === lbl))
                .filter((o): o is NonNullable<typeof o> => Boolean(o))
            : question.options;
          return (
            <div className="space-y-2.5 pt-1">
              {orderedOptions.map((opt, optIdx) => {
                const displayLbl = displayLabels[optIdx] ?? opt.label;
                const picked = currentResp?.mcqAnswer === opt.label;
                const isRightChoice = opt.label === question.correctLabel;
                let cls =
                  'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]';
                if (isDeferred) {
                  if (picked) {
                    cls = 'border-2 border-[var(--accent-primary)] bg-brand-soft text-brand';
                  }
                } else if (isAnswered) {
                  if (isRightChoice) {
                    cls =
                      'border-2 border-[#059669] border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#064E3B] dark:text-[#ECFDF5] shadow-sm';
                  } else if (picked) {
                    cls =
                      'border-2 border-[#DC2626] border-s-4 border-s-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 text-[#991B1B] dark:text-[#FCA5A5]';
                  } else {
                    cls = 'border-[var(--border-hairline)] opacity-55';
                  }
                }
                const locked = !isDeferred && isAnswered;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={locked}
                    aria-pressed={picked}
                    onClick={() => handleMCQSelect(opt.label)}
                    className={`w-full flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono-num text-xs font-extrabold mt-0.5 ${
                        isDeferred
                          ? picked
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-on)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          : isAnswered && isRightChoice
                            ? 'bg-[#059669] text-white'
                            : isAnswered && picked && !isRightChoice
                              ? 'bg-[#DC2626] text-white'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {displayLbl}
                    </span>
                    <div className="flex-1 min-w-0">
                      <BilingualText
                        language={language}
                        en={opt.textEn}
                        ar={opt.textAr}
                        className={`text-sm sm:text-base ${!isDeferred && isAnswered && isRightChoice ? 'font-bold' : 'font-medium'}`}
                      />
                    </div>
                    {!isDeferred && isAnswered && isRightChoice && (
                      <span className="inline-flex items-center gap-1 shrink-0 rounded-md bg-[#059669] px-1.5 py-0.5 text-[10px] font-bold text-white mt-0.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{language === 'ar' ? 'صح' : 'Answer'}</span>
                      </span>
                    )}
                    {!isDeferred && isAnswered && picked && !isRightChoice && (
                      <XCircle className="h-5 w-5 shrink-0 text-[#DC2626] dark:text-[#F87171] mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Short answer self-grading */}
        {question.type === 'short' && (
          <div className="space-y-4">
            <textarea
              dir="auto"
              rows={4}
              value={currentResp?.shortText ?? ''}
              onChange={(e) =>
                setResponses((prev) => ({
                  ...prev,
                  [currentId]: { ...prev[currentId], shortText: e.target.value },
                }))
              }
              placeholder={
                language !== 'en'
                  ? isDeferred
                    ? 'اكتب إجابتك هنا بالعربي أو الإنجليزي (تظهر الإجابة النموذجية بعد إنهاء الاختبار)...'
                    : 'اكتب إجابتك هنا بالعربي أو الإنجليزي قبل عرض الإجابة النموذجية...'
                  : isDeferred
                    ? 'Type your answer here (model answer and self-grading unlock after finishing)...'
                    : 'Type your answer here before revealing the model answer...'
              }
              className="font-arabic w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {isDeferred ? (
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs text-[var(--text-muted)] ${
                  language !== 'en' ? 'font-arabic text-right' : ''
                }`}
              >
                {language !== 'en'
                  ? 'إجابتك محفوظة تلقائياً — تظهر الإجابة النموذجية وتقييمك لنفسك بعد إنهاء الاختبار.'
                  : 'Your answer is saved — model answer and self-grading appear after you finish the test.'}
              </p>
            ) : !revealedShort ? (
              <button
                type="button"
                onClick={() => setRevealedShort(true)}
                className="rounded-xl btn-brand px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                {language !== 'en' ? 'اعرض الإجابة النموذجية وقيّم نفسك' : 'Show Model Answer & Self-Grade'}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/30 p-4 sm:p-5 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                    <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                      <CheckCircle2 className="h-4 w-4" />
                      Model Answer
                    </span>
                    {language !== 'en' && (
                      <span dir="rtl" lang="ar" className="font-arabic">الإجابة النموذجية</span>
                    )}
                  </div>
                  <BilingualText
                    language={language}
                    en={question.modelAnswerEn}
                    ar={question.modelAnswerAr}
                    preserveLines
                    className="text-sm font-medium text-[var(--text-primary)] leading-relaxed"
                    arClassName="border-[#059669]/35"
                  />
                </div>
                {question.diagramId && (
                  <DiagramRenderer diagramId={question.diagramId} language={language} />
                )}
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      ['correct', 'Got it', 'صحيحة'],
                      ['partial', 'Partial', 'جزئية'],
                      ['incorrect', 'Missed it', 'تحتاج مراجعة'],
                    ] as const
                  ).map(([grade, en, ar]) => {
                    const active = currentResp?.selfGrade === grade;
                    return (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => handleShortGrade(grade)}
                        className={`rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                          active
                            ? grade === 'correct'
                              ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                              : grade === 'partial'
                                ? 'border-amber-500 bg-amber-50 text-amber-800'
                                : 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <div>{en}</div>
                        {language !== 'en' && (
                          <div className="font-arabic text-[11px] font-normal">{ar}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instant feedback panel */}
        {!isDeferred && isAnswered && question.type !== 'short' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pt-4 border-t border-[var(--border-hairline)] space-y-3"
          >
            <div
              className={`rounded-2xl border border-s-4 p-3.5 sm:p-4 space-y-1.5 ${
                tfCorrect || mcqCorrect
                  ? 'border-[#059669]/45 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35'
                  : 'border-[#DC2626]/45 border-s-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
                {tfCorrect || mcqCorrect ? (
                  <span className="inline-flex items-center gap-1.5 text-[#047857] dark:text-[#34D399]">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    {language !== 'en' ? 'أحسنت! إجابة صحيحة' : 'Correct!'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[#B91C1C] dark:text-[#FCA5A5]">
                    <XCircle className="h-4.5 w-4.5" />
                    {language !== 'en'
                      ? 'إجابة غير صحيحة — أُضيفت لبنك الأخطاء'
                      : 'Not quite — added to Mistakes Bank'}
                  </span>
                )}
              </div>

              {/* Explicit spotlight of the correct answer */}
              {question.type === 'tf' && (
                <p className="text-xs sm:text-sm font-bold text-[#047857] dark:text-[#6EE7B7]">
                  <span dir="ltr">
                    Correct Answer: {question.answer ? 'TRUE' : 'FALSE'}
                  </span>
                  {language !== 'en' && (
                    <span dir="rtl" lang="ar" className="font-arabic mx-2">
                      ({question.answer ? 'صح ✓' : 'غلط ✗'})
                    </span>
                  )}
                </p>
              )}
              {question.type === 'mcq' && (() => {
                const displayLabels: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
                const orderForQ = mcqOrderMap[question.id];
                const visualIdx = orderForQ ? orderForQ.indexOf(question.correctLabel) : -1;
                const shownLabel =
                  visualIdx >= 0 ? displayLabels[visualIdx] : question.correctLabel;
                return (
                  <p className="text-xs sm:text-sm font-bold text-[#047857] dark:text-[#6EE7B7]">
                    <span dir="ltr">
                      Correct Answer: {shownLabel}) {question.options.find((o) => o.label === question.correctLabel)?.textEn}
                    </span>
                  </p>
                );
              })()}
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                <span className="uppercase tracking-wider">Explanation</span>
                {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الشرح</span>}
              </div>
              <BilingualText
                language={language}
                en={question.explanationEn}
                ar={question.explanationAr}
                className="text-sm text-[var(--text-secondary)] leading-relaxed"
              />
            </div>

            {question.memoryHookAr && language !== 'en' && (
              <div
                dir="rtl"
                lang="ar"
                className="font-arabic text-right rounded-xl border border-[var(--accent-primary)]/25 bg-brand-soft px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)]"
              >
                <strong className="text-brand ml-1.5">تذكرة سريعة:</strong>
                {question.memoryHookAr}
              </div>
            )}
          </motion.div>
        )}
      </motion.article>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setRevealedShort(false);
            setFeedbackAnim(null);
            setCurrentIndex((i) => Math.max(0, i - 1));
          }}
          disabled={currentIndex === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          {language !== 'en' ? 'السابق' : 'Prev'}
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-2 rounded-xl btn-brand px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          <span>
            {isLast
              ? language !== 'en' ? 'إنهاء وعرض النتيجة' : 'Finish & View Results'
              : language !== 'en' ? 'السؤال التالي' : 'Next Question'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      </div>

      {/* Desktop Sticky Bubble Sheet */}
      {showBubbleSheet && (
        <aside className="hidden lg:block clean-card rounded-2xl p-4 sticky top-20 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-hairline)]">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <CircleDot className="h-4 w-4 text-brand" />
              <span dir={language !== 'en' ? 'rtl' : 'ltr'} className={language !== 'en' ? 'font-arabic' : ''}>
                {language === 'ar'
                  ? 'ورقة البابل شيت'
                  : language === 'bilingual'
                    ? 'Bubble Sheet · بابل شيت'
                    : 'Bubble Sheet'}
              </span>
            </div>
          </div>

          <BubbleSheet
            questionIds={sessionIds}
            responses={responses}
            currentIndex={currentIndex}
            language={language}
            mode={isDeferred ? 'exam' : 'practice'}
            doneIds={combinedDoneIds}
            mcqOrderMap={mcqOrderMap}
            showFlagLegend={false}
            maxHeightClass="max-h-[calc(100vh-230px)]"
            onJump={(idx) => {
              setRevealedShort(false);
              setFeedbackAnim(null);
              setCurrentIndex(idx);
            }}
            onSelectTF={handleTFSelectById}
            onSelectMCQ={handleMCQSelectById}
          />
        </aside>
      )}
      </div>

      {/* Mobile Bubble Sheet Drawer */}
      <AnimatePresence>
        {showMobileBubble && showBubbleSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 lg:hidden"
            onClick={() => setShowMobileBubble(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                  <CircleDot className="h-4.5 w-4.5 text-brand" />
                  <span dir={language !== 'en' ? 'rtl' : 'ltr'} className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'ورقة البابل شيت' : 'Bubble Sheet'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileBubble(false)}
                  aria-label="Close bubble sheet"
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <BubbleSheet
                questionIds={sessionIds}
                responses={responses}
                currentIndex={currentIndex}
                language={language}
                mode={isDeferred ? 'exam' : 'practice'}
                doneIds={combinedDoneIds}
                mcqOrderMap={mcqOrderMap}
                showFlagLegend={false}
                maxHeightClass="max-h-[60vh]"
                onJump={(idx) => {
                  setRevealedShort(false);
                  setFeedbackAnim(null);
                  setCurrentIndex(idx);
                  setShowMobileBubble(false);
                }}
                onSelectTF={handleTFSelectById}
                onSelectMCQ={handleMCQSelectById}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
