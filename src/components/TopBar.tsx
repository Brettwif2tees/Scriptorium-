import { useEffect, useRef, useState } from "react";
import { Monitor, Moon, SlidersHorizontal, Sun } from "lucide-react";
import type {
  AppPreferences,
  NavTab,
  ReaderFontSize,
  ThemeMode,
} from "../types/plan";
import { ScriptoriumMark } from "./ScriptoriumMark";

interface TopBarProps {
  activeTab: NavTab;
  preferences: AppPreferences;
  onSelectTab: (tab: NavTab) => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onOpenImport: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: "today", label: "Today" },
  { id: "plan", label: "Plan" },
];

export function TopBar({
  activeTab,
  preferences,
  onSelectTab,
  onUpdatePreferences,
  onOpenImport,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD3C1] bg-[#F7F3EA]/95 backdrop-blur-sm pt-[var(--safe-area-inset-top,env(safe-area-inset-top))] pl-[var(--safe-area-inset-left,env(safe-area-inset-left))] pr-[var(--safe-area-inset-right,env(safe-area-inset-right))]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:gap-8 sm:px-8">
        {/* Zone 1: Emblem + wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("today")}
          className="inline-flex cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1A15] transition-colors hover:text-[#8C3227] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C3227]"
        >
          <ScriptoriumMark className="h-8 w-8 shrink-0" />
          <span>Scriptorium</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 sm:gap-8 text-sm"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative cursor-pointer py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C3227] ${
                  isActive
                    ? "text-[#1F1A15] font-medium"
                    : "text-[#6D6052] hover:text-[#1F1A15]"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[21px] h-[1.5px] bg-[#8C3227] transition-opacity duration-200 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Reading display dropdown & Import File action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Display settings"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3227] ${
                menuOpen
                  ? "border-[#8C3227] bg-[#EFE9DC] text-[#8C3227]"
                  : "border-[#C9BDA8] bg-transparent text-[#5C5145] hover:bg-[#EFE9DC] hover:text-[#1F1A15]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Reading display settings"
                className="absolute right-0 mt-2 w-64 rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] p-4 shadow-md text-xs text-[#1F1A15] space-y-4"
              >
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-center justify-between gap-3 select-none">
                    <span className="text-[#3F362D]">Chapter numbers</span>
                    <input
                      type="checkbox"
                      checked={preferences.showChapterNumbers}
                      onChange={(e) =>
                        onUpdatePreferences({
                          showChapterNumbers: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 cursor-pointer accent-[#8C3227]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 select-none">
                    <span className="text-[#3F362D]">Verse numbers</span>
                    <input
                      type="checkbox"
                      checked={preferences.showVerseNumbers}
                      onChange={(e) =>
                        onUpdatePreferences({
                          showVerseNumbers: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 cursor-pointer accent-[#8C3227]"
                    />
                  </label>
                </div>

                <div className="border-t border-[#DDD3C1] pt-3 space-y-2">
                  <span className="block text-[#5C5145]">Text size</span>
                  <div className="grid grid-cols-3 rounded-sm bg-[#EFE9DC] p-0.5">
                    {(["sm", "md", "lg"] as ReaderFontSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onUpdatePreferences({ fontSize: sz })}
                        className={`cursor-pointer rounded-sm py-1 font-[family-name:var(--font-mono)] text-[11px] uppercase transition-colors ${
                          preferences.fontSize === sz
                            ? "bg-[#FBF9F5] text-[#1F1A15] shadow-sm"
                            : "text-[#6D6052] hover:text-[#1F1A15]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#DDD3C1] pt-3 space-y-2">
                  <span className="block text-[#5C5145]">Theme</span>
                  <div className="grid grid-cols-3 rounded-sm bg-[#EFE9DC] p-0.5">
                    {(
                      [
                        { id: "light", label: "Light", Icon: Sun },
                        { id: "dark", label: "Dark", Icon: Moon },
                        { id: "system", label: "System", Icon: Monitor },
                      ] as Array<{
                        id: ThemeMode;
                        label: string;
                        Icon: typeof Sun;
                      }>
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdatePreferences({ theme: id })}
                        className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-sm py-1.5 text-[11px] transition-colors ${
                          preferences.theme === id
                            ? "bg-[#FBF9F5] text-[#1F1A15] font-medium shadow-sm"
                            : "text-[#6D6052] hover:text-[#1F1A15]"
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenImport}
            className="hidden sm:inline-flex cursor-pointer whitespace-nowrap shrink-0 rounded-sm bg-[#8C3227] px-4 py-2 font-[family-name:var(--font-serif)] text-xs font-medium tracking-wide text-[#FBF9F5] transition-colors hover:bg-[#70261D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3227]"
          >
            Import File
          </button>
        </div>
      </div>
    </header>
  );
}
