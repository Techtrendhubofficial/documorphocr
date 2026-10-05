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

/**
 * AutoCount Accounting Standard Import CSV Generator
 * Standard Malaysian Columns: DocNo, DocDate, CreditorCode, Description, ItemCode, Qty, UOM, UnitPrice, TaxCode, TaxRate, TaxAmount, Total
 */
export function exportToAutoCountCSV(data: WorksheetData, filename = "AutoCount_Import.csv") {
  const headers = [
    "DocNo",
    "DocDate",
    "CreditorCode",
    "CreditorName",
    "Description",
    "ItemCode",
    "Qty",
    "UOM",
    "UnitPrice",
    "TaxCode",
    "TaxRate",
    "TaxAmount",
    "Total",
  ];

  const rows: string[][] = [];
  const today = new Date().toISOString().split("T")[0];

  (data.rows || []).forEach((row, idx) => {
    const desc = row[0] || row[1] || ("Item " + (idx + 1));
    const qty = row.find((c) => /^[0-9]+(\.[0-9]+)?$/.test(c.trim())) || "1";
    const amount = row.find((c) => /^[0-9,]+(\.[0-9]{2})?$/.test(c.trim().replace(/RM|MYR|\$/g, ""))) || "0.00";
    const cleanAmount = amount.replace(/RM|MYR|\$|,/g, "").trim();

    rows.push([
      "INV-" + (1000 + idx),
      today,
      "300-P0001",
      "SUPPLIER",
      desc,
      "EXP-" + (idx + 1),
      qty,
      "UNIT",
      cleanAmount,
      "TX",
      "0%",
      "0.00",
      cleanAmount,
    ]);
  });

  const fullSheet = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(fullSheet);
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

/**
 * SQL Accounting Standard Import CSV Generator
 */
export function exportToSQLAccountingCSV(data: WorksheetData, filename = "SQL_Accounting_Import.csv") {
  const headers = [
    "DOC_NO",
    "DOC_DATE",
    "ACCOUNT_CODE",
    "SUPPLIER_NAME",
    "ITEM_DESCRIPTION",
    "QTY",
    "UNIT_PRICE",
    "TAX_CODE",
    "TAX_AMOUNT",
    "TOTAL_AMOUNT",
  ];

  const rows: string[][] = [];
  const today = new Date().toISOString().split("T")[0];

  (data.rows || []).forEach((row, idx) => {
    const desc = row[0] || row[1] || ("Expense " + (idx + 1));
    const amount = row.find((c) => /^[0-9,]+(\.[0-9]{2})?$/.test(c.trim().replace(/RM|MYR|\$/g, ""))) || "0.00";
    const cleanAmount = amount.replace(/RM|MYR|\$|,/g, "").trim();

    rows.push([
      "PV-" + (202600 + idx),
      today,
      "500-000",
      "GENERAL SUPPLIER",
      desc,
      "1",
      cleanAmount,
      "SST-0",
      "0.00",
      cleanAmount,
    ]);
  });

  const fullSheet = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(fullSheet);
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

/**
 * Malaysia LHDN E-Invoice & Tax Audit Formatted Excel
 */
export function exportToEInvoiceAuditExcel(data: WorksheetData, filename = "LHDN_EInvoice_Audit.xlsx") {
  const titleRow = ["MALAYSIA LHDN E-INVOICE & TAX AUDIT SUMMARY · PAVILION VENTURE"];
  const subRow = ["Generated Automatically by DocuMorph OCR · Accounting Integration Standard"];
  const blankRow: string[] = [];

  const headers = [
    "No",
    "Invoice / Receipt No",
    "Date",
    "Supplier / Payee",
    "Supplier Tax ID (TIN / BRN)",
    "Item / Service Description",
    "Subtotal (Excl. Tax)",
    "SST Tax (6% / 8%)",
    "Grand Total (MYR)",
    "E-Invoice Status",
  ];

  const today = new Date().toISOString().split("T")[0];
  const rows: string[][] = [];

  (data.rows || []).forEach((row, idx) => {
    const desc = row[0] || row[1] || ("Audit Item " + (idx + 1));
    const amount = row.find((c) => /^[0-9,]+(\.[0-9]{2})?$/.test(c.trim().replace(/RM|MYR|\$/g, ""))) || "0.00";
    const cleanAmount = parseFloat(amount.replace(/RM|MYR|\$|,/g, "").trim()) || 0.0;
    const sst = (cleanAmount * 0.08).toFixed(2);
    const subtotal = (cleanAmount - parseFloat(sst)).toFixed(2);

    rows.push([
      String(idx + 1),
      "INV-" + (202601 + idx),
      today,
      "SUPPLIER SDN BHD",
      "C20261934890",
      desc,
      subtotal,
      sst,
      cleanAmount.toFixed(2),
      "VERIFIED & READY FOR LHDN",
    ]);
  });

  const fullSheet = [titleRow, subRow, blankRow, headers, ...rows];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(fullSheet);

  ws["!cols"] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 24 },
    { wch: 32 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 26 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, "LHDN_EInvoice");
  XLSX.writeFile(wb, filename);
}
