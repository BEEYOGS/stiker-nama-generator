import * as XLSX from 'xlsx';
import type { StickerItem } from '../types/sticker.ts';
import { cleanStickerText } from './smartTextFit.ts';

export interface ParsedSheetResult {
  fileName: string;
  sheetName: string;
  columns: { index: number; header: string; sampleCount: number }[];
  selectedColumnIndex: number;
  rawRows: string[][];
  items: StickerItem[];
}

function buildItemsFromColumn(rawRows: string[][], colIdx: number, startRow: number): StickerItem[] {
  const items: StickerItem[] = [];
  for (let r = startRow; r < rawRows.length; r++) {
    const cell = rawRows[r]?.[colIdx];
    const cleaned = cleanStickerText(cell ?? '');
    if (!cleaned) continue;
    items.push({
      id: `sticker-${r}-${items.length}`,
      rawText: cleaned,
      editedText: cleaned,
      originalIndex: items.length,
    });
  }
  return items;
}

export function extractItemsForColumn(
  parsed: ParsedSheetResult,
  colIdx: number
): StickerItem[] {
  const hasHeader = parsed.rawRows.length > 1;
  const firstCell = cleanStickerText(parsed.rawRows[0]?.[colIdx] ?? '');
  const looksLikeHeader =
    hasHeader &&
    /^(nama|name|tamu|undangan|kepada|guest|no\.?)$/i.test(firstCell);
  const startRow = looksLikeHeader || parsed.columns.some((c) => /^(nama|name|tamu|undangan|kepada|guest)$/i.test(c.header))
    ? 1
    : 0;
  return buildItemsFromColumn(parsed.rawRows, colIdx, startRow);
}

export function parseWorkbookBuffer(
  buffer: ArrayBuffer,
  fileName: string
): ParsedSheetResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File tidak memiliki sheet yang dapat dibaca.');
  }
  const worksheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  const rawRows: string[][] = matrix.map((row) =>
    (Array.isArray(row) ? row : []).map((cell) => String(cell ?? ''))
  );

  if (rawRows.length === 0) {
    throw new Error('Sheet pertama kosong.');
  }

  const maxCols = rawRows.reduce((max, row) => Math.max(max, row.length), 0);
  const headerRow = rawRows[0] ?? [];

  const columns = Array.from({ length: maxCols }, (_, colIdx) => {
    const header = cleanStickerText(headerRow[colIdx] ?? '') || `Kolom ${colIdx + 1}`;
    let sampleCount = 0;
    for (let r = 1; r < rawRows.length; r++) {
      if (cleanStickerText(rawRows[r]?.[colIdx] ?? '')) {
        sampleCount++;
      }
    }
    return { index: colIdx, header, sampleCount };
  }).filter((col) => col.sampleCount > 0 || cleanStickerText(headerRow[col.index] ?? '') !== '');

  if (columns.length === 0) {
    throw new Error('Tidak ada kolom teks yang ditemukan di sheet pertama.');
  }

  // Deteksi kolom bernama "Nama" (atau variasi), jika tidak ada pilih kolom pertama yang berisi teks terbanyak
  const namaCol =
    columns.find((c) => /^nama(\s+tamu|\s+undangan)?$/i.test(c.header)) ??
    columns.find((c) => /nama|name|tamu|undangan/i.test(c.header)) ??
    columns.reduce((best, col) => (col.sampleCount > best.sampleCount ? col : best), columns[0]);

  const hasExplicitHeader =
    rawRows.length > 1 &&
    columns.some((c) =>
      /^(nama|name|tamu|undangan|kepada|guest|no\.?|alamat|keterangan)/i.test(c.header)
    );
  const startRow = hasExplicitHeader ? 1 : 0;
  const items = buildItemsFromColumn(rawRows, namaCol.index, startRow);

  return {
    fileName,
    sheetName,
    columns,
    selectedColumnIndex: namaCol.index,
    rawRows,
    items,
  };
}
