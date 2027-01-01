import { useEffect, useRef, useState } from "react";
import { Upload, X, Download, Check, AlertCircle } from "lucide-react";
import { BIBLE_BOOKS } from "../lib/books";
import { parseBibleFile, parseManualPassage } from "../lib/scriptureParser";
import { saveChaptersBatch } from "../lib/scriptureStore";
import { downloadCsbTemplateJson } from "../lib/csvExport";
import { CSB_COPYRIGHT_NOTICE } from "../data/initialPlan";

interface ImportDrawerProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  defaultBook?: string;
  defaultChapter?: number;
}

export function ImportDrawer({
  open,
  onClose,
  onImported,
  defaultBook = "Genesis",
  defaultChapter = 1,
}: ImportDrawerProps) {
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  // Manual paste state
  const [book, setBook] = useState(defaultBook);
  const [chapter, setChapter] = useState(String(defaultChapter));
  const [startVerse, setStartVerse] = useState("1");
  const [rawText, setRawText] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBook(defaultBook);
    setChapter(String(defaultChapter));
  }, [defaultBook, defaultChapter, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const processFile = async (file: File) => {
    setBusy(true);
    setStatus(null);
    try {
      const content = await file.text();
      const parsed = parseBibleFile(file.name, content, "CSB");
      if (parsed.chapters.length === 0) {
        setStatus({
          kind: "error",
          message:
            parsed.warnings[0] ||
            "No verses were recognized in that file. Try JSON, CSV, TSV, OSIS/Zefania XML, or plain text (e.g. Genesis 1:1 ...).",
        });
        return;
      }
      const count = await saveChaptersBatch(parsed.chapters);
      setStatus({
        kind: "success",
        message: `Loaded ${parsed.verseCount.toLocaleString()} verses across ${count.toLocaleString()} chapters (${parsed.bookCount} books) via ${parsed.formatDetected}.`,
      });
      onImported();
    } catch (err) {
      setStatus({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Could not read or store the selected file.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveManual = async () => {
    const chNum = parseInt(chapter, 10);
    const vNum = parseInt(startVerse, 10) || 1;
    if (!book || Number.isNaN(chNum) || chNum < 1 || !rawText.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const parsed = parseManualPassage(book, chNum, rawText, vNum, "CSB");
      await saveChaptersBatch([parsed]);
      const vCount = Object.keys(parsed.verses).length;
      setStatus({
        kind: "success",
        message: `Saved ${vCount} verse${vCount === 1 ? "" : "s"} for ${parsed.book} ${parsed.chapter} locally.`,
      });
      setRawText("");
      onImported();
    } catch (err) {
      setStatus({
        kind: "error",
        message:
          err instanceof Error ? err.message : "Could not save passage.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import local CSB scripture"
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1A15]/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#C9BDA8] bg-[#F7F3EA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#DDD3C1] px-6 py-5">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#786B5B]">
              Local Browser Storage · Offline
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-medium text-[#1F1A15]">
              Import Local Scripture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import drawer"
            className="cursor-pointer rounded-sm p-2 text-[#6D6052] hover:bg-[#EFE9DC] hover:text-[#1F1A15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode selector */}
        <div className="border-b border-[#DDD3C1] px-6 py-3">
          <div className="inline-flex rounded-sm bg-[#EFE9DC] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("file");
                setStatus(null);
              }}
              className={`cursor-pointer whitespace-nowrap rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors ${
                mode === "file"
                  ? "bg-[#F7F3EA] text-[#1F1A15] shadow-sm"
                  : "text-[#6D6052] hover:text-[#1F1A15]"
              }`}
            >
              Upload file
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("paste");
                setStatus(null);
              }}
              className={`cursor-pointer whitespace-nowrap rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors ${
                mode === "paste"
                  ? "bg-[#F7F3EA] text-[#1F1A15] shadow-sm"
                  : "text-[#6D6052] hover:text-[#1F1A15]"
              }`}
            >
              Paste passage
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {status && (
            <div
              className={`flex items-start gap-2.5 rounded-sm border px-4 py-3 text-sm ${
                status.kind === "success"
                  ? "border-[#385842]/30 bg-[#385842]/8 text-[#1F1A15]"
                  : "border-[#8C3227]/35 bg-[#8C3227]/8 text-[#1F1A15]"
              }`}
            >
              {status.kind === "success" ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#385842]" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C3227]" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          {mode === "file" ? (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-[#5C5145]">
                Drop a local copy of your CSB Bible file. Everything is parsed directly in your browser and saved offline in IndexedDB — no text leaves your device.
              </p>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processFile(file);
                }}
                onClick={() => fileRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed px-6 py-10 text-center transition-colors ${
                  dragging
                    ? "border-[#8C3227] bg-[#EFE9DC]"
                    : "border-[#C9BDA8] bg-[#FBF9F5] hover:border-[#8C3227]/70 hover:bg-[#EFE9DC]/60"
                }`}
              >
                <Upload className="h-6 w-6 text-[#8C3227]" />
                <p className="mt-3 text-sm font-medium text-[#1F1A15]">
                  {busy ? "Importing scripture…" : "Choose a local file or drop it here"}
                </p>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-[#786B5B]">
                  .json · .csv · .tsv · .xml (OSIS/Zefania) · .txt
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,.csv,.tsv,.xml,.osis,.usfx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processFile(file);
                    e.target.value = "";
                  }}
                />
              </div>

              <div className="space-y-2 border-t border-[#DDD3C1] pt-5">
                <p className="text-xs font-medium text-[#1F1A15]">
                  Supported schemas
                </p>
                <ul className="space-y-1.5 text-xs leading-relaxed text-[#5C5145]">
                  <li>Nested JSON: {`{ "Genesis": { "1": { "1": "..." } } }`}</li>
                  <li>Book array JSON: {`[{ "name": "Genesis", "chapters": [[...]] }]`}</li>
                  <li>Flat verse JSON: {`[{ "book": "Genesis", "chapter": 1, "verse": 1, "text": "..." }]`}</li>
                  <li>CSV / TSV: Book, Chapter, Verse, Text</li>
                  <li>OSIS, Zefania, or plain text lines like Genesis 1:1 …</li>
                </ul>
                <button
                  type="button"
                  onClick={downloadCsbTemplateJson}
                  className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#8C3227] underline underline-offset-4 hover:text-[#70261D]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download JSON structure template
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#5C5145]">
                Paste a chapter or passage from your CSB Bible to store it locally for immediate reading.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#6D6052]">
                    Book
                  </label>
                  <select
                    value={book}
                    onChange={(e) => setBook(e.target.value)}
                    className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                  >
                    {BIBLE_BOOKS.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-[#6D6052]">
                      Chapter
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={chapter}
                      onChange={(e) => setChapter(e.target.value)}
                      className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-2.5 py-2 font-[family-name:var(--font-mono)] text-sm tabular-nums text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#6D6052]">
                      Start v.
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={startVerse}
                      onChange={(e) => setStartVerse(e.target.value)}
                      className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] px-2.5 py-2 font-[family-name:var(--font-mono)] text-sm tabular-nums text-[#1F1A15] focus:border-[#8C3227] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#6D6052]">
                  CSB Passage Text
                </label>
                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={10}
                  placeholder={"1 Paste verse one here...\n2 Paste verse two here..."}
                  className="w-full rounded-sm border border-[#C9BDA8] bg-[#FBF9F5] p-3 font-[family-name:var(--font-serif)] text-sm leading-relaxed text-[#1F1A15] placeholder:text-[#9C8E7C] focus:border-[#8C3227] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={busy || !rawText.trim()}
                onClick={handleSaveManual}
                className="w-full cursor-pointer rounded-sm bg-[#8C3227] px-4 py-2.5 text-sm font-medium text-[#FBF9F5] transition-colors hover:bg-[#70261D] disabled:opacity-45"
              >
                {busy ? "Saving…" : "Save chapter locally"}
              </button>
            </div>
          )}

          {/* Attribution colophon */}
          <p className="border-t border-[#DDD3C1] pt-5 text-[11px] leading-relaxed text-[#786B5B]">
            {CSB_COPYRIGHT_NOTICE}
          </p>
        </div>
      </div>
    </div>
  );
}
