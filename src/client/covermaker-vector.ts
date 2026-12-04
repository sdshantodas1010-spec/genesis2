import { jsPDF } from 'jspdf';
import {
  CoverData,
  CoverPalette,
  FontPairId,
  LayoutMetrics,
  computeLayoutMetrics,
  fmtDate,
  formatDepartment,
  getDesignPalette,
  getEffectiveMeta,
  getSustCrestCompactJpeg,
} from './covermaker-shared';

const PX_TO_MM = 210 / 794;
const PX_TO_PT = 0.75;
const A4_W = 210;
const A4_H = 297;

type PdfFont = 'times' | 'helvetica' | 'courier';

const mm = (px: number) => px * PX_TO_MM;
const pt = (px: number) => px * PX_TO_PT;
const capOffsetMm = (sizePt: number) => sizePt * 0.352778 * 0.86;
const lineStepMm = (sizePt: number, factor = 1.34) => sizePt * 0.352778 * factor;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(hexA: string, hexB: string, weightA: number): [number, number, number] {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  return [
    Math.round(r1 * w + r2 * (1 - w)),
    Math.round(g1 * w + g2 * (1 - w)),
    Math.round(b1 * w + b2 * (1 - w)),
  ];
}

function setFill(doc: jsPDF, rgb: [number, number, number]) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setStroke(doc: jsPDF, rgb: [number, number, number]) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

function setTxt(doc: jsPDF, rgb: [number, number, number]) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function hasNonLatin(text: string): boolean {
  return /[^\u0000-\u00FF]/.test(text);
}

function resolvePdfFonts(fontPair: FontPairId, designId: string): {
  body: PdfFont;
  title: PdfFont;
  label: PdfFont;
} {
  switch (fontPair) {
    case 'sans':
      return { body: 'helvetica', title: 'helvetica', label: 'helvetica' };
    case 'editorial':
      return { body: 'times', title: 'helvetica', label: 'times' };
    case 'oxford':
      return { body: 'times', title: 'times', label: 'times' };
    case 'tech':
      return { body: 'helvetica', title: 'helvetica', label: 'courier' };
    case 'serif':
    default: {
      const serifTitle =
        designId === 'classic-clean' ||
        designId === 'ornamental-bioscience' ||
        designId === 'botanical-crimson-seal';
      return { body: 'times', title: serifTitle ? 'times' : 'helvetica', label: 'times' };
    }
  }
}

function renderUnicodeLinePng(
  text: string,
  fontPt: number,
  bold: boolean,
  colorRgb: [number, number, number],
  fontName: PdfFont
): { dataUrl: string; wMm: number; hMm: number } | null {
  try {
    const pxFont = (fontPt / 0.75) * 3;
    const fam =
      fontName === 'times'
        ? "'Source Serif 4', 'Noto Sans Bengali', serif"
        : fontName === 'courier'
          ? "'JetBrains Mono', 'Noto Sans Bengali', monospace"
          : "'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif";
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.font = `${bold ? '700' : '400'} ${pxFont}px ${fam}`;
    const wPx = Math.ceil(ctx.measureText(text).width) + 12;
    const hPx = Math.ceil(pxFont * 1.38);
    c.width = Math.max(4, wPx);
    c.height = Math.max(4, hPx);
    ctx.font = `${bold ? '700' : '400'} ${pxFont}px ${fam}`;
    ctx.fillStyle = `rgb(${colorRgb[0]},${colorRgb[1]},${colorRgb[2]})`;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 2, hPx / 2);
    return {
      dataUrl: c.toDataURL('image/png'),
      wMm: (c.width / 3) * PX_TO_MM,
      hMm: (c.height / 3) * PX_TO_MM,
    };
  } catch {
    return null;
  }
}

function measureTextHeight(
  doc: jsPDF,
  text: string,
  font: PdfFont,
  style: 'normal' | 'bold' | 'italic',
  sizePt: number,
  maxWidth?: number,
  lineFactor = 1.34
): number {
  const safe = (text || '').trim();
  if (!safe) return 0;
  doc.setFont(font, style);
  doc.setFontSize(sizePt);
  const lines = maxWidth ? (doc.splitTextToSize(safe, maxWidth) as string[]) : [safe];
  return Math.max(1, lines.length) * lineStepMm(sizePt, lineFactor);
}

/**
 * Draws text whose visual top starts at `topY` (matching HTML top margins cleanly, never colliding upward into crests).
 */
function drawTextTop(
  doc: jsPDF,
  text: string,
  x: number,
  topY: number,
  opts: {
    font: PdfFont;
    style?: 'normal' | 'bold' | 'italic';
    sizePt: number;
    color: [number, number, number];
    align?: 'left' | 'center' | 'right';
    maxWidth?: number;
    lineFactor?: number;
  }
): number {
  const safe = text || '';
  if (!safe.trim()) return 0;
  const style = opts.style || 'normal';
  const factor = opts.lineFactor || 1.34;
  doc.setFont(opts.font, style);
  doc.setFontSize(opts.sizePt);
  setTxt(doc, opts.color);

  const lineH = lineStepMm(opts.sizePt, factor);
  const lines: string[] = opts.maxWidth
    ? (doc.splitTextToSize(safe, opts.maxWidth) as string[])
    : [safe];

  let curBaseline = topY + capOffsetMm(opts.sizePt);
  for (const ln of lines) {
    if (hasNonLatin(ln)) {
      const img = renderUnicodeLinePng(ln, opts.sizePt, style === 'bold', opts.color, opts.font);
      if (img) {
        let drawX = x;
        if (opts.align === 'center') drawX = x - img.wMm / 2;
        else if (opts.align === 'right') drawX = x - img.wMm;
        doc.addImage(img.dataUrl, 'PNG', drawX, curBaseline - img.hMm * 0.72, img.wMm, img.hMm, undefined, 'FAST');
        curBaseline += lineH;
        continue;
      }
    }
    doc.text(ln, x, curBaseline, { align: opts.align || 'left' });
    curBaseline += lineH;
  }
  return lines.length * lineH;
}

function measureLabelValueHeight(
  doc: jsPDF,
  label: string,
  value: string,
  maxWidth: number,
  opts: {
    labelFont: PdfFont;
    valueFont: PdfFont;
    sizePt: number;
    labelBold?: boolean;
    valueBold?: boolean;
  }
): number {
  const lineH = lineStepMm(opts.sizePt, 1.4);
  const val = value || '';
  doc.setFont(opts.labelFont, opts.labelBold ? 'bold' : 'normal');
  doc.setFontSize(opts.sizePt);
  const labelW = doc.getTextWidth(label);
  doc.setFont(opts.valueFont, opts.valueBold ? 'bold' : 'normal');
  const valW = doc.getTextWidth(val);
  if (labelW + valW <= maxWidth) return lineH;

  const firstAvail = Math.max(18, maxWidth - labelW);
  const words = val.split(/\s+/).filter(Boolean);
  let firstLine = '';
  const restWords: string[] = [];
  let overflowed = false;
  for (const w of words) {
    const cand = firstLine ? `${firstLine} ${w}` : w;
    if (!overflowed && doc.getTextWidth(cand) <= firstAvail) {
      firstLine = cand;
    } else {
      overflowed = true;
      restWords.push(w);
    }
  }
  if (!restWords.length) return lineH;
  const restLines = doc.splitTextToSize(restWords.join(' '), maxWidth) as string[];
  return lineH + Math.max(1, restLines.length) * lineH;
}

function drawLabelValueTop(
  doc: jsPDF,
  label: string,
  value: string,
  x: number,
  topY: number,
  maxWidth: number,
  opts: {
    labelFont: PdfFont;
    valueFont: PdfFont;
    sizePt: number;
    labelBold?: boolean;
    valueBold?: boolean;
    labelColor: [number, number, number];
    valueColor: [number, number, number];
  }
): number {
  const lineH = lineStepMm(opts.sizePt, 1.4);
  const val = value || '';
  const combined = `${label}${val}`;

  if (hasNonLatin(combined)) {
    return drawTextTop(doc, combined, x, topY, {
      font: opts.valueFont,
      style: opts.labelBold ? 'bold' : 'normal',
      sizePt: opts.sizePt,
      color: opts.valueColor,
      maxWidth,
      lineFactor: 1.4,
    });
  }

  doc.setFont(opts.labelFont, opts.labelBold ? 'bold' : 'normal');
  doc.setFontSize(opts.sizePt);
  const labelW = doc.getTextWidth(label);

  doc.setFont(opts.valueFont, opts.valueBold ? 'bold' : 'normal');
  const valW = doc.getTextWidth(val);

  const baseY = topY + capOffsetMm(opts.sizePt);

  if (labelW + valW <= maxWidth) {
    doc.setFont(opts.labelFont, opts.labelBold ? 'bold' : 'normal');
    setTxt(doc, opts.labelColor);
    doc.text(label, x, baseY);
    if (val) {
      doc.setFont(opts.valueFont, opts.valueBold ? 'bold' : 'normal');
      setTxt(doc, opts.valueColor);
      doc.text(val, x + labelW, baseY);
    }
    return lineH;
  }

  const firstAvail = Math.max(18, maxWidth - labelW);
  const words = val.split(/\s+/).filter(Boolean);
  let firstLine = '';
  const restWords: string[] = [];
  let overflowed = false;
  doc.setFont(opts.valueFont, opts.valueBold ? 'bold' : 'normal');
  for (const w of words) {
    const cand = firstLine ? `${firstLine} ${w}` : w;
    if (!overflowed && doc.getTextWidth(cand) <= firstAvail) {
      firstLine = cand;
    } else {
      overflowed = true;
      restWords.push(w);
    }
  }

  doc.setFont(opts.labelFont, opts.labelBold ? 'bold' : 'normal');
  setTxt(doc, opts.labelColor);
  doc.text(label, x, baseY);
  if (firstLine) {
    doc.setFont(opts.valueFont, opts.valueBold ? 'bold' : 'normal');
    setTxt(doc, opts.valueColor);
    doc.text(firstLine, x + labelW, baseY);
  }
  let usedH = lineH;
  if (restWords.length) {
    usedH += drawTextTop(doc, restWords.join(' '), x, topY + lineH, {
      font: opts.valueFont,
      style: opts.valueBold ? 'bold' : 'normal',
      sizePt: opts.sizePt,
      color: opts.valueColor,
      maxWidth,
      lineFactor: 1.4,
    });
  }
  return usedH;
}

function drawCrestImage(
  doc: jsPDF,
  dataUrl: string,
  cx: number,
  topY: number,
  boxW: number,
  boxH: number
) {
  if (!dataUrl) return;
  try {
    const props = doc.getImageProperties(dataUrl);
    const fmt = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    const ratio = (props.width || 1) / (props.height || 1);
    let drawW = boxW;
    let drawH = boxW / ratio;
    if (drawH > boxH) {
      drawH = boxH;
      drawW = boxH * ratio;
    }
    const dx = cx - drawW / 2;
    const dy = topY + (boxH - drawH) / 2;
    doc.addImage(dataUrl, fmt, dx, dy, drawW, drawH, undefined, 'FAST');
  } catch {
    // ignore invalid image
  }
}

function drawCrestCluster(
  doc: jsPDF,
  data: CoverData,
  pal: CoverPalette,
  centerX: number,
  topY: number,
  crestSizePx: number,
  variant: 'classic' | 'ornamental' | 'circle'
): { heightMm: number; widthMm: number } {
  const wMm = mm(crestSizePx);
  const hMm = mm(Math.round(crestSizePx * 1.1));
  const sustUrl = getSustCrestCompactJpeg();
  const customUrl = data.customLogoDataUrl;

  const drawFrame = (x: number, y: number, w: number, h: number): number => {
    if (variant === 'ornamental') {
      setFill(doc, [255, 255, 255]);
      setStroke(doc, hexToRgb(pal.accentWarm));
      doc.setLineWidth(0.45);
      doc.roundedRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6, 2.4, 2.4, 'FD');
      return 0.9;
    }
    if (variant === 'circle') {
      const r = Math.max(w, h) * 0.55;
      setFill(doc, [255, 255, 255]);
      setStroke(doc, mixRgb(pal.cardBorder, '#94A3B8', 0.7));
      doc.setLineWidth(0.42);
      doc.circle(x + w / 2, y + h / 2, r, 'FD');
      return Math.max(0, r - h / 2) + 0.4;
    }
    return 0;
  };

  if (customUrl && data.customLogoMode === 'replace') {
    const extraPad = drawFrame(centerX - wMm / 2, topY + (variant === 'circle' ? 1.6 : 0), wMm, hMm);
    drawCrestImage(doc, customUrl, centerX, topY + (variant === 'circle' ? 1.6 : 0), wMm, hMm);
    return { heightMm: hMm + extraPad * 2, widthMm: wMm + extraPad * 2 };
  }

  if (customUrl && data.customLogoMode === 'beside') {
    const gap = 5.5;
    const itemW = wMm * 0.88;
    const itemH = hMm * 0.88;
    const cy = topY + (variant === 'circle' ? 1.6 : 0);
    const leftCx = centerX - itemW / 2 - gap / 2;
    const rightCx = centerX + itemW / 2 + gap / 2;
    const extraPad = drawFrame(leftCx - itemW / 2, cy, itemW, itemH);
    drawCrestImage(doc, sustUrl, leftCx, cy, itemW, itemH);
    setStroke(doc, mixRgb(pal.cardBorder, '#94A3B8', 0.6));
    doc.setLineWidth(0.35);
    doc.line(centerX, cy + 2, centerX, cy + itemH - 2);
    drawFrame(rightCx - itemW / 2, cy, itemW, itemH);
    drawCrestImage(doc, customUrl, rightCx, cy, itemW, itemH);
    return { heightMm: itemH + extraPad * 2, widthMm: itemW * 2 + gap + extraPad * 2 };
  }

  const shiftY = variant === 'circle' ? 1.6 : 0;
  const extraPad = drawFrame(centerX - wMm / 2, topY + shiftY, wMm, hMm);
  drawCrestImage(doc, sustUrl, centerX, topY + shiftY, wMm, hMm);
  return { heightMm: hMm + extraPad * 2, widthMm: wMm + extraPad * 2 };
}

function drawHexagon(doc: jsPDF, cx: number, cy: number, r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  for (let i = 0; i < 6; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % 6];
    doc.line(p1[0], p1[1], p2[0], p2[1]);
  }
}

function drawDesignBackdrop(
  doc: jsPDF,
  designId: string,
  pal: CoverPalette,
  metrics: LayoutMetrics,
  bannerHeightMm: number
) {
  const bgRgb = mixRgb(pal.pageBg, pal.pageBgGradEnd, 0.72);
  setFill(doc, bgRgb);
  doc.rect(0, 0, A4_W, A4_H, 'F');

  const motifLight = mixRgb(pal.motif, pal.pageBg, 0.22);
  const motifMid = mixRgb(pal.motif, pal.pageBg, 0.35);

  if (designId === 'bio-helix') {
    setStroke(doc, motifLight);
    doc.setLineWidth(0.55);
    drawHexagon(doc, mm(56), mm(642), mm(20));
    drawHexagon(doc, mm(96), mm(666), mm(20));
    drawHexagon(doc, mm(730), mm(512), mm(20));
    drawHexagon(doc, mm(765), mm(536), mm(20));

    // Subtle top-right corner helix kept strictly outside centered header text
    const ox = 193;
    const oy = 6;
    const steps = 6;
    const amp = 3.8;
    const stepH = 4.4;
    setStroke(doc, motifMid);
    doc.setLineWidth(0.75);
    for (let i = 0; i < steps; i++) {
      const y1 = oy + i * stepH;
      const y2 = y1 + stepH;
      const p1 = Math.sin(i * 0.9) * amp;
      const p2 = Math.sin((i + 1) * 0.9) * amp;
      doc.line(ox + p1, y1, ox + p2, y2);
      doc.line(ox - p1, y1, ox - p2, y2);
      if (i % 2 === 0) {
        doc.setLineWidth(0.38);
        doc.line(ox + p1, y1, ox - p1, y1);
        doc.setLineWidth(0.75);
      }
    }
  } else if (designId === 'tech-circuit') {
    setStroke(doc, mixRgb(pal.motif, '#FFFFFF', 0.48));
    setFill(doc, [255, 255, 255]);
    doc.setLineWidth(0.45);
    doc.lines([[0, 24], [8, 8], [0, 22]], 6.5, 0, [1, 1], 'S');
    doc.circle(14.5, 55, 1.1, 'FD');
    doc.lines([[0, 18], [8, 8], [0, 20]], 12.5, 0, [1, 1], 'S');
    doc.circle(20.5, 47, 1.1, 'FD');
    doc.lines([[8, 0], [8, 8], [13, 0]], 0, 39, [1, 1], 'S');
    doc.circle(30, 47, 1.1, 'FD');
    doc.lines([[0, 26], [-8, 8], [0, 22]], 203.5, 0, [1, 1], 'S');
    doc.circle(195.5, 57, 1.1, 'FD');
    doc.lines([[-10, 0], [-9, 9], [-13, 0]], 210, 37, [1, 1], 'S');
    doc.circle(177, 46, 1.1, 'FD');
  } else if (designId === 'ornamental-bioscience') {
    setStroke(doc, motifLight);
    doc.setLineWidth(0.5);
    doc.circle(22, 25, 14, 'S');
    doc.circle(22, 25, 6, 'S');
    doc.circle(51, 13, 6.5, 'S');
    doc.circle(179, 29, 4.5, 'S');
    doc.line(179, 24.5, 175, 11);
    doc.line(183, 27, 197, 17);
    doc.circle(14, 221, 14, 'S');
  } else if (designId === 'emerald-crest-banner') {
    setFill(doc, hexToRgb(pal.primary));
    doc.rect(0, 0, A4_W, bannerHeightMm, 'F');
    setFill(doc, hexToRgb(pal.accentWarm));
    doc.rect(0, bannerHeightMm, A4_W, 1.1, 'F');
  } else if (designId === 'genomic-double-strand') {
    const barW = mm(54);
    setFill(doc, hexToRgb(pal.primary));
    doc.rect(0, 0, barW, A4_H, 'F');
    setStroke(doc, mixRgb(pal.accentWarm, '#FFFFFF', 0.45));
    doc.setLineWidth(0.55);
    for (let y = 16; y < 120; y += 16) {
      doc.line(4.5, y, barW - 4.5, y + 8);
      doc.line(barW - 4.5, y, 4.5, y + 8);
    }
    setFill(doc, hexToRgb(pal.accentWarm));
    doc.circle(barW / 2, A4_H - 12, 1.4, 'F');
  } else if (designId === 'swiss-minimal-grid') {
    const left1 = mm(metrics.frameInsetLeft);
    const inset = mm(22);
    setStroke(doc, hexToRgb(pal.primary));
    doc.setLineWidth(0.55);
    doc.rect(left1, inset, A4_W - left1 - inset, A4_H - inset * 2, 'S');
    setStroke(doc, mixRgb(pal.secondary, '#94A3B8', 0.45));
    doc.setLineWidth(0.28);
    doc.rect(left1 + 1.6, inset + 1.6, A4_W - left1 - inset - 3.2, A4_H - (inset + 1.6) * 2, 'S');
  } else if (designId === 'sapphire-modern-card') {
    setStroke(doc, motifLight);
    doc.setLineWidth(0.55);
    drawHexagon(doc, mm(60), mm(57), mm(34));
    drawHexagon(doc, mm(120), mm(57), mm(34));
    drawHexagon(doc, mm(90), mm(109), mm(34));
    drawHexagon(doc, mm(690), mm(987), mm(34));
    drawHexagon(doc, mm(750), mm(987), mm(34));
    drawHexagon(doc, mm(720), mm(1039), mm(34));
  } else if (designId === 'botanical-crimson-seal') {
    const leftOut = mm(metrics.frameInsetLeft);
    const out = mm(22);
    setStroke(doc, mixRgb(pal.cardBorder, '#D6D3D1', 0.35));
    doc.setLineWidth(0.3);
    doc.rect(leftOut + 1.2, out + 1.2, A4_W - leftOut - out - 2.4, A4_H - (out + 1.2) * 2, 'S');
    const bLen = 11.5;
    const bx1 = leftOut;
    const bx2 = A4_W - out;
    const by1 = out;
    const by2 = A4_H - out;
    setStroke(doc, hexToRgb(pal.primary));
    doc.setLineWidth(0.95);
    doc.line(bx1, by1, bx1 + bLen, by1);
    doc.line(bx1, by1, bx1, by1 + bLen);
    doc.line(bx2 - bLen, by1, bx2, by1);
    doc.line(bx2, by1, bx2, by1 + bLen);
    doc.line(bx1, by2, bx1 + bLen, by2);
    doc.line(bx1, by2 - bLen, bx1, by2);
    doc.line(bx2 - bLen, by2, bx2, by2);
    doc.line(bx2, by2 - bLen, bx2, by2);
  } else if (designId === 'molecular-hexagon-lab') {
    setStroke(doc, motifLight);
    doc.setLineWidth(0.55);
    drawHexagon(doc, mm(722), mm(48), mm(32));
    drawHexagon(doc, mm(754), mm(102), mm(32));
    drawHexagon(doc, mm(690), mm(102), mm(32));
    setFill(doc, motifLight);
    doc.circle(mm(722), mm(48), 2.5, 'F');
  }
}

function drawBindingGuideLine(doc: jsPDF, bindingShift: boolean) {
  const xBind = 13;
  doc.saveGraphicsState();
  setStroke(doc, [185, 28, 28]);
  doc.setLineWidth(0.35);
  (doc as any).setLineDashPattern?.([2.4, 1.8], 0);
  doc.line(xBind, 4, xBind, A4_H - 4);
  (doc as any).setLineDashPattern?.([], 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  setTxt(doc, [185, 28, 28]);
  doc.text(bindingShift ? '13mm BINDING MARGIN SHIFT' : '13mm BINDING MARGIN', xBind - 2.2, 46, {
    angle: 90,
  });
  doc.restoreGraphicsState();
}

export function generateVectorPdf(data: CoverData): { blob: Blob; doc: jsPDF } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const designId = data.designId || 'classic-clean';
  const pal = getDesignPalette(designId, data.themePalette);
  const metrics = computeLayoutMetrics(data);
  const meta = getEffectiveMeta(data);

  const fonts = resolvePdfFonts(data.fontPair, designId);
  const baseFont = fonts.body;
  const titleFont = fonts.title;
  const labelFont = fonts.label;

  const dept = formatDepartment(meta.department, data.customBatchMode);
  const teacherDept = formatDepartment(data.teacherDepartment || meta.department, data.customBatchMode);
  const coTeacherDept = formatDepartment(
    data.coTeacherDepartment || data.teacherDepartment || meta.department,
    data.customBatchMode
  );
  const semSuffix = meta.semester ? ` (${meta.semester})` : '';

  const isRibbon = designId === 'genomic-double-strand';
  const isBanner = designId === 'emerald-crest-banner';
  const leftMm = isRibbon ? mm(54 + 44 + (data.bindingShift ? 34 : 0)) : mm(metrics.padLeft);
  const rightMm = mm(metrics.padRight);
  const contentW = A4_W - leftMm - rightMm;
  const centerX = leftMm + contentW / 2;

  // Pre-calculate banner height for emerald-crest-banner so text never clips!
  let bannerH = mm(174 * Math.min(1.05, metrics.spaceScale + 0.04));
  const hasCustomBeside = Boolean(data.customLogoDataUrl && data.customLogoMode === 'beside');
  if (isBanner) {
    const crestSize = Math.round(metrics.crestSize * 0.85);
    const crestW = mm(crestSize);
    const crestH = mm(Math.round(crestSize * 1.1));
    const logoBoxW = hasCustomBeside ? crestW * 0.88 * 2 + 5.5 + 5 : crestW + 5;
    const txtW = contentW - logoBoxW - 7;
    const uH = measureTextHeight(doc, meta.universityName, baseFont, 'bold', pt(metrics.uniFs), txtW, 1.24);
    const dH = measureTextHeight(doc, dept, baseFont, 'bold', pt(metrics.deptFs * 0.94), txtW, 1.24);
    const contentNeed = Math.max(crestH + 4.5, uH + (dH ? dH + 2 : 0)) + 13;
    bannerH = Math.max(bannerH, contentNeed);
  }

  drawDesignBackdrop(doc, designId, pal, metrics, bannerH);

  let y = mm(metrics.padTop);
  const textMainRgb = hexToRgb(pal.textMain);
  const textMutedRgb = hexToRgb(pal.textMuted);
  const primaryRgb = hexToRgb(pal.primary);
  const secRgb = hexToRgb(pal.secondary);
  const warmRgb = hexToRgb(pal.accentWarm);

  // 1. HEADER SECTION
  if (isBanner) {
    const crestSize = Math.round(metrics.crestSize * 0.85);
    const crestW = mm(crestSize);
    const crestH = mm(Math.round(crestSize * 1.1));
    const boxW = hasCustomBeside ? crestW * 0.88 * 2 + 10.5 : crestW + 5;
    const boxH = crestH + 4.5;
    const boxX = leftMm;
    const boxY = Math.max(5.5, (bannerH - boxH) / 2);

    setFill(doc, [255, 255, 255]);
    doc.roundedRect(boxX, boxY, boxW, boxH, 3, 3, 'F');
    drawCrestCluster(doc, data, pal, boxX + boxW / 2, boxY + 2.25, crestSize, 'ornamental');

    const txtX = boxX + boxW + 6;
    const txtW = A4_W - txtX - rightMm;
    const uH = measureTextHeight(doc, meta.universityName, baseFont, 'bold', pt(metrics.uniFs), txtW, 1.24);
    const dH = measureTextHeight(doc, dept, baseFont, 'bold', pt(metrics.deptFs * 0.94), txtW, 1.24);
    const totalTxtH = uH + (dH ? dH + 1.8 : 0);
    let hy = Math.max(5.5, (bannerH - totalTxtH) / 2);

    hy += drawTextTop(doc, meta.universityName, txtX, hy, {
      font: baseFont,
      style: 'bold',
      sizePt: pt(metrics.uniFs),
      color: [255, 255, 255],
      maxWidth: txtW,
      lineFactor: 1.24,
    });
    if (dept) {
      drawTextTop(doc, dept, txtX, hy + 1.8, {
        font: baseFont,
        style: 'bold',
        sizePt: pt(metrics.deptFs * 0.94),
        color: mixRgb('#FFFFFF', pal.accentWarm, 0.82),
        maxWidth: txtW,
        lineFactor: 1.24,
      });
    }
    y = bannerH + mm(28 * metrics.spaceScale);
  } else if (isRibbon) {
    const crestSize = Math.round(metrics.crestSize * 0.88);
    const crestW = mm(crestSize);
    const clusterW = hasCustomBeside ? crestW * 0.88 * 2 + 5.5 : crestW;
    const txtW = contentW - clusterW - 7;
    const ch = drawCrestCluster(doc, data, pal, A4_W - rightMm - clusterW / 2, y, crestSize, 'classic').heightMm;
    let ty = y + 2;
    ty += drawTextTop(doc, meta.universityName, leftMm, ty, {
      font: baseFont,
      style: 'bold',
      sizePt: pt(metrics.uniFs * 0.94),
      color: textMainRgb,
      maxWidth: txtW,
      lineFactor: 1.24,
    });
    let dH = 0;
    if (dept) {
      dH = drawTextTop(doc, dept, leftMm, ty + 1.4, {
        font: baseFont,
        style: 'bold',
        sizePt: pt(metrics.deptFs * 0.92),
        color: secRgb,
        maxWidth: txtW,
        lineFactor: 1.24,
      });
    }
    y = Math.max(ty + (dH ? 1.4 + dH : 0), y + ch) + 4.5;
    setStroke(doc, primaryRgb);
    doc.setLineWidth(0.55);
    doc.line(leftMm, y, A4_W - rightMm, y);
    y += mm(26 * metrics.spaceScale);
  } else {
    const variant =
      designId === 'ornamental-bioscience' || designId === 'botanical-crimson-seal'
        ? 'ornamental'
        : designId === 'molecular-hexagon-lab'
          ? 'circle'
          : 'classic';
    const { heightMm: ch } = drawCrestCluster(doc, data, pal, centerX, y, metrics.crestSize, variant);
    // Clean generous visual gap matching CSS margin-top: 12px (~3.2mm) AFTER crest bottom border
    y += ch + 3.8;
    if (meta.universityName) {
      y += drawTextTop(doc, meta.universityName, centerX, y, {
        font: baseFont,
        style: 'bold',
        sizePt: pt(metrics.uniFs),
        color: textMainRgb,
        align: 'center',
        maxWidth: contentW,
        lineFactor: 1.24,
      });
      y += 1.2;
    }
    if (dept) {
      const deptBold =
        designId === 'ornamental-bioscience' ||
        designId === 'sapphire-modern-card' ||
        designId === 'botanical-crimson-seal' ||
        designId === 'molecular-hexagon-lab';
      y += drawTextTop(doc, dept, centerX, y, {
        font: baseFont,
        style: deptBold ? 'bold' : 'normal',
        sizePt: pt(metrics.deptFs),
        color: hexToRgb(pal.subtitleColor),
        align: 'center',
        maxWidth: contentW,
        lineFactor: 1.24,
      });
    }
    y += mm(24 * metrics.spaceScale);
  }

  // 2. COURSE BOX SECTION
  const courseFontPt = pt(metrics.courseFs);
  const cPadX = 7.5;
  const cPadY = 4.2 * Math.min(1.1, metrics.spaceScale);
  const courseBoxW =
    isRibbon || isBanner || designId === 'swiss-minimal-grid'
      ? contentW
      : Math.min(contentW, mm(580));
  const courseBoxX =
    isRibbon || isBanner || designId === 'swiss-minimal-grid'
      ? leftMm
      : centerX - courseBoxW / 2;
  const cInnerW = courseBoxW - cPadX * 2;
  const cLineH = lineStepMm(courseFontPt, 1.4);

  let boxH = 0;
  let r1H = cLineH;
  let r2H = cLineH;
  let r3H = cLineH;
  if (isRibbon) {
    r1H = measureLabelValueHeight(doc, 'Course Name : ', data.courseName, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
    });
    r2H = measureLabelValueHeight(doc, 'Course Code : ', data.courseCode, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      valueBold: true,
    });
    boxH = cPadY * 2 + r1H + r2H;
  } else {
    r1H = measureLabelValueHeight(doc, 'Session : ', `${meta.session}${semSuffix}`, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
    });
    r2H = measureLabelValueHeight(doc, 'Course Code : ', data.courseCode, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      valueBold: pal.isDarkCard || isBanner || designId === 'sapphire-modern-card',
    });
    r3H = measureLabelValueHeight(doc, 'Course Name : ', data.courseName, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
    });
    const rowGap = designId === 'swiss-minimal-grid' ? 2.2 : 0.6;
    boxH = cPadY * 2 + r1H + r2H + r3H + rowGap * 2;
  }

  if (designId === 'genomic-double-strand') {
    setStroke(doc, hexToRgb(pal.cardBorder));
    doc.setLineWidth(0.35);
    doc.line(courseBoxX, y, courseBoxX + courseBoxW, y);
    doc.line(courseBoxX, y + boxH, courseBoxX + courseBoxW, y + boxH);
  } else if (designId === 'swiss-minimal-grid') {
    setFill(doc, [255, 255, 255]);
    setStroke(doc, primaryRgb);
    doc.setLineWidth(0.42);
    doc.rect(courseBoxX, y, courseBoxW, boxH, 'FD');
    const row1Y = y + cPadY + r1H + 0.6;
    const row2Y = row1Y + r2H + 2.2;
    setStroke(doc, [203, 213, 225]);
    doc.setLineWidth(0.28);
    doc.line(courseBoxX, row1Y, courseBoxX + courseBoxW, row1Y);
    doc.line(courseBoxX, row2Y, courseBoxX + courseBoxW, row2Y);
  } else {
    setFill(doc, hexToRgb(pal.cardBg));
    setStroke(doc, hexToRgb(pal.cardBorder));
    doc.setLineWidth(designId === 'ornamental-bioscience' ? 0.65 : 0.42);
    doc.roundedRect(courseBoxX, y, courseBoxW, boxH, 3.6, 3.6, 'FD');
    if (isBanner) {
      setFill(doc, primaryRgb);
      doc.rect(courseBoxX + 1.2, y, courseBoxW - 2.4, 1.0, 'F');
    }
  }

  let cy = y + cPadY;
  const cLabelRgb = pal.isDarkCard ? ([255, 255, 255] as [number, number, number]) : textMainRgb;
  const cValRgb = pal.isDarkCard ? ([241, 245, 249] as [number, number, number]) : textMainRgb;
  const cCodeLblRgb = pal.isDarkCard
    ? warmRgb
    : designId === 'emerald-crest-banner' ||
        designId === 'sapphire-modern-card' ||
        designId === 'botanical-crimson-seal' ||
        designId === 'molecular-hexagon-lab'
      ? secRgb
      : textMainRgb;

  if (isRibbon) {
    cy += drawLabelValueTop(doc, 'Course Name : ', data.courseName, courseBoxX + 2, cy, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      labelColor: cLabelRgb,
      valueColor: cValRgb,
    });
    drawLabelValueTop(doc, 'Course Code : ', data.courseCode, courseBoxX + 2, cy, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      valueBold: true,
      labelColor: cLabelRgb,
      valueColor: secRgb,
    });
  } else {
    const rowGap = designId === 'swiss-minimal-grid' ? 2.2 : 0.6;
    cy += drawLabelValueTop(doc, 'Session : ', `${meta.session}${semSuffix}`, courseBoxX + cPadX, cy, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      labelColor: cLabelRgb,
      valueColor: cValRgb,
    });
    cy += rowGap;
    cy += drawLabelValueTop(doc, 'Course Code : ', data.courseCode, courseBoxX + cPadX, cy, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      valueBold: pal.isDarkCard || isBanner || designId === 'sapphire-modern-card',
      labelColor: cCodeLblRgb,
      valueColor: pal.isDarkCard ? ([243, 227, 179] as [number, number, number]) : isBanner ? secRgb : cValRgb,
    });
    cy += rowGap;
    drawLabelValueTop(doc, 'Course Name : ', data.courseName, courseBoxX + cPadX, cy, cInnerW, {
      labelFont,
      valueFont: baseFont,
      sizePt: courseFontPt,
      labelBold: true,
      labelColor: cLabelRgb,
      valueColor: cValRgb,
    });
  }

  y += boxH + mm(28 * metrics.spaceScale);

  // 3. DOCUMENT TITLE
  const docTitle = designId === 'classic-clean' ? data.coverType : data.coverType.toUpperCase();
  const titlePt = pt(designId === 'sapphire-modern-card' ? metrics.titleFs * 0.78 : metrics.titleFs * 0.96);

  if (isRibbon) {
    const subTag = [meta.session, meta.semester].filter(Boolean).join(' · ').toUpperCase();
    if (subTag) {
      y += drawTextTop(doc, subTag, leftMm, y, {
        font: titleFont,
        style: 'bold',
        sizePt: pt(12.5),
        color: secRgb,
        maxWidth: contentW,
      });
      y += 1.5;
    }
    y += drawTextTop(doc, docTitle, leftMm, y, {
      font: titleFont,
      style: 'bold',
      sizePt: titlePt,
      color: textMainRgb,
      maxWidth: contentW,
      lineFactor: 1.12,
    });
    y += mm(16 * metrics.spaceScale);
  } else if (designId === 'sapphire-modern-card') {
    doc.setFont(titleFont, 'bold');
    doc.setFontSize(titlePt);
    const badgeW = Math.min(contentW, doc.getTextWidth(docTitle) + 22);
    const badgeH = 12.5;
    setFill(doc, primaryRgb);
    doc.roundedRect(centerX - badgeW / 2, y, badgeW, badgeH, 2.4, 2.4, 'F');
    const txtTopY = y + (badgeH - titlePt * 0.352778) / 2 - 0.5;
    drawTextTop(doc, docTitle, centerX, txtTopY, {
      font: titleFont,
      style: 'bold',
      sizePt: titlePt,
      color: [255, 255, 255],
      align: 'center',
    });
    y += badgeH + mm(24 * metrics.spaceScale);
  } else if (
    designId === 'emerald-crest-banner' ||
    designId === 'swiss-minimal-grid' ||
    designId === 'molecular-hexagon-lab'
  ) {
    doc.setFont(titleFont, 'bold');
    doc.setFontSize(titlePt);
    const ruleW =
      designId === 'swiss-minimal-grid'
        ? contentW
        : Math.min(contentW, doc.getTextWidth(docTitle) + 24);
    const rx = centerX - ruleW / 2;
    setStroke(doc, primaryRgb);
    doc.setLineWidth(0.7);
    doc.line(rx, y, rx + ruleW, y);
    const titleH = drawTextTop(doc, docTitle, centerX, y + 2.8, {
      font: titleFont,
      style: 'bold',
      sizePt: titlePt,
      color: hexToRgb(pal.titleColor),
      align: 'center',
      lineFactor: 1.15,
    });
    doc.line(rx, y + titleH + 3.2, rx + ruleW, y + titleH + 3.2);
    y += titleH + 3.2 + mm(24 * metrics.spaceScale);
  } else {
    doc.setFont(titleFont, 'bold');
    doc.setFontSize(titlePt);
    const tw = doc.getTextWidth(docTitle);
    const tStart = y;
    const titleH = drawTextTop(doc, docTitle, centerX, tStart, {
      font: titleFont,
      style: 'bold',
      sizePt: titlePt,
      color: hexToRgb(pal.titleColor),
      align: 'center',
      lineFactor: 1.15,
    });
    const midY = tStart + titleH * 0.48;
    if (designId === 'ornamental-bioscience') {
      setStroke(doc, primaryRgb);
      doc.setLineWidth(0.65);
      const wingGap = tw / 2 + 5;
      doc.line(centerX - wingGap - 14, midY, centerX - wingGap, midY);
      doc.line(centerX + wingGap, midY, centerX + wingGap + 14, midY);
      setStroke(doc, warmRgb);
      doc.circle(centerX - wingGap, midY, 1.3, 'S');
      doc.circle(centerX + wingGap, midY, 1.3, 'S');
    } else if (
      designId === 'classic-clean' ||
      designId === 'bio-helix' ||
      designId === 'botanical-crimson-seal'
    ) {
      setStroke(doc, designId === 'botanical-crimson-seal' ? warmRgb : primaryRgb);
      doc.setLineWidth(0.75);
      doc.line(centerX - tw / 2 - 2, tStart + titleH + 0.5, centerX + tw / 2 + 2, tStart + titleH + 0.5);
    }
    y = tStart + titleH + mm(26 * metrics.spaceScale);
  }

  // 4. SUBMITTED TO / SUBMITTED BY GRID
  const bodyPt = pt(metrics.bodyFs);
  const headPt = pt(metrics.bodyFs * 1.09);
  const colGap = 11;
  const colW = (contentW - colGap) / 2;
  const col1X = leftMm;
  const divX = leftMm + colW + colGap / 2;
  const col2X = leftMm + colW + colGap;
  const colPad = designId === 'ornamental-bioscience' ? 5.5 : 1;
  const innerColW = colW - colPad * 2;

  const measureColSubmittedTo = (): number => {
    let h = lineStepMm(headPt, 1.3) + 2;
    h += measureTextHeight(doc, data.teacherName || ' ', baseFont, 'bold', bodyPt, innerColW, 1.36) + 2;
    if (data.teacherDesignation) {
      h += measureTextHeight(doc, data.teacherDesignation, baseFont, 'normal', bodyPt, innerColW, 1.36);
    }
    if (teacherDept) {
      h += measureTextHeight(doc, teacherDept, baseFont, 'normal', bodyPt, innerColW, 1.36);
    }
    if (meta.universityName) {
      h += measureTextHeight(doc, meta.universityName, baseFont, 'normal', bodyPt, innerColW, 1.36);
    }
    if (data.hasCoTeacher && data.coTeacherName.trim()) {
      h += 4.5;
      h += measureTextHeight(doc, data.coTeacherName, baseFont, 'bold', bodyPt * 0.96, innerColW, 1.36);
      if (data.coTeacherDesignation.trim()) {
        h += measureTextHeight(doc, data.coTeacherDesignation, baseFont, 'normal', bodyPt * 0.94, innerColW, 1.36);
      }
      if (coTeacherDept && coTeacherDept.toLowerCase() !== teacherDept.toLowerCase()) {
        h += measureTextHeight(doc, coTeacherDept, baseFont, 'normal', bodyPt * 0.94, innerColW, 1.36);
      }
    }
    return h;
  };

  const stuRows: Array<[string, string, boolean]> = [
    ['Name : ', data.studentName, true],
    ['Reg. No. : ', data.registrationNo, false],
    ['Group : ', data.group, false],
    ...(meta.semester ? [['Semester : ', meta.semester, false] as [string, string, boolean]] : []),
    ...(meta.studentSession || meta.session
      ? [['Session : ', meta.studentSession || meta.session, false] as [string, string, boolean]]
      : []),
    ...(meta.department
      ? [['Department : ', meta.department, false] as [string, string, boolean]]
      : []),
  ];

  const measureColSubmittedBy = (): number => {
    let h = lineStepMm(headPt, 1.3) + 2;
    for (let i = 0; i < stuRows.length; i++) {
      const [lbl, val, isBoldVal] = stuRows[i];
      h += measureLabelValueHeight(doc, lbl, val, innerColW, {
        labelFont,
        valueFont: baseFont,
        sizePt: bodyPt,
        labelBold: designId === 'ornamental-bioscience',
        valueBold: isBoldVal,
      });
      if (i === 0) h += 1.6;
    }
    return h;
  };

  const gridH =
    Math.max(56, measureColSubmittedTo(), measureColSubmittedBy()) +
    (designId === 'ornamental-bioscience' ? 12 : 4);

  if (designId === 'ornamental-bioscience') {
    const plaqueFill = mixRgb(pal.secondary, '#FFFFFF', 0.12);
    setFill(doc, plaqueFill);
    setStroke(doc, hexToRgb(pal.secondary));
    doc.setLineWidth(0.55);
    doc.rect(col1X, y, colW, gridH, 'FD');
    doc.rect(col2X, y, colW, gridH, 'FD');
    setStroke(doc, warmRgb);
    doc.setLineWidth(0.4);
    doc.rect(col1X - 0.9, y - 0.9, colW + 1.8, gridH + 1.8, 'S');
    doc.rect(col2X - 0.9, y - 0.9, colW + 1.8, gridH + 1.8, 'S');
  } else {
    setStroke(doc, hexToRgb(pal.divider));
    doc.setLineWidth(0.42);
    doc.line(divX, y, divX, y + gridH - 2);
  }

  // Render Left Column (Submitted to)
  const colTopPad = designId === 'ornamental-bioscience' ? 5.5 : 1;
  let ly = y + colTopPad;
  const lx = col1X + colPad;
  ly += drawTextTop(doc, 'Submitted to :', lx, ly, {
    font: baseFont,
    style: 'bold',
    sizePt: headPt,
    color: textMainRgb,
  });
  ly += 1.6;
  ly += drawTextTop(doc, data.teacherName, lx, ly, {
    font: baseFont,
    style: 'bold',
    sizePt: bodyPt,
    color: textMainRgb,
    maxWidth: innerColW,
  });
  ly += 1.6;
  if (data.teacherDesignation) {
    ly += drawTextTop(doc, data.teacherDesignation, lx, ly, {
      font: baseFont,
      style: 'normal',
      sizePt: bodyPt,
      color: textMainRgb,
      maxWidth: innerColW,
    });
  }
  if (teacherDept) {
    ly += drawTextTop(doc, teacherDept, lx, ly, {
      font: baseFont,
      style: 'normal',
      sizePt: bodyPt,
      color: textMainRgb,
      maxWidth: innerColW,
    });
  }
  if (meta.universityName) {
    ly += drawTextTop(doc, meta.universityName, lx, ly, {
      font: baseFont,
      style: 'normal',
      sizePt: bodyPt,
      color: textMainRgb,
      maxWidth: innerColW,
    });
  }

  if (data.hasCoTeacher && data.coTeacherName.trim()) {
    ly += 2.2;
    setStroke(doc, mixRgb(pal.divider, '#CBD5E1', 0.45));
    doc.setLineWidth(0.25);
    doc.line(lx, ly, lx + Math.min(34, innerColW), ly);
    ly += 2;
    ly += drawTextTop(doc, data.coTeacherName, lx, ly, {
      font: baseFont,
      style: 'bold',
      sizePt: bodyPt * 0.96,
      color: textMainRgb,
      maxWidth: innerColW,
    });
    if (data.coTeacherDesignation.trim()) {
      ly += drawTextTop(doc, data.coTeacherDesignation, lx, ly, {
        font: baseFont,
        style: 'normal',
        sizePt: bodyPt * 0.94,
        color: textMutedRgb,
        maxWidth: innerColW,
      });
    }
    if (coTeacherDept && coTeacherDept.toLowerCase() !== teacherDept.toLowerCase()) {
      drawTextTop(doc, coTeacherDept, lx, ly, {
        font: baseFont,
        style: 'normal',
        sizePt: bodyPt * 0.94,
        color: textMutedRgb,
        maxWidth: innerColW,
      });
    }
  }

  // Render Right Column (Submitted by)
  let ry = y + colTopPad;
  const rx = col2X + colPad;
  ry += drawTextTop(doc, 'Submitted by :', rx, ry, {
    font: baseFont,
    style: 'bold',
    sizePt: headPt,
    color: textMainRgb,
  });
  ry += 1.6;
  for (let i = 0; i < stuRows.length; i++) {
    const [lbl, val, isBoldVal] = stuRows[i];
    ry += drawLabelValueTop(doc, lbl, val, rx, ry, innerColW, {
      labelFont,
      valueFont: baseFont,
      sizePt: bodyPt,
      labelBold: designId === 'ornamental-bioscience',
      valueBold: isBoldVal,
      labelColor: textMainRgb,
      valueColor: textMainRgb,
    });
    if (i === 0) ry += 1.6;
  }

  // 5. BOTTOM DETAILS SECTION
  const detPt = pt(metrics.detailsFs);
  const detRows: [string, string, boolean][] =
    data.coverType === 'Assignment'
      ? [
          ['Assignment Name : ', data.assignmentName, false],
          ['Date of Assignment : ', fmtDate(data.assignmentDate), true],
          ['Date of Assignment Submission : ', fmtDate(data.assignmentSubmissionDate), true],
        ]
      : [
          ['Experiment No. : ', data.experimentNo, false],
          ['Experiment Name : ', data.experimentName, false],
          ['Date of the Experiment : ', fmtDate(data.experimentDate), true],
          ['Date of Report Submission : ', fmtDate(data.reportSubmissionDate), true],
        ];

  const isBottomCard =
    designId === 'ornamental-bioscience' || isBanner || designId === 'sapphire-modern-card';
  const detMaxW = isBottomCard ? contentW - 14 : contentW;

  let estDetH = 0;
  for (const [lbl, val] of detRows) {
    estDetH +=
      measureLabelValueHeight(doc, lbl, val, detMaxW, {
        labelFont,
        valueFont: baseFont,
        sizePt: detPt,
        labelBold: true,
      }) + 0.8;
  }

  const cardPadY = isBottomCard ? 5.5 : isRibbon || designId === 'swiss-minimal-grid' || designId === 'botanical-crimson-seal' ? 4.5 : 0;
  const totalBottomH = estDetH + cardPadY * 2;
  const bottomFloorY = A4_H - mm(metrics.padBottom) - totalBottomH;
  let by = Math.max(y + gridH + 8, bottomFloorY);

  if (designId === 'ornamental-bioscience') {
    setFill(doc, primaryRgb);
    setStroke(doc, warmRgb);
    doc.setLineWidth(0.65);
    doc.roundedRect(leftMm, by, contentW, totalBottomH, 3.6, 3.6, 'FD');
    by += cardPadY;
  } else if (isBanner) {
    setFill(doc, [248, 250, 252]);
    setStroke(doc, [203, 213, 225]);
    doc.setLineWidth(0.32);
    doc.roundedRect(leftMm, by, contentW, totalBottomH, 2.6, 2.6, 'FD');
    setFill(doc, warmRgb);
    doc.rect(leftMm + 1, by, contentW - 2, 0.85, 'F');
    by += cardPadY + 0.8;
  } else if (designId === 'sapphire-modern-card') {
    setFill(doc, [255, 255, 255]);
    setStroke(doc, hexToRgb(pal.cardBorder));
    doc.setLineWidth(0.42);
    doc.roundedRect(leftMm, by, contentW, totalBottomH, 3.2, 3.2, 'FD');
    by += cardPadY;
  } else if (isRibbon || designId === 'swiss-minimal-grid' || designId === 'botanical-crimson-seal') {
    setStroke(doc, designId === 'botanical-crimson-seal' ? warmRgb : primaryRgb);
    doc.setLineWidth(0.48);
    doc.line(leftMm, by, A4_W - rightMm, by);
    by += cardPadY;
  }

  const detX = isBottomCard ? leftMm + 7 : leftMm;
  const detTxtRgb: [number, number, number] =
    designId === 'ornamental-bioscience' ? [255, 255, 255] : textMainRgb;
  const detDateRgb: [number, number, number] =
    designId === 'ornamental-bioscience' ? [226, 232, 240] : textMutedRgb;

  for (const [lbl, val, isDate] of detRows) {
    by += drawLabelValueTop(doc, lbl, val, detX, by, detMaxW, {
      labelFont,
      valueFont: baseFont,
      sizePt: detPt,
      labelBold: true,
      labelColor: detTxtRgb,
      valueColor: isDate ? detDateRgb : detTxtRgb,
    });
    by += 0.8;
  }

  if (data.showGuides || data.bindingShift) {
    drawBindingGuideLine(doc, data.bindingShift);
  }

  const blob = doc.output('blob');
  return { blob, doc };
}
