export interface BookMeta {
  name: string;
  chapters: number;
  aliases: string[];
  testament: "OT" | "NT" | "Deuterocanon";
}

export const BIBLE_BOOKS: BookMeta[] = [
  { name: "Genesis", chapters: 50, aliases: ["gen", "ge", "gn", "genesis"], testament: "OT" },
  { name: "Exodus", chapters: 40, aliases: ["ex", "exod", "exo", "exodus"], testament: "OT" },
  { name: "Leviticus", chapters: 27, aliases: ["lev", "le", "lv", "leviticus"], testament: "OT" },
  { name: "Numbers", chapters: 36, aliases: ["num", "nu", "nm", "nb", "numbers"], testament: "OT" },
  { name: "Deuteronomy", chapters: 34, aliases: ["deu", "deut", "dt", "de", "deuteronomy"], testament: "OT" },
  { name: "Joshua", chapters: 24, aliases: ["josh", "jos", "jsh", "joshua"], testament: "OT" },
  { name: "Judges", chapters: 21, aliases: ["jud", "judg", "jdg", "jg", "judges"], testament: "OT" },
  { name: "Ruth", chapters: 4, aliases: ["ruth", "ru", "rth"], testament: "OT" },
  { name: "1 Samuel", chapters: 31, aliases: ["1 sam", "1sam", "1sa", "1 samuel", "1samuel", "i sam", "i samuel", "1sm"], testament: "OT" },
  { name: "2 Samuel", chapters: 24, aliases: ["2 sam", "2sam", "2sa", "2 samuel", "2samuel", "ii sam", "ii samuel", "2sm"], testament: "OT" },
  { name: "1 Kings", chapters: 22, aliases: ["1 kng", "1kng", "1 kgs", "1kgs", "1ki", "1 kings", "1kings", "i kings", "i kgs"], testament: "OT" },
  { name: "2 Kings", chapters: 25, aliases: ["2 kng", "2kng", "2 kgs", "2kgs", "2ki", "2 kings", "2kings", "ii kings", "ii kgs"], testament: "OT" },
  { name: "1 Chronicles", chapters: 29, aliases: ["1 ch", "1ch", "1 chr", "1chr", "1 chron", "1 chronicles", "1chronicles", "i chronicles"], testament: "OT" },
  { name: "2 Chronicles", chapters: 36, aliases: ["2 ch", "2ch", "2 chr", "2chr", "2 chron", "2 chronicles", "2chronicles", "ii chronicles"], testament: "OT" },
  { name: "Ezra", chapters: 10, aliases: ["ez", "ezr", "ezra"], testament: "OT" },
  { name: "Nehemiah", chapters: 13, aliases: ["neh", "ne", "nehemiah", "nehamiah"], testament: "OT" },
  { name: "Esther", chapters: 10, aliases: ["est", "esth", "esther"], testament: "OT" },
  { name: "Job", chapters: 42, aliases: ["job", "jb"], testament: "OT" },
  { name: "Psalms", chapters: 150, aliases: ["ps", "psa", "psm", "pslm", "psalm", "psalms", "pslam"], testament: "OT" },
  { name: "Proverbs", chapters: 31, aliases: ["pro", "prov", "prv", "pr", "proverbs"], testament: "OT" },
  { name: "Ecclesiastes", chapters: 12, aliases: ["ecc", "eccl", "eccles", "qoh", "ecclesiastes", "the teacher"], testament: "OT" },
  { name: "Song of Songs", chapters: 8, aliases: ["so", "song", "sos", "sng", "song of songs", "song of solomon", "canticles"], testament: "OT" },
  { name: "Isaiah", chapters: 66, aliases: ["isa", "is", "isaiah"], testament: "OT" },
  { name: "Jeremiah", chapters: 52, aliases: ["jer", "je", "jr", "jeremiah"], testament: "OT" },
  { name: "Lamentations", chapters: 5, aliases: ["lam", "la", "lamentations"], testament: "OT" },
  { name: "Ezekiel", chapters: 48, aliases: ["eze", "ezek", "ezk", "ezekiel"], testament: "OT" },
  { name: "Daniel", chapters: 12, aliases: ["dan", "da", "dn", "daniel"], testament: "OT" },
  { name: "Hosea", chapters: 14, aliases: ["hos", "ho", "hosea"], testament: "OT" },
  { name: "Joel", chapters: 3, aliases: ["joel", "jl", "joe"], testament: "OT" },
  { name: "Amos", chapters: 9, aliases: ["am", "amo", "amos"], testament: "OT" },
  { name: "Obadiah", chapters: 1, aliases: ["obi", "ob", "oba", "obad", "obadiah", "obidiah"], testament: "OT" },
  { name: "Jonah", chapters: 4, aliases: ["jon", "jnh", "jonah", "johnah"], testament: "OT" },
  { name: "Micah", chapters: 7, aliases: ["mich", "mic", "mc", "micah", "michiah"], testament: "OT" },
  { name: "Nahum", chapters: 3, aliases: ["nah", "na", "nahum"], testament: "OT" },
  { name: "Habakkuk", chapters: 3, aliases: ["hab", "hb", "habakkuk"], testament: "OT" },
  { name: "Zephaniah", chapters: 3, aliases: ["zeph", "zep", "zp", "zephaniah"], testament: "OT" },
  { name: "Haggai", chapters: 2, aliases: ["hag", "hg", "haggai"], testament: "OT" },
  { name: "Zechariah", chapters: 14, aliases: ["zech", "zec", "zc", "zechariah"], testament: "OT" },
  { name: "Malachi", chapters: 4, aliases: ["mal", "ml", "malachi"], testament: "OT" },

  // New Testament
  { name: "Matthew", chapters: 28, aliases: ["matt", "mat", "mt", "matthew"], testament: "NT" },
  { name: "Mark", chapters: 16, aliases: ["ma", "mk", "mrk", "mr", "mark"], testament: "NT" },
  { name: "Luke", chapters: 24, aliases: ["lu", "lk", "luk", "luke"], testament: "NT" },
  { name: "John", chapters: 21, aliases: ["jn", "jhn", "joh", "john"], testament: "NT" },
  { name: "Acts", chapters: 28, aliases: ["act", "ac", "acts"], testament: "NT" },
  { name: "Romans", chapters: 16, aliases: ["rom", "ro", "rm", "romans"], testament: "NT" },
  { name: "1 Corinthians", chapters: 16, aliases: ["1 cor", "1cor", "1co", "1 corinthians", "1corinthians", "i cor"], testament: "NT" },
  { name: "2 Corinthians", chapters: 13, aliases: ["2 cor", "2cor", "2co", "2 corinthians", "2corinthians", "ii cor"], testament: "NT" },
  { name: "Galatians", chapters: 6, aliases: ["gal", "ga", "galatians"], testament: "NT" },
  { name: "Ephesians", chapters: 6, aliases: ["eph", "ep", "ephesians"], testament: "NT" },
  { name: "Philippians", chapters: 4, aliases: ["phil", "php", "pp", "philippians", "phillipians"], testament: "NT" },
  { name: "Colossians", chapters: 4, aliases: ["col", "co", "colossians"], testament: "NT" },
  { name: "1 Thessalonians", chapters: 5, aliases: ["1 thess", "1thess", "1th", "1 thes", "1 thessalonians", "1thessalonians"], testament: "NT" },
  { name: "2 Thessalonians", chapters: 3, aliases: ["2 thess", "2thess", "2th", "2 thes", "2 thessalonians", "2thessalonians"], testament: "NT" },
  { name: "1 Timothy", chapters: 6, aliases: ["1 tim", "1tim", "1ti", "1 timothy", "1timothy"], testament: "NT" },
  { name: "2 Timothy", chapters: 4, aliases: ["2 tim", "2tim", "2ti", "2 timothy", "2timothy"], testament: "NT" },
  { name: "Titus", chapters: 3, aliases: ["tit", "ti", "titus"], testament: "NT" },
  { name: "Philemon", chapters: 1, aliases: ["phe", "phm", "phlm", "philem", "philemon"], testament: "NT" },
  { name: "Hebrews", chapters: 13, aliases: ["heb", "he", "hebrews"], testament: "NT" },
  { name: "James", chapters: 5, aliases: ["ja", "jas", "jm", "james", "jacob"], testament: "NT" },
  { name: "1 Peter", chapters: 5, aliases: ["1 pt", "1pt", "1 pe", "1pe", "1 pet", "1pet", "1 peter", "1peter"], testament: "NT" },
  { name: "2 Peter", chapters: 3, aliases: ["2 pt", "2pt", "2 pe", "2pe", "2 pet", "2pet", "2 peter", "2peter"], testament: "NT" },
  { name: "1 John", chapters: 5, aliases: ["1 john", "1john", "1 jn", "1jn", "1jo", "1jhn"], testament: "NT" },
  { name: "2 John", chapters: 1, aliases: ["2 john", "2john", "2 jn", "2jn", "2jo", "2jhn"], testament: "NT" },
  { name: "3 John", chapters: 1, aliases: ["3 john", "3john", "3 jn", "3jn", "3jo", "3jhn"], testament: "NT" },
  { name: "Jude", chapters: 1, aliases: ["jude", "jd"], testament: "NT" },
  { name: "Revelation", chapters: 22, aliases: ["rev", "re", "rv", "revelation", "apocalypse"], testament: "NT" },

  // Deuterocanonical / Apocrypha entries present in Week 34 of the Excel sheet
  { name: "1 Maccabees", chapters: 16, aliases: ["1 mcc", "1mcc", "1 macc", "1macc", "1 maccabees"], testament: "Deuterocanon" },
  { name: "2 Maccabees", chapters: 15, aliases: ["2 mcc", "2mcc", "2 macc", "2macc", "2 maccabees"], testament: "Deuterocanon" },
  { name: "Judith", chapters: 16, aliases: ["judith", "jdt"], testament: "Deuterocanon" },
  { name: "Sirach", chapters: 51, aliases: ["sirach", "syriac", "sir", "ecclesiasticus"], testament: "Deuterocanon" },
  { name: "Tobit", chapters: 14, aliases: ["tobit", "tob"], testament: "Deuterocanon" },
  { name: "Baruch", chapters: 6, aliases: ["baruch", "bar"], testament: "Deuterocanon" },
];

const ALIAS_MAP = new Map<string, BookMeta>();
for (const meta of BIBLE_BOOKS) {
  ALIAS_MAP.set(meta.name.toLowerCase(), meta);
  for (const a of meta.aliases) {
    ALIAS_MAP.set(a.toLowerCase().replace(/\./g, "").trim(), meta);
  }
}

export function getBookMeta(nameOrAlias: string): BookMeta | null {
  const key = nameOrAlias
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (ALIAS_MAP.has(key)) return ALIAS_MAP.get(key)!;
  // Compact check without spaces (e.g. "1sam")
  const compact = key.replace(/\s+/g, "");
  for (const [alias, meta] of ALIAS_MAP.entries()) {
    if (alias.replace(/\s+/g, "") === compact) return meta;
  }
  return null;
}

export function normalizeBookName(nameOrAlias: string): string | null {
  return getBookMeta(nameOrAlias)?.name ?? null;
}

export function getBookChapterCount(canonicalName: string): number {
  return getBookMeta(canonicalName)?.chapters ?? 1;
}
