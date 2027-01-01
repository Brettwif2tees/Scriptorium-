import type { ParsedRange } from "../types/plan";
import { BIBLE_BOOKS, getBookChapterCount, normalizeBookName } from "./books";

// Sort aliases longest-first so "1 John" matches before "John", "2 Kng" before "Kng", etc.
const BOOK_TOKENS: string[] = Array.from(
  new Set(
    BIBLE_BOOKS.flatMap((b) => [b.name, ...b.aliases]).map((s) =>
      s.replace(/\./g, "").trim()
    )
  )
).sort((a, b) => b.length - a.length);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Match book prefix at the start of a token (handles "1 Sam", "1Sam", "Ruth", "Ex", etc.)
function extractLeadingBook(input: string): {
  book: string;
  rest: string;
} | null {
  const trimmed = input.trim();
  for (const token of BOOK_TOKENS) {
    // Allow optional whitespace between leading digit and book name
    const pattern = token.replace(/\s+/g, "\\s*");
    const re = new RegExp(`^(${pattern})(?:\\b|\\s|\\.|(?=[0-9]))`, "i");
    const m = trimmed.match(re);
    if (m) {
      const canonical = normalizeBookName(token);
      if (canonical) {
        return {
          book: canonical,
          rest: trimmed.slice(m[1].length).replace(/^\./, "").trim(),
        };
      }
    }
  }
  return null;
}

function parseChapterVersePart(
  part: string,
  defaultChapter?: number
): { chapter: number; verse?: number } | null {
  // Normalize "25v18", "7(v14)", "4:43", "10v7" -> "25:18", "7:14", "4:43", "10:7"
  const clean = part
    .replace(/\(v(\d+)\)/gi, ":$1")
    .replace(/v(\d+)/gi, ":$1")
    .replace(/\s+/g, "")
    .trim();

  if (!clean) return null;

  const cv = clean.match(/^(\d+):(\d+)$/);
  if (cv) {
    return { chapter: parseInt(cv[1], 10), verse: parseInt(cv[2], 10) };
  }
  const numOnly = clean.match(/^(\d+)$/);
  if (numOnly) {
    return { chapter: parseInt(numOnly[1], 10) };
  }
  if (defaultChapter && clean.startsWith(":")) {
    const vOnly = clean.slice(1).match(/^(\d+)$/);
    if (vOnly) {
      return { chapter: defaultChapter, verse: parseInt(vOnly[1], 10) };
    }
  }
  return null;
}

/**
 * Parses a single segment assuming a known fallback book (e.g., "1-4", "7(v14)-11", "2:1-13").
 */
function parseRangeWithBook(book: string, spec: string): ParsedRange | null {
  const maxChapters = getBookChapterCount(book);
  const usesVNotation = /\(?v\d+\)?/i.test(spec);
  const cleaned = spec
    .replace(/[–—]/g, "-")
    .replace(/\(v(\d+)\)/gi, ":$1")
    .replace(/(\d+)\s*v\s*(\d+)/gi, "$1:$2")
    .trim();

  // No chapter/verse spec means whole book (e.g., "Esther", "Hag", "1 Tim", "Jude", "Mal")
  if (!cleaned) {
    return {
      book,
      startChapter: 1,
      endChapter: maxChapters,
      rawLabel: maxChapters === 1 ? book : `${book} 1–${maxChapters}`,
    };
  }

  // Split on range hyphen (only the first hyphen separating start and end)
  const parts = cleaned.split("-").map((p) => p.trim());
  if (parts.length === 1) {
    const single = parseChapterVersePart(parts[0]);
    if (!single) return null;
    if (single.verse !== undefined) {
      return {
        book,
        startChapter: single.chapter,
        startVerse: single.verse,
        endChapter: single.chapter,
        endVerse: single.verse,
        rawLabel: `${book} ${single.chapter}:${single.verse}`,
      };
    }
    return {
      book,
      startChapter: single.chapter,
      endChapter: single.chapter,
      rawLabel: `${book} ${single.chapter}`,
    };
  }

  const start = parseChapterVersePart(parts[0]);
  if (!start) return null;
  let end = parseChapterVersePart(parts[1], start.chapter);
  if (!end) {
    return {
      book,
      startChapter: start.chapter,
      startVerse: start.verse,
      endChapter: start.chapter,
      rawLabel: `${book} ${cleaned}`,
    };
  }

  // Disambiguate "ch:v-N" between a single-chapter verse range (e.g. "Ja 2:1-13")
  // and a cross-chapter range (e.g. "Num 10(v11)-12", "Josh 11:16-17", "Rev 8v6-11").
  if (start.verse !== undefined && end.verse === undefined && !usesVNotation) {
    if (end.chapter > start.verse && (start.chapter === 119 || end.chapter > maxChapters)) {
      end = { chapter: start.chapter, verse: end.chapter };
    }
  }

  return {
    book,
    startChapter: Math.min(start.chapter, end.chapter),
    startVerse: start.verse,
    endChapter: Math.max(start.chapter, end.chapter),
    endVerse: end.verse,
    rawLabel: `${book} ${cleaned.replace(/-/g, "–")}`,
  };
}

/**
 * Parses any section label from the Excel reading plan into structured ranges.
 * Handles:
 * - "Gen 1-4"
 * - "Ex 7(v14)-11"
 * - "1 Kng 22:41 - 2 Kng 2"
 * - "Ruth +1 Sam 1-2"
 * - "Ja 1, 2:1-13, 2:14-26, 3:1-12"
 * - "2 John, 3 John"
 * - "STUDY" / "Open Day" / "" -> []
 */
export function parseSectionReferences(
  section: string,
  fallbackBook?: string
): ParsedRange[] {
  const cleaned = section
    .replace(/\u202f|\u2060|\u00a0/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  if (
    !cleaned ||
    cleaned.toUpperCase() === "STUDY" ||
    cleaned.toUpperCase() === "BUFFER"
  ) {
    return [];
  }

  // Special case: cross-book range like "1 Kng 22:41 - 2 Kng 2"
  const crossBookMatch = cleaned.match(/^(.+?)\s*-\s*(.+)$/);
  if (crossBookMatch) {
    const leftLead = extractLeadingBook(crossBookMatch[1]);
    const rightLead = extractLeadingBook(crossBookMatch[2]);
    if (leftLead && rightLead && leftLead.book !== rightLead.book) {
      const leftStart = parseChapterVersePart(leftLead.rest);
      const rightEnd = parseChapterVersePart(rightLead.rest);
      const results: ParsedRange[] = [];
      if (leftStart) {
        results.push({
          book: leftLead.book,
          startChapter: leftStart.chapter,
          startVerse: leftStart.verse,
          endChapter: getBookChapterCount(leftLead.book),
          rawLabel: `${leftLead.book} ${leftLead.rest}`,
        });
      }
      if (rightEnd) {
        results.push({
          book: rightLead.book,
          startChapter: 1,
          endChapter: rightEnd.chapter,
          endVerse: rightEnd.verse,
          rawLabel: `${rightLead.book} 1–${rightLead.rest}`,
        });
      }
      return results;
    }
  }

  // Split multi-part sections by "+" or ","
  const pieces = cleaned
    .split(/[+,]/)
    .map((p) => p.trim())
    .filter(Boolean);

  const ranges: ParsedRange[] = [];
  let activeBook = fallbackBook ? normalizeBookName(fallbackBook) : null;

  for (const piece of pieces) {
    const lead = extractLeadingBook(piece);
    if (lead) {
      activeBook = lead.book;
      const r = parseRangeWithBook(lead.book, lead.rest);
      if (r) ranges.push(r);
    } else if (activeBook) {
      const r = parseRangeWithBook(activeBook, piece);
      if (r) ranges.push(r);
    }
  }

  return ranges;
}

/**
 * Parses a Proverbs pair entry like "10v7" or "22v17-21" into a ParsedRange.
 */
export function parseProverbReference(raw: string): ParsedRange | null {
  const clean = raw
    .replace(/\s+/g, "")
    .replace(/[–—]/g, "-")
    .toLowerCase();
  const m = clean.match(/^(\d+)v(\d+)(?:-(\d+))?$/);
  if (m) {
    const chapter = parseInt(m[1], 10);
    const startVerse = parseInt(m[2], 10);
    const endVerse = m[3] ? parseInt(m[3], 10) : startVerse;
    return {
      book: "Proverbs",
      startChapter: chapter,
      startVerse,
      endChapter: chapter,
      endVerse,
      rawLabel:
        startVerse === endVerse
          ? `Proverbs ${chapter}:${startVerse}`
          : `Proverbs ${chapter}:${startVerse}–${endVerse}`,
    };
  }
  const colonMatch = clean.match(/^(\d+):(\d+)(?:-(\d+))?$/);
  if (colonMatch) {
    const chapter = parseInt(colonMatch[1], 10);
    const startVerse = parseInt(colonMatch[2], 10);
    const endVerse = colonMatch[3] ? parseInt(colonMatch[3], 10) : startVerse;
    return {
      book: "Proverbs",
      startChapter: chapter,
      startVerse,
      endChapter: chapter,
      endVerse,
      rawLabel:
        startVerse === endVerse
          ? `Proverbs ${chapter}:${startVerse}`
          : `Proverbs ${chapter}:${startVerse}–${endVerse}`,
    };
  }
  return null;
}

/**
 * Parses a Psalm entry like "22" or "119:1-32".
 */
export function parsePsalmReference(raw: string): ParsedRange | null {
  const clean = raw.replace(/\s+/g, "").replace(/[–—]/g, "-");
  const cv = clean.match(/^(\d+):(\d+)-(\d+)$/);
  if (cv) {
    const ch = parseInt(cv[1], 10);
    const sV = parseInt(cv[2], 10);
    const eV = parseInt(cv[3], 10);
    return {
      book: "Psalms",
      startChapter: ch,
      startVerse: sV,
      endChapter: ch,
      endVerse: eV,
      rawLabel: `Psalm ${ch}:${sV}–${eV}`,
    };
  }
  const chOnly = clean.match(/^(\d+)$/);
  if (chOnly) {
    const ch = parseInt(chOnly[1], 10);
    return {
      book: "Psalms",
      startChapter: ch,
      endChapter: ch,
      rawLabel: `Psalm ${ch}`,
    };
  }
  return null;
}

export function formatProverbShort(raw: string): string {
  const r = parseProverbReference(raw);
  if (!r) return raw;
  return r.rawLabel.replace("Proverbs ", "Prov ");
}

export { escapeRegex };
