import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { CHAPTERS, QUESTION_MAP } from '../data/questions';
import type { LanguageMode, SelfGrade, SessionResult } from '../types';
import {
  calculateSessionScore,
  formatClock,
  shouldCelebrateConfetti,
} from '../utils/examLogic';
import { BilingualText } from './BilingualText';
import { DiagramRenderer } from './DiagramRenderer';

interface ResultsViewProps {
  language: LanguageMode;
  result: SessionResult | null;
  onUpdateResult: (updated: SessionResult) => void;
  onRetryMistakes: (mistakeIds: string[]) => void;
  onStartNewExam: () => void;
}

export function ResultsView({
  language,
  result,
  onUpdateResult,
  onRetryMistakes,
  onStartNewExam,
}: ResultsViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'mistakes' | 'short'>('all');
  const [displayedPct, setDisplayedPct] = useState(0);
  const confettiFiredRef = useRef<string | null>(null);

  const score = useMemo(() => {
    if (!result) return null;
    return calculateSessionScore(result.questionIds, result.responses, QUESTION_MAP);
  }, [result]);

  // Smooth score count-up
  useEffect(() => {
    if (!score) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayedPct(score.percentage);
      return;
    }

    const target = score.percentage;
    const start = performance.now();
    const duration = 700;
    let raf = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedPct(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [score?.percentage]);

  // Confetti celebration above 85% once all short answers are graded
  useEffect(() => {
    if (!result || !score) return;
    if (!shouldCelebrateConfetti(score)) return;
    if (confettiFiredRef.current === result.id) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    confettiFiredRef.current = result.id;
    confetti({
      particleCount: 90,
      spread: 72,
      origin: { y: 0.58 },
      colors: [getComputedStyle(document.documentElement).getPropertyValue('--accent-primary').trim() || '#1D4ED8', '#0E7490', '#059669', '#D97706'],
    });
  }, [result, score]);

  if (!result || !score) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 text-center space-y-4">
        <Award className="h-10 w-10 mx-auto text-slate-400" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          No completed session yet
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Finish a Self-Test or Exam Simulation to see your score, chapter breakdown, and review mistakes.
        </p>
        <button
          type="button"
          onClick={onStartNewExam}
          className="rounded-xl btn-brand px-5 py-2.5 text-sm font-semibold text-[var(--accent-on)] cursor-pointer"
        >
          Start Exam Simulation
        </button>
      </div>
    );
  }

  const handleSelfGrade = (questionId: string, grade: SelfGrade) => {
    const updated: SessionResult = {
      ...result,
      responses: {
        ...result.responses,
        [questionId]: {
          ...result.responses[questionId],
          selfGrade: grade,
        },
      },
    };
    onUpdateResult(updated);
  };

  const displayedIds = result.questionIds.filter((id) => {
    const q = QUESTION_MAP[id];
    if (!q) return false;
    if (filterMode === 'mistakes') return score.mistakeIds.includes(id);
    if (filterMode === 'short') return q.type === 'short';
    return true;
  });

  const gradeTierColor =
    score.percentage > 85
      ? 'text-[#059669] dark:text-[#34D399]'
      : score.percentage >= 65
        ? 'text-brand'
        : 'text-[#DC2626] dark:text-[#F87171]';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 pb-24 lg:pb-14 space-y-6">
      {/* Header Summary Card */}
      <section className="clean-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-brand">
            {result.mode === 'exam' ? 'Exam Simulation Results' : 'Self-Test Results'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {result.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-4 w-4 text-slate-400" />
              {formatClock(result.timeTakenSeconds)} taken
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Objective: <strong>{score.objectiveEarned}</strong> / {score.objectiveTotal}
            </span>
            {score.shortTotal > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Short Answer: <strong>{score.shortEarned}</strong> / {score.shortTotal}
                  {score.shortPending > 0 ? ` (${score.shortPending} awaiting self-grade)` : ''}
                </span>
              </>
            )}
          </div>
          {score.shortPending > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-300 pt-1">
              Grade your {score.shortPending} short answer{score.shortPending > 1 ? 's' : ''} below to finalize your total percentage.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 shrink-0">
          {/* Animated Circular Score Ring */}
          <div className="relative flex h-28 w-28 items-center justify-center shrink-0">
            <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="9"
                className="stroke-slate-200 dark:stroke-white/10"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
                stroke={
                  score.percentage > 85
                    ? 'var(--correct)'
                    : score.percentage >= 65
                      ? 'var(--accent-primary)'
                      : 'var(--wrong)'
                }
                strokeDasharray={2 * Math.PI * 52}
                initial={{ strokeDashoffset: 2 * Math.PI * 52 }}
                animate={{
                  strokeDashoffset: 2 * Math.PI * 52 * (1 - score.percentage / 100),
                }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-mono-num text-2xl font-extrabold ${gradeTierColor}`}>
                {displayedPct}%
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {score.earned}/{score.total - score.shortPending}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-col gap-2">
            {score.mistakeIds.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryMistakes(score.mistakeIds)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 border border-[#DC2626]/35 px-4 py-2 text-xs sm:text-sm font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Mistakes ({score.mistakeIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={onStartNewExam}
              className="rounded-xl btn-brand px-4 py-2 text-xs sm:text-sm font-bold text-[var(--accent-on)] cursor-pointer whitespace-nowrap"
            >
              New Exam
            </button>
          </div>
        </div>
      </section>

      {/* Per-Chapter Breakdown */}
      <section className="clean-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Per-Chapter Analysis
          </h2>
          {language !== 'en' && (
            <span dir="rtl" className="font-arabic text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              التحليل حسب الفصول
            </span>
          )}
        </div>
        <div className="space-y-3.5">
          {score.chapterScores.map((cs) => {
            const meta = CHAPTERS.find((c) => c.id === cs.chapterId);
            const barColor =
              cs.percentage >= 85
                ? 'bg-[#059669]'
                : cs.percentage >= 60
                  ? 'bg-[#0E7490]'
                  : 'bg-[#DC2626]';

            return (
              <div key={cs.chapterId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-100">
                    Ch {meta?.number}: {meta?.titleEn}
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-300 shrink-0">
                    {cs.earned}/{cs.total - cs.pendingShort} ({cs.percentage}%)
                    {cs.pendingShort > 0 ? ` · ${cs.pendingShort} ungraded` : ''}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${cs.percentage}%` }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${barColor}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Review Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter reviewed questions"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 p-1"
        >
          {(
            [
              ['all', `All (${result.questionIds.length})`],
              ['mistakes', `Mistakes (${score.mistakeIds.length})`],
              ...(score.shortTotal > 0 ? [['short', `Short Answer (${score.shortTotal})`] as const] : []),
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilterMode(val)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === val
                  ? 'bg-[var(--bg-surface)] dark:bg-[var(--accent-primary)] text-[var(--text-primary)] dark:text-[var(--accent-on)] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Reviewed Question Cards */}
      <div className="space-y-4">
        {displayedIds.length === 0 ? (
          <div className="clean-card rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-300">
            No mistakes in this view — great work!
          </div>
        ) : (
          displayedIds.map((id) => {
            const q = QUESTION_MAP[id];
            const resp = result.responses[id];
            const isMistake = score.mistakeIds.includes(id);

            return (
              <article key={id} className="clean-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono-num font-semibold text-brand">
                    {q.id} · {q.type === 'tf' ? 'True/False' : q.type === 'mcq' ? 'MCQ' : 'Short Answer'}
                  </span>

                  {q.type !== 'short' ? (
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        isMistake
                          ? 'text-[#DC2626] dark:text-[#F87171]'
                          : 'text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      {isMistake ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                      {isMistake ? 'Incorrect' : 'Correct'}
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {resp?.selfGrade === 'correct'
                        ? 'Self-graded: Correct (1 pt)'
                        : resp?.selfGrade === 'partial'
                          ? 'Self-graded: Partial (0.5 pt)'
                          : resp?.selfGrade === 'incorrect'
                            ? 'Self-graded: Incorrect (0 pt)'
                            : 'Awaiting self-grade'}
                    </span>
                  )}
                </div>

                <BilingualText
                  as="h3"
                  language={language}
                  en={q.questionEn}
                  ar={q.questionAr}
                  className="text-base font-semibold text-slate-900 dark:text-white leading-snug"
                  arClassName="text-sm"
                />

                {q.type === 'tf' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 ${
                        isMistake
                          ? 'border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#7F1D1D]/25'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                        Your Answer
                      </span>
                      <strong
                        className={`font-display text-base ${
                          isMistake
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            : 'text-[#047857] dark:text-[#34D399]'
                        }`}
                      >
                        {typeof resp?.tfAnswer === 'boolean'
                          ? resp.tfAnswer
                            ? 'TRUE'
                            : 'FALSE'
                          : 'Not answered'}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                        <span>Official Answer</span>
                        {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الإجابة الصحيحة</span>}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="font-display text-base text-[#047857] dark:text-[#34D399]">
                          {q.answer ? 'TRUE' : 'FALSE'}
                        </strong>
                        {language !== 'en' && (
                          <span dir="rtl" lang="ar" className="font-arabic text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                            {q.answer ? 'صح ✓' : 'غلط ✗'}
                          </span>
                        )}
                      </div>
                      {q.quickFixEn && (
                        <p dir="ltr" className="text-left text-xs text-amber-800 dark:text-amber-300 mt-1">
                          Quick Fix: <strong>{q.quickFixEn}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {q.type === 'mcq' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 ${
                        isMistake
                          ? 'border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#7F1D1D]/25'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50'
                      }`}
                    >
                      <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                        Your Answer
                      </span>
                      <strong
                        className={`font-mono-num text-base ${
                          isMistake
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            : 'text-[#047857] dark:text-[#34D399]'
                        }`}
                      >
                        {resp?.mcqAnswer ?? 'Not answered'}
                      </strong>
                    </div>

                    <div className="rounded-xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                        <span>Correct Answer</span>
                        {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الإجابة الصحيحة</span>}
                      </div>
                      <strong className="text-sm font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                        {q.correctLabel}){' '}
                        {q.options.find((o) => o.label === q.correctLabel)?.textEn}
                      </strong>
                    </div>
                  </div>
                )}

                {q.type === 'short' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 text-sm">
                      <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Your Written Answer
                      </span>
                      <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">
                        {resp?.shortText?.trim() || 'No written answer entered.'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/30 p-4 space-y-2 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                        <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                          <CheckCircle2 className="h-4 w-4" />
                          Model Answer
                        </span>
                        {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الإجابة النموذجية</span>}
                      </div>
                      <BilingualText
                        language={language}
                        en={q.modelAnswerEn}
                        ar={q.modelAnswerAr}
                        preserveLines
                        className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed"
                        arClassName="border-[#059669]/35"
                      />
                    </div>

                    {q.diagramId && (
                      <DiagramRenderer diagramId={q.diagramId} language={language} />
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1">
                        Self-grade:
                      </span>
                      {(
                        [
                          ['correct', 'Correct (1 pt)', 'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]'],
                          ['partial', 'Partial (0.5)', 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'],
                          ['incorrect', 'Incorrect (0)', 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5]'],
                        ] as const
                      ).map(([grade, label, activeCls]) => (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => handleSelfGrade(id, grade)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            resp?.selfGrade === grade
                              ? activeCls
                              : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--accent-primary)]/60'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {q.type !== 'short' && (
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                      <span className="uppercase tracking-wider">Explanation</span>
                      {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الشرح</span>}
                    </div>
                    <BilingualText
                      language={language}
                      en={q.explanationEn}
                      ar={q.explanationAr}
                      className="text-sm text-[var(--text-secondary)] leading-relaxed"
                    />
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
