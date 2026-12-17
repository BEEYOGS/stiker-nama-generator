import { ClipboardList, Copy, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { cleanStickerText } from '../utils/smartTextFit.ts';

interface BulkInputModalProps {
  isOpen: boolean;
  existingTexts: string[];
  onClose: () => void;
  onApplyList: (lines: string[], mode: 'replace' | 'append') => void;
}

export function BulkInputModal({
  isOpen,
  existingTexts,
  onClose,
  onApplyList,
}: BulkInputModalProps) {
  const [tab, setTab] = useState<'list' | 'repeat'>('list');
  const [rawList, setRawList] = useState(() => existingTexts.join('\n'));
  const [repeatText, setRepeatText] = useState('Terima Kasih');
  const [repeatCount, setRepeatCount] = useState(80);
  const [applyMode, setApplyMode] = useState<'replace' | 'append'>('replace');

  if (!isOpen) return null;

  const parsedLines = rawList
    .split(/\r?\n/)
    .map((line) => cleanStickerText(line))
    .filter(Boolean);

  const handleConfirm = () => {
    if (tab === 'list') {
      if (parsedLines.length === 0) return;
      onApplyList(parsedLines, applyMode);
      onClose();
    } else {
      const cleaned = cleanStickerText(repeatText);
      if (!cleaned) return;
      const count = Math.max(1, Math.min(2000, repeatCount));
      const lines = Array.from({ length: count }, () => cleaned);
      onApplyList(lines, applyMode);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4.5 w-4.5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Ketik atau Tempel Daftar Stiker
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Daftar Baris (1 Baris = 1 Stiker)
            </button>
            <button
              type="button"
              onClick={() => setTab('repeat')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'repeat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Copy className="h-3.5 w-3.5" />
              Gandakan 1 Label
            </button>
          </div>

          {tab === 'list' ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  Tempel daftar nama dari WhatsApp, Notes, atau Excel
                </label>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {parsedLines.length} stiker
                </span>
              </div>
              <textarea
                rows={9}
                value={rawList}
                onChange={(e) => setRawList(e.target.value)}
                placeholder={'Bp. Budi Santoso & Istri\nIbu. Sari Dewi, S.Pd\nKeluarga Besar H. Ahmad'}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Teks Label / Stiker
                </label>
                <input
                  type="text"
                  value={repeatText}
                  onChange={(e) => setRepeatText(e.target.value)}
                  placeholder="Contoh: Homemade Bakery / Terima Kasih"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Jumlah Stiker yang Dibuat
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={repeatCount}
                    onChange={(e) => setRepeatCount(Number(e.target.value))}
                    className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  {[24, 40, 80, 160].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRepeatCount(n)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        repeatCount === n
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {n} pcs
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {existingTexts.length > 0 && (
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="radio"
                  name="bulk-mode"
                  checked={applyMode === 'replace'}
                  onChange={() => setApplyMode('replace')}
                  className="accent-slate-900"
                />
                Ganti semua daftar saat ini
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="radio"
                  name="bulk-mode"
                  checked={applyMode === 'append'}
                  onChange={() => setApplyMode('append')}
                  className="accent-slate-900"
                />
                Tambahkan ke akhir
              </label>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Terapkan ke Stiker
          </button>
        </div>
      </div>
    </div>
  );
}
