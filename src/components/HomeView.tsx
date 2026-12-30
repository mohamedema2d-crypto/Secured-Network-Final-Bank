import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Flame,
  Grid2x2,
  History,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  ToggleLeft,
  Zap,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS, COUNTS_BY_CHAPTER, COURSE_INFO } from '../data/questions';
import type { ChapterId, ExamSession, LanguageMode, ViewRoute } from '../types';
import { formatClock, getRemainingSeconds } from '../utils/examLogic';
import type { DailyProgress, HistorySummary } from '../utils/storage';
import { BilingualText } from './BilingualText';
import { DiagramRenderer } from './DiagramRenderer';
import type { SelfTestFocus } from './SelfTestView';
import chapterSecurityZonesImg from '../assets/images/chapter_security_zones_1798579087234.jpg';
import examDatacenterZoneImg from '../assets/images/exam_datacenter_zone_1798579087403.jpg';
import homeDefenseCampusImg from '../assets/images/home_defense_campus_1798627427733.jpg';
import labEncryptedTunnelImg from '../assets/images/lab_encrypted_tunnel_1798579086806.jpg';
import studyCiaVaultImg from '../assets/images/study_cia_vault_1798579084318.jpg';
import testThreatScannerImg from '../assets/images/test_threat_scanner_1798579085714.jpg';

interface HomeViewProps {
  language: LanguageMode;
  onNavigate: (view: ViewRoute) => void;
  onOpenChapterStudy: (chapterId: ChapterId) => void;
  onOpenSearch: () => void;
  onStartBlitz: () => void;
  onStartFocusedTest: (focus: SelfTestFocus) => void;
  onStartMistakesDrill: () => void;
  onOpenTimer: () => void;
  onResetProgress: () => void;
  activeExam: ExamSession | null;
  bookmarkCount: number;
  mistakeCount: number;
  studiedIds: string[];
  daily: DailyProgress;
  history: HistorySummary[];
}

export function HomeView({
  language,
  onNavigate,
  onOpenChapterStudy,
  onOpenSearch,
  onStartBlitz,
  onStartFocusedTest,
  onStartMistakesDrill,
  onOpenTimer,
  onResetProgress,
  activeExam,
  bookmarkCount,
  mistakeCount,
  studiedIds,
  daily,
  history,
}: HomeViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const bestScore =
    history.length > 0 ? Math.max(...history.map((h) => h.percentage)) : null;
  const studiedSet = new Set(studiedIds);
  const overallPct = Math.round((studiedIds.length / COURSE_INFO.totalQuestions) * 100);
  const dailyPct = Math.min(100, Math.round((daily.count / Math.max(1, daily.goal)) * 100));

  const modes = [
    {
      step: '01',
      id: 'study' as ViewRoute,
      image: studyCiaVaultImg,
      icon: BookOpen,
      imgEffect: 'animate-img-sheen',
      kickerEn: '01 · 118 questions · CIA Triad & Basics',
      kickerAr: '01 · 118 سؤال · مثلث الحماية والبصمجة',
      titleEn: 'Study Mode',
      titleAr: 'وضع المذاكرة',
      descEn:
        'Start here: browse every question with answers displayed in order, flip 3D flashcards, mark completed items, and write Arabic or English notes.',
      descAr:
        'ابدأ من هنا: استعرض كل سؤال مع إجابته مباشرة بالتتابع، واقلب البطاقات التعليمية، وحدد ما أنجزته، واكتب ملاحظاتك بالعربي.',
      actionEn: 'Open Study Mode',
      actionAr: 'ابدأ وضع المذاكرة',
    },
    {
      step: '02',
      id: 'self-test' as ViewRoute,
      image: testThreatScannerImg,
      icon: FileCheck2,
      imgEffect: 'animate-scan-line',
      kickerEn: '02 · Custom timer & counts · Instant feedback',
      kickerAr: '02 · وقت وعدد مخصص · تصحيح فوري',
      titleEn: 'Self-Test Mode',
      titleAr: 'اختبار نفسك',
      descEn:
        'Choose your timer and exact count per type (T/F, MCQ, Short Answer, Diagrams, Hard traps, Bookmarks, or Mistakes) with instant feedback.',
      descAr:
        'حدد الوقت وعدد الأسئلة لكل نوع (صح/غلط، اختياري، مقالي، رسومات، صعب، محفوظة، أو أخطائك) مع علامة إنهاء لكل سؤال.',
      actionEn: 'Start Self-Test',
      actionAr: 'ابدأ اختبار نفسك',
    },
    {
      step: '03',
      id: 'exam' as ViewRoute,
      image: examDatacenterZoneImg,
      icon: ClipboardCheck,
      imgEffect: 'animate-img-sheen',
      kickerEn: '03 · Flexible duration · Custom mix or 120m Official',
      kickerAr: '03 · أوقات متعددة · توزيع مخصص أو فاينل 120 دقيقة',
      titleEn: 'Final Exam Simulation',
      titleAr: 'محاكاة الامتحان الفاينل',
      descEn:
        'Official 20 MCQ + 20 T/F + 4 Short (120 min) or customize durations and counts per type. Auto-saved progress, flags, and completion checkmarks.',
      descAr:
        'محاكاة فاينل كاملة (20 اختياري + 20 صح/غلط + 4 مقالي / 120 دقيقة) أو حدد الوقت وعدد كل نوع بنفسك مع حفظ تلقائي وعلامة إنهاء.',
      actionEn: activeExam ? 'Resume Final Exam' : 'Start Final Exam',
      actionAr: activeExam ? 'كمّل الفاينل' : 'ادخل محاكاة الفاينل',
    },
  ];

  // Compute weakest chapter for the smart readiness guide
  const chapterProgress = CHAPTERS.map((ch) => {
    const total = COUNTS_BY_CHAPTER[ch.id].total;
    const done = ALL_QUESTIONS.filter((q) => q.chapterId === ch.id && studiedSet.has(q.id)).length;
    return { chapter: ch, total, done, pct: Math.round((done / Math.max(1, total)) * 100) };
  });
  const weakestChapter = [...chapterProgress].sort((a, b) => a.pct - b.pct)[0];

  const focusShortcuts: {
    focus: SelfTestFocus;
    labelEn: string;
    labelAr: string;
    count: number;
    icon: typeof ToggleLeft;
  }[] = [
    { focus: 'tf', labelEn: 'T/F Only', labelAr: 'صح وغلط', count: COURSE_INFO.tfCount, icon: ToggleLeft },
    { focus: 'mcq', labelEn: 'MCQ Only', labelAr: 'اختياري', count: COURSE_INFO.mcqCount, icon: ListChecks },
    { focus: 'short', labelEn: 'Short Only', labelAr: 'مقالي', count: COURSE_INFO.shortCount, icon: BookOpen },
    { focus: 'diagrams', labelEn: 'Diagrams', labelAr: 'الرسومات', count: COURSE_INFO.diagramCount, icon: Grid2x2 },
    {
      focus: 'hard',
      labelEn: 'Hard Traps',
      labelAr: 'الصعب والفخاخ',
      count: ALL_QUESTIONS.filter((q) => q.tier === 'Hard').length,
      icon: Zap,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 pb-24 lg:pb-16 space-y-14 overflow-x-clip">
      {/* Resume Exam Banner */}
      {activeExam && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="clean-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[var(--accent-primary)]/35 bg-brand-soft"
        >
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-brand shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {language !== 'en'
                  ? 'عندك امتحان لسه شغال · الوقت الباقي '
                  : 'Exam Simulation in progress · '}
                <span className="font-mono-num text-brand">
                  {formatClock(getRemainingSeconds(activeExam.endsAt))}
                </span>
              </p>
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums ${
                  language !== 'en' ? 'font-arabic text-right' : 'text-left'
                }`}
              >
                {language !== 'en'
                  ? `جاوبت ${Object.keys(activeExam.responses).length} من ${activeExam.questionIds.length} سؤال ومحفوظين تلقائي`
                  : `${Object.keys(activeExam.responses).length} / ${activeExam.questionIds.length} answers saved automatically`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('exam')}
            className="inline-flex items-center justify-center gap-2 rounded-xl btn-brand px-5 py-2.5 text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            {language !== 'en' ? 'كمّل الامتحان' : 'Resume Exam'}
          </button>
        </motion.div>
      )}

      {/* Redesigned Architectural Hero Stage */}
      <section className="space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="masthead-dark rounded-[28px] p-6 sm:p-8 lg:p-10 text-slate-100"
        >
          {/* Ambient radial glow & crisp architectural dot grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-hero-grid opacity-20 [mask-image:radial-gradient(ellipse_at_25%_30%,black_22%,transparent_72%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-20 h-80 w-80 rounded-full blur-[95px] opacity-35 animate-aurora"
            style={{ background: 'radial-gradient(circle, var(--accent-primary) 0%, transparent 70%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full blur-[95px] opacity-25 animate-aurora"
            style={{
              animationDelay: '-6s',
              background: 'radial-gradient(circle, var(--accent-secondary) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium text-slate-300 tracking-wide">
                {COURSE_INFO.university}
                <span aria-hidden="true" className="mx-2 opacity-40">·</span>
                <span style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}>
                  {language !== 'en' ? 'د. محمد رمضان' : 'Dr. Mohamed Ramadan'}
                </span>
              </p>

              <div className="space-y-2.5">
                {language === 'ar' ? (
                  <>
                    <h1
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white leading-[1.18] text-balance"
                    >
                      {COURSE_INFO.titleAr}
                    </h1>
                    <p
                      dir="ltr"
                      lang="en"
                      className="font-display text-left text-base sm:text-lg font-medium opacity-80 leading-snug"
                      style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}
                    >
                      Secured Network Final Bank
                    </p>
                  </>
                ) : (
                  <>
                    <h1 dir="ltr" lang="en" className="font-display text-left text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.04] text-balance">
                      Secured Network{' '}
                      <span style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}>Bank</span>
                    </h1>
                    {language === 'bilingual' && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-right text-base sm:text-lg font-medium text-slate-300/85 leading-relaxed border-r-2 border-white/25 pr-2.5"
                      >
                        بنك {COURSE_INFO.titleAr} — مراجعتك الذكية
                      </p>
                    )}
                  </>
                )}
              </div>

              <BilingualText
                as="p"
                language={language}
                en="Study every official question first, test yourself by category, then enter the 120-minute final exam simulation."
                ar="ابدأ بوضع المذاكرة الأول، وبعدها اختبر نفسك في كل نوع أسئلة، وفي الآخر ادخل محاكاة الامتحان الفاينل وانت واثق."
                className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl"
                arClassName="text-sm sm:text-base text-slate-300/95"
              />

              {/* Strict 1 -> 2 -> 3 Hero Action Row */}
              <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('study')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl btn-brand px-4 py-2.5 text-[13px] sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-current/15 font-mono-num text-[11px] font-bold">
                    1
                  </span>
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span dir={language !== 'en' ? 'rtl' : 'ltr'} className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'وضع المذاكرة' : 'Study Mode'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('self-test')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/18 backdrop-blur-md px-4 py-2.5 text-[13px] sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/15 font-mono-num text-[11px] font-bold">
                    2
                  </span>
                  <FileCheck2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                  <span dir={language !== 'en' ? 'rtl' : 'ltr'} className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'اختبار نفسك' : 'Self-Test'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('exam')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/15 bg-white/6 hover:bg-white/14 backdrop-blur-md px-4 py-2.5 text-[13px] sm:text-sm font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/12 font-mono-num text-[11px] font-bold">
                    3
                  </span>
                  <ClipboardCheck className="h-4 w-4 text-[#FBBF24] shrink-0" />
                  <span dir={language !== 'en' ? 'rtl' : 'ltr'} className={language !== 'en' ? 'font-arabic' : ''}>
                    {language !== 'en' ? 'محاكاة الفاينل' : 'Final Exam'}
                  </span>
                </button>
              </div>

              {/* Clean integrated spec hairline */}
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 pt-3 border-t border-white/10 text-xs text-slate-300 font-mono-num tabular-nums">
                <span><strong className="text-white">118</strong> Qs</span>
                <span aria-hidden="true" className="opacity-35">·</span>
                <span><strong className="text-white">49</strong> T/F</span>
                <span aria-hidden="true" className="opacity-35">·</span>
                <span><strong className="text-white">49</strong> MCQ</span>
                <span aria-hidden="true" className="opacity-35">·</span>
                <span><strong className="text-white">20</strong> Short</span>
                <span aria-hidden="true" className="opacity-35">·</span>
                <span className="inline-flex items-center gap-1">
                  <Grid2x2 className="h-3 w-3 opacity-75" />
                  <strong className="text-white">6</strong> Diagrams
                </span>
              </div>
            </div>

            {/* Right Showcase Visual Column */}
            <div className="lg:col-span-6 relative">
              <div className="animate-img-sheen relative overflow-hidden rounded-2xl aspect-[16/10] sm:aspect-[4/3] border border-white/15 bg-[#0F172A] shadow-2xl">
                <img
                  src={homeDefenseCampusImg}
                  alt="Isometric architectural diorama of a segmented enterprise secured network campus with perimeter gatehouse, DMZ enclave, core switch, and isolated VLAN wings"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center animate-ken-burns"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071022]/65 via-transparent to-transparent"
                />
                {/* Crisp subtle bottom-corner caption inside frame */}
                <div className="hidden sm:flex items-center justify-between gap-3 absolute inset-x-4 bottom-4 rounded-xl border border-white/15 bg-[#071022]/75 backdrop-blur-md px-4 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-950 shrink-0"
                      style={{ backgroundColor: 'var(--accent-hover)' }}
                    >
                      <Grid2x2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-mono-num text-xs font-bold text-white truncate">
                        6 Diagrams · L×I Risk Matrix
                      </div>
                      <div
                        dir={language !== 'en' ? 'rtl' : 'ltr'}
                        className={`text-[11px] text-slate-300 truncate ${language !== 'en' ? 'font-arabic text-right' : ''}`}
                      >
                        {language !== 'en' ? 'الـ 6 رسومات الرسمية مع الشرح التفاعلي' : 'Interactive official exam diagrams'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('lab')}
                    className="rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-[11px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {language !== 'en' ? 'افتح المعمل ←' : 'Open Lab →'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Direct Self-Test by Question Type Strip */}
        <div className="pt-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text-secondary)]">
              {language !== 'en'
                ? 'ابدأ اختبار سريع على نوع معين من الأسئلة'
                : 'Jump straight into a focused quiz'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('self-test')}
              className="font-semibold text-brand hover:underline cursor-pointer"
            >
              {language !== 'en' ? 'كل الخيارات →' : 'All options →'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {focusShortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.focus}
                  type="button"
                  onClick={() => onStartFocusedTest(item.focus)}
                  className="clean-card clean-card-hover rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 text-brand shrink-0" />
                    <span className="truncate text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {language !== 'en' ? item.labelAr : item.labelEn}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-teal-brand shrink-0">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Goal & Quick Actions Bar */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 bento-band rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                <Flame className="h-4 w-4 text-amber-500 shrink-0" />
                <span dir={language !== 'en' ? 'rtl' : 'ltr'}>
                  {language !== 'en'
                    ? `هدف اليوم · سلسلة ${daily.streak} يوم`
                    : `Daily Goal · ${daily.streak}-day streak`}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
                  {daily.count}/{daily.goal}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {language !== 'en' ? 'سؤال النهاردة' : 'questions today'}
                </span>
              </div>
            </div>
            <div className="w-28 sm:w-36 space-y-1.5 shrink-0">
              <div className="flex justify-end font-mono-num text-[11px] font-bold text-brand">
                {dailyPct}%
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${dailyPct}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={onOpenTimer}
              className="group clean-card clean-card-hover rounded-2xl px-3.5 py-3.5 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-warm-brand group-hover:bg-[var(--accent-warm)]/15 transition-colors">
                <Timer className="h-4 w-4" />
              </span>
              <div>
                <div className={`text-xs font-bold text-[var(--text-primary)] ${language !== 'en' ? 'font-arabic' : ''}`}>
                  {language !== 'en' ? 'مؤقت التركيز' : 'Focus Timer'}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--text-muted)]">25m / 5m</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="group clean-card clean-card-hover rounded-2xl px-3.5 py-3.5 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-brand group-hover:bg-[var(--accent-soft)] transition-colors">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <div className={`text-xs font-bold text-[var(--text-primary)] ${language !== 'en' ? 'font-arabic' : ''}`}>
                  {language !== 'en' ? 'المعمل والفخاخ' : 'Diagrams Lab'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">6 + Drills</div>
              </div>
            </button>

            <button
              type="button"
              onClick={onStartBlitz}
              className="group clean-card clean-card-hover rounded-2xl px-3.5 py-3.5 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-teal-brand group-hover:bg-[var(--accent-secondary)]/15 transition-colors">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <div className={`text-xs font-bold text-[var(--text-primary)] ${language !== 'en' ? 'font-arabic' : ''}`}>
                  {language !== 'en' ? 'كويز سريع' : 'Quick Blitz'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">10 Random Qs</div>
              </div>
            </button>

            <button
              type="button"
              onClick={mistakeCount > 0 ? onStartMistakesDrill : () => onStartFocusedTest('mistakes')}
              className="group clean-card clean-card-hover rounded-2xl px-3.5 py-3.5 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
            >
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] transition-colors ${
                  mistakeCount > 0
                    ? 'text-[#DC2626] dark:text-[#FB7185] group-hover:bg-[#DC2626]/10'
                    : 'text-[#059669] dark:text-[#34D399] group-hover:bg-[#059669]/10'
                }`}
              >
                <AlertCircle className="h-4 w-4" />
              </span>
              <div>
                <div className={`text-xs font-bold text-[var(--text-primary)] ${language !== 'en' ? 'font-arabic' : ''}`}>
                  {language !== 'en' ? 'بنك الغلطات' : 'Mistakes Bank'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {mistakeCount > 0
                    ? language !== 'en' ? `${mistakeCount} للمراجعة` : `${mistakeCount} to retry`
                    : language !== 'en' ? 'مفيش غلطات' : 'All clear'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              className="group clean-card clean-card-hover rounded-2xl px-3.5 py-3.5 text-left flex flex-col justify-between gap-2.5 cursor-pointer col-span-2 sm:col-span-1"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] group-hover:text-brand group-hover:bg-[var(--accent-soft)] transition-colors">
                <Search className="h-4 w-4" />
              </span>
              <div>
                <div className={`text-xs font-bold text-[var(--text-primary)] ${language !== 'en' ? 'font-arabic' : ''}`}>
                  {language !== 'en' ? 'بحث فوري' : 'Search'}
                </div>
                <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  Ctrl + K
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 3 Mode Showcase Cards */}
      <section aria-labelledby="modes-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <BilingualText
              as="h2"
              language={language}
              en="Choose how you want to study"
              ar="اختار الطريقة اللي تناسبك دلوقتي"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
              arClassName="text-sm sm:text-base font-medium text-[var(--text-muted)]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--text-muted)] tabular-nums">
            <span dir={language !== 'en' ? 'rtl' : 'ltr'}>
              {language !== 'en'
                ? `راجعت ${studiedIds.length} من 118 (${overallPct}%)`
                : `Reviewed ${studiedIds.length}/118 (${overallPct}%)`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Bookmark className="h-3.5 w-3.5 text-brand" />
              {bookmarkCount}
            </span>
            {bestScore !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num font-semibold text-teal-brand">
                  Best {bestScore}%
                </span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {modes.map((mode, idx) => {
            const Icon = mode.icon;
            const isPrimary = idx === 0;
            const stepNum = `0${idx + 1}`;
            return (
              <motion.button
                key={mode.id}
                type="button"
                onClick={() => onNavigate(mode.id)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.07, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className={`group relative overflow-hidden rounded-[26px] text-left cursor-pointer border border-white/12 shadow-[0_18px_42px_-20px_rgba(3,10,24,0.65)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_54px_-18px_rgba(3,10,24,0.8)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] flex flex-col justify-end bg-[#050B16] ${
                  isPrimary
                    ? 'lg:col-span-6 min-h-[340px] lg:min-h-[395px]'
                    : 'lg:col-span-3 min-h-[300px] lg:min-h-[395px]'
                }`}
              >
                <div className="absolute inset-0 overflow-hidden">
                  <div className={`h-full w-full ${mode.imgEffect}`}>
                    <img
                      src={mode.image}
                      alt={mode.titleEn}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover animate-ken-burns transition-transform duration-700 ease-out group-hover:scale-108"
                    />
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 ${
                    isPrimary
                      ? 'bg-gradient-to-t from-[#040914]/96 via-[#050B16]/78 to-[#050B16]/24'
                      : 'bg-gradient-to-t from-[#040914]/96 via-[#050B16]/74 to-[#050B16]/28'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />

                {/* Top minimal step index & icon */}
                <div className="relative z-10 flex items-center justify-between px-6 pt-5 mb-auto">
                  <span className="font-mono-num text-xs font-bold tracking-[0.18em] text-white/75">
                    {stepNum}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-white transition-transform duration-300 group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                </div>

                {/* Bottom copy & CTA */}
                <div className="relative z-10 p-6 space-y-4">
                  <div className="space-y-2">
                    <p
                      dir={language !== 'en' ? 'rtl' : 'ltr'}
                      className={`text-xs font-semibold ${
                        language !== 'en' ? 'font-arabic text-right' : 'font-mono-num text-left'
                      }`}
                      style={{ color: 'color-mix(in srgb, var(--accent-secondary) 72%, white)' }}
                    >
                      {language !== 'en' ? mode.kickerAr : mode.kickerEn}
                    </p>
                    <h3
                      id={idx === 0 ? 'modes-heading' : undefined}
                      dir={language === 'ar' ? 'rtl' : 'ltr'}
                      className={`font-display font-extrabold text-white tracking-tight leading-tight ${
                        language === 'ar' ? 'font-arabic text-right' : 'text-left'
                      } ${isPrimary ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}
                    >
                      {language === 'ar' ? mode.titleAr : mode.titleEn}
                    </h3>
                    {language === 'bilingual' && (
                      <p dir="rtl" lang="ar" className="font-arabic text-right text-xs sm:text-[13px] font-normal text-slate-300/85 border-r-2 border-white/25 pr-2">
                        {mode.titleAr}
                      </p>
                    )}
                    <p
                      dir={language === 'ar' ? 'rtl' : 'ltr'}
                      className={`text-slate-300/90 leading-relaxed ${
                        isPrimary ? 'text-sm max-w-lg' : 'text-xs sm:text-[13px] line-clamp-3'
                      } ${language === 'ar' ? 'font-arabic text-right' : 'text-left'}`}
                    >
                      {language === 'ar' ? mode.descAr : mode.descEn}
                    </p>
                    {language === 'bilingual' && isPrimary && (
                      <p dir="rtl" lang="ar" className="font-arabic text-right text-xs font-normal text-slate-300/75 max-w-lg border-r-2 border-white/20 pr-2">
                        {mode.descAr}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-3">
                    {isPrimary ? (
                      <span className="btn-brand inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform group-hover:translate-x-0.5">
                        <span className={language !== 'en' ? 'font-arabic' : ''}>
                          {language !== 'en' ? mode.actionAr : mode.actionEn}
                        </span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    ) : (
                      <>
                        <span
                          className={`text-sm font-semibold text-white group-hover:text-white transition-colors ${
                            language !== 'en' ? 'font-arabic' : ''
                          }`}
                        >
                          {language !== 'en' ? mode.actionAr : mode.actionEn}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/12 text-white group-hover:bg-[var(--accent-primary)] transition-colors">
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Smart Exam Readiness Guide — Real-time Personalized Roadmap */}
      <section className="bento-band rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-brand shrink-0">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] leading-tight">
                {language !== 'en' ? 'خطة استعدادك الذكية للفاينل' : 'Your Smart Final Exam Roadmap'}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {language !== 'en'
                  ? 'مترتّبة تلقائياً حسب تقدمك وأغلاطك المسجّلة'
                  : 'Ordered automatically from your live progress and saved mistakes'}
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold text-teal-brand tabular-nums">
            {overallPct}% reviewed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onOpenChapterStudy(weakestChapter.chapter.id)}
            className="clean-card clean-card-hover rounded-2xl p-4.5 text-left space-y-2 cursor-pointer"
          >
            <div className="font-mono-num text-[11px] font-bold text-brand">
              {language !== 'en' ? 'الخطوة 1 · ذاكر الأضعف' : 'Step 1 · Weakest Chapter'}
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
              Ch {weakestChapter.chapter.number}: {language !== 'en' ? weakestChapter.chapter.titleAr : weakestChapter.chapter.titleEn}
            </div>
            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {weakestChapter.done}/{weakestChapter.total} reviewed ({weakestChapter.pct}%) →
            </div>
          </button>

          <button
            type="button"
            onClick={mistakeCount > 0 ? onStartMistakesDrill : () => onStartFocusedTest('hard')}
            className="clean-card clean-card-hover rounded-2xl p-4.5 text-left space-y-2 cursor-pointer"
          >
            <div className="font-mono-num text-[11px] font-bold text-teal-brand">
              {language !== 'en' ? 'الخطوة 2 · صلح نقط الضعف' : 'Step 2 · Sharpen Weak Spots'}
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              {mistakeCount > 0
                ? language !== 'en' ? `راجع ${mistakeCount} غلطة سابقة` : `Retry ${mistakeCount} Mistakes`
                : language !== 'en' ? 'تدرّب على الصعب والفخاخ' : 'Practice Hard Traps'}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              {mistakeCount > 0
                ? language !== 'en' ? 'اضغط عشان تمتحن فيهم تاني →' : 'One-click focused drill →'
                : language !== 'en' ? '16 سؤال فخ محتاجين تركيز →' : '16 tricky T/F questions →'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam')}
            className="clean-card clean-card-hover rounded-2xl p-4.5 text-left space-y-2 cursor-pointer"
          >
            <div className="font-mono-num text-[11px] font-bold text-warm-brand">
              {language !== 'en' ? 'الخطوة 3 · البروفة النهائية' : 'Step 3 · Final Dress Rehearsal'}
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              {bestScore !== null
                ? language !== 'en' ? `أعلى درجة: ${bestScore}% — جرب تاني` : `Best Score: ${bestScore}%`
                : language !== 'en' ? 'ابدأ محاكاة الفاينل (120 دقيقة)' : 'Take 120-min Final Simulation'}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              {language !== 'en' ? '44 سؤال بنظام الامتحان الحقيقي →' : '20 MCQ · 20 T/F · 4 Short →'}
            </div>
          </button>
        </div>
      </section>

      {/* Visual Course Highlights — Directly Mapped to Exam Diagrams */}
      <section aria-labelledby="highlights-heading" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button
          type="button"
          onClick={() => onNavigate('lab')}
          className="group clean-card clean-card-hover relative overflow-hidden rounded-3xl text-left cursor-pointer aspect-[16/10] bg-[#0C1722] flex items-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <img
            src={labEncryptedTunnelImg}
            alt="Encrypted TLS tunnel deflecting Man-in-the-Middle attack vectors between client and server"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#081119]/92 via-[#081119]/45 to-transparent"
          />
          <div className="relative z-10 w-full p-6 flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono-num text-[11px] font-semibold text-[#5EEAD4]">
                {language !== 'en' ? 'الرسومات الـ 6 · MitM و DMZ' : 'Q2 · Q6 · Q12 · Q15 · Q16 · Q18'}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                {language !== 'en' ? 'معمل الرسومات والتشفير' : 'Interactive Diagrams Lab'}
              </h3>
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs text-slate-200 leading-relaxed max-w-sm text-left ${
                  language !== 'en' ? 'font-arabic' : ''
                }`}
              >
                {language !== 'en'
                  ? 'افتح الـ 6 رسومات الرسمية بحجم كبير مع شرح المسارات وحاسبة المخاطر L×I.'
                  : 'Inspect all 6 labeled exam diagrams, MitM defense flow, and the L×I matrix.'}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#5EEAD4] shrink-0 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenChapterStudy('defense-physical-gov')}
          className="group clean-card clean-card-hover relative overflow-hidden rounded-3xl text-left cursor-pointer aspect-[16/10] bg-[#0C1722] flex items-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <img
            src={chapterSecurityZonesImg}
            alt="Three concentric physical security zones: Public lobby, Controlled glass corridor, and Restricted armored server vault"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#081119]/92 via-[#081119]/45 to-transparent"
          />
          <div className="relative z-10 w-full p-6 flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono-num text-[11px] font-semibold text-[#FCD34D]">
                {language !== 'en' ? 'شابتر 4 · المناطق الفيزيائية' : 'Chapter 04 · Zones 1, 2 & 3'}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                {language !== 'en' ? 'طبقات الدفاع والمناطق الأمنية' : 'Defense in Depth & Zones'}
              </h3>
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs text-slate-200 leading-relaxed max-w-sm text-left ${
                  language !== 'en' ? 'font-arabic' : ''
                }`}
              >
                {language !== 'en'
                  ? 'فرق بين Public و Controlled و Restricted وليه الـ Mantrap بيمنع الـ Tailgating.'
                  : 'Review Physical, Administrative & Technical controls, Mantraps, CCTV, and UPS.'}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#FCD34D] shrink-0 transition-transform group-hover:translate-x-1" />
          </div>
        </button>
      </section>

      {/* Official 6 Exam Diagrams Showcase (Redesigned Vector Schematics) */}
      <section aria-labelledby="diagrams-showcase-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="space-y-1">
            <h2
              id="diagrams-showcase-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              6 Official Exam Diagrams
            </h2>
            {language !== 'en' && (
              <p dir="rtl" lang="ar" className="font-arabic text-right text-xs sm:text-sm text-[var(--text-muted)]">
                الـ 6 رسومات الرسمية متصممة بشكل احترافي ومتوافقة مع الوضع الليلي والقراءة — اضغط لفتح المعمل
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="text-xs sm:text-sm font-semibold text-brand hover:underline cursor-pointer whitespace-nowrap"
          >
            {language !== 'en' ? 'افتح معمل الرسومات ←' : 'Open full Diagrams Lab →'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              { id: 'cia-triad', q: 'Short Q2', en: 'CIA Triad Pillars', ar: 'مثلث الحماية' },
              { id: 'mitm-flow', q: 'Short Q6', en: 'MitM Attack Flow', ar: 'هجوم الرجل في المنتصف' },
              { id: 'risk-workflow', q: 'Short Q12', en: '6-Step Risk Workflow', ar: 'خطوات تقييم المخاطر' },
              { id: 'physical-zones', q: 'Short Q15', en: 'Physical Security Zones', ar: 'المناطق الأمنية الثلاث' },
              { id: 'doc-hierarchy', q: 'Short Q16', en: 'Document Hierarchy Pyramid', ar: 'هرم الوثائق الإدارية' },
              { id: 'segmented-network', q: 'Short Q18', en: 'Segmented Network (DMZ/VLANs)', ar: 'معمارية الشبكة المقسمة' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate('lab')}
              className="clean-card clean-card-hover rounded-2xl p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="h-40 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-blueprint-subtle flex items-center justify-center p-2.5">
                <DiagramRenderer diagramId={item.id} language="en" compact={true} allowControls={false} />
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <div className="font-mono-num text-[11px] font-bold text-brand">{item.q}</div>
                  <div className="truncate text-sm font-bold text-[var(--text-primary)]">{item.en}</div>
                  {language !== 'en' && (
                    <div dir="rtl" lang="ar" className="font-arabic truncate text-right text-[11px] text-[var(--text-muted)]">
                      {item.ar}
                    </div>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Syllabus Roadmap & Per-Chapter Mastery */}
      <section aria-labelledby="chapters-heading" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div className="space-y-1">
            <h2
              id="chapters-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Browse by Chapter
            </h2>
            {language !== 'en' && (
              <p dir="rtl" lang="ar" className="font-arabic text-right text-xs sm:text-sm text-[var(--text-muted)]">
                ذاكر شابتر بشابتر وشوف خلصت كام في المية من كل جزء
              </p>
            )}
          </div>

          <div className="w-full md:w-64 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{language !== 'en' ? 'تقدمك الكلي' : 'Overall Progress'}</span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {overallPct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallPct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full"
                style={{
                  background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CHAPTERS.map((ch) => {
            const counts = COUNTS_BY_CHAPTER[ch.id];
            const chDone = ALL_QUESTIONS.filter(
              (q) => q.chapterId === ch.id && studiedSet.has(q.id)
            ).length;
            const chPct = Math.round((chDone / counts.total) * 100);

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenChapterStudy(ch.id)}
                className="clean-card clean-card-hover text-left rounded-2xl p-5 flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span className="font-mono-num font-semibold text-brand">
                      Chapter 0{ch.number}
                    </span>
                    <span className="tabular-nums">{counts.total} questions</span>
                  </div>
                  <BilingualText
                    as="h3"
                    language={language}
                    en={ch.titleEn}
                    ar={ch.titleAr}
                    className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]"
                    arClassName="text-sm font-semibold text-[var(--text-secondary)]"
                  />
                  <BilingualText
                    as="p"
                    language={language}
                    en={ch.summaryEn}
                    ar={ch.summaryAr}
                    className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed"
                    arClassName="text-xs text-[var(--text-muted)]"
                  />
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
                    <span>
                      {counts.tf} T/F · {counts.mcq} MCQ · {counts.short} Short
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {chPct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      style={{ width: `${chPct}%`, backgroundColor: 'var(--accent-primary)' }}
                      className="h-full rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Attempts History */}
      {history.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <History className="h-4 w-4 text-brand" />
              <span>
                {language !== 'en' ? 'آخر محاولاتك (Recent Attempts)' : 'Recent Attempts'}
              </span>
            </div>
            {bestScore !== null && (
              <span className="font-mono-num text-xs font-semibold text-teal-brand">
                Best: {bestScore}%
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {history.slice(0, 6).map((item) => {
              const color =
                item.percentage >= 85
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : item.percentage >= 60
                    ? 'text-brand'
                    : 'text-[#DC2626] dark:text-[#F87171]';
              return (
                <div key={item.id} className="clean-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                      {item.earned}/{item.total} · {new Date(item.submittedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className={`font-mono-num text-lg font-extrabold shrink-0 ${color}`}>
                    {item.percentage}%
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Transparent Source Audit Notes + Reset Progress */}
      <section className="bento-band rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {language !== 'en'
                ? 'ملاحظات مهمة من الملفات الأصلية (Source Audit Notes)'
                : 'Source File Audit Notes'}
            </span>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[#DC2626] hover:border-[#DC2626]/40 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{language !== 'en' ? 'تصفير التقدم' : 'Reset Progress'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">
                {language !== 'en' ? 'متأكد؟ هيمسح الحفظ والملاحظات' : 'Clear all saved progress?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-[#DC2626] px-2.5 py-1 font-semibold text-white cursor-pointer"
              >
                {language !== 'en' ? 'أيوه' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 font-medium text-[var(--text-secondary)] cursor-pointer"
              >
                {language !== 'en' ? 'لأ' : 'Cancel'}
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {COURSE_INFO.sourceNotes.map((note) => (
            <div key={note.id} className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                {note.titleEn}
              </h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {note.detailEn}
              </p>
              {language !== 'en' && (
                <p
                  dir="rtl"
                  className="font-arabic text-left text-xs text-[var(--text-secondary)] leading-relaxed pt-0.5"
                >
                  {note.detailAr}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
