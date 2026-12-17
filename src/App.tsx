import {
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Palette,
  Printer,
  Ruler,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BulkInputModal } from './components/BulkInputModal.tsx';
import { SheetPreview } from './components/SheetPreview.tsx';
import { Sidebar, type SidebarTab } from './components/Sidebar.tsx';
import {
  CUT_LINE_COLOR,
  CUT_LINE_WIDTH_MM,
  DEFAULT_BASE_FONT_PT,
  DEFAULT_CORNER_RADIUS_MM,
  DEFAULT_LAYOUT_CONFIG,
  computeGridLayout,
} from './constants/layout.ts';
import type {
  LayoutConfig,
  StickerItem,
  StickerSettings,
} from './types/sticker.ts';
import {
  type ParsedSheetResult,
  extractItemsForColumn,
  parseWorkbookBuffer,
} from './utils/excelParser.ts';
import { loadOpenTypeFont } from './utils/fontCurves.ts';
import {
  type PdfExportProgress,
  generateStickersPdf,
} from './utils/pdfGenerator.ts';
import { fitStickerText } from './utils/smartTextFit.ts';

function createDefaultSettings(): StickerSettings {
  return {
    fontId: 'helvetica-bold',
    baseFontSizePt: DEFAULT_BASE_FONT_PT,
    partnerOnSecondLine: true,
    shape: 'rounded',
    cornerRadiusMm: DEFAULT_CORNER_RADIUS_MM,
    canvasColor: '#FFFFFF',
    textColor: '#000000',
    outlineColor: CUT_LINE_COLOR,
    outlineWidthMm: CUT_LINE_WIDTH_MM,
    showPreviewGuides: true,
    pdfCanvasMode: 'white-canvas',
    showEmptyCutLines: false,
    layout: { ...DEFAULT_LAYOUT_CONFIG },
  };
}

export function App() {
  const [parsedSheet, setParsedSheet] = useState<ParsedSheetResult | null>(null);
  const [items, setItems] = useState<StickerItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<StickerSettings>(createDefaultSettings);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('data');
  const [mobileScreen, setMobileScreen] = useState<'preview' | SidebarTab>(
    'preview'
  );
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatchCursor, setSearchMatchCursor] = useState(0);
  const [warningCursor, setWarningCursor] = useState(0);
  const [highlightedStickerId, setHighlightedStickerId] = useState<string | null>(
    null
  );

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<PdfExportProgress | null>(
    null
  );
  const [loadedFontRevision, setLoadedFontRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadOpenTypeFont(settings.fontId)
      .then(() => {
        if (!cancelled) setLoadedFontRevision((v) => v + 1);
      })
      .catch(() => {
        // Fallback ke metrik jsPDF jika TTF gagal dimuat
      });
    return () => {
      cancelled = true;
    };
  }, [settings.fontId]);

  const loadFromBuffer = useCallback(
    (buffer: ArrayBuffer, fileName: string) => {
      try {
        setUploadError(null);
        const parsed = parseWorkbookBuffer(buffer, fileName);
        setParsedSheet(parsed);
        setItems(parsed.items);
        setCurrentPage(1);
        setHighlightedStickerId(null);
        setSearchQuery('');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV.';
        setUploadError(message);
      }
    },
    []
  );

  const handleFileUpload = useCallback(
    async (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
        setUploadError('Format file harus .xlsx, .xls, atau .csv.');
        return;
      }
      const buffer = await file.arrayBuffer();
      loadFromBuffer(buffer, file.name);
      setMobileScreen('preview');
    },
    [loadFromBuffer]
  );

  const handleLoadSample = useCallback(async () => {
    try {
      setUploadError(null);
      const res = await fetch('/data_nama_undangan-rapi.xlsx');
      if (!res.ok) throw new Error('File contoh tidak ditemukan.');
      const buffer = await res.arrayBuffer();
      loadFromBuffer(buffer, 'data_nama_undangan-rapi.xlsx');
      setMobileScreen('preview');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memuat contoh data.'
      );
    }
  }, [loadFromBuffer]);

  useEffect(() => {
    let cancelled = false;
    fetch('/data_nama_undangan-rapi.xlsx')
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buffer) => {
        if (!cancelled && buffer) {
          loadFromBuffer(buffer, 'data_nama_undangan-rapi.xlsx');
        }
      })
      .catch(() => {
        // Abaikan jika file contoh tidak tersedia
      });
    return () => {
      cancelled = true;
    };
  }, [loadFromBuffer]);

  const handleApplyBulkList = (lines: string[], mode: 'replace' | 'append') => {
    const startIdx = mode === 'append' ? items.length : 0;
    const timestamp = Date.now();
    const newItems: StickerItem[] = lines.map((text, i) => ({
      id: `manual-${timestamp}-${i}`,
      rawText: text,
      editedText: text,
      originalIndex: startIdx + i,
    }));

    if (mode === 'append') {
      setItems((prev) => [...prev, ...newItems]);
    } else {
      setParsedSheet(null);
      setItems(newItems);
      setCurrentPage(1);
    }
    setHighlightedStickerId(null);
    setMobileScreen('preview');
  };

  const handleColumnChange = (colIndex: number) => {
    if (!parsedSheet) return;
    const nextItems = extractItemsForColumn(parsedSheet, colIndex);
    setParsedSheet({ ...parsedSheet, selectedColumnIndex: colIndex });
    setItems(nextItems);
    setCurrentPage(1);
    setHighlightedStickerId(null);
  };

  const handleSettingsChange = (patch: Partial<StickerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleLayoutChange = (patch: Partial<LayoutConfig>) => {
    setSettings((prev) => ({
      ...prev,
      layout: { ...prev.layout, ...patch },
    }));
  };

  const handleResetDefaults = () => {
    setSettings(createDefaultSettings());
  };

  const handleUpdateStickerText = (id: string, newText: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, editedText: newText } : item
      )
    );
  };

  const handleDeleteSticker = (id: string) => {
    setItems((prev) =>
      prev
        .filter((item) => item.id !== id)
        .map((item, idx) => ({ ...item, originalIndex: idx }))
    );
  };

  const grid = useMemo(
    () => computeGridLayout(settings.layout, settings.shape),
    [settings.layout, settings.shape]
  );

  const fittedStickers = useMemo(() => {
    void loadedFontRevision;
    return items.map((item) =>
      fitStickerText(
        item,
        settings.fontId,
        settings.baseFontSizePt,
        grid.maxTextWidthMm,
        undefined,
        settings.partnerOnSecondLine
      )
    );
  }, [
    items,
    settings.fontId,
    settings.baseFontSizePt,
    settings.partnerOnSecondLine,
    grid.maxTextWidthMm,
    loadedFontRevision,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(fittedStickers.length / grid.stickersPerPage)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const stats = useMemo(() => {
    let singleLine = 0;
    let twoLines = 0;
    let warnings = 0;
    for (const s of fittedStickers) {
      if (s.lines.length <= 1) singleLine++;
      else twoLines++;
      if (s.isWarning) warnings++;
    }
    return { singleLine, twoLines, warnings };
  }, [fittedStickers]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return fittedStickers
      .map((s, idx) => ({ id: s.item.id, idx, text: s.item.editedText }))
      .filter((entry) => entry.text.toLowerCase().includes(q));
  }, [fittedStickers, searchQuery]);

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setSearchMatchCursor(0);
    if (!q.trim()) {
      setHighlightedStickerId(null);
    }
  };

  const handleNextMatch = () => {
    if (searchMatches.length === 0) return;
    const cursor = searchMatchCursor % searchMatches.length;
    const target = searchMatches[cursor];
    const targetPage = Math.floor(target.idx / grid.stickersPerPage) + 1;
    setCurrentPage(targetPage);
    setHighlightedStickerId(target.id);
    setSearchMatchCursor((cursor + 1) % searchMatches.length);
  };

  const handleJumpToNextWarning = () => {
    const warningList = fittedStickers
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => s.isWarning);
    if (warningList.length === 0) return;
    const cursor = warningCursor % warningList.length;
    const target = warningList[cursor];
    const targetPage = Math.floor(target.idx / grid.stickersPerPage) + 1;
    setCurrentPage(targetPage);
    setHighlightedStickerId(target.s.item.id);
    setWarningCursor((cursor + 1) % warningList.length);
    setMobileScreen('preview');
  };

  const handleExportPdf = async () => {
    if (fittedStickers.length === 0 || isExporting) return;
    setIsExporting(true);
    setExportProgress({ currentPage: 1, totalPages });
    try {
      await generateStickersPdf(fittedStickers, settings, (progress) => {
        setExportProgress(progress);
      });
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  const handleMobileTabSelect = (screen: 'preview' | SidebarTab) => {
    setMobileScreen(screen);
    if (screen !== 'preview') {
      setSidebarTab(screen);
    }
  };

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-100 lg:flex-row">
      {/* Mobile / Tablet Compact Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2.5 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Printer className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              Studio Stiker & Label
            </p>
            <p className="text-[10px] text-slate-500">
              {fittedStickers.length} pcs • {totalPages} hal
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={fittedStickers.length === 0 || isExporting}
          onClick={handleExportPdf}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-xs disabled:bg-slate-300"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                {exportProgress
                  ? `${exportProgress.currentPage}/${exportProgress.totalPages}`
                  : '...'}
              </span>
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </>
          )}
        </button>
      </header>

      {/* Left Control Panel (Always visible on Desktop, Tab-switched on Mobile) */}
      <div
        className={`${
          mobileScreen === 'preview' ? 'hidden lg:flex' : 'flex min-h-0 flex-1'
        } lg:flex-none`}
      >
        <Sidebar
          activeTab={sidebarTab}
          onTabChange={(tab) => {
            setSidebarTab(tab);
            if (mobileScreen !== 'preview') setMobileScreen(tab);
          }}
          parsedSheet={parsedSheet}
          totalStickers={fittedStickers.length}
          totalPages={totalPages}
          grid={grid}
          stats={stats}
          settings={settings}
          showSafeGuides={showSafeGuides}
          isExporting={isExporting}
          exportProgress={exportProgress}
          uploadError={uploadError}
          onFileUpload={handleFileUpload}
          onLoadSample={handleLoadSample}
          onOpenBulkModal={() => setIsBulkModalOpen(true)}
          onColumnChange={handleColumnChange}
          onSettingsChange={handleSettingsChange}
          onLayoutChange={handleLayoutChange}
          onResetDefaults={handleResetDefaults}
          onToggleSafeGuides={setShowSafeGuides}
          onJumpToNextWarning={handleJumpToNextWarning}
          onExportPdf={handleExportPdf}
        />
      </div>

      {/* Preview Workspace (Always visible on Desktop, shown when mobileScreen === 'preview') */}
      <div
        className={`${
          mobileScreen === 'preview' ? 'flex min-h-0 flex-1' : 'hidden lg:flex'
        } min-w-0 flex-1`}
      >
        <SheetPreview
          stickers={fittedStickers}
          grid={grid}
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          settings={settings}
          showSafeGuides={showSafeGuides}
          highlightedStickerId={highlightedStickerId}
          searchQuery={searchQuery}
          searchMatchesCount={searchMatches.length}
          onPageChange={setCurrentPage}
          onSearchChange={handleSearchChange}
          onNextMatch={handleNextMatch}
          onUpdateStickerText={handleUpdateStickerText}
          onDeleteSticker={handleDeleteSticker}
          onLoadSample={handleLoadSample}
          onOpenBulkModal={() => setIsBulkModalOpen(true)}
        />
      </div>

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav className="grid grid-cols-4 border-t border-slate-200 bg-white lg:hidden">
        {(
          [
            { id: 'preview', label: 'Pratinjau', icon: Eye },
            { id: 'data', label: 'Data', icon: FileSpreadsheet },
            { id: 'ukuran', label: 'Ukuran', icon: Ruler },
            { id: 'desain', label: 'Desain', icon: Palette },
          ] as const
        ).map((nav) => {
          const Icon = nav.icon;
          const active = mobileScreen === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => handleMobileTabSelect(nav.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition ${
                active ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bulk Text / Paste Modal */}
      <BulkInputModal
        isOpen={isBulkModalOpen}
        existingTexts={items.map((i) => i.editedText)}
        onClose={() => setIsBulkModalOpen(false)}
        onApplyList={handleApplyBulkList}
      />
    </div>
  );
}

export default App;
