import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDot,
  Clock,
  Flag,
  LayoutGrid,
  Minus,
  Play,
  Plus,
  Send,
  Shuffle,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS, QUESTION_MAP } from '../data/questions';
import type { ChapterId, ExamSession, LanguageMode, SessionResult } from '../types';
import {
  EXAM_COMPOSITION,
  createCustomExamSession,
  evaluateTimerWarning,
  formatClock,
  getRemainingSeconds,
  isQuestionAnswered,
  shuffleArray,
} from '../utils/examLogic';
import { loadQuizPrefs, saveQuizPrefs } from '../utils/storage';
import { BilingualText } from './BilingualText';
import { BubbleSheet, getObjectiveQuestionCount } from './BubbleSheet';
import examDatacenterZoneImg from '../assets/images/exam_datacenter_zone_1798579087403.jpg';

interface ExamSimulationViewProps {
  language: LanguageMode;
  activeExam: ExamSession | null;
  onUpdateExam: (exam: ExamSession | null) => void;
  onSubmitExam: (result: SessionResult) => void;
}

const EXAM_TIME_PRESETS = [0, 15, 30, 45, 60, 90, 120, 150, 180] as const;

export function ExamSimulationView({
  language,
  activeExam,
  onUpdateExam,
  onSubmitExam,
}: ExamSimulationViewProps) {
  // Flexible setup state (defaults to Official 20 MCQ + 20 T/F + 4 Short · 120 min)
  const [chapterScope, setChapterScope] = useState<ChapterId | 'all'>('all');
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('120');
  const [mcqCount, setMcqCount] = useState<number>(EXAM_COMPOSITION.mcq);
  const [tfCount, setTfCount] = useState<number>(EXAM_COMPOSITION.tf);
  const [shortCount, setShortCount] = useState<number>(EXAM_COMPOSITION.short);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    activeExam ? getRemainingSeconds(activeExam.endsAt) : 7200
  );
  const [warningBanner, setWarningBanner] = useState<'thirty' | 'five' | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [panelTab, setPanelTab] = useState<'bubble' | 'grid'>('bubble');
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(
    () => loadQuizPrefs().shuffleOptions
  );

  const examRef = useRef<ExamSession | null>(activeExam);
  examRef.current = activeExam;

  const autoSubmittedRef = useRef(false);

  const maxAvailable = useMemo(() => {
    const pool = ALL_QUESTIONS.filter(
      (q) => chapterScope === 'all' || q.chapterId === chapterScope
    );
    return {
      mcq: pool.filter((q) => q.type === 'mcq').length,
      tf: pool.filter((q) => q.type === 'tf').length,
      short: pool.filter((q) => q.type === 'short').length,
    };
  }, [chapterScope]);

  const effectiveMcq = Math.min(mcqCount, maxAvailable.mcq);
  const effectiveTf = Math.min(tfCount, maxAvailable.tf);
  const effectiveShort = Math.min(shortCount, maxAvailable.short);
  const totalConfigured = effectiveMcq + effectiveTf + effectiveShort;

  const finalizeSubmission = useCallback(
    (exam: ExamSession) => {
      const elapsedRaw = Math.max(1, Math.round((Date.now() - exam.startedAt) / 1000));
      const elapsed =
        exam.isTimed === false || exam.durationSeconds <= 0
          ? elapsedRaw
          : Math.min(exam.durationSeconds, elapsedRaw);
      const result: SessionResult = {
        id: exam.id,
        mode: 'exam',
        title: exam.title,
        questionIds: exam.questionIds,
        responses: exam.responses,
        submittedAt: Date.now(),
        timeTakenSeconds: elapsed,
      };
      onUpdateExam(null);
      onSubmitExam(result);
    },
    [onSubmitExam, onUpdateExam]
  );

  // Persistent timer tick + 30m/5m warnings + auto-submit (only for timed exams)
  useEffect(() => {
    if (!activeExam) {
      autoSubmittedRef.current = false;
      setWarningBanner(null);
      return;
    }

    if (activeExam.isTimed === false || activeExam.durationSeconds <= 0) {
      setWarningBanner(null);
      return;
    }

    const tick = () => {
      const current = examRef.current;
      if (!current || current.isTimed === false || current.durationSeconds <= 0) return;
      const secs = getRemainingSeconds(current.endsAt);
      setRemainingSeconds(secs);

      if (secs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        finalizeSubmission(current);
        return;
      }

      const warn = evaluateTimerWarning(secs, current.warningsShown);
      if (warn) {
        setWarningBanner(warn);
        onUpdateExam({
          ...current,
          warningsShown: {
            thirtyMin: current.warningsShown.thirtyMin || warn === 'thirty',
            fiveMin: current.warningsShown.fiveMin || warn === 'five',
          },
        });
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam?.id, activeExam?.isTimed, activeExam?.durationSeconds, finalizeSubmission, onUpdateExam]);

  const applyPreset = (preset: 'official' | 'quick' | 'half' | 'all') => {
    if (preset === 'official') {
      setChapterScope('all');
      setMcqCount(20);
      setTfCount(20);
      setShortCount(4);
      setDurationMinutes(120);
      setCustomMinutesInput('120');
    } else if (preset === 'quick') {
      setMcqCount(Math.min(6, maxAvailable.mcq));
      setTfCount(Math.min(6, maxAvailable.tf));
      setShortCount(Math.min(3, maxAvailable.short));
      setDurationMinutes(20);
      setCustomMinutesInput('20');
    } else if (preset === 'half') {
      setMcqCount(Math.min(10, maxAvailable.mcq));
      setTfCount(Math.min(10, maxAvailable.tf));
      setShortCount(Math.min(2, maxAvailable.short));
      setDurationMinutes(45);
      setCustomMinutesInput('45');
    } else {
      setMcqCount(maxAvailable.mcq);
      setTfCount(maxAvailable.tf);
      setShortCount(maxAvailable.short);
      setDurationMinutes(180);
      setCustomMinutesInput('180');
    }
  };

  const selectPresetTime = (mins: number) => {
    setDurationMinutes(mins);
    setCustomMinutesInput(String(mins));
  };

  const handleCustomTimeChange = (val: string) => {
    setCustomMinutesInput(val);
    const parsed = parseInt(val, 10);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 300) {
      setDurationMinutes(parsed);
    }
  };

  const startNewExam = () => {
    if (totalConfigured === 0) return;
    autoSubmittedRef.current = false;
    setWarningBanner(null);
    const fresh = createCustomExamSession(
      { mcq: effectiveMcq, tf: effectiveTf, short: effectiveShort },
      durationMinutes,
      { chapterId: chapterScope }
    );
    if (shuffleOptions) {
      const mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]> = {};
      const tfOrderMap: Record<string, boolean[]> = {};
      for (const id of fresh.questionIds) {
        const q = QUESTION_MAP[id];
        if (!q) continue;
        if (q.type === 'mcq') {
          mcqOrderMap[id] = shuffleArray(q.options.map((o) => o.label));
        } else if (q.type === 'tf') {
          tfOrderMap[id] = shuffleArray([true, false]);
        }
      }
      fresh.mcqOrderMap = mcqOrderMap;
      fresh.tfOrderMap = tfOrderMap;
    }
    setRemainingSeconds(fresh.durationSeconds);
    onUpdateExam(fresh);
  };

  // Pre-exam briefing & customizer screen
  if (!activeExam) {
    const typeRows = [
      {
        key: 'mcq' as const,
        labelEn: 'Multiple Choice (MCQ)',
        labelAr: 'اختيار من متعدد',
        value: effectiveMcq,
        max: maxAvailable.mcq,
        setter: setMcqCount,
      },
      {
        key: 'tf' as const,
        labelEn: 'True / False',
        labelAr: 'صح أو خطأ',
        value: effectiveTf,
        max: maxAvailable.tf,
        setter: setTfCount,
      },
      {
        key: 'short' as const,
        labelEn: 'Short Answer',
        labelAr: 'أسئلة مقالية وتعاريف',
        value: effectiveShort,
        max: maxAvailable.short,
        setter: setShortCount,
      },
    ];

    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 pb-24 lg:pb-14 space-y-6">
        <div className="masthead-dark rounded-3xl grid grid-cols-1 sm:grid-cols-12 items-stretch text-slate-100">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 h-60 w-60 rounded-full blur-[90px] opacity-28"
            style={{ background: 'radial-gradient(circle, var(--accent-warm) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 sm:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-2">
            <p dir={language !== 'en' ? 'rtl' : 'ltr'} className="text-xs font-semibold tabular-nums text-[#FBBF24]">
              {totalConfigured}{' '}
              {language !== 'en' ? 'سؤال ·' : 'Questions ·'}{' '}
              {durationMinutes === 0
                ? language !== 'en' ? 'بدون وقت محدد' : 'Untimed'
                : `${durationMinutes} ${language !== 'en' ? 'دقيقة' : 'min'}`}
            </p>
            <BilingualText
              as="h1"
              language={language}
              en="Exam Simulation"
              ar="محاكاة الامتحان الكامل"
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
              arClassName="text-sm sm:text-base font-medium text-slate-200"
            />
            <BilingualText
              as="p"
              language={language}
              en="Pick the official 120-minute final exam or customize your exact duration and question counts per type. Progress saves automatically."
              ar="ابدأ بالامتحان الرسمي (120 دقيقة) أو حدد الوقت وعدد الأسئلة لكل نوع بنفسك، مع حفظ تلقائي وعلامة إنهاء لكل سؤال."
              className="text-sm text-slate-300 leading-relaxed pt-1"
              arClassName="text-sm text-slate-300"
            />
          </div>
          <div className="relative sm:col-span-5 min-h-[160px] bg-[#0C1722] border-t sm:border-t-0 sm:border-l border-white/10 overflow-hidden animate-img-sheen">
            <img
              src={examDatacenterZoneImg}
              alt="Zone 3 restricted data center server room viewed through glass mantrap corridor"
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
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-hairline)]">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {language !== 'en' ? 'اختيارات جاهزة سريعة' : 'Quick Presets'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'official', en: 'Official (44 · 120m)', ar: 'رسمي (44 · 120 د)' },
                  { id: 'quick', en: 'Quick (15 · 20m)', ar: 'سريع (15 · 20 د)' },
                  { id: 'half', en: 'Half (22 · 45m)', ar: 'نص امتحان (22 · 45 د)' },
                  { id: 'all', en: 'Full Bank (118 · 180m)', ar: 'البنك كامل' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 hover:border-[var(--accent-primary)] hover:text-brand px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {language !== 'en' ? p.ar : p.en}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Chapter Scope */}
          <div className="space-y-2">
            <label
              htmlFor="exam-chapter"
              className="block text-xs font-bold text-[var(--text-primary)]"
            >
              {language !== 'en' ? '1. نطاق الشباتر · Chapter Scope' : '1. Chapter Scope'}
            </label>
            <select
              id="exam-chapter"
              value={chapterScope}
              onChange={(e) => setChapterScope(e.target.value as ChapterId | 'all')}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="all">All Chapters (118 questions)</option>
              {CHAPTERS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch {ch.number}: {ch.titleEn}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Question Counts per Type */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {language !== 'en'
                  ? '2. عدد الأسئلة من كل نوع · Questions per Type'
                  : '2. Questions per Type'}
              </span>
              <span className="font-mono-num text-xs font-bold text-brand">
                Total: {totalConfigured}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {typeRows.map((row) => (
                <div
                  key={row.key}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {row.labelEn}
                      </div>
                      {language !== 'en' && (
                        <div dir="rtl" lang="ar" className="font-arabic text-right text-[11px] text-[var(--text-muted)]">
                          {row.labelAr}
                        </div>
                      )}
                    </div>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0">
                      /{row.max}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => row.setter(Math.max(0, row.value - 1))}
                      disabled={row.value <= 0}
                      aria-label={`Decrease ${row.labelEn} count`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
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
                      aria-label={`${row.labelEn} question count`}
                      className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1 text-center font-mono-num text-sm font-bold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => row.setter(Math.min(row.max, row.value + 1))}
                      disabled={row.value >= row.max}
                      aria-label={`Increase ${row.labelEn} count`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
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

          {/* 3. Time Limit Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {language !== 'en'
                  ? '3. وقت الامتحان · Exam Duration'
                  : '3. Exam Duration'}
              </span>
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="exam-custom-mins" className="text-[var(--text-muted)]">
                  {language !== 'en' ? 'دقائق مخصصة:' : 'Custom min:'}
                </label>
                <input
                  id="exam-custom-mins"
                  type="number"
                  min={0}
                  max={300}
                  value={customMinutesInput}
                  onChange={(e) => handleCustomTimeChange(e.target.value)}
                  className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-num text-xs font-bold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {EXAM_TIME_PRESETS.map((mins) => {
                const selected = durationMinutes === mins;
                const label =
                  mins === 0
                    ? language !== 'en' ? 'بدون وقت' : 'No Timer'
                    : mins === 120
                      ? language !== 'en' ? '120 د (رسمي)' : '120m (Official)'
                      : language !== 'en' ? `${mins} د` : `${mins}m`;
                return (
                  <button
                    key={mins}
                    type="button"
                    dir={language !== 'en' ? 'rtl' : 'ltr'}
                    onClick={() => selectPresetTime(mins)}
                    className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Answer Positions Order (shared across all quizzes & exams) */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <span
              dir={language !== 'en' ? 'rtl' : 'ltr'}
              className={`block text-xs font-bold text-[var(--text-primary)] ${
                language !== 'en' ? 'font-arabic text-right' : ''
              }`}
            >
              {language !== 'en'
                ? '4. أماكن الإجابات (الاختيارات + صح/خطأ) · Answer Choices Order'
                : '4. Answer Choices Order (MCQ + True/False)'}
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1 max-w-sm">
              <button
                type="button"
                onClick={() => {
                  setShuffleOptions(false);
                  saveQuizPrefs({ ...loadQuizPrefs(), shuffleOptions: false });
                }}
                aria-pressed={!shuffleOptions}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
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
                onClick={() => {
                  setShuffleOptions(true);
                  saveQuizPrefs({ ...loadQuizPrefs(), shuffleOptions: true });
                }}
                aria-pressed={shuffleOptions}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  shuffleOptions
                    ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5 shrink-0" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'تبديل الأماكن' : 'Shuffle Choices'}
                </span>
              </button>
            </div>
          </div>

          <ul
            dir={language !== 'en' ? 'rtl' : 'ltr'}
            className={`space-y-1.5 text-xs text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--border-hairline)] ${
              language !== 'en' ? 'font-arabic text-right' : 'text-left'
            }`}
          >
            <li>
              • {language !== 'en'
                ? 'كل الأسئلة والإجابات والوقت وعلامات الإنهاء تُحفظ تلقائياً عند تحديث الصفحة.'
                : 'Questions, timer, answers, flags, and Done marks persist automatically on page refresh.'}
            </li>
            <li>
              • {language !== 'en'
                ? 'لا تظهر الإجابات إلا بعد التسليم؛ ويمكنك الضغط على علامة الإنهاء بجانب كل سؤال لتنظيم مراجعتك.'
                : 'No answers are revealed until submission. Use the Done button to track finished questions.'}
            </li>
          </ul>

          <button
            type="button"
            disabled={totalConfigured === 0}
            onClick={startNewExam}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-brand px-6 py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-45"
          >
            <Play className="h-4 w-4" />
            <span>
              {durationMinutes === 0
                ? language !== 'en'
                  ? `ابدأ الامتحان (${totalConfigured} سؤال · بدون وقت)`
                  : `Start Untimed Exam (${totalConfigured} Questions)`
                : language !== 'en'
                  ? `ابدأ الامتحان (${totalConfigured} سؤال · ${durationMinutes} دقيقة)`
                  : `Start ${durationMinutes}-Minute Exam (${totalConfigured} Questions)`}
            </span>
          </button>
        </section>
      </div>
    );
  }

  const isTimed = activeExam.isTimed !== false && activeExam.durationSeconds > 0;
  const total = activeExam.questionIds.length;
  const currentIdx = Math.min(Math.max(0, activeExam.currentIndex), total - 1);
  const currentId = activeExam.questionIds[currentIdx];
  const question = QUESTION_MAP[currentId];
  const currentResp = activeExam.responses[currentId];
  const isFlagged = activeExam.flaggedIds.includes(currentId);
  const doneIds = activeExam.doneIds ?? [];
  const isDone = doneIds.includes(currentId);

  const answeredCount = activeExam.questionIds.filter((id) =>
    isQuestionAnswered(QUESTION_MAP[id], activeExam.responses[id])
  ).length;
  const unansweredCount = total - answeredCount;
  const flaggedCount = activeExam.flaggedIds.length;
  const doneCount = doneIds.filter((id) => activeExam.questionIds.includes(id)).length;

  const isTimerWarning = isTimed && remainingSeconds <= 30 * 60 && activeExam.durationSeconds > 30 * 60;
  const isTimerCritical = isTimed && remainingSeconds <= 5 * 60;

  const goTo = (index: number) => {
    const clamped = Math.min(Math.max(0, index), total - 1);
    onUpdateExam({ ...activeExam, currentIndex: clamped });
    setShowMobileNav(false);
  };

  const toggleFlag = () => {
    const nextFlags = isFlagged
      ? activeExam.flaggedIds.filter((id) => id !== currentId)
      : [...activeExam.flaggedIds, currentId];
    onUpdateExam({ ...activeExam, flaggedIds: nextFlags });
  };

  const toggleDone = () => {
    const nextDone = isDone
      ? doneIds.filter((id) => id !== currentId)
      : [...doneIds, currentId];
    onUpdateExam({ ...activeExam, doneIds: nextDone });
  };

  const setTFAnswerById = (questionId: string, val: boolean) => {
    const existing = activeExam.responses[questionId];
    onUpdateExam({
      ...activeExam,
      responses: {
        ...activeExam.responses,
        [questionId]: { ...existing, tfAnswer: val },
      },
    });
  };

  const setMCQAnswerById = (questionId: string, label: 'A' | 'B' | 'C' | 'D') => {
    const existing = activeExam.responses[questionId];
    onUpdateExam({
      ...activeExam,
      responses: {
        ...activeExam.responses,
        [questionId]: { ...existing, mcqAnswer: label },
      },
    });
  };

  const setTFAnswer = (val: boolean) => setTFAnswerById(currentId, val);

  const setMCQAnswer = (label: 'A' | 'B' | 'C' | 'D') => setMCQAnswerById(currentId, label);

  const setShortText = (text: string) => {
    onUpdateExam({
      ...activeExam,
      responses: {
        ...activeExam.responses,
        [currentId]: { ...currentResp, shortText: text },
      },
    });
  };

  const objectiveCount = getObjectiveQuestionCount(activeExam.questionIds);
  const effectivePanelTab: 'bubble' | 'grid' = objectiveCount === 0 ? 'grid' : panelTab;

  // Dynamic section ranges built from actual session question types
  const sections: { title: string; indices: number[] }[] = [];
  const mcqIndices: number[] = [];
  const tfIndices: number[] = [];
  const shortIndices: number[] = [];
  activeExam.questionIds.forEach((id, idx) => {
    const q = QUESTION_MAP[id];
    if (!q) return;
    if (q.type === 'mcq') mcqIndices.push(idx);
    else if (q.type === 'tf') tfIndices.push(idx);
    else shortIndices.push(idx);
  });
  if (mcqIndices.length > 0) sections.push({ title: `MCQ (${mcqIndices.length})`, indices: mcqIndices });
  if (tfIndices.length > 0) sections.push({ title: `True / False (${tfIndices.length})`, indices: tfIndices });
  if (shortIndices.length > 0) sections.push({ title: `Short Answer (${shortIndices.length})`, indices: shortIndices });

  const sectionTitle =
    question.type === 'mcq'
      ? `Multiple Choice · MCQ`
      : question.type === 'tf'
        ? `True / False`
        : `Short Answer`;

  const renderNavigatorGrid = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span>● Current</span>
        <span className="text-[#059669] dark:text-[#34D399]">✓ Done ({doneCount})</span>
        <span className="text-brand">■ Answered ({answeredCount})</span>
        <span className="text-amber-600 dark:text-amber-400">⚑ Flagged ({flaggedCount})</span>
      </div>

      {sections.map((sec) => (
        <div key={sec.title} className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {sec.title}
          </h3>
          <div className="grid grid-cols-5 gap-1.5">
            {sec.indices.map((idx) => {
              const id = activeExam.questionIds[idx];
              const answered = isQuestionAnswered(QUESTION_MAP[id], activeExam.responses[id]);
              const flagged = activeExam.flaggedIds.includes(id);
              const done = doneIds.includes(id);
              const isCurrent = idx === currentIdx;

              let btnClass =
                'border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300';
              if (answered) {
                btnClass =
                  'border-[var(--accent-primary)]/45 bg-brand-soft text-brand';
              }
              if (done) {
                btnClass =
                  'border-[#059669]/70 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]';
              }
              if (flagged) {
                btnClass =
                  'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200';
              }
              if (isCurrent) {
                btnClass =
                  'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)] ring-2 ring-[var(--accent-primary)]/35';
              }

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Question ${idx + 1}${answered ? ', answered' : ''}${done ? ', marked done' : ''}${flagged ? ', flagged' : ''}`}
                  className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-mono-num font-semibold transition-colors cursor-pointer ${btnClass}`}
                >
                  {idx + 1}
                  {flagged && (
                    <Flag className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                  )}
                  {done && !flagged && (
                    <Check className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#059669] text-white p-[1px]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8 pb-24 lg:pb-14 space-y-4">
      {/* Warning Banner at 30m and 5m */}
      <AnimatePresence>
        {warningBanner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            role="alert"
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium ${
              warningBanner === 'five'
                ? 'border-[#DC2626]/60 bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 text-[#B91C1C] dark:text-[#FCA5A5]'
                : 'border-amber-500/60 bg-amber-500/15 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {warningBanner === 'five'
                  ? language !== 'en'
                    ? 'متبقي 5 دقائق! راجع الأسئلة المعلّمة واستعد للتسليم.'
                    : '5 minutes remaining! Please review flagged questions and prepare to submit.'
                  : language !== 'en'
                    ? 'متبقي 30 دقيقة على انتهاء وقت الامتحان.'
                    : '30 minutes remaining! You are entering the final half hour of the exam.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWarningBanner(null)}
              aria-label="Dismiss time warning"
              className="cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exam Status Bar */}
      <div className="clean-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div
            data-testid="exam-timer"
            className={`inline-flex items-center gap-2 font-mono-num text-base sm:text-lg font-bold ${
              isTimerCritical
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : isTimerWarning
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            <Clock className="h-4.5 w-4.5" />
            <span>
              {isTimed
                ? formatClock(remainingSeconds)
                : language !== 'en' ? 'بدون وقت' : 'Open Time'}
            </span>
          </div>
          <span className="text-slate-400 hidden sm:inline">·</span>
          <span dir={language !== 'en' ? 'rtl' : 'ltr'} className="inline-flex items-center gap-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            <span dir="ltr"><strong className="text-slate-900 dark:text-white">{answeredCount}</strong> / {total}</span>{' '}
            <span>{language !== 'en' ? 'مُجاب' : 'answered'}</span>
          </span>
          <span className="text-slate-400 hidden sm:inline">·</span>
          <span dir={language !== 'en' ? 'rtl' : 'ltr'} className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#059669] dark:text-[#34D399] tabular-nums">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span dir="ltr">{doneCount} / {total}</span>{' '}
            <span>{language !== 'en' ? 'منتهي' : 'done'}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {objectiveCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setPanelTab('bubble');
                setShowMobileNav(true);
              }}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/45 bg-brand-soft px-3 py-2 text-xs font-semibold text-brand cursor-pointer"
            >
              <CircleDot className="h-3.5 w-3.5" />
              <span className={language !== 'en' ? 'font-arabic' : ''}>
                {language !== 'en' ? 'بابل شيت' : 'Bubble'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPanelTab('grid');
              setShowMobileNav(true);
            }}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className={language !== 'en' ? 'font-arabic' : ''}>
              {language !== 'en' ? 'الأسئلة' : 'Map'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl btn-brand px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            {language !== 'en' ? 'تسليم الامتحان' : 'Submit Exam'}
          </button>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        {/* Question Area */}
        <motion.article
          key={currentId}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18 }}
          className={`clean-card rounded-2xl p-5 sm:p-7 space-y-6 ${
            isDone ? 'border-[#059669]/45' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-brand">
                {sectionTitle}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Question {currentIdx + 1} of {total} · Ref: {question.id}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleDone}
                aria-pressed={isDone}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isDone
                    ? 'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 text-[#047857] dark:text-[#6EE7B7]'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#059669]/60 hover:text-[#059669]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {isDone
                    ? language !== 'en' ? 'خلصت' : 'Done'
                    : language !== 'en' ? 'علّم كمنتهي' : 'Mark Done'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleFlag}
                aria-pressed={isFlagged}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isFlagged
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/60'
                }`}
              >
                <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {isFlagged
                    ? language !== 'en' ? 'معلّم للمراجعة' : 'Flagged'
                    : language !== 'en' ? 'مراجعة' : 'Flag'}
                </span>
              </button>
            </div>
          </div>

          <BilingualText
            as="h2"
            language={language}
            en={question.questionEn}
            ar={question.questionAr}
            className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white leading-snug"
            arClassName="text-sm sm:text-base"
          />

          {/* Answer Input — NO feedback or answers shown! */}
          {question.type === 'tf' && (
            <div className="grid grid-cols-2 gap-3">
              {(activeExam.tfOrderMap?.[question.id] ?? [true, false]).map((val) => {
                const selected = currentResp?.tfAnswer === val;
                return (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setTFAnswer(val)}
                    aria-pressed={selected}
                    className={`rounded-xl border-2 px-4 py-4 text-base font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 hover:border-[var(--accent-primary)]/60'
                    }`}
                  >
                    <div>{val ? 'TRUE' : 'FALSE'}</div>
                    {language !== 'en' && (
                      <div dir="rtl" className="font-arabic text-xs font-medium mt-0.5">
                        {val ? 'صح' : 'خطأ'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {question.type === 'mcq' && (() => {
            const displayLabels: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
            const orderForQ = activeExam.mcqOrderMap?.[question.id];
            const orderedOptions = orderForQ
              ? orderForQ
                  .map((lbl) => question.options.find((o) => o.label === lbl))
                  .filter((o): o is NonNullable<typeof o> => Boolean(o))
              : question.options;
            return (
              <div className="space-y-2.5">
                {orderedOptions.map((opt, optIdx) => {
                  const displayLbl = displayLabels[optIdx] ?? opt.label;
                  const selected = currentResp?.mcqAnswer === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setMCQAnswer(opt.label)}
                      aria-pressed={selected}
                      className={`w-full text-left rounded-xl border-2 px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                          : 'border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 hover:border-[var(--accent-primary)]/60'
                      }`}
                    >
                      <span className="font-mono-num font-bold shrink-0">{displayLbl})</span>
                      <div className="flex-1 min-w-0">
                        <BilingualText
                          language={language}
                          en={opt.textEn}
                          ar={opt.textAr}
                          className="text-sm sm:text-base font-medium"
                          arClassName="text-xs"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {question.type === 'short' && (
            <div className="space-y-2">
              <label
                htmlFor="exam-short-answer"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {language !== 'en'
                  ? 'إجابتك المكتوبة بالعربي أو الإنجليزي (تظهر الإجابة النموذجية بعد التسليم):'
                  : 'Your written response (model answer and self-grading unlock after submission):'}
              </label>
              <textarea
                id="exam-short-answer"
                dir="auto"
                rows={6}
                value={currentResp?.shortText ?? ''}
                onChange={(e) => setShortText(e.target.value)}
                placeholder={
                  language !== 'en'
                    ? 'اكتب إجابتك أو النقاط الأساسية هنا...'
                    : 'Type your answer or outline the key points/diagram steps...'
                }
                className="font-arabic w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
              />
            </div>
          )}

          {/* Previous / Next Navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => goTo(currentIdx - 1)}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-4 w-4" />
              {language !== 'en' ? 'السابق' : 'Previous'}
            </button>

            {currentIdx < total - 1 ? (
              <button
                type="button"
                onClick={() => goTo(currentIdx + 1)}
                className="inline-flex items-center gap-2 rounded-xl btn-brand px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                {language !== 'en' ? 'التالي' : 'Next'}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-105 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {language !== 'en' ? 'مراجعة وتسليم' : 'Review & Submit'}
              </button>
            )}
          </div>
        </motion.article>

        {/* Desktop Bubble Sheet / Navigator Sidebar */}
        <aside className="hidden lg:block clean-card rounded-2xl p-4 sticky top-20 space-y-3">
          {objectiveCount > 0 ? (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setPanelTab('bubble')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  effectivePanelTab === 'bubble'
                    ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CircleDot className="h-3.5 w-3.5" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'بابل شيت' : 'Bubble Sheet'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('grid')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  effectivePanelTab === 'grid'
                    ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'خريطة الأسئلة' : 'Navigator'}
                </span>
              </button>
            </div>
          ) : (
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {language !== 'en' ? 'خريطة الأسئلة' : 'Question Navigator'}
            </h2>
          )}

          {effectivePanelTab === 'bubble' ? (
            <BubbleSheet
              questionIds={activeExam.questionIds}
              responses={activeExam.responses}
              currentIndex={currentIdx}
              language={language}
              mode="exam"
              flaggedIds={activeExam.flaggedIds}
              doneIds={doneIds}
              mcqOrderMap={activeExam.mcqOrderMap}
              maxHeightClass="max-h-[calc(100vh-240px)]"
              onJump={goTo}
              onSelectTF={(qId, val) => setTFAnswerById(qId, val)}
              onSelectMCQ={(qId, label) => setMCQAnswerById(qId, label)}
            />
          ) : (
            renderNavigatorGrid()
          )}
        </aside>
      </div>

      {/* Mobile Bubble Sheet / Navigator Drawer */}
      <AnimatePresence>
        {showMobileNav && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 lg:hidden"
            onClick={() => setShowMobileNav(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-base font-bold text-[var(--text-primary)] ${
                    language !== 'en' ? 'font-arabic' : ''
                  }`}
                >
                  {effectivePanelTab === 'bubble'
                    ? language !== 'en'
                      ? 'ورقة البابل شيت'
                      : 'Bubble Sheet'
                    : language !== 'en'
                      ? 'خريطة الأسئلة'
                      : 'Question Navigator'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowMobileNav(false)}
                  aria-label="Close navigator"
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {objectiveCount > 0 && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => setPanelTab('bubble')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      effectivePanelTab === 'bubble'
                        ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <CircleDot className="h-3.5 w-3.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'بابل شيت' : 'Bubble Sheet'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelTab('grid')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      effectivePanelTab === 'grid'
                        ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'خريطة الأسئلة' : 'Navigator'}
                    </span>
                  </button>
                </div>
              )}

              {effectivePanelTab === 'bubble' ? (
                <BubbleSheet
                  questionIds={activeExam.questionIds}
                  responses={activeExam.responses}
                  currentIndex={currentIdx}
                  language={language}
                  mode="exam"
                  flaggedIds={activeExam.flaggedIds}
                  doneIds={doneIds}
                  mcqOrderMap={activeExam.mcqOrderMap}
                  maxHeightClass="max-h-[58vh]"
                  onJump={goTo}
                  onSelectTF={(qId, val) => setTFAnswerById(qId, val)}
                  onSelectMCQ={(qId, label) => setMCQAnswerById(qId, label)}
                />
              ) : (
                renderNavigatorGrid()
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Submit Dialog */}
      <AnimatePresence>
        {showConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-submit-title"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-6 space-y-5 shadow-2xl"
            >
              <div>
                <h2
                  id="confirm-submit-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {language !== 'en' ? 'تأكيد تسليم الامتحان؟' : 'Submit Exam Simulation?'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {language !== 'en'
                    ? 'لن تتمكن من تعديل إجاباتك بعد التسليم.'
                    : 'You will not be able to change your objective answers after submission.'}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-2.5">
                  <div className="font-mono-num text-base font-bold text-brand">
                    {answeredCount}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Answered</div>
                </div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-2.5">
                  <div className="font-mono-num text-base font-bold text-[#059669] dark:text-[#34D399]">
                    {doneCount}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Done</div>
                </div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-2.5">
                  <div className="font-mono-num text-base font-bold text-[#DC2626] dark:text-[#F87171]">
                    {unansweredCount}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Left</div>
                </div>
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-2.5">
                  <div className="font-mono-num text-base font-bold text-amber-600 dark:text-amber-400">
                    {flaggedCount}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Flagged</div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {language !== 'en' ? 'استكمال الحل' : 'Keep Working'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmModal(false);
                    finalizeSubmission(activeExam);
                  }}
                  className="rounded-xl btn-brand px-5 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  {language !== 'en' ? 'تأكيد التسليم' : 'Confirm & Submit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
