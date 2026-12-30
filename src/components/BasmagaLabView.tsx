import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Grid2x2,
  Layers,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ALL_QUESTIONS, CHEAT_SHEET_SUMMARY } from '../data/questions';
import type { LanguageMode } from '../types';
import { BilingualText } from './BilingualText';
import { DiagramRenderer } from './DiagramRenderer';
import labEncryptedTunnelImg from '../assets/images/lab_encrypted_tunnel_1798579086806.jpg';

interface BasmagaLabViewProps {
  language: LanguageMode;
  onJumpToQuestion: (questionId: string) => void;
  onStartRiskPractice: () => void;
}

type LabTab = 'diagrams' | 'risk' | 'ports' | 'traps' | 'rescue';

const MEMORY_CARDS = [
  {
    groupEn: 'Port 22',
    groupAr: 'بورت 22',
    frontEn: 'SSH — Secure Shell',
    frontAr: 'دخول وتشفير آمن عن بُعد للسيرفر',
    backEn: 'MCQ Q27 · Encrypted remote administration (replaces Telnet).',
    backAr: 'متنساش: 22 = SSH دايماً (بديل Telnet المشفّر).',
  },
  {
    groupEn: 'Port 80',
    groupAr: 'بورت 80',
    frontEn: 'HTTP — Standard Web',
    frontAr: 'صفحات الويب العادية (غير مشفّرة)',
    backEn: 'MCQ Q28 · Plaintext web traffic (HTTPS uses Port 443).',
    backAr: '80 = HTTP من غير قفل · 443 = HTTPS بالقفل.',
  },
  {
    groupEn: 'Port 445',
    groupAr: 'بورت 445',
    frontEn: 'SMB — File Sharing',
    frontAr: 'مشاركة الملفات جوه الشبكة المحلية',
    backEn: 'MCQ Q29 · Server Message Block file sharing.',
    backAr: '445 = SMB مشاركة ملفات (مهم جداً في الامتحان).',
  },
  {
    groupEn: 'IDS vs IPS',
    groupAr: 'الفرق الجوهري',
    frontEn: 'Detect vs Prevent',
    frontAr: 'مراقب صامت vs حاجز بيمنع تلقائي',
    backEn: 'IDS = Passive alerts only · IPS = Inline automated blocking.',
    backAr: 'حرف D = Detect (ينبّه بس) · حرف P = Prevent (يبلوك تلقائي).',
  },
  {
    groupEn: 'ARP vs DNS Spoofing',
    groupAr: 'أنواع التزوير',
    frontEn: 'MAC Map vs Domain IP',
    frontAr: 'ربط IP بـ MAC vs اسم الموقع بـ IP',
    backEn: 'ARP = local IP-to-MAC · DNS = fake domain-to-IP · Email = SPF/DKIM/DMARC.',
    backAr: 'Email spoofing حمايته بالتلاتة: SPF + DKIM + DMARC.',
  },
  {
    groupEn: 'Doc Hierarchy',
    groupAr: 'هرم الورق الإداري',
    frontEn: 'Policy → Standard → Procedure → Guideline',
    frontAr: 'نية الإدارة → إلزامي → خطوات → نصيحة',
    backEn: 'Top to bottom from management intent to recommended good practice.',
    backAr: 'افتكرها: Policy (نية) · Standard (إلزامي) · Procedure (خطوات) · Guideline (نصيحة).',
  },
];

const TRAP_DRILL_ITEMS = [
  {
    word: 'automatically (IDS)',
    isTrap: true,
    q: 'TF-Q19',
    en: 'Trap (FALSE)! IDS only alerts passively; IPS performs automated blocking.',
    ar: 'فخ! الـ IDS بينبّه بس، الـ IPS هو اللي بيبلوك تلقائي.',
  },
  {
    word: 'automatically (Open port = vuln)',
    isTrap: true,
    q: 'TF-Q25',
    en: 'Trap (FALSE)! An open port is only an observation — not proof of a vulnerability.',
    ar: 'فخ! البورت المفتوح مجرد ملاحظة ومش دايماً ثغرة.',
  },
  {
    word: 'all requests accepted (limit 5)',
    isTrap: true,
    q: 'TF-Q29',
    en: 'Trap (FALSE)! With a limit of 5 requests, only R1–R5 are accepted.',
    ar: 'فخ! الحد 5 طلبات يعني R1–R5 بس اللي بيتقبلوا.',
  },
  {
    word: 'alone (CVSS score)',
    isTrap: true,
    q: 'TF-Q36',
    en: 'Trap (FALSE)! CVSS score alone is not enough — asset criticality and exposure context matter.',
    ar: 'فخ! رقم الـ CVSS لوحده مش كفاية، لازم نشوف أهمية السيرفر.',
  },
  {
    word: 'never produces false positives',
    isTrap: true,
    q: 'TF-Q37',
    en: 'Trap (FALSE)! Automated scanners like Nessus can miss issues or raise false positives.',
    ar: 'فخ! مفيش أداة عمرها ما تغلط — لازم مراجعة بشرية.',
  },
  {
    word: 'definitive proof of DDoS',
    isTrap: true,
    q: 'TF-Q41',
    en: 'Trap (FALSE)! A traffic spike is only a clue — always compare against the baseline first.',
    ar: 'فخ! ارتفاع الترافيك مجرد مؤشر، قارنه بالـ baseline الأول.',
  },
  {
    word: 'fully immune online backup',
    isTrap: true,
    q: 'TF-Q48',
    en: 'Trap (FALSE)! Writable online backups can be encrypted too — backups must be offline/immutable.',
    ar: 'فخ! الباك أب لازم يكون Offline أو Immutable ضد الفدية.',
  },
  {
    word: 'automated blocking (IPS)',
    isTrap: false,
    q: 'TF-Q20',
    en: 'Valid Rule (TRUE)! IPS sits inline and can take automated blocking action.',
    ar: 'صح! الـ IPS شغلته فعلاً إنه ياخد أكشن ويمنع الهجوم تلقائي.',
  },
  {
    word: 'written authorization before Nmap',
    isTrap: false,
    q: 'TF-Q38',
    en: 'Valid Rule (TRUE)! Written authorization, defined IP scope, and approved timing are mandatory.',
    ar: 'صح! لازم إذن كتابي ونطاق IP محدد وميعاد متفق عليه قبل الفحص.',
  },
  {
    word: 'C = Connectivity in CIA',
    isTrap: true,
    q: 'TF-Q02',
    en: 'Trap (FALSE)! C stands for Confidentiality, not Connectivity.',
    ar: 'فخ! حرف C معناه السرية (Confidentiality) مش Connectivity.',
  },
];

const LEVEL_LABELS = [
  { value: 1, en: 'Low (1)', ar: 'منخفض (1)' },
  { value: 2, en: 'Medium (2)', ar: 'متوسط (2)' },
  { value: 3, en: 'High (3)', ar: 'عالي (3)' },
];

export function BasmagaLabView({
  language,
  onJumpToQuestion,
  onStartRiskPractice,
}: BasmagaLabViewProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('diagrams');
  const [likelihood, setLikelihood] = useState(3);
  const [impact, setImpact] = useState(2);
  const [flippedCards, setFlippedCards] = useState<Set<string>>(() => new Set());
  const [trapIdx, setTrapIdx] = useState(0);
  const [trapChoice, setTrapChoice] = useState<'trap' | 'true' | null>(null);
  const [trapScore, setTrapScore] = useState(0);

  const toggleMemoryCard = (key: string) => {
    setFlippedCards((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const diagramQuestions = useMemo(
    () => ALL_QUESTIONS.filter((q) => Boolean(q.diagramId)),
    []
  );

  const score = likelihood * impact;
  const band =
    score >= 6
      ? {
          labelEn: 'High Risk (6–9)',
          labelAr: 'خطر عالي (6–9)',
          color: 'text-[#DC2626] dark:text-[#F87171]',
          bg: 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border-[#DC2626]/30',
          adviceEn:
            score === 9
              ? 'Top priority — immediate mitigation (e.g. Case C: L=3, I=3 in Short Q11).'
              : 'Urgent mitigation needed: patching, VLAN segmentation, MFA.',
          adviceAr:
            score === 9
              ? 'أولوية قصوى — لازم تتدخل فوراً وتعالج الثغرة (زي الحالة C في المقالي Q11).'
              : 'محتاج علاج عاجل: تحديثات (Patching)، تقسيم VLANs، وتفعيل MFA.',
        }
      : score >= 3
        ? {
            labelEn: 'Medium Risk (3–4)',
            labelAr: 'خطر متوسط (3–4)',
            color: 'text-amber-700 dark:text-amber-300',
            bg: 'bg-amber-50 dark:bg-amber-950/30 border-amber-500/30',
            adviceEn: 'Monitor and schedule remediation based on asset criticality and exposure.',
            adviceAr: 'تابعه وجدول علاجه حسب أهمية السيرفر ومدى تعرضه للهجوم.',
          }
        : {
            labelEn: 'Low Risk (1–2)',
            labelAr: 'خطر منخفض (1–2)',
            color: 'text-[#059669] dark:text-[#34D399]',
            bg: 'bg-[#ECFDF5] dark:bg-[#064E3B]/25 border-[#059669]/30',
            adviceEn: 'Routine monitoring or formal risk acceptance after documentation.',
            adviceAr: 'مراقبة عادية أو قبول موثّق للخطر (Accept) مع مراجعة دورية.',
          };

  const tabs: { id: LabTab; labelEn: string; labelAr: string; icon: typeof Layers }[] = [
    { id: 'diagrams', labelEn: '6 Diagrams', labelAr: 'الـ 6 رسومات', icon: Grid2x2 },
    { id: 'risk', labelEn: 'Risk Matrix', labelAr: 'حاسبة المخاطر', icon: Calculator },
    { id: 'ports', labelEn: 'Ports & Cards', labelAr: 'بورتات وكروت', icon: Layers },
    { id: 'traps', labelEn: 'Trap Trainer', labelAr: 'مدرّب الفخاخ', icon: Zap },
    { id: 'rescue', labelEn: 'Rescue Sheet', labelAr: 'ورقة الإنقاذ', icon: Sparkles },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 pb-24 lg:pb-16 space-y-8">
      {/* Header with Signature Dark Masthead & Encrypted Tunnel Visual */}
      <div className="masthead-dark relative overflow-hidden rounded-3xl grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full blur-3xl opacity-30"
          style={{ background: 'var(--accent-primary)' }}
        />
        <div className="relative z-10 md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p
              className="text-xs font-semibold tracking-wide"
              style={{ color: 'color-mix(in srgb, var(--accent-secondary) 75%, white)' }}
            >
              Secured Network Final Bank · Interactive Review Tools
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {language === 'ar' ? 'معمل الرسومات والمراجعة السريعة' : 'Visual Lab & Quick Review'}
            </h1>
            {language === 'bilingual' && (
              <p dir="rtl" className="font-arabic text-left text-base font-medium text-slate-200">
                معمل الرسومات والمراجعة السريعة
              </p>
            )}
            <p
              dir={language !== 'en' ? 'rtl' : 'ltr'}
              className={`text-sm text-slate-300 leading-relaxed pt-1 text-left ${
                language !== 'en' ? 'font-arabic' : ''
              }`}
            >
              {language !== 'en'
                ? 'استعرض الـ 6 رسومات الرسمية بحجم كامل، جرّب حاسبة المخاطر L×I، واطبع ورقة الإنقاذ قبل اللجنة.'
                : 'Inspect all 6 labeled exam diagrams, calculate L×I risk bands live, and print the one-minute rescue sheet.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="flex flex-wrap rounded-xl border border-white/15 bg-white/8 backdrop-blur-md p-1 gap-0.5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#071122] shadow-xs'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    } ${language !== 'en' ? 'font-arabic' : ''}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {language !== 'en' ? tab.labelAr : tab.labelEn}
                  </button>
                );
              })}
            </div>

            {activeTab === 'rescue' && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/18 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                {language !== 'en' ? 'طباعة' : 'Print'}
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-5 min-h-[180px] bg-[#060E18] border-t md:border-t-0 md:border-l border-[var(--border-hairline)] overflow-hidden animate-img-sheen no-print">
          <img
            src={labEncryptedTunnelImg}
            alt="Encrypted TLS tunnel deflecting MitM interception attacks between laptop and server"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover animate-ken-burns"
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12, scale: 0.992 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.995 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
      {/* Tab 1: 6 Official Diagrams */}
      {activeTab === 'diagrams' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {diagramQuestions.map((q) => {
            if (!q.diagramId) return null;
            return (
              <div
                key={q.id}
                className="clean-card rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="font-mono-num text-xs font-semibold text-brand">
                      {q.id} · {q.sourceLabel}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {q.questionEn}
                    </h2>
                    {language !== 'en' && (
                      <p dir="rtl" className="font-arabic text-left text-xs text-slate-500 dark:text-slate-400">
                        {q.questionAr}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToQuestion(q.id)}
                    aria-label={`Open ${q.id} in Study Mode`}
                    title={language !== 'en' ? 'افتح السؤال في المذاكرة' : 'Open question in Study Mode'}
                    className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--text-muted)] hover:text-brand hover:border-[var(--border-strong)] transition-colors shrink-0 cursor-pointer"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-4 sm:p-5 bg-[var(--bg-subtle)]/25">
                  <DiagramRenderer diagramId={q.diagramId} language={language} allowControls={true} />
                </div>

                <div className="p-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  {q.memoryHookAr && language !== 'en' && (
                    <div
                      dir="rtl"
                      className="font-arabic text-right text-xs text-slate-700 dark:text-slate-200 bg-brand-soft border border-[var(--accent-primary)]/20 rounded-xl px-3.5 py-2.5"
                    >
                      <strong className="text-brand ml-1.5">ارسمها إزاي:</strong>
                      {q.memoryHookAr}
                    </div>
                  )}
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onJumpToQuestion(q.id)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand-soft/60 transition-colors cursor-pointer"
                    >
                      {language !== 'en' ? 'افتح السؤال في المذاكرة' : 'Open full question'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Interactive Risk Matrix Calculator */}
      {activeTab === 'risk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 clean-card rounded-2xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Qualitative Risk Matrix (Score = L × I)
              </h2>
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs sm:text-sm text-slate-600 dark:text-slate-400 text-left ${
                  language !== 'en' ? 'font-arabic' : ''
                }`}
              >
                {language !== 'en'
                  ? 'دوس على أي خانة في الجدول عشان تحسب الدرجة وتشوف مستوى الخطر على طول.'
                  : 'Click any cell to compute the risk score and remediation priority.'}
              </p>
            </div>

            <div className="overflow-x-auto p-1.5 -m-1.5">
              <div className="min-w-[340px] grid grid-cols-4 gap-2.5 text-center">
                <div className="flex items-end justify-center pb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  L \ I
                </div>
                {LEVEL_LABELS.map((col) => (
                  <div
                    key={col.value}
                    className="pb-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <div>Impact {col.value}</div>
                    {language !== 'en' && (
                      <div className="font-arabic text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        {col.ar}
                      </div>
                    )}
                  </div>
                ))}

                {[3, 2, 1].map((lVal) => (
                  <div key={lVal} className="contents">
                    <div className="flex flex-col items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 pr-1">
                      <span>L = {lVal}</span>
                      {language !== 'en' && (
                        <span className="font-arabic text-[10px] font-normal text-slate-500 dark:text-slate-400">
                          {LEVEL_LABELS.find((x) => x.value === lVal)?.ar.split(' ')[0]}
                        </span>
                      )}
                    </div>
                    {[1, 2, 3].map((iVal) => {
                      const cellScore = lVal * iVal;
                      const selected = likelihood === lVal && impact === iVal;
                      const tone =
                        cellScore >= 6
                          ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#DC2626] dark:text-[#FCA5A5] border-[#DC2626]/25'
                          : cellScore >= 3
                            ? 'bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-500/25'
                            : 'bg-[#ECFDF5] dark:bg-[#064E3B]/30 text-[#059669] dark:text-[#6EE7B7] border-[#059669]/25';
                      return (
                        <button
                          key={`${lVal}-${iVal}`}
                          type="button"
                          onClick={() => {
                            setLikelihood(lVal);
                            setImpact(iVal);
                          }}
                          className={`rounded-xl border py-5 px-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${tone} ${
                            selected
                              ? 'ring-2 ring-[var(--accent-primary)] scale-[1.03] shadow-sm'
                              : 'hover:scale-[1.02]'
                          }`}
                        >
                          <span className="font-mono-num text-2xl font-extrabold">{cellScore}</span>
                          <span className="text-[11px] opacity-80 font-mono-num">
                            {lVal} × {iVal}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className={`clean-card rounded-2xl p-6 space-y-4 border ${band.bg}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 font-mono-num">
                  L={likelihood} × I={impact}
                </span>
                <ShieldAlert className={`h-5 w-5 ${band.color}`} />
              </div>

              <div>
                <div className={`font-mono-num text-5xl font-extrabold ${band.color}`}>
                  {score}
                </div>
                <div className={`text-sm font-bold mt-1 ${band.color}`}>
                  {band.labelEn}
                  {language !== 'en' && ` · ${band.labelAr}`}
                </div>
              </div>

              <BilingualText
                language={language}
                en={band.adviceEn}
                ar={band.adviceAr}
                className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
                arClassName="text-sm text-slate-700 dark:text-slate-200"
              />
            </div>

            <div className="clean-card rounded-2xl p-5 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {language !== 'en' ? 'الأسئلة المرتبطة بالجدول في الامتحان' : 'Related Exam Questions'}
              </div>
              <div className="space-y-2">
                {[
                  { id: 'TF-Q28', label: 'TF-Q28 · Medium × High = 6' },
                  { id: 'MCQ-Q45', label: 'MCQ-Q45 · L=3, I=3 → Score 9' },
                  { id: 'SA-Q11', label: 'SA-Q11 · Calculate Cases A, B & C' },
                ].map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => onJumpToQuestion(ref.id)}
                    className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[var(--accent-primary)]/45 hover:text-brand transition-colors cursor-pointer"
                  >
                    <span className="font-mono-num">{ref.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onStartRiskPractice}
                className="w-full rounded-xl btn-brand py-2.5 text-xs font-semibold text-[var(--accent-on)] transition-colors cursor-pointer"
              >
                {language !== 'en' ? 'اختبر نفسك في شابتر المخاطر والأدوات' : 'Practice Chapter 3 (Scanning & Risk)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Ports, Spoofing & Quick-Flip Memory Cards */}
      {activeTab === 'ports' && (
        <div className="space-y-4">
          <p
            dir={language !== 'en' ? 'rtl' : 'ltr'}
            className={`text-sm text-[var(--text-secondary)] ${language !== 'en' ? 'font-arabic text-right' : ''}`}
          >
            {language !== 'en'
              ? 'اضغط على أي كارت عشان تقلبه وتراجع أهم البورتات والفروقات السريعة في الامتحان.'
              : 'Click any card to flip and review high-frequency exam ports, spoofing types, and hierarchy rules.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MEMORY_CARDS.map((card) => {
              const flipped = flippedCards.has(card.groupEn);
              return (
                <button
                  key={card.groupEn}
                  type="button"
                  onClick={() => toggleMemoryCard(card.groupEn)}
                  className={`clean-card clean-card-hover rounded-2xl p-5 text-left min-h-[155px] flex flex-col justify-between gap-3 cursor-pointer ${
                    flipped ? 'border-[var(--accent-primary)] bg-brand-soft' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-bold text-brand">
                      {language !== 'en' ? card.groupAr : card.groupEn}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {flipped
                        ? language !== 'en' ? 'إرجاع' : 'Flip back'
                        : language !== 'en' ? 'اضغط للتفاصيل' : 'Tap to reveal'}
                    </span>
                  </div>
                  {!flipped ? (
                    <div className="space-y-1">
                      <div className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                        {card.frontEn}
                      </div>
                      {language !== 'en' && (
                        <div dir="rtl" className="font-arabic text-xs text-[var(--text-secondary)]">
                          {card.frontAr}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] leading-relaxed">
                        {card.backEn}
                      </div>
                      {language !== 'en' && (
                        <div dir="rtl" className="font-arabic text-xs text-brand font-semibold leading-relaxed">
                          {card.backAr}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Interactive Basmaga Trap-Word Spotter Drill */}
      {activeTab === 'traps' && (() => {
        const current = TRAP_DRILL_ITEMS[trapIdx % TRAP_DRILL_ITEMS.length];
        const answered = trapChoice !== null;
        const isCorrect =
          answered && ((trapChoice === 'trap' && current.isTrap) || (trapChoice === 'true' && !current.isTrap));
        return (
          <div className="max-w-2xl mx-auto clean-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono-num font-bold text-brand">
                Card {(trapIdx % TRAP_DRILL_ITEMS.length) + 1} / {TRAP_DRILL_ITEMS.length} · {current.q}
              </span>
              <div className="flex items-center gap-3">
                <span className="font-mono-num font-bold text-teal-brand">
                  Score: {trapScore}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTrapIdx(0);
                    setTrapChoice(null);
                    setTrapScore(0);
                  }}
                  className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-6 text-center space-y-2">
              <p
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`text-xs text-[var(--text-muted)] ${language !== 'en' ? 'font-arabic' : ''}`}
              >
                {language !== 'en'
                  ? 'أول ما تشوف التعبير ده في صح/غلط — ده فخ (FALSE) ولا معلومة صح (TRUE)؟'
                  : 'In Secured Network Final Bank True/False, is this phrase a FALSE trap or a TRUE rule?'}
              </p>
              <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
                “{current.word}”
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setTrapChoice('trap');
                  if (current.isTrap) setTrapScore((s) => s + 1);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#C92A3E]/40 bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 py-3.5 px-4 text-sm font-bold text-[#B42336] dark:text-[#FB7185] hover:border-[#C92A3E] transition-all cursor-pointer disabled:opacity-75"
              >
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'فخ' : 'Trap'}
                </span>
                <span dir="ltr" className="font-mono-num text-xs opacity-90">
                  (FALSE)
                </span>
              </button>
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setTrapChoice('true');
                  if (!current.isTrap) setTrapScore((s) => s + 1);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#0B8A55]/40 bg-[#ECFDF5] dark:bg-[#064E3B]/25 py-3.5 px-4 text-sm font-bold text-[#0B8A55] dark:text-[#34D399] hover:border-[#0B8A55] transition-all cursor-pointer disabled:opacity-75"
              >
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en' ? 'قاعدة صح' : 'Valid Rule'}
                </span>
                <span dir="ltr" className="font-mono-num text-xs opacity-90">
                  (TRUE)
                </span>
              </button>
            </div>

            {answered && (
              <div className="space-y-4 pt-2 border-t border-[var(--border-hairline)]">
                <div
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`${language !== 'en' ? 'font-arabic text-right' : 'text-left'} rounded-xl px-4 py-3 text-sm font-semibold ${
                    isCorrect
                      ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/30 text-[#0B8A55] dark:text-[#6EE7B7]'
                      : 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B42336] dark:text-[#FCA5A5]'
                  }`}
                >
                  {language !== 'en' ? (
                    <>
                      {isCorrect ? 'صح عليك! ' : 'خلي بالك! '}
                      {current.ar}
                    </>
                  ) : (
                    <>
                      {isCorrect ? 'Spot on! ' : 'Watch out! '}
                      {current.en}
                    </>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setTrapIdx((i) => i + 1);
                      setTrapChoice(null);
                    }}
                    className="rounded-xl btn-brand px-5 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {language !== 'en' ? 'اللي بعده ←' : 'Next Phrase →'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Tab 5: Printable One-Minute Rescue Sheet */}
      {activeTab === 'rescue' && (
        <div className="space-y-6">
          {/* Quick Facts Table */}
          <div className="clean-card rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                One-Minute Rescue Sheet
              </h2>
              {language !== 'en' && (
                <p dir="rtl" className="font-arabic text-left text-sm text-slate-600 dark:text-slate-400">
                  ورقة الإنقاذ — دقيقة واحدة قبل اللجنة
                </p>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {CHEAT_SHEET_SUMMARY.quickFacts.map((fact) => (
                <div
                  key={fact.labelEn}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start"
                >
                  <div className="sm:col-span-4">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {fact.labelEn}
                    </div>
                    {language !== 'en' && (
                      <div dir="rtl" className="font-arabic text-left text-xs text-brand">
                        {fact.labelAr}
                      </div>
                    )}
                  </div>
                  <div className="sm:col-span-8 text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                    {fact.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* T/F Trap Words & Swaps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {CHEAT_SHEET_SUMMARY.tfRules.map((rule) => (
              <div key={rule.ruleEn} className="clean-card rounded-2xl p-6 space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <CheckCircle2 className="h-4 w-4 text-brand shrink-0" />
                    <span>{rule.ruleEn}</span>
                  </div>
                  {language !== 'en' && (
                    <p dir="rtl" className="font-arabic text-left text-xs text-slate-600 dark:text-slate-400">
                      {rule.ruleAr}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  {rule.items.map((item) => (
                    <div
                      key={item.word}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono-num font-bold text-[#DC2626] dark:text-[#F87171]">
                          {item.word}
                        </span>
                        <span className="font-mono-num text-slate-500 dark:text-slate-400">
                          {item.q}
                        </span>
                      </div>
                      {language !== 'en' && (
                        <p dir="rtl" className="font-arabic text-right text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {item.fixAr}
                        </p>
                      )}
                      {language === 'en' && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Flagged trap / swap reference in source review ({item.q}).
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
