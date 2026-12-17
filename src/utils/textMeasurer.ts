import { jsPDF } from 'jspdf';
import { FONT_OPTIONS, PT_TO_MM } from '../constants/layout.ts';
import type { FontOptionId } from '../types/sticker.ts';
import { getLoadedOpenTypeFont } from './fontCurves.ts';

let measureDoc: jsPDF | null = null;
const widthCache = new Map<string, number>();

function getMeasureDoc(): jsPDF {
  if (!measureDoc) {
    measureDoc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [330, 540],
    });
  }
  return measureDoc;
}

export function clearTextMeasurementCache(): void {
  widthCache.clear();
}

/**
 * Mengukur lebar teks dalam satuan milimeter (mm).
 * Menggunakan metrik TTF OpenType (persis kurva PDF) bila font sudah dimuat,
 * atau fallback ke metrik jsPDF.
 */
export function measureTextWidthMm(
  text: string,
  fontId: FontOptionId,
  fontSizePt: number
): number {
  if (!text) return 0;
  const roundedPt = Math.round(fontSizePt * 100) / 100;
  const otFont = getLoadedOpenTypeFont(fontId);
  const cacheKey = `${otFont ? 'ot' : 'js'}|${fontId}|${roundedPt}|${text}`;
  const cached = widthCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  let widthMm: number;
  if (otFont) {
    widthMm = otFont.getAdvanceWidth(text, roundedPt) * PT_TO_MM;
  } else {
    const doc = getMeasureDoc();
    const font = FONT_OPTIONS[fontId];
    doc.setFont(font.pdfFont, font.pdfStyle);
    doc.setFontSize(roundedPt);
    widthMm = doc.getTextWidth(text);
  }

  if (widthCache.size > 20000) {
    widthCache.clear();
  }
  widthCache.set(cacheKey, widthMm);
  return widthMm;
}
