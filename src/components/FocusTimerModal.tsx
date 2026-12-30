import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import type { LanguageMode } from '../types';
import { playCorrectSound } from '../utils/sound';

interface FocusTimerModalProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  language: LanguageMode;
  soundEnabled: boolean;
}

type TimerPreset = {
  id: 'focus' | 'short' | 'long';
  labelEn: string;
  labelAr: string;
  seconds: number;
};

const PRESETS: TimerPreset[] = [
  { id: 'focus', labelEn: 'Focus 25m', labelAr: 'تركيز 25 د', seconds: 25 * 60 },
  { id: 'short', labelEn: 'Break 5m', labelAr: 'استراحة 5 د', seconds: 5 * 60 },
  { id: 'long', labelEn: 'Long 15m', labelAr: 'راحة 15 د', seconds: 15 * 60 },
];

export function FocusTimerModal({
  open,
  onOpen,
  onClose,
  language,
  soundEnabled,
}: FocusTimerModalProps) {
  const [preset, setPreset] = useState<TimerPreset>(PRESETS[0]);
  const [remaining, setRemaining] = useState(PRESETS[0].seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playCorrectSound(soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  const selectPreset = (p: TimerPreset) => {
    setRunning(false);
    setPreset(p);
    setRemaining(p.seconds);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(preset.seconds);
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const pct = 1 - remaining / Math.max(1, preset.seconds);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  return (
    <>
      {/* Minimized floating pill when running & dialog closed */}
      <AnimatePresence>
        {!open && running && (
          <motion.button
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            type="button"
            onClick={onOpen}
            aria-label="Open running focus timer"
            className="fixed bottom-20 md:bottom-6 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-brand shadow-lg cursor-pointer no-print"
          >
            <Timer className="h-3.5 w-3.5" />
            <span className="font-mono-num">
              {mins}:{secs}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Dialog */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4 no-print"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Study Focus Timer"
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="clean-card w-full max-w-sm rounded-3xl p-6 space-y-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Timer className="h-4.5 w-4.5 text-brand" />
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {language !== 'en' ? 'مؤقت المذاكرة (Pomodoro)' : 'Study Focus Timer'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close focus timer"
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      preset.id === p.id
                        ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {language !== 'en' ? p.labelAr : p.labelEn}
                  </button>
                ))}
              </div>

              <div className="flex justify-center">
                <div className="relative h-40 w-40 flex items-center justify-center">
                  <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90" aria-hidden="true">
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="var(--border-hairline)"
                      strokeWidth="8"
                    />
                    <motion.circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      animate={{ strokeDashoffset: circumference * (1 - pct) }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div className="font-mono-num text-3xl font-extrabold text-[var(--text-primary)]">
                      {mins}:{secs}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)] mt-0.5">
                      {remaining === 0
                        ? language !== 'en' ? 'الوقت خلص!' : 'Time is up!'
                        : running
                          ? language !== 'en' ? 'ركّز في المذاكرة' : 'Stay focused'
                          : language !== 'en' ? 'جاهز للبدء' : 'Ready'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (remaining === 0) setRemaining(preset.seconds);
                    setRunning((r) => !r);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl btn-brand py-3 text-sm font-semibold cursor-pointer"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running
                    ? language !== 'en' ? 'إيقاف مؤقت' : 'Pause'
                    : language !== 'en' ? 'ابدأ' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Reset timer"
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
