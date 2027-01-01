import type { ScriptureChapter } from "../types/plan";
import { normalizeBookName } from "./books";

export interface ParseResult {
  chapters: ScriptureChapter[];
  formatDetected: string;
  verseCount: number;
  bookCount: number;
  warnings: string[];
}

function addVerseToMap(
  map: Map<string, ScriptureChapter>,
  bookRaw: string,
  chapterNum: number,
  verseNum: number,
  text: string,
  translation: string
): boolean {
  const cleanText = String(text ?? "").trim();
  if (!cleanText || Number.isNaN(chapterNum) || Number.isNaN(verseNum)) {
    return false;
  }
  const book = normalizeBookName(bookRaw) ?? bookRaw.trim();
  if (!book) return false;

  const key = `${book}::${chapterNum}`;
  let entry = map.get(key);
  if (!entry) {
    entry = {
      book,
      chapter: chapterNum,
      verses: {},
      translation,
      updatedAt: new Date().toISOString(),
    };
    map.set(key, entry);
  }
  entry.verses[String(verseNum)] = cleanText;
  return true;
}

function finalizeMap(
  map: Map<string, ScriptureChapter>,
  formatDetected: string,
  warnings: string[] = []
): ParseResult {
  const chapters = Array.from(map.values());
  const books = new Set(chapters.map((c) => c.book));
  let verseCount = 0;
  for (const c of chapters) verseCount += Object.keys(c.verses).length;
  return {
    chapters,
    formatDetected,
    verseCount,
    bookCount: books.size,
    warnings,
  };
}

function parseJsonBible(raw: string, translation: string): ParseResult {
  const data = JSON.parse(raw);
  const map = new Map<string, ScriptureChapter>();

  // Case 1: Array of book objects [{ name / book / abbrev, chapters: [ [v1, v2], ... ] }]
  const bookArray = Array.isArray(data)
    ? data
    : Array.isArray(data?.books)
      ? data.books
      : null;

  if (bookArray && bookArray.length > 0) {
    const first = bookArray[0];
    // Flat verse list [{ book, chapter, verse, text }]
    if (first && "verse" in first && "text" in first && ("book" in first || "book_name" in first)) {
      for (const row of bookArray) {
        addVerseToMap(
          map,
          String(row.book || row.book_name || ""),
          parseInt(String(row.chapter), 10),
          parseInt(String(row.verse), 10),
          String(row.text || ""),
          translation
        );
      }
      return finalizeMap(map, "Flat Verse List JSON");
    }

    // Book array with chapters
    if (first && ("chapters" in first || "chapter" in first)) {
      for (const b of bookArray) {
        const bName = String(b.name || b.book || b.title || b.abbrev || "");
        const chapters = b.chapters;
        if (Array.isArray(chapters)) {
          chapters.forEach((ch: unknown, chIdx: number) => {
            if (Array.isArray(ch)) {
              ch.forEach((vText: unknown, vIdx: number) => {
                if (typeof vText === "string") {
                  addVerseToMap(map, bName, chIdx + 1, vIdx + 1, vText, translation);
                } else if (vText && typeof vText === "object" && "text" in vText) {
                  const obj = vText as { verse?: number; text?: string };
                  addVerseToMap(
                    map,
                    bName,
                    chIdx + 1,
                    obj.verse ?? vIdx + 1,
                    obj.text ?? "",
                    translation
                  );
                }
              });
            } else if (ch && typeof ch === "object") {
              const chObj = ch as Record<string, unknown>;
              const cNum =
                typeof chObj.chapter === "number" || typeof chObj.chapter === "string"
                  ? parseInt(String(chObj.chapter), 10)
                  : chIdx + 1;
              const versesObj = chObj.verses ?? chObj;
              if (Array.isArray(versesObj)) {
                versesObj.forEach((v: unknown, idx: number) => {
                  if (typeof v === "string") {
                    addVerseToMap(map, bName, cNum, idx + 1, v, translation);
                  } else if (v && typeof v === "object" && "text" in v) {
                    const vo = v as { verse?: number; text?: string };
                    addVerseToMap(map, bName, cNum, vo.verse ?? idx + 1, vo.text ?? "", translation);
                  }
                });
              } else if (versesObj && typeof versesObj === "object") {
                for (const [vKey, vVal] of Object.entries(versesObj)) {
                  if (typeof vVal === "string") {
                    addVerseToMap(map, bName, cNum, parseInt(vKey, 10), vVal, translation);
                  }
                }
              }
            }
          });
        }
      }
      return finalizeMap(map, "Book/Chapters Array JSON");
    }
  }

  // Case 2: Nested dict { "Genesis": { "1": { "1": "text" } } }
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const rootObj =
      data.books && typeof data.books === "object" && !Array.isArray(data.books)
        ? (data.books as Record<string, unknown>)
        : (data as Record<string, unknown>);

    for (const [bookKey, chaptersVal] of Object.entries(rootObj)) {
      if (!chaptersVal || typeof chaptersVal !== "object") continue;
      if (bookKey === "translation" || bookKey === "meta" || bookKey === "copyright") continue;

      for (const [chKey, versesVal] of Object.entries(
        chaptersVal as Record<string, unknown>
      )) {
        const chNum = parseInt(chKey, 10);
        if (Number.isNaN(chNum)) continue;
        if (Array.isArray(versesVal)) {
          versesVal.forEach((vText, idx) => {
            if (typeof vText === "string") {
              addVerseToMap(map, bookKey, chNum, idx + 1, vText, translation);
            }
          });
        } else if (versesVal && typeof versesVal === "object") {
          for (const [vKey, vText] of Object.entries(
            versesVal as Record<string, unknown>
          )) {
            if (typeof vText === "string") {
              addVerseToMap(map, bookKey, chNum, parseInt(vKey, 10), vText, translation);
            }
          }
        }
      }
    }
    return finalizeMap(map, "Nested JSON Dictionary");
  }

  return finalizeMap(map, "Unknown JSON", ["Could not recognize JSON Bible structure."]);
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function parseDelimitedBible(
  raw: string,
  delimiter: string,
  label: string,
  translation: string
): ParseResult {
  const lines = raw.split(/\r\n|\n|\r/).filter((l) => l.trim().length > 0);
  const map = new Map<string, ScriptureChapter>();
  for (let i = 0; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter).map((c) => c.trim());
    if (cols.length < 4) continue;
    // Skip header row
    if (
      i === 0 &&
      /book/i.test(cols[0]) &&
      /chap/i.test(cols[1])
    ) {
      continue;
    }
    const ch = parseInt(cols[1], 10);
    const v = parseInt(cols[2], 10);
    const text = cols.slice(3).join(delimiter).trim();
    addVerseToMap(map, cols[0], ch, v, text, translation);
  }
  return finalizeMap(map, label);
}

function parseXmlBible(raw: string, translation: string): ParseResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, "application/xml");
  const map = new Map<string, ScriptureChapter>();
  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    return finalizeMap(map, "Invalid XML", ["XML file could not be parsed."]);
  }

  // Zefania XML: <BIBLEBOOK bname="Genesis"><CHAPTER cnumber="1"><VERS vnumber="1">text</VERS>
  const zBooks = doc.querySelectorAll("BIBLEBOOK");
  if (zBooks.length > 0) {
    zBooks.forEach((bEl) => {
      const bName = bEl.getAttribute("bname") || bEl.getAttribute("bsname") || "";
      bEl.querySelectorAll("CHAPTER").forEach((cEl) => {
        const cNum = parseInt(cEl.getAttribute("cnumber") || "", 10);
        cEl.querySelectorAll("VERS").forEach((vEl) => {
          const vNum = parseInt(vEl.getAttribute("vnumber") || "", 10);
          addVerseToMap(map, bName, cNum, vNum, vEl.textContent || "", translation);
        });
      });
    });
    return finalizeMap(map, "Zefania XML");
  }

  // OSIS XML: <verse osisID="Gen.1.1">text</verse> or milestone <verse sID="Gen.1.1"/>
  const osisVerses = doc.querySelectorAll("verse[osisID]");
  if (osisVerses.length > 0) {
    osisVerses.forEach((vEl) => {
      const oid = vEl.getAttribute("osisID") || "";
      const parts = oid.split(".");
      if (parts.length >= 3 && vEl.textContent?.trim()) {
        addVerseToMap(
          map,
          parts[0],
          parseInt(parts[1], 10),
          parseInt(parts[2], 10),
          vEl.textContent.trim(),
          translation
        );
      }
    });
    return finalizeMap(map, "OSIS XML");
  }

  // Generic <book name=""><chapter number=""><v number="">text
  const genericBooks = doc.querySelectorAll("book");
  genericBooks.forEach((bEl) => {
    const bName = bEl.getAttribute("name") || bEl.getAttribute("id") || "";
    bEl.querySelectorAll("chapter").forEach((cEl) => {
      const cNum = parseInt(
        cEl.getAttribute("number") || cEl.getAttribute("n") || cEl.getAttribute("id") || "",
        10
      );
      cEl.querySelectorAll("v, verse").forEach((vEl) => {
        const vNum = parseInt(
          vEl.getAttribute("number") || vEl.getAttribute("n") || vEl.getAttribute("id") || "",
          10
        );
        addVerseToMap(map, bName, cNum, vNum, vEl.textContent || "", translation);
      });
    });
  });

  return finalizeMap(map, "XML Scripture");
}

function parsePlainTextBible(raw: string, translation: string): ParseResult {
  const lines = raw.split(/\r\n|\n|\r/);
  const map = new Map<string, ScriptureChapter>();
  // Matches: "Genesis 1:1 In the beginning..." or "1 Sam 2:3 ..."
  const lineRe = /^((?:[1-3]\s+)?[A-Za-z]+(?:\s+of\s+[A-Za-z]+)?)\s+(\d+):(\d+)\s+(.+)$/;
  for (const line of lines) {
    const m = line.trim().match(lineRe);
    if (!m) continue;
    addVerseToMap(
      map,
      m[1],
      parseInt(m[2], 10),
      parseInt(m[3], 10),
      m[4].trim(),
      translation
    );
  }
  return finalizeMap(map, "Plain Text");
}

export function parseBibleFile(
  filename: string,
  content: string,
  translation = "CSB"
): ParseResult {
  const lower = filename.toLowerCase();
  const trimmed = content.trim();

  if (lower.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return parseJsonBible(trimmed, translation);
  }
  if (lower.endsWith(".xml") || lower.endsWith(".osis") || lower.endsWith(".usfx") || trimmed.startsWith("<")) {
    return parseXmlBible(trimmed, translation);
  }
  if (lower.endsWith(".tsv")) {
    return parseDelimitedBible(content, "\t", "TSV Scripture", translation);
  }
  if (lower.endsWith(".csv")) {
    return parseDelimitedBible(content, ",", "CSV Scripture", translation);
  }
  return parsePlainTextBible(content, translation);
}

/**
 * Parses a pasted single chapter/passage block into verses.
 * Supports lines starting with verse numbers ("1 In the beginning...", "[1] ...")
 * OR continuous text with inline verse numbers, OR raw unnumbered text stored as verse 1.
 */
export function parseManualPassage(
  book: string,
  chapter: number,
  rawText: string,
  startVerse = 1,
  translation = "CSB"
): ScriptureChapter {
  const verses: Record<string, string> = {};
  const lines = rawText
    .split(/\r\n|\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let foundNumbered = false;
  let lastVerse = startVerse;

  for (const line of lines) {
    const m = line.match(/^\[?(\d{1,3})\]?[.)\s:]+\s*(.+)$/);
    if (m) {
      foundNumbered = true;
      lastVerse = parseInt(m[1], 10);
      verses[String(lastVerse)] = m[2].trim();
    } else if (foundNumbered) {
      verses[String(lastVerse)] = `${verses[String(lastVerse)]} ${line}`.trim();
    }
  }

  if (!foundNumbered && rawText.trim()) {
    // Try splitting inline numbered verses like "1 In the beginning... 2 Now the earth..."
    const inlineMatches = Array.from(
      rawText.trim().matchAll(/(?:^|\s)(\d{1,3})\s+(?=[A-Z“"‘'])/g)
    );
    if (inlineMatches.length >= 2) {
      for (let i = 0; i < inlineMatches.length; i++) {
        const cur = inlineMatches[i];
        const next = inlineMatches[i + 1];
        const vNum = parseInt(cur[1], 10);
        const sliceStart = (cur.index ?? 0) + cur[0].length;
        const sliceEnd = next ? (next.index ?? rawText.length) : rawText.length;
        const chunk = rawText.trim().slice(sliceStart, sliceEnd).trim();
        if (chunk) verses[String(vNum)] = chunk;
      }
    } else {
      verses[String(startVerse)] = rawText.trim();
    }
  }

  return {
    book: normalizeBookName(book) ?? book.trim(),
    chapter,
    verses,
    translation,
    updatedAt: new Date().toISOString(),
  };
}
