import type { PlanEntry } from "../types/plan";

/**
 * Returns the Date (local midnight) of the 1st Monday of the given year.
 * e.g. 2025 -> Jan 6, 2025; 2026 -> Jan 5, 2026; 2027 -> Jan 4, 2027.
 */
export function getFirstMondayOfYear(year: number): Date {
  const jan1 = new Date(year, 0, 1);
  const day = jan1.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const offsetToMonday = day === 1 ? 0 : (8 - day) % 7;
  return new Date(year, 0, 1 + offsetToMonday);
}

/**
 * Computes the calendar Date (or Saturday-Sunday range) for a reading plan slot.
 */
export function getSlotDateRange(
  year: number,
  weekNumber: number,
  daySlot: number
): { start: Date; end: Date; isWeekend: boolean } {
  const firstMonday = getFirstMondayOfYear(year);
  const safeWeek = Math.max(1, weekNumber);
  const safeSlot = Math.max(0, Math.min(5, daySlot));

  const start = new Date(
    firstMonday.getFullYear(),
    firstMonday.getMonth(),
    firstMonday.getDate() + (safeWeek - 1) * 7 + safeSlot
  );
  const isWeekend = safeSlot === 5;
  const end = isWeekend
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
    : start;

  return { start, end, isWeekend };
}

export function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatFullDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatSlotDateLabel(
  year: number,
  weekNumber: number,
  daySlot: number
): string {
  const { start, end, isWeekend } = getSlotDateRange(year, weekNumber, daySlot);
  if (!isWeekend) {
    return formatShortDate(start);
  }
  const sameMonth = start.getMonth() === end.getMonth();
  if (sameMonth) {
    const month = start.toLocaleDateString("en-US", { month: "short" });
    return `${month} ${start.getDate()}–${end.getDate()}`;
  }
  return `${formatShortDate(start)}–${formatShortDate(end)}`;
}

export function formatSlotLongDateLabel(
  year: number,
  weekNumber: number,
  daySlot: number
): string {
  const { start, end, isWeekend } = getSlotDateRange(year, weekNumber, daySlot);
  if (!isWeekend) {
    return formatFullDate(start);
  }
  const sat = start.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });
  const sun = end.toLocaleDateString("en-US", {
    month: start.getMonth() === end.getMonth() ? undefined : "long",
    day: "numeric",
    year: "numeric",
  });
  return `Sat–Sun, ${sat}–${sun}`;
}

/**
 * Returns the PlanEntry id that corresponds to today's calendar date for the selected year,
 * plus whether today is before the start, inside the plan, or past the end.
 */
export function findTodayEntry(
  entries: PlanEntry[],
  year: number,
  now: Date = new Date()
): { entryId: string; status: "active" | "upcoming" | "finished" } {
  if (entries.length === 0) {
    return { entryId: "", status: "upcoming" };
  }

  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstMonday = getFirstMondayOfYear(year);
  const diffDays = Math.floor(
    (todayMidnight.getTime() - firstMonday.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return { entryId: entries[0].id, status: "upcoming" };
  }

  const weekNum = Math.floor(diffDays / 7) + 1;
  const dayOfWeekIdx = diffDays % 7; // 0=Mon .. 5=Sat, 6=Sun
  const daySlot = Math.min(5, dayOfWeekIdx);

  const exact = entries.find(
    (e) => e.weekNumber === weekNum && e.daySlot === daySlot
  );
  if (exact) {
    return { entryId: exact.id, status: "active" };
  }

  const maxWeek = entries.reduce((m, e) => Math.max(m, e.weekNumber), 1);
  if (weekNum > maxWeek) {
    return { entryId: entries[entries.length - 1].id, status: "finished" };
  }

  const fallbackInWeek = entries.find((e) => e.weekNumber === weekNum);
  return {
    entryId: fallbackInWeek ? fallbackInWeek.id : entries[0].id,
    status: "active",
  };
}

export function getSuggestedPlanYear(now: Date = new Date()): number {
  const thisYear = now.getFullYear();
  const nextYearFirstMonday = getFirstMondayOfYear(thisYear + 1);
  const daysUntilNextStart = Math.floor(
    (nextYearFirstMonday.getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  // If we're in late December within a week of next year's 1st Monday, default to current year
  // so users can inspect or switch between years effortlessly.
  if (daysUntilNextStart <= 5 && daysUntilNextStart >= 0) {
    return Math.max(2027, thisYear + 1);
  }
  return Math.max(2027, thisYear);
}
