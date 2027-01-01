import { jsPDF } from 'jspdf';
import type {
  LanguageMode,
  MCQQuestion,
  ShortAnswerQuestion,
  TFQuestion,
} from '../types';
import {
  drawBlankDiagramSketchBox,
  drawPdfDiagram,
  getPdfDiagramHeight,
} from './pdfDiagrams';

export type PdfExportMode = 'with-answers' | 'exam-blank';
export type PdfAccentKey = 'cobalt' | 'emerald' | 'indigo' | 'amber';

export interface PdfNumberedItem<T> {
  num: number;
  question: T;
}

export interface GenerateQuestionsPdfInput {
  titleEn: string;
  titleAr: string;
  language: LanguageMode;
  mode: PdfExportMode;
  accent?: PdfAccentKey;
  mcqItems: PdfNumberedItem<MCQQuestion>[];
  tfItems: PdfNumberedItem<TFQuestion>[];
  shortItems: PdfNumberedItem<ShortAnswerQuestion>[];
  mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>;
  includeBubbleSheet: boolean;
  includeAnswerKey: boolean;
  filename: string;
  dateStr: string;
  onProgress?: (current: number, total: number) => void;
}

export interface GeneratedPdfResult {
  blobUrl: string;
  blob: Blob;
  pageCount: number;
  filename: string;
}

// A4 logical canvas coordinates (96 dpi * 2x pixel scale = crisp ~192 dpi PDF)
const PAGE_W = 794;
const PAGE_H = 1123;
const SCALE = 2;
const PAD_X = 38;
const PAD_TOP = 36;
const PAD_BOTTOM = 44;
const INNER_W = PAGE_W - PAD_X * 2;
const CONTENT_MAX_Y = PAGE_H - PAD_BOTTOM;

const FONT_EN = "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif";
const FONT_AR = "'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";
const MCQ_LABELS: readonly ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

interface PdfPalette {
  key: PdfAccentKey;
  primary: string;
  primaryDark: string;
  secondary: string;
  soft: string;
  softAlt: string;
  border: string;
  rgbPrimary: [number, number, number];
  rgbSecondary: [number, number, number];
}

const PDF_PALETTES: Record<PdfAccentKey, PdfPalette> = {
  cobalt: {
    key: 'cobalt',
    primary: '#1D4ED8',
    primaryDark: '#1E3A8A',
    secondary: '#0284C7',
    soft: '#EFF6FF',
    softAlt: '#E0F2FE',
    border: '#BFDBFE',
    rgbPrimary: [29, 78, 216],
    rgbSecondary: [2, 132, 199],
  },
  emerald: {
    key: 'emerald',
    primary: '#059669',
    primaryDark: '#065F46',
    secondary: '#0D9488',
    soft: '#ECFDF5',
    softAlt: '#CCFBF1',
    border: '#A7F3D0',
    rgbPrimary: [5, 150, 105],
    rgbSecondary: [13, 148, 136],
  },
  indigo: {
    key: 'indigo',
    primary: '#4338CA',
    primaryDark: '#312E81',
    secondary: '#2563EB',
    soft: '#EEF2FF',
    softAlt: '#DBEAFE',
    border: '#C7D2FE',
    rgbPrimary: [67, 56, 202],
    rgbSecondary: [37, 99, 235],
  },
  amber: {
    key: 'amber',
    primary: '#C2410C',
    primaryDark: '#9A3412',
    secondary: '#D97706',
    soft: '#FFF7ED',
    softAlt: '#FEF3C7',
    border: '#FED7AA',
    rgbPrimary: [194, 65, 12],
    rgbSecondary: [217, 119, 6],
  },
};

export function resolveSiteAccent(): PdfAccentKey {
  if (typeof document === 'undefined') return 'cobalt';
  const raw = document.documentElement.getAttribute('data-accent');
  if (raw === 'emerald' || raw === 'indigo' || raw === 'amber') return raw;
  return 'cobalt';
}

function getPalette(key?: PdfAccentKey): PdfPalette {
  return PDF_PALETTES[key ?? resolveSiteAccent()];
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function getVisualCorrectLetter(
  q: MCQQuestion,
  mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>
): 'A' | 'B' | 'C' | 'D' {
  const order = mcqOrderMap[q.id];
  if (!order) return q.correctLabel;
  const idx = order.indexOf(q.correctLabel);
  return idx >= 0 ? MCQ_LABELS[idx] : q.correctLabel;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string
): string[] {
  if (!text) return [];
  ctx.font = font;
  const safeMax = Math.max(40, maxWidth);
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];

  for (const rawPara of paragraphs) {
    const para = rawPara.trim();
    if (!para) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= safeMax) {
        current = candidate;
      } else {
        if (current) out.push(current);
        // Handle extremely long unbroken tokens
        if (ctx.measureText(word).width > safeMax) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= safeMax) {
              chunk += ch;
            } else {
              if (chunk) out.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) out.push(current);
  }
  return out;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawGradientBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  label: string,
  palette: PdfPalette
) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, palette.primary);
  grad.addColorStop(1, palette.secondary);
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.font = `700 10px ${FONT_MONO}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}

function drawSourceIdPill(
  ctx: CanvasRenderingContext2D,
  rightX: number,
  y: number,
  id: string,
  palette: PdfPalette
) {
  ctx.font = `600 8.5px ${FONT_MONO}`;
  const pillW = Math.max(42, ctx.measureText(id).width + 10);
  drawRoundedRect(ctx, rightX - pillW, y, pillW, 15, 4, palette.soft, palette.border, 0.8);
  ctx.fillStyle = palette.primaryDark;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(id, rightX - pillW / 2, y + 7.8);
}

function drawCardShell(
  ctx: CanvasRenderingContext2D,
  y: number,
  h: number,
  palette: PdfPalette
) {
  ctx.save();
  drawRoundedRect(ctx, PAD_X, y, INNER_W, h, 8, '#FFFFFF', '#D8E2EE', 1);
  // Crisp vertical brand accent stripe clipped cleanly inside rounded corners
  roundedRectPath(ctx, PAD_X, y, INNER_W, h, 8);
  ctx.clip();
  const stripeGrad = ctx.createLinearGradient(PAD_X, y, PAD_X, y + h);
  stripeGrad.addColorStop(0, palette.primary);
  stripeGrad.addColorStop(1, palette.secondary);
  ctx.fillStyle = stripeGrad;
  ctx.fillRect(PAD_X, y, 3.5, h);
  ctx.restore();
}

function drawMemoryHookBox(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  x: number,
  cy: number,
  width: number,
  text: string,
  hookH: number
) {
  drawRoundedRect(ctx, x, cy, width, hookH, 5, '#FFFBEB', '#FDE68A', 0.9);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(x + width - 3, cy + 2, 3, hookH - 4);
  const lines = wrapLines(measureCtx, `تذكرة سريعة: ${text}`, width - 16, `600 9.8px ${FONT_AR}`);
  ctx.font = `600 9.8px ${FONT_AR}`;
  ctx.fillStyle = '#92400E';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  let hy = cy + 4;
  for (const line of lines) {
    ctx.fillText(line, x + width - 10, hy);
    hy += 16;
  }
}

function drawHeroBanner(
  ctx: CanvasRenderingContext2D,
  y: number,
  h: number,
  palette: PdfPalette
) {
  ctx.save();
  roundedRectPath(ctx, PAD_X, y, INNER_W, h, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(PAD_X, y, PAD_X + INNER_W, y + h);
  grad.addColorStop(0, palette.primaryDark);
  grad.addColorStop(0.6, palette.primary);
  grad.addColorStop(1, palette.secondary);
  ctx.fillStyle = grad;
  ctx.fillRect(PAD_X, y, INNER_W, h);

  // Subtle decorative geometry for crisp editorial polish
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(PAD_X + INNER_W - 22, y - 10, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.arc(PAD_X + INNER_W - 92, y + h + 20, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBilingualBlock(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    width: number;
    en: string;
    ar: string;
    language: LanguageMode;
    enFontSize: number;
    arFontSize: number;
    enWeight?: string;
    arWeight?: string;
    enColor?: string;
    arColor?: string;
    lineHeightRatio?: number;
    dryRun?: boolean;
  }
): number {
  const {
    x,
    y,
    width,
    en,
    ar,
    language,
    enFontSize,
    arFontSize,
    enWeight = '500',
    arWeight = '500',
    enColor = '#0F172A',
    arColor = '#475569',
    lineHeightRatio = 1.45,
    dryRun = false,
  } = params;

  const enFont = `${enWeight} ${enFontSize}px ${FONT_EN}`;
  const arFont = `${arWeight} ${arFontSize}px ${FONT_AR}`;
  const enLH = Math.round(enFontSize * lineHeightRatio);
  const arLH = Math.round(arFontSize * (lineHeightRatio + 0.14));

  let cursorY = y;

  const renderLines = (lines: string[], font: string, color: string, lh: number, rtl: boolean, rightPad = 0) => {
    if (lines.length === 0) return;
    if (!dryRun) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textBaseline = 'top';
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
    }
    for (const line of lines) {
      if (line === '') {
        cursorY += Math.round(lh * 0.45);
        continue;
      }
      if (!dryRun) {
        if (rtl) {
          ctx.fillText(line, x + width - rightPad, cursorY);
        } else {
          ctx.fillText(line, x, cursorY);
        }
      }
      cursorY += lh;
    }
  };

  if (language === 'en') {
    const lines = wrapLines(measureCtx, en, width, enFont);
    renderLines(lines, enFont, enColor, enLH, false);
    return cursorY - y;
  }

  if (language === 'ar') {
    const arLines = wrapLines(measureCtx, ar, width, arFont);
    renderLines(arLines, arFont, enColor, arLH, true);
    cursorY += 2;
    const subEnFont = `400 ${Math.max(9.5, enFontSize - 1.5)}px ${FONT_EN}`;
    const subEnLH = Math.round(Math.max(9.5, enFontSize - 1.5) * 1.4);
    const enLines = wrapLines(measureCtx, en, width, subEnFont);
    renderLines(enLines, subEnFont, '#64748B', subEnLH, false);
    return cursorY - y;
  }

  // Bilingual: English PRIMARY (LTR left), Arabic SECONDARY (RTL right with hairline bar)
  const enLines = wrapLines(measureCtx, en, width, enFont);
  renderLines(enLines, enFont, enColor, enLH, false);
  cursorY += 3;
  const arStartY = cursorY;
  const arLines = wrapLines(measureCtx, ar, width - 10, arFont);
  renderLines(arLines, arFont, arColor, arLH, true, 8);
  const arEndY = cursorY;
  if (!dryRun && arLines.length > 0 && arEndY > arStartY) {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + width - 2, arStartY + 2);
    ctx.lineTo(x + width - 2, arEndY - 3);
    ctx.stroke();
  }
  return cursorY - y;
}

class CanvasPageManager {
  public pageImages: string[] = [];
  public cursorY = PAD_TOP;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private hasDrawnOnCurrent = false;
  private palette: PdfPalette;

  constructor(palette: PdfPalette) {
    this.palette = palette;
    this.canvas = document.createElement('canvas');
    this.canvas.width = PAGE_W * SCALE;
    this.canvas.height = PAGE_H * SCALE;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    this.ctx = ctx;
    this.resetCanvas();
  }

  private resetCanvas() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(SCALE, SCALE);
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Subtle branded top ribbon across every A4 page
    const ribbon = this.ctx.createLinearGradient(0, 0, PAGE_W, 0);
    ribbon.addColorStop(0, this.palette.primaryDark);
    ribbon.addColorStop(0.55, this.palette.primary);
    ribbon.addColorStop(1, this.palette.secondary);
    this.ctx.fillStyle = ribbon;
    this.ctx.fillRect(0, 0, PAGE_W, 6);

    this.cursorY = PAD_TOP;
    this.hasDrawnOnCurrent = true;
  }

  private flushCurrentPage() {
    if (!this.hasDrawnOnCurrent) return;
    // Encode immediately so only 1 canvas stays in RAM (prevents mobile tab crashes on large PDFs)
    this.pageImages.push(this.canvas.toDataURL('image/jpeg', 0.88));
    this.hasDrawnOnCurrent = false;
  }

  public addPage(): CanvasRenderingContext2D {
    this.flushCurrentPage();
    this.resetCanvas();
    return this.ctx;
  }

  public getCtx(): CanvasRenderingContext2D {
    return this.ctx;
  }

  public ensureSpace(neededHeight: number) {
    if (this.cursorY > PAD_TOP && this.cursorY + neededHeight > CONTENT_MAX_Y) {
      this.addPage();
    }
  }

  public finishAndRelease(): string[] {
    this.flushCurrentPage();
    this.canvas.width = 0;
    this.canvas.height = 0;
    return this.pageImages;
  }
}

function drawDocumentHeader(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  y: number,
  input: GenerateQuestionsPdfInput,
  palette: PdfPalette
): number {
  const totalQ = input.mcqItems.length + input.tfItems.length + input.shortItems.length;
  const badgeText =
    input.mode === 'with-answers'
      ? input.language === 'ar'
        ? 'ملزمة بالإجابات'
        : 'STUDY KEY'
      : input.language === 'ar'
        ? 'ورقة امتحان'
        : 'EXAM SHEET';
  ctx.font = `700 9.5px ${input.language === 'ar' ? FONT_AR : FONT_MONO}`;
  const badgeW = Math.max(84, ctx.measureText(badgeText).width + 20);
  const titleW = INNER_W - badgeW - 44;

  // Measure banner height first so Arabic + English multi-line titles always fit comfortably
  const tLines = wrapLines(measureCtx, input.titleEn, titleW, `800 17px ${FONT_EN}`);
  const arLines =
    input.language !== 'en'
      ? wrapLines(measureCtx, input.titleAr, titleW, `700 13.5px ${FONT_AR}`)
      : [];
  const innerTextH = 19 + tLines.length * 22 + (arLines.length > 0 ? 4 + arLines.length * 21 : 0);
  const bannerH = Math.max(82, innerTextH + 28);

  drawHeroBanner(ctx, y, bannerH, palette);

  let cy = y + 14;
  // Course eyebrow chip
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 9px ${FONT_MONO}`;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('CST304  ·  SECURED NETWORK FINAL BANK', PAD_X + 18, cy);

  // Right translucent mode badge
  const bx = PAGE_W - PAD_X - 18 - badgeW;
  drawRoundedRect(ctx, bx, cy - 2, badgeW, 21, 5, 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.45)', 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = input.language === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 9.5px ${input.language === 'ar' ? FONT_AR : FONT_MONO}`;
  ctx.fillText(badgeText, bx + badgeW / 2, cy + 9);

  // Question count & date under badge
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${totalQ} Questions`, PAGE_W - PAD_X - 18, cy + 28);
  ctx.font = `500 9.5px ${FONT_EN}`;
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(input.dateStr, PAGE_W - PAD_X - 18, cy + 44);

  // Main English title
  cy += 19;
  ctx.font = `800 17px ${FONT_EN}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  for (const line of tLines) {
    ctx.fillText(line, PAD_X + 18, cy);
    cy += 22;
  }

  // Arabic subtitle
  if (arLines.length > 0) {
    cy += 3;
    ctx.font = `700 13.5px ${FONT_AR}`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    for (const line of arLines) {
      ctx.fillText(line, PAD_X + 18 + titleW, cy);
      cy += 21;
    }
  }

  cy = y + bannerH + 10;

  if (input.mode === 'exam-blank') {
    const stripH = 44;
    drawRoundedRect(ctx, PAD_X, cy, INNER_W, stripH, 7, palette.soft, palette.border, 1);
    const colW = (INNER_W - 60) / 3;
    const labels =
      input.language !== 'en'
        ? ['Name / الاسم:', 'ID / الرقم:', 'Score / الدرجة:']
        : ['Name:', 'Student ID:', 'Score:'];
    labels.forEach((lbl, idx) => {
      const lx = PAD_X + 14 + idx * (colW + 16);
      ctx.font = `700 9.8px ${FONT_AR}`;
      ctx.fillStyle = palette.primaryDark;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(lbl, lx, cy + 8);
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, cy + 32);
      ctx.lineTo(lx + colW, cy + 32);
      ctx.stroke();
    });
    cy += stripH + 10;
  } else {
    cy += 2;
  }

  return cy;
}

function drawSectionBanner(
  ctx: CanvasRenderingContext2D,
  y: number,
  leftText: string,
  rightText: string | null,
  palette: PdfPalette
) {
  ctx.save();
  drawRoundedRect(ctx, PAD_X, y, INNER_W, 28, 6, palette.soft, palette.border, 1);
  roundedRectPath(ctx, PAD_X, y, INNER_W, 28, 6);
  ctx.clip();
  ctx.fillStyle = palette.primary;
  ctx.fillRect(PAD_X, y, 4.5, 28);
  if (rightText) {
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(PAGE_W - PAD_X - 4.5, y, 4.5, 28);
  }
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.font = `700 11.2px ${FONT_EN}`;
  ctx.fillStyle = palette.primaryDark;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillText(leftText, PAD_X + 13, y + 14.5);
  if (rightText) {
    ctx.font = `700 11.2px ${FONT_AR}`;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillText(rightText, PAGE_W - PAD_X - 13, y + 14.5);
  }
}

function renderMcqCard(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  y: number,
  num: number,
  question: MCQQuestion,
  language: LanguageMode,
  mode: PdfExportMode,
  mcqOrderMap: Record<string, ('A' | 'B' | 'C' | 'D')[]>,
  palette: PdfPalette,
  dryRun: boolean
): number {
  const pad = 12;
  const contentX = PAD_X + pad + 29;
  const contentW = INNER_W - pad * 2 - 29;
  const order = mcqOrderMap[question.id];
  const orderedOpts = order
    ? order
        .map((lbl) => question.options.find((o) => o.label === lbl))
        .filter((o): o is NonNullable<typeof o> => Boolean(o))
    : question.options;

  let h = pad;

  // Question text
  const qH = drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: y + h,
    width: contentW - 52,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
    dryRun: true,
  });
  h += Math.max(18, qH) + 8;

  // Options in clean 2-column rows
  const optGapX = 8;
  const optGapY = 6;
  const optW = (contentW - optGapX) / 2;
  const optMeta: { rowY: number; colX: number; boxH: number; opt: typeof orderedOpts[0]; displayLbl: 'A' | 'B' | 'C' | 'D'; isRight: boolean }[] = [];

  for (let i = 0; i < orderedOpts.length; i += 2) {
    const leftOpt = orderedOpts[i];
    const rightOpt = orderedOpts[i + 1];
    const leftH =
      10 +
      drawBilingualBlock(ctx, measureCtx, {
        x: 0,
        y: 0,
        width: optW - 32,
        en: leftOpt.textEn,
        ar: leftOpt.textAr,
        language,
        enFontSize: 10.5,
        arFontSize: 10,
        dryRun: true,
      });
    const rightH = rightOpt
      ? 10 +
        drawBilingualBlock(ctx, measureCtx, {
          x: 0,
          y: 0,
          width: optW - 32,
          en: rightOpt.textEn,
          ar: rightOpt.textAr,
          language,
          enFontSize: 10.5,
          arFontSize: 10,
          dryRun: true,
        })
      : 0;
    const rowH = Math.max(26, leftH, rightH);

    optMeta.push({
      rowY: y + h,
      colX: contentX,
      boxH: rowH,
      opt: leftOpt,
      displayLbl: MCQ_LABELS[i] ?? leftOpt.label,
      isRight: leftOpt.label === question.correctLabel,
    });
    if (rightOpt) {
      optMeta.push({
        rowY: y + h,
        colX: contentX + optW + optGapX,
        boxH: rowH,
        opt: rightOpt,
        displayLbl: MCQ_LABELS[i + 1] ?? rightOpt.label,
        isRight: rightOpt.label === question.correctLabel,
      });
    }
    h += rowH + optGapY;
  }

  let expH = 0;
  let hookH = 0;
  if (mode === 'with-answers') {
    h += 6;
    const ansLineH = 17;
    h += ansLineH;
    expH = drawBilingualBlock(ctx, measureCtx, {
      x: contentX,
      y: y + h,
      width: contentW,
      en: question.explanationEn,
      ar: question.explanationAr,
      language,
      enFontSize: 10,
      arFontSize: 9.8,
      enColor: '#475569',
      arColor: '#64748B',
      dryRun: true,
    });
    h += expH + 4;
    if (question.memoryHookAr && language !== 'en') {
      const lines = wrapLines(measureCtx, `تذكرة سريعة: ${question.memoryHookAr}`, contentW - 14, `600 9.8px ${FONT_AR}`);
      hookH = lines.length * 16 + 8;
      h += hookH + 2;
    }
  }

  h += pad - 2;
  if (dryRun) return h;

  // Draw branded card shell
  drawCardShell(ctx, y, h, palette);

  // Gradient question number pill
  drawGradientBadge(ctx, PAD_X + pad, y + pad, 23, 20, 5, pad2(num), palette);

  // Soft source ID pill
  drawSourceIdPill(ctx, PAD_X + INNER_W - pad, y + pad + 1, question.id, palette);

  // Question text
  let cy = y + pad;
  drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: cy,
    width: contentW - 52,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
  });

  // Options
  for (const item of optMeta) {
    const highlight = mode === 'with-answers' && item.isRight;
    drawRoundedRect(
      ctx,
      item.colX,
      item.rowY,
      optW,
      item.boxH,
      6,
      highlight ? '#ECFDF5' : '#F8FAFC',
      highlight ? '#059669' : '#E2E8F0',
      highlight ? 1.5 : 1
    );

    // Letter circle
    ctx.beginPath();
    ctx.arc(item.colX + 12, item.rowY + 13, 7.8, 0, Math.PI * 2);
    if (highlight) {
      ctx.fillStyle = '#059669';
      ctx.fill();
    } else {
      ctx.fillStyle = palette.soft;
      ctx.fill();
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.font = `700 8.8px ${FONT_MONO}`;
    ctx.fillStyle = highlight ? '#FFFFFF' : palette.primaryDark;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.displayLbl, item.colX + 12, item.rowY + 13.5);

    drawBilingualBlock(ctx, measureCtx, {
      x: item.colX + 25,
      y: item.rowY + 5,
      width: optW - 32,
      en: item.opt.textEn,
      ar: item.opt.textAr,
      language,
      enFontSize: 10.5,
      arFontSize: 10,
      enWeight: highlight ? '700' : '500',
      arWeight: highlight ? '700' : '500',
      enColor: highlight ? '#064E3B' : '#1E293B',
      arColor: highlight ? '#065F46' : '#475569',
    });
  }

  // Answer + Explanation + Memory hook
  if (mode === 'with-answers' && optMeta.length > 0) {
    const lastOpt = optMeta[optMeta.length - 1];
    cy = lastOpt.rowY + lastOpt.boxH + 8;

    ctx.strokeStyle = '#E2E8F0';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(contentX, cy - 3);
    ctx.lineTo(PAD_X + INNER_W - pad, cy - 3);
    ctx.stroke();
    ctx.setLineDash([]);

    const rightLbl = getVisualCorrectLetter(question, mcqOrderMap);
    ctx.font = `700 10px ${language === 'ar' ? FONT_AR : FONT_EN}`;
    ctx.fillStyle = '#047857';
    ctx.textBaseline = 'top';
    if (language === 'ar') {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillText(`✓ الإجابة الصحيحة: ${rightLbl}`, contentX + contentW, cy + 1);
    } else {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillText(`✓ Correct Answer: ${rightLbl}`, contentX, cy + 1);
    }
    cy += 17;

    drawBilingualBlock(ctx, measureCtx, {
      x: contentX,
      y: cy,
      width: contentW,
      en: question.explanationEn,
      ar: question.explanationAr,
      language,
      enFontSize: 10,
      arFontSize: 9.8,
      enColor: '#475569',
      arColor: '#64748B',
    });
    cy += expH + 4;

    if (question.memoryHookAr && language !== 'en' && hookH > 0) {
      drawMemoryHookBox(ctx, measureCtx, contentX, cy, contentW, question.memoryHookAr, hookH);
    }
  }

  return h;
}

function renderTfCard(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  y: number,
  num: number,
  question: TFQuestion,
  language: LanguageMode,
  mode: PdfExportMode,
  palette: PdfPalette,
  dryRun: boolean
): number {
  const pad = 11;
  const contentX = PAD_X + pad + 29;
  const rightAreaW = 74;
  const contentW = INNER_W - pad * 2 - 29;
  const qW = contentW - rightAreaW - 8;

  let h = pad;
  const qH = drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: y + h,
    width: qW,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
    dryRun: true,
  });
  h += Math.max(20, qH);

  let expH = 0;
  let hookH = 0;
  if (mode === 'with-answers') {
    h += 8;
    expH = drawBilingualBlock(ctx, measureCtx, {
      x: contentX,
      y: y + h,
      width: contentW,
      en: question.explanationEn,
      ar: question.explanationAr,
      language,
      enFontSize: 10,
      arFontSize: 9.8,
      enColor: '#475569',
      arColor: '#64748B',
      dryRun: true,
    });
    h += expH + 4;
    if (question.memoryHookAr && language !== 'en') {
      const lines = wrapLines(measureCtx, `تذكرة سريعة: ${question.memoryHookAr}`, contentW - 14, `600 9.8px ${FONT_AR}`);
      hookH = lines.length * 16 + 8;
      h += hookH + 2;
    }
  }
  h += pad;
  if (dryRun) return h;

  drawCardShell(ctx, y, h, palette);
  drawGradientBadge(ctx, PAD_X + pad, y + pad, 23, 20, 5, pad2(num), palette);

  drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: y + pad,
    width: qW,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
  });

  // Right indicator (blank bubbles or answer badge)
  const rx = PAD_X + INNER_W - pad - rightAreaW;
  if (mode === 'exam-blank') {
    const drawOpt = (ox: number, lbl: string) => {
      ctx.beginPath();
      ctx.arc(ox + 7, y + pad + 9, 6.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.soft;
      ctx.fill();
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.fillStyle = palette.primaryDark;
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, ox + 17, y + pad + 9.5);
    };
    drawOpt(rx + 8, 'T');
    drawOpt(rx + 42, 'F');
  } else {
    const isTrue = question.answer;
    drawRoundedRect(
      ctx,
      rx,
      y + pad,
      rightAreaW,
      20,
      4,
      isTrue ? '#ECFDF5' : '#FFF1F2',
      isTrue ? '#047857' : '#BE123C',
      1.2
    );
    ctx.font = `700 9.5px ${language === 'ar' ? FONT_AR : FONT_MONO}`;
    ctx.fillStyle = isTrue ? '#064E3B' : '#881337';
    ctx.direction = language === 'ar' ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      isTrue
        ? language === 'ar' ? 'صح ✓' : 'TRUE ✓'
        : language === 'ar' ? 'خطأ ✗' : 'FALSE ✗',
      rx + rightAreaW / 2,
      y + pad + 10.5
    );
  }

  if (mode === 'with-answers') {
    let cy = y + pad + Math.max(20, qH) + 8;
    ctx.strokeStyle = '#E2E8F0';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(contentX, cy - 4);
    ctx.lineTo(PAD_X + INNER_W - pad, cy - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    drawBilingualBlock(ctx, measureCtx, {
      x: contentX,
      y: cy,
      width: contentW,
      en: question.explanationEn,
      ar: question.explanationAr,
      language,
      enFontSize: 10,
      arFontSize: 9.8,
      enColor: '#475569',
      arColor: '#64748B',
    });
    cy += expH + 4;

    if (question.memoryHookAr && language !== 'en' && hookH > 0) {
      drawMemoryHookBox(ctx, measureCtx, contentX, cy, contentW, question.memoryHookAr, hookH);
    }
  }

  return h;
}

function renderShortCard(
  ctx: CanvasRenderingContext2D,
  measureCtx: CanvasRenderingContext2D,
  y: number,
  num: number,
  question: ShortAnswerQuestion,
  language: LanguageMode,
  mode: PdfExportMode,
  palette: PdfPalette,
  dryRun: boolean
): number {
  const pad = 12;
  const contentX = PAD_X + pad + 29;
  const contentW = INNER_W - pad * 2 - 29;

  let h = pad;
  const qH = drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: y + h,
    width: contentW - 52,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
    dryRun: true,
  });
  h += Math.max(20, qH) + 8;

  let diagramH = 0;
  let ansBoxH = 0;
  if (mode === 'exam-blank') {
    if (question.diagramId) {
      diagramH = 158;
      h += diagramH + 8;
    }
    h += 88;
  } else {
    if (question.diagramId) {
      diagramH = getPdfDiagramHeight(question.diagramId, contentW);
      h += diagramH + 8;
    }
    const innerAnsH = drawBilingualBlock(ctx, measureCtx, {
      x: 0,
      y: 0,
      width: contentW - 18,
      en: question.modelAnswerEn,
      ar: question.modelAnswerAr,
      language,
      enFontSize: 10.5,
      arFontSize: 10,
      dryRun: true,
    });
    ansBoxH = innerAnsH + 26;
    h += ansBoxH + 2;
  }

  h += pad;
  if (dryRun) return h;

  drawCardShell(ctx, y, h, palette);
  drawGradientBadge(ctx, PAD_X + pad, y + pad, 23, 20, 5, pad2(num), palette);
  drawSourceIdPill(ctx, PAD_X + INNER_W - pad, y + pad + 1, question.id, palette);

  drawBilingualBlock(ctx, measureCtx, {
    x: contentX,
    y: y + pad,
    width: contentW - 52,
    en: question.questionEn,
    ar: question.questionAr,
    language,
    enFontSize: 11.5,
    arFontSize: 11,
    enWeight: '700',
    arWeight: '600',
  });

  let cy = y + pad + Math.max(20, qH) + 8;
  if (mode === 'exam-blank') {
    if (question.diagramId && diagramH > 0) {
      drawBlankDiagramSketchBox(ctx, contentX, cy, contentW, diagramH, language, palette.border);
      cy += diagramH + 8;
    }
    drawRoundedRect(ctx, contentX, cy, contentW, 84, 6, '#FAFCFF', palette.border, 0.8);
    ctx.strokeStyle = palette.border;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const ly = cy + 18 + i * 20;
      ctx.beginPath();
      ctx.moveTo(contentX + 10, ly);
      ctx.lineTo(contentX + contentW - 10, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else {
    if (question.diagramId && diagramH > 0) {
      drawPdfDiagram(
        ctx,
        question.diagramId,
        contentX,
        cy,
        contentW,
        language,
        palette.primary,
        palette.soft,
        palette.border
      );
      cy += diagramH + 8;
    }
    drawRoundedRect(ctx, contentX, cy, contentW, ansBoxH, 6, '#ECFDF5', '#A7F3D0', 1);
    ctx.fillStyle = '#059669';
    ctx.fillRect(contentX, cy, 4, ansBoxH);

    ctx.font = `700 9.5px ${language === 'ar' ? FONT_AR : FONT_EN}`;
    ctx.fillStyle = '#064E3B';
    ctx.textBaseline = 'top';
    if (language === 'ar') {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillText('الإجابة النموذجية', contentX + contentW - 10, cy + 6);
    } else {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillText('MODEL ANSWER', contentX + 11, cy + 6);
    }

    drawBilingualBlock(ctx, measureCtx, {
      x: contentX + 11,
      y: cy + 21,
      width: contentW - 18,
      en: question.modelAnswerEn,
      ar: question.modelAnswerAr,
      language,
      enFontSize: 10.5,
      arFontSize: 10,
      enColor: '#0F172A',
      arColor: '#1E293B',
    });
  }

  return h;
}

function drawBubbleSheetPages(
  pm: CanvasPageManager,
  input: GenerateQuestionsPdfInput,
  palette: PdfPalette
) {
  pm.addPage();
  let ctx = pm.getCtx();
  let cy = pm.cursorY;

  drawHeroBanner(ctx, cy, 60, palette);
  ctx.font = `800 16px ${FONT_EN}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('OMR Bubble Sheet  ·  Answer Sheet', PAD_X + 18, cy + 12);
  if (input.language !== 'en') {
    ctx.font = `800 14.5px ${FONT_AR}`;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillText('ورقة الإجابة (بابل شيت)', PAGE_W - PAD_X - 18, cy + 12);
  }
  ctx.font = `500 9.8px ${FONT_EN}`;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillText(input.titleEn, PAD_X + 18, cy + 36);
  cy += 70;

  // Branded Name / ID strip
  drawRoundedRect(ctx, PAD_X, cy, INNER_W, 38, 7, palette.soft, palette.border, 1);
  ctx.font = `700 10px ${FONT_AR}`;
  ctx.fillStyle = palette.primaryDark;
  ctx.textBaseline = 'middle';
  ctx.fillText('Name / الاسم:', PAD_X + 14, cy + 19);
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD_X + 94, cy + 25);
  ctx.lineTo(PAGE_W / 2 - 14, cy + 25);
  ctx.stroke();
  ctx.fillText('ID / الرقم:', PAGE_W / 2 + 12, cy + 19);
  ctx.beginPath();
  ctx.moveTo(PAGE_W / 2 + 78, cy + 25);
  ctx.lineTo(PAGE_W - PAD_X - 14, cy + 25);
  ctx.stroke();
  pm.cursorY = cy + 50;

  const drawBubbleCircle = (cx: number, by: number, label: string) => {
    ctx.beginPath();
    ctx.arc(cx, by, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.font = `700 9px ${FONT_MONO}`;
    ctx.fillStyle = palette.primaryDark;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by + 0.5);
  };

  if (input.mcqItems.length > 0) {
    drawSectionBanner(
      ctx,
      pm.cursorY,
      `Multiple Choice (MCQ) · ${input.mcqItems.length}`,
      input.language !== 'en' ? 'الاختيارات' : null,
      palette
    );
    pm.cursorY += 36;

    const colW = (INNER_W - 28) / 2;
    const rowH = 26;
    for (let i = 0; i < input.mcqItems.length; i += 2) {
      if (pm.cursorY + rowH > CONTENT_MAX_Y) {
        ctx = pm.addPage();
        drawSectionBanner(ctx, pm.cursorY, 'Multiple Choice (continued)', null, palette);
        pm.cursorY += 36;
      }
      const pair = [input.mcqItems[i], input.mcqItems[i + 1]].filter(Boolean);
      pair.forEach((item, colIdx) => {
        const bx = PAD_X + colIdx * (colW + 28);
        const by = pm.cursorY;
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(bx, by + rowH - 2);
        ctx.lineTo(bx + colW, by + rowH - 2);
        ctx.stroke();

        ctx.font = `700 10.5px ${FONT_MONO}`;
        ctx.fillStyle = palette.primaryDark;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(pad2(item.num), bx + 6, by + rowH / 2 - 1);

        MCQ_LABELS.forEach((lbl, li) => {
          drawBubbleCircle(bx + colW - 14 - (3 - li) * 32, by + rowH / 2 - 1, lbl);
        });
      });
      pm.cursorY += rowH;
    }
    pm.cursorY += 16;
  }

  if (input.tfItems.length > 0) {
    if (pm.cursorY + 66 > CONTENT_MAX_Y) {
      ctx = pm.addPage();
    }
    drawSectionBanner(
      ctx,
      pm.cursorY,
      `True / False · ${input.tfItems.length}`,
      input.language !== 'en' ? 'صح / خطأ' : null,
      palette
    );
    pm.cursorY += 36;

    const colW = (INNER_W - 36) / 3;
    const rowH = 26;
    for (let i = 0; i < input.tfItems.length; i += 3) {
      if (pm.cursorY + rowH > CONTENT_MAX_Y) {
        ctx = pm.addPage();
        drawSectionBanner(ctx, pm.cursorY, 'True / False (continued)', null, palette);
        pm.cursorY += 36;
      }
      const group = [input.tfItems[i], input.tfItems[i + 1], input.tfItems[i + 2]].filter(Boolean);
      group.forEach((item, colIdx) => {
        const bx = PAD_X + colIdx * (colW + 18);
        const by = pm.cursorY;
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(bx, by + rowH - 2);
        ctx.lineTo(bx + colW, by + rowH - 2);
        ctx.stroke();

        ctx.font = `700 10.5px ${FONT_MONO}`;
        ctx.fillStyle = palette.primaryDark;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(pad2(item.num), bx + 6, by + rowH / 2 - 1);

        drawBubbleCircle(bx + colW - 48, by + rowH / 2 - 1, 'T');
        drawBubbleCircle(bx + colW - 16, by + rowH / 2 - 1, 'F');
      });
      pm.cursorY += rowH;
    }
  }
}

function drawAnswerKeyPages(
  pm: CanvasPageManager,
  measureCtx: CanvasRenderingContext2D,
  input: GenerateQuestionsPdfInput,
  palette: PdfPalette
) {
  pm.addPage();
  let ctx = pm.getCtx();
  const cy = pm.cursorY;

  drawHeroBanner(ctx, cy, 56, palette);
  ctx.font = `800 16px ${FONT_EN}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Answer Key  ·  Model Solutions', PAD_X + 18, cy + 28);
  if (input.language !== 'en') {
    ctx.font = `800 14.5px ${FONT_AR}`;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillText('نموذج الإجابة', PAGE_W - PAD_X - 18, cy + 28);
  }
  pm.cursorY = cy + 70;

  const objAll = [...input.mcqItems, ...input.tfItems];
  if (objAll.length > 0) {
    const cols = 5;
    const gap = 8;
    const cellW = (INNER_W - gap * (cols - 1)) / cols;
    const cellH = 28;

    for (let i = 0; i < objAll.length; i += cols) {
      if (pm.cursorY + cellH > CONTENT_MAX_Y) {
        ctx = pm.addPage();
      }
      const row = objAll.slice(i, i + cols);
      row.forEach((item, ci) => {
        const cx = PAD_X + ci * (cellW + gap);
        const ry = pm.cursorY;
        drawRoundedRect(ctx, cx, ry, cellW, cellH, 6, '#FFFFFF', palette.border, 1);
        drawRoundedRect(ctx, cx + 4, ry + 4, 34, cellH - 8, 4, palette.soft);
        ctx.font = `700 10px ${FONT_MONO}`;
        ctx.fillStyle = palette.primaryDark;
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pad2(item.num), cx + 21, ry + cellH / 2 + 0.5);

        const ans =
          item.question.type === 'mcq'
            ? getVisualCorrectLetter(item.question, input.mcqOrderMap)
            : item.question.answer
              ? 'T'
              : 'F';
        ctx.font = `800 11.5px ${FONT_MONO}`;
        ctx.fillStyle = item.question.type === 'tf' && !item.question.answer ? '#BE123C' : '#059669';
        ctx.textAlign = 'center';
        ctx.fillText(ans, cx + cellW - 22, ry + cellH / 2 + 0.5);
      });
      pm.cursorY += cellH + 6;
    }
    pm.cursorY += 14;
  }

  if (input.shortItems.length > 0) {
    if (pm.cursorY + 90 > CONTENT_MAX_Y) {
      ctx = pm.addPage();
    }
    drawSectionBanner(
      ctx,
      pm.cursorY,
      'Short Answer Key',
      input.language !== 'en' ? 'إجابات الأسئلة المقالية' : null,
      palette
    );
    pm.cursorY += 36;

    for (const item of input.shortItems) {
      const cardH = renderShortCard(
        ctx,
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        'with-answers',
        palette,
        true
      );
      pm.ensureSpace(cardH);
      ctx = pm.getCtx();
      renderShortCard(
        ctx,
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        'with-answers',
        palette,
        false
      );
      pm.cursorY += cardH + 8;
    }
  }
}

/**
 * Generates a crisp multi-page A4 PDF directly in the browser using native Canvas 2D
 * (so Arabic RTL shaping, Cairo font, and English LTR render identically across all browsers
 * without html2canvas CSS parsing errors or window.print() blocking).
 */
export async function generateQuestionsPdf(
  input: GenerateQuestionsPdfInput
): Promise<GeneratedPdfResult> {
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);
    } catch {
      // Continue with fallback fonts
    }
  }

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 4;
  measureCanvas.height = 4;
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }

  const palette = getPalette(input.accent);
  const pm = new CanvasPageManager(palette);
  pm.cursorY = drawDocumentHeader(pm.getCtx(), measureCtx, pm.cursorY, input, palette);

  // Part 1: MCQ
  if (input.mcqItems.length > 0) {
    const firstH = renderMcqCard(
      pm.getCtx(),
      measureCtx,
      pm.cursorY,
      input.mcqItems[0].num,
      input.mcqItems[0].question,
      input.language,
      input.mode,
      input.mcqOrderMap,
      palette,
      true
    );
    pm.ensureSpace(38 + Math.min(firstH, 240));
    drawSectionBanner(
      pm.getCtx(),
      pm.cursorY,
      `Part 1: Multiple Choice (${input.mcqItems.length})`,
      input.language !== 'en' ? `أسئلة الاختيار من متعدد (${input.mcqItems.length})` : null,
      palette
    );
    pm.cursorY += 36;

    for (const item of input.mcqItems) {
      const h = renderMcqCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        input.mcqOrderMap,
        palette,
        true
      );
      pm.ensureSpace(h);
      renderMcqCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        input.mcqOrderMap,
        palette,
        false
      );
      pm.cursorY += h + 8;
    }
    pm.cursorY += 4;
  }

  // Part 2: True / False
  if (input.tfItems.length > 0) {
    const firstH = renderTfCard(
      pm.getCtx(),
      measureCtx,
      pm.cursorY,
      input.tfItems[0].num,
      input.tfItems[0].question,
      input.language,
      input.mode,
      palette,
      true
    );
    pm.ensureSpace(38 + Math.min(firstH, 160));
    const partNum = input.mcqItems.length > 0 ? 2 : 1;
    drawSectionBanner(
      pm.getCtx(),
      pm.cursorY,
      `Part ${partNum}: True / False (${input.tfItems.length})`,
      input.language !== 'en' ? `أسئلة صح وخطأ (${input.tfItems.length})` : null,
      palette
    );
    pm.cursorY += 36;

    for (const item of input.tfItems) {
      const h = renderTfCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        palette,
        true
      );
      pm.ensureSpace(h);
      renderTfCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        palette,
        false
      );
      pm.cursorY += h + 7;
    }
    pm.cursorY += 4;
  }

  // Part 3: Short Answer
  if (input.shortItems.length > 0) {
    const firstH = renderShortCard(
      pm.getCtx(),
      measureCtx,
      pm.cursorY,
      input.shortItems[0].num,
      input.shortItems[0].question,
      input.language,
      input.mode,
      palette,
      true
    );
    pm.ensureSpace(38 + Math.min(firstH, 180));
    const partNum = (input.mcqItems.length > 0 ? 1 : 0) + (input.tfItems.length > 0 ? 1 : 0) + 1;
    drawSectionBanner(
      pm.getCtx(),
      pm.cursorY,
      `Part ${partNum}: Short Answer (${input.shortItems.length})`,
      input.language !== 'en' ? `الأسئلة المقالية والتعاريف (${input.shortItems.length})` : null,
      palette
    );
    pm.cursorY += 36;

    for (const item of input.shortItems) {
      const h = renderShortCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        palette,
        true
      );
      pm.ensureSpace(h);
      renderShortCard(
        pm.getCtx(),
        measureCtx,
        pm.cursorY,
        item.num,
        item.question,
        input.language,
        input.mode,
        palette,
        false
      );
      pm.cursorY += h + 8;
    }
  }

  // Optional Blank OMR Bubble Sheet Page
  if (input.mode === 'exam-blank' && input.includeBubbleSheet && input.mcqItems.length + input.tfItems.length > 0) {
    drawBubbleSheetPages(pm, input, palette);
  }

  // Optional Answer Key Page
  if (input.mode === 'exam-blank' && input.includeAnswerKey) {
    drawAnswerKeyPages(pm, measureCtx, input, palette);
  }

  const pageImages = pm.finishAndRelease();
  measureCanvas.width = 0;
  measureCanvas.height = 0;

  const totalPages = pageImages.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const [pr, pg, pb] = palette.rgbPrimary;
  const [sr, sg, sb] = palette.rgbSecondary;

  for (let i = 0; i < totalPages; i++) {
    input.onProgress?.(i + 1, totalPages);
    if (i > 0) pdf.addPage('a4', 'portrait');
    pdf.addImage(pageImages[i], 'JPEG', 0, 0, 210, 297, `p${i}`, 'FAST');

    // Branded vector footer stamped directly in PDF layer (ASCII-safe for built-in Helvetica)
    pdf.setDrawColor(216, 226, 238);
    pdf.setLineWidth(0.25);
    pdf.line(10, 287.2, 200, 287.2);
    pdf.setDrawColor(pr, pg, pb);
    pdf.setLineWidth(0.65);
    pdf.line(10, 287.2, 42, 287.2);
    pdf.setDrawColor(sr, sg, sb);
    pdf.line(168, 287.2, 200, 287.2);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.6);
    pdf.setTextColor(pr, pg, pb);
    pdf.text('CST304 - Secured Network Final Bank', 10, 292.1, { align: 'left' });

    // Branded center page number pill
    pdf.setFillColor(pr, pg, pb);
    pdf.roundedRect(96.5, 288.9, 17, 4.9, 1.5, 1.5, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.setTextColor(255, 255, 255);
    pdf.text(`${i + 1} / ${totalPages}`, 105, 292.25, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.6);
    pdf.setTextColor(100, 116, 139);
    pdf.text('Made by Mohamed Emad', 200, 292.1, { align: 'right' });

    // Free encoded string slot promptly
    pageImages[i] = '';
  }

  const safeName = input.filename.endsWith('.pdf') ? input.filename : `${input.filename}.pdf`;
  const blob = pdf.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  // Trigger immediate browser download (caller also displays a direct <a download> fallback link!)
  try {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      a.remove();
    }, 150);
  } catch {
    // Fallback link remains visible in modal
  }

  return {
    blobUrl,
    blob,
    pageCount: totalPages,
    filename: safeName,
  };
}
