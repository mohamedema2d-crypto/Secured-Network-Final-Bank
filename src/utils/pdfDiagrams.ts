import type { DiagramId, LanguageMode } from '../types';

const FONT_EN = "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif";
const FONT_AR = "'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

function rrectPath(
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

function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1.4
) {
  rrectPath(ctx, x, y, w, h, r);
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

function gradBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c1: string,
  c2: string
) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  rrectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'center',
  rtl = false
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.fillText(text, x, y);
}

function drawArrowLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 1.8,
  dashed: number[] = [],
  bothEnds = false
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dashed);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawHead = (ax: number, ay: number, angle: number) => {
    const size = 6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - size * Math.cos(angle - Math.PI / 6), ay - size * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(ax - size * Math.cos(angle + Math.PI / 6), ay - size * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  };

  const angle = Math.atan2(y2 - y1, x2 - x1);
  drawHead(x2, y2, angle);
  if (bothEnds) {
    drawHead(x1, y1, angle + Math.PI);
  }
  ctx.restore();
}

const DIAGRAM_VIEWBOX: Record<DiagramId, { w: number; h: number }> = {
  'cia-triad': { w: 640, h: 344 },
  'mitm-flow': { w: 680, h: 214 },
  'risk-workflow': { w: 660, h: 224 },
  'physical-zones': { w: 660, h: 270 },
  'doc-hierarchy': { w: 640, h: 270 },
  'segmented-network': { w: 800, h: 306 },
};

const DIAGRAM_HEADER_H = 22;

export function getPdfDiagramHeight(diagramId: DiagramId, boxWidth: number): number {
  const vb = DIAGRAM_VIEWBOX[diagramId];
  const innerW = Math.max(120, boxWidth - 16);
  const diagramH = Math.round((vb.h / vb.w) * innerW);
  return DIAGRAM_HEADER_H + diagramH + 14;
}

export function drawBlankDiagramSketchBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  language: LanguageMode,
  borderColor: string
) {
  ctx.save();
  box(ctx, x, y, w, h, 7, '#FAFCFF', borderColor, 1.1);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  rrectPath(ctx, x + 6, y + 6, w - 12, h - 12, 5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle corner guide ticks
  const label =
    language === 'ar'
      ? 'ارسم الشكل التوضيحي هنا'
      : language === 'bilingual'
        ? 'Draw the labeled diagram here  ·  ارسم الشكل التوضيحي هنا'
        : 'Draw the labeled diagram here';
  drawText(
    ctx,
    label,
    x + w / 2,
    y + h / 2,
    `600 10.5px ${FONT_AR}`,
    '#64748B',
    'center',
    language === 'ar'
  );
  ctx.restore();
}

export function drawPdfDiagram(
  ctx: CanvasRenderingContext2D,
  diagramId: DiagramId,
  x: number,
  y: number,
  boxWidth: number,
  language: LanguageMode,
  accentHex = '#1D4ED8',
  accentSoft = '#EFF6FF',
  accentBorder = '#BFDBFE'
): number {
  const showAr = language !== 'en';
  const vb = DIAGRAM_VIEWBOX[diagramId];
  const totalH = getPdfDiagramHeight(diagramId, boxWidth);

  // Outer clean diagram frame
  box(ctx, x, y, boxWidth, totalH, 8, '#F8FAFC', accentBorder, 1);

  // Header strip inside diagram frame
  ctx.save();
  rrectPath(ctx, x, y, boxWidth, totalH, 8);
  ctx.clip();
  ctx.fillStyle = accentSoft;
  ctx.fillRect(x, y, boxWidth, DIAGRAM_HEADER_H);
  ctx.restore();

  ctx.strokeStyle = accentBorder;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x, y + DIAGRAM_HEADER_H);
  ctx.lineTo(x + boxWidth, y + DIAGRAM_HEADER_H);
  ctx.stroke();

  drawText(
    ctx,
    'DIAGRAM REFERENCE',
    x + 10,
    y + DIAGRAM_HEADER_H / 2 + 0.5,
    `700 8px ${FONT_MONO}`,
    accentHex,
    'left'
  );
  if (showAr) {
    drawText(
      ctx,
      'الشكل التوضيحي',
      x + boxWidth - 10,
      y + DIAGRAM_HEADER_H / 2 + 0.5,
      `700 8.5px ${FONT_AR}`,
      accentHex,
      'right',
      true
    );
  }

  // Scale logical viewBox coordinates cleanly into inner area
  const innerX = x + 8;
  const innerY = y + DIAGRAM_HEADER_H + 6;
  const innerW = boxWidth - 16;
  const s = innerW / vb.w;

  ctx.save();
  ctx.translate(innerX, innerY);
  ctx.scale(s, s);

  if (diagramId === 'cia-triad') {
    drawCiaTriad(ctx, showAr);
  } else if (diagramId === 'mitm-flow') {
    drawMitmFlow(ctx, showAr);
  } else if (diagramId === 'risk-workflow') {
    drawRiskWorkflow(ctx, showAr, accentHex);
  } else if (diagramId === 'physical-zones') {
    drawPhysicalZones(ctx, showAr);
  } else if (diagramId === 'doc-hierarchy') {
    drawDocHierarchy(ctx, showAr);
  } else {
    drawSegmentedNetwork(ctx);
  }

  ctx.restore();
  return totalH;
}

function drawCiaTriad(ctx: CanvasRenderingContext2D, showAr: boolean) {
  // Dashed halo triangle
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(320, 66);
  ctx.lineTo(122, 268);
  ctx.lineTo(518, 268);
  ctx.closePath();
  ctx.fillStyle = 'rgba(14, 90, 138, 0.05)';
  ctx.fill();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Main triangle
  ctx.beginPath();
  ctx.moveTo(320, 76);
  ctx.lineTo(138, 262);
  ctx.lineTo(502, 262);
  ctx.closePath();
  ctx.strokeStyle = '#0E5A8A';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Corner dots
  [
    [320, 76, '#0E5A8A'],
    [138, 262, '#0F766E'],
    [502, 262, '#C96F11'],
  ].forEach(([cx, cy, color]) => {
    ctx.beginPath();
    ctx.arc(cx as number, cy as number, 5, 0, Math.PI * 2);
    ctx.fillStyle = color as string;
    ctx.fill();
  });

  // Center core circle
  const coreGrad = ctx.createLinearGradient(268, 146, 372, 250);
  coreGrad.addColorStop(0, '#0A192F');
  coreGrad.addColorStop(1, '#132A46');
  ctx.beginPath();
  ctx.arc(320, 198, 52, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.fill();
  ctx.strokeStyle = '#0E5A8A';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(320, 198, 46, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  drawText(ctx, 'DATA &', 320, 187, `700 12px ${FONT_EN}`, '#FFFFFF');
  drawText(ctx, 'NETWORK', 320, 202, `700 12px ${FONT_EN}`, '#FFFFFF');
  drawText(ctx, 'SECURITY', 320, 218, `700 9.5px ${FONT_MONO}`, '#67E8F9');

  // Confidentiality (Top)
  gradBox(ctx, 176, 14, 288, 66, 14, '#0E5A8A', '#1D4ED8');
  drawText(ctx, 'CONFIDENTIALITY', 320, 33, `700 13px ${FONT_EN}`, '#FFFFFF');
  drawText(ctx, 'Prevent unauthorized disclosure', 320, 50, `500 10px ${FONT_EN}`, '#DBEAFE');
  drawText(ctx, '(Encryption, MFA, Access Control)', 320, 65, `400 9.5px ${FONT_EN}`, '#CFFAFE');

  // Integrity (Bottom Left)
  gradBox(ctx, 18, 250, 256, 66, 14, '#0F766E', '#0D9488');
  drawText(ctx, 'INTEGRITY', 146, 269, `700 13px ${FONT_EN}`, '#FFFFFF');
  drawText(ctx, 'Prevent unauthorized alteration', 146, 286, `500 10px ${FONT_EN}`, '#F0FDFA');
  drawText(ctx, '(Hashing, Checksums, Controls)', 146, 301, `400 9.5px ${FONT_EN}`, '#CCFBF1');

  // Availability (Bottom Right)
  gradBox(ctx, 366, 250, 256, 66, 14, '#C96F11', '#EA580C');
  drawText(ctx, 'AVAILABILITY', 494, 269, `700 13px ${FONT_EN}`, '#FFFFFF');
  drawText(ctx, 'Keep services accessible', 494, 286, `500 10px ${FONT_EN}`, '#FFFBEB');
  drawText(ctx, '(Backups, Redundancy, DDoS Defense)', 494, 301, `400 9.5px ${FONT_EN}`, '#FEF3C7');

  if (showAr) {
    drawText(ctx, 'السرية', 320, 110, `700 12px ${FONT_AR}`, '#0E5A8A', 'center', true);
    drawText(ctx, 'السلامة والنزاهة', 146, 331, `700 11.5px ${FONT_AR}`, '#0F766E', 'center', true);
    drawText(ctx, 'الإتاحة والتوفر', 494, 331, `700 11.5px ${FONT_AR}`, '#C96F11', 'center', true);
  }
}

function drawMitmFlow(ctx: CanvasRenderingContext2D, showAr: boolean) {
  // Intercepted bidirectional arrows
  drawArrowLine(ctx, 195, 62, 239, 62, '#DC2626', 2.2, [5, 3], true);
  drawArrowLine(ctx, 441, 62, 485, 62, '#DC2626', 2.2, [5, 3], true);

  // Client
  box(ctx, 18, 24, 174, 76, 14, '#EBF5FF', '#2563EB', 2);
  drawText(ctx, 'CLIENT', 105, showAr ? 48 : 53, `700 13.5px ${FONT_EN}`, '#1E3A8A');
  drawText(ctx, 'Authorized User', 105, showAr ? 67 : 72, `500 10.5px ${FONT_EN}`, '#1D4ED8');
  if (showAr) drawText(ctx, 'المستخدم المصرح له', 105, 85, `600 9.8px ${FONT_AR}`, '#2563EB', 'center', true);

  // Attacker
  box(ctx, 242, 16, 196, 92, 14, '#FEF2F2', '#DC2626', 2.2);
  drawText(ctx, 'INTERCEPTED PATH', 340, 36, `700 9px ${FONT_MONO}`, '#991B1B');
  drawText(ctx, 'ATTACKER (MitM)', 340, 56, `700 13.5px ${FONT_EN}`, '#7F1D1D');
  drawText(ctx, 'Intercepts, Reads, or Alters', 340, 74, `500 10.2px ${FONT_EN}`, '#B91C1C');
  if (showAr) drawText(ctx, 'يتجسس أو يقرأ أو يعدّل البيانات', 340, 92, `600 9.6px ${FONT_AR}`, '#B91C1C', 'center', true);

  // Server
  box(ctx, 488, 24, 174, 76, 14, '#ECFDF5', '#059669', 2);
  drawText(ctx, 'SERVER', 575, showAr ? 48 : 53, `700 13.5px ${FONT_EN}`, '#064E3B');
  drawText(ctx, 'Protected Resource', 575, showAr ? 67 : 72, `500 10.5px ${FONT_EN}`, '#047857');
  if (showAr) drawText(ctx, 'السيرفر / المورد المحمي', 575, 85, `600 9.8px ${FONT_AR}`, '#047857', 'center', true);

  // Connector to Defense bar
  ctx.save();
  ctx.strokeStyle = '#0D9488';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(340, 108);
  ctx.lineTo(340, 130);
  ctx.stroke();
  ctx.restore();

  // Defense bar
  box(ctx, 42, 130, 596, 68, 14, '#E6F7F6', '#0D9488', 1.8);
  drawText(ctx, 'DEFENSE / PROTECTION', 340, 149, `700 11px ${FONT_MONO}`, '#0F766E');
  drawText(
    ctx,
    'Authenticated Encryption (HTTPS / TLS)  ·  Certificate Validation  ·  Secure Wi-Fi  ·  ARP Monitoring',
    340,
    showAr ? 168 : 172,
    `600 10.1px ${FONT_EN}`,
    '#0F172A'
  );
  if (showAr) {
    drawText(
      ctx,
      'تشفير موثّق + التحقق من الشهادات + واي فاي آمن + مراقبة ARP',
      340,
      185,
      `600 9.8px ${FONT_AR}`,
      '#0F766E',
      'center',
      true
    );
  }
}

function drawRiskWorkflow(ctx: CanvasRenderingContext2D, showAr: boolean, accentHex: string) {
  const steps = [
    { n: '1', en: 'Identify Assets', en2: '& Owners', ar: 'تحديد الأصول ومالكيها', stroke: '#0E5A8A', bg: '#E4F1F8' },
    { n: '2', en: 'Identify Threat', en2: 'Events', ar: 'تحديد أحداث التهديد', stroke: '#2563EB', bg: '#EFF6FF' },
    { n: '3', en: 'Find Weaknesses', en2: '& Exposure', ar: 'نقاط الضعف والتعرض', stroke: '#0D9488', bg: '#E6F7F6' },
    { n: '4', en: 'Estimate', en2: 'Likelihood (L)', ar: 'تقدير الاحتمالية', stroke: '#C96F11', bg: '#FEF3E6' },
    { n: '5', en: 'Estimate', en2: 'Impact (I)', ar: 'تقدير الأثر', stroke: '#DC2626', bg: '#FEF2F2' },
    { n: '6', en: 'Rate, Treat, Doc', en2: '& Reassess', ar: 'التقييم والمعالجة والتوثيق', stroke: '#0B8A55', bg: '#ECFDF5' },
  ];

  const cardW = 196;
  const cardH = showAr ? 68 : 54;
  const gapX = 24;
  const gapY = 14;
  const startX = 12;
  const startY = 10;

  steps.forEach((s, idx) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const cx = startX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);

    ctx.save();
    box(ctx, cx, cy, cardW, cardH, 10, s.bg, '#CBD5E1', 1);
    rrectPath(ctx, cx, cy, cardW, cardH, 10);
    ctx.clip();
    ctx.fillStyle = s.stroke;
    ctx.fillRect(cx, cy, cardW, 4);
    ctx.restore();

    box(ctx, cx + 10, cy + 12, 20, 20, 5, s.stroke);
    drawText(ctx, s.n, cx + 20, cy + 22.5, `700 10.5px ${FONT_MONO}`, '#FFFFFF');

    drawText(ctx, s.en, cx + 38, cy + 17, `700 11px ${FONT_EN}`, '#0F172A', 'left');
    drawText(ctx, s.en2, cx + 38, cy + 31, `700 11px ${FONT_EN}`, '#0F172A', 'left');
    if (showAr) {
      drawText(ctx, s.ar, cx + cardW - 10, cy + 52, `600 9.8px ${FONT_AR}`, '#334155', 'right', true);
    }

    // Horizontal arrows between cards in same row
    if (col < 2) {
      drawArrowLine(ctx, cx + cardW + 3, cy + cardH / 2, cx + cardW + gapX - 3, cy + cardH / 2, '#64748B', 1.6);
    }
  });

  // Response strip at bottom
  const stripY = startY + 2 * cardH + gapY + 14;
  const stripH = showAr ? 44 : 30;
  box(ctx, 12, stripY, 636, stripH, 10, '#FFFFFF', '#CBD5E1', 1.2);
  drawText(
    ctx,
    'Risk Responses:   Mitigate   ·   Avoid   ·   Transfer / Share   ·   Formally Accept',
    330,
    stripY + (showAr ? 15 : 15.5),
    `700 10.5px ${FONT_EN}`,
    accentHex
  );
  if (showAr) {
    drawText(
      ctx,
      'دورة مستمرة: تخفيف  ·  تجنّب  ·  نقل/مشاركة  ·  قبول موثّق للخطر',
      330,
      stripY + 32,
      `600 9.8px ${FONT_AR}`,
      '#475569',
      'center',
      true
    );
  }
}

function drawPhysicalZones(ctx: CanvasRenderingContext2D, showAr: boolean) {
  // Zone 1 outer
  box(ctx, 10, 8, 640, 252, 16, '#F1F5F9', '#64748B', 2);
  drawText(ctx, 'ZONE 1: PUBLIC  (Building Lobby / Reception)', 330, 27, `800 12px ${FONT_EN}`, '#0F172A');
  drawText(ctx, 'Guard  ·  CCTV  ·  Visitor Sign-In', 330, 44, `500 10.2px ${FONT_EN}`, '#334155');
  if (showAr) {
    drawText(ctx, 'منطقة عامة (اللوبي والاستقبال) — حارس أمن + كاميرات + تسجيل زوار', 330, 61, `600 9.8px ${FONT_AR}`, '#475569', 'center', true);
  }

  // Zone 2 middle
  const z2Y = showAr ? 76 : 62;
  const z2H = showAr ? 170 : 182;
  box(ctx, 38, z2Y, 584, z2H, 14, '#E4F1F8', '#0E5A8A', 2);
  drawText(ctx, 'ZONE 2: CONTROLLED  (Staff Offices / Computer Labs)', 330, z2Y + 19, `800 12px ${FONT_EN}`, '#0A3A5C');
  drawText(ctx, 'Badge Reader  ·  Turnstile  ·  Escort', 330, z2Y + 36, `500 10.2px ${FONT_EN}`, '#0E5A8A');
  if (showAr) {
    drawText(ctx, 'منطقة محكومة (المكاتب والمعامل) — كارت دخول + بوابة دوارة + مرافقة', 330, z2Y + 53, `600 9.8px ${FONT_AR}`, '#0E5A8A', 'center', true);
  }

  // Zone 3 inner restricted
  const z3Y = z2Y + (showAr ? 68 : 54);
  const z3H = z2H - (showAr ? 84 : 70);
  box(ctx, 68, z3Y, 524, z3H, 12, '#0A192F', '#C96F11', 2.2);
  drawText(ctx, 'ZONE 3: RESTRICTED  (Data Center / Server Room)', 330, z3Y + 22, `800 12px ${FONT_EN}`, '#FBBF24');
  drawText(
    ctx,
    'Mantrap · Locked Racks · Biometrics · Fire Suppression · UPS · HVAC · Door Alarm',
    330,
    z3Y + 42,
    `500 9.6px ${FONT_EN}`,
    '#E2E8F0'
  );
  if (showAr) {
    drawText(
      ctx,
      'منطقة محظورة (غرفة السيرفرات) — مانتراب + أقفال + بصمة + إطفاء حريق + UPS + تكييف + إنذار',
      330,
      z3Y + 62,
      `600 9.5px ${FONT_AR}`,
      '#FDE68A',
      'center',
      true
    );
  }
}

function drawDocHierarchy(ctx: CanvasRenderingContext2D, showAr: boolean) {
  const tiers = [
    { num: '1', title: 'POLICY', desc: 'Management intent (What & why)', ar: 'السياسة — نية الإدارة (إيه وليه)', w: 368, c1: '#0B2D48', c2: '#0E4A73' },
    { num: '2', title: 'STANDARD', desc: 'Mandatory minimum requirements', ar: 'المعيار — الحد الأدنى الإلزامي', w: 452, c1: '#0E5A8A', c2: '#0284C7' },
    { num: '3', title: 'PROCEDURE', desc: 'Step-by-step instructions', ar: 'الإجراء — خطوات التنفيذ بالتفصيل', w: 536, c1: '#0F766E', c2: '#0D9488' },
    { num: '4', title: 'GUIDELINE', desc: 'Recommended good practice', ar: 'الدليل الإرشادي — نصائح وممارسات مستحبة', w: 620, c1: '#C96F11', c2: '#EA580C' },
  ];

  const tierH = showAr ? 54 : 48;
  const gap = 8;
  let cy = 8;

  tiers.forEach((t) => {
    const tx = (640 - t.w) / 2;
    gradBox(ctx, tx, cy, t.w, tierH, 10, t.c1, t.c2);

    const lineY = showAr ? cy + 20 : cy + tierH / 2 + 0.5;
    drawText(
      ctx,
      `${t.num}.  ${t.title}  —  ${t.desc}`,
      320,
      lineY,
      `700 11.5px ${FONT_EN}`,
      '#FFFFFF'
    );
    if (showAr) {
      drawText(ctx, t.ar, 320, cy + 39, `600 10px ${FONT_AR}`, 'rgba(255,255,255,0.92)', 'center', true);
    }
    cy += tierH + gap;
  });

  drawText(
    ctx,
    showAr ? '↑ أعلى (استراتيجي)' : '↑ Highest (Strategic)',
    22,
    cy + 6,
    `600 10px ${FONT_AR}`,
    '#475569',
    'left',
    showAr
  );
  drawText(
    ctx,
    showAr ? '↓ أدنى (عملي وإرشادي)' : '↓ Lowest (Practical)',
    618,
    cy + 6,
    `600 10px ${FONT_AR}`,
    '#475569',
    'right',
    showAr
  );
}

function drawSegmentedNetwork(ctx: CanvasRenderingContext2D) {
  // Internal VLANs dashed frame
  ctx.save();
  ctx.setLineDash([6, 4]);
  box(ctx, 600, 14, 186, 186, 14, 'rgba(14, 90, 138, 0.05)', '#0E5A8A', 1.8);
  ctx.setLineDash([]);
  ctx.restore();
  drawText(ctx, 'INTERNAL VLANs', 693, 31, `700 10px ${FONT_MONO}`, '#0E5A8A');

  // Connections
  drawArrowLine(ctx, 113, 112, 136, 112, '#64748B', 1.9, [], true);
  drawArrowLine(ctx, 245, 112, 268, 112, '#64748B', 1.9, [], true);
  drawArrowLine(ctx, 412, 112, 438, 112, '#64748B', 1.9, [], true);
  // Core Switch -> 4 VLANs
  [60, 96, 132, 168].forEach((vy) => {
    drawArrowLine(ctx, 566, 112, 613, vy, '#64748B', 1.7);
  });
  // Firewall -> DMZ
  drawArrowLine(ctx, 340, 154, 340, 196, '#64748B', 1.8, [], true);
  // Core Switch -> SIEM
  drawArrowLine(ctx, 503, 148, 503, 196, '#64748B', 1.7, [4, 3]);
  // Air-gap dashed line to backup
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = '#0B8A55';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(566, 229);
  ctx.lineTo(600, 229);
  ctx.stroke();
  ctx.restore();
  drawText(ctx, '✕', 583, 219, `700 11px ${FONT_EN}`, '#0B8A55');

  // INTERNET
  box(ctx, 12, 82, 100, 60, 12, '#FEF2F2', '#DC2626', 2);
  drawText(ctx, 'INTERNET', 62, 105, `700 11px ${FONT_EN}`, '#991B1B');
  drawText(ctx, 'Untrusted', 62, 122, `500 9.5px ${FONT_EN}`, '#DC2626');

  // Edge Router
  box(ctx, 138, 82, 106, 60, 12, '#F1F5F9', '#64748B', 1.8);
  drawText(ctx, 'Edge Router', 191, 105, `700 11px ${FONT_EN}`, '#0F172A');
  drawText(ctx, 'Boundary', 191, 122, `500 9.5px ${FONT_EN}`, '#475569');

  // Next-Gen Firewall
  box(ctx, 270, 72, 140, 80, 12, '#FEF3E6', '#C96F11', 2.2);
  drawText(ctx, 'Next-Gen Firewall', 340, 96, `700 11.8px ${FONT_EN}`, '#7C2D12');
  drawText(ctx, 'IDS / IPS + Rules', 340, 114, `500 9.5px ${FONT_EN}`, '#B45309');
  drawText(ctx, 'Default-Deny', 340, 131, `700 9px ${FONT_MONO}`, '#92400E');

  // Core Switch
  box(ctx, 440, 78, 126, 68, 12, '#E4F1F8', '#0E5A8A', 2);
  drawText(ctx, 'Core Switch', 503, 104, `700 11.5px ${FONT_EN}`, '#0A3A5C');
  drawText(ctx, '+ NAC (802.1X)', 503, 121, `500 9.5px ${FONT_EN}`, '#0E5A8A');

  // 4 Internal VLAN boxes
  [
    { y: 46, label: 'Staff VLAN' },
    { y: 82, label: 'Student VLAN' },
    { y: 118, label: 'Server VLAN' },
    { y: 154, label: 'Guest VLAN' },
  ].forEach((v) => {
    box(ctx, 616, v.y, 154, 28, 8, '#FFFFFF', '#0E5A8A', 1.3);
    drawText(ctx, v.label, 693, v.y + 14.5, `600 10.5px ${FONT_EN}`, '#1E293B');
  });

  // DMZ Zone
  box(ctx, 270, 198, 140, 62, 12, '#E2F5F2', '#0D9488', 2);
  drawText(ctx, 'DMZ ZONE', 340, 221, `700 11.5px ${FONT_EN}`, '#0F766E');
  drawText(ctx, 'Public Web & App Servers', 340, 239, `500 9.5px ${FONT_EN}`, '#115E59');

  // SIEM / Logs
  box(ctx, 440, 198, 126, 62, 12, '#EEF2FF', '#4F46E5', 1.8);
  drawText(ctx, 'SIEM / Logs', 503, 221, `700 11.5px ${FONT_EN}`, '#312E81');
  drawText(ctx, 'Central Monitoring', 503, 239, `500 9.5px ${FONT_EN}`, '#4338CA');

  // Isolated Backup
  box(ctx, 600, 206, 186, 48, 12, '#ECFDF5', '#0B8A55', 2);
  drawText(ctx, 'Isolated Backup', 693, 223, `700 11px ${FONT_EN}`, '#064E3B');
  drawText(ctx, 'Offline / Immutable', 693, 239, `500 9.5px ${FONT_EN}`, '#047857');

  // Key Rules footer bar
  box(ctx, 20, 272, 760, 25, 8, '#F1F5F9', '#CBD5E1', 1);
  drawText(
    ctx,
    'Key Rules:  Default-Deny Between Segments  ·  MFA for Admins  ·  Centralized SIEM Logs  ·  Offline Immutable Backups',
    400,
    285,
    `600 9.8px ${FONT_EN}`,
    '#334155'
  );
}
