import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCheck2,
  FileDown,
  Grid2x2,
  Layers,
  List,
  NotebookPen,
  Play,
  Printer,
  RotateCw,
  Search,
  Sparkles,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  CHEAT_SHEET_SUMMARY,
} from '../data/questions';
import type { ChapterId, LanguageMode, Question, QuestionType, Tier } from '../types';
import { filterQuestions } from '../utils/examLogic';
import { playFlipSound } from '../utils/sound';
import { loadStudyState, saveStudyState } from '../utils/storage';
import { BilingualText } from './BilingualText';
import { DiagramRenderer } from './DiagramRenderer';
import { PrintPdfModal, type PrintSectionPreset } from './PrintPdfModal';
import studyCiaVaultImg from '../assets/images/study_cia_vault_1798579084318.jpg';

interface StudyViewProps {
  language: LanguageMode;
  initialChapter?: ChapterId | 'all';
  initialQuestionId?: string | null;
  onClearInitialQuestion?: () => void;
  onStartChapterTest?: (chapterId: ChapterId, type?: QuestionType | 'all') => void;
  onOpenTimer?: () => void;
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  studiedIds: string[];
  onMarkStudied: (id: string) => void;
  onToggleStudied?: (id: string) => void;
  onMarkStudiedBatch: (ids: string[]) => void;
  notes: Record<string, string>;
  onSaveNote: (id: string, text: string) => void;
  soundEnabled: boolean;
}

export function StudyView({
  language,
  initialChapter = 'all',
  initialQuestionId = null,
  onClearInitialQuestion,
  onStartChapterTest,
  onOpenTimer,
  bookmarkedIds,
  onToggleBookmark,
  studiedIds,
  onMarkStudied,
  onToggleStudied,
  onMarkStudiedBatch,
  notes,
  onSaveNote,
  soundEnabled,
}: StudyViewProps) {
  const [savedStudy] = useState(() => (initialQuestionId ? null : loadStudyState()));
  const useSaved = Boolean(
    savedStudy && (initialChapter === 'all' || savedStudy.chapterId === initialChapter)
  );

  const [chapterId, setChapterId] = useState<ChapterId | 'all'>(
    useSaved && savedStudy ? savedStudy.chapterId : initialChapter
  );
  const [browseAll, setBrowseAll] = useState<boolean>(
    useSaved && savedStudy ? savedStudy.browseAll : false
  );
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'all'>(
    useSaved && savedStudy ? savedStudy.typeFilter : 'all'
  );
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>(
    useSaved && savedStudy ? savedStudy.tierFilter : 'all'
  );
  const [search, setSearch] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(
    useSaved && savedStudy ? savedStudy.bookmarkedOnly : false
  );
  const [unstudiedOnly, setUnstudiedOnly] = useState(
    useSaved && savedStudy ? savedStudy.unstudiedOnly : false
  );
  const [notesOnly, setNotesOnly] = useState(
    useSaved && savedStudy ? savedStudy.notesOnly : false
  );
  const [diagramsOnly, setDiagramsOnly] = useState(
    useSaved && savedStudy ? savedStudy.diagramsOnly : false
  );
  const [flaggedNotesOnly, setFlaggedNotesOnly] = useState(
    useSaved && savedStudy ? savedStudy.flaggedNotesOnly : false
  );
  // Answers are visible immediately in sequence by default; store only explicitly hidden IDs
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [openNoteIds, setOpenNoteIds] = useState<Set<string>>(() => new Set());
  const [showCheatSheet, setShowCheatSheet] = useState(
    useSaved && savedStudy ? savedStudy.showCheatSheet : false
  );
  const [viewMode, setViewMode] = useState<'list' | 'flashcards'>(
    useSaved && savedStudy ? savedStudy.viewMode : 'list'
  );
  const [deckIndex, setDeckIndex] = useState(
    useSaved && savedStudy ? savedStudy.deckIndex : 0
  );
  const [isFlipped, setIsFlipped] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printPreset, setPrintPreset] = useState<PrintSectionPreset>({
    chapterId: 'all',
    typeFilter: 'all',
  });

  useEffect(() => {
    saveStudyState({
      chapterId,
      browseAll,
      typeFilter,
      tierFilter,
      viewMode,
      deckIndex,
      diagramsOnly,
      bookmarkedOnly,
      unstudiedOnly,
      notesOnly,
      flaggedNotesOnly,
      showCheatSheet,
    });
  }, [
    chapterId,
    browseAll,
    typeFilter,
    tierFilter,
    viewMode,
    deckIndex,
    diagramsOnly,
    bookmarkedOnly,
    unstudiedOnly,
    notesOnly,
    flaggedNotesOnly,
    showCheatSheet,
  ]);

  const openPrint = (preset: PrintSectionPreset) => {
    setPrintPreset(preset);
    setPrintOpen(true);
  };

  useEffect(() => {
    if (!initialQuestionId) return;
    setChapterId('all');
    setBrowseAll(true);
    setTypeFilter('all');
    setTierFilter('all');
    setBookmarkedOnly(false);
    setDiagramsOnly(false);
    setFlaggedNotesOnly(false);
    setViewMode('list');
    setSearch(initialQuestionId);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.delete(initialQuestionId);
      return next;
    });
    onMarkStudied(initialQuestionId);
    onClearInitialQuestion?.();
  }, [initialQuestionId, onClearInitialQuestion, onMarkStudied]);

  const chapterStats = useMemo(() => {
    const studiedSet = new Set(studiedIds);
    return CHAPTERS.map((ch) => {
      const qs = ALL_QUESTIONS.filter((q) => q.chapterId === ch.id);
      const tf = qs.filter((q) => q.type === 'tf').length;
      const mcq = qs.filter((q) => q.type === 'mcq').length;
      const short = qs.filter((q) => q.type === 'short').length;
      const diagrams = qs.filter((q) => Boolean(q.diagramId)).length;
      const done = qs.filter((q) => studiedSet.has(q.id)).length;
      const pct = Math.round((done / Math.max(1, qs.length)) * 100);
      return { chapter: ch, total: qs.length, tf, mcq, short, diagrams, done, pct };
    });
  }, [studiedIds]);

  const activeChapterMeta = useMemo(
    () => (chapterId === 'all' ? null : chapterStats.find((c) => c.chapter.id === chapterId) ?? null),
    [chapterId, chapterStats]
  );

  const hasActiveFilter = Boolean(
    search.trim() ||
      typeFilter !== 'all' ||
      tierFilter !== 'all' ||
      bookmarkedOnly ||
      unstudiedOnly ||
      notesOnly ||
      diagramsOnly ||
      flaggedNotesOnly
  );

  const showChaptersHub = chapterId === 'all' && !browseAll && !hasActiveFilter;

  const openChapter = (id: ChapterId, type: QuestionType | 'all' = 'all', onlyDiagrams = false) => {
    setChapterId(id);
    setBrowseAll(false);
    setTypeFilter(type);
    setTierFilter('all');
    setDiagramsOnly(onlyDiagrams);
    setBookmarkedOnly(false);
    setUnstudiedOnly(false);
    setNotesOnly(false);
    setFlaggedNotesOnly(false);
    setSearch('');
    setDeckIndex(0);
    setIsFlipped(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToChaptersHub = () => {
    setChapterId('all');
    setBrowseAll(false);
    setTypeFilter('all');
    setTierFilter('all');
    setDiagramsOnly(false);
    setBookmarkedOnly(false);
    setUnstudiedOnly(false);
    setNotesOnly(false);
    setFlaggedNotesOnly(false);
    setSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtered = useMemo(() => {
    const base = filterQuestions(ALL_QUESTIONS, {
      chapterId,
      type: typeFilter,
      tier: tierFilter,
      search,
      bookmarkedOnly,
      diagramsOnly,
      flaggedNotesOnly,
      bookmarkedIds,
    });
    const studiedSet = new Set(studiedIds);
    return base.filter((q) => {
      if (unstudiedOnly && studiedSet.has(q.id)) return false;
      if (notesOnly && !notes[q.id]?.trim()) return false;
      return true;
    });
  }, [
    chapterId,
    typeFilter,
    tierFilter,
    search,
    bookmarkedOnly,
    unstudiedOnly,
    notesOnly,
    diagramsOnly,
    flaggedNotesOnly,
    bookmarkedIds,
    studiedIds,
    notes,
  ]);

  const toggleReveal = (id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const revealAllVisible = () => {
    const ids = filtered.map((q) => q.id);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const hideAll = () => {
    const ids = filtered.map((q) => q.id);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  };

  const markAllVisibleDone = () => {
    onMarkStudiedBatch(filtered.map((q) => q.id));
  };

  const toggleNoteEditor = (id: string) => {
    setOpenNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    if (viewMode !== 'flashcards' || filtered.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const safe = Math.min(deckIndex, filtered.length - 1);
      const current = filtered[safe];
      if (!current) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => {
          const next = !prev;
          if (next) onMarkStudied(current.id);
          playFlipSound(soundEnabled);
          return next;
        });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsFlipped(false);
        setDeckIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsFlipped(false);
        setDeckIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'b') {
        onToggleBookmark(current.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, filtered, deckIndex, soundEnabled, onMarkStudied, onToggleBookmark]);

  const clearFilters = () => {
    setChapterId('all');
    setBrowseAll(false);
    setTypeFilter('all');
    setTierFilter('all');
    setSearch('');
    setBookmarkedOnly(false);
    setUnstudiedOnly(false);
    setNotesOnly(false);
    setDiagramsOnly(false);
    setFlaggedNotesOnly(false);
  };

  const typeLabel = (q: Question) => {
    if (q.type === 'tf') return `True / False`;
    if (q.type === 'mcq') return `MCQ`;
    return `Short Answer`;
  };

  const chapterName = (id: ChapterId) => {
    const ch = CHAPTERS.find((c) => c.id === id);
    return ch ? `Ch ${ch.number}: ${ch.titleEn}` : id;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 pb-24 lg:pb-14 space-y-6">
      {/* Cinematic Dark-Sapphire Study Masthead */}
      <div className="masthead-dark rounded-3xl grid grid-cols-1 md:grid-cols-12 items-stretch text-slate-100">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-16 h-60 w-60 rounded-full blur-[90px] opacity-30"
          style={{ background: 'radial-gradient(circle, var(--accent-primary) 0%, transparent 70%)' }}
        />
        <div className="relative z-10 md:col-span-8 p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <BilingualText
              as="h1"
              language={language}
              en="Study Question Bank"
              ar="بنك الأسئلة للمذاكرة"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
              arClassName="text-base sm:text-lg font-semibold text-slate-200"
            />
            <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
              Showing <strong className="text-white">{filtered.length}</strong> of 118 questions ·{' '}
              <span style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}>{studiedIds.length} reviewed</span> ·{' '}
              {bookmarkedIds.length} bookmarked
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Study view mode"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 backdrop-blur-md p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeckIndex(0);
                  setIsFlipped(false);
                  setViewMode('flashcards');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'flashcards'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Flashcards
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCheatSheet((v) => !v)}
              aria-expanded={showCheatSheet}
              className="inline-flex items-center justify-center gap-2 rounded-xl btn-brand px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>{showCheatSheet ? 'Hide Cheat Sheet' : 'Cheat Sheet'}</span>
              {showCheatSheet ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {onOpenTimer && (
              <button
                type="button"
                onClick={onOpenTimer}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 hover:bg-white/16 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Timer className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>{language !== 'en' ? 'مؤقت التركيز' : 'Timer'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                openPrint({
                  chapterId,
                  typeFilter,
                  diagramsOnly,
                  bookmarkedOnly,
                })
              }
              aria-label="Print filtered study questions"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 hover:bg-white/16 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap no-print"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{language !== 'en' ? 'طباعة PDF' : 'Print PDF'}</span>
            </button>
          </div>
        </div>

        <div className="relative md:col-span-4 min-h-[150px] bg-[#060E18] border-t md:border-t-0 md:border-l border-white/10 overflow-hidden animate-img-sheen">
          <img
            src={studyCiaVaultImg}
            alt="Three interlocking modules symbolizing the CIA Triad: padlock, integrity prism, and redundant server blades"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover animate-ken-burns"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071022]/55 via-transparent to-transparent hidden md:block"
          />
        </div>
      </div>

      {/* Collapsible Basmaga Quick Cheat Sheet */}
      <AnimatePresence initial={false}>
        {showCheatSheet && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="clean-card rounded-2xl p-5 sm:p-6 space-y-5 border-[var(--accent-primary)]/30">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Basmaga Quick-Rescue Cheat Sheet
                </h2>
                {language !== 'en' && (
                  <p dir="rtl" className="font-arabic text-sm text-slate-500 dark:text-slate-400">
                    ملخص البصمجة السريع (صح/غلط + جدول الإنقاذ)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {CHEAT_SHEET_SUMMARY.tfRules.map((rule) => (
                  <div
                    key={rule.ruleEn}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40 p-4 space-y-2.5"
                  >
                    <div className="text-xs font-bold text-brand">
                      {rule.ruleEn}
                    </div>
                    {language !== 'en' && (
                      <div dir="rtl" className="font-arabic text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {rule.ruleAr}
                      </div>
                    )}
                    <div className="space-y-2 pt-1">
                      {rule.items.map((it) => (
                        <div
                          key={it.q}
                          className="text-xs border-t border-slate-200/70 dark:border-slate-800 pt-2 flex flex-col gap-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num font-semibold text-[#DC2626] dark:text-[#F87171]">
                              {it.word}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-mono-num">
                              {it.q}
                            </span>
                          </div>
                          {language !== 'en' && (
                            <span dir="rtl" className="font-arabic text-slate-600 dark:text-slate-300">
                              {it.fixAr}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {CHEAT_SHEET_SUMMARY.quickFacts.map((fact) => (
                  <div
                    key={fact.labelEn}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-800/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                      <span>{fact.labelEn}</span>
                      {language !== 'en' && (
                        <span dir="rtl" className="font-arabic text-brand">
                          {fact.labelAr}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-mono-num leading-relaxed">
                      {fact.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Filter & Search Toolbar */}
      <section className="clean-card rounded-2xl p-4 sm:p-5 space-y-4">
        {/* Search bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <label htmlFor="study-search" className="sr-only">
            Search questions in English or Arabic
          </label>
          <input
            id="study-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              language !== 'en'
                ? 'Search questions, terms, ports, or Arabic keywords (e.g. Nmap, Mantrap, مصيدة)...'
                : 'Search questions, terms, ports, or protocols (e.g. Nmap, Mantrap, 445)...'
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter rows */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="study-chapter" className="sr-only">
              Filter by chapter
            </label>
            <select
              id="study-chapter"
              value={chapterId}
              onChange={(e) => {
                const val = e.target.value as ChapterId | 'all';
                if (val === 'all') {
                  setChapterId('all');
                  setBrowseAll(true);
                } else {
                  openChapter(val);
                }
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[var(--accent-primary)] focus:outline-none"
            >
              <option value="all">All Chapters (118)</option>
              {CHAPTERS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch {ch.number}: {ch.titleEn}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Filter by question type"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/60 p-1"
          >
            {(
              [
                ['all', 'All'],
                ['tf', 'T/F'],
                ['mcq', 'MCQ'],
                ['short', 'Short'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === val
                    ? 'bg-[var(--bg-surface)] dark:bg-[var(--accent-primary)] text-[var(--text-primary)] dark:text-[var(--accent-on)] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {typeFilter === 'tf' && (
            <select
              aria-label="Filter True/False by difficulty tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as Tier | 'all')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Tiers</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          )}
        </div>

        {/* Toggle chips + bulk reveal */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/70 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBookmarkedOnly((v) => !v)}
              aria-pressed={bookmarkedOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                bookmarkedOnly
                  ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Bookmarked ({bookmarkedIds.length})
            </button>

            <button
              type="button"
              onClick={() => setDiagramsOnly((v) => !v)}
              aria-pressed={diagramsOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                diagramsOnly
                  ? 'border-[var(--accent-secondary)] bg-teal-soft text-brand'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#0E7490]/50'
              }`}
            >
              Diagrams (6)
            </button>

            <button
              type="button"
              onClick={() => setUnstudiedOnly((v) => !v)}
              aria-pressed={unstudiedOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                unstudiedOnly
                  ? 'border-[var(--accent-secondary)] bg-teal-soft text-teal-brand'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--accent-secondary)]/50'
              }`}
            >
              {language !== 'en'
                ? `لسه ماذاكرتهوش (${Math.max(0, 118 - studiedIds.length)})`
                : `Unstudied (${Math.max(0, 118 - studiedIds.length)})`}
            </button>

            <button
              type="button"
              onClick={() => setNotesOnly((v) => !v)}
              aria-pressed={notesOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                notesOnly
                  ? 'border-[var(--accent-warm)] bg-warm-soft text-warm-brand'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[var(--accent-warm)]/50'
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5" />
              {language !== 'en'
                ? `ملاحظاتي (${Object.keys(notes).length})`
                : `My Notes (${Object.keys(notes).length})`}
            </button>

            <button
              type="button"
              onClick={() => setFlaggedNotesOnly((v) => !v)}
              aria-pressed={flaggedNotesOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                flaggedNotesOnly
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Source Notes
            </button>

            <button
              type="button"
              onClick={() =>
                openPrint({
                  chapterId,
                  typeFilter,
                  diagramsOnly,
                  bookmarkedOnly,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand hover:bg-[var(--accent-primary)]/18 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className={language !== 'en' ? 'font-arabic' : ''}>
                {language !== 'en' ? 'طباعة PDF' : 'Print PDF'}
              </span>
            </button>
          </div>

          {viewMode === 'list' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={markAllVisibleDone}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#059669] dark:text-[#34D399] hover:bg-[#059669]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {language !== 'en' ? 'علّم الكل تم' : 'Mark All Done'}
              </button>
              <button
                type="button"
                onClick={revealAllVisible}
                className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-[var(--accent-primary)]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                {language !== 'en' ? 'إظهار الكل' : 'Show All'}
              </button>
              <button
                type="button"
                onClick={hideAll}
                className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-500/10 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {language !== 'en' ? 'إخفاء الكل' : 'Hide All'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Quick Chapter Navigation Strip */}
      <nav aria-label="Chapters" className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
        <button
          type="button"
          onClick={backToChaptersHub}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            showChaptersHub
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)] shadow-xs'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-brand'
          }`}
        >
          <Grid2x2 className="h-3.5 w-3.5" />
          <span className={language === 'ar' ? 'font-arabic' : ''}>
            {language === 'ar' ? 'كل الشباتر (5)' : 'All Chapters'}
          </span>
        </button>

        {chapterStats.map(({ chapter, done, total }) => {
          const active = chapterId === chapter.id;
          const isComplete = done === total && total > 0;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => openChapter(chapter.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[var(--accent-primary)] bg-brand-soft text-brand ring-1 ring-[var(--accent-primary)]/25'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="font-mono-num font-bold">Ch {chapter.number}</span>
              <span className={language === 'ar' ? 'font-arabic' : ''}>
                {language === 'ar' ? chapter.titleAr : chapter.titleEn.split('&')[0].trim()}
              </span>
              <span
                className={`font-mono-num text-[10.5px] px-1.5 py-0.5 rounded-md ${
                  isComplete
                    ? 'bg-[#059669]/15 text-[#047857] dark:text-[#6EE7B7]'
                    : active
                      ? 'bg-[var(--accent-primary)]/15 text-brand'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {done}/{total}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setChapterId('all');
            setBrowseAll(true);
            setTypeFilter('all');
            setDiagramsOnly(false);
          }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            browseAll && chapterId === 'all'
              ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
          }`}
        >
          <List className="h-3.5 w-3.5" />
          <span className={language === 'ar' ? 'font-arabic' : ''}>
            {language === 'ar' ? 'كل الأسئلة (118)' : 'All 118'}
          </span>
        </button>
      </nav>

      {/* Main Content Area: Animated switch between Chapters Hub and focused Chapter/List */}
      <AnimatePresence mode="wait">
        {showChaptersHub ? (
          <motion.section
            key="chapters-hub"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
              <div className="space-y-1">
                <BilingualText
                  as="h2"
                  language={language}
                  en="Choose a Chapter to Study or Test"
                  ar="اختار شابتر واحد ذاكره لوحده أو اختبر نفسك عليه"
                  className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setChapterId('all');
                  setBrowseAll(true);
                }}
                className="self-start sm:self-auto text-xs sm:text-sm font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
              >
                {language !== 'en' ? 'تصفح كل الـ 118 سؤال ←' : 'Browse all 118 questions →'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chapterStats.map(({ chapter, total, tf, mcq, short, diagrams, done, pct }) => (
                <article
                  key={chapter.id}
                  className="clean-card clean-card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3.5">
                    {/* Chapter top row */}
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center rounded-xl bg-brand-soft px-3 py-1 font-mono-num text-xs font-extrabold text-brand">
                        CH {chapter.number}
                      </span>
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          pct === 100
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {done}/{total} ({pct}%)
                      </span>
                    </div>

                    {/* Title & summary */}
                    <div className="space-y-1.5">
                      <BilingualText
                        as="h3"
                        language={language}
                        en={chapter.titleEn}
                        ar={chapter.titleAr}
                        className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)] leading-snug"
                      />
                      <BilingualText
                        as="p"
                        language={language}
                        en={chapter.summaryEn}
                        ar={chapter.summaryAr}
                        className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed"
                      />
                    </div>

                    {/* Progress bar */}
                    <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{
                          background:
                            pct === 100
                              ? 'var(--correct)'
                              : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                        }}
                      />
                    </div>

                    {/* Separate per-type quick jump buttons inside each chapter */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {tf > 0 && (
                        <button
                          type="button"
                          onClick={() => openChapter(chapter.id, 'tf')}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 hover:border-[var(--accent-primary)]/60 hover:text-brand px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer"
                        >
                          {language === 'ar' ? `صح/غلط (${tf})` : `T/F (${tf})`}
                        </button>
                      )}
                      {mcq > 0 && (
                        <button
                          type="button"
                          onClick={() => openChapter(chapter.id, 'mcq')}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 hover:border-[var(--accent-primary)]/60 hover:text-brand px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer"
                        >
                          {language === 'ar' ? `اختياري (${mcq})` : `MCQ (${mcq})`}
                        </button>
                      )}
                      {short > 0 && (
                        <button
                          type="button"
                          onClick={() => openChapter(chapter.id, 'short')}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 hover:border-[var(--accent-primary)]/60 hover:text-brand px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer"
                        >
                          {language === 'ar' ? `مقالي (${short})` : `Short (${short})`}
                        </button>
                      )}
                      {diagrams > 0 && (
                        <button
                          type="button"
                          onClick={() => openChapter(chapter.id, 'all', true)}
                          className="rounded-lg border border-[var(--accent-secondary)]/35 bg-teal-soft px-2.5 py-1.5 text-[11.5px] font-semibold text-teal-brand transition-colors cursor-pointer"
                        >
                          {language === 'ar' ? `رسومات (${diagrams})` : `Diagrams (${diagrams})`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Primary actions: Study Chapter, Test Chapter, & PDF */}
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-2 pt-3 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => openChapter(chapter.id)}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl btn-brand px-3 py-2 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {language !== 'en' ? 'ذاكر الشابتر' : 'Study'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartChapterTest?.(chapter.id, 'all')}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/40 bg-brand-soft hover:bg-[var(--accent-primary)]/18 px-3 py-2 text-xs sm:text-sm font-bold text-brand transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileCheck2 className="h-4 w-4 shrink-0" />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {language !== 'en' ? 'اختبر نفسك' : 'Test Ch'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openPrint({
                          chapterId: chapter.id,
                          typeFilter: 'all',
                        })
                      }
                      title={language !== 'en' ? `طباعة شابتر ${chapter.number} PDF` : `Print Chapter ${chapter.number} PDF`}
                      aria-label={`Print Chapter ${chapter.number} as PDF`}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/60 hover:text-brand px-3 py-2 text-xs font-bold text-[var(--text-secondary)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileDown className="h-4 w-4 shrink-0" />
                      <span className="font-mono-num">PDF</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </motion.section>
        ) : (
          <motion.div
            key={`study-view-${chapterId}-${typeFilter}-${diagramsOnly ? 'diag' : 'std'}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            {/* Dedicated Chapter Focus Header when studying a single chapter */}
            {activeChapterMeta && (
              <section className="clean-card rounded-3xl p-5 sm:p-6 border-[var(--accent-primary)]/30 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={backToChaptersHub}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-brand hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className={`h-3.5 w-3.5 ${language === 'ar' ? 'rotate-180' : ''}`} />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'كل الشباتر' : 'All Chapters'}
                    </span>
                  </button>

                  <span className="font-mono-num text-xs font-bold text-brand">
                    CH {activeChapterMeta.chapter.number} · {activeChapterMeta.done}/{activeChapterMeta.total} ({activeChapterMeta.pct}%)
                  </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <BilingualText
                      as="h2"
                      language={language}
                      en={activeChapterMeta.chapter.titleEn}
                      ar={activeChapterMeta.chapter.titleAr}
                      className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug"
                    />
                    <BilingualText
                      as="p"
                      language={language}
                      en={activeChapterMeta.chapter.summaryEn}
                      ar={activeChapterMeta.chapter.summaryAr}
                      className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        openPrint({
                          chapterId: activeChapterMeta.chapter.id,
                          typeFilter,
                          diagramsOnly,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--accent-primary)]/40 bg-brand-soft hover:bg-[var(--accent-primary)]/18 px-4 py-2.5 text-xs sm:text-sm font-bold text-brand transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileDown className="h-4 w-4 shrink-0" />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {language !== 'en' ? 'طباعة PDF' : 'Print PDF'}
                      </span>
                    </button>

                    {onStartChapterTest && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartChapterTest(
                            activeChapterMeta.chapter.id,
                            typeFilter
                          )
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl btn-brand px-5 py-2.5 text-xs sm:text-sm font-bold shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 shrink-0" />
                        <span className={language !== 'en' ? 'font-arabic' : ''}>
                          {typeFilter === 'all'
                            ? language !== 'en'
                              ? `اختبر نفسك في شابتر ${activeChapterMeta.chapter.number}`
                              : `Test Ch ${activeChapterMeta.chapter.number} (${activeChapterMeta.total})`
                            : typeFilter === 'tf'
                              ? language !== 'en'
                                ? `اختبر صح/غلط (${activeChapterMeta.tf})`
                                : `Test T/F (${activeChapterMeta.tf})`
                              : typeFilter === 'mcq'
                                ? language !== 'en'
                                  ? `اختبر اختياري (${activeChapterMeta.mcq})`
                                  : `Test MCQ (${activeChapterMeta.mcq})`
                                : language !== 'en'
                                  ? `اختبر مقالي (${activeChapterMeta.short})`
                                  : `Test Short (${activeChapterMeta.short})`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${activeChapterMeta.pct}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{
                      background:
                        activeChapterMeta.pct === 100
                          ? 'var(--correct)'
                          : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                    }}
                  />
                </div>

                {/* Per-section tabs inside this chapter */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-hairline)]">
                  {(
                    [
                      ['all', language === 'ar' ? 'كل الشابتر' : 'All in Chapter', activeChapterMeta.total],
                      ['tf', language === 'ar' ? 'صح / غلط' : 'T/F', activeChapterMeta.tf],
                      ['mcq', language === 'ar' ? 'اختياري' : 'MCQ', activeChapterMeta.mcq],
                      ['short', language === 'ar' ? 'مقالي' : 'Short', activeChapterMeta.short],
                    ] as const
                  )
                    .filter(([, , count]) => count > 0)
                    .map(([val, label, count]) => {
                      const active = typeFilter === val && !diagramsOnly;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setTypeFilter(val);
                            setDiagramsOnly(false);
                            setTierFilter('all');
                            setDeckIndex(0);
                            setIsFlipped(false);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on)] shadow-xs'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-brand'
                          }`}
                        >
                          <span className={language === 'ar' ? 'font-arabic' : ''}>{label}</span>
                          <span className={`font-mono-num text-[11px] ${active ? 'opacity-90' : 'text-[var(--text-muted)]'}`}>
                            ({count})
                          </span>
                        </button>
                      );
                    })}

                  {activeChapterMeta.diagrams > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypeFilter('all');
                        setDiagramsOnly((v) => !v);
                        setDeckIndex(0);
                        setIsFlipped(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        diagramsOnly
                          ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white shadow-xs'
                          : 'border-[var(--accent-secondary)]/35 bg-teal-soft text-teal-brand hover:border-[var(--accent-secondary)]'
                      }`}
                    >
                      <span className={language === 'ar' ? 'font-arabic' : ''}>
                        {language === 'ar' ? 'رسومات' : 'Diagrams'}
                      </span>
                      <span className="font-mono-num text-[11px]">({activeChapterMeta.diagrams})</span>
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Notice for skipped Q1 when browsing T/F or MCQ */}
            {(typeFilter === 'tf' || typeFilter === 'mcq' || typeFilter === 'all') &&
              !search &&
              !bookmarkedOnly &&
              !diagramsOnly && (
                <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
                  Source note: Q1 is skipped in the original video for both True/False and MCQ sections (both run Q2–Q50).
                </p>
              )}

            {/* Question List */}
            {filtered.length === 0 ? (
              <div className="clean-card rounded-2xl p-10 text-center space-y-3">
                <BookOpenCheck className="h-8 w-8 mx-auto text-slate-400" />
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  No matching questions found
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Try clearing your search term or resetting the active filters.
                </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-2 rounded-xl btn-brand px-4 py-2 text-sm font-semibold text-[var(--accent-on)] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'flashcards' ? (
        (() => {
          const safeIdx = Math.min(deckIndex, filtered.length - 1);
          const card = filtered[safeIdx];
          const isCardBookmarked = bookmarkedIds.includes(card.id);
          const flipCard = () => {
            const nextFlip = !isFlipped;
            setIsFlipped(nextFlip);
            playFlipSound(soundEnabled);
            if (nextFlip) {
              onMarkStudied(card.id);
            }
          };
          const goPrev = () => {
            setIsFlipped(false);
            setDeckIndex(Math.max(0, safeIdx - 1));
          };
          const goNext = () => {
            setIsFlipped(false);
            setDeckIndex(Math.min(filtered.length - 1, safeIdx + 1));
          };

          return (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  Card {safeIdx + 1} / {filtered.length}
                </span>
                <span>
                  {language !== 'en'
                    ? 'Space يقلب · ← → يتنقل · B يحفظ'
                    : 'Space flip · ← → move · B bookmark'}
                </span>
              </div>

              <div className="perspective-1200">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={flipCard}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      flipCard();
                    } else if (e.key === 'ArrowRight') {
                      goNext();
                    } else if (e.key === 'ArrowLeft') {
                      goPrev();
                    }
                  }}
                  className={`relative min-h-[340px] w-full cursor-pointer transition-transform duration-500 preserve-3d focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)] rounded-3xl ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="backface-hidden absolute inset-0 clean-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 border-[var(--accent-primary)]/30">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono-num text-xs font-semibold text-brand">
                        {card.id} · {typeLabel(card)} · {chapterName(card.chapterId)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(card.id);
                        }}
                        aria-label={isCardBookmarked ? 'Remove bookmark' : 'Bookmark card'}
                        className={`p-2 rounded-xl border cursor-pointer ${
                          isCardBookmarked
                            ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                            : 'border-slate-200 dark:border-slate-800 text-slate-400'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isCardBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="my-auto space-y-4">
                      <BilingualText
                        as="h2"
                        language={language}
                        en={card.questionEn}
                        ar={card.questionAr}
                        className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug"
                        arClassName="text-base sm:text-lg font-medium"
                      />
                      {card.type === 'mcq' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                          {card.options.map((opt) => (
                            <div key={opt.label} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
                              <strong className="font-mono-num mr-1">{opt.label})</strong>
                              {opt.textEn}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-brand">
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Click to reveal answer &amp; explanation</span>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 clean-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-4 border-2 border-[#059669]/55 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 overflow-y-auto">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        {card.id} · {language === 'ar' ? 'الإجابة الصحيحة' : 'Official Answer'}
                      </span>
                      <span className="text-[var(--text-muted)]">{language !== 'en' ? 'اضغط ترجع للسؤال' : 'Click to flip back'}</span>
                    </div>

                    <div className="space-y-3.5 my-auto">
                      {card.type === 'tf' && (
                        <div
                          className={`rounded-2xl border border-s-4 p-4 space-y-2 ${
                            card.answer
                              ? 'border-[#059669]/40 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35'
                              : 'border-[#DC2626]/40 border-s-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30'
                          }`}
                        >
                          <div
                            className={`flex items-center justify-between gap-3 font-display text-2xl sm:text-3xl font-extrabold ${
                              card.answer ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            }`}
                          >
                            <span dir="ltr" className="inline-flex items-center gap-2">
                              {card.answer ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
                              {card.answer ? 'TRUE' : 'FALSE'}
                            </span>
                            {language !== 'en' && (
                              <span dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl font-extrabold">
                                {card.answer ? 'صح ✓' : 'غلط ✗'}
                              </span>
                            )}
                          </div>
                          {card.quickFixEn && (
                            <p dir="ltr" className="text-left text-xs sm:text-sm text-amber-800 dark:text-amber-300 font-semibold pt-1 border-t border-current/15">
                              Quick Fix: {card.quickFixEn}
                            </p>
                          )}
                        </div>
                      )}

                      {card.type === 'mcq' && (
                        <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 p-4 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                            <span>Answer</span>
                            {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic normal-case tracking-normal">الإجابة</span>}
                          </div>
                          <div className="flex items-start gap-2.5 text-[#065F46] dark:text-[#A7F3D0]">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white font-mono-num text-sm font-extrabold">
                              {card.correctLabel}
                            </span>
                            <div className="flex-1 min-w-0">
                              <BilingualText
                                language={language}
                                en={card.options.find((o) => o.label === card.correctLabel)?.textEn ?? ''}
                                ar={card.options.find((o) => o.label === card.correctLabel)?.textAr}
                                className="font-display text-lg sm:text-xl font-bold leading-snug text-[#064E3B] dark:text-[#ECFDF5]"
                                arClassName="text-sm font-medium text-[#047857] dark:text-[#A7F3D0]"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {card.type === 'short' && (
                        <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/30 p-4 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                            <span>Key Answer</span>
                            {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic normal-case tracking-normal">الإجابة النموذجية</span>}
                          </div>
                          <div dir="ltr" className="text-left text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                            {card.filteredAnswerEn ?? card.modelAnswerEn}
                          </div>
                        </div>
                      )}

                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                          <span>Explanation</span>
                          {language !== 'en' && <span dir="rtl" lang="ar" className="font-arabic">الشرح</span>}
                        </div>
                        <BilingualText
                          language={language}
                          en={card.explanationEn}
                          ar={card.explanationAr}
                          className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed"
                        />
                      </div>

                      {card.memoryHookAr && language !== 'en' && (
                        <div
                          dir="rtl"
                          lang="ar"
                          className="font-arabic rounded-xl border border-[var(--accent-primary)]/25 bg-brand-soft px-3.5 py-2 text-right text-xs sm:text-sm text-slate-800 dark:text-slate-100"
                        >
                          <strong className="text-brand ml-1.5">بصمجة:</strong>
                          {card.memoryHookAr}
                        </div>
                      )}
                    </div>

                    <div className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                      {language !== 'en' ? 'اتعلم عليه إنك راجعته' : 'Marked as reviewed'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={safeIdx === 0}
                  className="order-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={flipCard}
                  className="order-3 col-span-2 sm:order-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl btn-brand px-5 py-2.5 text-sm font-bold text-[var(--accent-on)] cursor-pointer"
                >
                  <RotateCw className="h-4 w-4 shrink-0" />
                  <span>{isFlipped ? 'Show Question' : 'Flip Card'}</span>
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={safeIdx >= filtered.length - 1}
                  className="order-2 sm:order-3 inline-flex min-h-[42px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          );
        })()
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const isRevealed = !hiddenIds.has(q.id);
            const isBookmarked = bookmarkedIds.includes(q.id);
            const isDone = studiedIds.includes(q.id);

            return (
              <article
                key={q.id}
                className={`clean-card rounded-2xl p-5 sm:p-6 space-y-4 transition-colors ${
                  isDone ? 'border-[#059669]/45 bg-[#ECFDF5]/35 dark:bg-[#064E3B]/10' : ''
                }`}
              >
                {/* Clean unboxed metadata header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-num font-semibold text-brand">
                      {q.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{typeLabel(q)}</span>
                    {q.tier && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{q.tier}</span>
                      </>
                    )}
                    {q.tag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{q.tag}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{chapterName(q.chapterId)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => (onToggleStudied ? onToggleStudied(q.id) : onMarkStudied(q.id))}
                      aria-label={isDone ? `Unmark ${q.id} as done` : `Mark ${q.id} as done`}
                      aria-pressed={isDone}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isDone
                          ? 'border-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 text-[#047857] dark:text-[#6EE7B7]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-[#059669]/50 hover:text-[#059669]'
                      }`}
                    >
                      <CheckCircle2 className={`h-3.5 w-3.5 ${isDone ? 'fill-current/15' : ''}`} />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {isDone
                          ? language !== 'en' ? 'تم' : 'Done'
                          : language !== 'en' ? 'خلصت' : 'Mark Done'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      aria-label={isBookmarked ? `Remove bookmark for ${q.id}` : `Bookmark ${q.id}`}
                      aria-pressed={isBookmarked}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                        isBookmarked
                          ? 'border-[var(--accent-primary)]/60 bg-brand-soft text-brand'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Question text */}
                <BilingualText
                  as="h2"
                  language={language}
                  en={q.questionEn}
                  ar={q.questionAr}
                  className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug"
                  arClassName="text-sm sm:text-base font-medium"
                />

                {/* MCQ options preview */}
                {q.type === 'mcq' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const isCorrect = opt.label === q.correctLabel;
                      const highlightCorrect = isRevealed && isCorrect;
                      return (
                        <div
                          key={opt.label}
                          className={`rounded-xl border px-3.5 py-3 text-sm transition-all ${
                            highlightCorrect
                              ? 'border-2 border-[#059669] border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#064E3B] dark:text-[#ECFDF5] shadow-sm ring-1 ring-[#059669]/20'
                              : isRevealed
                                ? 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-slate-600 dark:text-slate-400 opacity-85'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono-num text-xs font-extrabold ${
                                highlightCorrect
                                  ? 'bg-[#059669] text-white shadow-xs'
                                  : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <div className="flex-1 min-w-0">
                              <BilingualText
                                language={language}
                                en={opt.textEn}
                                ar={opt.textAr}
                                className={highlightCorrect ? 'font-bold text-[#064E3B] dark:text-[#ECFDF5]' : 'font-medium'}
                                arClassName={highlightCorrect ? 'text-[#047857] dark:text-[#A7F3D0] border-[#059669]/35' : ''}
                              />
                            </div>
                            {highlightCorrect && (
                              <span className="inline-flex items-center gap-1 shrink-0 rounded-md bg-[#059669] px-1.5 py-0.5 text-[10px] font-bold text-white mt-0.5">
                                <CheckCircle2 className="h-3 w-3" />
                                <span className={language === 'ar' ? 'font-arabic' : ''}>
                                  {language === 'ar' ? 'صح' : 'Answer'}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Transparent source note if flagged */}
                {q.sourceNote && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{q.sourceNote}</span>
                  </div>
                )}

                {/* Personal note preview + subtle hide/show toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleReveal(q.id)}
                      aria-expanded={isRevealed}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[var(--accent-primary)]/45 hover:text-brand transition-colors cursor-pointer"
                    >
                      {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>
                        {isRevealed
                          ? language !== 'en' ? 'إخفاء الإجابة' : 'Hide Answer'
                          : language !== 'en' ? 'إظهار الإجابة' : 'Show Answer'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleNoteEditor(q.id)}
                      aria-expanded={openNoteIds.has(q.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        notes[q.id]?.trim() || openNoteIds.has(q.id)
                          ? 'border-[var(--accent-primary)]/40 bg-brand-soft text-brand'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <NotebookPen className="h-3.5 w-3.5" />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {notes[q.id]?.trim()
                          ? language !== 'en' ? 'تعديل ملاحظتي' : 'Edit Note'
                          : language !== 'en' ? 'أضف ملاحظة بالعربي' : 'Add Note'}
                      </span>
                    </button>
                  </div>
                </div>

                {!openNoteIds.has(q.id) && notes[q.id]?.trim() && (
                  <div
                    dir="auto"
                    className="font-arabic rounded-xl border border-amber-500/25 bg-amber-500/8 px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed"
                  >
                    <span className="font-semibold text-amber-700 dark:text-amber-300 me-1.5">
                      {language !== 'en' ? 'ملاحظتي:' : 'Note:'}
                    </span>
                    {notes[q.id]}
                  </div>
                )}

                {openNoteIds.has(q.id) && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="font-arabic">
                        {language !== 'en'
                          ? 'ملاحظتك الشخصية بالعربي أو الإنجليزي (تُحفظ تلقائياً)'
                          : 'Personal note — Arabic or English supported (auto-saved)'}
                      </span>
                      {notes[q.id]?.trim() && (
                        <button
                          type="button"
                          onClick={() => onSaveNote(q.id, '')}
                          className="text-slate-400 hover:text-[#DC2626] cursor-pointer"
                        >
                          {language !== 'en' ? 'مسح' : 'Clear'}
                        </button>
                      )}
                    </div>
                    <textarea
                      dir="auto"
                      rows={2}
                      value={notes[q.id] ?? ''}
                      onChange={(e) => onSaveNote(q.id, e.target.value)}
                      placeholder={
                        language !== 'en'
                          ? 'اكتب ملاحظتك أو طريقتك في حفظ السؤال بالعربي...'
                          : 'Write your personal note in Arabic or English...'
                      }
                      className="font-arabic w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>
                )}

                {/* Revealed answer, explanation, diagram, Basmaga hook */}
                <AnimatePresence initial={false}>
                  {isRevealed && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
                        {/* Prominent Answer Spotlight for T/F */}
                        {q.type === 'tf' && (
                          <div
                            className={`rounded-2xl border border-s-4 p-4 space-y-2 shadow-xs ${
                              q.answer
                                ? 'border-[#059669]/40 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35'
                                : 'border-[#DC2626]/40 border-s-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-bold uppercase tracking-wider ${
                                  q.answer
                                    ? 'text-[#047857] dark:text-[#6EE7B7]'
                                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                }`}
                              >
                                Official Answer
                              </span>
                              {language !== 'en' && (
                                <span
                                  dir="rtl"
                                  lang="ar"
                                  className={`font-arabic text-xs font-bold ${
                                    q.answer
                                      ? 'text-[#047857] dark:text-[#6EE7B7]'
                                      : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                  }`}
                                >
                                  الإجابة الصحيحة
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <span
                                dir="ltr"
                                className={`inline-flex items-center gap-2 font-display text-lg sm:text-xl font-extrabold ${
                                  q.answer
                                    ? 'text-[#047857] dark:text-[#34D399]'
                                    : 'text-[#B91C1C] dark:text-[#F87171]'
                                }`}
                              >
                                {q.answer ? (
                                  <CheckCircle2 className="h-5 w-5" />
                                ) : (
                                  <XCircle className="h-5 w-5" />
                                )}
                                {q.answer ? 'TRUE' : 'FALSE'}
                              </span>

                              {language !== 'en' && (
                                <span
                                  dir="rtl"
                                  lang="ar"
                                  className={`font-arabic rounded-lg px-2.5 py-0.5 text-sm font-extrabold text-white ${
                                    q.answer ? 'bg-[#059669]' : 'bg-[#DC2626]'
                                  }`}
                                >
                                  {q.answer ? 'صح ✓' : 'غلط ✗'}
                                </span>
                              )}
                            </div>

                            {q.quickFixEn && (
                              <div className="pt-2 border-t border-current/12 space-y-1">
                                <p dir="ltr" className="text-left text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                                  <span className="font-bold text-amber-700 dark:text-amber-300 mr-1.5">
                                    Quick Fix:
                                  </span>
                                  <strong>{q.quickFixEn}</strong>
                                </p>
                                {language !== 'en' && q.quickFixAr && (() => {
                                  const cleanedAr = q.quickFixAr
                                    .replace(new RegExp(`\\s*\\(${q.quickFixEn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)\\s*$`, 'i'), '')
                                    .trim();
                                  return cleanedAr ? (
                                    <p dir="rtl" lang="ar" className="font-arabic text-right text-xs text-[var(--text-secondary)]">
                                      التصحيح: {cleanedAr}
                                    </p>
                                  ) : null;
                                })()}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Prominent Answer Spotlight for MCQ (mirrors the highlighted choice so eye lands instantly) */}
                        {q.type === 'mcq' && (() => {
                          const correctOpt = q.options.find((o) => o.label === q.correctLabel);
                          return (
                            <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/35 p-4 space-y-1.5 shadow-xs">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                                <span className="uppercase tracking-wider">Correct Answer</span>
                                {language !== 'en' && (
                                  <span dir="rtl" lang="ar" className="font-arabic text-xs">
                                    الإجابة الصحيحة
                                  </span>
                                )}
                              </div>
                              <div className="flex items-start gap-2.5">
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#059669] text-white font-mono-num text-xs font-extrabold mt-0.5">
                                  {q.correctLabel}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <BilingualText
                                    language={language}
                                    en={correctOpt?.textEn ?? ''}
                                    ar={correctOpt?.textAr}
                                    className="text-sm sm:text-base font-bold text-[#064E3B] dark:text-[#ECFDF5]"
                                    arClassName="text-[#047857] dark:text-[#A7F3D0] border-[#059669]/35"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {q.type === 'short' && (
                          <div className="space-y-3">
                            <div className="rounded-2xl border border-[#059669]/45 border-s-4 border-s-[#059669] bg-[#ECFDF5] dark:bg-[#064E3B]/30 p-4 sm:p-5 space-y-2.5 shadow-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Model Answer
                                </span>
                                {language !== 'en' && (
                                  <span dir="rtl" lang="ar" className="font-arabic text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                                    الإجابة النموذجية
                                  </span>
                                )}
                              </div>
                              <BilingualText
                                language={language}
                                en={q.modelAnswerEn}
                                ar={q.modelAnswerAr}
                                preserveLines
                                className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed"
                                arClassName="text-[var(--text-secondary)] border-[#059669]/35"
                              />
                            </div>

                            {q.filteredAnswerEn && (
                              <div className="rounded-xl border border-[#0E7490]/35 border-s-4 border-s-[#0E7490] bg-[#E6F5F6] dark:bg-[#0F3F49]/30 p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                                <span className="font-bold text-[#0E7490] dark:text-[#67E8F9] block mb-1">
                                  Concise Exam-Ready Summary
                                </span>
                                <span dir="ltr" className="block text-left">{q.filteredAnswerEn}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {q.diagramId && (
                          <DiagramRenderer diagramId={q.diagramId} language={language} />
                        )}

                        {q.type !== 'short' && (
                          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5 space-y-1.5">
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

                        {q.memoryHookAr && language !== 'en' && (
                          <div
                            dir="rtl"
                            lang="ar"
                            className="font-arabic rounded-xl border border-[var(--accent-primary)]/25 bg-brand-soft px-4 py-2.5 text-right text-xs sm:text-sm text-slate-800 dark:text-slate-100"
                          >
                            <span className="font-bold text-brand ml-1.5">
                              تذكرة سريعة:
                            </span>
                            {q.memoryHookAr}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}

            {/* Chapter wrap-up bar: Test this chapter & Prev/Next Chapter */}
            {activeChapterMeta && (() => {
              const idx = CHAPTERS.findIndex((c) => c.id === activeChapterMeta.chapter.id);
              const prevCh = idx > 0 ? CHAPTERS[idx - 1] : null;
              const nextCh = idx >= 0 && idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
              return (
                <section className="clean-card rounded-3xl p-5 sm:p-6 space-y-4 border-[var(--accent-primary)]/30">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <BilingualText
                        as="h3"
                        language={language}
                        en={`Finished studying Chapter ${activeChapterMeta.chapter.number}?`}
                        ar={`خلّصت مذاكرة شابتر ${activeChapterMeta.chapter.number}؟ اختبر نفسك عليه دلوقتي`}
                        className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]"
                      />
                    </div>
                    {onStartChapterTest && (
                      <button
                        type="button"
                        onClick={() => onStartChapterTest(activeChapterMeta.chapter.id, typeFilter)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl btn-brand px-5 py-2.5 text-sm font-bold shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        <span className={language !== 'en' ? 'font-arabic' : ''}>
                          {typeFilter === 'all'
                            ? language !== 'en'
                              ? `اختبر نفسك في الشابتر (${activeChapterMeta.total})`
                              : `Test Chapter ${activeChapterMeta.chapter.number}`
                            : language !== 'en'
                              ? `اختبر نفسك في الجزء ده`
                              : `Test This Section`}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-hairline)]">
                    {prevCh ? (
                      <button
                        type="button"
                        onClick={() => openChapter(prevCh.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-brand hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
                      >
                        <ArrowLeft className={`h-3.5 w-3.5 ${language === 'ar' ? 'rotate-180' : ''}`} />
                        <span>Ch {prevCh.number}: {language === 'ar' ? prevCh.titleAr : prevCh.titleEn}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={backToChaptersHub}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-brand cursor-pointer"
                      >
                        <Grid2x2 className="h-3.5 w-3.5" />
                        <span>{language === 'ar' ? 'كل الشباتر' : 'All Chapters'}</span>
                      </button>
                    )}

                    {nextCh && (
                      <button
                        type="button"
                        onClick={() => openChapter(nextCh.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-brand hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
                      >
                        <span>Ch {nextCh.number}: {language === 'ar' ? nextCh.titleAr : nextCh.titleEn}</span>
                        <ArrowRight className={`h-3.5 w-3.5 ${language === 'ar' ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>
                </section>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      <PrintPdfModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        language={language}
        bookmarkedIds={bookmarkedIds}
        preset={printPreset}
      />
    </div>
  );
}
