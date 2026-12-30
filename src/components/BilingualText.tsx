import type { LanguageMode } from '../types';

interface BilingualTextProps {
  en: string;
  ar?: string;
  language: LanguageMode;
  className?: string;
  arClassName?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  preserveLines?: boolean;
  /** Keep Arabic RTL right-aligned by default; override only when a specific container needs left alignment */
  arAlign?: 'left' | 'right';
}

export function BilingualText({
  en,
  ar,
  language,
  className = '',
  arClassName = '',
  as = 'div',
  preserveLines = false,
  arAlign = 'right',
}: BilingualTextProps) {
  const Tag = as;
  const lineClass = preserveLines ? 'whitespace-pre-line' : '';
  const arAlignClass = arAlign === 'left' ? 'text-left' : 'text-right';

  const enClean = en.trim();
  const arClean = (ar ?? '').trim();
  const isDuplicate = arClean.length > 0 && arClean.toLowerCase() === enClean.toLowerCase();

  if (language === 'en' || !arClean || isDuplicate) {
    return (
      <Tag dir="ltr" lang="en" className={`text-left ${lineClass} ${className}`.trim()}>
        {en}
      </Tag>
    );
  }

  if (language === 'ar') {
    return (
      <div className="space-y-1">
        <Tag
          dir="rtl"
          lang="ar"
          className={`font-arabic text-right leading-[1.7] ${lineClass} ${className}`.trim()}
        >
          {ar}
        </Tag>
        <p
          dir="ltr"
          lang="en"
          className={`text-left text-[0.78em] font-normal leading-relaxed text-[var(--text-muted)] opacity-85 ${lineClass} ${arClassName}`.trim()}
        >
          {en}
        </p>
      </div>
    );
  }

  // Bilingual mode: English is the PRIMARY text (LTR, left-aligned), Arabic is the SECONDARY translation (RTL, right-aligned, smaller muted Cairo font)
  return (
    <div className="space-y-1.5">
      <Tag dir="ltr" lang="en" className={`text-left ${lineClass} ${className}`.trim()}>
        {en}
      </Tag>
      <p
        dir="rtl"
        lang="ar"
        className={`font-arabic ${arAlignClass} text-[0.82em] font-normal leading-[1.75] text-[var(--text-muted)] border-r-2 border-[var(--border-hairline)] pr-2.5 ${lineClass} ${arClassName}`.trim()}
      >
        {ar}
      </p>
    </div>
  );
}
