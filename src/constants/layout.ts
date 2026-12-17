import type {
  ColorThemePreset,
  ComputedGridLayout,
  FontOption,
  FontOptionId,
  LayoutConfig,
  MediaPreset,
  StickerPreset,
  StickerShape,
} from '../types/sticker.ts';

// Legacy default constants kept for compatibility
export const SHEET_WIDTH_MM = 330;
export const SHEET_HEIGHT_MM = 540;
export const STICKER_WIDTH_MM = 60;
export const STICKER_HEIGHT_MM = 30;
export const GRID_COLS = 5;
export const GRID_ROWS = 16;
export const STICKERS_PER_PAGE = 80;
export const GAP_MM = 1;
export const GRID_WIDTH_MM = 304;
export const GRID_HEIGHT_MM = 495;
export const MARGIN_X_MM = 13;
export const MARGIN_Y_MM = 22.5;
export const PADDING_X_MM = 4;
export const PADDING_Y_MM = 3;
export const MAX_TEXT_WIDTH_MM = 52;
export const MAX_TEXT_HEIGHT_MM = 24;

// Typography Constraints
export const DEFAULT_BASE_FONT_PT = 14.0;
export const MIN_SINGLE_LINE_PT = 9.5;
export const MIN_ABSOLUTE_PT = 6.5;
export const MAX_BASE_FONT_PT = 36.0;

// Visual / Print Styles
export const CUT_LINE_COLOR = '#D1D5DB';
export const CUT_LINE_WIDTH_MM = 0.15;
export const DEFAULT_CORNER_RADIUS_MM = 2.5;
export const PT_TO_MM = 25.4 / 72;

export const MEDIA_PRESETS: MediaPreset[] = [
  { id: '33x54', label: '33 × 54 cm (Stiker Panjang)', widthMm: 330, heightMm: 540 },
  { id: 'a3plus', label: 'A3+ (32 × 48 cm)', widthMm: 320, heightMm: 480 },
  { id: 'a3', label: 'A3 (29.7 × 42 cm)', widthMm: 297, heightMm: 420 },
  { id: 'a4', label: 'A4 (21 × 29.7 cm)', widthMm: 210, heightMm: 297 },
  { id: 'f4', label: 'F4 / Folio (21.5 × 33 cm)', widthMm: 215, heightMm: 330 },
  { id: 'letter', label: 'Letter (21.6 × 27.9 cm)', widthMm: 215.9, heightMm: 279.4 },
  { id: 'custom', label: 'Ukuran Kertas Custom', widthMm: 330, heightMm: 540 },
];

export const STICKER_PRESETS: StickerPreset[] = [
  { id: '6x3', label: '6 × 3 cm (Undangan Standar)', widthMm: 60, heightMm: 30, defaultShape: 'rounded' },
  { id: '5x2.5', label: '5 × 2.5 cm (Mini)', widthMm: 50, heightMm: 25, defaultShape: 'rounded' },
  { id: '7x3.5', label: '7 × 3.5 cm (Besar)', widthMm: 70, heightMm: 35, defaultShape: 'rounded' },
  { id: '5x5', label: '5 × 5 cm (Persegi / Label)', widthMm: 50, heightMm: 50, defaultShape: 'rounded' },
  { id: '4x4', label: '4 × 4 cm (Lingkaran / Segel)', widthMm: 40, heightMm: 40, defaultShape: 'circle' },
  { id: '8x4', label: '8 × 4 cm (Kemasan / Box)', widthMm: 80, heightMm: 40, defaultShape: 'rounded' },
  { id: 'custom', label: 'Ukuran Stiker Custom', widthMm: 60, heightMm: 30 },
];

export const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  mediaPresetId: '33x54',
  mediaWidthMm: 330,
  mediaHeightMm: 540,
  orientation: 'portrait',
  stickerPresetId: '6x3',
  stickerWidthMm: 60,
  stickerHeightMm: 30,
  gapMm: 1,
  autoGrid: true,
  customCols: 5,
  customRows: 16,
  minMarginMm: 10,
  paddingXMm: 4,
  paddingYMm: 3,
};

export const COLOR_THEME_PRESETS: ColorThemePreset[] = [
  {
    id: 'classic-white',
    name: 'Putih Klasik',
    canvasColor: '#FFFFFF',
    textColor: '#000000',
    outlineColor: '#D1D5DB',
  },
  {
    id: 'ivory-gold',
    name: 'Krem Elegan',
    canvasColor: '#FDF8F0',
    textColor: '#4A3525',
    outlineColor: '#DFD2BE',
  },
  {
    id: 'black-gold',
    name: 'Hitam & Emas',
    canvasColor: '#111827',
    textColor: '#E5C158',
    outlineColor: '#374151',
  },
  {
    id: 'blush-rose',
    name: 'Blush Pink',
    canvasColor: '#FDF2F4',
    textColor: '#6B1D2F',
    outlineColor: '#F3D0D8',
  },
  {
    id: 'sage-leaf',
    name: 'Sage Minimalis',
    canvasColor: '#F0F5F1',
    textColor: '#1F3A2E',
    outlineColor: '#CFE0D4',
  },
  {
    id: 'dusty-blue',
    name: 'Dusty Blue',
    canvasColor: '#EFF5FA',
    textColor: '#1E3A5F',
    outlineColor: '#CBDCEB',
  },
];

export const CANVAS_SWATCHES = [
  '#FFFFFF',
  '#FDF8F0',
  '#F7EFE2',
  '#FDF2F4',
  '#F0F5F1',
  '#EFF5FA',
  '#FEF9C3',
  '#111827',
];

export const TEXT_SWATCHES = [
  '#000000',
  '#FFFFFF',
  '#4A3525',
  '#B4832C',
  '#E5C158',
  '#1E3A5F',
  '#6B1D2F',
  '#1F3A2E',
];

export function computeGridLayout(
  config: LayoutConfig,
  shape: StickerShape = 'rounded'
): ComputedGridLayout {
  const rawW = Math.max(50, config.mediaWidthMm);
  const rawH = Math.max(50, config.mediaHeightMm);
  const sheetWidthMm =
    config.orientation === 'portrait' ? Math.min(rawW, rawH) : Math.max(rawW, rawH);
  const sheetHeightMm =
    config.orientation === 'portrait' ? Math.max(rawW, rawH) : Math.min(rawW, rawH);

  const stickerWidthMm = Math.max(10, Math.min(sheetWidthMm - 4, config.stickerWidthMm));
  const stickerHeightMm = Math.max(10, Math.min(sheetHeightMm - 4, config.stickerHeightMm));
  const gapMm = Math.max(0, config.gapMm);
  const minMarginMm = Math.max(0, config.minMarginMm);

  const maxFitCols = Math.max(
    1,
    Math.floor((sheetWidthMm - minMarginMm * 2 + gapMm + 0.001) / (stickerWidthMm + gapMm))
  );
  const maxFitRows = Math.max(
    1,
    Math.floor((sheetHeightMm - minMarginMm * 2 + gapMm + 0.001) / (stickerHeightMm + gapMm))
  );

  const cols = config.autoGrid
    ? maxFitCols
    : Math.max(1, Math.min(maxFitCols, config.customCols));
  const rows = config.autoGrid
    ? maxFitRows
    : Math.max(1, Math.min(maxFitRows, config.customRows));

  const gridWidthMm = cols * stickerWidthMm + (cols - 1) * gapMm;
  const gridHeightMm = rows * stickerHeightMm + (rows - 1) * gapMm;
  const marginXMm = Math.max(0, (sheetWidthMm - gridWidthMm) / 2);
  const marginYMm = Math.max(0, (sheetHeightMm - gridHeightMm) / 2);

  // Untuk bentuk lingkaran/elips/kapsul, beri sedikit ruang tambahan agar teks tidak menyentuh lengkungan
  const effectivePadX =
    shape === 'circle'
      ? Math.max(config.paddingXMm, stickerWidthMm * 0.14)
      : shape === 'pill'
        ? Math.max(config.paddingXMm, Math.min(stickerHeightMm * 0.22, stickerWidthMm * 0.14))
        : config.paddingXMm;

  const maxTextWidthMm = Math.max(8, stickerWidthMm - effectivePadX * 2);
  const maxTextHeightMm = Math.max(6, stickerHeightMm - config.paddingYMm * 2);

  return {
    sheetWidthMm,
    sheetHeightMm,
    stickerWidthMm,
    stickerHeightMm,
    gapMm,
    cols,
    rows,
    stickersPerPage: cols * rows,
    gridWidthMm,
    gridHeightMm,
    marginXMm,
    marginYMm,
    maxTextWidthMm,
    maxTextHeightMm,
  };
}

export function getStickerPositionForLayout(
  slotIndex: number,
  grid: ComputedGridLayout
): {
  col: number;
  row: number;
  xMm: number;
  yMm: number;
} {
  const col = slotIndex % grid.cols;
  const row = Math.floor(slotIndex / grid.cols);
  const xMm = grid.marginXMm + col * (grid.stickerWidthMm + grid.gapMm);
  const yMm = grid.marginYMm + row * (grid.stickerHeightMm + grid.gapMm);
  return { col, row, xMm, yMm };
}

export function getStickerPosition(slotIndex: number): {
  col: number;
  row: number;
  xMm: number;
  yMm: number;
} {
  return getStickerPositionForLayout(
    slotIndex,
    computeGridLayout(DEFAULT_LAYOUT_CONFIG, 'rounded')
  );
}

/**
 * Menghasilkan SVG path untuk berbagai bentuk stiker (digunakan identik di pratinjau SVG dan PDF).
 */
export function buildStickerShapeSvgPath(
  x: number,
  y: number,
  w: number,
  h: number,
  shape: StickerShape,
  cornerRadius: number
): string {
  if (shape === 'circle') {
    const rx = w / 2;
    const ry = h / 2;
    const cx = x + rx;
    return (
      `M ${cx} ${y} ` +
      `A ${rx} ${ry} 0 1 0 ${cx} ${y + h} ` +
      `A ${rx} ${ry} 0 1 0 ${cx} ${y} Z`
    );
  }

  if (shape === 'chamfer') {
    const c = Math.max(1, Math.min(cornerRadius > 0 ? cornerRadius : 3, w / 3, h / 3));
    return (
      `M ${x + c} ${y} ` +
      `H ${x + w - c} ` +
      `L ${x + w} ${y + c} ` +
      `V ${y + h - c} ` +
      `L ${x + w - c} ${y + h} ` +
      `H ${x + c} ` +
      `L ${x} ${y + h - c} ` +
      `V ${y + c} Z`
    );
  }

  const r =
    shape === 'rectangle'
      ? 0
      : shape === 'pill'
        ? Math.min(w, h) / 2
        : Math.max(0, Math.min(cornerRadius, w / 2, h / 2));

  if (r <= 0.001) {
    return `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`;
  }

  return (
    `M ${x + r} ${y} ` +
    `H ${x + w - r} ` +
    `A ${r} ${r} 0 0 1 ${x + w} ${y + r} ` +
    `V ${y + h - r} ` +
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} ` +
    `H ${x + r} ` +
    `A ${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
    `V ${y + r} ` +
    `A ${r} ${r} 0 0 1 ${x + r} ${y} Z`
  );
}

/**
 * Menghitung koordinat Y (tengah vertikal masing-masing baris) dalam mm
 * agar identik antara pratinjau SVG dan output PDF kurva.
 */
export function getLineYPositionsMm(
  stickerTopY: number,
  fontSizesPt: number[],
  stickerHeightMm = STICKER_HEIGHT_MM
): number[] {
  const centerY = stickerTopY + stickerHeightMm / 2;
  if (fontSizesPt.length <= 1) {
    return [centerY];
  }
  const avgPt = (fontSizesPt[0] + fontSizesPt[1]) / 2;
  const stepMm = avgPt * PT_TO_MM * 1.28;
  return [centerY - stepMm / 2, centerY + stepMm / 2];
}

export const FONT_OPTIONS: Record<FontOptionId, FontOption> = {
  'helvetica-bold': {
    id: 'helvetica-bold',
    label: 'Lato (Bold)',
    description: 'Sans-serif tegas & sangat jelas dibaca',
    pdfFont: 'helvetica',
    pdfStyle: 'bold',
    ttfPath: '/fonts/lato-bold.ttf',
    cssFontFamily: 'Lato, sans-serif',
    cssFontWeight: 700,
  },
  'helvetica-normal': {
    id: 'helvetica-normal',
    label: 'Lato (Regular)',
    description: 'Sans-serif bersih & minimalis',
    pdfFont: 'helvetica',
    pdfStyle: 'normal',
    ttfPath: '/fonts/lato-regular.ttf',
    cssFontFamily: 'Lato, sans-serif',
    cssFontWeight: 400,
  },
  'times-bold': {
    id: 'times-bold',
    label: 'IBM Plex Serif (Bold)',
    description: 'Serif klasik elegan & formal',
    pdfFont: 'times',
    pdfStyle: 'bold',
    ttfPath: '/fonts/ibm-plex-serif-bold.ttf',
    cssFontFamily: '"IBM Plex Serif", serif',
    cssFontWeight: 700,
  },
  'times-normal': {
    id: 'times-normal',
    label: 'IBM Plex Serif (Regular)',
    description: 'Serif halus bergaya undangan tradisional',
    pdfFont: 'times',
    pdfStyle: 'normal',
    ttfPath: '/fonts/ibm-plex-serif-regular.ttf',
    cssFontFamily: '"IBM Plex Serif", serif',
    cssFontWeight: 400,
  },
};
