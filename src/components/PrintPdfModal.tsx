import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  CircleDot,
  Download,
  FileDown,
  FileText,
  KeyRound,
  Loader2,
  Printer,
  Share2,
  Shuffle,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questions';
import type {
  ChapterId,
  LanguageMode,
  MCQQuestion,
  Question,
  QuestionType,
  ShortAnswerQuestion,
  TFQuestion,
} from '../types';
import { shuffleArray } from '../utils/examLogic';
import {
  generateQuestionsPdf,
  resolveSiteAccent,
  type GeneratedPdfResult,
  type PdfAccentKey,
} from '../utils/pdfExport';
import { loadQuizPrefs } from '../utils/storage';
import { DiagramGraphic } from './DiagramRenderer';

export interface PrintSectionPreset {
  chapterId: ChapterId | 'all';
  typeFilter: QuestionType | 'all';
  diagramsOnly?: boolean;
  bookmarkedOnly?: boolean;
  mistakesOnly?: boolean;
  customIds?: string[] | null;
  customTitle?: string;
}

interface PrintPdfModalProps {
  open: boolean;
  onClose: () => void;
  language: LanguageMode;
  bookmarkedIds: string[];
  mistakeIds?: string[];
  preset: PrintSectionPreset;
}

type PdfMode = 'with-answers' | 'exam-blank';

const MCQ_LABELS: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function slugifyFilename(
  chapterId: ChapterId | 'all',
  typeFilter: QuestionType | 'all',
  pdfMode: PdfMode
): string {
  const ch = chapterId === 'all' ? 'AllChapters' : `Ch${CHAPTERS.find((c) => c.id === chapterId)?.number ?? ''}`;
  const t = typeFilter === 'all' ? 'All' : typeFilter.toUpperCase();
  const m = pdfMode === 'with-answers' ? 'Answers' : 'Exam';
  return `CST304_${ch}_${t}_${m}.pdf`;
}

function getSectionHeading(
  chapterId: ChapterId | 'all',
  typeFilter: QuestionType | 'all',
  diagramsOnly: boolean,
  bookmarkedOnly: boolean,
  mistakesOnly: boolean,
  customTitle?: string
): { en: string; ar: string } {
  if (customTitle) {
    return { en: customTitle, ar: customTitle };
  }
  const ch = chapterId === 'all' ? null : CHAPTERS.find((c) => c.id === chapterId);
  const chEn = ch ? `Ch ${ch.number}: ${ch.titleEn}` : 'All Chapters';
  const chAr = ch ? `شابتر ${ch.number}: ${ch.titleAr}` : 'كل الشباتر';

  const partsEn: string[] = [chEn];
  const partsAr: string[] = [chAr];

  if (typeFilter === 'mcq') {
    partsEn.push('Multiple Choice (MCQ)');
    partsAr.push('أسئلة الاختيارات');
  } else if (typeFilter === 'tf') {
    partsEn.push('True / False');
    partsAr.push('صح وخطأ');
  } else if (typeFilter === 'short') {
    partsEn.push('Short Answer');
    partsAr.push('الأسئلة المقالية');
  }
  if (diagramsOnly) {
    partsEn.push('Diagrams Only');
    partsAr.push('الرسومات فقط');
  }
  if (bookmarkedOnly) {
    partsEn.push('Bookmarked');
    partsAr.push('المفضلة');
  }
  if (mistakesOnly) {
    partsEn.push('Mistakes Bank');
    partsAr.push('بنك الأخطاء');
  }
  return { en: partsEn.join(' · '), ar: partsAr.join(' · ') };
}

function BilingualPrintText({
  language,
  en,
  ar,
  className = '',
  preserveLines = false,
}: {
  language: LanguageMode;
  en: string;
  ar: string;
  className?: string;
  preserveLines?: boolean;
}) {
  const ws = preserveLines ? 'whitespace-pre-line' : '';
  if (language === 'en') {
    return (
      <span dir="ltr" className={`block text-left ${ws} ${className}`}>
        {en}
      </span>
    );
  }
  if (language === 'ar') {
    return (
      <span dir="ltr" className="block space-y-0.5">
        <span
          dir="rtl"
          lang="ar"
          className={`block text-right font-arabic ${ws} ${className}`}
        >
          {ar}
        </span>
        <span
          dir="ltr"
          className={`block text-left text-[10px] text-[#64748B] font-normal ${ws}`}
        >
          {en}
        </span>
      </span>
    );
  }
  return (
    <span dir="ltr" className="block space-y-1">
      <span dir="ltr" className={`block text-left ${ws} ${className}`}>
        {en}
      </span>
      <span
        dir="rtl"
        lang="ar"
        className={`block text-right font-arabic text-[11px] font-normal text-[#475569] border-r-2 border-[#CBD5E1] pr-2 ${ws}`}
      >
        {ar}
      </span>
    </span>
  );
}

export function PrintPdfModal({
  open,
  onClose,
  language,
  bookmarkedIds,
  mistakeIds = [],
  preset,
}: PrintPdfModalProps) {
  const [chapterId, setChapterId] = useState<ChapterId | 'all'>(preset.chapterId);
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'all'>(preset.typeFilter);
  const [diagramsOnly, setDiagramsOnly] = useState<boolean>(Boolean(preset.diagramsOnly));
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(Boolean(preset.bookmarkedOnly));
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(Boolean(preset.mistakesOnly));
  const [useCustomIds, setUseCustomIds] = useState<boolean>(Boolean(preset.customIds?.length));

  const [pdfMode, setPdfMode] = useState<PdfMode>('with-answers');
  const [printLang, setPrintLang] = useState<LanguageMode>(language);
  const [pdfAccent, setPdfAccent] = useState<PdfAccentKey>(() => resolveSiteAccent());
  const [shuffleChoices, setShuffleChoices] = useState<boolean>(
    () => loadQuizPrefs().shuffleOptions
  );
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [includeBubbleSheet, setIncludeBubbleSheet] = useState<boolean>(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(true);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [generatedPdf, setGeneratedPdf] = useState<GeneratedPdfResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const latestBlobUrlRef = useRef<string | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  const revokeGeneratedUrl = (nextUrl: string | null = null) => {
    if (latestBlobUrlRef.current && latestBlobUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(latestBlobUrlRef.current);
    }
    latestBlobUrlRef.current = nextUrl;
  };

  // Cleanup any active blob URL on unmount
  useEffect(() => {
    return () => {
      revokeGeneratedUrl(null);
    };
  }, []);

  // Sync preset ONLY when the modal transitions from closed -> open (prevents inline preset objects from resetting state)
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      revokeGeneratedUrl(null);
      setGeneratedPdf(null);
      setExportError(null);
      setProgress(null);
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    setChapterId(preset.chapterId);
    setTypeFilter(preset.typeFilter);
    setDiagramsOnly(Boolean(preset.diagramsOnly));
    setBookmarkedOnly(Boolean(preset.bookmarkedOnly));
    setMistakesOnly(Boolean(preset.mistakesOnly));
    setUseCustomIds(Boolean(preset.customIds?.length));
    setPrintLang(language);
    setPdfAccent(resolveSiteAccent());
    setShuffleChoices(loadQuizPrefs().shuffleOptions);
    setShuffleSeed((s) => s + 1);
    revokeGeneratedUrl(null);
    setGeneratedPdf(null);
    setExportError(null);
    setProgress(null);
  }, [open, preset, language]);

  // Lock background scroll & support Escape key while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isExporting, onClose]);

  // Clear previously generated PDF whenever the user changes any option so download link never goes stale
  useEffect(() => {
    if (!open) return;
    revokeGeneratedUrl(null);
    setGeneratedPdf(null);
    setExportError(null);
  }, [
    open,
    chapterId,
    typeFilter,
    diagramsOnly,
    bookmarkedOnly,
    mistakesOnly,
    useCustomIds,
    pdfMode,
    printLang,
    pdfAccent,
    shuffleChoices,
    shuffleSeed,
    includeBubbleSheet,
    includeAnswerKey,
  ]);

  // Toggle body class so @media print isolates #print-sheet cleanly for desktop print fallback
  useEffect(() => {
    if (!open) {
      document.body.classList.remove('has-print-sheet');
      return;
    }
    document.body.classList.add('has-print-sheet');
    return () => {
      document.body.classList.remove('has-print-sheet');
    };
  }, [open]);

  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);
  const mistakeSet = useMemo(() => new Set(mistakeIds), [mistakeIds]);

  const selectedQuestions = useMemo<Question[]>(() => {
    if (useCustomIds && preset.customIds && preset.customIds.length > 0) {
      const idSet = new Set(preset.customIds);
      return ALL_QUESTIONS.filter((q) => idSet.has(q.id));
    }
    return ALL_QUESTIONS.filter((q) => {
      if (chapterId !== 'all' && q.chapterId !== chapterId) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (diagramsOnly && !q.diagramId) return false;
      if (bookmarkedOnly && !bookmarkSet.has(q.id)) return false;
      if (mistakesOnly && !mistakeSet.has(q.id)) return false;
      return true;
    });
  }, [
    useCustomIds,
    preset.customIds,
    chapterId,
    typeFilter,
    diagramsOnly,
    bookmarkedOnly,
    mistakesOnly,
    bookmarkSet,
    mistakeSet,
  ]);

  // Partition questions into clean printed sections with continuous 1-based numbering
  const { numberedItems, mcqItems, tfItems, shortItems } = useMemo(() => {
    const mcqs: MCQQuestion[] = [];
    const tfs: TFQuestion[] = [];
    const shorts: ShortAnswerQuestion[] = [];
    for (const q of selectedQuestions) {
      if (q.type === 'mcq') mcqs.push(q);
      else if (q.type === 'tf') tfs.push(q);
      else shorts.push(q);
    }

    let cursor = 1;
    const mcqList = mcqs.map((q) => ({ num: cursor++, question: q }));
    const tfList = tfs.map((q) => ({ num: cursor++, question: q }));
    const shortList = shorts.map((q) => ({ num: cursor++, question: q }));

    return {
      numberedItems: [...mcqList, ...tfList, ...shortList],
      mcqItems: mcqList,
      tfItems: tfList,
      shortItems: shortList,
    };
  }, [selectedQuestions]);

  // Option order map for shuffled PDF printing (synced between questions, bubble sheet & answer key)
  const mcqOrderMap = useMemo(() => {
    const map: Record<string, ('A' | 'B' | 'C' | 'D')[]> = {};
    if (!shuffleChoices) return map;
    for (const { question } of mcqItems) {
      map[question.id] = shuffleArray(question.options.map((o) => o.label));
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mcqItems, shuffleChoices, shuffleSeed]);

  const heading = getSectionHeading(
    chapterId,
    typeFilter,
    diagramsOnly,
    bookmarkedOnly,
    mistakesOnly,
    useCustomIds ? preset.customTitle : undefined
  );

  const objectiveCount = mcqItems.length + tfItems.length;
  const dateStr = new Date().toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handleDownloadPdf = async () => {
    if (selectedQuestions.length === 0 || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    revokeGeneratedUrl(null);
    setGeneratedPdf(null);
    setProgress({ current: 1, total: 1 });

    try {
      const filename = slugifyFilename(chapterId, typeFilter, pdfMode);
      const result = await generateQuestionsPdf({
        titleEn: heading.en,
        titleAr: heading.ar,
        language: printLang,
        mode: pdfMode,
        accent: pdfAccent,
        mcqItems,
        tfItems,
        shortItems,
        mcqOrderMap,
        includeBubbleSheet,
        includeAnswerKey,
        filename,
        dateStr,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      revokeGeneratedUrl(result.blobUrl);
      setGeneratedPdf(result);
    } catch (err) {
      const msg =
        err instanceof Error && err.message ? err.message : 'PDF export failed';
      setExportError(msg);
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  };

  const canShareGeneratedFile = useMemo(() => {
    if (!generatedPdf || typeof navigator === 'undefined' || !navigator.canShare) {
      return false;
    }
    try {
      const file = new File([generatedPdf.blob], generatedPdf.filename, {
        type: 'application/pdf',
      });
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }, [generatedPdf]);

  const handleSharePdf = async () => {
    if (!generatedPdf || !navigator.share) return;
    try {
      const file = new File([generatedPdf.blob], generatedPdf.filename, {
        type: 'application/pdf',
      });
      await navigator.share({
        title: generatedPdf.filename,
        files: [file],
      });
    } catch {
      // User dismissed share sheet
    }
  };

  // Synchronous fallback for desktop users who want their physical printer directly
  const handleNativePrint = () => {
    if (selectedQuestions.length === 0) return;
    window.print();
  };

  if (!open) return null;

  const getVisualCorrectLetter = (q: MCQQuestion): 'A' | 'B' | 'C' | 'D' => {
    const order = mcqOrderMap[q.id];
    if (!order) return q.correctLabel;
    const idx = order.indexOf(q.correctLabel);
    return idx >= 0 ? MCQ_LABELS[idx] : q.correctLabel;
  };

  // Lightweight printable DOM portal retained solely for the optional synchronous window.print() fallback
  const printableNode = (
    <div
      id="print-sheet"
      className="hidden print:block bg-white text-[#0F172A] text-[12px] leading-relaxed"
    >
      {/* Document Header Block */}
      <div className="border-b-2 border-[#0F172A] pb-3 mb-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
              CST304 · Secured Network Final Bank
            </div>
            <h1 dir="ltr" className="text-[18px] font-extrabold text-[#0F172A] leading-tight">
              {heading.en}
            </h1>
            {printLang !== 'en' && (
              <p dir="rtl" lang="ar" className="font-arabic text-[14px] font-bold text-[#334155] text-right">
                {heading.ar}
              </p>
            )}
          </div>
          <div className="text-right shrink-0 space-y-1 text-[10.5px] font-mono-num text-[#475569]">
            <div className="font-bold text-[#0F172A]">
              {selectedQuestions.length} {printLang === 'ar' ? 'سؤال' : 'Questions'}
            </div>
            <div>{dateStr}</div>
            <div className="inline-block rounded border border-[#64748B] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0F172A]">
              {pdfMode === 'with-answers'
                ? printLang === 'ar'
                  ? 'ملزمة بالإجابات'
                  : 'STUDY KEY'
                : printLang === 'ar'
                  ? 'ورقة امتحان'
                  : 'EXAM SHEET'}
            </div>
          </div>
        </div>

        {/* Name / ID / Score lines for blank exam sheets */}
        {pdfMode === 'exam-blank' && (
          <div className="mt-3 pt-2.5 border-t border-dashed border-[#94A3B8] grid grid-cols-3 gap-4 text-[11px] font-semibold text-[#334155]">
            <div>
              {printLang !== 'en' ? 'الاسم / Name:' : 'Name:'}
              <span className="inline-block w-full border-b border-[#64748B] mt-3" />
            </div>
            <div>
              {printLang !== 'en' ? 'الرقم الجامعي / ID:' : 'Student ID:'}
              <span className="inline-block w-full border-b border-[#64748B] mt-3" />
            </div>
            <div>
              {printLang !== 'en' ? 'الدرجة / Score:' : 'Score:'}
              <span className="inline-block w-full border-b border-[#64748B] mt-3" />
            </div>
          </div>
        )}
      </div>

      {/* Section: Multiple Choice */}
      {mcqItems.length > 0 && (
        <>
          <div
            data-pdf-block
            data-pdf-keep-with-next="true"
            className="flex items-center justify-between border border-[#CBD5E1] bg-[#F1F5F9] rounded px-3 py-1.5 mb-2.5 font-bold text-[11.5px] text-[#0F172A]"
          >
            <span>Part 1: Multiple Choice ({mcqItems.length})</span>
            {printLang !== 'en' && (
              <span dir="rtl" lang="ar" className="font-arabic">
                أسئلة الاختيار من متعدد ({mcqItems.length})
              </span>
            )}
          </div>

          {mcqItems.map(({ num, question }) => {
            const order = mcqOrderMap[question.id];
            const orderedOpts = order
              ? order
                  .map((lbl) => question.options.find((o) => o.label === lbl))
                  .filter((o): o is NonNullable<typeof o> => Boolean(o))
              : question.options;
            const rightVisualLbl = getVisualCorrectLetter(question);

            return (
              <article
                key={question.id}
                data-pdf-block
                className="break-inside-avoid border border-[#CBD5E1] rounded-lg p-2.5 mb-2.5 bg-white"
              >
                <div className="flex items-start gap-2 mb-2">
                  <span className="font-mono-num font-extrabold text-[10.5px] bg-[#0F172A] text-white rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                    {pad2(num)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <BilingualPrintText
                      language={printLang}
                      en={question.questionEn}
                      ar={question.questionAr}
                      className="font-bold text-[#0F172A] text-[12px]"
                    />
                  </div>
                  <span className="font-mono-num text-[9.5px] text-[#94A3B8] shrink-0">
                    {question.id}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pl-7">
                  {orderedOpts.map((opt, optIdx) => {
                    const displayLbl = MCQ_LABELS[optIdx] ?? opt.label;
                    const isRight = opt.label === question.correctLabel;
                    const highlight = pdfMode === 'with-answers' && isRight;

                    return (
                      <div
                        key={opt.label}
                        className={`flex items-start gap-1.5 rounded px-2 py-1 text-[11px] border ${
                          highlight
                            ? 'border-[#047857] bg-[#ECFDF5] text-[#064E3B] font-bold'
                            : 'border-[#E2E8F0] bg-white text-[#1E293B]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] font-mono-num font-bold mt-0.5 ${
                            highlight
                              ? 'border-[#047857] bg-[#047857] text-white'
                              : 'border-[#64748B] text-[#334155]'
                          }`}
                        >
                          {displayLbl}
                        </span>
                        <div className="flex-1 min-w-0">
                          <BilingualPrintText
                            language={printLang}
                            en={opt.textEn}
                            ar={opt.textAr}
                            className="text-[11px]"
                          />
                        </div>
                        {highlight && (
                          <span className="text-[10px] font-bold text-[#047857] shrink-0">
                            ✓
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {pdfMode === 'with-answers' && (
                  <div className="pl-7 pt-1.5 mt-1.5 border-t border-dashed border-[#E2E8F0] space-y-1">
                    <div className="text-[10.5px] font-bold text-[#047857]">
                      ✓{' '}
                      {printLang === 'ar'
                        ? `الإجابة الصحيحة: ${rightVisualLbl}`
                        : `Correct Answer: ${rightVisualLbl}`}
                    </div>
                    <BilingualPrintText
                      language={printLang}
                      en={question.explanationEn}
                      ar={question.explanationAr}
                      className="text-[10.5px] text-[#475569]"
                    />
                    {question.memoryHookAr && printLang !== 'en' && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-right text-[10.5px] text-[#334155] bg-[#F8FAFC] border-r-2 border-[#64748B] pr-2 py-0.5"
                      >
                        <strong>تذكرة سريعة:</strong> {question.memoryHookAr}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </>
      )}

      {/* Section: True / False */}
      {tfItems.length > 0 && (
        <>
          <div
            data-pdf-block
            data-pdf-keep-with-next="true"
            className="flex items-center justify-between border border-[#CBD5E1] bg-[#F1F5F9] rounded px-3 py-1.5 mb-2.5 mt-1 font-bold text-[11.5px] text-[#0F172A]"
          >
            <span>
              Part {mcqItems.length > 0 ? 2 : 1}: True / False ({tfItems.length})
            </span>
            {printLang !== 'en' && (
              <span dir="rtl" lang="ar" className="font-arabic">
                أسئلة صح وخطأ ({tfItems.length})
              </span>
            )}
          </div>

          {tfItems.map(({ num, question }) => (
            <article
              key={question.id}
              data-pdf-block
              className="break-inside-avoid border border-[#CBD5E1] rounded-lg p-2.5 mb-2 bg-white"
            >
              <div className="flex items-start gap-2">
                <span className="font-mono-num font-extrabold text-[10.5px] bg-[#0F172A] text-white rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                  {pad2(num)}
                </span>
                <div className="flex-1 min-w-0">
                  <BilingualPrintText
                    language={printLang}
                    en={question.questionEn}
                    ar={question.questionAr}
                    className="font-bold text-[#0F172A] text-[12px]"
                  />
                </div>
                {pdfMode === 'exam-blank' ? (
                  <div className="flex items-center gap-2.5 shrink-0 font-mono-num text-[10.5px] font-bold text-[#334155] pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3.5 w-3.5 rounded-full border border-[#475569] inline-block" /> T
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3.5 w-3.5 rounded-full border border-[#475569] inline-block" /> F
                    </span>
                  </div>
                ) : (
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-[10.5px] font-extrabold border ${
                      question.answer
                        ? 'border-[#047857] bg-[#ECFDF5] text-[#064E3B]'
                        : 'border-[#BE123C] bg-[#FFF1F2] text-[#881337]'
                    }`}
                  >
                    {question.answer
                      ? printLang === 'ar'
                        ? 'صح ✓'
                        : 'TRUE ✓'
                      : printLang === 'ar'
                        ? 'خطأ ✗'
                        : 'FALSE ✗'}
                  </span>
                )}
              </div>

              {pdfMode === 'with-answers' && (
                <div className="pl-7 mt-1.5 pt-1 border-t border-dashed border-[#E2E8F0] space-y-1">
                  <BilingualPrintText
                    language={printLang}
                    en={question.explanationEn}
                    ar={question.explanationAr}
                    className="text-[10.5px] text-[#475569]"
                  />
                  {question.memoryHookAr && printLang !== 'en' && (
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-[10.5px] text-[#334155] bg-[#F8FAFC] border-r-2 border-[#64748B] pr-2 py-0.5"
                    >
                      <strong>تذكرة سريعة:</strong> {question.memoryHookAr}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </>
      )}

      {/* Section: Short Answer */}
      {shortItems.length > 0 && (
        <>
          <div
            data-pdf-block
            data-pdf-keep-with-next="true"
            className="flex items-center justify-between border border-[#CBD5E1] bg-[#F1F5F9] rounded px-3 py-1.5 mb-2.5 mt-1 font-bold text-[11.5px] text-[#0F172A]"
          >
            <span>
              Part {(mcqItems.length > 0 ? 1 : 0) + (tfItems.length > 0 ? 1 : 0) + 1}: Short Answer ({shortItems.length})
            </span>
            {printLang !== 'en' && (
              <span dir="rtl" lang="ar" className="font-arabic">
                الأسئلة المقالية والتعاريف ({shortItems.length})
              </span>
            )}
          </div>

          {shortItems.map(({ num, question }) => (
            <article
              key={question.id}
              data-pdf-block
              className="break-inside-avoid border border-[#CBD5E1] rounded-lg p-3 mb-2.5 bg-white"
            >
              <div className="flex items-start gap-2 mb-2">
                <span className="font-mono-num font-extrabold text-[10.5px] bg-[#0F172A] text-white rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                  {pad2(num)}
                </span>
                <div className="flex-1 min-w-0">
                  <BilingualPrintText
                    language={printLang}
                    en={question.questionEn}
                    ar={question.questionAr}
                    className="font-bold text-[#0F172A] text-[12px]"
                  />
                </div>
                <span className="font-mono-num text-[9.5px] text-[#94A3B8] shrink-0">
                  {question.id}
                </span>
              </div>

              {pdfMode === 'exam-blank' ? (
                <div className="pl-7 space-y-3 pt-2 pb-1">
                  {question.diagramId && (
                    <div className="h-36 rounded-lg border border-dashed border-[#94A3B8] bg-[#FAFCFF] flex items-center justify-center text-[11px] font-semibold text-[#64748B]">
                      {printLang === 'ar'
                        ? 'ارسم الشكل التوضيحي هنا'
                        : 'Draw the labeled diagram here · ارسم الشكل التوضيحي هنا'}
                    </div>
                  )}
                  <div className="space-y-5 pt-1">
                    <div className="border-b border-dotted border-[#94A3B8]" />
                    <div className="border-b border-dotted border-[#94A3B8]" />
                    <div className="border-b border-dotted border-[#94A3B8]" />
                    <div className="border-b border-dotted border-[#94A3B8]" />
                  </div>
                </div>
              ) : (
                <div className="pl-7 space-y-2">
                  {question.diagramId && (
                    <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2">
                      <DiagramGraphic
                        diagramId={question.diagramId}
                        language={printLang}
                        masked={false}
                        idPrefix={`print-${question.id}`}
                      />
                    </div>
                  )}
                  <div className="rounded border-l-4 border-[#047857] bg-[#ECFDF5] p-2.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#064E3B]">
                      {printLang === 'ar' ? 'الإجابة النموذجية' : 'Model Answer'}
                    </div>
                    <BilingualPrintText
                      language={printLang}
                      en={question.modelAnswerEn}
                      ar={question.modelAnswerAr}
                      preserveLines
                      className="text-[11px] text-[#0F172A]"
                    />
                  </div>
                </div>
              )}
            </article>
          ))}
        </>
      )}

      {/* Optional Printable Blank OMR Bubble Sheet Page */}
      {pdfMode === 'exam-blank' && includeBubbleSheet && objectiveCount > 0 && (
        <>
          <div
            data-pdf-block
            data-pdf-page-break="before"
            className="break-before-page border-b-2 border-[#0F172A] pb-2 mb-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#0F172A]">
                  OMR Bubble Sheet · Answer Sheet
                </h2>
                <p className="text-[10.5px] text-[#475569]">{heading.en}</p>
              </div>
              {printLang !== 'en' && (
                <div dir="rtl" lang="ar" className="font-arabic text-right">
                  <div className="text-[15px] font-extrabold text-[#0F172A]">
                    ورقة الإجابة (بابل شيت)
                  </div>
                  <div className="text-[10px] text-[#475569]">ظلّل الدائرة الصحيحة بالكامل</div>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 text-[11px] font-semibold text-[#334155] pt-2.5 mt-2 border-t border-dashed border-[#94A3B8]">
              <div>
                Name / الاسم: <span className="inline-block w-44 border-b border-[#64748B]" />
              </div>
              <div>
                ID / الرقم: <span className="inline-block w-36 border-b border-[#64748B]" />
              </div>
            </div>
          </div>

          {mcqItems.length > 0 && (
            <div data-pdf-block className="mb-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] bg-[#F1F5F9] px-2.5 py-1 border border-[#CBD5E1] mb-2">
                Multiple Choice (MCQ) · {mcqItems.length}
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                {mcqItems.map(({ num, question }) => (
                  <div
                    key={question.id}
                    className="flex items-center justify-between border-b border-[#E2E8F0] py-1 px-1"
                  >
                    <span className="font-mono-num font-bold text-[11px] w-7">{pad2(num)}</span>
                    <div className="flex items-center gap-3">
                      {MCQ_LABELS.map((lbl) => (
                        <span
                          key={lbl}
                          className="h-5 w-5 rounded-full border-[1.5px] border-[#0F172A] font-mono-num text-[9.5px] font-bold flex items-center justify-center"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tfItems.length > 0 && (
            <div data-pdf-block className="mb-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] bg-[#F1F5F9] px-2.5 py-1 border border-[#CBD5E1] mb-2">
                True / False · {tfItems.length}
              </div>
              <div className="grid grid-cols-3 gap-x-5 gap-y-1.5">
                {tfItems.map(({ num, question }) => (
                  <div
                    key={question.id}
                    className="flex items-center justify-between border-b border-[#E2E8F0] py-1 px-1"
                  >
                    <span className="font-mono-num font-bold text-[11px] w-7">{pad2(num)}</span>
                    <div className="flex items-center gap-3">
                      <span className="h-5 w-5 rounded-full border-[1.5px] border-[#0F172A] font-mono-num text-[9.5px] font-bold flex items-center justify-center">
                        T
                      </span>
                      <span className="h-5 w-5 rounded-full border-[1.5px] border-[#0F172A] font-mono-num text-[9.5px] font-bold flex items-center justify-center">
                        F
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Optional Answer Key Page at End of Blank Exam */}
      {pdfMode === 'exam-blank' && includeAnswerKey && numberedItems.length > 0 && (
        <>
          <div
            data-pdf-block
            data-pdf-page-break="before"
            className="break-before-page border-b-2 border-[#0F172A] pb-2 mb-3 flex items-center justify-between"
          >
            <h2 className="text-[16px] font-extrabold text-[#0F172A]">
              Answer Key · نموذج الإجابة
            </h2>
            <span className="text-[10.5px] text-[#475569]">{heading.en}</span>
          </div>

          {objectiveCount > 0 && (
            <div data-pdf-block className="grid grid-cols-5 gap-2 mb-4">
              {[...mcqItems, ...tfItems].map(({ num, question }) => (
                <div
                  key={question.id}
                  className="border border-[#CBD5E1] rounded px-2 py-1 flex items-center justify-between font-mono-num text-[11px]"
                >
                  <span className="font-bold text-[#475569]">{pad2(num)}</span>
                  <span className="font-extrabold text-[#047857]">
                    {question.type === 'mcq'
                      ? getVisualCorrectLetter(question)
                      : question.answer
                        ? 'T'
                        : 'F'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {shortItems.length > 0 && (
            <>
              <div
                data-pdf-block
                data-pdf-keep-with-next="true"
                className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] bg-[#F1F5F9] px-2.5 py-1 border border-[#CBD5E1] mb-2"
              >
                Short Answer Key · إجابات الأسئلة المقالية
              </div>
              {shortItems.map(({ num, question }) => (
                <div
                  key={question.id}
                  data-pdf-block
                  className="break-inside-avoid border border-[#CBD5E1] rounded p-2 mb-2 space-y-1 bg-white"
                >
                  <div className="font-mono-num text-[11px] font-extrabold text-[#0F172A]">
                    {pad2(num)}. {question.questionEn}
                  </div>
                  {question.diagramId && (
                    <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2">
                      <DiagramGraphic
                        diagramId={question.diagramId}
                        language={printLang}
                        masked={false}
                        idPrefix={`print-key-${question.id}`}
                      />
                    </div>
                  )}
                  <BilingualPrintText
                    language={printLang}
                    en={question.modelAnswerEn}
                    ar={question.modelAnswerAr}
                    preserveLines
                    className="text-[10.5px] text-[#334155]"
                  />
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );

  const modalNode = (
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto no-print"
      onClick={() => {
        if (!isExporting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-pdf-title"
    >
      <motion.div
        initial={{ y: 24, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 16, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 sm:p-6 max-h-[90dvh] overflow-y-auto space-y-5 shadow-2xl"
      >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
              <div className="space-y-0.5">
                <h2
                  id="print-pdf-title"
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)] ${
                    language !== 'en' ? 'font-arabic' : ''
                  }`}
                >
                  <FileDown className="h-5 w-5 text-brand shrink-0" />
                  <span>
                    {language !== 'en' ? 'تحميل وطباعة PDF' : 'Download Questions PDF'}
                  </span>
                </h2>
                <p
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-xs text-[var(--text-muted)] ${
                    language !== 'en' ? 'font-arabic text-right' : ''
                  }`}
                >
                  {language !== 'en'
                    ? 'اختار الجزء المطلوب وحمّل ملف PDF جاهز مباشرة على جهازك.'
                    : 'Pick the section and download a clean A4 PDF directly to your device.'}
                </p>
              </div>
              <button
                type="button"
                disabled={isExporting}
                onClick={onClose}
                aria-label="Close print dialog"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 1. Section Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-xs font-bold text-[var(--text-secondary)] ${
                    language !== 'en' ? 'font-arabic' : ''
                  }`}
                >
                  {language !== 'en' ? '1. الجزء المطلوب' : '1. Section'}
                </span>
                <span className="font-mono-num text-xs font-bold text-brand">
                  {selectedQuestions.length} {language === 'ar' ? 'سؤال' : 'Q'}
                </span>
              </div>

              {useCustomIds && preset.customIds && preset.customIds.length > 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-primary)]/35 bg-brand-soft px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-brand">
                    {preset.customTitle ?? 'Selected Questions'} ({preset.customIds.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setUseCustomIds(false)}
                    className="underline text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {language !== 'en' ? 'تغيير الجزء' : 'Change'}
                  </button>
                </div>
              ) : (
                <>
                  <select
                    aria-label="Select chapter to print"
                    value={chapterId}
                    onChange={(e) => setChapterId(e.target.value as ChapterId | 'all')}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="all">
                      {language === 'ar' ? 'كل الشباتر (118 سؤال)' : 'All Chapters (118 questions)'}
                    </option>
                    {CHAPTERS.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Ch {ch.number}: {language === 'ar' ? ch.titleAr : ch.titleEn}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
                    {(
                      [
                        ['all', language === 'ar' ? 'الكل' : 'All'],
                        ['mcq', language === 'ar' ? 'اختياري' : 'MCQ'],
                        ['tf', language === 'ar' ? 'صح/غلط' : 'T/F'],
                        ['short', language === 'ar' ? 'مقالي' : 'Short'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setTypeFilter(val)}
                        className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          typeFilter === val
                            ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className={language === 'ar' ? 'font-arabic' : ''}>{lbl}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !diagramsOnly;
                        setDiagramsOnly(next);
                        if (next && chapterId !== 'all') {
                          const hasInCh = ALL_QUESTIONS.some(
                            (q) => q.chapterId === chapterId && Boolean(q.diagramId)
                          );
                          if (!hasInCh) setChapterId('all');
                        }
                        if (next && typeFilter !== 'all' && typeFilter !== 'short') {
                          setTypeFilter('all');
                        }
                      }}
                      aria-pressed={diagramsOnly}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                        diagramsOnly
                          ? 'border-[var(--accent-secondary)] bg-teal-soft text-teal-brand'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                      }`}
                    >
                      {language === 'ar'
                        ? `الرسومات فقط (${ALL_QUESTIONS.filter((q) => Boolean(q.diagramId)).length})`
                        : `Diagrams Only (${ALL_QUESTIONS.filter((q) => Boolean(q.diagramId)).length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookmarkedOnly((v) => !v)}
                      aria-pressed={bookmarkedOnly}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                        bookmarkedOnly
                          ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                      }`}
                    >
                      {language === 'ar'
                        ? `المفضلة (${bookmarkedIds.length})`
                        : `Bookmarks (${bookmarkedIds.length})`}
                    </button>
                    {mistakeIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setMistakesOnly((v) => !v)}
                        aria-pressed={mistakesOnly}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                          mistakesOnly
                            ? 'border-[#DC2626] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B91C1C] dark:text-[#FCA5A5]'
                            : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                        }`}
                      >
                        {language === 'ar'
                          ? `الأخطاء (${mistakeIds.length})`
                          : `Mistakes (${mistakeIds.length})`}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* 2. PDF Mode */}
            <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
              <span
                dir={language !== 'en' ? 'rtl' : 'ltr'}
                className={`block text-xs font-bold text-[var(--text-secondary)] ${
                  language !== 'en' ? 'font-arabic text-right' : ''
                }`}
              >
                {language !== 'en' ? '2. شكل الملف' : '2. PDF Format'}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPdfMode('with-answers')}
                  aria-pressed={pdfMode === 'with-answers'}
                  className={`rounded-2xl border p-3 text-left transition-all cursor-pointer space-y-1 ${
                    pdfMode === 'with-answers'
                      ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'بالإجابات والشرح' : 'With Answers'}
                    </span>
                  </div>
                  <p
                    dir={language !== 'en' ? 'rtl' : 'ltr'}
                    className={`text-[10.5px] opacity-80 ${
                      language !== 'en' ? 'font-arabic text-right' : ''
                    }`}
                  >
                    {language !== 'en' ? 'ملزمة جاهزة للمذاكرة' : 'Study guide & notes'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPdfMode('exam-blank')}
                  aria-pressed={pdfMode === 'exam-blank'}
                  className={`rounded-2xl border p-3 text-left transition-all cursor-pointer space-y-1 ${
                    pdfMode === 'exam-blank'
                      ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'ورقة امتحان فارغة' : 'Blank Exam'}
                    </span>
                  </div>
                  <p
                    dir={language !== 'en' ? 'rtl' : 'ltr'}
                    className={`text-[10.5px] opacity-80 ${
                      language !== 'en' ? 'font-arabic text-right' : ''
                    }`}
                  >
                    {language !== 'en' ? 'للحل على الورق بدون إجابات' : 'No answers shown'}
                  </p>
                </button>
              </div>
            </div>

            {/* 3. Language & Extras */}
            <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between gap-2">
                <span
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-xs font-bold text-[var(--text-secondary)] ${
                    language !== 'en' ? 'font-arabic' : ''
                  }`}
                >
                  {language !== 'en' ? '3. لغة الملف' : '3. Language'}
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] p-1">
                  {(
                    [
                      ['en', 'EN'],
                      ['bilingual', 'EN + AR'],
                      ['ar', 'AR'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPrintLang(val)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                        printLang === val
                          ? 'bg-[var(--bg-surface)] text-brand shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className={`text-xs font-bold text-[var(--text-secondary)] ${
                    language !== 'en' ? 'font-arabic' : ''
                  }`}
                >
                  {language !== 'en' ? 'لون الملف' : 'PDF Accent Color'}
                </span>
                <div className="flex items-center gap-2">
                  {(
                    [
                      ['cobalt', '#1D4ED8', language !== 'en' ? 'أزرق ملكي' : 'Royal Blue'],
                      ['emerald', '#059669', language !== 'en' ? 'زمردي' : 'Emerald'],
                      ['indigo', '#4338CA', language !== 'en' ? 'نيلي' : 'Indigo'],
                      ['amber', '#C2410C', language !== 'en' ? 'نحاسي' : 'Amber'],
                    ] as const
                  ).map(([val, hex, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPdfAccent(val)}
                      aria-label={label}
                      aria-pressed={pdfAccent === val}
                      title={label}
                      className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                        pdfAccent === val
                          ? 'ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-surface)] scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {mcqItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShuffleChoices((v) => !v);
                      setShuffleSeed((s) => s + 1);
                    }}
                    aria-pressed={shuffleChoices}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      shuffleChoices
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'تبديل أماكن الاختيارات' : 'Shuffle Choices'}
                    </span>
                  </button>
                )}

                {pdfMode === 'exam-blank' && objectiveCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setIncludeBubbleSheet((v) => !v)}
                    aria-pressed={includeBubbleSheet}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      includeBubbleSheet
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <CircleDot className="h-3.5 w-3.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'إرفاق بابل شيت فارغ' : 'Include Bubble Sheet'}
                    </span>
                  </button>
                )}

                {pdfMode === 'exam-blank' && (
                  <button
                    type="button"
                    onClick={() => setIncludeAnswerKey((v) => !v)}
                    aria-pressed={includeAnswerKey}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      includeAnswerKey
                        ? 'border-[var(--accent-primary)] bg-brand-soft text-brand'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {language !== 'en' ? 'إرفاق نموذج إجابة' : 'Include Answer Key'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Feedback & Primary Direct PDF Download Action */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
              {exportError && (
                <div
                  dir={language !== 'en' ? 'rtl' : 'ltr'}
                  className="rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 px-3 py-2 text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-arabic"
                >
                  {language !== 'en'
                    ? `حدث خطأ أثناء إنشاء الملف: ${exportError}`
                    : `Could not create PDF: ${exportError}`}
                </div>
              )}

              {generatedPdf && !isExporting && (
                <div className="rounded-2xl border border-[#059669]/40 bg-[#ECFDF5] dark:bg-[#064E3B]/35 p-3 space-y-2.5">
                  <div
                    dir={language !== 'en' ? 'rtl' : 'ltr'}
                    className={`text-xs font-bold text-[#047857] dark:text-[#6EE7B7] ${
                      language !== 'en' ? 'font-arabic text-right' : ''
                    }`}
                  >
                    {language !== 'en'
                      ? `تم تجهيز ملف PDF بنجاح (${generatedPdf.pageCount} صفحات) ✓`
                      : `PDF ready (${generatedPdf.pageCount} pages) ✓`}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <a
                      href={generatedPdf.blobUrl}
                      download={generatedPdf.filename}
                      rel="noopener"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white px-4 py-2.5 text-xs font-bold transition-colors"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span className={language !== 'en' ? 'font-arabic' : ''}>
                        {language !== 'en'
                          ? `حفظ الملف (${generatedPdf.filename})`
                          : `Save PDF (${generatedPdf.filename})`}
                      </span>
                    </a>
                    {canShareGeneratedFile && (
                      <button
                        type="button"
                        onClick={handleSharePdf}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#047857]/40 bg-white/80 dark:bg-[#064E3B]/60 text-[#064E3B] dark:text-[#A7F3D0] px-4 py-2.5 text-xs font-bold cursor-pointer hover:bg-white transition-colors"
                      >
                        <Share2 className="h-4 w-4 shrink-0" />
                        <span className={language !== 'en' ? 'font-arabic' : ''}>
                          {language !== 'en' ? 'مشاركة / حفظ' : 'Share'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={selectedQuestions.length === 0 || isExporting}
                onClick={handleDownloadPdf}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl btn-brand px-5 py-3 text-sm font-bold cursor-pointer disabled:opacity-55"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {progress
                        ? language !== 'en'
                          ? `جاري تجهيز صفحة ${progress.current} من ${progress.total}...`
                          : `Generating page ${progress.current} of ${progress.total}...`
                        : language !== 'en'
                          ? 'جاري تجهيز ملف PDF...'
                          : 'Generating PDF...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-4.5 w-4.5" />
                    <span className={language !== 'en' ? 'font-arabic' : ''}>
                      {selectedQuestions.length === 0
                        ? language !== 'en'
                          ? 'لا توجد أسئلة مطابقة'
                          : 'No Matching Questions'
                        : generatedPdf
                          ? language !== 'en'
                            ? `إعادة تجهيز PDF (${selectedQuestions.length} سؤال)`
                            : `Regenerate PDF (${selectedQuestions.length} Questions)`
                          : language !== 'en'
                            ? `تحميل ملف PDF (${selectedQuestions.length} سؤال)`
                            : `Download PDF (${selectedQuestions.length} Questions)`}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={selectedQuestions.length === 0 || isExporting}
                onClick={handleNativePrint}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 hover:bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer disabled:opacity-40"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className={language !== 'en' ? 'font-arabic' : ''}>
                  {language !== 'en'
                    ? 'طباعة مباشرة عبر المتصفح (بديل)'
                    : 'Print directly via browser'}
                </span>
              </button>
            </div>
      </motion.div>
    </div>
  );

  return (
    <>
      {createPortal(printableNode, document.body)}
      {createPortal(modalNode, document.body)}
    </>
  );
}
