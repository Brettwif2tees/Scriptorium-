export type EntryKind = "reading" | "study" | "open";

export type NavTab = "today" | "plan";

export type ReaderFontSize = "sm" | "md" | "lg";

export interface StudyNote {
  observe: string;
  interpret: string;
  apply: string;
  updatedAt?: string;
}

export interface PlanEntry {
  id: string;
  weekNumber: number; // Sequential 1..52
  sheetWeekLabel: string; // Preserves original Excel label (e.g. duplicate Week 13)
  dayOfWeek: string; // "Mon", "Tue", "Wed", "Thur", "Fri", "Sat/Sun"
  daySlot: number; // 0=Mon, 1=Tue, 2=Wed, 3=Thur, 4=Fri, 5=Sat/Sun
  book: string;
  section: string;
  readingTimeMin: number | null;
  kind: EntryKind;
  completed: boolean;
  note: string;
}

export type ScriptureBlockKind =
  | "heading"
  | "superscription"
  | "paragraph"
  | "paragraph-flush"
  | "paragraph-indent"
  | "poetry-1"
  | "poetry-2"
  | "poetry-3"
  | "blank";

export interface TextRun {
  text: string;
  verse?: number;
  chapterStart?: number;
  smallCaps?: boolean;
  italic?: boolean;
}

export interface ScriptureBlock {
  kind: ScriptureBlockKind;
  chapter: number;
  startVerse?: number;
  endVerse?: number;
  runs: TextRun[];
}

export interface ScriptureVerse {
  verse: number;
  text: string;
}

export interface ScriptureChapter {
  book: string;
  chapter: number;
  verses: Record<string, string>; // "1": "In the beginning..."
  translation: string;
  updatedAt: string;
}

export interface BundledBookMeta {
  book: string;
  slug: string;
  chapters: number;
  verses: number;
  translation: string;
  testament: "OT" | "NT" | "Deuterocanon";
}

export type TranslationId = "WEB" | "BSB";

export interface BundledTranslationMeta {
  id: TranslationId;
  name: string;
  license: string;
  includesApocrypha: boolean;
  books: number;
  chapters: number;
  verses: number;
  source?: "bundled" | "api";
}

export interface BundledManifest {
  translations: BundledTranslationMeta[];
  books: BundledBookMeta[];
  totalBooks: number;
  totalChapters: number;
  totalVerses: number;
}

export interface LibraryBookSummary {
  book: string;
  chapters: number[];
  verseCount: number;
  translation: string;
  source: "custom" | "bundled";
}

export interface ParsedRange {
  book: string; // Canonical English name
  startChapter: number;
  startVerse?: number;
  endChapter: number;
  endVerse?: number;
  rawLabel: string;
}

export interface ResolvedPassage {
  range: ParsedRange;
  translation: string;
  blocks: ScriptureBlock[];
  missingChapters: number[];
}

export type ThemeMode = "light" | "dark" | "system";

export interface AppPreferences {
  planYear: number;
  fontSize: ReaderFontSize;
  showVerseNumbers: boolean;
  showChapterNumbers: boolean;
  theme: ThemeMode;
}
