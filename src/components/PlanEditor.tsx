import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { EntryKind, PlanEntry } from "../types/plan";
import {
  formatShortDate,
  formatSlotDateLabel,
  getFirstMondayOfYear,
} from "../lib/calendar";
import { exportPlanToCsv, importPlanFromCsv } from "../lib/csvExport";
import {
  calculateReadingTimeMin,
  getCachedWordCounts,
  loadWordCounts,
} from "../lib/readingTime";

interface PlanEditorProps {
  entries: PlanEntry[];
  planYear: number;
  todayEntryId: string;
  onChangePlanYear: (year: number) => void;
  onOpenEntry: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onUpdateEntry: (id: string, patch: Partial<PlanEntry>) => void;
  onAddEntry: () => void;
  onDeleteEntry: (id: string) => void;
  onMoveEntry: (id: string, direction: "up" | "down") => void;
  onReplaceEntries: (next: PlanEntry[]) => void;
  onResetPlan: () => void;
}

type PlanFilter = "all" | "reading" | "remaining" | "completed" | "study";

export function PlanEditor({
  entries,
  planYear,
  todayEntryId,
  onChangePlanYear,
  onOpenEntry,
  onToggleComplete,
  onUpdateEntry,
  onAddEntry,
  onDeleteEntry,
  onMoveEntry,
  onReplaceEntries,
  onResetPlan,
}: PlanEditorProps) {
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<{
    dayOfWeek: string;
    book: string;
    section: string;
    kind: EntryKind;
  }>({
    dayOfWeek: "Mon",
    book: "",
    section: "",
    kind: "reading",
  });
  const [wordCountsReady, setWordCountsReady] = useState(
    () => getCachedWordCounts() !== null
  );

  useEffect(() => {
    if (!wordCountsReady) {
      loadWordCounts().then(() => setWordCountsReady(true));
    }
  }, [wordCountsReady]);

  const draftReadingTimeMin = useMemo(() => {
    const wc = getCachedWordCounts();
    if (!wc) return null;
    return calculateReadingTimeMin(draft.book, draft.section, draft.kind, wc);
  }, [draft.book, draft.section, draft.kind, wordCountsReady]);

  const firstMonday = getFirstMondayOfYear(planYear);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter === "reading" && e.kind !== "reading") return false;
      if (filter === "remaining" && (e.completed || e.kind !== "reading"))
        return false;
      if (filter === "completed" && !e.completed) return false;
      if (filter === "study" && e.kind !== "study" && e.kind !== "open")
        return false;
      if (q) {
        const hay = `${e.weekNumber} ${e.book} ${e.section} ${e.kind === "open" ? "open day" : ""} ${e.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filter, query]);

  const startEdit = (entry: PlanEntry) => {
    setEditingId(entry.id);
    setDraft({
      dayOfWeek: entry.dayOfWeek,
      book: entry.book,
      section: entry.section,
      kind: entry.kind,
    });
  };

  const commitEdit = (id: string) => {
    const trimmedSection = draft.section.trim();
    const nextSection =
      draft.kind === "open" &&
      (!trimmedSection || trimmedSection.toLowerCase() === "buffer")
        ? "Open Day"
        : trimmedSection;
    onUpdateEntry(id, {
      dayOfWeek: draft.dayOfWeek.trim() || "Mon",
      book: draft.book.trim(),
      section: nextSection,
      kind: draft.kind,
    });
    setEditingId(null);
  };

  const handleImportCsv = async (file: File) => {
    const raw = await file.text();
    const parsed = importPlanFromCsv(raw);
    if (parsed.length === 0) {
      setImportFeedback("No plan rows found in that CSV file.");
      return;
    }
    onReplaceEntries(parsed);
    setImportFeedback(`Imported ${parsed.length} rows from ${file.name}.`);
  };

  const totalReadings = entries.filter((e) => e.kind === "reading").length;
  const completedReadings = entries.filter(
    (e) => e.kind === "reading" && e.completed
  ).length;
  const totalMinutes = entries.reduce(
    (acc, e) => acc + (e.readingTimeMin ?? 0),
    0
  );

  let lastWeekShown = -1;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#DDD3C1] pb-6">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#786B5B]">
            Day 1: Monday, {formatShortDate(firstMonday)}, {planYear} ·{" "}
            {completedReadings}/{totalReadings} readings · ~
            {Math.round(totalMinutes / 60)} hrs total
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-medium tracking-tight text-[#1F1A15]">
            Reading Plan Ledger
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Plan year"
            value={planYear}
            onChange={(e) => onChangePlanYear(parseInt(e.target.value, 10))}
            className="cursor-pointer rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-3 py-2 font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
          >
            {Array.from(
              {
                length:
                  Math.max(2036, new Date().getFullYear() + 5, planYear + 2) -
                  2027 +
                  1,
              },
              (_, i) => 2027 + i
            ).map((y) => (
              <option key={y} value={y}>
                {y} plan
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-[#8C3227] px-3.5 py-2 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#70261D] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add day
          </button>

          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#C9BDA8] px-3 py-2 text-xs text-[#1F1A15] hover:bg-[#EFE9DC] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportCsv(f);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => exportPlanToCsv(entries, planYear)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#C9BDA8] px-3 py-2 text-xs text-[#1F1A15] hover:bg-[#EFE9DC] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2 rounded-sm border border-[#8C3227]/40 bg-[#8C3227]/8 px-3 py-1.5 text-xs">
              <span className="text-[#8C3227]">Restore original sheet?</span>
              <button
                type="button"
                onClick={() => {
                  onResetPlan();
                  setConfirmReset(false);
                }}
                className="cursor-pointer font-medium text-[#8C3227] underline"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer text-[#5C5145]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#C9BDA8] px-3 py-2 text-xs text-[#5C5145] hover:bg-[#EFE9DC] hover:text-[#1F1A15] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {importFeedback && (
        <div className="flex items-center justify-between border border-[#C9BDA8] bg-[#EFE9DC]/70 px-4 py-2.5 text-xs text-[#1F1A15]">
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="cursor-pointer text-[#6D6052] underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-sm bg-[#EFE9DC] p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "reading", label: "Readings" },
              { id: "remaining", label: "Remaining" },
              { id: "completed", label: "Completed" },
              { id: "study", label: "Study & Open" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`cursor-pointer whitespace-nowrap rounded-sm px-3 py-1.5 text-xs transition-colors ${
                filter === tab.id
                  ? "bg-[#F7F3EA] font-medium text-[#1F1A15] shadow-sm"
                  : "text-[#6D6052] hover:text-[#1F1A15]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#786B5B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search book, passage, or note…"
            className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] py-2 pl-9 pr-3 text-xs text-[#1F1A15] placeholder:text-[#9C8E7C] focus:border-[#8C3227] focus:outline-none"
          />
        </div>
      </div>

      {/* Editable Table */}
      <div className="overflow-x-auto border-t border-[#DDD3C1]">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DDD3C1] font-[family-name:var(--font-mono)] text-[11px] text-[#786B5B]">
              <th className="w-10 py-3 pr-2 font-normal">Done</th>
              <th className="w-36 py-3 px-2 font-normal">Date</th>
              <th className="w-24 py-3 px-2 font-normal">Day</th>
              <th className="w-52 py-3 px-2 font-normal">Book</th>
              <th className="py-3 px-2 font-normal">Section</th>
              <th className="w-20 py-3 px-2 font-normal text-right">Min</th>
              <th className="w-28 py-3 pl-2 font-normal text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => {
              const showWeekDivider = entry.weekNumber !== lastWeekShown;
              if (showWeekDivider) lastWeekShown = entry.weekNumber;

              const isToday = entry.id === todayEntryId;
              const isEditing = editingId === entry.id;
              const dateLabel = formatSlotDateLabel(
                planYear,
                entry.weekNumber,
                entry.daySlot
              );

              return (
                <tr
                  key={entry.id}
                  className={`border-b transition-colors ${
                    showWeekDivider
                      ? "border-t border-t-[#C9BDA8] border-b-[#DDD3C1]/70"
                      : "border-b-[#DDD3C1]/60"
                  } ${isToday ? "bg-[#EFE9DC]/75" : "hover:bg-[#EFE9DC]/45"}`}
                >
                  <td className="py-2.5 pr-2 align-middle">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(entry.id)}
                      aria-label={
                        entry.completed
                          ? `Mark ${entry.section || "entry"} incomplete`
                          : `Mark ${entry.section || "entry"} complete`
                      }
                      className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm border transition-colors ${
                        entry.completed
                          ? "border-[#385842] bg-[#385842] text-[#FBF9F5]"
                          : "border-[#B4A58E] bg-[#FBF9F5] hover:border-[#8C3227]"
                      }`}
                    >
                      {entry.completed && <Check className="h-3.5 w-3.5" />}
                    </button>
                  </td>

                  <td className="py-2.5 px-2 font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#5C5145] whitespace-nowrap">
                    <span className="text-[#786B5B]">W{entry.weekNumber}</span>{" "}
                    <span aria-hidden="true">·</span> {dateLabel}
                    {isToday && (
                      <span className="ml-1.5 text-[11px] font-medium text-[#8C3227]">
                        Today
                      </span>
                    )}
                  </td>

                  {isEditing ? (
                    <>
                      <td className="py-2 px-1">
                        <input
                          value={draft.dayOfWeek}
                          onChange={(e) =>
                            setDraft((d) => ({ ...d, dayOfWeek: e.target.value }))
                          }
                          className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2 px-1">
                        <input
                          value={draft.book}
                          onChange={(e) =>
                            setDraft((d) => ({ ...d, book: e.target.value }))
                          }
                          className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2 px-1">
                        <div className="flex gap-1.5">
                          <input
                            value={draft.section}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, section: e.target.value }))
                            }
                            className="flex-1 rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-2 py-1 text-xs"
                          />
                          <select
                            value={draft.kind}
                            onChange={(e) =>
                              setDraft((d) => ({
                                ...d,
                                kind: e.target.value as EntryKind,
                              }))
                            }
                            className="rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-1.5 py-1 text-xs"
                          >
                            <option value="reading">Reading</option>
                            <option value="study">Study</option>
                            <option value="open">Open Day</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#786B5B]">
                        {draft.kind === "study"
                          ? "60+"
                          : draft.kind !== "reading"
                            ? "—"
                            : draftReadingTimeMin !== null
                              ? draftReadingTimeMin
                              : "—"}
                      </td>
                      <td className="py-2 pl-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => commitEdit(entry.id)}
                          className="mr-2 cursor-pointer rounded-sm bg-[#8C3227] px-2.5 py-1 text-xs font-medium text-[#FBF9F5]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="cursor-pointer text-xs text-[#6D6052]"
                        >
                          Cancel
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 px-2 text-xs text-[#5C5145]">
                        {entry.dayOfWeek}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-[#5C5145]">
                        {entry.book || "—"}
                      </td>
                      <td className="py-2.5 px-2">
                        <button
                          type="button"
                          onClick={() => onOpenEntry(entry.id)}
                          className={`cursor-pointer text-left text-sm transition-colors hover:text-[#8C3227] ${
                            entry.completed
                              ? "text-[#786B5B] line-through decoration-[#B4A58E]"
                              : entry.kind === "study" || entry.kind === "open"
                                ? "italic text-[#5C5145]"
                                : "font-medium text-[#1F1A15]"
                          }`}
                        >
                          {entry.kind === "open" ? (
                            "Open Day"
                          ) : (
                            entry.section || (
                              <span className="italic text-[#9C8E7C]">
                                Open Day
                              </span>
                            )
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-2 text-right font-[family-name:var(--font-mono)] text-xs tabular-nums text-[#786B5B]">
                        {entry.kind === "study"
                          ? "60+"
                          : (entry.readingTimeMin ?? "—")}
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 text-[#786B5B]">
                          <button
                            type="button"
                            onClick={() => startEdit(entry)}
                            aria-label={`Edit ${entry.section || entry.id}`}
                            className="cursor-pointer rounded-sm p-1 hover:bg-[#EAE2D2] hover:text-[#1F1A15]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveEntry(entry.id, "up")}
                            aria-label="Move up"
                            className="cursor-pointer rounded-sm p-1 hover:bg-[#EAE2D2] hover:text-[#1F1A15]"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveEntry(entry.id, "down")}
                            aria-label="Move down"
                            className="cursor-pointer rounded-sm p-1 hover:bg-[#EAE2D2] hover:text-[#1F1A15]"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label={`Delete ${entry.section || entry.id}`}
                            className="cursor-pointer rounded-sm p-1 hover:bg-[#EAE2D2] hover:text-[#8C3227]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-12 text-center text-sm italic text-[#786B5B]"
                >
                  No reading plan entries match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
