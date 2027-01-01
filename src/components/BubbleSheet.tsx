import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Flag, X } from 'lucide-react';
import { QUESTION_MAP } from '../data/questions';
import type { LanguageMode, MCQQuestion, TFQuestion, UserResponse } from '../types';

export interface BubbleSheetProps {
  questionIds: string[];
  responses: Record<string, UserResponse>;
  currentIndex: number;
  language: LanguageMode;
  mode: 'exam' | 'practice';
  flaggedIds?: string[];
  doneIds?: string[];
  mcqOrderMap?: Record<string, ('A' | 'B' | 'C' | 'D')[]>;
  showFlagLegend?: boolean;
  maxHeightClass?: string;
  onJump: (index: number) => void;
  onSelectTF: (questionId: string, val: boolean, index: number) => void;
  onSelectMCQ: (
    questionId: string,
    label: 'A' | 'B' | 'C' | 'D',
    index: number
  ) => void;
}

const MCQ_LABELS: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

export function getObjectiveQuestionCount(questionIds: string[]): number {
  return questionIds.reduce((count, id) => {
    const q = QUESTION_MAP[id];
    return q && (q.type === 'tf' || q.type === 'mcq') ? count + 1 : count;
  }, 0);
}

function padNum(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function BubbleSheet({
  questionIds,
  responses,
  currentIndex,
  language,
  mode,
  flaggedIds = [],
  doneIds = [],
  mcqOrderMap,
  showFlagLegend = true,
  maxHeightClass = 'max-h-[60vh]',
  onJump,
  onSelectTF,
  onSelectMCQ,
}: BubbleSheetProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const { tfRows, mcqRows, totalObjective, answeredObjective, correctCount, wrongCount } =
    useMemo(() => {
      const tf: { id: string; index: number; question: TFQuestion }[] = [];
      const mcq: { id: string; index: number; question: MCQQuestion }[] = [];
      let answered = 0;
      let correct = 0;
      let wrong = 0;

      questionIds.forEach((id, index) => {
        const q = QUESTION_MAP[id];
        if (!q) return;
        const r = responses[id];

        if (q.type === 'tf') {
          tf.push({ id, index, question: q });
          if (typeof r?.tfAnswer === 'boolean') {
            answered += 1;
            if (mode === 'practice') {
              if (r.tfAnswer === q.answer) correct += 1;
              else wrong += 1;
            }
          }
        } else if (q.type === 'mcq') {
          mcq.push({ id, index, question: q });
          if (r?.mcqAnswer) {
            answered += 1;
            if (mode === 'practice') {
              if (r.mcqAnswer === q.correctLabel) correct += 1;
              else wrong += 1;
            }
          }
        }
      });

      return {
        tfRows: tf,
        mcqRows: mcq,
        totalObjective: tf.length + mcq.length,
        answeredObjective: answered,
        correctCount: correct,
        wrongCount: wrong,
      };
    }, [questionIds, responses, mode]);

  const flaggedSet = useMemo(() => new Set(flaggedIds), [flaggedIds]);
  const doneSet = useMemo(() => new Set(doneIds), [doneIds]);

  // Keep the active row smoothly visible inside the bubble sheet scroll container
  // without scrolling the outer page.
  useEffect(() => {
    const container = scrollContainerRef.current;
    const row = rowRefs.current[currentIndex];
    if (!container || !row) return;

    const cRect = container.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    const padding = 20;

    if (rRect.top < cRect.top + padding) {
      container.scrollTop -= cRect.top + padding - rRect.top;
    } else if (rRect.bottom > cRect.bottom - padding) {
      container.scrollTop += rRect.bottom - (cRect.bottom - padding);
    }
  }, [currentIndex]);

  if (totalObjective === 0) {
    return (
      <div
        dir={language !== 'en' ? 'rtl' : 'ltr'}
        className={`rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/50 p-4 text-center text-xs text-[var(--text-muted)] ${
          language !== 'en' ? 'font-arabic' : ''
        }`}
      >
        {language !== 'en'
          ? 'ورقة البابل شيت مخصصة لأسئلة الاختيارات (MCQ) والصح والخطأ فقط.'
          : 'Bubble sheet applies to Multiple Choice (MCQ) and True / False questions only.'}
      </div>
    );
  }

  const pct = totalObjective > 0 ? Math.round((answeredObjective / totalObjective) * 100) : 0;

  return (
    <div className="space-y-3">
      {/* Compact OMR Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            dir={language !== 'en' ? 'rtl' : 'ltr'}
            className={`font-semibold text-[var(--text-secondary)] ${
              language !== 'en' ? 'font-arabic' : ''
            }`}
          >
            {language === 'ar'
              ? 'نسبة التظليل'
              : language === 'bilingual'
                ? 'Filled · المظلّل'
                : 'Filled'}
          </span>
          <span dir="ltr" className="font-mono-num font-bold text-[var(--text-primary)]">
            {answeredObjective} / {totalObjective}{' '}
            <span className="text-[var(--text-muted)] font-semibold">({pct}%)</span>
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <motion.div
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.25 }}
            className="h-full rounded-full"
            style={{
              background:
                'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            }}
          />
        </div>

        {/* Legend / mini score */}
        <div
          dir={language !== 'en' ? 'rtl' : 'ltr'}
          className={`flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 text-[10px] font-medium text-[var(--text-muted)] ${
            language !== 'en' ? 'font-arabic' : ''
          }`}
        >
          {mode === 'exam' ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
                {language !== 'en' ? 'مظلّل' : 'Marked'}
              </span>
              {showFlagLegend && (
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                  {language !== 'en' ? 'مراجعة' : 'Flagged'}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Check className="h-2.5 w-2.5 text-[#059669] dark:text-[#34D399]" />
                {language !== 'en' ? 'منتهي' : 'Done'}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 w-full justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#34D399] font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                  {language !== 'en' ? 'صح' : 'Right'}{' '}
                  <span dir="ltr" className="font-mono-num">
                    ({correctCount})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                  {language !== 'en' ? 'غلط' : 'Wrong'}{' '}
                  <span dir="ltr" className="font-mono-num">
                    ({wrongCount})
                  </span>
                </span>
              </div>
              <span className="text-[10px] opacity-80">
                {language !== 'en' ? 'اضغط الدائرة للحل' : 'Tap to answer'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable OMR Grid Body — always LTR internally so Q# and letters align cleanly */}
      <div
        ref={scrollContainerRef}
        dir="ltr"
        className={`${maxHeightClass} overflow-y-auto pr-1 space-y-4 overscroll-contain`}
      >
        {/* Multiple Choice Section */}
        {mcqRows.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/80">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                MCQ · {mcqRows.length}
              </span>
              {language !== 'en' && (
                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-[11px] font-bold text-[var(--text-secondary)]"
                >
                  الاختيارات
                </span>
              )}
            </div>

            {/* Column header */}
            <div className="grid grid-cols-[40px_1fr_20px] items-center px-2.5 py-1.5 border-b border-dashed border-[var(--border-hairline)] text-[10px] font-mono-num font-bold text-[var(--text-muted)]">
              <span className="text-center">#</span>
              <div className="flex items-center justify-center gap-2">
                {MCQ_LABELS.map((lbl) => (
                  <span key={lbl} className="w-8 text-center">
                    {lbl}
                  </span>
                ))}
              </div>
              <span />
            </div>

            <div className="divide-y divide-[var(--border-hairline)]/40">
              {mcqRows.map(({ id, index, question }, rowPos) => {
                const resp = responses[id];
                const picked = resp?.mcqAnswer;
                const isAnswered = Boolean(picked);
                const isCurrent = index === currentIndex;
                const isFlagged = flaggedSet.has(id);
                const isDone = doneSet.has(id);
                const isRight = picked === question.correctLabel;
                const groupBreak = rowPos > 0 && rowPos % 5 === 0;

                return (
                  <div
                    key={id}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    className={`grid grid-cols-[40px_1fr_20px] items-center px-2.5 py-1.5 transition-colors ${
                      groupBreak ? 'border-t-2 border-dashed border-[var(--border-strong)]/60' : ''
                    } ${
                      isCurrent
                        ? 'bg-[var(--accent-soft)] ring-1 ring-inset ring-[var(--accent-primary)]/40'
                        : rowPos % 2 === 1
                          ? 'bg-[var(--bg-surface)]/60'
                          : 'bg-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onJump(index)}
                      title={`Question ${index + 1}`}
                      className={`h-7 rounded-md font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {padNum(index + 1)}
                    </button>

                    <div className="flex items-center justify-center gap-2">
                      {MCQ_LABELS.map((displayLbl, optIdx) => {
                        const orderForQ = mcqOrderMap?.[id];
                        const canonicalLbl = orderForQ?.[optIdx] ?? displayLbl;
                        const isPicked = picked === canonicalLbl;
                        const isCorrectOpt = canonicalLbl === question.correctLabel;

                        let bubbleCls =
                          'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-brand hover:bg-[var(--accent-soft)]/50';

                        if (mode === 'exam') {
                          if (isPicked) {
                            bubbleCls =
                              'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)] ring-2 ring-[var(--accent-primary)]/25 shadow-xs scale-[1.03]';
                          }
                        } else if (isAnswered) {
                          if (isCorrectOpt && isPicked) {
                            bubbleCls =
                              'border-[#059669] bg-[#059669] text-white ring-2 ring-[#059669]/30';
                          } else if (isCorrectOpt) {
                            bubbleCls =
                              'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#6EE7B7] ring-1 ring-[#059669]/50';
                          } else if (isPicked) {
                            bubbleCls =
                              'border-[#DC2626] bg-[#DC2626] text-white ring-2 ring-[#DC2626]/25';
                          } else {
                            bubbleCls =
                              'border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 text-[var(--text-muted)] opacity-35';
                          }
                        }

                        const locked = mode === 'practice' && isAnswered;

                        return (
                          <button
                            key={displayLbl}
                            type="button"
                            disabled={locked}
                            aria-pressed={isPicked}
                            aria-label={`Question ${index + 1}, option ${displayLbl}`}
                            onClick={() => onSelectMCQ(id, canonicalLbl, index)}
                            className={`h-8 w-8 rounded-full border-2 font-mono-num text-[11px] font-extrabold flex items-center justify-center transition-all duration-150 ${
                              locked ? 'cursor-default' : 'cursor-pointer active:scale-95'
                            } ${bubbleCls}`}
                          >
                            {displayLbl}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center">
                      {mode === 'exam' ? (
                        isFlagged ? (
                          <Flag className="h-3 w-3 fill-amber-500 text-amber-500" />
                        ) : isDone ? (
                          <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                        ) : null
                      ) : isAnswered ? (
                        isRight ? (
                          <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F87171]" />
                        )
                      ) : isDone ? (
                        <Check className="h-3 w-3 text-[#059669]/70" />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* True / False Section */}
        {tfRows.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/80">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                True / False · {tfRows.length}
              </span>
              {language !== 'en' && (
                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-[11px] font-bold text-[var(--text-secondary)]"
                >
                  صح / خطأ
                </span>
              )}
            </div>

            {/* Column header */}
            <div className="grid grid-cols-[40px_1fr_20px] items-center px-2.5 py-1.5 border-b border-dashed border-[var(--border-hairline)] text-[10px] font-mono-num font-bold text-[var(--text-muted)]">
              <span className="text-center">#</span>
              <div className="flex items-center justify-center gap-4">
                <span className="w-14 text-center">
                  T{language !== 'en' ? ' · صح' : ''}
                </span>
                <span className="w-14 text-center">
                  F{language !== 'en' ? ' · خطأ' : ''}
                </span>
              </div>
              <span />
            </div>

            <div className="divide-y divide-[var(--border-hairline)]/40">
              {tfRows.map(({ id, index, question }, rowPos) => {
                const resp = responses[id];
                const isAnswered = typeof resp?.tfAnswer === 'boolean';
                const picked = resp?.tfAnswer;
                const isCurrent = index === currentIndex;
                const isFlagged = flaggedSet.has(id);
                const isDone = doneSet.has(id);
                const isRight = picked === question.answer;
                const groupBreak = rowPos > 0 && rowPos % 5 === 0;

                return (
                  <div
                    key={id}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    className={`grid grid-cols-[40px_1fr_20px] items-center px-2.5 py-1.5 transition-colors ${
                      groupBreak ? 'border-t-2 border-dashed border-[var(--border-strong)]/60' : ''
                    } ${
                      isCurrent
                        ? 'bg-[var(--accent-soft)] ring-1 ring-inset ring-[var(--accent-primary)]/40'
                        : rowPos % 2 === 1
                          ? 'bg-[var(--bg-surface)]/60'
                          : 'bg-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onJump(index)}
                      title={`Question ${index + 1}`}
                      className={`h-7 rounded-md font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {padNum(index + 1)}
                    </button>

                    <div className="flex items-center justify-center gap-4">
                      {([true, false] as const).map((val) => {
                        const isPicked = picked === val;
                        const isCorrectOpt = val === question.answer;

                        let bubbleCls =
                          'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-brand hover:bg-[var(--accent-soft)]/50';

                        if (mode === 'exam') {
                          if (isPicked) {
                            bubbleCls =
                              'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)] ring-2 ring-[var(--accent-primary)]/25 shadow-xs scale-[1.03]';
                          }
                        } else if (isAnswered) {
                          if (isCorrectOpt && isPicked) {
                            bubbleCls =
                              'border-[#059669] bg-[#059669] text-white ring-2 ring-[#059669]/30';
                          } else if (isCorrectOpt) {
                            bubbleCls =
                              'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/50 text-[#047857] dark:text-[#6EE7B7] ring-1 ring-[#059669]/50';
                          } else if (isPicked) {
                            bubbleCls =
                              'border-[#DC2626] bg-[#DC2626] text-white ring-2 ring-[#DC2626]/25';
                          } else {
                            bubbleCls =
                              'border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 text-[var(--text-muted)] opacity-35';
                          }
                        }

                        const locked = mode === 'practice' && isAnswered;

                        return (
                          <div key={String(val)} className="w-14 flex items-center justify-center">
                            <button
                              type="button"
                              disabled={locked}
                              aria-pressed={isPicked}
                              aria-label={`Question ${index + 1}, ${val ? 'True' : 'False'}`}
                              onClick={() => onSelectTF(id, val, index)}
                              className={`h-8 w-8 rounded-full border-2 font-mono-num text-[11px] font-extrabold flex items-center justify-center transition-all duration-150 ${
                                locked ? 'cursor-default' : 'cursor-pointer active:scale-95'
                              } ${bubbleCls}`}
                            >
                              {val ? 'T' : 'F'}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center">
                      {mode === 'exam' ? (
                        isFlagged ? (
                          <Flag className="h-3 w-3 fill-amber-500 text-amber-500" />
                        ) : isDone ? (
                          <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                        ) : null
                      ) : isAnswered ? (
                        isRight ? (
                          <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#F87171]" />
                        )
                      ) : isDone ? (
                        <Check className="h-3 w-3 text-[#059669]/70" />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
