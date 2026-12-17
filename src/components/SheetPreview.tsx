import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Edit3,
  FileSpreadsheet,
  LayoutGrid,
  Maximize2,
  MoveHorizontal,
  RotateCcw,
  ScrollText,
  Search,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FONT_OPTIONS,
  PT_TO_MM,
  buildStickerShapeSvgPath,
  getLineYPositionsMm,
  getStickerPositionForLayout,
} from '../constants/layout.ts';
import type {
  ComputedGridLayout,
  FittedSticker,
  StickerSettings,
} from '../types/sticker.ts';
import { fitStickerText } from '../utils/smartTextFit.ts';

interface SheetPreviewProps {
  stickers: FittedSticker[];
  grid: ComputedGridLayout;
  currentPage: number;
  totalPages: number;
  settings: StickerSettings;
  showSafeGuides: boolean;
  highlightedStickerId: string | null;
  searchQuery: string;
  searchMatchesCount: number;
  onPageChange: (page: number) => void;
  onSearchChange: (q: string) => void;
  onNextMatch: () => void;
  onUpdateStickerText: (id: string, newText: string) => void;
  onDeleteSticker: (id: string) => void;
  onLoadSample: () => void;
  onOpenBulkModal: () => void;
}

type ViewMode = 'sheet' | 'cards';
type ZoomMode = 'fit-width' | 'fit-page' | 'manual';
type CardFilter = 'all' | 'two-lines' | 'warnings';

const ZOOM_PRESETS = [0.6, 0.8, 1.0, 1.25, 1.5, 2.0];

export function SheetPreview({
  stickers,
  grid,
  currentPage,
  totalPages,
  settings,
  showSafeGuides,
  highlightedStickerId,
  searchQuery,
  searchMatchesCount,
  onPageChange,
  onSearchChange,
  onNextMatch,
  onUpdateStickerText,
  onDeleteSticker,
  onLoadSample,
  onOpenBulkModal,
}: SheetPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('sheet');
  const [cardFilter, setCardFilter] = useState<CardFilter>('all');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit-width');
  const [manualZoom, setManualZoom] = useState(1.25);
  const [containerSize, setContainerSize] = useState({ width: 960, height: 700 });

  const [editingSticker, setEditingSticker] = useState<FittedSticker | null>(
    null
  );
  const [draftText, setDraftText] = useState('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      setContainerSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const basePxPerMm = 2.4;
  const availWidth = Math.max(220, containerSize.width - 40);
  const availHeight = Math.max(240, containerSize.height - 80);

  const fitWidthScale = Math.max(
    0.75,
    Math.min(4.2, availWidth / grid.sheetWidthMm)
  );
  const fitPageScale = Math.max(
    0.45,
    Math.min(availWidth / grid.sheetWidthMm, availHeight / grid.sheetHeightMm)
  );

  const pxPerMm =
    zoomMode === 'fit-width'
      ? fitWidthScale
      : zoomMode === 'fit-page'
        ? fitPageScale
        : basePxPerMm * manualZoom;

  const svgWidthPx = Math.round(grid.sheetWidthMm * pxPerMm);
  const svgHeightPx = Math.round(grid.sheetHeightMm * pxPerMm);
  const zoomPercent = Math.round((pxPerMm / basePxPerMm) * 100);

  const font = FONT_OPTIONS[settings.fontId];
  const pageStartIdx = (currentPage - 1) * grid.stickersPerPage;
  const pageStickers = useMemo(
    () => stickers.slice(pageStartIdx, pageStartIdx + grid.stickersPerPage),
    [stickers, pageStartIdx, grid.stickersPerPage]
  );

  const hasPdfCanvas = settings.pdfCanvasMode !== 'text-only';
  const hasPdfOutline = settings.pdfCanvasMode === 'canvas-with-outline';
  const slotCount =
    hasPdfCanvas && settings.showEmptyCutLines
      ? grid.stickersPerPage
      : pageStickers.length;

  const cardItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList = q
      ? stickers.filter((s) => s.item.editedText.toLowerCase().includes(q))
      : pageStickers;

    if (cardFilter === 'two-lines') {
      return (q ? baseList : stickers).filter((s) => s.lines.length > 1);
    }
    if (cardFilter === 'warnings') {
      return (q ? baseList : stickers).filter((s) => s.isWarning);
    }
    return baseList;
  }, [stickers, pageStickers, searchQuery, cardFilter]);

  const openEditor = (fitted: FittedSticker) => {
    setEditingSticker(fitted);
    setDraftText(fitted.item.editedText);
  };

  const liveDraftFitted = editingSticker
    ? fitStickerText(
        { ...editingSticker.item, editedText: draftText },
        settings.fontId,
        settings.baseFontSizePt,
        grid.maxTextWidthMm,
        undefined,
        settings.partnerOnSecondLine
      )
    : null;

  const handleSaveEdit = () => {
    if (!editingSticker) return;
    onUpdateStickerText(editingSticker.item.id, draftText);
    setEditingSticker(null);
  };

  const handleZoomOut = () => {
    const current = pxPerMm / basePxPerMm;
    setZoomMode('manual');
    setManualZoom(Math.max(0.45, Math.round((current - 0.2) * 100) / 100));
  };

  const handleZoomIn = () => {
    const current = pxPerMm / basePxPerMm;
    setZoomMode('manual');
    setManualZoom(Math.min(3.5, Math.round((current + 0.2) * 100) / 100));
  };

  const sheetBgForScreen =
    settings.showPreviewGuides && hasPdfCanvas && !hasPdfOutline
      ? '#CBD5E1'
      : '#FFFFFF';

  if (stickers.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center bg-slate-100 p-6 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Studio Stiker & Label Siap Pakai
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Unggah file Excel/CSV, tempel daftar nama langsung, atau gunakan
            contoh data untuk membuat stiker berbagai ukuran, bentuk, dan warna.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenBulkModal}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <ClipboardList className="h-4 w-4" />
              Ketik / Tempel Teks
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Sparkles className="h-4 w-4" />
              Muat Contoh (452)
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-slate-100">
      {/* Top Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:px-4 sm:py-2.5">
        {/* View Mode Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
              viewMode === 'sheet'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>Kertas</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
              viewMode === 'cards'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Kartu</span>
          </button>
        </div>

        {/* Pagination */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            title="Halaman sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1 text-xs font-medium text-slate-700">
            <select
              value={currentPage}
              onChange={(e) => onPageChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {Array.from({ length: totalPages }, (_, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  Hal {idx + 1}
                </option>
              ))}
            </select>
            <span className="text-slate-500">/ {totalPages}</span>
          </div>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            title="Halaman berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchMatchesCount > 0) {
                  onNextMatch();
                }
              }}
              placeholder="Cari..."
              className="w-28 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-6 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-44"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={onNextMatch}
              disabled={searchMatchesCount === 0}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {searchMatchesCount}
            </button>
          )}
        </div>

        {/* Zoom Controls */}
        {viewMode === 'sheet' && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoomMode('fit-width')}
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition ${
                zoomMode === 'fit-width'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Pas lebar layar"
            >
              <MoveHorizontal className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Lebar</span>
            </button>

            <button
              type="button"
              onClick={() => setZoomMode('fit-page')}
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition ${
                zoomMode === 'fit-page'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Lihat 1 halaman penuh"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">1 Hal</span>
            </button>

            <button
              type="button"
              onClick={handleZoomOut}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              title="Perkecil"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>

            <select
              value={zoomMode === 'manual' ? String(manualZoom) : 'auto'}
              onChange={(e) => {
                if (e.target.value !== 'auto') {
                  setZoomMode('manual');
                  setManualZoom(Number(e.target.value));
                }
              }}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {zoomMode !== 'manual' && (
                <option value="auto">{zoomPercent}%</option>
              )}
              {ZOOM_PRESETS.map((z) => (
                <option key={z} value={String(z)}>
                  {Math.round(z * 100)}%
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleZoomIn}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              title="Perbesar"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Info Status Banner */}
      <div className="hidden flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-1.5 text-[11px] text-slate-600 sm:flex">
        <span>
          <strong className="text-emerald-700">
            Siap CorelDRAW (Curves):
          </strong>{' '}
          Media {(grid.sheetWidthMm / 10).toFixed(1).replace(/\.0$/, '')}×
          {(grid.sheetHeightMm / 10).toFixed(1).replace(/\.0$/, '')} cm •
          Stiker {(grid.stickerWidthMm / 10).toFixed(1).replace(/\.0$/, '')}×
          {(grid.stickerHeightMm / 10).toFixed(1).replace(/\.0$/, '')} cm •
          Jarak {(grid.gapMm / 10).toFixed(2).replace(/\.00$/, '').replace(/0$/, '')} cm
        </span>
        <span className="text-slate-400">
          Klik stiker mana saja untuk edit atau hapus
        </span>
      </div>

      {/* Main Content Area */}
      <div ref={containerRef} className="flex-1 overflow-auto p-3 sm:p-5">
        {viewMode === 'sheet' ? (
          <div className="mx-auto flex w-fit flex-col items-center">
            <div className="mb-2 flex w-full items-center justify-between gap-3 text-[11px] font-medium text-slate-500">
              <span>
                Hal {currentPage}/{totalPages} • Slot {pageStartIdx + 1}–
                {pageStartIdx + pageStickers.length}
              </span>
              <span>
                {grid.cols}×{grid.rows} = {grid.stickersPerPage} pcs/hal
              </span>
            </div>

            <div
              className="relative border border-slate-300 bg-white shadow-sm"
              style={{ width: svgWidthPx, height: svgHeightPx }}
            >
              <svg
                viewBox={`0 0 ${grid.sheetWidthMm} ${grid.sheetHeightMm}`}
                width={svgWidthPx}
                height={svgHeightPx}
                className="block select-none"
              >
                <rect
                  x={0}
                  y={0}
                  width={grid.sheetWidthMm}
                  height={grid.sheetHeightMm}
                  fill={sheetBgForScreen}
                />

                {/* Preview Column Labels */}
                {grid.marginYMm >= 8 &&
                  Array.from({ length: grid.cols }, (_, col) => {
                    const cx =
                      grid.marginXMm +
                      col * (grid.stickerWidthMm + grid.gapMm) +
                      grid.stickerWidthMm / 2;
                    return (
                      <text
                        key={`col-${col}`}
                        x={cx}
                        y={Math.max(4, grid.marginYMm - 5)}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize={3.4}
                        fontFamily="Arial, sans-serif"
                        fontWeight={600}
                      >
                        K{col + 1}
                      </text>
                    );
                  })}

                {/* Preview Row Labels */}
                {grid.marginXMm >= 7 &&
                  Array.from({ length: grid.rows }, (_, row) => {
                    const cy =
                      grid.marginYMm +
                      row * (grid.stickerHeightMm + grid.gapMm) +
                      grid.stickerHeightMm / 2;
                    return (
                      <text
                        key={`row-${row}`}
                        x={grid.marginXMm - 3}
                        y={cy}
                        textAnchor="end"
                        dominantBaseline="central"
                        fill="#475569"
                        fontSize={3.2}
                        fontFamily="Arial, sans-serif"
                        fontWeight={600}
                      >
                        {row + 1}
                      </text>
                    );
                  })}

                {/* Render Sticker Slots */}
                {Array.from({ length: slotCount }, (_, slot) => {
                  const fitted = pageStickers[slot];
                  const { xMm, yMm } = getStickerPositionForLayout(slot, grid);
                  const isHighlighted =
                    fitted && fitted.item.id === highlightedStickerId;
                  const isEdited =
                    fitted && fitted.item.editedText !== fitted.item.rawText;

                  const yPositions = fitted
                    ? getLineYPositionsMm(
                        yMm,
                        fitted.lines.map((l) => l.fontSizePt),
                        grid.stickerHeightMm
                      )
                    : [];

                  const shapePath = buildStickerShapeSvgPath(
                    xMm,
                    yMm,
                    grid.stickerWidthMm,
                    grid.stickerHeightMm,
                    settings.shape,
                    settings.cornerRadiusMm
                  );

                  const boxStroke = isHighlighted
                    ? '#4F46E5'
                    : fitted?.isWarning
                      ? '#F59E0B'
                      : isEdited
                        ? '#10B981'
                        : hasPdfOutline
                          ? settings.outlineColor
                          : settings.showPreviewGuides && !hasPdfCanvas
                            ? '#94A3B8'
                            : 'transparent';

                  const boxFill = hasPdfCanvas
                    ? settings.canvasColor
                    : 'transparent';

                  return (
                    <g
                      key={slot}
                      onClick={() => fitted && openEditor(fitted)}
                      className={fitted ? 'group cursor-pointer' : undefined}
                    >
                      <path
                        d={shapePath}
                        fill={boxFill}
                        stroke={boxStroke}
                        strokeWidth={
                          isHighlighted || fitted?.isWarning || isEdited
                            ? 1.8
                            : hasPdfOutline
                              ? Math.max(0.8, settings.outlineWidthMm * 3)
                              : 1
                        }
                        strokeDasharray={
                          !hasPdfCanvas &&
                          settings.showPreviewGuides &&
                          !isHighlighted &&
                          !fitted?.isWarning &&
                          !isEdited
                            ? '3 2'
                            : undefined
                        }
                        vectorEffect="non-scaling-stroke"
                        className={
                          fitted
                            ? 'transition-opacity group-hover:opacity-85 group-hover:stroke-indigo-500'
                            : undefined
                        }
                      />

                      {showSafeGuides && (
                        <rect
                          x={
                            xMm +
                            (grid.stickerWidthMm - grid.maxTextWidthMm) / 2
                          }
                          y={
                            yMm +
                            (grid.stickerHeightMm - grid.maxTextHeightMm) / 2
                          }
                          width={grid.maxTextWidthMm}
                          height={grid.maxTextHeightMm}
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth={0.9}
                          strokeDasharray="2 2"
                          vectorEffect="non-scaling-stroke"
                          opacity={0.8}
                        />
                      )}

                      {fitted &&
                        fitted.lines.map((line, lineIdx) => (
                          <text
                            key={lineIdx}
                            x={xMm + grid.stickerWidthMm / 2}
                            y={yPositions[lineIdx]}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={settings.textColor}
                            fontFamily={font.cssFontFamily}
                            fontWeight={font.cssFontWeight}
                            fontSize={line.fontSizePt * PT_TO_MM}
                          >
                            {line.text}
                          </text>
                        ))}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        ) : (
          /* Mode Cek Kartu Besar — Sangat Responsif di HP, Tablet, Desktop */
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setCardFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    cardFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Halaman {currentPage} ({pageStickers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCardFilter('two-lines')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    cardFilter === 'two-lines'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  2 Baris ({stickers.filter((s) => s.lines.length > 1).length})
                </button>
                <button
                  type="button"
                  onClick={() => setCardFilter('warnings')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    cardFilter === 'warnings'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Perlu Cek ({stickers.filter((s) => s.isWarning).length})
                </button>
              </div>

              <span className="text-xs text-slate-500">
                <strong>{cardItems.length}</strong> stiker
              </span>
            </div>

            {cardItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Tidak ada stiker pada filter ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cardItems.map((fitted) => {
                  const idx = fitted.item.originalIndex;
                  const pageNum = Math.floor(idx / grid.stickersPerPage) + 1;
                  const slotInPage = idx % grid.stickersPerPage;
                  const rowNum = Math.floor(slotInPage / grid.cols) + 1;
                  const colNum = (slotInPage % grid.cols) + 1;
                  const ys = getLineYPositionsMm(
                    0,
                    fitted.lines.map((l) => l.fontSizePt),
                    grid.stickerHeightMm
                  );
                  const minPt =
                    fitted.lines.length > 0
                      ? Math.min(...fitted.lines.map((l) => l.fontSizePt))
                      : settings.baseFontSizePt;

                  const cardShapePath = buildStickerShapeSvgPath(
                    0,
                    0,
                    grid.stickerWidthMm,
                    grid.stickerHeightMm,
                    settings.shape,
                    settings.cornerRadiusMm
                  );

                  return (
                    <div
                      key={fitted.item.id}
                      onClick={() => openEditor(fitted)}
                      className={`group cursor-pointer rounded-2xl border bg-white p-3 transition hover:border-indigo-400 hover:shadow-md ${
                        fitted.item.id === highlightedStickerId
                          ? 'border-indigo-500 ring-2 ring-indigo-200'
                          : fitted.isWarning
                            ? 'border-amber-300 bg-amber-50/20'
                            : 'border-slate-200'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-500">
                          #{idx + 1} • Hal {pageNum} (B{rowNum} K{colNum})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              fitted.lines.length > 1
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {fitted.lines.length} Baris • {minPt} pt
                          </span>
                          <Edit3 className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600" />
                        </div>
                      </div>

                      <div className="flex items-center justify-center rounded-xl bg-slate-200/80 p-3">
                        <svg
                          viewBox={`-1 -1 ${grid.stickerWidthMm + 2} ${grid.stickerHeightMm + 2}`}
                          className="max-h-36 w-full"
                        >
                          <path
                            d={cardShapePath}
                            fill={
                              hasPdfCanvas ? settings.canvasColor : '#FFFFFF'
                            }
                            stroke={
                              hasPdfOutline
                                ? settings.outlineColor
                                : 'transparent'
                            }
                            strokeWidth={0.35}
                          />
                          {fitted.lines.map((line, i) => (
                            <text
                              key={i}
                              x={grid.stickerWidthMm / 2}
                              y={ys[i]}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill={settings.textColor}
                              fontFamily={font.cssFontFamily}
                              fontWeight={font.cssFontWeight}
                              fontSize={line.fontSizePt * PT_TO_MM}
                            >
                              {line.text}
                            </text>
                          ))}
                        </svg>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Inline Sticker Editor Modal */}
      {editingSticker && liveDraftFitted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setEditingSticker(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Edit Stiker #{editingSticker.item.originalIndex + 1}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSticker(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 flex justify-center rounded-xl bg-slate-200/80 p-4">
              <svg
                viewBox={`-1 -1 ${grid.stickerWidthMm + 2} ${grid.stickerHeightMm + 2}`}
                className="max-h-40 w-72"
              >
                <path
                  d={buildStickerShapeSvgPath(
                    0,
                    0,
                    grid.stickerWidthMm,
                    grid.stickerHeightMm,
                    settings.shape,
                    settings.cornerRadiusMm
                  )}
                  fill={hasPdfCanvas ? settings.canvasColor : '#FFFFFF'}
                  stroke={
                    hasPdfOutline ? settings.outlineColor : 'transparent'
                  }
                  strokeWidth={0.35}
                />
                {liveDraftFitted.lines.map((line, i) => {
                  const ys = getLineYPositionsMm(
                    0,
                    liveDraftFitted.lines.map((l) => l.fontSizePt),
                    grid.stickerHeightMm
                  );
                  return (
                    <text
                      key={i}
                      x={grid.stickerWidthMm / 2}
                      y={ys[i]}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={settings.textColor}
                      fontFamily={font.cssFontFamily}
                      fontWeight={font.cssFontWeight}
                      fontSize={line.fontSizePt * PT_TO_MM}
                    >
                      {line.text}
                    </text>
                  );
                })}
              </svg>
            </div>

            <label className="mb-1 block text-xs font-medium text-slate-700">
              Teks Stiker
            </label>
            <input
              type="text"
              autoFocus
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveEdit();
                if (e.key === 'Escape') setEditingSticker(null);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />

            <div className="mt-2.5 space-y-1 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
              {liveDraftFitted.lines.map((line, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="truncate pr-2 font-medium text-slate-700">
                    Baris {idx + 1}: {line.text}
                  </span>
                  <span className="shrink-0 font-mono text-slate-500">
                    {line.fontSizePt} pt • {line.widthMm.toFixed(1)}/
                    {grid.maxTextWidthMm.toFixed(0)} mm
                  </span>
                </div>
              ))}
              {liveDraftFitted.isWarning && liveDraftFitted.warningReason && (
                <p className="mt-1 flex items-center gap-1 font-medium text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {liveDraftFitted.warningReason}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSticker(editingSticker.item.id);
                    setEditingSticker(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
                {draftText !== editingSticker.item.rawText && (
                  <button
                    type="button"
                    onClick={() => setDraftText(editingSticker.item.rawText)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSticker(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
