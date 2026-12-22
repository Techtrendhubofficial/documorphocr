import React, { useCallback, useRef, useState } from "react";
import { FileText, Image as ImageIcon, Loader2, Upload, X } from "lucide-react";

interface Props {
  onStart: (files: File[]) => void;
  busy: boolean;
  error: string | null;
  trialLeft: number;
  unlocked: boolean;
  onNeedUnlock: () => void;
}

export function UploadPanel({ onStart, busy, error, trialLeft, unlocked, onNeedUnlock }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  const blocked = !unlocked && trialLeft <= 0;

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming) return;
    const accepted = Array.from(incoming).filter(
      (f) => f.type.startsWith("image/") || f.type === "application/pdf" || /\.pdf$/i.test(f.name)
    );
    setFiles((prev) => [...prev, ...accepted].slice(0, 30));
  }, []);

  const pick = () => {
    if (blocked) {
      onNeedUnlock();
      return;
    }
    inputRef.current?.click();
  };

  const start = () => {
    if (blocked) {
      onNeedUnlock();
      return;
    }
    if (files.length) onStart(files);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={pick}
        className={[
          "cursor-pointer rounded-2xl border-2 border-dashed bg-white p-10 text-center transition",
          dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-300 hover:border-indigo-400",
        ].join(" ")}
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
          <Upload className="h-6 w-6 text-indigo-600" />
        </div>
        <p className="text-base font-semibold text-slate-900">Drop a photo, screenshot or PDF</p>
        <p className="mt-1 text-sm text-slate-500">
          JPG / PNG / HEIC preview · multi-page PDF supported · max 30 pages per run
        </p>
        <button
          type="button"
          className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Choose files
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple
          accept="image/*,application/pdf"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              {f.type === "application/pdf" ? (
                <FileText className="h-4 w-4 shrink-0 text-rose-500" />
              ) : (
                <ImageIcon className="h-4 w-4 shrink-0 text-sky-500" />
              )}
              <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{f.name}</span>
              <span className="shrink-0 text-xs text-slate-400">
                {(f.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFiles((prev) => prev.filter((_, idx) => idx !== i));
                }}
                className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {busy ? "Working…" : `Convert ${files.length} file${files.length > 1 ? "s" : ""} to Excel`}
        </button>
      )}

      {blocked && (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your free runs are used up. Unlock DocuMorph to keep converting.
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      )}

      <p className="mt-6 text-center text-xs text-slate-400">
        Files are processed to extract text only. Nothing is stored after the conversion.
      </p>
    </div>
  );
}
