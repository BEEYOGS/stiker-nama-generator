import opentype, { type Font } from 'opentype.js';
import { FONT_OPTIONS } from '../constants/layout.ts';
import type { FontOptionId } from '../types/sticker.ts';

const fontCache = new Map<FontOptionId, Font>();
const pendingLoads = new Map<FontOptionId, Promise<Font>>();

export function getLoadedOpenTypeFont(fontId: FontOptionId): Font | undefined {
  return fontCache.get(fontId);
}

export async function loadOpenTypeFont(fontId: FontOptionId): Promise<Font> {
  const cached = fontCache.get(fontId);
  if (cached) return cached;

  const existing = pendingLoads.get(fontId);
  if (existing) return existing;

  const ttfPath = FONT_OPTIONS[fontId].ttfPath;
  const promise = fetch(ttfPath)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Gagal memuat file font ${ttfPath}`);
      }
      const buffer = await res.arrayBuffer();
      const parsed = opentype.parse(buffer);
      fontCache.set(fontId, parsed);
      return parsed;
    })
    .finally(() => {
      pendingLoads.delete(fontId);
    });

  pendingLoads.set(fontId, promise);
  return promise;
}
