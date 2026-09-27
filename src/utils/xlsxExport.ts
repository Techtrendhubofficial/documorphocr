import * as XLSX from "xlsx";
import { WorksheetData } from "../types";

export function exportToXLSX(data: WorksheetData, filename = "worksheet.xlsx") {
  const sheetData: string[][] = [];

  if (data.headers && data.headers.length > 0) {
    sheetData.push(data.headers);
  }

  if (data.rows && data.rows.length > 0) {
    sheetData.push(...data.rows);
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Auto-fit column widths with ample padding for clean readability
  const colWidths = sheetData[0]?.map((_, colIdx) => {
    let maxLen = 14;
    sheetData.forEach((row) => {
      const cellVal = String(row[colIdx] || "");
      // Account for wider characters or symbols
      const len = cellVal.length;
      if (len > maxLen) {
        maxLen = Math.min(len + 4, 60);
      }
    });
    return { wch: Math.max(maxLen, 16) };
  });

  if (colWidths) {
    ws["!cols"] = colWidths;
  }

  // Freeze top header row so it stays visible while scrolling in Excel
  ws["!freeze"] = {
    xSplit: 0,
    ySplit: 1,
    topLeftCell: "A2",
    activePane: "bottomLeft",
    state: "frozen",
  };

  XLSX.utils.book_append_sheet(wb, ws, data.sheetName || "Sheet1");
  XLSX.writeFile(wb, filename);
}

export function exportToCSV(data: WorksheetData, filename = "worksheet.csv") {
  const sheetData: string[][] = [];
  if (data.headers && data.headers.length > 0) {
    sheetData.push(data.headers);
  }
  if (data.rows && data.rows.length > 0) {
    sheetData.push(...data.rows);
  }

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  const csvOutput = XLSX.utils.sheet_to_csv(ws);

  const blob = new Blob([csvOutput], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function copyTableAsTsv(data: WorksheetData): boolean {
  const sheetData: string[][] = [];
  if (data.headers && data.headers.length > 0) {
    sheetData.push(data.headers);
  }
  if (data.rows && data.rows.length > 0) {
    sheetData.push(...data.rows);
  }

  const tsv = sheetData.map((row) => row.join("\t")).join("\n");
  navigator.clipboard.writeText(tsv);
  return true;
}
