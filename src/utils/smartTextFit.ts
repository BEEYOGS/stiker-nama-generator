import {
  MAX_TEXT_HEIGHT_MM,
  MAX_TEXT_WIDTH_MM,
  MIN_ABSOLUTE_PT,
  MIN_SINGLE_LINE_PT,
  PT_TO_MM,
} from '../constants/layout.ts';
import type {
  FitStrategy,
  FittedLine,
  FittedSticker,
  FontOptionId,
  StickerItem,
} from '../types/sticker.ts';
import { measureTextWidthMm } from './textMeasurer.ts';

// Gelar depan umum pada undangan di Indonesia (case-insensitive)
const LEADING_TITLES = new Set([
  'bp',
  'bp.',
  'bpk',
  'bpk.',
  'bapak',
  'ibu',
  'ibu.',
  'lbu',
  'lbu.',
  'sdr',
  'sdr.',
  'sdri',
  'sdri.',
  'dr',
  'dr.',
  'drs',
  'drs.',
  'dra',
  'dra.',
  'ir',
  'ir.',
  'prof',
  'prof.',
  'h',
  'h.',
  'hj',
  'hj.',
  'ust',
  'ust.',
  'ustadz',
  'ustadzah',
  'kh',
  'kh.',
  'k.h.',
  'pdt',
  'pdt.',
  'pdm',
  'pdm.',
  'pdp',
  'pdp.',
  'ev',
  'ev.',
  'rm',
  'rm.',
  'ps',
  'ps.',
  'ns',
  'ns.',
  'keluarga',
  'kel',
  'kel.',
  'mamah',
  'mama',
  'bang',
  'cici',
  'ko',
  'koh',
  'om',
  'tante',
  'manager',
  'p.',
]);

/**
 * Membersihkan spasi berlebih tanpa mengubah kapitalisasi asli teks.
 */
export function cleanStickerText(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function isLeadingTitleToken(token: string): boolean {
  const lower = token.toLowerCase();
  if (LEADING_TITLES.has(lower)) return true;
  // Tangkap singkatan gelar berakhiran titik dengan panjang pendek (misal "St.")
  return false;
}

/**
 * Mencari ukuran font terbesar pada rentang [minPt, maxPt] (langkah 0.25 pt,
 * dengan pengecekan eksplisit pada batas minPt) agar teks muat <= maxWidthMm.
 */
function findFittingFontSize(
  text: string,
  fontId: FontOptionId,
  maxPt: number,
  minPt: number,
  maxWidthMm: number
): { fontSizePt: number; widthMm: number; fits: boolean } {
  const atMax = measureTextWidthMm(text, fontId, maxPt);
  if (atMax <= maxWidthMm) {
    return { fontSizePt: maxPt, widthMm: atMax, fits: true };
  }

  // Turunkan bertahap 0.25 pt
  for (let pt = Math.floor(maxPt * 4) / 4; pt >= minPt; pt = Math.round((pt - 0.25) * 100) / 100) {
    if (pt > maxPt) continue;
    const w = measureTextWidthMm(text, fontId, pt);
    if (w <= maxWidthMm) {
      return { fontSizePt: pt, widthMm: w, fits: true };
    }
  }

  const atMin = measureTextWidthMm(text, fontId, minPt);
  if (atMin <= maxWidthMm) {
    return { fontSizePt: minPt, widthMm: atMin, fits: true };
  }

  return { fontSizePt: minPt, widthMm: atMin, fits: false };
}

/**
 * Strategi A: Mendeteksi pemisahan pasangan/keluarga seperti:
 * - "& Istri", "& Suami", ".& istri", "& Keluarga", "& Ibu. ..."
 * - "dan Istri", "dan Suami"
 * - "sekeluarga"
 * - "/ Istri", "/ Suami", "/ Keluarga"
 */
function tryPartnerSplit(text: string): [string, string] | null {
  // 1. Pola '&' (termasuk kasus tanpa spasi sebelum '&' seperti "M.Th.& istri")
  const ampMatch = text.match(/^(.+?)\s*(&\s*\S.*)$/);
  if (ampMatch) {
    const left = ampMatch[1].trim();
    const right = ampMatch[2].trim();
    // Pastikan bukan '&' di akhir kalimat tanpa lanjutan yang berarti
    if (left.length > 0 && right.length > 1) {
      return [left, right];
    }
  }

  // 2. Pola kata hubung "dan" (biasanya "dan Istri", "dan Suami", "dan Keluarga")
  const danMatch = text.match(/^(.+?)\s+(dan\s+\S.*)$/i);
  if (danMatch) {
    return [danMatch[1].trim(), danMatch[2].trim()];
  }

  // 3. Pola "sekeluarga"
  const sekeluargaMatch = text.match(/^(.+?)\s+(sekeluarga\b.*)$/i);
  if (sekeluargaMatch) {
    return [sekeluargaMatch[1].trim(), sekeluargaMatch[2].trim()];
  }

  // 4. Pola "/ Istri", "/ Suami", "/ Kel...", "/ Partner"
  const slashPartnerMatch = text.match(
    /^(.+?)\s*(\/\s*(?:Istri|Suami|Keluarga|Kel\.?|Partner).*)$/i
  );
  if (slashPartnerMatch) {
    return [slashPartnerMatch[1].trim(), slashPartnerMatch[2].trim()];
  }

  return null;
}

/**
 * Strategi B: Memecah nama individu panjang + gelar menjadi 2 baris yang natural.
 * Menjaga seluruh gelar depan + minimal 1 kata nama utama tetap menyatu di Baris 1.
 */
function findBestNameSplit(
  text: string,
  fontId: FontOptionId,
  baseFontPt: number,
  maxTextWidthMm: number,
  maxLineHeightPt: number
): { line1: FittedLine; line2: FittedLine; strategy: FitStrategy } {
  const tokens = text.split(' ').filter(Boolean);
  if (tokens.length <= 1) {
    const fit = findFittingFontSize(
      text,
      fontId,
      Math.min(baseFontPt, maxLineHeightPt),
      MIN_ABSOLUTE_PT,
      maxTextWidthMm
    );
    return {
      line1: { text, fontSizePt: fit.fontSizePt, widthMm: fit.widthMm },
      line2: { text: '', fontSizePt: fit.fontSizePt, widthMm: 0 },
      strategy: 'two-line-fallback',
    };
  }

  // Hitung jumlah gelar depan beruntun
  let titleCount = 0;
  while (titleCount < tokens.length - 1 && isLeadingTitleToken(tokens[titleCount])) {
    titleCount++;
  }

  // Pastikan minimal gelar depan + 1 kata nama utama tetap di baris 1
  const minSplitIdx = Math.min(tokens.length - 1, titleCount + 1);
  const maxLinePt = Math.min(baseFontPt, maxLineHeightPt);

  let bestCandidate: {
    line1: FittedLine;
    line2: FittedLine;
    score: number;
    fitsIdeal: boolean;
    fitsAbsolute: boolean;
  } | null = null;

  for (let k = minSplitIdx; k < tokens.length; k++) {
    const left = tokens.slice(0, k).join(' ');
    const right = tokens.slice(k).join(' ');

    // Evaluasi ukuran font ideal (min 9.5 pt) lalu fallback (min MIN_ABSOLUTE_PT)
    const fit1Ideal = findFittingFontSize(
      left,
      fontId,
      maxLinePt,
      MIN_SINGLE_LINE_PT,
      maxTextWidthMm
    );
    const fit1 = fit1Ideal.fits
      ? fit1Ideal
      : findFittingFontSize(left, fontId, MIN_SINGLE_LINE_PT, MIN_ABSOLUTE_PT, maxTextWidthMm);

    const maxLine2Pt = Math.min(maxLinePt, fit1.fontSizePt);
    const fit2Ideal = findFittingFontSize(
      right,
      fontId,
      maxLine2Pt,
      MIN_SINGLE_LINE_PT,
      maxTextWidthMm
    );
    const fit2 = fit2Ideal.fits
      ? fit2Ideal
      : findFittingFontSize(
          right,
          fontId,
          Math.min(MIN_SINGLE_LINE_PT, fit1.fontSizePt),
          MIN_ABSOLUTE_PT,
          maxTextWidthMm
        );

    const fitsIdeal = fit1Ideal.fits && fit2Ideal.fits;
    const fitsAbsolute = fit1.fits && fit2.fits;

    // Skor kualitas pemecahan baris
    let score = 0;
    if (fitsIdeal) score += 10000;
    else if (fitsAbsolute) score += 5000;

    if (fit1.widthMm > maxTextWidthMm) {
      score -= (fit1.widthMm - maxTextWidthMm) * 500;
    }
    if (fit2.widthMm > maxTextWidthMm) {
      score -= (fit2.widthMm - maxTextWidthMm) * 500;
    }

    // Prioritaskan font minimum terbesar agar kedua baris tetap terbaca jelas
    const minPt = Math.min(fit1.fontSizePt, fit2.fontSizePt);
    score += minPt * 300;
    score += (fit1.fontSizePt + fit2.fontSizePt) * 50;

    // Bonus jika memotong tepat setelah koma (batas antara nama dan gelar akademik)
    if (left.endsWith(',')) {
      score += 180;
    }

    // Bonus keseimbangan lebar kedua baris (sedikit lebih suka baris 1 >= baris 2)
    const diff = Math.abs(fit1.widthMm - fit2.widthMm);
    score -= diff * 8;
    if (fit1.widthMm >= fit2.widthMm) {
      score += 20;
    }

    // Penalti jika salah satu baris terlalu pendek (hanya 1 kata sangat pendek < 3 huruf, kecuali gelar akhir)
    if (tokens.slice(k).length === 1 && right.length <= 2) {
      score -= 250;
    }

    if (!bestCandidate || score > bestCandidate.score) {
      bestCandidate = {
        line1: { text: left, fontSizePt: fit1.fontSizePt, widthMm: fit1.widthMm },
        line2: { text: right, fontSizePt: fit2.fontSizePt, widthMm: fit2.widthMm },
        score,
        fitsIdeal,
        fitsAbsolute,
      };
    }
  }

  const chosen = bestCandidate!;
  return {
    line1: chosen.line1,
    line2: chosen.line2,
    strategy: chosen.fitsIdeal ? 'two-line-name' : 'two-line-fallback',
  };
}

/**
 * Menyusun 2 baris untuk pola pasangan/keluarga (Strategi A):
 * Baris 1 = nama utama, Baris 2 = keterangan pasangan ("& Istri", "dan Suami", dst).
 * Baris 2 dibuat sedikit lebih kecil (±92%) agar proporsional.
 */
function buildPartnerLines(
  parts: [string, string],
  fontId: FontOptionId,
  baseFontSizePt: number,
  maxTextWidthMm: number,
  maxTwoLineHeightPt: number
): { lines: FittedLine[]; usedFallback: boolean } | null {
  const [part1, part2] = parts;
  const maxLine1Pt = Math.min(baseFontSizePt, maxTwoLineHeightPt);

  const fit1Ideal = findFittingFontSize(
    part1,
    fontId,
    maxLine1Pt,
    MIN_SINGLE_LINE_PT,
    maxTextWidthMm
  );
  const fit1 = fit1Ideal.fits
    ? fit1Ideal
    : findFittingFontSize(part1, fontId, MIN_SINGLE_LINE_PT, MIN_ABSOLUTE_PT, maxTextWidthMm);

  // Baris ke-2 mengikuti ukuran Baris 1
  const maxLine2Pt = Math.min(
    fit1.fontSizePt,
    Math.max(MIN_SINGLE_LINE_PT, Math.round(fit1.fontSizePt * 0.92 * 4) / 4)
  );
  const fit2Ideal = findFittingFontSize(
    part2,
    fontId,
    maxLine2Pt,
    MIN_SINGLE_LINE_PT,
    maxTextWidthMm
  );
  const fit2 = fit2Ideal.fits
    ? fit2Ideal
    : findFittingFontSize(part2, fontId, MIN_SINGLE_LINE_PT, MIN_ABSOLUTE_PT, maxTextWidthMm);

  if (!fit1.fits || !fit2.fits) return null;

  return {
    lines: [
      { text: part1, fontSizePt: fit1.fontSizePt, widthMm: fit1.widthMm },
      { text: part2, fontSizePt: fit2.fontSizePt, widthMm: fit2.widthMm },
    ],
    usedFallback: !fit1Ideal.fits || !fit2Ideal.fits,
  };
}

/**
 * Menghitung tata letak & penyesuaian teks cerdas untuk 1 stiker sesuai lebar area aman.
 * `partnerOnSecondLine`: jika true, keterangan pasangan/keluarga ("& Istri", "dan Suami",
 * "sekeluarga") selalu dipindah ke baris ke-2 meskipun sebenarnya muat dalam 1 baris.
 */
export function fitStickerText(
  item: StickerItem,
  fontId: FontOptionId,
  baseFontSizePt: number,
  maxTextWidthMm: number = MAX_TEXT_WIDTH_MM,
  maxTextHeightMm: number = MAX_TEXT_HEIGHT_MM,
  partnerOnSecondLine: boolean = false
): FittedSticker {
  const text = cleanStickerText(item.editedText);
  if (!text) {
    return {
      item,
      lines: [],
      fitStrategy: 'single-base',
      isWarning: false,
    };
  }

  // Batas tinggi aman agar huruf besar tidak keluar atas-bawah stiker
  const maxSingleLineHeightPt = Math.max(
    MIN_SINGLE_LINE_PT,
    Math.floor((maxTextHeightMm / (PT_TO_MM * 1.1)) * 4) / 4
  );
  const maxTwoLineHeightPt = Math.max(
    MIN_ABSOLUTE_PT,
    Math.floor((maxTextHeightMm / (PT_TO_MM * 2.28)) * 4) / 4
  );
  const effectiveSingleMaxPt = Math.min(baseFontSizePt, maxSingleLineHeightPt);

  const partnerSplit = tryPartnerSplit(text);

  // 0. Opsi "Pasangan di baris ke-2": paksa pemisahan sebelum mencoba 1 baris
  if (partnerOnSecondLine && partnerSplit) {
    const forced = buildPartnerLines(
      partnerSplit,
      fontId,
      baseFontSizePt,
      maxTextWidthMm,
      maxTwoLineHeightPt
    );
    if (forced) {
      return {
        item,
        lines: forced.lines,
        fitStrategy: 'two-line-partner',
        isWarning: forced.usedFallback,
        warningReason: forced.usedFallback
          ? `Font diperkecil di bawah 9.5 pt (${Math.min(...forced.lines.map((l) => l.fontSizePt))} pt) agar muat ${maxTextWidthMm.toFixed(0)} mm`
          : undefined,
      };
    }
  }

  // 1. Prioritas 1 Baris pada ukuran font dasar
  const atBase = measureTextWidthMm(text, fontId, effectiveSingleMaxPt);
  if (atBase <= maxTextWidthMm) {
    return {
      item,
      lines: [{ text, fontSizePt: effectiveSingleMaxPt, widthMm: atBase }],
      fitStrategy: 'single-base',
      isWarning: false,
    };
  }

  // 2. Skala turun bertahap hingga batas minimum 9.5 pt agar tetap 1 baris
  const scaledSingle = findFittingFontSize(
    text,
    fontId,
    effectiveSingleMaxPt,
    MIN_SINGLE_LINE_PT,
    maxTextWidthMm
  );
  if (scaledSingle.fits) {
    return {
      item,
      lines: [
        {
          text,
          fontSizePt: scaledSingle.fontSizePt,
          widthMm: scaledSingle.widthMm,
        },
      ],
      fitStrategy: 'single-scaled',
      isWarning: false,
    };
  }

  // 3. Pemecahan ke 2 baris: Strategi A (Keterangan pasangan/keluarga)
  if (partnerSplit) {
    const partner = buildPartnerLines(
      partnerSplit,
      fontId,
      baseFontSizePt,
      maxTextWidthMm,
      maxTwoLineHeightPt
    );
    if (partner) {
      const minPt = Math.min(...partner.lines.map((l) => l.fontSizePt));
      return {
        item,
        lines: partner.lines,
        fitStrategy: partner.usedFallback ? 'two-line-fallback' : 'two-line-partner',
        isWarning: partner.usedFallback,
        warningReason: partner.usedFallback
          ? `Font diperkecil di bawah 9.5 pt (${minPt} pt) agar muat ${maxTextWidthMm.toFixed(0)} mm`
          : undefined,
      };
    }
  }

  // 4. Strategi B: Pemecahan nama panjang + gelar (dan fallback ekstrem)
  const splitResult = findBestNameSplit(
    text,
    fontId,
    baseFontSizePt,
    maxTextWidthMm,
    maxTwoLineHeightPt
  );
  const lines = [splitResult.line1, splitResult.line2].filter((l) => l.text.length > 0);
  const stillOverflows = lines.some((l) => l.widthMm > maxTextWidthMm);
  const belowIdeal = lines.some((l) => l.fontSizePt < MIN_SINGLE_LINE_PT);

  let warningReason: string | undefined;
  if (stillOverflows) {
    warningReason = `Teks sangat panjang — melebihi ${maxTextWidthMm.toFixed(0)} mm, pertimbangkan edit singkat.`;
  } else if (belowIdeal) {
    const minPt = Math.min(...lines.map((l) => l.fontSizePt));
    warningReason = `Font diturunkan ke ${minPt} pt (< 9.5 pt) agar muat di area aman ${maxTextWidthMm.toFixed(0)} mm.`;
  }

  return {
    item,
    lines,
    fitStrategy: splitResult.strategy,
    isWarning: stillOverflows || belowIdeal,
    warningReason,
  };
}
