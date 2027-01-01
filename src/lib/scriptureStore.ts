import type {
  BundledManifest,
  LibraryBookSummary,
  ParsedRange,
  ResolvedPassage,
  ScriptureBlock,
  ScriptureChapter,
  TextRun,
} from "../types/plan";
import { BIBLE_BOOKS, getBookMeta, normalizeBookName } from "./books";

const DB_NAME = "scriptorium_csb_library";
const DB_VERSION = 3;
const STORE_NAME = "chapters";
const NET_CACHE_STORE = "net_cache";
const NET_RANGE_CACHE_STORE = "net_range_cache";

export const LEB_COPYRIGHT_NOTICE =
  "Scripture quotations marked (LEB) are from the Lexham English Bible. Copyright 2012 Logos Bible Software. Lexham is a registered trademark of Logos Bible Software.";

export const LEB_URL = "http://lexhamenglishbible.com";
export const LOGOS_URL = "http://logos.com";

interface BundledFormattedBook {
  book: string;
  translation: string;
  blocks: ScriptureBlock[];
}

const bundledBookCache = new Map<string, BundledFormattedBook | null>();
let manifestCache: BundledManifest | null = null;

function slugifyBook(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function makeKey(book: string, chapter: number): string {
  return `${book}::${chapter}`;
}

export async function getBundledManifest(): Promise<BundledManifest | null> {
  if (manifestCache) return manifestCache;
  try {
    const res = await fetch("/scriptures/manifest.json");
    if (!res.ok) return null;
    manifestCache = (await res.json()) as BundledManifest;
    return manifestCache;
  } catch {
    return null;
  }
}

async function fetchBundledBook(
  translationDir: "leb" | "web",
  book: string
): Promise<BundledFormattedBook | null> {
  const canonical = normalizeBookName(book) ?? book.trim();
  const cacheKey = `${translationDir}::${canonical}`;
  if (bundledBookCache.has(cacheKey)) {
    return bundledBookCache.get(cacheKey) ?? null;
  }
  const slug = slugifyBook(canonical);
  try {
    const res = await fetch(`/scriptures/${translationDir}/${slug}.json`);
    if (!res.ok) {
      bundledBookCache.set(cacheKey, null);
      return null;
    }
    const data = (await res.json()) as BundledFormattedBook;
    bundledBookCache.set(cacheKey, data);
    return data;
  } catch {
    bundledBookCache.set(cacheKey, null);
    return null;
  }
}

function isVerseInRange(
  chapter: number,
  verse: number,
  range: ParsedRange
): boolean {
  if (chapter < range.startChapter || chapter > range.endChapter) {
    return false;
  }
  if (
    chapter === range.startChapter &&
    range.startVerse !== undefined &&
    verse < range.startVerse
  ) {
    return false;
  }
  if (
    chapter === range.endChapter &&
    range.endVerse !== undefined &&
    verse > range.endVerse
  ) {
    return false;
  }
  return true;
}

function blockHasContentInRange(
  block: ScriptureBlock,
  range: ParsedRange
): boolean {
  if (block.chapter < range.startChapter || block.chapter > range.endChapter) {
    return false;
  }
  if (block.runs.length === 0) return false;
  let curVerse = block.startVerse ?? 0;
  for (const run of block.runs) {
    if (run.verse !== undefined) {
      curVerse = run.verse;
    }
    if (isVerseInRange(block.chapter, curVerse, range)) {
      return true;
    }
  }
  return false;
}

function sliceBlocksForRange(
  blocks: ScriptureBlock[],
  range: ParsedRange
): ScriptureBlock[] {
  const filtered: ScriptureBlock[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.chapter < range.startChapter || block.chapter > range.endChapter) {
      continue;
    }

    if (block.kind === "blank") {
      if (
        filtered.length > 0 &&
        filtered[filtered.length - 1].kind !== "blank" &&
        filtered[filtered.length - 1].kind !== "heading"
      ) {
        filtered.push(block);
      }
      continue;
    }

    // Keep headings and superscriptions only if the next actual content block
    // belongs to this reading's verse range (prevents dangling headings on split chapters).
    if (block.kind === "heading" || block.kind === "superscription") {
      let nextContent: ScriptureBlock | null = null;
      for (let j = i + 1; j < blocks.length; j++) {
        const cand = blocks[j];
        if (
          cand.kind !== "blank" &&
          cand.kind !== "heading" &&
          cand.kind !== "superscription"
        ) {
          nextContent = cand;
          break;
        }
      }
      if (nextContent && blockHasContentInRange(nextContent, range)) {
        if (block.kind === "heading") {
          while (
            filtered.length > 0 &&
            filtered[filtered.length - 1].kind === "blank"
          ) {
            filtered.pop();
          }
        }
        filtered.push(block);
      }
      continue;
    }

    // Slice runs inside prose/poetry blocks when a range begins or ends mid-paragraph.
    const needsVerseFilter =
      (block.chapter === range.startChapter && range.startVerse !== undefined) ||
      (block.chapter === range.endChapter && range.endVerse !== undefined);

    if (!needsVerseFilter) {
      filtered.push(block);
      continue;
    }

    let curVerse = block.startVerse ?? 0;
    const slicedRuns: TextRun[] = [];
    for (const run of block.runs) {
      if (run.verse !== undefined) {
        curVerse = run.verse;
      }
      if (isVerseInRange(block.chapter, curVerse, range)) {
        slicedRuns.push({ ...run });
      }
    }

    if (slicedRuns.length === 0) continue;

    slicedRuns[0].text = slicedRuns[0].text.replace(/^\s+/, "");
    slicedRuns[slicedRuns.length - 1].text =
      slicedRuns[slicedRuns.length - 1].text.replace(/\s+$/, "");

    const firstV = slicedRuns.find((r) => r.verse !== undefined)?.verse ?? block.startVerse;
    const lastRunWithV = [...slicedRuns].reverse().find((r) => r.verse !== undefined);
    const lastV = lastRunWithV?.verse ?? block.endVerse;

    filtered.push({
      ...block,
      startVerse: firstV,
      endVerse: lastV,
      runs: slicedRuns,
    });
  }

  while (
    filtered.length > 0 &&
    (filtered[filtered.length - 1].kind === "blank" ||
      filtered[filtered.length - 1].kind === "heading" ||
      filtered[filtered.length - 1].kind === "superscription")
  ) {
    filtered.pop();
  }

  return filtered;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Local IndexedDB storage is unavailable in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
        store.createIndex("book", "book", { unique: false });
      }
      if (!db.objectStoreNames.contains(NET_CACHE_STORE)) {
        db.createObjectStore(NET_CACHE_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(NET_RANGE_CACHE_STORE)) {
        db.createObjectStore(NET_RANGE_CACHE_STORE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("Failed to open local scripture database."));
  });
}

export async function saveChaptersBatch(
  chapters: ScriptureChapter[]
): Promise<number> {
  if (chapters.length === 0) return 0;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    let saved = 0;

    for (const ch of chapters) {
      const canonical = normalizeBookName(ch.book) ?? ch.book.trim();
      const record = {
        key: makeKey(canonical, ch.chapter),
        book: canonical,
        chapter: ch.chapter,
        verses: ch.verses,
        translation: ch.translation || "CSB",
        updatedAt: ch.updatedAt || new Date().toISOString(),
      };
      store.put(record);
      saved++;
    }

    tx.oncomplete = () => {
      db.close();
      resolve(saved);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to save scriptures locally."));
    };
  });
}

async function getCustomChapter(
  book: string,
  chapter: number
): Promise<ScriptureChapter | null> {
  const canonical = normalizeBookName(book) ?? book.trim();
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(makeKey(canonical, chapter));
      req.onsuccess = () => {
        db.close();
        resolve(req.result ? (req.result as ScriptureChapter) : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

function chaptersToContinuousBlocks(
  chapters: ScriptureChapter[],
  range: ParsedRange
): ScriptureBlock[] {
  const blocks: ScriptureBlock[] = [];
  for (const ch of chapters) {
    const verseNums = Object.keys(ch.verses)
      .map((k) => parseInt(k, 10))
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b)
      .filter((v) => isVerseInRange(ch.chapter, v, range));
    if (verseNums.length === 0) continue;
    const runs: TextRun[] = verseNums.map((v, idx) => ({
      text:
        idx === verseNums.length - 1
          ? ch.verses[String(v)]
          : `${ch.verses[String(v)]} `,
      verse: v,
      ...(v === 1 ? { chapterStart: ch.chapter } : {}),
    }));
    blocks.push({
      kind: "paragraph",
      chapter: ch.chapter,
      startVerse: verseNums[0],
      endVerse: verseNums[verseNums.length - 1],
      runs,
    });
  }
  return blocks;
}

/**
 * Resolves a passage strictly by source formatting:
 * 1. User-imported IndexedDB overrides (if ALL chapters of range exist in custom store)
 * 2. Deuterocanon / Apocrypha (Week 34): bundled local WEB Updated USFM blocks
 * 3. All 66 canonical books: bundled local LEB USFM blocks (Lexham English Bible)
 */
export async function resolveRangeFromLibrary(
  range: ParsedRange
): Promise<ResolvedPassage> {
  // Check custom IndexedDB overrides first
  const customChapters: ScriptureChapter[] = [];
  let hasAnyCustom = false;
  for (let c = range.startChapter; c <= range.endChapter; c++) {
    const ch = await getCustomChapter(range.book, c);
    if (ch && Object.keys(ch.verses || {}).length > 0) {
      customChapters.push(ch);
      hasAnyCustom = true;
    }
  }
  if (
    hasAnyCustom &&
    customChapters.length === range.endChapter - range.startChapter + 1
  ) {
    return {
      range,
      translation: customChapters[0].translation || "CSB",
      blocks: chaptersToContinuousBlocks(customChapters, range),
      missingChapters: [],
    };
  }

  const meta = getBookMeta(range.book);
  const isApocrypha = meta?.testament === "Deuterocanon";
  const translationDir = isApocrypha ? "web" : "leb";
  const translationCode = isApocrypha ? "WEB" : "LEB";

  const bundled = await fetchBundledBook(translationDir, range.book);
  if (!bundled) {
    return {
      range,
      translation: translationCode,
      blocks: [],
      missingChapters: [range.startChapter],
    };
  }

  const sliced = sliceBlocksForRange(bundled.blocks, range);
  return {
    range,
    translation: translationCode,
    blocks: sliced,
    missingChapters: sliced.length === 0 ? [range.startChapter] : [],
  };
}

export async function resolveRangesFromLibrary(
  ranges: ParsedRange[]
): Promise<ResolvedPassage[]> {
  return Promise.all(ranges.map((r) => resolveRangeFromLibrary(r)));
}

export async function getCustomLibrarySummary(): Promise<{
  books: LibraryBookSummary[];
  totalChapters: number;
  totalVerses: number;
}> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result ?? []) as ScriptureChapter[];
        const map = new Map<string, LibraryBookSummary>();
        let totalChapters = 0;
        let totalVerses = 0;

        for (const row of rows) {
          totalChapters++;
          const vCount = Object.keys(row.verses || {}).length;
          totalVerses += vCount;
          const existing = map.get(row.book);
          if (existing) {
            existing.chapters.push(row.chapter);
            existing.verseCount += vCount;
          } else {
            map.set(row.book, {
              book: row.book,
              chapters: [row.chapter],
              verseCount: vCount,
              translation: row.translation || "CSB",
              source: "custom",
            });
          }
        }

        const orderMap = new Map<string, number>();
        BIBLE_BOOKS.forEach((b, idx) => orderMap.set(b.name, idx));

        const books = Array.from(map.values())
          .map((b) => ({
            ...b,
            chapters: b.chapters.sort((a, c) => a - c),
          }))
          .sort(
            (a, b) =>
              (orderMap.get(a.book) ?? 999) - (orderMap.get(b.book) ?? 999)
          );

        resolve({ books, totalChapters, totalVerses });
      };
      req.onerror = () => {
        db.close();
        resolve({ books: [], totalChapters: 0, totalVerses: 0 });
      };
    });
  } catch {
    return { books: [], totalChapters: 0, totalVerses: 0 };
  }
}

export async function deleteBookFromLibrary(book: string): Promise<void> {
  const canonical = normalizeBookName(book) ?? book.trim();
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const idx = store.index("book");
    const req = idx.getAllKeys(canonical);
    req.onsuccess = () => {
      for (const key of req.result || []) {
        store.delete(key);
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to delete book."));
    };
  });
}

export async function clearScriptureLibrary(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to clear scripture library."));
    };
  });
}

export function formatTranslationLabel(code: string): string {
  switch (code.toUpperCase()) {
    case "WEB":
      return "WEB Apocrypha · Public Domain";
    case "LEB":
      return "LEB · Lexham English Bible";
    case "CSB":
      return "CSB · Local Import";
    default:
      return `${code} · Local`;
  }
}
