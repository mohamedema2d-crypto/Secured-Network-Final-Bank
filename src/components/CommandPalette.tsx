import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Globe,
  Home,
  Layers,
  Moon,
  Palette,
  Search,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questions';
import type { AccentPalette, ChapterId, LanguageMode, ThemeMode, ViewRoute } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  language: LanguageMode;
  theme: ThemeMode;
  accent: AccentPalette;
  mistakeCount: number;
  onNavigate: (view: ViewRoute) => void;
  onOpenChapterStudy: (chapterId: ChapterId) => void;
  onJumpToQuestion: (questionId: string) => void;
  onStartBlitz: () => void;
  onStartMistakesDrill: () => void;
  onToggleTheme: () => void;
  onSelectAccent: (accent: AccentPalette) => void;
  onSelectLanguage: (lang: LanguageMode) => void;
  onToggleLanguage: () => void;
}

interface PaletteItem {
  id: string;
  group: 'actions' | 'chapters' | 'questions';
  title: string;
  subtitle?: string;
  badge?: string;
  icon: typeof Search;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  language,
  theme,
  accent,
  mistakeCount,
  onNavigate,
  onOpenChapterStudy,
  onJumpToQuestion,
  onStartBlitz,
  onStartMistakesDrill,
  onToggleTheme,
  onSelectAccent,
  onSelectLanguage,
  onToggleLanguage,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const isAr = language !== 'en';

    const actionItems: PaletteItem[] = [
      {
        id: 'act-home',
        group: 'actions',
        title: isAr ? 'الرئيسية · Home' : 'Home',
        subtitle: isAr ? 'ارجع للداشبورد الرئيسي' : 'Go to main dashboard',
        icon: Home,
        onSelect: () => onNavigate('home'),
      },
      {
        id: 'act-study',
        group: 'actions',
        title: isAr ? 'وضع المذاكرة · Study Bank' : 'Study Question Bank',
        subtitle: isAr ? '118 سؤال · فلاش كارد · ملاحظاتك' : '118 questions & 3D flashcards',
        icon: BookOpen,
        onSelect: () => onNavigate('study'),
      },
      {
        id: 'act-lab',
        group: 'actions',
        title: isAr ? 'معمل الرسومات والبصمجة · Lab' : 'Diagrams & Risk Matrix Lab',
        subtitle: isAr ? '6 رسومات · حاسبة المخاطر · ورقة الإنقاذ' : '6 diagrams, calculator & rescue sheet',
        icon: Layers,
        onSelect: () => onNavigate('lab'),
      },
      {
        id: 'act-blitz',
        group: 'actions',
        title: isAr ? 'كويز سريع (10 أسئلة) · Quick Blitz' : 'Quick 10-Question Blitz',
        subtitle: isAr ? 'ابدأ تحدي سريع مخلّط دلوقتي' : 'Launch a mixed 10-question sprint',
        icon: Zap,
        onSelect: onStartBlitz,
      },
      {
        id: 'act-test',
        group: 'actions',
        title: isAr ? 'وضع الاختبار · Self-Test' : 'Custom Self-Test',
        subtitle: isAr ? 'اختار الشابتر والمستوى والعدد' : 'Choose chapter, tier & length',
        icon: FileCheck2,
        onSelect: () => onNavigate('self-test'),
      },
      {
        id: 'act-exam',
        group: 'actions',
        title: isAr ? 'محاكاة الامتحان · Exam Simulation' : 'Exam Simulation (120 min)',
        subtitle: isAr ? '20 اختياري + 20 صح/غلط + 4 مقالي' : '20 MCQ + 20 T/F + 4 Short Answer',
        icon: ClipboardCheck,
        onSelect: () => onNavigate('exam'),
      },
      ...(mistakeCount > 0
        ? [
            {
              id: 'act-mistakes',
              group: 'actions' as const,
              title: isAr ? `راجع غلطاتك (${mistakeCount}) · Mistakes Bank` : `Drill Mistakes (${mistakeCount})`,
              subtitle: isAr ? 'اتدرب على الأسئلة اللي غلطت فيها قبل كده' : 'Retry previously missed questions',
              icon: AlertCircle,
              onSelect: onStartMistakesDrill,
            },
          ]
        : []),
      {
        id: 'act-theme',
        group: 'actions',
        title:
          theme === 'dark'
            ? isAr ? 'بدّل المظهر (فاتح / قراءة / داكن)' : 'Cycle Theme (Light / Paper / Dark)'
            : isAr ? 'بدّل المظهر (فاتح / قراءة / داكن)' : 'Cycle Theme (Light / Paper / Dark)',
        icon: theme === 'dark' ? Sun : Moon,
        onSelect: onToggleTheme,
      },
      {
        id: 'act-accent',
        group: 'actions',
        title: isAr ? 'غيّر لون الهوية (أزرق / زمردي / نيلي / كهرماني)' : 'Cycle Accent Palette',
        subtitle: isAr ? `الحالي: ${accent}` : `Current: ${accent}`,
        icon: Palette,
        onSelect: () => {
          const order: AccentPalette[] = ['cobalt', 'emerald', 'indigo', 'amber'];
          onSelectAccent(order[(order.indexOf(accent) + 1) % order.length]);
        },
      },
      {
        id: 'act-lang',
        group: 'actions',
        title: isAr ? 'بدّل نظام اللغة (EN / EN+AR / AR)' : 'Cycle Language (EN / EN+AR / AR)',
        icon: Globe,
        onSelect: onToggleLanguage,
      },
      {
        id: 'act-lang-en',
        group: 'actions',
        title: 'Language: English Only (EN)',
        icon: Globe,
        onSelect: () => onSelectLanguage('en'),
      },
      {
        id: 'act-lang-bi',
        group: 'actions',
        title: 'Language: English + Arabic Subtitle (EN+AR)',
        icon: Globe,
        onSelect: () => onSelectLanguage('bilingual'),
      },
      {
        id: 'act-lang-ar',
        group: 'actions',
        title: 'اللغة: عربي أولاً + المصطلح الإنجليزي (AR)',
        icon: Globe,
        onSelect: () => onSelectLanguage('ar'),
      },
    ];

    const chapterItems: PaletteItem[] = CHAPTERS.map((ch) => ({
      id: `ch-${ch.id}`,
      group: 'chapters',
      title: `Chapter 0${ch.number}: ${ch.titleEn}`,
      subtitle: isAr ? ch.titleAr : ch.summaryEn,
      icon: Sparkles,
      onSelect: () => onOpenChapterStudy(ch.id),
    }));

    const matchedActions = q
      ? actionItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            (item.subtitle && item.subtitle.toLowerCase().includes(q))
        )
      : actionItems.slice(0, 6);

    const matchedChapters = q
      ? chapterItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            (item.subtitle && item.subtitle.toLowerCase().includes(q))
        )
      : chapterItems;

    const matchedQuestions: PaletteItem[] = q
      ? ALL_QUESTIONS.filter((item) => {
          const hay = [
            item.id,
            item.sourceLabel,
            item.questionEn,
            item.questionAr,
            item.explanationEn,
            item.explanationAr,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        })
          .slice(0, 12)
          .map((item) => ({
            id: `q-${item.id}`,
            group: 'questions',
            title: item.questionEn,
            subtitle: isAr ? item.questionAr : item.explanationEn,
            badge: item.id,
            icon: Search,
            onSelect: () => onJumpToQuestion(item.id),
          }))
      : [];

    return [...matchedActions, ...matchedChapters, ...matchedQuestions];
  }, [
    query,
    language,
    theme,
    mistakeCount,
    onNavigate,
    onOpenChapterStudy,
    onJumpToQuestion,
    onStartBlitz,
    onStartMistakesDrill,
    onToggleTheme,
    onSelectAccent,
    onSelectLanguage,
    onToggleLanguage,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIdx, onClose]);

  const isAr = language !== 'en';

  const groupLabel: Record<PaletteItem['group'], string> = {
    actions: isAr ? 'تنقّل سريع وإجراءات' : 'Quick Actions',
    chapters: isAr ? 'الشباتر' : 'Chapters',
    questions: isAr ? 'نتائج الأسئلة' : 'Matching Questions',
  };

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 backdrop-blur-xs p-4 pt-[12vh] no-print"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick search command palette"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          >
            {/* Input row */}
            <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
              <Search className="h-4.5 w-4.5 text-brand shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'دوّر في الـ 118 سؤال أو روح لأي شابتر أو ميزة (مثال: Nmap, 445, مصيدة)...'
                    : 'Search 118 questions, ports, chapters, or quick actions...'
                }
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
              {items.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  {isAr ? 'مفيش نتايج مطابقة للبحث ده' : 'No matching results found.'}
                </div>
              ) : (
                (['actions', 'chapters', 'questions'] as const).map((group) => {
                  const groupItems = items.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={group} className="space-y-1">
                      <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        {groupLabel[group]}
                      </div>
                      {groupItems.map((item) => {
                        runningIndex += 1;
                        const currentIndex = runningIndex;
                        const isActive = currentIndex === activeIdx;
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIdx(currentIndex)}
                            onClick={() => {
                              item.onSelect();
                              onClose();
                            }}
                            className={`w-full flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-brand-soft text-brand'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70'
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 shrink-0 mt-0.5 ${
                                isActive ? 'text-brand' : 'text-[var(--text-muted)]'
                              }`}
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-medium">{item.title}</span>
                                {item.badge && (
                                  <span className="font-mono-num shrink-0 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              {item.subtitle && (
                                <p
                                  dir={isAr ? 'rtl' : 'ltr'}
                                  className={`truncate text-xs text-[var(--text-muted)] ${isAr ? 'font-arabic text-right' : 'text-left'}`}
                                >
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer hints */}
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-4 py-2 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 py-0.5 font-mono-num text-[10px]">↑↓</kbd>{' '}
                  Navigate
                </span>
                <span>
                  <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 py-0.5 font-mono-num text-[10px]">Enter</kbd>{' '}
                  Open
                </span>
                <span>
                  <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 py-0.5 font-mono-num text-[10px]">Esc</kbd>{' '}
                  Close
                </span>
              </div>
              <span className="font-mono-num">{ALL_QUESTIONS.length} Qs indexed</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
