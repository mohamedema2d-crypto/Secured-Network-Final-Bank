import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Maximize2, X } from 'lucide-react';
import type { DiagramId, LanguageMode } from '../types';

interface DiagramRendererProps {
  diagramId: DiagramId;
  language: LanguageMode;
  compact?: boolean;
  allowControls?: boolean;
}

const DIAGRAM_META: Record<
  DiagramId,
  {
    qCode: string;
    titleEn: string;
    titleAr: string;
    drawHintEn: string;
    drawHintAr: string;
  }
> = {
  'cia-triad': {
    qCode: 'Short Q2',
    titleEn: 'The CIA Triad — Core Pillars of Network Security',
    titleAr: 'مثلث الحماية — التلات أركان الأساسية لأمن الشبكات',
    drawHintEn:
      'Draw a triangle with Data & Network Security in the center, Confidentiality on top, Integrity bottom-left, and Availability bottom-right.',
    drawHintAr:
      'ارسم مثلث في نصه Data & Network Security، فوق Confidentiality، تحت شمال Integrity، وتحت يمين Availability.',
  },
  'mitm-flow': {
    qCode: 'Short Q6',
    titleEn: 'Man-in-the-Middle (MitM) Conceptual Flow',
    titleAr: 'مسار الاتصال في هجوم الرجل في المنتصف (MitM)',
    drawHintEn:
      'Draw Client ↔ Attacker (MitM) ↔ Server across the top, then a Defense / Protection bar underneath with HTTPS/TLS, Certificate Validation, Secure Wi-Fi, and ARP Monitoring.',
    drawHintAr:
      'ارسم 3 مربعات جنب بعض: Client ↔ Attacker (MitM) ↔ Server، وتحتهم شريط الحماية (HTTPS/TLS + Certificate Validation + Secure Wi-Fi + ARP Monitoring).',
  },
  'risk-workflow': {
    qCode: 'Short Q12',
    titleEn: '6-Step Practical Risk Assessment Workflow',
    titleAr: 'دورة العمل العملية لتقييم المخاطر (6 خطوات)',
    drawHintEn:
      'Draw 6 ordered boxes in 2 rows of 3, ending with the 4 continuous risk responses: Mitigate, Avoid, Transfer / Share, Formally Accept.',
    drawHintAr:
      'ارسم 6 خطوات بالترتيب في صفين (كل صف 3): أصول → تهديدات → ضعف → احتمالية → أثر → تقييم وعلاج وتوثيق وإعادة فحص.',
  },
  'physical-zones': {
    qCode: 'Short Q15',
    titleEn: 'Three Physical Security Zones',
    titleAr: 'المناطق الأمنية الفيزيائية الثلاث',
    drawHintEn:
      'Draw 3 nested rectangles from outer Public lobby to middle Controlled offices/labs to inner Restricted Data Center / Server Room.',
    drawHintAr:
      'ارسم 3 مستطيلات جوه بعض: بره Zone 1 Public (اللوبي)، جواه Zone 2 Controlled (المكاتب والمعامل)، وجوه خالص Zone 3 Restricted (غرفة السيرفرات).',
  },
  'doc-hierarchy': {
    qCode: 'Short Q16',
    titleEn: 'Administrative Document Hierarchy Pyramid',
    titleAr: 'هرم تسلسل الوثائق الإدارية',
    drawHintEn:
      'Draw a 4-tier pyramid from narrowest top to widest base: 1. Policy → 2. Standard → 3. Procedure → 4. Guideline.',
    drawHintAr:
      'ارسم هرم من 4 أدوار من فوق لتحت: Policy (نية الإدارة) → Standard (إلزامي) → Procedure (خطوات) → Guideline (نصيحة).',
  },
  'segmented-network': {
    qCode: 'Short Q18',
    titleEn: 'Segmented Network Architecture',
    titleAr: 'معمارية الشبكة المقسمة (DMZ و VLANs)',
    drawHintEn:
      'Flow left to right: Internet → Edge Router → Next-Gen Firewall (with DMZ below) → Core Switch (+ NAC, SIEM below) → 4 Internal VLANs + Offline Immutable Backup.',
    drawHintAr:
      'من الشمال لليمين: Internet → Edge Router → Next-Gen Firewall (تحته DMZ) → Core Switch (تحته SIEM) → 4 VLANs داخلية ونسخة باك أب معزولة.',
  },
};

export function DiagramGraphic({
  diagramId,
  language,
  masked,
  idPrefix,
  compact = false,
}: {
  diagramId: DiagramId;
  language: LanguageMode;
  masked: boolean;
  idPrefix: string;
  compact?: boolean;
}) {
  const showAr = language !== 'en';
  const blurClass = masked ? 'blur-[6px] select-none transition-[filter] duration-200' : 'transition-[filter] duration-200';
  const arrowId = `${idPrefix}-arrow`;
  const arrowRedId = `${idPrefix}-arrow-red`;

  if (diagramId === 'cia-triad') {
    return (
      <svg
        viewBox="0 0 640 340"
        className={compact ? 'w-full h-full block' : 'w-full h-auto block'}
        role="img"
        aria-label="CIA Triad diagram showing Confidentiality, Integrity, and Availability around Data and Network Security"
      >
        <defs>
          <linearGradient id={`${idPrefix}-cia-top`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0E5A8A" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-cia-int`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-cia-ava`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C96F11" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-cia-core`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0A192F" />
            <stop offset="100%" stopColor="#132A46" />
          </linearGradient>
        </defs>

        {/* Subtle triangular halo */}
        <polygon
          points="320,66 122,268 518,268"
          className="fill-[#0E5A8A]/[0.04] dark:fill-[#22D3EE]/[0.05] stroke-[#94A3B8]/60 dark:stroke-[#38BDF8]/35"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        {/* Crisp main triangle */}
        <polygon
          points="320,76 138,262 502,262"
          fill="none"
          className="stroke-[#0E5A8A]/70 dark:stroke-[#22D3EE]/70"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Connector vertices */}
        <circle cx="320" cy="76" r="5" className="fill-[#0E5A8A] dark:fill-[#22D3EE]" />
        <circle cx="138" cy="262" r="5" className="fill-[#0F766E] dark:fill-[#2DD4BF]" />
        <circle cx="502" cy="262" r="5" className="fill-[#C96F11] dark:fill-[#FBBF24]" />

        {/* Center Core Node */}
        <circle
          cx="320"
          cy="198"
          r="52"
          fill={`url(#${idPrefix}-cia-core)`}
          className="stroke-[#0E5A8A] dark:stroke-[#22D3EE]"
          strokeWidth="2.5"
        />
        <circle
          cx="320"
          cy="198"
          r="46"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
        <text x="320" y="191" textAnchor="middle" className="fill-white text-[12px] font-bold tracking-wide">
          DATA &amp;
        </text>
        <text x="320" y="206" textAnchor="middle" className="fill-white text-[12px] font-bold tracking-wide">
          NETWORK
        </text>
        <text x="320" y="222" textAnchor="middle" className="fill-[#67E8F9] text-[9.5px] font-semibold tracking-widest">
          SECURITY
        </text>

        {/* Confidentiality (Top) */}
        <g>
          <rect x="176" y="14" width="288" height="66" rx="14" fill={`url(#${idPrefix}-cia-top)`} />
          <g className={blurClass}>
            <text x="320" y="36" textAnchor="middle" className="fill-white text-[13px] font-bold tracking-wide">
              CONFIDENTIALITY
            </text>
            <text x="320" y="53" textAnchor="middle" className="fill-blue-100 text-[10px] font-medium">
              Prevent unauthorized disclosure
            </text>
            <text x="320" y="68" textAnchor="middle" className="fill-cyan-100/90 text-[9.5px]">
              (Encryption, MFA, Access Control)
            </text>
          </g>
        </g>

        {/* Integrity (Bottom Left) */}
        <g>
          <rect x="18" y="250" width="256" height="66" rx="14" fill={`url(#${idPrefix}-cia-int)`} />
          <g className={blurClass}>
            <text x="146" y="272" textAnchor="middle" className="fill-white text-[13px] font-bold tracking-wide">
              INTEGRITY
            </text>
            <text x="146" y="289" textAnchor="middle" className="fill-teal-50 text-[10px] font-medium">
              Prevent unauthorized alteration
            </text>
            <text x="146" y="304" textAnchor="middle" className="fill-teal-100/90 text-[9.5px]">
              (Hashing, Checksums, Controls)
            </text>
          </g>
        </g>

        {/* Availability (Bottom Right) */}
        <g>
          <rect x="366" y="250" width="256" height="66" rx="14" fill={`url(#${idPrefix}-cia-ava)`} />
          <g className={blurClass}>
            <text x="494" y="272" textAnchor="middle" className="fill-white text-[13px] font-bold tracking-wide">
              AVAILABILITY
            </text>
            <text x="494" y="289" textAnchor="middle" className="fill-amber-50 text-[10px] font-medium">
              Keep services accessible
            </text>
            <text x="494" y="304" textAnchor="middle" className="fill-amber-100/90 text-[9.5px]">
              (Backups, Redundancy, DDoS Defense)
            </text>
          </g>
        </g>

        {showAr && !masked && (
          <>
            <text x="320" y="114" textAnchor="middle" className="fill-[#0E5A8A] dark:fill-[#67E8F9] text-[11px] font-semibold">
              السرية
            </text>
            <text x="146" y="332" textAnchor="middle" className="fill-[#0F766E] dark:fill-[#2DD4BF] text-[11px] font-semibold">
              السلامة والنزاهة
            </text>
            <text x="494" y="332" textAnchor="middle" className="fill-[#C96F11] dark:fill-[#FBBF24] text-[11px] font-semibold">
              الإتاحة والتوفر
            </text>
          </>
        )}
      </svg>
    );
  }

  if (diagramId === 'mitm-flow') {
    return (
      <svg
        viewBox="0 0 680 215"
        className={compact ? 'w-full h-full block' : 'w-full h-auto block'}
        role="img"
        aria-label="Man-in-the-Middle diagram showing Client communicating through an Attacker to Server with defense controls below"
      >
        <defs>
          <marker id={arrowRedId} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#DC2626" />
          </marker>
          <marker id={`${arrowRedId}-rev`} markerWidth="8" markerHeight="8" refX="1" refY="4" orient="auto">
            <path d="M8,1 L1,4 L8,7 Z" fill="#DC2626" />
          </marker>
        </defs>

        {/* Connection lines (intercepted path) */}
        <line
          x1="194"
          y1="62"
          x2="240"
          y2="62"
          stroke="#DC2626"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          markerStart={`url(#${arrowRedId}-rev)`}
          markerEnd={`url(#${arrowRedId})`}
        />
        <line
          x1="440"
          y1="62"
          x2="486"
          y2="62"
          stroke="#DC2626"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          markerStart={`url(#${arrowRedId}-rev)`}
          markerEnd={`url(#${arrowRedId})`}
        />

        {/* Client Node */}
        <rect
          x="18"
          y="24"
          width="174"
          height="76"
          rx="14"
          className="fill-[#EBF5FF] dark:fill-[#0F2942] stroke-[#2563EB] dark:stroke-[#60A5FA]"
          strokeWidth="2"
        />
        <g className={blurClass}>
          <text x="105" y="54" textAnchor="middle" className="fill-[#1E3A8A] dark:fill-[#DBEAFE] text-[13.5px] font-bold tracking-wide">
            CLIENT
          </text>
          <text x="105" y="74" textAnchor="middle" className="fill-[#1D4ED8] dark:fill-[#93C5FD] text-[10.5px] font-medium">
            Authorized User
          </text>
          {showAr && (
            <text x="105" y="90" textAnchor="middle" className="fill-[#2563EB]/80 dark:fill-[#BFDBFE]/80 text-[9.5px]">
              المستخدم المصرح له
            </text>
          )}
        </g>

        {/* Attacker Node */}
        <rect
          x="242"
          y="16"
          width="196"
          height="92"
          rx="14"
          className="fill-[#FEF2F2] dark:fill-[#3B1219] stroke-[#DC2626] dark:stroke-[#FB7185]"
          strokeWidth="2.2"
        />
        <g className={blurClass}>
          <text x="340" y="42" textAnchor="middle" className="fill-[#991B1B] dark:fill-[#FECACA] text-[9.5px] font-bold tracking-wider">
            INTERCEPTED PATH
          </text>
          <text x="340" y="64" textAnchor="middle" className="fill-[#7F1D1D] dark:fill-white text-[13.5px] font-bold">
            ATTACKER (MitM)
          </text>
          <text x="340" y="83" textAnchor="middle" className="fill-[#B91C1C] dark:fill-[#FCA5A5] text-[10.5px] font-medium">
            Intercepts, Reads, or Alters
          </text>
          {showAr && (
            <text x="340" y="99" textAnchor="middle" className="fill-[#B91C1C]/85 dark:fill-[#FECDD3]/85 text-[9.5px]">
              يتجسس أو يقرأ أو يعدّل البيانات
            </text>
          )}
        </g>

        {/* Server Node */}
        <rect
          x="488"
          y="24"
          width="174"
          height="76"
          rx="14"
          className="fill-[#ECFDF5] dark:fill-[#0B2E26] stroke-[#059669] dark:stroke-[#34D399]"
          strokeWidth="2"
        />
        <g className={blurClass}>
          <text x="575" y="54" textAnchor="middle" className="fill-[#064E3B] dark:fill-[#D1FAE5] text-[13.5px] font-bold tracking-wide">
            SERVER
          </text>
          <text x="575" y="74" textAnchor="middle" className="fill-[#047857] dark:fill-[#6EE7B7] text-[10.5px] font-medium">
            Protected Resource
          </text>
          {showAr && (
            <text x="575" y="90" textAnchor="middle" className="fill-[#047857]/80 dark:fill-[#A7F3D0]/80 text-[9.5px]">
              السيرفر / المورد المحمي
            </text>
          )}
        </g>

        {/* Shield connector line */}
        <line x1="340" y1="108" x2="340" y2="128" className="stroke-[#0D9488] dark:stroke-[#2DD4BF]" strokeWidth="1.5" strokeDasharray="3 3" />

        {/* Defense / Protection Bar */}
        <rect
          x="42"
          y="130"
          width="596"
          height="68"
          rx="14"
          className="fill-[#E6F7F6] dark:fill-[#0B2F37] stroke-[#0D9488] dark:stroke-[#22D3EE]"
          strokeWidth="1.8"
        />
        <g className={blurClass}>
          <text x="340" y="152" textAnchor="middle" className="fill-[#0F766E] dark:fill-[#67E8F9] text-[11px] font-bold tracking-wider">
            DEFENSE / PROTECTION
          </text>
          <text x="340" y="172" textAnchor="middle" className="fill-[#0F172A] dark:fill-[#E2E8F0] text-[10.5px] font-semibold">
            Authenticated Encryption (HTTPS / TLS)  ·  Certificate Validation  ·  Secure Wi-Fi  ·  ARP Monitoring
          </text>
          {showAr && (
            <text x="340" y="188" textAnchor="middle" className="fill-[#0F766E] dark:fill-[#99F6E4] text-[9.5px]">
              تشفير موثّق + التحقق من الشهادات + واي فاي آمن + مراقبة ARP
            </text>
          )}
        </g>
      </svg>
    );
  }

  if (diagramId === 'risk-workflow') {
    const steps = [
      { n: '1', en: 'Identify Assets & Owners', ar: 'تحديد الأصول ومالكيها', stroke: '#0E5A8A', bg: 'bg-[#E4F1F8]/70 dark:bg-[#0E2E47]/60' },
      { n: '2', en: 'Identify Threat Events', ar: 'تحديد أحداث التهديد', stroke: '#2563EB', bg: 'bg-[#EFF6FF]/90 dark:bg-[#102647]/60' },
      { n: '3', en: 'Find Weaknesses & Exposure', ar: 'نقاط الضعف والتعرض', stroke: '#0D9488', bg: 'bg-[#E6F7F6]/90 dark:bg-[#0A2F33]/60' },
      { n: '4', en: 'Estimate Likelihood', ar: 'تقدير الاحتمالية (L)', stroke: '#C96F11', bg: 'bg-[#FEF3E6]/90 dark:bg-[#36230F]/60' },
      { n: '5', en: 'Estimate Impact', ar: 'تقدير الأثر (I)', stroke: '#DC2626', bg: 'bg-[#FEF2F2]/90 dark:bg-[#38141A]/60' },
      { n: '6', en: 'Rate, Treat, Document & Reassess', ar: 'التقييم والمعالجة والتوثيق', stroke: '#0B8A55', bg: 'bg-[#ECFDF5]/90 dark:bg-[#0A2D21]/60' },
    ];
    return (
      <div className="space-y-3.5 max-w-[660px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {steps.map((s) => (
            <div
              key={s.n}
              className={`rounded-xl border border-[var(--border-hairline)] ${s.bg} p-3 flex flex-col justify-between gap-1.5`}
              style={{ borderTopWidth: '3px', borderTopColor: s.stroke }}
            >
              <div className="flex items-start gap-2">
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-md font-mono-num text-[11px] font-bold text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: s.stroke }}
                >
                  {s.n}
                </span>
                <span className={`text-xs font-bold text-[var(--text-primary)] leading-snug ${blurClass}`}>
                  {s.en}
                </span>
              </div>
              {showAr && (
                <div
                  dir="rtl"
                  className={`font-arabic text-right text-[11px] text-[var(--text-secondary)] ${blurClass}`}
                >
                  {s.ar}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
          <span className="font-bold text-brand">Risk Responses:</span>
          <span className={`font-semibold text-[var(--text-primary)] ${blurClass}`}>Mitigate</span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold text-[var(--text-primary)] ${blurClass}`}>Avoid</span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold text-[var(--text-primary)] ${blurClass}`}>Transfer / Share</span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold text-[var(--text-primary)] ${blurClass}`}>Formally Accept</span>
          {showAr && (
            <span dir="rtl" className="w-full text-center font-arabic text-[11px] text-[var(--text-muted)]">
              دورة مستمرة: تخفيف · تجنّب · نقل/مشاركة · قبول موثّق للخطر
            </span>
          )}
        </div>
      </div>
    );
  }

  if (diagramId === 'physical-zones') {
    return (
      <div className="max-w-[660px] mx-auto">
        <div className="rounded-2xl border-2 border-slate-400/80 dark:border-slate-500/80 bg-slate-100/90 dark:bg-slate-800/75 p-4 sm:p-5 text-center space-y-3">
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] tracking-wide">
              ZONE 1: PUBLIC <span className="font-medium text-[var(--text-secondary)]">(Building Lobby / Reception)</span>
            </div>
            <div className={`text-[11px] font-medium text-[var(--text-secondary)] ${blurClass}`}>
              Guard · CCTV · Visitor Sign-In
            </div>
            {showAr && (
              <div dir="rtl" className={`font-arabic text-[11px] text-[var(--text-muted)] ${blurClass}`}>
                منطقة عامة (اللوبي والاستقبال) — حارس أمن + كاميرات + تسجيل زوار
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-[#0E5A8A] dark:border-[#38BDF8] bg-[#E4F1F8]/90 dark:bg-[#0D2B47]/85 p-4 sm:p-5 space-y-3">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-[#0A3A5C] dark:text-[#BAE6FD] tracking-wide">
                ZONE 2: CONTROLLED <span className="font-medium opacity-85">(Staff Offices / Computer Labs)</span>
              </div>
              <div className={`text-[11px] font-medium text-[#0E5A8A] dark:text-[#7DD3FC] ${blurClass}`}>
                Badge Reader · Turnstile · Escort
              </div>
              {showAr && (
                <div dir="rtl" className={`font-arabic text-[11px] text-[#0E5A8A]/90 dark:text-[#BAE6FD]/85 ${blurClass}`}>
                  منطقة محكومة (المكاتب والمعامل) — كارت دخول + بوابة دوارة + مرافقة
                </div>
              )}
            </div>

            <div className="rounded-2xl border-2 border-[#C96F11] dark:border-[#FBBF24] bg-[#0A192F] dark:bg-[#050C18] p-4 sm:p-5 text-white space-y-1">
              <div className="text-xs sm:text-sm font-extrabold text-[#FBBF24] tracking-wide">
                ZONE 3: RESTRICTED <span className="font-medium text-amber-100/90">(Data Center / Server Room)</span>
              </div>
              <div className={`text-[11px] text-slate-200 font-medium leading-relaxed ${blurClass}`}>
                Mantrap · Locked Racks · Biometrics · Fire Suppression · UPS · HVAC · Door Alarm
              </div>
              {showAr && (
                <div dir="rtl" className={`font-arabic text-[11px] text-amber-200/90 pt-0.5 ${blurClass}`}>
                  منطقة محظورة تماماً (غرفة السيرفرات) — مانتراب + أقفال + بصمة + إطفاء حريق + UPS + تكييف + إنذار
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (diagramId === 'doc-hierarchy') {
    const tiers = [
      {
        num: '1',
        title: 'POLICY',
        desc: 'Management intent (What & why)',
        ar: 'السياسة — نية الإدارة (إيه وليه)',
        width: 'w-full sm:w-[60%]',
        gradient: 'from-[#0B2D48] to-[#0E4A73]',
      },
      {
        num: '2',
        title: 'STANDARD',
        desc: 'Mandatory minimum requirements',
        ar: 'المعيار — الحد الأدنى الإلزامي',
        width: 'w-full sm:w-[73%]',
        gradient: 'from-[#0E5A8A] to-[#0284C7]',
      },
      {
        num: '3',
        title: 'PROCEDURE',
        desc: 'Step-by-step instructions',
        ar: 'الإجراء — خطوات التنفيذ بالتفصيل',
        width: 'w-full sm:w-[86%]',
        gradient: 'from-[#0F766E] to-[#0D9488]',
      },
      {
        num: '4',
        title: 'GUIDELINE',
        desc: 'Recommended good practice',
        ar: 'الدليل الإرشادي — نصائح وممارسات مستحبة',
        width: 'w-full',
        gradient: 'from-[#C96F11] to-[#EA580C]',
      },
    ];
    return (
      <div className="max-w-[620px] mx-auto flex flex-col items-center gap-2.5 py-2">
        {tiers.map((t) => (
          <div
            key={t.num}
            className={`${t.width} rounded-xl bg-gradient-to-r ${t.gradient} text-white px-4 py-3 text-center shadow-sm transition-transform duration-200 hover:scale-[1.015]`}
          >
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs sm:text-[13px] font-bold">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/20 font-mono-num text-[11px]">
                {t.num}
              </span>
              <span className="tracking-wide">{t.title}</span>
              <span className="opacity-65">—</span>
              <span className={`font-medium text-white/95 ${blurClass}`}>{t.desc}</span>
            </div>
            {showAr && (
              <div dir="rtl" className={`font-arabic text-[11px] text-white/90 mt-1 ${blurClass}`}>
                {t.ar}
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center justify-between w-full pt-1 text-[11px] text-[var(--text-muted)] px-1">
          <span>↑ {showAr ? 'أعلى (استراتيجي)' : 'Highest (Strategic)'}</span>
          <span>↓ {showAr ? 'أدنى (عملي وإرشادي)' : 'Lowest (Practical)'}</span>
        </div>
      </div>
    );
  }

  // segmented-network (Q18)
  return (
    <div className={compact ? 'w-full h-full flex items-center justify-center' : 'overflow-x-auto pb-1'}>
      <svg
        viewBox="0 0 800 305"
        className={compact ? 'w-full max-h-full h-auto block' : 'w-full min-w-[540px] h-auto block'}
        role="img"
        aria-label="Segmented Network Architecture from Internet to Edge Router, Next-Gen Firewall with DMZ, Core Switch with SIEM and Isolated Backup, and Internal VLANs"
      >
        <defs>
          <marker id={arrowId} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <path d="M0,0.8 L6,3.5 L0,6.2 Z" className="fill-slate-500 dark:fill-[#67E8F9]" />
          </marker>
          <marker id={`${arrowId}-rev`} markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto">
            <path d="M7,0.8 L1,3.5 L7,6.2 Z" className="fill-slate-500 dark:fill-[#67E8F9]" />
          </marker>
        </defs>

        {/* Internal VLANs outer dashed frame */}
        <rect
          x="600"
          y="14"
          width="186"
          height="186"
          rx="14"
          className="fill-[#0E5A8A]/[0.05] dark:fill-[#22D3EE]/[0.05] stroke-[#0E5A8A] dark:stroke-[#22D3EE]"
          strokeWidth="1.8"
          strokeDasharray="6 4"
        />
        <text x="693" y="34" textAnchor="middle" className="fill-[#0E5A8A] dark:fill-[#67E8F9] text-[10.5px] font-bold tracking-wider">
          INTERNAL VLANs
        </text>

        {/* Connections */}
        <g className="stroke-slate-500 dark:stroke-[#67E8F9]/80" strokeWidth="1.9">
          <line x1="112" y1="112" x2="136" y2="112" markerStart={`url(#${arrowId}-rev)`} markerEnd={`url(#${arrowId})`} />
          <line x1="244" y1="112" x2="268" y2="112" markerStart={`url(#${arrowId}-rev)`} markerEnd={`url(#${arrowId})`} />
          <line x1="412" y1="112" x2="438" y2="112" markerStart={`url(#${arrowId}-rev)`} markerEnd={`url(#${arrowId})`} />
          {/* Core Switch -> VLANs */}
          <line x1="566" y1="112" x2="612" y2="62" markerEnd={`url(#${arrowId})`} />
          <line x1="566" y1="112" x2="612" y2="98" markerEnd={`url(#${arrowId})`} />
          <line x1="566" y1="112" x2="612" y2="134" markerEnd={`url(#${arrowId})`} />
          <line x1="566" y1="112" x2="612" y2="170" markerEnd={`url(#${arrowId})`} />
          {/* Vertical Firewall -> DMZ */}
          <line x1="340" y1="154" x2="340" y2="196" markerStart={`url(#${arrowId}-rev)`} markerEnd={`url(#${arrowId})`} />
          {/* Core Switch -> SIEM */}
          <line x1="502" y1="150" x2="502" y2="196" strokeDasharray="4 3" markerEnd={`url(#${arrowId})`} />
          {/* Isolated backup air-gap dashed */}
          <line x1="566" y1="229" x2="600" y2="229" strokeDasharray="3 4" className="stroke-[#0B8A55] dark:stroke-[#34D399]" />
        </g>

        {/* Air-gap X marker */}
        <text x="583" y="222" textAnchor="middle" className="fill-[#0B8A55] dark:fill-[#34D399] text-[10px] font-bold">
          ✕
        </text>

        {/* INTERNET */}
        <rect x="12" y="82" width="100" height="60" rx="12" className="fill-[#FEF2F2] dark:fill-[#3B1219] stroke-[#DC2626] dark:stroke-[#FB7185]" strokeWidth="2" />
        <g className={blurClass}>
          <text x="62" y="109" textAnchor="middle" className="fill-[#991B1B] dark:fill-[#FECACA] text-[11px] font-bold">INTERNET</text>
          <text x="62" y="125" textAnchor="middle" className="fill-[#DC2626] dark:fill-[#FCA5A5] text-[9.5px]">Untrusted</text>
        </g>

        {/* Edge Router */}
        <rect x="138" y="82" width="106" height="60" rx="12" className="fill-slate-100 dark:fill-[#132336] stroke-slate-500 dark:stroke-slate-400" strokeWidth="1.8" />
        <g className={blurClass}>
          <text x="191" y="109" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[11px] font-bold">Edge Router</text>
          <text x="191" y="125" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9.5px]">Boundary</text>
        </g>

        {/* Next-Gen Firewall */}
        <rect x="270" y="72" width="140" height="80" rx="12" className="fill-[#FEF3E6] dark:fill-[#38230C] stroke-[#C96F11] dark:stroke-[#FBBF24]" strokeWidth="2.2" />
        <g className={blurClass}>
          <text x="340" y="102" textAnchor="middle" className="fill-[#7C2D12] dark:fill-[#FDE68A] text-[12px] font-bold">Next-Gen Firewall</text>
          <text x="340" y="119" textAnchor="middle" className="fill-[#B45309] dark:fill-[#FCD34D] text-[9.5px] font-medium">IDS / IPS + Rules</text>
          <text x="340" y="135" textAnchor="middle" className="fill-[#92400E] dark:fill-[#FBBF24] text-[9px] font-semibold">Default-Deny</text>
        </g>

        {/* Core Switch */}
        <rect x="440" y="78" width="126" height="68" rx="12" className="fill-[#E4F1F8] dark:fill-[#0F2C47] stroke-[#0E5A8A] dark:stroke-[#38BDF8]" strokeWidth="2" />
        <g className={blurClass}>
          <text x="503" y="108" textAnchor="middle" className="fill-[#0A3A5C] dark:fill-[#E0F2FE] text-[11.5px] font-bold">Core Switch</text>
          <text x="503" y="125" textAnchor="middle" className="fill-[#0E5A8A] dark:fill-[#7DD3FC] text-[9.5px] font-medium">+ NAC (802.1X)</text>
        </g>

        {/* 4 Internal VLAN boxes */}
        {[
          { y: 46, label: 'Staff VLAN' },
          { y: 82, label: 'Student VLAN' },
          { y: 118, label: 'Server VLAN' },
          { y: 154, label: 'Guest VLAN' },
        ].map((v) => (
          <g key={v.label} className={blurClass}>
            <rect
              x="616"
              y={v.y}
              width="154"
              height="28"
              rx="8"
              className="fill-white dark:fill-[#0C1826] stroke-[#0E5A8A]/45 dark:stroke-[#22D3EE]/50"
              strokeWidth="1.4"
            />
            <text x="693" y={v.y + 18} textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10.5px] font-semibold">
              {v.label}
            </text>
          </g>
        ))}

        {/* DMZ Zone */}
        <rect x="270" y="198" width="140" height="62" rx="12" className="fill-[#E2F5F2] dark:fill-[#092F32] stroke-[#0D9488] dark:stroke-[#2DD4BF]" strokeWidth="2" />
        <g className={blurClass}>
          <text x="340" y="224" textAnchor="middle" className="fill-[#0F766E] dark:fill-[#99F6E4] text-[11.5px] font-bold">DMZ ZONE</text>
          <text x="340" y="241" textAnchor="middle" className="fill-[#115E59] dark:fill-[#5EEAD4] text-[9.5px]">Public Web &amp; App Servers</text>
        </g>

        {/* SIEM / Logs */}
        <rect x="440" y="198" width="126" height="62" rx="12" className="fill-[#EEF2FF] dark:fill-[#1A1E40] stroke-[#4F46E5] dark:stroke-[#818CF8]" strokeWidth="1.8" />
        <g className={blurClass}>
          <text x="503" y="224" textAnchor="middle" className="fill-[#312E81] dark:fill-[#E0E7FF] text-[11.5px] font-bold">SIEM / Logs</text>
          <text x="503" y="241" textAnchor="middle" className="fill-[#4338CA] dark:fill-[#A5B4FC] text-[9.5px]">Central Monitoring</text>
        </g>

        {/* Isolated Backup */}
        <rect x="600" y="206" width="186" height="48" rx="12" className="fill-[#ECFDF5] dark:fill-[#092C21] stroke-[#0B8A55] dark:stroke-[#10B981]" strokeWidth="2" />
        <g className={blurClass}>
          <text x="693" y="227" textAnchor="middle" className="fill-[#064E3B] dark:fill-[#D1FAE5] text-[11px] font-bold">Isolated Backup</text>
          <text x="693" y="243" textAnchor="middle" className="fill-[#047857] dark:fill-[#6EE7B7] text-[9.5px]">Offline / Immutable</text>
        </g>

        {/* Key Rules Footer Bar */}
        <rect x="20" y="272" width="760" height="24" rx="8" className="fill-slate-100/90 dark:fill-[#0C1826] stroke-slate-200 dark:stroke-[#1D324B]" strokeWidth="1" />
        <text x="400" y="288" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-semibold">
          Key Rules: Default-Deny Between Segments  ·  MFA for Admins  ·  Centralized SIEM Logs  ·  Offline Immutable Backups
        </text>
      </svg>
    </div>
  );
}

export function DiagramRenderer({
  diagramId,
  language,
  compact = false,
  allowControls = true,
}: DiagramRendererProps) {
  const [masked, setMasked] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const meta = DIAGRAM_META[diagramId];
  const showAr = language !== 'en';

  if (compact) {
    if (diagramId === 'risk-workflow') {
      const miniSteps = [
        { x: 12, y: 18, n: '1', label: 'Assets & Owners', c: '#0E5A8A' },
        { x: 146, y: 18, n: '2', label: 'Threat Events', c: '#2563EB' },
        { x: 280, y: 18, n: '3', label: 'Weaknesses', c: '#0D9488' },
        { x: 12, y: 84, n: '4', label: 'Likelihood (L)', c: '#C96F11' },
        { x: 146, y: 84, n: '5', label: 'Impact (I)', c: '#DC2626' },
        { x: 280, y: 84, n: '6', label: 'Rate & Treat', c: '#0B8A55' },
      ];
      return (
        <svg viewBox="0 0 412 168" className="w-full h-full block pointer-events-none select-none">
          {miniSteps.map((s) => (
            <g key={s.n}>
              <rect x={s.x} y={s.y} width="120" height="52" rx="10" className="fill-white dark:fill-[#0C1826] stroke-slate-200 dark:stroke-[#1D324B]" strokeWidth="1.5" />
              <rect x={s.x} y={s.y} width="120" height="5" rx="2.5" fill={s.c} />
              <circle cx={s.x + 20} cy={s.y + 30} r="10" fill={s.c} />
              <text x={s.x + 20} y={s.y + 34} textAnchor="middle" className="fill-white text-[10px] font-bold">{s.n}</text>
              <text x={s.x + 36} y={s.y + 33} className="fill-slate-800 dark:fill-slate-100 text-[9.5px] font-bold">{s.label}</text>
            </g>
          ))}
          <text x="206" y="154" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-semibold">
            Mitigate · Avoid · Transfer / Share · Accept
          </text>
        </svg>
      );
    }

    if (diagramId === 'physical-zones') {
      return (
        <svg viewBox="0 0 412 168" className="w-full h-full block pointer-events-none select-none">
          <rect x="14" y="8" width="384" height="152" rx="14" className="fill-slate-100 dark:fill-slate-800/80 stroke-slate-400 dark:stroke-slate-500" strokeWidth="2" />
          <text x="206" y="29" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[11px] font-bold">ZONE 1: PUBLIC · Lobby &amp; Reception</text>
          <rect x="40" y="42" width="332" height="106" rx="12" className="fill-[#E4F1F8] dark:fill-[#0D2B47] stroke-[#0E5A8A] dark:stroke-[#38BDF8]" strokeWidth="2" />
          <text x="206" y="64" textAnchor="middle" className="fill-[#0A3A5C] dark:fill-[#BAE6FD] text-[11px] font-bold">ZONE 2: CONTROLLED · Offices &amp; Labs</text>
          <rect x="74" y="78" width="264" height="58" rx="10" className="fill-[#0A192F] dark:fill-[#050C18] stroke-[#C96F11] dark:stroke-[#FBBF24]" strokeWidth="2" />
          <text x="206" y="102" textAnchor="middle" className="fill-[#FBBF24] text-[11.5px] font-bold">ZONE 3: RESTRICTED</text>
          <text x="206" y="120" textAnchor="middle" className="fill-slate-200 text-[9.5px]">Mantrap · Biometrics · UPS · HVAC</text>
        </svg>
      );
    }

    if (diagramId === 'doc-hierarchy') {
      return (
        <svg viewBox="0 0 412 168" className="w-full h-full block pointer-events-none select-none">
          <rect x="112" y="12" width="188" height="30" rx="7" fill="#0B2D48" />
          <text x="206" y="31" textAnchor="middle" className="fill-white text-[10.5px] font-bold">1. POLICY — Management intent</text>
          <rect x="82" y="50" width="248" height="30" rx="7" fill="#0E5A8A" />
          <text x="206" y="69" textAnchor="middle" className="fill-white text-[10.5px] font-bold">2. STANDARD — Mandatory minimum</text>
          <rect x="52" y="88" width="308" height="30" rx="7" fill="#0F766E" />
          <text x="206" y="107" textAnchor="middle" className="fill-white text-[10.5px] font-bold">3. PROCEDURE — Step-by-step guide</text>
          <rect x="20" y="126" width="372" height="30" rx="7" fill="#C96F11" />
          <text x="206" y="145" textAnchor="middle" className="fill-white text-[10.5px] font-bold">4. GUIDELINE — Recommended practice</text>
        </svg>
      );
    }

    return (
      <div className="w-full h-full flex items-center justify-center pointer-events-none select-none">
        <DiagramGraphic diagramId={diagramId} language="en" masked={false} compact={true} idPrefix={`cmp-${diagramId}`} />
      </div>
    );
  }

  return (
    <>
      <figure className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
        {/* Clean Schematic Header Bar */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45">
          <div className="min-w-0">
            <figcaption className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-snug">
              <span className="font-mono-num text-brand mr-1.5">{meta.qCode}</span>
              · {meta.titleEn}
            </figcaption>
            {showAr && (
              <p dir="rtl" lang="ar" className="font-arabic text-right text-[11px] font-normal text-[var(--text-muted)] mt-0.5">
                {meta.titleAr}
              </p>
            )}
          </div>

          {allowControls && (
            <div className="flex items-center gap-1.5 no-print shrink-0">
              <button
                type="button"
                onClick={() => setMasked((m) => !m)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  masked
                    ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {masked ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>
                  {masked
                    ? showAr ? 'إظهار' : 'Reveal'
                    : showAr ? 'اختبر حفظك' : 'Quiz Labels'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label={`Expand ${meta.titleEn}`}
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:text-brand hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Diagram Canvas */}
        <div dir="ltr" className="p-4 sm:p-6 bg-blueprint-subtle">
          <DiagramGraphic diagramId={diagramId} language={language} masked={masked} idPrefix={`inline-${diagramId}`} />
        </div>

        {/* How to Draw in Exam Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 space-y-1">
          <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-brand mr-1.5">Exam Sketch Tip:</strong>
            {meta.drawHintEn}
          </p>
          {showAr && (
            <p dir="rtl" className="font-arabic text-right text-[11px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-brand ml-1.5">ارسمها في الامتحان إزاي:</strong>
              {meta.drawHintAr}
            </p>
          )}
        </div>
      </figure>

      {/* Built-in Fullscreen Lightbox */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setExpanded(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 no-print"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-hairline)]">
                <div className="min-w-0">
                  <div className="font-mono-num text-xs font-bold text-brand">{meta.qCode}</div>
                  <div className="truncate text-sm font-bold text-[var(--text-primary)]">{meta.titleEn}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Close diagram preview"
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-6 sm:p-8 max-h-[82vh] overflow-auto bg-blueprint-subtle">
                <DiagramGraphic diagramId={diagramId} language={language} masked={false} idPrefix={`zoom-${diagramId}`} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
