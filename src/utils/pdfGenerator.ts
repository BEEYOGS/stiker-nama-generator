import { PDFDocument, rgb } from 'pdf-lib';
import {
  buildStickerShapeSvgPath,
  computeGridLayout,
  getLineYPositionsMm,
  getStickerPositionForLayout,
} from '../constants/layout.ts';
import type { FittedSticker, StickerSettings } from '../types/sticker.ts';
import { loadOpenTypeFont } from './fontCurves.ts';

export interface PdfExportProgress {
  currentPage: number;
  totalPages: number;
}

const MM_TO_PT = 72 / 25.4;

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function hexToRgbColor(hex: string) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function triggerPdfDownload(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Menghasilkan PDF vektor murni (Convert to Curves) dengan berbagai ukuran media,
 * ukuran stiker, bentuk (rounded, kotak, kapsul, lingkaran/elips, chamfer), dan warna.
 */
export async function generateStickersPdf(
  stickers: FittedSticker[],
  settings: StickerSettings,
  onProgress?: (progress: PdfExportProgress) => void
): Promise<void> {
  if (stickers.length === 0) return;

  const font = await loadOpenTypeFont(settings.fontId);
  const capHeightUnits = font.tables.os2?.sCapHeight || font.ascender * 0.72;
  const capRatio = capHeightUnits / font.unitsPerEm;

  const grid = computeGridLayout(settings.layout, settings.shape);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('Stiker & Label Vektor (Convert to Curves)');
  pdfDoc.setCreator('Studio Stiker & Label Generator');

  const pageWidthPt = grid.sheetWidthMm * MM_TO_PT;
  const pageHeightPt = grid.sheetHeightMm * MM_TO_PT;
  const stickerWidthPt = grid.stickerWidthMm * MM_TO_PT;
  const stickerHeightPt = grid.stickerHeightMm * MM_TO_PT;
  const cornerRadiusPt = settings.cornerRadiusMm * MM_TO_PT;

  const canvasFillColor = hexToRgbColor(settings.canvasColor);
  const textFillColor = hexToRgbColor(settings.textColor);
  const outlineStrokeColor = hexToRgbColor(settings.outlineColor);
  const outlineWidthPt = Math.max(0.05, settings.outlineWidthMm) * MM_TO_PT;

  const totalPages = Math.ceil(stickers.length / grid.stickersPerPage);

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    onProgress?.({ currentPage: pageIdx + 1, totalPages });

    const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);
    const startIdx = pageIdx * grid.stickersPerPage;
    const pageStickers = stickers.slice(startIdx, startIdx + grid.stickersPerPage);
    const slotCount = settings.showEmptyCutLines
      ? grid.stickersPerPage
      : pageStickers.length;

    // 1. Gambar bentuk canvas stiker sesuai warna & bentuk
    if (settings.pdfCanvasMode !== 'text-only') {
      const withOutline = settings.pdfCanvasMode === 'canvas-with-outline';
      for (let slot = 0; slot < slotCount; slot++) {
        const { xMm, yMm } = getStickerPositionForLayout(slot, grid);
        const shapePath = buildStickerShapeSvgPath(
          xMm * MM_TO_PT,
          yMm * MM_TO_PT,
          stickerWidthPt,
          stickerHeightPt,
          settings.shape,
          cornerRadiusPt
        );
        page.drawSvgPath(shapePath, {
          x: 0,
          y: pageHeightPt,
          color: canvasFillColor,
          ...(withOutline
            ? {
                borderColor: outlineStrokeColor,
                borderWidth: outlineWidthPt,
              }
            : {}),
        });
      }
    }

    // 2. Gambar setiap baris teks sebagai kurva vektor murni
    for (let slot = 0; slot < pageStickers.length; slot++) {
      const fitted = pageStickers[slot];
      if (fitted.lines.length === 0) continue;

      const { xMm, yMm } = getStickerPositionForLayout(slot, grid);
      const centerXPt = (xMm + grid.stickerWidthMm / 2) * MM_TO_PT;
      const yPositionsMm = getLineYPositionsMm(
        yMm,
        fitted.lines.map((l) => l.fontSizePt),
        grid.stickerHeightMm
      );

      for (let lineIdx = 0; lineIdx < fitted.lines.length; lineIdx++) {
        const line = fitted.lines[lineIdx];
        const advWidthPt = font.getAdvanceWidth(line.text, line.fontSizePt);
        const startXPt = centerXPt - advWidthPt / 2;
        const baselineYPt =
          yPositionsMm[lineIdx] * MM_TO_PT + (capRatio / 2) * line.fontSizePt;

        const glyphPath = font.getPath(
          line.text,
          startXPt,
          baselineYPt,
          line.fontSizePt
        );
        const pathData = glyphPath.toPathData(2);
        if (pathData) {
          page.drawSvgPath(pathData, {
            x: 0,
            y: pageHeightPt,
            color: textFillColor,
          });
        }
      }
    }

    await yieldToMain();
  }

  const pdfBytes = await pdfDoc.save();
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const wCm = Number((grid.sheetWidthMm / 10).toFixed(1));
  const hCm = Number((grid.sheetHeightMm / 10).toFixed(1));
  const fileName = `Stiker_${wCm}x${hCm}cm_Curves_${yyyy}-${mm}-${dd}.pdf`;

  triggerPdfDownload(pdfBytes, fileName);
}
