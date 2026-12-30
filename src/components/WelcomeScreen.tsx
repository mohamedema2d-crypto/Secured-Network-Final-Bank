import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  FileCheck2,
  Grid2x2,
} from 'lucide-react';
import { COURSE_INFO } from '../data/questions';
import type { AccentPalette, LanguageMode, ViewRoute } from '../types';
import entryShieldEmblemImg from '../assets/images/entry_shield_emblem_1798627426977.jpg';
import examDatacenterZoneImg from '../assets/images/exam_datacenter_zone_1798579087403.jpg';
import studyCiaVaultImg from '../assets/images/study_cia_vault_1798579084318.jpg';
import testThreatScannerImg from '../assets/images/test_threat_scanner_1798579085714.jpg';
import welcomePortalBackdropImg from '../assets/images/welcome_portal_backdrop_1798627427545.jpg';

interface WelcomeScreenProps {
  language: LanguageMode;
  onSelectLanguage: (lang: LanguageMode) => void;
  accent: AccentPalette;
  onSelectAccent: (accent: AccentPalette) => void;
  onEnter: (targetView?: ViewRoute) => void;
}

const ACCENT_SWATCHES: { id: AccentPalette; color: string; labelEn: string; labelAr: string }[] = [
  { id: 'cobalt', color: '#38BDF8', labelEn: 'Cobalt', labelAr: 'أزرق ملكي' },
  { id: 'emerald', color: '#34D399', labelEn: 'Emerald', labelAr: 'أخضر زمردي' },
  { id: 'indigo', color: '#818CF8', labelEn: 'Indigo', labelAr: 'نيلي كهربائي' },
  { id: 'amber', color: '#FBBF24', labelEn: 'Amber', labelAr: 'كهرماني دافئ' },
];

const LANG_MODES: { id: LanguageMode; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'bilingual', label: 'EN+AR' },
  { id: 'ar', label: 'AR' },
];

const PREVIEW_CARDS = [
  {
    route: 'study' as ViewRoute,
    step: '01',
    icon: BookOpen,
    image: studyCiaVaultImg,
    titleEn: 'Study Mode',
    titleAr: 'وضع المذاكرة',
    metaEn: '118 Qs · Answers shown',
    metaAr: '118 سؤال بالإجابات مباشرة',
  },
  {
    route: 'self-test' as ViewRoute,
    step: '02',
    icon: FileCheck2,
    image: testThreatScannerImg,
    titleEn: 'Self-Test',
    titleAr: 'اختبار نفسك',
    metaEn: 'Custom count & timer',
    metaAr: 'عدد ووقت مخصص لكل نوع',
  },
  {
    route: 'exam' as ViewRoute,
    step: '03',
    icon: ClipboardCheck,
    image: examDatacenterZoneImg,
    titleEn: 'Final Exam',
    titleAr: 'محاكاة الفاينل',
    metaEn: '120m Official Format',
    metaAr: 'محاكاة كاملة للامتحان',
  },
];

export function WelcomeScreen({
  language,
  onSelectLanguage,
  accent,
  onSelectAccent,
  onEnter,
}: WelcomeScreenProps) {
  const isAr = language !== 'en';
  const activeSwatch = ACCENT_SWATCHES.find((s) => s.id === accent) ?? ACCENT_SWATCHES[0];

  return (
    <motion.div
      key="welcome-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-clip bg-[#050A14] text-slate-100"
    >
      {/* Full-bleed architectural cybersecurity command gallery backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src={welcomePortalBackdropImg}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-55 animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#040914]/95 via-[#071124]/82 to-[#040914]/65" />
        <div
          className="absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full blur-[120px] opacity-30 animate-aurora"
          style={{ background: `radial-gradient(circle, ${activeSwatch.color} 0%, transparent 68%)` }}
        />
        <div
          className="absolute bottom-0 right-0 h-[380px] w-[380px] rounded-full blur-[120px] opacity-20 animate-aurora"
          style={{
            animationDelay: '-6s',
            background: 'radial-gradient(circle, #0EA5E9 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 bg-hero-grid opacity-25 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      </div>

      {/* Content shell */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between">
        {/* Clean minimal top bar */}
        <header className="w-full px-4 sm:px-8 pt-5 pb-3">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
            <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              Secured Network Final Bank
            </span>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Compact live accent palette dots */}
              <div
                role="group"
                aria-label="Accent color"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 backdrop-blur-md px-2.5 py-1.5"
              >
                {ACCENT_SWATCHES.map((sw) => {
                  const selected = accent === sw.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => onSelectAccent(sw.id)}
                      title={isAr ? sw.labelAr : sw.labelEn}
                      aria-label={`Select ${sw.labelEn} accent`}
                      aria-pressed={selected}
                      className={`relative h-4.5 w-4.5 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        selected ? 'scale-110 ring-2 ring-white/80' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    >
                      {selected && <Check className="h-2.5 w-2.5 text-slate-950" strokeWidth={3.2} />}
                    </button>
                  );
                })}
              </div>

              {/* 3-mode language selector */}
              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex items-center rounded-xl border border-white/15 bg-white/6 backdrop-blur-md p-0.5"
              >
                {LANG_MODES.map((m) => {
                  const active = language === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectLanguage(m.id)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        {/* Main Center Asymmetric Portal Hero */}
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-8 py-6 sm:py-10 flex-1 flex flex-col justify-center gap-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left / Copy & Entry CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <p className="text-xs sm:text-sm font-medium text-slate-300 tracking-wide">
                {COURSE_INFO.university}
                <span aria-hidden="true" className="mx-2 opacity-50">·</span>
                <span style={{ color: activeSwatch.color }}>
                  {isAr ? 'د. محمد رمضان' : 'Dr. Mohamed Ramadan'}
                </span>
              </p>

              <div className="space-y-3">
                {language === 'ar' ? (
                  <>
                    <h1
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12] text-balance"
                    >
                      {COURSE_INFO.titleAr}
                    </h1>
                    <p
                      className="font-display text-xl sm:text-3xl font-bold tracking-tight"
                      style={{ color: activeSwatch.color }}
                    >
                      Secured Network Final Bank
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.04] text-balance">
                      Secured Network{' '}
                      <span style={{ color: activeSwatch.color }}>Final Bank</span>
                    </h1>
                    {language === 'bilingual' && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-right sm:text-left text-2xl sm:text-3xl font-bold text-slate-200 leading-snug"
                      >
                        بنك أسئلة {COURSE_INFO.titleAr} — جاهز للفاينل
                      </p>
                    )}
                  </>
                )}
              </div>

              <p
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className={`text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl ${
                  language === 'ar' ? 'font-arabic text-right' : ''
                }`}
              >
                {language === 'ar'
                  ? 'ابدأ بمذاكرة الـ 118 سؤال الرسميين بالإجابات مباشرة، بعدها اختبر نفسك في كل نوع أسئلة بوقت مخصص، وفي النهاية ادخل محاكاة الفاينل الكاملة.'
                  : language === 'bilingual'
                    ? 'Master all 118 official questions in a structured 3-step hub: Study Mode, Custom Self-Test, and 120-minute Final Exam Simulation.'
                    : 'Master all 118 official questions in one calm, structured hub: Study Mode with direct answers, custom Self-Test drills, and a realistic 120-minute Final Exam Simulation.'}
              </p>

              {/* Entry CTA Row */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => onEnter('home')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3 text-sm sm:text-base font-bold text-slate-950 shadow-2xl cursor-pointer transition-all whitespace-nowrap"
                  style={{
                    background: `linear-gradient(135deg, ${activeSwatch.color} 0%, #E0F2FE 100%)`,
                    boxShadow: `0 18px 38px -12px ${activeSwatch.color}88`,
                  }}
                >
                  <span className={isAr ? 'font-arabic' : ''}>
                    {isAr ? 'ادخل البنك الآن' : 'Enter the Bank'}
                  </span>
                  <ArrowRight className="h-4.5 w-4.5 shrink-0" />
                </motion.button>

                <button
                  type="button"
                  onClick={() => onEnter('study')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/8 hover:bg-white/15 backdrop-blur-md px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4 shrink-0" style={{ color: activeSwatch.color }} />
                  <span className={isAr ? 'font-arabic' : ''}>
                    {isAr ? 'ابدأ المذاكرة فوراً' : 'Jump to Study'}
                  </span>
                </button>
              </div>

              {/* Quiet unboxed quantitative specs */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs sm:text-sm text-slate-300 font-mono-num tabular-nums">
                <span><strong className="text-white">118</strong> Questions</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span><strong className="text-white">5</strong> Chapters</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="inline-flex items-center gap-1">
                  <Grid2x2 className="h-3.5 w-3.5 opacity-75" />
                  <strong className="text-white">6</strong> Diagrams
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span><strong className="text-white">EN / EN+AR / AR</strong></span>
              </div>
            </motion.div>

            {/* Right / Animated Sapphire Shield Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              className="lg:col-span-5 flex items-center justify-center"
            >
              <div className="relative w-full max-w-[340px] sm:max-w-[390px] aspect-square flex items-center justify-center">
                {/* Rotating concentric orbital rings */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 360 360"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-55 animate-orbit-slow"
                >
                  <circle
                    cx="180"
                    cy="180"
                    r="168"
                    fill="none"
                    stroke={activeSwatch.color}
                    strokeWidth="1"
                    strokeDasharray="6 14"
                    strokeOpacity="0.65"
                  />
                  <circle cx="180" cy="12" r="4.5" fill={activeSwatch.color} />
                </svg>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 360 360"
                  className="pointer-events-none absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] opacity-35 animate-orbit-reverse"
                >
                  <circle
                    cx="180"
                    cy="180"
                    r="152"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="0.9"
                    strokeDasharray="3 12"
                    strokeOpacity="0.5"
                  />
                </svg>

                {/* Soft glowing crystal frame */}
                <div className="relative w-[78%] aspect-square rounded-full overflow-hidden border border-white/20 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)] animate-float-slow bg-[#081020]">
                  <img
                    src={entryShieldEmblemImg}
                    alt="Geometric sapphire crystal network security shield emblem"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center scale-[1.06]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20"
                  />
                </div>
              </div>
            </motion.div>
          </div>

          {/* 3-Step Visual Preview Entry Cards */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.22 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
          >
            {PREVIEW_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.route}
                  type="button"
                  onClick={() => onEnter(card.route)}
                  className="group relative overflow-hidden rounded-2xl border border-white/15 bg-white/6 hover:bg-white/12 backdrop-blur-md text-start transition-all duration-200 cursor-pointer flex items-center gap-3.5 p-2.5 pr-4 hover:-translate-y-0.5"
                >
                  <div className="relative h-16 w-20 sm:h-18 sm:w-22 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                    <img
                      src={card.image}
                      alt={card.titleEn}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono-num font-bold" style={{ color: activeSwatch.color }}>
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{card.step}</span>
                    </div>
                    <div
                      dir={isAr ? 'rtl' : 'ltr'}
                      className={`text-sm font-bold text-white truncate ${isAr ? 'font-arabic text-right' : ''}`}
                    >
                      {isAr ? card.titleAr : card.titleEn}
                    </div>
                    <div
                      dir={isAr ? 'rtl' : 'ltr'}
                      className={`text-[11px] text-slate-300 truncate ${isAr ? 'font-arabic text-right' : ''}`}
                    >
                      {isAr ? card.metaAr : card.metaEn}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-white transition-transform group-hover:translate-x-0.5 shrink-0" />
                </button>
              );
            })}
          </motion.div>
        </main>

        {/* Quiet Entry Footer with Author Credit & Mobile Accent Dots */}
        <footer className="w-full px-4 sm:px-8 pb-5 pt-2">
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            {/* Mobile accent swatches */}
            <div className="flex sm:hidden items-center gap-2">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => onSelectAccent(sw.id)}
                  aria-label={`Select ${sw.labelEn} accent`}
                  className={`h-5 w-5 rounded-full flex items-center justify-center cursor-pointer ${
                    accent === sw.id ? 'ring-2 ring-white/90' : 'opacity-70'
                  }`}
                  style={{ backgroundColor: sw.color }}
                >
                  {accent === sw.id && <Check className="h-3 w-3 text-slate-950" strokeWidth={3} />}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline font-mono-num text-[11px] text-slate-400">
              {isAr ? 'مسار المراجعة الرسمية الكامل' : 'Official Final Exam Review Platform'}
            </span>

            <p dir={isAr ? 'rtl' : 'ltr'} className={`font-semibold text-slate-300 ${isAr ? 'font-arabic' : ''}`}>
              {isAr ? (
                <>
                  الموقع معمول بواسطة{' '}
                  <span className="font-display font-bold" style={{ color: activeSwatch.color }}>
                    Mohamed Emad
                  </span>
                </>
              ) : (
                <>
                  Made by{' '}
                  <span className="font-display font-bold" style={{ color: activeSwatch.color }}>
                    Mohamed Emad
                  </span>
                </>
              )}
            </p>
          </div>
        </footer>
      </div>
    </motion.div>
  );
}
