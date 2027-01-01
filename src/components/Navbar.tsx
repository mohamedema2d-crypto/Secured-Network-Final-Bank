import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, BookMarked, Check, Globe, Monitor, Moon, Palette, Search, Sun } from 'lucide-react';
import type { AccentPalette, LanguageMode, ThemeMode, ViewRoute } from '../types';

interface NavbarProps {
  activeView: ViewRoute;
  canGoBack: boolean;
  onBack: () => void;
  onNavigate: (view: ViewRoute) => void;
  onOpenSearch: () => void;
  language: LanguageMode;
  onSelectLanguage: (lang: LanguageMode) => void;
  onToggleLanguage: () => void;
  theme: ThemeMode;
  effectiveTheme: 'dark' | 'light' | 'paper';
  onSelectTheme: (theme: ThemeMode) => void;
  accent: AccentPalette;
  onSelectAccent: (accent: AccentPalette) => void;
  hasActiveExam: boolean;
  hasResults: boolean;
}

const THEME_OPTIONS: { id: ThemeMode; labelEn: string; labelAr: string; icon: typeof Sun }[] = [
  { id: 'system', labelEn: 'System', labelAr: 'الجهاز', icon: Monitor },
  { id: 'light', labelEn: 'Light', labelAr: 'فاتح', icon: Sun },
  { id: 'paper', labelEn: 'Paper', labelAr: 'قراءة', icon: BookMarked },
  { id: 'dark', labelEn: 'Dark', labelAr: 'داكن', icon: Moon },
];

const ACCENT_OPTIONS: {
  id: AccentPalette;
  labelEn: string;
  labelAr: string;
  swatch: string;
  swatchDark: string;
}[] = [
  { id: 'cobalt', labelEn: 'Royal Cobalt', labelAr: 'أزرق ملكي', swatch: '#1D4ED8', swatchDark: '#38BDF8' },
  { id: 'emerald', labelEn: 'Cyber Emerald', labelAr: 'أخضر زمردي', swatch: '#059669', swatchDark: '#34D399' },
  { id: 'indigo', labelEn: 'Electric Indigo', labelAr: 'نيلي كهربائي', swatch: '#4338CA', swatchDark: '#818CF8' },
  { id: 'amber', labelEn: 'Desert Amber', labelAr: 'كهرماني دافئ', swatch: '#C2410C', swatchDark: '#FBBF24' },
];

const LANG_OPTIONS: {
  id: LanguageMode;
  label: string;
  titleEn: string;
  titleAr: string;
  aria: string;
}[] = [
  {
    id: 'en',
    label: 'EN',
    titleEn: 'English only',
    titleAr: 'الإنجليزية فقط',
    aria: 'Switch to English only mode',
  },
  {
    id: 'bilingual',
    label: 'EN+AR',
    titleEn: 'English + clear Arabic subtitle',
    titleAr: 'الإنجليزية + ترجمة عربية واضحة تحتها',
    aria: 'Switch to English with Arabic subtitle mode',
  },
  {
    id: 'ar',
    label: 'AR',
    titleEn: 'Arabic first + English technical term',
    titleAr: 'عربي أولاً + المصطلح الإنجليزي تحته',
    aria: 'Switch to Arabic-first mode with English subtitle',
  },
];

export function Navbar({
  activeView,
  canGoBack,
  onBack,
  onNavigate,
  onOpenSearch,
  language,
  onSelectLanguage,
  onToggleLanguage,
  theme,
  effectiveTheme,
  onSelectTheme,
  accent,
  onSelectAccent,
  hasActiveExam,
  hasResults,
}: NavbarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement>(null);
  const isAr = language !== 'en';

  useEffect(() => {
    if (!paletteOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [paletteOpen]);

  const navItems: {
    id: ViewRoute;
    labelEn: string;
    labelAr: string;
    shortEn: string;
    shortAr: string;
    show?: boolean;
  }[] = [
    { id: 'home', labelEn: 'Home', labelAr: 'الرئيسية', shortEn: 'Home', shortAr: 'الرئيسية', show: true },
    { id: 'study', labelEn: 'Study Mode', labelAr: 'المذاكرة', shortEn: 'Study', shortAr: 'المذاكرة', show: true },
    { id: 'self-test', labelEn: 'Self-Test', labelAr: 'اختبار نفسك', shortEn: 'Test', shortAr: 'اختبار', show: true },
    {
      id: 'exam',
      labelEn: hasActiveExam ? 'Final Exam*' : 'Final Exam',
      labelAr: hasActiveExam ? 'الفاينل*' : 'الفاينل',
      shortEn: 'Exam',
      shortAr: 'الفاينل',
      show: true,
    },
    { id: 'lab', labelEn: 'Lab', labelAr: 'المعمل', shortEn: 'Lab', shortAr: 'المعمل', show: true },
    { id: 'results', labelEn: 'Results', labelAr: 'النتائج', shortEn: 'Results', shortAr: 'النتائج', show: hasResults },
  ];

  const activeAccentMeta = ACCENT_OPTIONS.find((a) => a.id === accent) ?? ACCENT_OPTIONS[0];
  const currentLangLabel = LANG_OPTIONS.find((l) => l.id === language)?.label ?? 'EN+AR';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md no-print transition-colors duration-200">
        <div className="mx-auto flex h-15 sm:h-16 max-w-6xl items-center justify-between gap-2 sm:gap-3 lg:gap-3 px-3 sm:px-6">
          {/* Zone 1: Back button (when inside subpages) + Brand wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 lg:flex-none">
            {canGoBack && (
              <motion.button
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                type="button"
                onClick={onBack}
                aria-label={isAr ? 'رجوع للصفحة السابقة' : 'Go back'}
                className="inline-flex h-8 sm:h-auto items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 sm:px-2.5 xl:px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:text-brand transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className={`h-3.5 w-3.5 shrink-0 transition-transform ${language === 'ar' ? 'rotate-180' : ''}`} />
                <span className={isAr ? 'font-arabic hidden xl:inline' : 'hidden xl:inline'}>
                  {isAr ? 'رجوع' : 'Back'}
                </span>
              </motion.button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('home')}
              title="Secured Network Final Bank"
              className="font-display text-[13px] sm:text-[15px] lg:text-[13.5px] xl:text-[16px] font-extrabold tracking-tight text-[var(--text-primary)] hover:text-brand transition-colors whitespace-nowrap truncate min-w-0 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded py-1"
            >
              Secured Network Final Bank
            </button>
          </div>

          {/* Zone 2: Clean typographic nav links with bottom underline (desktop lg+) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 h-full shrink-0"
          >
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative h-full inline-flex items-center text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                      isActive
                        ? 'text-brand font-semibold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    } ${isAr ? 'font-arabic' : ''}`}
                  >
                    <span>{isAr ? item.labelAr : item.labelEn}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute bottom-0 inset-x-0 h-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      />
                    )}
                  </button>
                );
              })}
          </nav>

          {/* Zone 3: Quick Search, 3-Mode Language Switcher & Theme/Accent Popover */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Quick search (Ctrl+K)"
              className="inline-flex h-8 w-8 sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-brand shrink-0" />
              <span className="hidden xl:inline font-mono-num text-[11px] text-[var(--text-muted)]">
                Ctrl K
              </span>
            </button>

            {/* Compact single Language cycle button on narrow phones (<640px) */}
            <button
              type="button"
              onClick={onToggleLanguage}
              title={
                isAr
                  ? 'اضغط للتبديل: EN / EN+AR / AR'
                  : 'Tap to switch: EN / EN+AR / AR'
              }
              aria-label={`Current language mode ${currentLangLabel}. Tap to switch`}
              className="sm:hidden inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[11px] font-bold text-brand whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3 w-3 shrink-0" />
              <span>{currentLangLabel}</span>
            </button>

            {/* Full EN / EN+AR / AR segmented Language Switcher (sm+) */}
            <div
              role="group"
              aria-label="Language switcher"
              className="hidden sm:inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 shrink-0"
            >
              {LANG_OPTIONS.map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLanguage(opt.id)}
                    title={isAr ? opt.titleAr : opt.titleEn}
                    aria-label={opt.aria}
                    aria-pressed={active}
                    className={`relative px-1.5 xl:px-2 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-brand'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="lang-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-xs border border-[var(--border-hairline)]"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Full 3-Theme quick buttons (md+) */}
            <div
              role="group"
              aria-label="Theme switcher"
              className="hidden md:inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 shrink-0"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTheme(opt.id)}
                    aria-label={`Switch to ${opt.labelEn} theme`}
                    aria-pressed={active}
                    title={isAr ? opt.labelAr : opt.labelEn}
                    className={`relative flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'text-brand'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="theme-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] shadow-xs border border-[var(--border-hairline)]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Appearance / Color Palette Popover (compact dot trigger on all viewports) */}
            <div ref={paletteRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                aria-expanded={paletteOpen}
                aria-haspopup="true"
                aria-label={isAr ? 'تخصيص الألوان والمظهر' : 'Customize theme and accent color'}
                title={isAr ? 'تخصيص الألوان والمظهر' : 'Colors & Theme'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors cursor-pointer relative ${
                  paletteOpen
                    ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-brand'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 h-2 w-2 rounded-full ring-1 ring-[var(--bg-surface)]"
                  style={{
                    backgroundColor: effectiveTheme === 'dark' ? activeAccentMeta.swatchDark : activeAccentMeta.swatch,
                  }}
                />
              </button>

              <AnimatePresence>
                {paletteOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute end-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xl z-50 space-y-3.5"
                    role="dialog"
                    aria-label={isAr ? 'الألوان والمظهر' : 'Theme and accent color settings'}
                  >
                    {/* Theme modes inside popover for mobile/compact access */}
                    <div className="space-y-2">
                      <p
                        dir={isAr ? 'rtl' : 'ltr'}
                        className={`text-[11px] font-bold text-[var(--text-muted)] ${isAr ? 'font-arabic text-right' : 'uppercase tracking-wider'}`}
                      >
                        {isAr ? 'وضع المظهر' : 'Appearance'}
                      </p>
                      <div className="grid grid-cols-4 gap-1">
                        {THEME_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const active = theme === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSelectTheme(opt.id)}
                              className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[10.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              } ${isAr ? 'font-arabic' : ''}`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="h-px bg-[var(--border-hairline)]" />

                    {/* 4 Selectable Accent Color Palettes */}
                    <div className="space-y-2">
                      <p
                        dir={isAr ? 'rtl' : 'ltr'}
                        className={`text-[11px] font-bold text-[var(--text-muted)] ${isAr ? 'font-arabic text-right' : 'uppercase tracking-wider'}`}
                      >
                        {isAr ? 'لون الهوية' : 'Accent Color'}
                      </p>
                      <div dir={isAr ? 'rtl' : 'ltr'} className="grid grid-cols-2 gap-1.5">
                        {ACCENT_OPTIONS.map((opt) => {
                          const active = accent === opt.id;
                          const color = effectiveTheme === 'dark' ? opt.swatchDark : opt.swatch;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSelectAccent(opt.id)}
                              aria-pressed={active}
                              className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              } ${isAr ? 'font-arabic' : ''}`}
                            >
                              <span
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full shadow-xs"
                                style={{ backgroundColor: color }}
                              >
                                {active && (
                                  <Check
                                    className={`h-2.5 w-2.5 ${effectiveTheme === 'dark' ? 'text-slate-950' : 'text-white'}`}
                                    strokeWidth={3}
                                  />
                                )}
                              </span>
                              <span>{isAr ? opt.labelAr : opt.labelEn.split(' ')[1] ?? opt.labelEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="h-px bg-[var(--border-hairline)]" />

                    {/* 3-Mode Language Picker inside popover too */}
                    <div className="space-y-2">
                      <p
                        dir={isAr ? 'rtl' : 'ltr'}
                        className={`text-[11px] font-bold text-[var(--text-muted)] ${isAr ? 'font-arabic text-right' : 'uppercase tracking-wider'}`}
                      >
                        {isAr ? 'نظام اللغة' : 'Language Mode'}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {LANG_OPTIONS.map((opt) => {
                          const active = language === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onSelectLanguage(opt.id)}
                              aria-pressed={active}
                              className={`rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                                active
                                  ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      <p
                        dir={isAr ? 'rtl' : 'ltr'}
                        className={`text-[10.5px] leading-snug text-[var(--text-muted)] ${isAr ? 'font-arabic text-right' : ''}`}
                      >
                        {language === 'en'
                          ? 'Pure English questions and interface.'
                          : language === 'bilingual'
                            ? 'الإنجليزي أساسي والترجمة العربية واضحة تحته.'
                            : 'العربي أساسي والمصطلح الإنجليزي تحته للمذاكرة السريعة.'}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet compact bottom bar (hidden on lg+) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md px-1.5 py-1.5 no-print"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-around gap-0.5 sm:gap-1.5">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex-1 min-w-0 min-h-[40px] rounded-xl px-1 sm:px-2.5 py-2 text-[10.5px] sm:text-xs font-semibold leading-tight transition-colors whitespace-nowrap text-center cursor-pointer ${
                    isActive
                      ? 'bg-brand-soft text-brand'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  } ${isAr ? 'font-arabic' : ''}`}
                >
                  <span className="sm:hidden">
                    {isAr ? item.shortAr : item.shortEn}
                  </span>
                  <span className="hidden sm:inline">
                    {isAr
                      ? item.labelAr.replace('*', '')
                      : item.labelEn.replace('*', '')}
                  </span>
                </button>
              );
            })}
        </div>
      </nav>
    </>
  );
}
