import type { EntryKind, PlanEntry, ResolvedPassage } from "../types/plan";
import { parseSectionReferences } from "./referenceParser";

export const READING_RATE_WPM = 160;

// book -> chapter -> [totalChapterWords, verse0Words, verse1Words, ...]
export type WordCountsMap = Record<string, Record<string, number[]>>;

let wordCountsCache: WordCountsMap | null = null;
let wordCountsPromise: Promise<WordCountsMap> | null = null;

export function countWords(text: string): number {
  if (!text) return 0;
  const matches = text.match(/[A-Za-z0-9\u00C0-\u024F\u2019'-]+/g);
  return matches ? matches.length : 0;
}

export function minutesFromWordCount(words: number): number | null {
  if (words <= 0) return null;
  return Math.max(1, Math.round(words / READING_RATE_WPM));
}

export function calculateMinutesFromPassages(
  passages: ResolvedPassage[]
): number | null {
  let words = 0;
  for (const p of passages) {
    for (const block of p.blocks) {
      if (block.kind === "heading" || block.kind === "blank") continue;
      for (const run of block.runs) {
        words += countWords(run.text);
      }
    }
  }
  return minutesFromWordCount(words);
}

export async function loadWordCounts(): Promise<WordCountsMap> {
  if (wordCountsCache) return wordCountsCache;
  if (!wordCountsPromise) {
    wordCountsPromise = fetch("/scriptures/word-counts.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load word counts");
        return res.json() as Promise<WordCountsMap>;
      })
      .then((data) => {
        wordCountsCache = data;
        return data;
      })
      .catch(() => {
        wordCountsPromise = null;
        return {};
      });
  }
  return wordCountsPromise;
}

export function getCachedWordCounts(): WordCountsMap | null {
  return wordCountsCache;
}

function countRangeWords(
  wordCounts: WordCountsMap,
  book: string,
  startCh: number,
  startV: number | undefined,
  endCh: number,
  endV: number | undefined
): number {
  const bookMap = wordCounts[book];
  if (!bookMap) return 0;
  let total = 0;
  for (let c = startCh; c <= endCh; c++) {
    const arr = bookMap[String(c)];
    if (!arr) continue;
    const isStart = c === startCh && startV !== undefined;
    const isEnd = c === endCh && endV !== undefined;
    if (!isStart && !isEnd) {
      total += arr[0];
    } else {
      const fromV = isStart ? startV! : 0;
      const toV = isEnd ? endV! : arr.length - 2;
      for (let v = fromV; v <= toV; v++) {
        if (v + 1 < arr.length) total += arr[v + 1];
      }
    }
  }
  return total;
}

export function calculateReadingTimeMin(
  book: string,
  section: string,
  kind: EntryKind,
  wordCounts: WordCountsMap
): number | null {
  if (kind !== "reading" || !section.trim()) {
    return null;
  }
  const ranges = parseSectionReferences(section, book);
  if (ranges.length === 0) return null;

  let words = 0;
  for (const r of ranges) {
    words += countRangeWords(
      wordCounts,
      r.book,
      r.startChapter,
      r.startVerse,
      r.endChapter,
      r.endVerse
    );
  }
  return minutesFromWordCount(words);
}

export function recalculateEntriesReadingTime(
  entries: PlanEntry[],
  wordCounts: WordCountsMap
): { entries: PlanEntry[]; changed: boolean } {
  let changed = false;
  const next = entries.map((entry) => {
    if (entry.kind !== "reading") {
      if (entry.readingTimeMin !== null) {
        changed = true;
        return { ...entry, readingTimeMin: null };
      }
      return entry;
    }
    const mins = calculateReadingTimeMin(
      entry.book,
      entry.section,
      entry.kind,
      wordCounts
    );
    if (mins !== null && mins !== entry.readingTimeMin) {
      changed = true;
      return { ...entry, readingTimeMin: mins };
    }
    return entry;
  });
  return { entries: next, changed };
}
