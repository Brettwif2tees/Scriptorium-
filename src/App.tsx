import { useEffect, useMemo, useState } from "react";
import { INITIAL_PLAN_ENTRIES } from "./data/initialPlan";
import type {
  AppPreferences,
  NavTab,
  PlanEntry,
  StudyNote,
} from "./types/plan";
import { findTodayEntry, getSuggestedPlanYear } from "./lib/calendar";
import { TopBar } from "./components/TopBar";
import { ReadingDesk } from "./components/ReadingDesk";
import { PlanEditor } from "./components/PlanEditor";
import { ImportDrawer } from "./components/ImportDrawer";
import { LEB_URL, LOGOS_URL } from "./lib/scriptureStore";
import {
  calculateReadingTimeMin,
  getCachedWordCounts,
  loadWordCounts,
  recalculateEntriesReadingTime,
} from "./lib/readingTime";

const STORAGE_KEYS = {
  entries: "scriptorium_plan_entries_v2",
  notes: "scriptorium_study_notes_v1",
  preferences: "scriptorium_preferences_v2",
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("today");

  const [entries, setEntries] = useState<PlanEntry[]>(() => {
    const loaded = loadJson<Array<Omit<PlanEntry, "kind"> & { kind: string }>>(
      STORAGE_KEYS.entries,
      INITIAL_PLAN_ENTRIES
    );
    return loaded
      .filter((e) => !e.id.startsWith("w53-"))
      .map((e) => {
        if (e.kind === "buffer" || e.kind === "empty" || e.kind === "open") {
          const cleanSection = e.section.trim();
          return {
            ...e,
            kind: "open" as const,
            section:
              !cleanSection || cleanSection.toLowerCase() === "buffer"
                ? "Open Day"
                : cleanSection,
          };
        }
        return e as PlanEntry;
      });
  });
  const [notes, setNotes] = useState<Record<string, StudyNote>>(() =>
    loadJson(STORAGE_KEYS.notes, {})
  );
  const [preferences, setPreferences] = useState<AppPreferences>(() => {
    const loaded = loadJson<Partial<AppPreferences>>(STORAGE_KEYS.preferences, {});
    return {
      planYear: Math.max(2027, loaded.planYear ?? getSuggestedPlanYear()),
      fontSize: loaded.fontSize ?? "md",
      showVerseNumbers: loaded.showVerseNumbers ?? true,
      showChapterNumbers: loaded.showChapterNumbers ?? true,
      theme: loaded.theme ?? "system",
    };
  });

  useEffect(() => saveJson(STORAGE_KEYS.entries, entries), [entries]);
  useEffect(() => saveJson(STORAGE_KEYS.notes, notes), [notes]);
  useEffect(
    () => saveJson(STORAGE_KEYS.preferences, preferences),
    [preferences]
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const isDark =
        preferences.theme === "dark" ||
        (preferences.theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.style.colorScheme = isDark ? "dark" : "light";
    };
    apply();
    if (preferences.theme === "system") {
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [preferences.theme]);

  useEffect(() => {
    let cancelled = false;
    loadWordCounts().then((wc) => {
      if (cancelled || Object.keys(wc).length === 0) return;
      setEntries((prev) => {
        const { entries: recalculated, changed } =
          recalculateEntriesReadingTime(prev, wc);
        return changed ? recalculated : prev;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const todayInfo = useMemo(
    () => findTodayEntry(entries, preferences.planYear),
    [entries, preferences.planYear]
  );

  const [activeEntryId, setActiveEntryId] = useState<string>(
    () => todayInfo.entryId || entries[0]?.id || ""
  );

  const activeIndex = useMemo(() => {
    const idx = entries.findIndex((e) => e.id === activeEntryId);
    return idx >= 0 ? idx : 0;
  }, [entries, activeEntryId]);

  const activeEntry = entries[activeIndex] ?? INITIAL_PLAN_ENTRIES[0];

  const [libraryVersion, setLibraryVersion] = useState(0);
  const bumpLibrary = () => setLibraryVersion((v) => v + 1);

  const [importDrawer, setImportDrawer] = useState<{
    open: boolean;
    book?: string;
    chapter?: number;
  }>({ open: false });

  const handleToggleComplete = (id: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e))
    );
  };

  const handleUpdateEntry = (id: string, patch: Partial<PlanEntry>) => {
    const refChanged =
      patch.book !== undefined ||
      patch.section !== undefined ||
      patch.kind !== undefined;
    const cachedWc = getCachedWordCounts();

    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        const merged: PlanEntry = { ...e, ...patch };
        if (refChanged) {
          if (merged.kind !== "reading") {
            merged.readingTimeMin = null;
          } else if (cachedWc) {
            merged.readingTimeMin = calculateReadingTimeMin(
              merged.book,
              merged.section,
              merged.kind,
              cachedWc
            );
          }
        }
        return merged;
      })
    );

    if (refChanged && !cachedWc) {
      loadWordCounts().then((wc) => {
        if (Object.keys(wc).length === 0) return;
        setEntries((prev) =>
          prev.map((e) => {
            if (e.id !== id) return e;
            return {
              ...e,
              readingTimeMin: calculateReadingTimeMin(
                e.book,
                e.section,
                e.kind,
                wc
              ),
            };
          })
        );
      });
    }
  };

  const handleAddEntry = () => {
    const last = entries[entries.length - 1];
    const nextSlot = last && last.daySlot < 5 ? last.daySlot + 1 : 0;
    const weekNumber = last
      ? last.daySlot >= 5
        ? last.weekNumber + 1
        : last.weekNumber
      : 1;
    const dayLabels = ["Mon", "Tue", "Wed", "Thur", "Fri", "Sat/Sun"];
    const newEntry: PlanEntry = {
      id: `custom-${Date.now()}`,
      weekNumber,
      sheetWeekLabel: String(weekNumber),
      dayOfWeek: dayLabels[nextSlot],
      daySlot: nextSlot,
      book: last?.book || "",
      section: "",
      readingTimeMin: null,
      kind: "reading",
      completed: false,
      note: "",
    };
    setEntries((prev) => [...prev, newEntry]);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((e) => e.id !== id);
    });
  };

  const handleMoveEntry = (id: string, direction: "up" | "down") => {
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === id);
      if (idx < 0) return prev;
      const target = direction === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const a = copy[idx];
      const b = copy[target];
      copy[idx] = {
        ...b,
        weekNumber: a.weekNumber,
        daySlot: a.daySlot,
        dayOfWeek: a.dayOfWeek,
      };
      copy[target] = {
        ...a,
        weekNumber: b.weekNumber,
        daySlot: b.daySlot,
        dayOfWeek: b.dayOfWeek,
      };
      return copy;
    });
  };

  const handleUpdateNote = (id: string, patch: Partial<StudyNote>) => {
    setNotes((prev) => {
      const existing = prev[id] ?? { observe: "", interpret: "", apply: "" };
      return {
        ...prev,
        [id]: {
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleResetPlan = () => {
    setEntries(INITIAL_PLAN_ENTRIES);
    setActiveEntryId(INITIAL_PLAN_ENTRIES[0].id);
  };

  const handleUpdatePreferences = (patch: Partial<AppPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        activeTab={activeTab}
        preferences={preferences}
        onSelectTab={setActiveTab}
        onUpdatePreferences={handleUpdatePreferences}
        onOpenImport={() => setImportDrawer({ open: true })}
      />

      <main className="flex-1">
        {activeTab === "today" && activeEntry && (
          <ReadingDesk
            entries={entries}
            activeEntry={activeEntry}
            activeIndex={activeIndex}
            todayEntryId={todayInfo.entryId}
            todayStatus={todayInfo.status}
            preferences={preferences}
            notes={notes}
            libraryVersion={libraryVersion}
            onSelectEntry={(id) => setActiveEntryId(id)}
            onJumpToday={() => setActiveEntryId(todayInfo.entryId)}
            onToggleComplete={handleToggleComplete}
            onUpdateEntry={handleUpdateEntry}
            onUpdateNote={handleUpdateNote}
            onUpdatePreferences={handleUpdatePreferences}
            onOpenImport={(book, chapter) =>
              setImportDrawer({ open: true, book, chapter })
            }
          />
        )}

        {activeTab === "plan" && (
          <PlanEditor
            entries={entries}
            planYear={preferences.planYear}
            todayEntryId={todayInfo.entryId}
            onChangePlanYear={(year) =>
              handleUpdatePreferences({ planYear: year })
            }
            onOpenEntry={(id) => {
              setActiveEntryId(id);
              setActiveTab("today");
            }}
            onToggleComplete={handleToggleComplete}
            onUpdateEntry={handleUpdateEntry}
            onAddEntry={handleAddEntry}
            onDeleteEntry={handleDeleteEntry}
            onMoveEntry={handleMoveEntry}
            onReplaceEntries={(next) => {
              const cachedWc = getCachedWordCounts();
              if (cachedWc) {
                const { entries: recalculated } = recalculateEntriesReadingTime(
                  next,
                  cachedWc
                );
                setEntries(recalculated);
                if (recalculated[0]) setActiveEntryId(recalculated[0].id);
              } else {
                setEntries(next);
                if (next[0]) setActiveEntryId(next[0].id);
                loadWordCounts().then((wc) => {
                  if (Object.keys(wc).length === 0) return;
                  setEntries((prev) => recalculateEntriesReadingTime(prev, wc).entries);
                });
              }
            }}
            onResetPlan={handleResetPlan}
          />
        )}

      </main>

      <footer className="mt-16 border-t border-[#DDD3C1] pt-6 pb-[calc(1.5rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom)))]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#786B5B] sm:px-8">
          <span>
            Scriptorium · Inductive Bible in a Year · Anchored to the first Monday of{" "}
            {preferences.planYear}
          </span>
          <span>
            <a
              href={LEB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#1F1A15]"
            >
              LEB
            </a>{" "}
            © 2012{" "}
            <a
              href={LOGOS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#1F1A15]"
            >
              Logos Bible Software
            </a>{" "}
            · WEB Apocrypha (Public Domain)
          </span>
        </div>
      </footer>

      <ImportDrawer
        open={importDrawer.open}
        defaultBook={importDrawer.book}
        defaultChapter={importDrawer.chapter}
        onClose={() => setImportDrawer({ open: false })}
        onImported={bumpLibrary}
      />
    </div>
  );
}
