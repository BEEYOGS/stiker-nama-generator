import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Loader2,
  Palette,
  Printer,
  RotateCcw,
  Ruler,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  CANVAS_SWATCHES,
  COLOR_THEME_PRESETS,
  FONT_OPTIONS,
  MAX_BASE_FONT_PT,
  MEDIA_PRESETS,
  MIN_SINGLE_LINE_PT,
  STICKER_PRESETS,
  TEXT_SWATCHES,
} from '../constants/layout.ts';
import type {
  ComputedGridLayout,
  FontOptionId,
  LayoutConfig,
  PdfCanvasMode,
  StickerSettings,
  StickerShape,
} from '../types/sticker.ts';
import type { ParsedSheetResult } from '../utils/excelParser.ts';
import type { PdfExportProgress } from '../utils/pdfGenerator.ts';

export type SidebarTab = 'data' | 'ukuran' | 'desain';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  parsedSheet: ParsedSheetResult | null;
  totalStickers: number;
  totalPages: number;
  grid: ComputedGridLayout;
  stats: {
    singleLine: number;
    twoLines: number;
    warnings: number;
  };
  settings: StickerSettings;
  showSafeGuides: boolean;
  isExporting: boolean;
  exportProgress: PdfExportProgress | null;
  uploadError: string | null;
  onFileUpload: (file: File) => void;
  onLoadSample: () => void;
  onOpenBulkModal: () => void;
  onColumnChange: (colIndex: number) => void;
  onSettingsChange: (patch: Partial<StickerSettings>) => void;
  onLayoutChange: (patch: Partial<LayoutConfig>) => void;
  onResetDefaults: () => void;
  onToggleSafeGuides: (val: boolean) => void;
  onJumpToNextWarning: () => void;
  onExportPdf: () => void;
}

const FONT_SIZE_PRESETS = [11.5, 12.5, 14, 16];

const SHAPE_OPTIONS: { id: StickerShape; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'rectangle', label: 'Kotak' },
  { id: 'pill', label: 'Kapsul' },
  { id: 'circle', label: 'Lingkaran' },
  { id: 'chamfer', label: 'Chamfer' },
];

function ShapeGlyph({ shape }: { shape: StickerShape }) {
  switch (shape) {
    case 'rectangle':
      return (
        <svg viewBox="0 0 36 22" className="h-5 w-8">
          <rect
            x="2"
            y="2"
            width="32"
            height="18"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      );
    case 'pill':
      return (
        <svg viewBox="0 0 36 22" className="h-5 w-8">
          <rect
            x="2"
            y="2"
            width="32"
            height="18"
            rx="9"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 36 22" className="h-5 w-8">
          <ellipse
            cx="18"
            cy="11"
            rx="15"
            ry="9"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      );
    case 'chamfer':
      return (
        <svg viewBox="0 0 36 22" className="h-5 w-8">
          <polygon
            points="7,2 29,2 34,7 34,15 29,20 7,20 2,15 2,7"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 22" className="h-5 w-8">
          <rect
            x="2"
            y="2"
            width="32"
            height="18"
            rx="4"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

export function Sidebar({
  activeTab,
  onTabChange,
  parsedSheet,
  totalStickers,
  totalPages,
  grid,
  stats,
  settings,
  showSafeGuides,
  isExporting,
  exportProgress,
  uploadError,
  onFileUpload,
  onLoadSample,
  onOpenBulkModal,
  onColumnChange,
  onSettingsChange,
  onLayoutChange,
  onResetDefaults,
  onToggleSafeGuides,
  onJumpToNextWarning,
  onExportPdf,
}: SidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [unit, setUnit] = useState<'cm' | 'mm'>('cm');

  const toDisplayUnit = (mm: number) =>
    unit === 'cm' ? Number((mm / 10).toFixed(2)) : Number(mm.toFixed(1));

  const fromDisplayUnit = (val: number) => (unit === 'cm' ? val * 10 : val);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileUpload(file);
  };

  const handleMediaPresetChange = (presetId: string) => {
    const found = MEDIA_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    if (presetId === 'custom') {
      onLayoutChange({ mediaPresetId: 'custom' });
    } else {
      onLayoutChange({
        mediaPresetId: presetId,
        mediaWidthMm: found.widthMm,
        mediaHeightMm: found.heightMm,
      });
    }
  };

  const handleStickerPresetChange = (presetId: string) => {
    const found = STICKER_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    if (presetId === 'custom') {
      onLayoutChange({ stickerPresetId: 'custom' });
    } else {
      onLayoutChange({
        stickerPresetId: presetId,
        stickerWidthMm: found.widthMm,
        stickerHeightMm: found.heightMm,
      });
      if (found.defaultShape) {
        onSettingsChange({ shape: found.defaultShape });
      }
    }
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white lg:w-[370px] lg:shrink-0">
      {/* Studio Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Printer className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              Studio Stiker & Label
            </h1>
            <p className="text-[11px] text-slate-500">
              {(grid.sheetWidthMm / 10).toFixed(1).replace(/\.0$/, '')}×
              {(grid.sheetHeightMm / 10).toFixed(1).replace(/\.0$/, '')} cm •{' '}
              {grid.stickersPerPage} pcs/hal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
          title="Reset ke pengaturan standar (33×54 cm, 6×3 cm)"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* 3-Tab Studio Navigation */}
      <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
        <button
          type="button"
          onClick={() => onTabChange('data')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === 'data'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Data
        </button>
        <button
          type="button"
          onClick={() => onTabChange('ukuran')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === 'ukuran'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Ruler className="h-3.5 w-3.5" />
          Ukuran
        </button>
        <button
          type="button"
          onClick={() => onTabChange('desain')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === 'desain'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          Desain
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {activeTab === 'data' && (
          <>
            {/* Drag & Drop Excel / CSV */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed px-4 py-5 text-center transition ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70'
                  : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onFileUpload(file);
                  e.target.value = '';
                }}
              />
              <Upload className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              <p className="text-xs font-semibold text-slate-800">
                Unggah File Excel atau CSV
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Tarik & lepas file (.xlsx, .xls, .csv) ke sini
              </p>
            </div>

            {/* Quick Alternative Inputs */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenBulkModal}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
              >
                <ClipboardList className="h-3.5 w-3.5 text-indigo-600" />
                Ketik / Tempel Teks
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Contoh 452 Nama
              </button>
            </div>

            {uploadError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                {uploadError}
              </div>
            )}

            {/* Loaded Data Info & Summary */}
            {totalStickers > 0 && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {parsedSheet ? parsedSheet.fileName : 'Daftar Input Manual'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {totalStickers} stiker • {totalPages} lembar ({grid.cols}×
                      {grid.rows} = {grid.stickersPerPage}/lembar)
                    </p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                </div>

                {parsedSheet && parsedSheet.columns.length > 1 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Pilih Kolom Teks
                    </label>
                    <select
                      value={parsedSheet.selectedColumnIndex}
                      onChange={(e) => onColumnChange(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                    >
                      {parsedSheet.columns.map((col) => (
                        <option key={col.index} value={col.index}>
                          {col.header} ({col.sampleCount} baris)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md bg-white px-2 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                    1 Baris: <strong>{stats.singleLine}</strong>
                  </span>
                  <span className="rounded-md bg-white px-2 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                    2 Baris: <strong>{stats.twoLines}</strong>
                  </span>
                  {stats.warnings > 0 && (
                    <button
                      type="button"
                      onClick={onJumpToNextWarning}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 font-semibold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      Perlu Cek: {stats.warnings}
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'ukuran' && (
          <>
            {/* Unit Toggle */}
            <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2">
              <span className="text-xs font-semibold text-slate-700">
                Satuan Input Ukuran
              </span>
              <div className="inline-flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
                {(['cm', 'mm'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold uppercase transition ${
                      unit === u
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {/* Paper / Media Size */}
            <section className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  Ukuran Kertas / Media
                </h3>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                  {(['portrait', 'landscape'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => onLayoutChange({ orientation: ori })}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize transition ${
                        settings.layout.orientation === ori
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              <select
                value={settings.layout.mediaPresetId}
                onChange={(e) => handleMediaPresetChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {MEDIA_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">
                    Lebar ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    min={unit === 'cm' ? 5 : 50}
                    value={toDisplayUnit(settings.layout.mediaWidthMm)}
                    onChange={(e) =>
                      onLayoutChange({
                        mediaPresetId: 'custom',
                        mediaWidthMm: Math.max(
                          50,
                          fromDisplayUnit(Number(e.target.value) || 50)
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">
                    Tinggi ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    min={unit === 'cm' ? 5 : 50}
                    value={toDisplayUnit(settings.layout.mediaHeightMm)}
                    onChange={(e) =>
                      onLayoutChange({
                        mediaPresetId: 'custom',
                        mediaHeightMm: Math.max(
                          50,
                          fromDisplayUnit(Number(e.target.value) || 50)
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Sticker Size & Gap */}
            <section className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
              <h3 className="text-xs font-bold text-slate-900">
                Ukuran Stiker & Jarak
              </h3>

              <select
                value={settings.layout.stickerPresetId}
                onChange={(e) => handleStickerPresetChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {STICKER_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">
                    Lebar ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    min={unit === 'cm' ? 1 : 10}
                    value={toDisplayUnit(settings.layout.stickerWidthMm)}
                    onChange={(e) =>
                      onLayoutChange({
                        stickerPresetId: 'custom',
                        stickerWidthMm: Math.max(
                          10,
                          fromDisplayUnit(Number(e.target.value) || 10)
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">
                    Tinggi ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    min={unit === 'cm' ? 1 : 10}
                    value={toDisplayUnit(settings.layout.stickerHeightMm)}
                    onChange={(e) =>
                      onLayoutChange({
                        stickerPresetId: 'custom',
                        stickerHeightMm: Math.max(
                          10,
                          fromDisplayUnit(Number(e.target.value) || 10)
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">
                    Jarak ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.05' : '0.5'}
                    min={0}
                    value={toDisplayUnit(settings.layout.gapMm)}
                    onChange={(e) =>
                      onLayoutChange({
                        gapMm: Math.max(0, fromDisplayUnit(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Grid Auto vs Custom */}
            <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Hitung Grid Otomatis
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Hasil: {grid.cols} kolom × {grid.rows} baris ={' '}
                    <strong>{grid.stickersPerPage} pcs</strong>/lembar
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.layout.autoGrid}
                  onChange={(e) =>
                    onLayoutChange({ autoGrid: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-slate-900"
                />
              </label>

              {settings.layout.autoGrid ? (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-600">
                      Batas Margin Kertas Minimal
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-800">
                      {toDisplayUnit(settings.layout.minMarginMm)} {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    step={1}
                    value={settings.layout.minMarginMm}
                    onChange={(e) =>
                      onLayoutChange({ minMarginMm: Number(e.target.value) })
                    }
                    className="w-full accent-slate-900"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">
                      Jumlah Kolom
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={settings.layout.customCols}
                      onChange={(e) =>
                        onLayoutChange({
                          customCols: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">
                      Jumlah Baris
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={settings.layout.customRows}
                      onChange={(e) =>
                        onLayoutChange({
                          customRows: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    />
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Posisi center otomatis • Margin: {(grid.marginXMm / 10).toFixed(2)} ×{' '}
                {(grid.marginYMm / 10).toFixed(2)} cm
              </p>
            </section>
          </>
        )}

        {activeTab === 'desain' && (
          <>
            {/* Shape Selector */}
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Bentuk Stiker
              </h3>
              <div className="grid grid-cols-5 gap-1.5">
                {SHAPE_OPTIONS.map((opt) => {
                  const active = settings.shape === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSettingsChange({ shape: opt.id })}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[10px] font-semibold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <ShapeGlyph shape={opt.id} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {(settings.shape === 'rounded' || settings.shape === 'chamfer') && (
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-700">
                      {settings.shape === 'chamfer'
                        ? 'Potongan Sudut'
                        : 'Radius Sudut'}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-800">
                      {settings.cornerRadiusMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={8}
                    step={0.5}
                    value={settings.cornerRadiusMm}
                    onChange={(e) =>
                      onSettingsChange({ cornerRadiusMm: Number(e.target.value) })
                    }
                    className="w-full accent-slate-900"
                  />
                </div>
              )}
            </section>

            {/* Color Themes & Custom Colors */}
            <section className="space-y-3 border-t border-slate-200 pt-4">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Tema & Warna
              </h3>

              <div className="grid grid-cols-3 gap-1.5">
                {COLOR_THEME_PRESETS.map((theme) => {
                  const isActive =
                    settings.canvasColor.toUpperCase() === theme.canvasColor &&
                    settings.textColor.toUpperCase() === theme.textColor;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        onSettingsChange({
                          canvasColor: theme.canvasColor,
                          textColor: theme.textColor,
                          outlineColor: theme.outlineColor,
                        })
                      }
                      className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left transition ${
                        isActive
                          ? 'border-indigo-600 ring-1 ring-indigo-600'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[9px] font-bold"
                        style={{
                          backgroundColor: theme.canvasColor,
                          color: theme.textColor,
                        }}
                      >
                        A
                      </span>
                      <span className="truncate text-[10px] font-semibold text-slate-700">
                        {theme.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Canvas Fill Color */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Warna Canvas
                  </span>
                  <span className="font-mono text-[11px] uppercase text-slate-500">
                    {settings.canvasColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CANVAS_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onSettingsChange({ canvasColor: hex })}
                      className={`h-6 w-6 rounded-full border transition ${
                        settings.canvasColor.toUpperCase() === hex
                          ? 'scale-110 border-indigo-600 ring-2 ring-indigo-200'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                  <label
                    className="flex h-6 cursor-pointer items-center gap-1 rounded-full border border-slate-300 bg-white px-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                    title="Pilih warna custom"
                  >
                    <input
                      type="color"
                      value={settings.canvasColor}
                      onChange={(e) =>
                        onSettingsChange({ canvasColor: e.target.value })
                      }
                      className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                    />
                    Custom
                  </label>
                </div>
              </div>

              {/* Text Color */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Warna Teks
                  </span>
                  <span className="font-mono text-[11px] uppercase text-slate-500">
                    {settings.textColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {TEXT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onSettingsChange({ textColor: hex })}
                      className={`h-6 w-6 rounded-full border transition ${
                        settings.textColor.toUpperCase() === hex
                          ? 'scale-110 border-indigo-600 ring-2 ring-indigo-200'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                  <label
                    className="flex h-6 cursor-pointer items-center gap-1 rounded-full border border-slate-300 bg-white px-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                    title="Pilih warna teks custom"
                  >
                    <input
                      type="color"
                      value={settings.textColor}
                      onChange={(e) =>
                        onSettingsChange({ textColor: e.target.value })
                      }
                      className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                    />
                    Custom
                  </label>
                </div>
              </div>
            </section>

            {/* Typography */}
            <section className="space-y-2.5 border-t border-slate-200 pt-4">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Tipografi
              </h3>
              <select
                value={settings.fontId}
                onChange={(e) =>
                  onSettingsChange({ fontId: e.target.value as FontOptionId })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {Object.values(FONT_OPTIONS).map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Ukuran Font Dasar
                  </span>
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    {settings.baseFontSizePt.toFixed(2).replace(/\.00$/, '')} pt
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_SINGLE_LINE_PT}
                  max={MAX_BASE_FONT_PT}
                  step={0.25}
                  value={settings.baseFontSizePt}
                  onChange={(e) =>
                    onSettingsChange({ baseFontSizePt: Number(e.target.value) })
                  }
                  className="w-full accent-slate-900"
                />
                <div className="mt-1.5 flex items-center gap-1.5">
                  {FONT_SIZE_PRESETS.map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => onSettingsChange({ baseFontSizePt: pt })}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                        settings.baseFontSizePt === pt
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pt} pt
                    </button>
                  ))}
                </div>
                <label className="mt-2 flex cursor-pointer items-start justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-xs text-slate-700">
                    Pasangan di baris ke-2
                    <span className="mt-0.5 block text-[10px] font-normal text-slate-400">
                      “Bp. Budi &amp; Istri” → “Bp. Budi” / “&amp; Istri”
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.partnerOnSecondLine}
                    onChange={(e) =>
                      onSettingsChange({
                        partnerOnSecondLine: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-indigo-600"
                  />
                </label>
              </div>
            </section>

            {/* PDF Output Mode & Preview Helpers */}
            <section className="space-y-2.5 border-t border-slate-200 pt-4">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Format Output PDF (CorelDRAW Curves)
              </h3>

              <select
                value={settings.pdfCanvasMode}
                onChange={(e) =>
                  onSettingsChange({
                    pdfCanvasMode: e.target.value as PdfCanvasMode,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="white-canvas">
                  Canvas Warna (Tanpa Outline)
                </option>
                <option value="canvas-with-outline">
                  Canvas Warna + Garis Potong
                </option>
                <option value="text-only">
                  Teks Curves Saja (Tanpa Canvas)
                </option>
              </select>

              {settings.pdfCanvasMode === 'canvas-with-outline' && (
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">
                      Warna Garis
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={settings.outlineColor}
                        onChange={(e) =>
                          onSettingsChange({ outlineColor: e.target.value })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                      />
                      <span className="font-mono text-[10px] uppercase text-slate-600">
                        {settings.outlineColor}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">
                      Tebal ({settings.outlineWidthMm.toFixed(2)} mm)
                    </label>
                    <input
                      type="range"
                      min={0.1}
                      max={0.6}
                      step={0.05}
                      value={settings.outlineWidthMm}
                      onChange={(e) =>
                        onSettingsChange({
                          outlineWidthMm: Number(e.target.value),
                        })
                      }
                      className="w-full accent-slate-900"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5 pt-1 text-xs">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-slate-700">Latar bantu kontras (layar)</span>
                  <input
                    type="checkbox"
                    checked={settings.showPreviewGuides}
                    onChange={(e) =>
                      onSettingsChange({ showPreviewGuides: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-slate-700">Area aman teks (layar)</span>
                  <input
                    type="checkbox"
                    checked={showSafeGuides}
                    onChange={(e) => onToggleSafeGuides(e.target.checked)}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                </label>

                {settings.pdfCanvasMode !== 'text-only' && (
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                    <span className="text-slate-700">
                      Canvas slot kosong (hal akhir)
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.showEmptyCutLines}
                      onChange={(e) =>
                        onSettingsChange({
                          showEmptyCutLines: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded accent-slate-900"
                    />
                  </label>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      {/* Footer Export CTA */}
      <div className="border-t border-slate-200 bg-slate-50 p-3.5">
        {isExporting && exportProgress && (
          <div className="mb-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Mengonversi ke kurva PDF...</span>
              <span>
                {exportProgress.currentPage} / {exportProgress.totalPages}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-slate-900 transition-all duration-150"
                style={{
                  width: `${Math.round(
                    (exportProgress.currentPage / exportProgress.totalPages) *
                      100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={totalStickers === 0 || isExporting}
          onClick={onExportPdf}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses PDF...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Download PDF Curves ({totalPages} Hal)
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
