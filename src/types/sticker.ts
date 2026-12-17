export type FontOptionId =
  | 'helvetica-bold'
  | 'helvetica-normal'
  | 'times-bold'
  | 'times-normal';

export interface FontOption {
  id: FontOptionId;
  label: string;
  description: string;
  pdfFont: 'helvetica' | 'times';
  pdfStyle: 'bold' | 'normal';
  ttfPath: string;
  cssFontFamily: string;
  cssFontWeight: number;
}

export type StickerShape =
  | 'rounded'
  | 'rectangle'
  | 'pill'
  | 'circle'
  | 'chamfer';

export type PdfCanvasMode = 'white-canvas' | 'canvas-with-outline' | 'text-only';

export type MediaOrientation = 'portrait' | 'landscape';

export interface MediaPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export interface StickerPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  defaultShape?: StickerShape;
}

export interface LayoutConfig {
  mediaPresetId: string;
  mediaWidthMm: number;
  mediaHeightMm: number;
  orientation: MediaOrientation;
  stickerPresetId: string;
  stickerWidthMm: number;
  stickerHeightMm: number;
  gapMm: number;
  autoGrid: boolean;
  customCols: number;
  customRows: number;
  minMarginMm: number;
  paddingXMm: number;
  paddingYMm: number;
}

export interface ComputedGridLayout {
  sheetWidthMm: number;
  sheetHeightMm: number;
  stickerWidthMm: number;
  stickerHeightMm: number;
  gapMm: number;
  cols: number;
  rows: number;
  stickersPerPage: number;
  gridWidthMm: number;
  gridHeightMm: number;
  marginXMm: number;
  marginYMm: number;
  maxTextWidthMm: number;
  maxTextHeightMm: number;
}

export interface ColorThemePreset {
  id: string;
  name: string;
  canvasColor: string;
  textColor: string;
  outlineColor: string;
}

export interface StickerItem {
  id: string;
  rawText: string;
  editedText: string;
  originalIndex: number;
}

export interface FittedLine {
  text: string;
  fontSizePt: number;
  widthMm: number;
}

export type FitStrategy =
  | 'single-base'
  | 'single-scaled'
  | 'two-line-partner'
  | 'two-line-name'
  | 'two-line-fallback';

export interface FittedSticker {
  item: StickerItem;
  lines: FittedLine[];
  fitStrategy: FitStrategy;
  isWarning: boolean;
  warningReason?: string;
}

export interface StickerSettings {
  fontId: FontOptionId;
  baseFontSizePt: number;
  partnerOnSecondLine: boolean;
  shape: StickerShape;
  cornerRadiusMm: number;
  canvasColor: string;
  textColor: string;
  outlineColor: string;
  outlineWidthMm: number;
  showPreviewGuides: boolean;
  pdfCanvasMode: PdfCanvasMode;
  showEmptyCutLines: boolean;
  layout: LayoutConfig;
}
