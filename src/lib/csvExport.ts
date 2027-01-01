import type { PlanEntry } from "../types/plan";

function csvEscape(val: string | number | null | boolean): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportPlanToCsv(entries: PlanEntry[], planYear: number): void {
  const header = [
    "Week",
    "Day",
    "Book",
    "Section",
    "Reading Time (min)",
    "Type",
    "Completed",
    "Note",
  ].join(",");

  const lines = entries.map((e) =>
    [
      e.weekNumber,
      e.dayOfWeek,
      e.book,
      e.kind === "open" && !e.section.trim() ? "Open Day" : e.section,
      e.kind === "study" ? "60+" : (e.readingTimeMin ?? ""),
      e.kind,
      e.completed ? "Yes" : "No",
      e.note ?? "",
    ]
      .map(csvEscape)
      .join(",")
  );

  const csv = [header, ...lines].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scriptorium-bible-plan-${planYear}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsbTemplateJson(): void {
  const template = {
    translation: "CSB",
    Genesis: {
      "1": {
        "1": "Paste verse 1 text from your licensed local CSB copy here.",
        "2": "Paste verse 2 text here.",
      },
    },
  };
  const blob = new Blob([JSON.stringify(template, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "csb-local-template.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseCsvRow(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === "," && !inQ) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const DAY_SLOTS: Record<string, number> = {
  mon: 0,
  monday: 0,
  tue: 1,
  tues: 1,
  tuesday: 1,
  wed: 2,
  wednesday: 2,
  thur: 3,
  thu: 3,
  thurs: 3,
  thursday: 3,
  fri: 4,
  friday: 4,
  "sat/sun": 5,
  weekend: 5,
  sat: 5,
  sun: 5,
};

export function importPlanFromCsv(raw: string): PlanEntry[] {
  const lines = raw.split(/\r\n|\n|\r/);
  const entries: PlanEntry[] = [];
  let curWeek = 0;
  let curWeekLabel = "1";
  let curBook = "";
  let slotInWeek = 0;
  let headerSeen = false;

  for (let i = 0; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]).map((c) => c.trim());
    if (!headerSeen) {
      if (/^week$/i.test(cols[0]) && /day/i.test(cols[1])) {
        headerSeen = true;
      }
      continue;
    }

    const [wRaw, dRaw, bRaw, sRaw, tRaw, typeCol, compCol, noteCol] = cols;
    if (!dRaw && !sRaw && !bRaw) continue;

    if (wRaw) {
      curWeekLabel = wRaw;
      if (/^mon/i.test(dRaw) || curWeek === 0) {
        curWeek++;
        slotInWeek = 0;
      }
    }
    if (bRaw) curBook = bRaw;
    if (!dRaw) continue;

    const cleanSection = (sRaw || "").replace(/\u202f|\u2060|\u00a0/g, " ").trim();
    const upperSection = cleanSection.toUpperCase();
    const lowerType = (typeCol || "").toLowerCase();
    const isStudy = upperSection === "STUDY" || lowerType === "study";
    const isOpen =
      !cleanSection ||
      upperSection === "BUFFER" ||
      upperSection === "OPEN DAY" ||
      upperSection === "OPEN" ||
      lowerType === "buffer" ||
      lowerType === "empty" ||
      lowerType === "open";
    const parsedTime = tRaw ? parseInt(tRaw, 10) : null;
    const slot = DAY_SLOTS[dRaw.toLowerCase()] ?? Math.min(5, slotInWeek);

    entries.push({
      id: `w${curWeek}-${slot}-${entries.length}`,
      weekNumber: Math.max(1, curWeek),
      sheetWeekLabel: curWeekLabel,
      dayOfWeek: dRaw,
      daySlot: slot,
      book: curBook,
      section:
        isOpen && (!cleanSection || upperSection === "BUFFER")
          ? "Open Day"
          : cleanSection,
      readingTimeMin:
        !isStudy && !isOpen && parsedTime && !Number.isNaN(parsedTime)
          ? parsedTime
          : null,
      kind: isStudy ? "study" : isOpen ? "open" : "reading",
      completed: /^yes|true|1$/i.test(compCol || ""),
      note: noteCol || "",
    });
    slotInWeek++;
  }

  return entries;
}
