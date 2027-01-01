import { Fragment, useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pencil, Upload } from "lucide-react";
import type {
  AppPreferences,
  EntryKind,
  PlanEntry,
  ReaderFontSize,
  ResolvedPassage,
  ScriptureBlock,
  StudyNote,
  TextRun,
} from "../types/plan";
import {
  formatShortDate,
  formatSlotLongDateLabel,
  getFirstMondayOfYear,
} from "../lib/calendar";
import { parseSectionReferences } from "../lib/referenceParser";
import {
  formatTranslationLabel,
  LEB_URL,
  LOGOS_URL,
  resolveRangesFromLibrary,
} from "../lib/scriptureStore";
import {
  calculateMinutesFromPassages,
  calculateReadingTimeMin,
  getCachedWordCounts,
  loadWordCounts,
  READING_RATE_WPM,
} from "../lib/readingTime";

interface ReadingDeskProps {
  entries: PlanEntry[];
  activeEntry: PlanEntry;
  activeIndex: number;
  todayEntryId: string;
  todayStatus: "active" | "upcoming" | "finished";
  preferences: AppPreferences;
  notes: Record<string, StudyNote>;
  libraryVersion: number;
  onSelectEntry: (id: string) => void;
  onJumpToday: () => void;
  onToggleComplete: (id: string) => void;
  onUpdateEntry: (id: string, patch: Partial<PlanEntry>) => void;
  onUpdateNote: (id: string, patch: Partial<StudyNote>) => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onOpenImport: (book?: string, chapter?: number) => void;
}

const FONT_SIZE_CLASS: Record<ReaderFontSize, string> = {
  sm: "text-[16px] leading-[1.78]",
  md: "text-[18px] leading-[1.86]",
  lg: "text-[20px] leading-[1.92]",
};

function isPoetryKind(kind: ScriptureBlock["kind"]): boolean {
  return kind === "poetry-1" || kind === "poetry-2" || kind === "poetry-3";
}

function isProseKind(kind: ScriptureBlock["kind"]): boolean {
  return (
    kind === "paragraph" ||
    kind === "paragraph-flush" ||
    kind === "paragraph-indent"
  );
}

function renderRunText(run: TextRun) {
  if (!run.smallCaps) {
    return run.text;
  }
  return <span className="bible-smcaps">{run.text}</span>;
}

export function ReadingDesk({
  entries,
  activeEntry,
  activeIndex,
  todayEntryId,
  todayStatus,
  preferences,
  notes,
  libraryVersion,
  onSelectEntry,
  onJumpToday,
  onToggleComplete,
  onUpdateEntry,
  onUpdateNote,
  onUpdatePreferences,
  onOpenImport,
}: ReadingDeskProps) {
  const [resolved, setResolved] = useState<ResolvedPassage[]>([]);
  const [loadingText, setLoadingText] = useState(false);
  const [noteTab, setNoteTab] = useState<"observe" | "interpret" | "apply">(
    "observe"
  );
  const [editingEntry, setEditingEntry] = useState(false);

  // Edit draft state
  const [draftBook, setDraftBook] = useState(activeEntry.book);
  const [draftSection, setDraftSection] = useState(activeEntry.section);
  const [draftKind, setDraftKind] = useState<EntryKind>(activeEntry.kind);
  const [wordCountsReady, setWordCountsReady] = useState(
    () => getCachedWordCounts() !== null
  );

  useEffect(() => {
    if (!wordCountsReady) {
      loadWordCounts().then(() => setWordCountsReady(true));
    }
  }, [wordCountsReady]);

  useEffect(() => {
    setDraftBook(activeEntry.book);
    setDraftSection(activeEntry.section);
    setDraftKind(activeEntry.kind);
    setEditingEntry(false);
  }, [activeEntry.id]);

  const parsedRanges = useMemo(
    () =>
      activeEntry.kind === "reading"
        ? parseSectionReferences(activeEntry.section, activeEntry.book)
        : [],
    [activeEntry.section, activeEntry.book, activeEntry.kind]
  );

  useEffect(() => {
    if (parsedRanges.length === 0) {
      setResolved([]);
      setLoadingText(false);
      return;
    }
    let cancelled = false;
    setLoadingText(true);
    resolveRangesFromLibrary(parsedRanges)
      .then((res) => {
        if (!cancelled) {
          setResolved(res);
          setLoadingText(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingText(false);
      });
    return () => {
      cancelled = true;
    };
  }, [parsedRanges, libraryVersion]);

  const activeNote: StudyNote = notes[activeEntry.id] ?? {
    observe: "",
    interpret: "",
    apply: "",
  };

  // Progress calculations
  const readingEntries = useMemo(
    () => entries.filter((e) => e.kind === "reading"),
    [entries]
  );
  const completedReadings = useMemo(
    () => readingEntries.filter((e) => e.completed).length,
    [readingEntries]
  );
  const progressPct =
    readingEntries.length > 0
      ? Math.round((completedReadings / readingEntries.length) * 100)
      : 0;

  const firstMonday = getFirstMondayOfYear(preferences.planYear);
  const totalWeeks = entries.reduce((m, e) => Math.max(m, e.weekNumber), 1);

  const hasLoadedBlocks = resolved.some((r) => r.blocks.length > 0);
  const activeTranslationCode = useMemo(() => {
    const first = resolved.find((r) => r.blocks.length > 0);
    return first?.translation ?? "";
  }, [resolved]);
  const hasLebTranslation = useMemo(
    () => resolved.some((r) => r.blocks.length > 0 && r.translation === "LEB"),
    [resolved]
  );
  const activeTranslation = activeTranslationCode
    ? formatTranslationLabel(activeTranslationCode)
    : "";

  const prevEntry = activeIndex > 0 ? entries[activeIndex - 1] : null;
  const nextEntry =
    activeIndex < entries.length - 1 ? entries[activeIndex + 1] : null;

  const liveReadingTimeMin = useMemo(
    () => (hasLoadedBlocks ? calculateMinutesFromPassages(resolved) : null),
    [hasLoadedBlocks, resolved]
  );

  const displayedReadingTimeMin =
    activeEntry.kind === "reading"
      ? (liveReadingTimeMin ?? activeEntry.readingTimeMin)
      : null;

  const draftReadingTimeMin = useMemo(() => {
    const wc = getCachedWordCounts();
    if (!wc) return null;
    return calculateReadingTimeMin(draftBook, draftSection, draftKind, wc);
  }, [draftBook, draftSection, draftKind, wordCountsReady]);

  const saveQuickEdit = () => {
    const trimmedSection = draftSection.trim();
    const nextSection =
      draftKind === "open" &&
      (!trimmedSection || trimmedSection.toLowerCase() === "buffer")
        ? "Open Day"
        : trimmedSection;
    onUpdateEntry(activeEntry.id, {
      book: draftBook.trim(),
      section: nextSection,
      kind: draftKind,
    });
    setEditingEntry(false);
  };

  const headingText =
    activeEntry.kind === "study"
      ? "Study Day"
      : activeEntry.kind === "open"
        ? "Open Day"
        : activeEntry.section || "Open Day";

  const longDateLabel = formatSlotLongDateLabel(
    preferences.planYear,
    activeEntry.weekNumber,
    activeEntry.daySlot
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Subtle utility ribbon: prev / next / jump to today + stacked details below */}
      <div className="border-b border-[#DDD3C1] pb-4 text-xs text-[#6D6052]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!prevEntry}
              onClick={() => prevEntry && onSelectEntry(prevEntry.id)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 whitespace-nowrap transition-colors hover:bg-[#EFE9DC] hover:text-[#1F1A15] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <span aria-hidden="true" className="text-[#C9BDA8]">
              ·
            </span>
            <button
              type="button"
              disabled={!nextEntry}
              onClick={() => nextEntry && onSelectEntry(nextEntry.id)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 whitespace-nowrap transition-colors hover:bg-[#EFE9DC] hover:text-[#1F1A15] disabled:cursor-not-allowed disabled:opacity-35"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            {activeEntry.id !== todayEntryId && (
              <>
                <span aria-hidden="true" className="text-[#C9BDA8]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onJumpToday}
                  className="cursor-pointer whitespace-nowrap text-[#8C3227] underline underline-offset-4 hover:text-[#70261D]"
                >
                  {todayStatus === "upcoming" ? "Go to Day 1" : "Jump to today"}
                </button>
              </>
            )}
          </div>

          <div className="font-[family-name:var(--font-mono)] text-[11px] tabular-nums">
            Starts Mon {formatShortDate(firstMonday)}, {preferences.planYear}
          </div>
        </div>

        {/* Stacked day, week, reading time & book details */}
        <div className="mt-2.5 flex flex-col gap-0.5 pl-2 font-[family-name:var(--font-mono)] text-xs text-[#786B5B] tabular-nums">
          <span>{longDateLabel}</span>
          <span>
            Week {activeEntry.weekNumber}
            {activeEntry.sheetWeekLabel !== String(activeEntry.weekNumber)
              ? ` (Sheet wk ${activeEntry.sheetWeekLabel})`
              : ""}
          </span>
          {activeEntry.book && (
            <span className="text-[#5C5145]">{activeEntry.book}</span>
          )}
        </div>
      </div>

      {/* Asymmetric 2-column reading canvas */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Main Reading Folio (~68%) */}
        <article className="lg:col-span-8">
          {/* Reading Title & Primary Actions */}
          <div className="mt-3 border-b border-[#DDD3C1] pb-6">
            {activeEntry.id === todayEntryId && todayStatus === "upcoming" && (
              <p className="mb-1.5 text-xs font-medium text-[#8C3227]">
                Opening day · Begins on the first Monday of{" "}
                {preferences.planYear}
              </p>
            )}
            <div className="flex flex-nowrap items-center justify-between gap-3 sm:gap-4">
              <h1 className="min-w-0 flex-1 font-[family-name:var(--font-display)] text-3xl leading-tight font-medium tracking-tight text-[#1F1A15] sm:text-5xl text-balance">
                {headingText}
              </h1>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Edit reading"
                  title="Edit reading"
                  onClick={() => setEditingEntry((v) => !v)}
                  className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border transition-colors ${
                    editingEntry
                      ? "border-[#8C3227] bg-[#EFE9DC] text-[#8C3227]"
                      : "border-[#C9BDA8] text-[#5C5145] hover:bg-[#EFE9DC] hover:text-[#1F1A15]"
                  }`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleComplete(activeEntry.id)}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm px-3 sm:px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeEntry.completed
                      ? "bg-[#385842] text-[#FBF9F5] hover:bg-[#2E4836]"
                      : "bg-[#8C3227] text-[#FBF9F5] hover:bg-[#70261D]"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {activeEntry.completed ? "Completed" : "Mark complete"}
                </button>
              </div>
            </div>
            {displayedReadingTimeMin !== null && (
              <p className="mt-1.5 font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#786B5B]">
                {displayedReadingTimeMin} min read
              </p>
            )}
          </div>

          {/* Inline quick edit drawer */}
          {editingEntry && (
            <div className="mt-6 space-y-4 rounded-sm border border-[#C9BDA8] bg-[#EFE9DC]/65 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#5C5145]">
                    Book
                  </label>
                  <input
                    value={draftBook}
                    onChange={(e) => setDraftBook(e.target.value)}
                    className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#5C5145]">
                    Section / Reference
                  </label>
                  <input
                    value={draftSection}
                    onChange={(e) => setDraftSection(e.target.value)}
                    className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#5C5145]">
                    Reading time (auto · {READING_RATE_WPM} wpm)
                  </label>
                  <div className="flex h-[38px] items-center rounded-sm border border-[#DDD3C1] bg-[#F7F3EA] px-3 font-[family-name:var(--font-mono)] text-sm tabular-nums text-[#6D6052]">
                    {draftKind !== "reading"
                      ? "—"
                      : draftReadingTimeMin !== null
                        ? `${draftReadingTimeMin} min`
                        : "Enter valid reference"}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#5C5145]">
                    Entry type
                  </label>
                  <select
                    value={draftKind}
                    onChange={(e) => setDraftKind(e.target.value as EntryKind)}
                    className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                  >
                    <option value="reading">Reading</option>
                    <option value="study">Study day</option>
                    <option value="open">Open Day</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingEntry(false)}
                  className="cursor-pointer rounded-sm border border-[#C9BDA8] px-4 py-1.5 text-xs text-[#5C5145] hover:bg-[#F7F3EA]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveQuickEdit}
                  className="cursor-pointer rounded-sm bg-[#8C3227] px-4 py-1.5 text-xs font-medium text-[#FBF9F5] hover:bg-[#70261D]"
                >
                  Save changes
                </button>
              </div>
            </div>
          )}

          {/* Translation attribution line */}
          {activeEntry.kind === "reading" && hasLoadedBlocks && (
            <div className="mt-5 text-xs text-[#6D6052]">
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#786B5B]">
                {activeTranslation}
              </span>
            </div>
          )}

          {/* Main Scripture Canvas */}
          <div className="mt-7 max-w-[66ch]">
            {activeEntry.kind === "study" ? (
              <div className="space-y-6 py-4">
                <p className="text-[17px] leading-[1.8] text-[#3F362D]">
                  Pause from new chapters today to review this week’s book in the manner of inductive study — tracing repeated words, turning points, and the broader redemptive arc before stepping forward on Monday.
                </p>
                <dl className="divide-y divide-[#DDD3C1] border-t border-b border-[#DDD3C1]">
                  <div className="py-4">
                    <dt className="font-[family-name:var(--font-display)] text-xl font-medium text-[#8C3227]">
                      01. Observe
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#5C5145]">
                      Note key verbs, recurring phrases, contrasts, and structural bookends across {activeEntry.book || "this week’s chapters"}.
                    </dd>
                  </div>
                  <div className="py-4">
                    <dt className="font-[family-name:var(--font-display)] text-xl font-medium text-[#8C3227]">
                      02. Interpret
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#5C5145]">
                      What did this passage communicate to its first hearers, and how does it connect to the wider story of Scripture?
                    </dd>
                  </div>
                  <div className="py-4">
                    <dt className="font-[family-name:var(--font-display)] text-xl font-medium text-[#8C3227]">
                      03. Apply
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[#5C5145]">
                      Record one settled conviction, confession, or concrete practice to carry into the coming week.
                    </dd>
                  </div>
                </dl>
              </div>
            ) : activeEntry.kind === "open" ? (
              <div className="space-y-4 py-6">
                <p className="text-[17px] leading-[1.8] text-[#3F362D]">
                  An open margin in your reading plan to catch up on any unfinished chapters, linger over a passage in prayer, or leave the day unscheduled.
                </p>
                <p className="text-sm text-[#786B5B]">
                  Click <strong className="font-medium text-[#1F1A15]">Edit</strong> above to assign a passage or study day to this slot.
                </p>
              </div>
            ) : loadingText ? (
              <p className="py-8 text-sm italic text-[#786B5B]">
                Opening passage…
              </p>
            ) : hasLoadedBlocks ? (
              <div className="space-y-8">
                {(() => {
                  const loadedPassages = resolved.filter(
                    (r) => r.blocks.length > 0
                  );
                  const firstChapterOfReading =
                    loadedPassages[0]?.blocks.find((b) => b.kind !== "blank")
                      ?.chapter ??
                    parsedRanges[0]?.startChapter ??
                    1;
                  const showBookHeadings =
                    new Set(loadedPassages.map((r) => r.range.book)).size > 1;
                  let dropCapConsumed = false;
                  let prevRenderedBook = "";

                  return loadedPassages.map((res, rIdx) => {
                    const showThisBookHeading =
                      showBookHeadings && res.range.book !== prevRenderedBook;
                    prevRenderedBook = res.range.book;

                    return (
                      <section
                        key={`${res.range.rawLabel}-${rIdx}`}
                        className={`relative ${
                          preferences.showChapterNumbers ? "pl-7 md:pl-0" : ""
                        } ${FONT_SIZE_CLASS[preferences.fontSize]} text-[#1F1A15]`.trim()}
                      >
                        {showThisBookHeading && (
                          <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl font-medium text-[#8C3227]">
                            {res.range.book}
                          </h2>
                        )}
                        {res.blocks.map((block, bIdx) => {
                          if (block.kind === "blank") {
                            return (
                              <div
                                key={`${rIdx}-${bIdx}-blank`}
                                aria-hidden="true"
                                className="bible-stanza-break"
                              />
                            );
                          }

                          const prevBlock = bIdx > 0 ? res.blocks[bIdx - 1] : null;
                          const afterBreak =
                            !prevBlock ||
                            prevBlock.kind === "blank" ||
                            prevBlock.kind === "heading" ||
                            prevBlock.kind === "superscription" ||
                            isPoetryKind(prevBlock.kind);
                          const transitionToPoetry =
                            isPoetryKind(block.kind) &&
                            prevBlock !== null &&
                            isProseKind(prevBlock.kind);
                          const transitionToProse =
                            isProseKind(block.kind) &&
                            prevBlock !== null &&
                            isPoetryKind(prevBlock.kind);

                          if (block.kind === "heading") {
                            if (
                              bIdx === 0 ||
                              !prevBlock ||
                              prevBlock.kind === "blank" ||
                              prevBlock.kind === "heading"
                            ) {
                              return null;
                            }
                            return (
                              <div
                                key={`${rIdx}-${bIdx}-hgap`}
                                aria-hidden="true"
                                className="h-[1.85em]"
                              />
                            );
                          }

                          if (block.kind === "superscription") {
                            const hasPrevVisible =
                              prevBlock !== null &&
                              !(bIdx === 1 && prevBlock.kind === "heading");
                            return (
                              <p
                                key={`${rIdx}-${bIdx}-sup`}
                                className={`${hasPrevVisible ? "mt-4" : ""} mb-2 text-[0.82em] italic tracking-wide text-[#5C5145]`}
                              >
                                {block.runs.map((run, runIdx) => (
                                  <Fragment key={runIdx}>
                                    {renderRunText(run)}
                                  </Fragment>
                                ))}
                              </p>
                            );
                          }

                          const firstChar =
                            block.runs[0]?.text.trimStart()[0] ?? "";
                          const canDropCap =
                            !dropCapConsumed &&
                            isProseKind(block.kind) &&
                            block.kind !== "paragraph-indent" &&
                            /[A-Za-z]/.test(firstChar);
                          if (canDropCap) {
                            dropCapConsumed = true;
                          } else if (isPoetryKind(block.kind)) {
                            dropCapConsumed = true;
                          }

                          let blockClass = "bible-para";
                          if (block.kind === "paragraph") {
                            blockClass =
                              afterBreak || canDropCap
                                ? "bible-para-flush"
                                : "bible-para";
                          } else if (block.kind === "paragraph-flush") {
                            blockClass = "bible-para-flush";
                          } else if (block.kind === "paragraph-indent") {
                            blockClass = "bible-para-indent";
                          } else if (block.kind === "poetry-1") {
                            blockClass = "bible-q1";
                          } else if (block.kind === "poetry-2") {
                            blockClass = "bible-q2";
                          } else if (block.kind === "poetry-3") {
                            blockClass = "bible-q3";
                          }

                          const extraSpace =
                            transitionToPoetry || transitionToProse
                              ? "mt-3"
                              : "";
                          const dropCapClass = canDropCap
                            ? "scriptorium-dropcap"
                            : "";

                          const marginChapter =
                            preferences.showChapterNumbers
                              ? (block.runs.find(
                                  (r) => r.chapterStart !== undefined
                                )?.chapterStart ?? null)
                              : null;

                          const paragraphEl = (
                            <p
                              key={
                                marginChapter === null
                                  ? `${rIdx}-${bIdx}`
                                  : undefined
                              }
                              className={`${blockClass} ${
                                marginChapter === null ? extraSpace : ""
                              } ${dropCapClass}`.trim()}
                            >
                              {block.runs.map((run, runIdx) => {
                                const showVerseNum =
                                  preferences.showVerseNumbers &&
                                  run.verse !== undefined &&
                                  !(canDropCap && runIdx === 0);
                                const isNewChapterMarker =
                                  !preferences.showChapterNumbers &&
                                  run.chapterStart !== undefined &&
                                  run.chapterStart !== firstChapterOfReading &&
                                  run.verse === 1;
                                const verseLabel = isNewChapterMarker
                                  ? `${run.chapterStart}:${run.verse}`
                                  : String(run.verse);

                                return (
                                  <Fragment key={runIdx}>
                                    {showVerseNum && (
                                      <sup className="mr-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[#8C3227] tabular-nums select-none">
                                        {verseLabel}
                                      </sup>
                                    )}
                                    {renderRunText(run)}
                                  </Fragment>
                                );
                              })}
                            </p>
                          );

                          if (marginChapter === null) {
                            return paragraphEl;
                          }

                          return (
                            <div
                              key={`${rIdx}-${bIdx}`}
                              className={`relative ${extraSpace}`.trim()}
                            >
                              <span
                                aria-label={`Chapter ${marginChapter}`}
                                className="pointer-events-none absolute -left-7 md:-left-8 top-[0.38em] w-5 text-right font-[family-name:var(--font-mono)] text-[11px] font-medium leading-none tabular-nums text-[#8C3227]/75 select-none"
                              >
                                {marginChapter}
                              </span>
                              {paragraphEl}
                            </div>
                          );
                        })}
                      </section>
                    );
                  });
                })()}

                <div className="ornament-rule pt-4 text-xs tracking-widest">
                  ✦
                </div>

                {hasLebTranslation && (
                  <p className="text-[11px] leading-relaxed text-[#786B5B]">
                    Scripture quotations marked (
                    <a
                      href={LEB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-[#1F1A15]"
                    >
                      LEB
                    </a>
                    ) are from the{" "}
                    <a
                      href={LEB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-[#1F1A15]"
                    >
                      Lexham English Bible
                    </a>
                    . Copyright 2012{" "}
                    <a
                      href={LOGOS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-[#1F1A15]"
                    >
                      Logos Bible Software
                    </a>
                    . Lexham is a registered trademark of{" "}
                    <a
                      href={LOGOS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-[#1F1A15]"
                    >
                      Logos Bible Software
                    </a>
                    .
                  </p>
                )}

                {activeEntry.completed ? (
                  <div className="flex justify-end">
                    {nextEntry && (
                      <button
                        type="button"
                        onClick={() => onSelectEntry(nextEntry.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#8C3227] underline underline-offset-4 hover:text-[#70261D]"
                      >
                        Continue to{" "}
                        {nextEntry.kind === "open"
                          ? "Open Day"
                          : nextEntry.section || nextEntry.dayOfWeek}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <span className="text-xs text-[#786B5B]">
                      Finished reading {headingText}?
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleComplete(activeEntry.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-[#8C3227] px-4 py-2 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#70261D]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark complete
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center py-8 text-center">
                <img
                  src="/src/assets/images/scriptorium_inkwell_engraving_1798727165090.jpg"
                  alt="Fine sepia ink engraving of an unrolled scroll beside a brass nib pen and olive sprig"
                  referrerPolicy="no-referrer"
                  className="h-44 w-auto mix-blend-multiply opacity-90"
                />
                <h2 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-medium text-[#1F1A15]">
                  Unable to load {headingText}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5C5145]">
                  Verify the reference with{" "}
                  <strong className="font-medium text-[#1F1A15]">Edit</strong>{" "}
                  or import a local scripture file to override this passage.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenImport(
                      parsedRanges[0]?.book,
                      parsedRanges[0]?.startChapter
                    )
                  }
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#8C3227] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#70261D]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import CSB
                </button>
              </div>
            )}
          </div>
        </article>

        {/* Right Margin Folio (~32%) */}
        <aside className="space-y-8 border-t border-[#DDD3C1] pt-8 lg:col-span-4 lg:border-t-0 lg:border-l lg:pl-9 lg:pt-1">
          {/* Progress */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-medium text-[#1F1A15]">
                Year Progress
              </h2>
              <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#786B5B]">
                {progressPct}%
              </span>
            </div>
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#DDD3C1]">
              <div
                className="h-full bg-[#8C3227] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#6D6052]">
              {completedReadings} / {readingEntries.length} readings · Week{" "}
              {activeEntry.weekNumber} of {totalWeeks}
            </p>
          </section>

          {/* Inductive Margin Notes */}
          <section className="space-y-3 border-t border-[#DDD3C1] pt-7">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-medium text-[#1F1A15]">
              Margin Notes
            </h2>
            <div className="flex items-center gap-4 border-b border-[#DDD3C1] text-xs">
              {(
                [
                  { id: "observe", label: "Observe" },
                  { id: "interpret", label: "Interpret" },
                  { id: "apply", label: "Apply" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNoteTab(t.id)}
                  className={`relative cursor-pointer pb-2 transition-colors ${
                    noteTab === t.id
                      ? "font-medium text-[#1F1A15]"
                      : "text-[#786B5B] hover:text-[#1F1A15]"
                  }`}
                >
                  {t.label}
                  {noteTab === t.id && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#8C3227]"
                    />
                  )}
                </button>
              ))}
            </div>
            <textarea
              value={activeNote[noteTab]}
              onChange={(e) =>
                onUpdateNote(activeEntry.id, { [noteTab]: e.target.value })
              }
              rows={9}
              placeholder={
                noteTab === "observe"
                  ? "What does the text say? Note repeated words, contrasts, and key turns…"
                  : noteTab === "interpret"
                    ? "What does it mean in its context and across the whole of Scripture?"
                    : "How should this shape your prayers, obedience, or love today?"
              }
              className="w-full resize-y rounded-sm border border-[#DDD3C1] bg-[#FBF9F5] p-3 font-[family-name:var(--font-serif)] text-sm leading-relaxed text-[#1F1A15] placeholder:text-[#9C8E7C] focus:border-[#8C3227] focus:outline-none"
            />
            <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#786B5B]">
              Saved automatically in your browser
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
