import * as XLSX from "xlsx";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { WorksheetData, WordDocumentData } from "../types";

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke late: Safari needs the URL alive until the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function safeName(name: string): string {
  const cleaned = (name || "document")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || "document").slice(0, 80);
}

/** Numbers stay numbers in Excel so SUM() and AutoCount-style imports work. */
function coerce(value: string): string | number {
  if (typeof value !== "string") return value as any;
  const trimmed = value.trim().replace(/^RM\s*/i, "").replace(/,/g, "");
  if (!trimmed) return "";
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return value;
}

export function exportXlsx(sheet: WorksheetData, fileName: string): void {
  const aoa: (string | number)[][] = [
    sheet.headers.map((h) => h ?? ""),
    ...sheet.rows.map((row) =>
      sheet.headers.map((_, i) => coerce(row[i] ?? ""))
    ),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = sheet.headers.map((h, i) => {
    const longest = Math.max(
      String(h || "").length,
      ...sheet.rows.map((r) => String(r[i] ?? "").length)
    );
    return { wch: Math.min(60, Math.max(12, longest + 2)) };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (sheet.sheetName || "Sheet1").slice(0, 28));
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  download(
    new Blob([out], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${safeName(fileName)}.xlsx`
  );
}

export function exportCsv(sheet: WorksheetData, fileName: string): void {
  const escape = (v: string) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    sheet.headers.map(escape).join(","),
    ...sheet.rows.map((r) => sheet.headers.map((_, i) => escape(r[i] ?? "")).join(",")),
  ];
  // BOM so Excel on Windows reads UTF-8 correctly.
  download(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), `${safeName(fileName)}.csv`);
}

export async function exportDocx(
  doc: WordDocumentData,
  table: WorksheetData,
  fileName: string
): Promise<void> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: doc.title || fileName,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
  ];

  for (const section of doc.sections || []) {
    if (section.heading) {
      children.push(
        new Paragraph({
          text: section.heading,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        })
      );
    }
    for (const p of section.paragraphs || []) {
      if (!p?.trim()) continue;
      children.push(
        new Paragraph({
          children: [new TextRun({ text: p, size: 22 })],
          spacing: { after: 100 },
        })
      );
    }
    for (const b of section.bullets || []) {
      if (!b?.trim()) continue;
      children.push(
        new Paragraph({
          children: [new TextRun({ text: b, size: 22 })],
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      );
    }
  }

  // Always append the structured table: for invoices and receipts this is the
  // part people actually need in Word.
  if (table.headers.length > 0) {
    children.push(
      new Paragraph({
        text: "Extracted Table",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 300, after: 100 },
      })
    );
    const cell = (text: string, bold = false) =>
      new TableCell({
        width: { size: 100 / table.headers.length, type: WidthType.PERCENTAGE },
        children: [
          new Paragraph({
            children: [new TextRun({ text: text ?? "", bold, size: 20 })],
            alignment: AlignmentType.LEFT,
          }),
        ],
      });
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            tableHeader: true,
            children: table.headers.map((h) => cell(h, true)),
          }),
          ...table.rows.map(
            (row) =>
              new TableRow({
                children: table.headers.map((_, i) => cell(row[i] ?? "")),
              })
          ),
        ],
      })
    );
  }

  const docx = new Document({
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(docx);
  download(
    blob,
    `${safeName(fileName)}.docx`
  );
}
