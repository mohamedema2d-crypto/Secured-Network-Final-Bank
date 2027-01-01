import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { BasmagaLabView } from './components/BasmagaLabView';
import { CommandPalette } from './components/CommandPalette';
import { ExamSimulationView } from './components/ExamSimulationView';
import { FocusTimerModal } from './components/FocusTimerModal';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { ResultsView } from './components/ResultsView';
import { SelfTestView, type SelfTestFocus } from './components/SelfTestView';
import { StudyView } from './components/StudyView';
import { WelcomeScreen } from './components/WelcomeScreen';
import type {
  AccentPalette,
  ChapterId,
  ExamSession,
  LanguageMode,
  QuestionType,
  SessionResult,
  ThemeMode,
  ViewRoute,
} from './types';
import { ALL_QUESTIONS } from './data/questions';
import { calculateSessionScore, generateSelfTestQuestionIds } from './utils/examLogic';
import {
  appendHistory,
  bumpDailyProgress,
  clearAllProgress,
  loadAccent,
  loadActiveExam,
  loadBookmarks,
  loadDailyProgress,
  loadHistory,
  loadLanguage,
  loadLastResult,
  loadMistakes,
  loadNotes,
  loadSoundEnabled,
  loadStudiedIds,
  loadUIState,
  getSystemPrefersDark,
  loadTheme,
  resolveEffectiveTheme,
  saveAccent,
  saveActiveExam,
  saveBookmarks,
  saveLanguage,
  saveLastResult,
  saveMistakes,
  saveNotes,
  saveSoundEnabled,
  saveStudiedIds,
  saveTheme,
  saveUIState,
  type DailyProgress,
  type HistorySummary,
} from './utils/storage';

const VIEW_ORDER: Record<ViewRoute, number> = {
  home: 0,
  study: 1,
  'self-test': 2,
  exam: 3,
  lab: 4,
  results: 5,
};

export default function App() {
  const [initialUI] = useState(() => loadUIState());
  const [activeView, setActiveView] = useState<ViewRoute>(initialUI.activeView);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [routePulseKey, setRoutePulseKey] = useState(0);
  const [viewHistory, setViewHistory] = useState<ViewRoute[]>(initialUI.viewHistory);
  const [studyInitialChapter, setStudyInitialChapter] = useState<ChapterId | 'all'>(
    initialUI.studyInitialChapter
  );
  const [studyInitialQuestionId, setStudyInitialQuestionId] = useState<string | null>(null);
  const [selfTestFocus, setSelfTestFocus] = useState<SelfTestFocus>(
    (['mixed', 'tf', 'mcq', 'short', 'diagrams', 'hard', 'bookmarks', 'mistakes'].includes(
      initialUI.selfTestFocus
    )
      ? initialUI.selfTestFocus
      : 'mixed') as SelfTestFocus
  );
  const [selfTestInitialChapter, setSelfTestInitialChapter] = useState<ChapterId | 'all'>(
    initialUI.selfTestInitialChapter
  );
  const [retryIds, setRetryIds] = useState<string[] | null>(null);
  const [showWelcome, setShowWelcome] = useState<boolean>(initialUI.showWelcome);
  const [searchOpen, setSearchOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 32, restDelta: 0.001 });

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());
  const effectiveTheme = resolveEffectiveTheme(theme, systemDark);
  const [accent, setAccent] = useState<AccentPalette>(() => loadAccent());
  const [language, setLanguage] = useState<LanguageMode>(() => loadLanguage());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => loadBookmarks());
  const [mistakeIds, setMistakeIds] = useState<string[]>(() => loadMistakes());
  const [notes, setNotes] = useState<Record<string, string>>(() => loadNotes());
  const [daily, setDaily] = useState<DailyProgress>(() => loadDailyProgress());
  const [studiedIds, setStudiedIds] = useState<string[]>(() => loadStudiedIds());
  const [activeExam, setActiveExam] = useState<ExamSession | null>(() => loadActiveExam());
  const [lastResult, setLastResult] = useState<SessionResult | null>(() => loadLastResult());
  const [history, setHistory] = useState<HistorySummary[]>(() => loadHistory());

  // Live-sync when the user changes their device's light/dark appearance
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  // Sync effective theme classes (.dark / .paper) and persist chosen mode (including 'system')
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'paper');
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
    } else if (effectiveTheme === 'paper') {
      root.classList.add('paper');
    }
    saveTheme(theme);
  }, [theme, effectiveTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (accent === 'cobalt') {
      delete root.dataset.accent;
    } else {
      root.dataset.accent = accent;
    }
    saveAccent(accent);
  }, [accent]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language === 'ar' ? 'ar' : 'en';
    // Keep English & Bilingual overall layout LTR (with Arabic sublines individually RTL right-aligned); switch layout to RTL in pure Arabic mode
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    saveLanguage(language);
  }, [language]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    saveUIState({
      activeView,
      viewHistory,
      showWelcome,
      studyInitialChapter,
      selfTestFocus,
      selfTestInitialChapter,
    });
  }, [activeView, viewHistory, showWelcome, studyInitialChapter, selfTestFocus, selfTestInitialChapter]);

  const pushView = useCallback((nextView: ViewRoute) => {
    setActiveView((current) => {
      if (current === nextView) return current;
      const forward = (VIEW_ORDER[nextView] ?? 0) >= (VIEW_ORDER[current] ?? 0);
      setNavDirection(forward ? 1 : -1);
      setRoutePulseKey((k) => k + 1);
      return nextView;
    });
    setViewHistory((prev) => {
      if (prev[prev.length - 1] === nextView) return prev;
      return [...prev.slice(-14), nextView];
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBack = useCallback(() => {
    setNavDirection(-1);
    setRoutePulseKey((k) => k + 1);
    setViewHistory((prev) => {
      if (prev.length <= 1) {
        setActiveView('home');
        return ['home'];
      }
      const nextStack = prev.slice(0, -1);
      const target = nextStack[nextStack.length - 1] ?? 'home';
      setActiveView(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return nextStack;
    });
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for Command Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTheme = (next: ThemeMode) => {
    setTheme(next);
  };

  const handleSelectAccent = (next: AccentPalette) => {
    setAccent(next);
  };

  const handleCycleTheme = () => {
    setTheme((prev) =>
      prev === 'system' ? 'light' : prev === 'light' ? 'paper' : prev === 'paper' ? 'dark' : 'system'
    );
  };

  const handleSelectLanguage = (next: LanguageMode) => {
    setLanguage(next);
  };

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'bilingual' : prev === 'bilingual' ? 'ar' : 'en'));
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => !prev);
  };

  const handleToggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleSaveNote = useCallback((id: string, text: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim().length === 0) {
        delete next[id];
      } else {
        next[id] = text;
      }
      saveNotes(next);
      return next;
    });
  }, []);

  const handleMarkStudied = useCallback((id: string) => {
    setStudiedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveStudiedIds(next);
      setDaily((curr) => bumpDailyProgress(curr, 1));
      return next;
    });
  }, []);

  const handleToggleStudied = useCallback((id: string) => {
    setStudiedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      saveStudiedIds(next);
      if (!exists) {
        setDaily((curr) => bumpDailyProgress(curr, 1));
      }
      return next;
    });
  }, []);

  const handleMarkStudiedBatch = useCallback((ids: string[]) => {
    setStudiedIds((prev) => {
      const existing = new Set(prev);
      let added = 0;
      for (const id of ids) {
        if (!existing.has(id)) {
          existing.add(id);
          added += 1;
        }
      }
      if (added === 0) return prev;
      const next = Array.from(existing);
      saveStudiedIds(next);
      setDaily((curr) => bumpDailyProgress(curr, Math.min(added, 10)));
      return next;
    });
  }, []);

  const handleRecordOutcome = useCallback((questionId: string, isCorrect: boolean) => {
    setDaily((curr) => bumpDailyProgress(curr, 1));
    setMistakeIds((prev) => {
      const exists = prev.includes(questionId);
      if (isCorrect && !exists) return prev;
      if (!isCorrect && exists) return prev;
      const next = isCorrect
        ? prev.filter((id) => id !== questionId)
        : [questionId, ...prev];
      saveMistakes(next);
      return next;
    });
  }, []);

  const handleUpdateExam = useCallback((exam: ExamSession | null) => {
    setActiveExam(exam);
    saveActiveExam(exam);
  }, []);

  const recordResult = useCallback((result: SessionResult) => {
    setLastResult(result);
    saveLastResult(result);
    const sc = calculateSessionScore(result.questionIds, result.responses);
    if (sc.mistakeIds.length > 0) {
      setMistakeIds((prev) => {
        const merged = Array.from(new Set([...sc.mistakeIds, ...prev]));
        saveMistakes(merged);
        return merged;
      });
    }
    const nextHistory = appendHistory({
      id: result.id,
      mode: result.mode,
      title: result.title,
      percentage: sc.percentage,
      earned: sc.earned,
      total: sc.total - sc.shortPending,
      submittedAt: result.submittedAt,
    });
    setHistory(nextHistory);
  }, []);

  const handleFinishSession = useCallback(
    (result: SessionResult) => {
      recordResult(result);
      pushView('results');
    },
    [recordResult, pushView]
  );

  const handleNavigate = (view: ViewRoute) => {
    if (view === 'study') {
      setStudyInitialChapter('all');
    }
    if (view === 'self-test') {
      setRetryIds(null);
      setSelfTestFocus('mixed');
      setSelfTestInitialChapter('all');
    }
    pushView(view);
  };

  const handleOpenChapterStudy = (chapterId: ChapterId) => {
    setStudyInitialChapter(chapterId);
    pushView('study');
  };

  const handleJumpToQuestion = useCallback(
    (questionId: string) => {
      setStudyInitialChapter('all');
      setStudyInitialQuestionId(questionId);
      pushView('study');
    },
    [pushView]
  );

  const handleStartFocusedTest = (focus: SelfTestFocus) => {
    setRetryIds(null);
    setSelfTestFocus(focus);
    setSelfTestInitialChapter('all');
    pushView('self-test');
  };

  const handleStartChapterTest = useCallback(
    (chapterId: ChapterId, type: QuestionType | 'all' = 'all') => {
      const types: QuestionType[] = type === 'all' ? ['tf', 'mcq', 'short'] : [type];
      const maxCount = ALL_QUESTIONS.filter(
        (q) => q.chapterId === chapterId && types.includes(q.type)
      ).length;
      if (maxCount === 0) return;
      const ids = generateSelfTestQuestionIds(chapterId, types, maxCount);
      setSelfTestInitialChapter(chapterId);
      setSelfTestFocus(type === 'all' ? 'mixed' : type);
      setRetryIds(ids);
      pushView('self-test');
    },
    [pushView]
  );

  const handleRetryMistakes = (ids: string[]) => {
    setSelfTestInitialChapter('all');
    setRetryIds(ids);
    pushView('self-test');
  };

  const handleStartBlitz = () => {
    const ids = generateSelfTestQuestionIds('all', ['tf', 'mcq'], 10);
    setSelfTestInitialChapter('all');
    setRetryIds(ids);
    pushView('self-test');
  };

  const handleStartRiskPractice = () => {
    const ids = generateSelfTestQuestionIds('scanning-risk', ['tf', 'mcq', 'short'], 12);
    setSelfTestInitialChapter('scanning-risk');
    setRetryIds(ids);
    pushView('self-test');
  };

  const handleStartMistakesDrill = () => {
    if (mistakeIds.length === 0) return;
    setSelfTestInitialChapter('all');
    setRetryIds(mistakeIds);
    pushView('self-test');
  };

  const handleResetProgress = () => {
    clearAllProgress();
    setBookmarkedIds([]);
    setMistakeIds([]);
    setNotes({});
    setStudiedIds([]);
    setActiveExam(null);
    setLastResult(null);
    setHistory([]);
    setRetryIds(null);
    setStudyInitialChapter('all');
    setSelfTestFocus('mixed');
    setSelfTestInitialChapter('all');
    setDaily(loadDailyProgress());
  };

  const canGoBack = activeView !== 'home';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {showWelcome && (
          <WelcomeScreen
            language={language}
            onSelectLanguage={handleSelectLanguage}
            theme={theme}
            effectiveTheme={effectiveTheme}
            onSelectTheme={handleSelectTheme}
            accent={accent}
            onSelectAccent={handleSelectAccent}
            onEnter={(targetView) => {
              setShowWelcome(false);
              if (targetView && targetView !== 'home') {
                handleNavigate(targetView);
              }
            }}
          />
        )}
      </AnimatePresence>

      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        {/* Top animated reading/scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{
            scaleX,
            background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary), var(--accent-warm))',
          }}
          className="fixed top-0 left-0 right-0 z-50 h-[2.5px] origin-left pointer-events-none no-print"
        />

        {/* Quick route-change sweep indicator */}
        {routePulseKey > 0 && (
          <motion.div
            key={routePulseKey}
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: [0, 0.72, 1], opacity: [1, 1, 0] }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            }}
            className={`fixed top-0 left-0 right-0 z-[51] h-[3px] pointer-events-none no-print ${
              language === 'ar' ? 'origin-right' : 'origin-left'
            }`}
          />
        )}

        <Navbar
          activeView={activeView}
          canGoBack={canGoBack}
          onBack={handleBack}
          onNavigate={handleNavigate}
          onOpenSearch={() => setSearchOpen(true)}
          language={language}
          onSelectLanguage={handleSelectLanguage}
          onToggleLanguage={handleToggleLanguage}
          theme={theme}
          effectiveTheme={effectiveTheme}
          onSelectTheme={handleSelectTheme}
          accent={accent}
          onSelectAccent={handleSelectAccent}
          hasActiveExam={Boolean(activeExam)}
          hasResults={Boolean(lastResult)}
        />

        <main className="flex-1 overflow-x-clip">
          <AnimatePresence
            mode="wait"
            custom={{ dir: navDirection, rtl: language === 'ar' }}
          >
            <motion.div
              key={`${activeView}-${activeView === 'study' ? studyInitialChapter : ''}-${activeView === 'self-test' ? `${selfTestInitialChapter}-${selfTestFocus}-${retryIds ? retryIds.length : 'setup'}` : ''}`}
              custom={{ dir: navDirection, rtl: language === 'ar' }}
              variants={{
                enter: ({ dir, rtl }: { dir: 1 | -1; rtl: boolean }) => ({
                  opacity: 0,
                  x: dir * (rtl ? -32 : 32),
                  y: 8,
                  scale: 0.988,
                }),
                center: {
                  opacity: 1,
                  x: 0,
                  y: 0,
                  scale: 1,
                },
                exit: ({ dir, rtl }: { dir: 1 | -1; rtl: boolean }) => ({
                  opacity: 0,
                  x: dir * (rtl ? 24 : -24),
                  y: -4,
                  scale: 0.99,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeView === 'home' && (
                <HomeView
                  language={language}
                  onNavigate={handleNavigate}
                  onOpenChapterStudy={handleOpenChapterStudy}
                  onOpenSearch={() => setSearchOpen(true)}
                  onStartBlitz={handleStartBlitz}
                  onStartFocusedTest={handleStartFocusedTest}
                  onStartMistakesDrill={handleStartMistakesDrill}
                  onOpenTimer={() => setTimerOpen(true)}
                  onResetProgress={handleResetProgress}
                  activeExam={activeExam}
                  bookmarkCount={bookmarkedIds.length}
                  mistakeCount={mistakeIds.length}
                  studiedIds={studiedIds}
                  daily={daily}
                  history={history}
                />
              )}

              {activeView === 'study' && (
                <StudyView
                  language={language}
                  initialChapter={studyInitialChapter}
                  initialQuestionId={studyInitialQuestionId}
                  onClearInitialQuestion={() => setStudyInitialQuestionId(null)}
                  onStartChapterTest={handleStartChapterTest}
                  onOpenTimer={() => setTimerOpen(true)}
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={handleToggleBookmark}
                  studiedIds={studiedIds}
                  onMarkStudied={handleMarkStudied}
                  onToggleStudied={handleToggleStudied}
                  onMarkStudiedBatch={handleMarkStudiedBatch}
                  notes={notes}
                  onSaveNote={handleSaveNote}
                  soundEnabled={soundEnabled}
                />
              )}

              {activeView === 'lab' && (
                <BasmagaLabView
                  language={language}
                  onJumpToQuestion={handleJumpToQuestion}
                  onStartRiskPractice={handleStartRiskPractice}
                />
              )}

              {activeView === 'self-test' && (
                <SelfTestView
                  language={language}
                  initialQuestionIds={retryIds}
                  initialFocus={selfTestFocus}
                  initialChapter={selfTestInitialChapter}
                  bookmarkedIds={bookmarkedIds}
                  mistakeIds={mistakeIds}
                  studiedIds={studiedIds}
                  onToggleStudied={handleToggleStudied}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                  onRecordOutcome={handleRecordOutcome}
                  onFinish={handleFinishSession}
                  onClearInitial={() => setRetryIds(null)}
                  onBack={handleBack}
                />
              )}

              {activeView === 'exam' && (
                <ExamSimulationView
                  language={language}
                  activeExam={activeExam}
                  onUpdateExam={handleUpdateExam}
                  onSubmitExam={handleFinishSession}
                />
              )}

              {activeView === 'results' && (
                <ResultsView
                  language={language}
                  result={lastResult}
                  onUpdateResult={recordResult}
                  onRetryMistakes={handleRetryMistakes}
                  onStartNewExam={() => {
                    handleUpdateExam(null);
                    pushView('exam');
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Clean editorial site footer with author credit */}
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] pb-20 lg:pb-6 pt-6 no-print">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <p className="font-medium">Secured Network Final Bank</p>
              <span aria-hidden="true" className="opacity-40">·</span>
              <button
                type="button"
                onClick={() => setShowWelcome(true)}
                className={`font-semibold text-brand hover:underline cursor-pointer ${
                  language !== 'en' ? 'font-arabic' : ''
                }`}
              >
                {language !== 'en' ? 'واجهة الدخول' : 'Welcome Screen'}
              </button>
            </div>
            <p
              dir={language !== 'en' ? 'rtl' : 'ltr'}
              className={`font-semibold text-[var(--text-secondary)] ${
                language !== 'en' ? 'font-arabic' : ''
              }`}
            >
              {language !== 'en' ? (
                <>
                  الموقع معمول بواسطة{' '}
                  <span className="font-display font-bold text-brand">Mohamed Emad</span>
                </>
              ) : (
                <>
                  Made by <span className="font-display font-bold text-brand">Mohamed Emad</span>
                </>
              )}
            </p>
          </div>
        </footer>

        <FocusTimerModal
          open={timerOpen}
          onOpen={() => setTimerOpen(true)}
          onClose={() => setTimerOpen(false)}
          language={language}
          soundEnabled={soundEnabled}
        />

        <CommandPalette
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          language={language}
          theme={effectiveTheme}
          accent={accent}
          mistakeCount={mistakeIds.length}
          onNavigate={handleNavigate}
          onOpenChapterStudy={handleOpenChapterStudy}
          onJumpToQuestion={handleJumpToQuestion}
          onStartBlitz={handleStartBlitz}
          onStartMistakesDrill={handleStartMistakesDrill}
          onToggleTheme={handleCycleTheme}
          onSelectAccent={handleSelectAccent}
          onSelectLanguage={handleSelectLanguage}
          onToggleLanguage={handleToggleLanguage}
        />
      </div>
    </MotionConfig>
  );
}
