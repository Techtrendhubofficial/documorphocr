import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  Table2,
  Trash2,
} from "lucide-react";
import type { OcrResult, WorksheetData } from "../types";
import { exportCsv, exportDocx, exportXlsx } from "../lib/exporters";

interface Props {
  result: OcrResult;
  sheet: WorksheetData;
  onSheetChange: (sheet: WorksheetData) => void;
  onReset: () => void;
}

export function ResultPanel({ result, sheet, onSheetChange, onReset }: Props) {
  const [showRaw, setShowRaw] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const cellCount = useMemo(
    () => sheet.headers.length * sheet.rows.length,
    [sheet]
  );

  const setCell = (rowIndex: number, colIndex: number, value: string) => {
    const rows = sheet.rows.map((r) => [...r]);
    rows[rowIndex][colIndex] = value;
    onSheetChange({ ...sheet, rows });
  };

  const setHeader = (colIndex: number, value: string) => {
    const headers = [...sheet.headers];
    headers[colIndex] = value;
    onSheetChange({ ...sheet, headers });
  };

  const addRow = () =>
    onSheetChange({
      ...sheet,
      rows: [...sheet.rows, sheet.headers.map(() => "")],
    });

  const removeRow = (index: number) =>
    onSheetChange({ ...sheet, rows: sheet.rows.filter((_, i) => i !== index) });

  const run = async (key: string, fn: () => void | Promise<void>) => {
    setBusy(key);
    setNotice(null);
    try {
      await fn();
    } catch (err: any) {
      setNotice(err?.message || "Export failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const baseName = result.title || result.fileName.replace(/\.[^.]+$/, "");

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-900">{baseName}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {result.pageCount} page{result.pageCount > 1 ? "s" : ""} · {sheet.rows.length} rows ·{" "}
            {cellCount} cells
            {result.failedPages.length > 0 && (
              <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-amber-800">
                page {result.failedPages.join(", ")} failed
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          New file
        </button>
      </div>

      {/* Export bar: exactly three formats, nothing else. */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => run("xlsx", () => exportXlsx(sheet, baseName))}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <FileSpreadsheet className="h-4 w-4" />
          {busy === "xlsx" ? "Building…" : "Download Excel (.xlsx)"}
        </button>
        <button
          type="button"
          onClick={() => run("docx", () => exportDocx(result.wordDocument, sheet, baseName))}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <FileText className="h-4 w-4" />
          {busy === "docx" ? "Building…" : "Download Word (.docx)"}
        </button>
        <button
          type="button"
          onClick={() => run("csv", () => exportCsv(sheet, baseName))}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          Download CSV
        </button>
      </div>

      {notice && (
        <p className="mb-4 rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{notice}</p>
      )}

      {/* Editable grid */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <Table2 className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-700">{sheet.sheetName}</span>
          <span className="ml-auto text-xs text-slate-400">Tap any cell to fix a value</span>
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-slate-100">
              <tr>
                <th className="w-8 border-b border-slate-200" />
                {sheet.headers.map((h, i) => (
                  <th key={i} className="border-b border-slate-200 p-0 text-left">
                    <input
                      className="cell-input font-semibold text-slate-700"
                      value={h}
                      onChange={(e) => setHeader(i, e.target.value)}
                    />
                  </th>
                ))}
                <th className="w-8 border-b border-slate-200" />
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((row, r) => (
                <tr key={r} className={r % 2 ? "bg-slate-50/60" : "bg-white"}>
                  <td className="w-8 border-b border-slate-100 text-center text-xs text-slate-400">
                    {r + 1}
                  </td>
                  {sheet.headers.map((_, c) => (
                    <td key={c} className="border-b border-slate-100 p-0">
                      <input
                        className="cell-input"
                        value={row[c] ?? ""}
                        onChange={(e) => setCell(r, c, e.target.value)}
                      />
                    </td>
                  ))}
                  <td className="w-8 border-b border-slate-100 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(r)}
                      className="rounded p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete row ${r + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 bg-slate-50 px-3 py-2">
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Add row
          </button>
        </div>
      </div>

      {/* Raw text, collapsed by default */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setShowRaw((v) => !v)}
          className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium text-slate-700"
        >
          <ChevronDown
            className={`h-4 w-4 transition ${showRaw ? "rotate-180" : ""}`}
          />
          Extracted raw text
        </button>
        {showRaw && (
          <pre className="max-h-72 overflow-auto border-t border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-700">
            {result.rawText || "No plain text was returned for this document."}
          </pre>
        )}
      </div>
    </div>
  );
}
