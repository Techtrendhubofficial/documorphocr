import React, { useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Copy,
  Check,
  Cloud,
  Calculator,
  RefreshCw,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowUpDown,
  SlidersHorizontal,
} from "lucide-react";
import { WorksheetData, ConvertedDocument } from "../../types";
import {
  exportToXLSX,
  exportToCSV,
  copyTableAsTsv,
  exportToAutoCountCSV,
  exportToSQLAccountingCSV,
  exportToEInvoiceAuditExcel,
} from "../../utils/xlsxExport";
import { exportWorksheetToPdf } from "../../utils/pdfExport";

interface WorksheetConverterProps {
  document: ConvertedDocument;
  onUpdateWorksheet: (data: WorksheetData) => void;
  onSaveToCloud: (format: "worksheet", customName?: string) => void;
  isSavingCloud: boolean;
}

export const WorksheetConverter: React.FC<WorksheetConverterProps> = ({
  document: doc,
  onUpdateWorksheet,
  onSaveToCloud,
  isSavingCloud,
}) => {
  const [copied, setCopied] = useState(false);
  const [tidiedNotification, setTidiedNotification] = useState(false);
  const [textAlign, setTextAlign] = useState<"left" | "center" | "right">("left");
  const [isZebra, setIsZebra] = useState(true);
  const [sortCol, setSortCol] = useState<{ index: number; asc: boolean } | null>(null);

  const worksheet = doc.worksheet || {
    sheetName: "Sheet1",
    headers: ["Item Description", "Qty", "Price ($)", "Total ($)"],
    rows: [["Sample Item", "1", "10.00", "10.00"]],
  };

  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const newRows = worksheet.rows.map((row, rIdx) => {
      if (rIdx === rowIndex) {
        const newRow = [...row];
        newRow[colIndex] = value;
        return newRow;
      }
      return row;
    });
    onUpdateWorksheet({ ...worksheet, rows: newRows });
  };

  const handleHeaderChange = (colIndex: number, value: string) => {
    const newHeaders = [...worksheet.headers];
    newHeaders[colIndex] = value;
    onUpdateWorksheet({ ...worksheet, headers: newHeaders });
  };

  const handleAddRow = () => {
    const emptyRow = new Array(worksheet.headers.length).fill("");
    onUpdateWorksheet({
      ...worksheet,
      rows: [...worksheet.rows, emptyRow],
    });
  };

  const handleDeleteRow = (rowIndex: number) => {
    const newRows = worksheet.rows.filter((_, idx) => idx !== rowIndex);
    onUpdateWorksheet({ ...worksheet, rows: newRows });
  };

  const handleAddColumn = () => {
    const colName = `Column ${worksheet.headers.length + 1}`;
    const newHeaders = [...worksheet.headers, colName];
    const newRows = worksheet.rows.map((row) => [...row, ""]);
    onUpdateWorksheet({
      ...worksheet,
      headers: newHeaders,
      rows: newRows,
    });
  };

  // One-click Auto Tidy and Format
  const handleAutoTidy = () => {
    const cleanedHeaders = worksheet.headers.map((h) => h.trim().replace(/\s+/g, " "));
    const cleanedRows = worksheet.rows
      .filter((row) => row.some((cell) => cell.trim().length > 0)) // Remove completely empty rows
      .map((row) =>
        row.map((cell) => cell.trim().replace(/\s+/g, " "))
      );

    onUpdateWorksheet({
      ...worksheet,
      headers: cleanedHeaders,
      rows: cleanedRows,
    });
    setTidiedNotification(true);
    setTimeout(() => setTidiedNotification(false), 2500);
  };

  // Sort by Column
  const handleSortColumn = (colIdx: number) => {
    const isAsc = sortCol?.index === colIdx ? !sortCol.asc : true;
    setSortCol({ index: colIdx, asc: isAsc });

    const sortedRows = [...worksheet.rows].sort((a, b) => {
      const valA = (a[colIdx] || "").trim();
      const valB = (b[colIdx] || "").trim();
      const numA = parseFloat(valA);
      const numB = parseFloat(valB);

      if (!isNaN(numA) && !isNaN(numB)) {
        return isAsc ? numA - numB : numB - numA;
      }
      return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });

    onUpdateWorksheet({ ...worksheet, rows: sortedRows });
  };

  const handleCopyTsv = () => {
    copyTableAsTsv(worksheet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Compute numeric summary stats
  const numericStats = worksheet.headers.map((header, colIdx) => {
    const values = worksheet.rows
      .map((r) => {
        const val = (r[colIdx] || "").replace(/[^0-9.-]/g, "");
        return parseFloat(val);
      })
      .filter((n) => !isNaN(n));

    if (values.length >= 2) {
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      return { colIdx, header, count: values.length, sum, avg };
    }
    return null;
  }).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Worksheet Grid: {worksheet.sheetName || "Sheet1"}
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                {worksheet.rows.length} Rows × {worksheet.headers.length} Columns
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Interactive editable tabular data. Formatted with auto-width columns and freeze header for Excel.
            </p>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
                    <button
            onClick={() => exportWorksheetToPdf(worksheet, `${doc.name.replace(/\s+/g, "_")}_Report.pdf`)}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-all"
            title="一键生成并导出格式化 PDF 打印对账单"
          >
            <Download className="w-4 h-4" />
            <span>📄 导出 PDF 报表</span>
          </button>

          <button
            onClick={() => exportToXLSX(worksheet, `${doc.name.replace(/\s+/g, "_")}.xlsx`)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center space-x-1.5 transition-all"
            title="下载微软 Excel (.xlsx) 表格到电脑或手机打开"
          >
            <Download className="w-4 h-4" />
            <span>📥 下载 Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => exportToCSV(worksheet, `${doc.name.replace(/\s+/g, "_")}.csv`)}
            className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            title="下载 CSV 通用表格格式"
          >
            <Download className="w-4 h-4" />
            <span>📥 下载 CSV</span>
          </button>

          {/* Quick Accounting Direct Integrations for Pro & Enterprise */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-indigo-50/80 border border-indigo-200">
            <span className="text-[10px] font-bold text-indigo-700 px-1.5 hidden sm:inline">做账软件对接:</span>
            <button
              onClick={() => exportToAutoCountCSV(worksheet, `AutoCount_${doc.name.replace(/\s+/g, "_")}.csv`)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-900 text-[11px] font-bold shadow-2xs border border-indigo-200 flex items-center gap-1"
              title="一键导出 AutoCount Accounting 标准导入 CSV 格式"
            >
              <span>AutoCount 格式</span>
            </button>
            <button
              onClick={() => exportToSQLAccountingCSV(worksheet, `SQL_Acc_${doc.name.replace(/\s+/g, "_")}.csv`)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-900 text-[11px] font-bold shadow-2xs border border-indigo-200 flex items-center gap-1"
              title="一键导出 SQL Accounting 标准导入 CSV 格式"
            >
              <span>SQL Acc 格式</span>
            </button>
            <button
              onClick={() => exportToEInvoiceAuditExcel(worksheet, `LHDN_EInvoice_${doc.name.replace(/\s+/g, "_")}.xlsx`)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-900 text-[11px] font-bold shadow-2xs border border-amber-200 flex items-center gap-1"
              title="一键导出马来西亚 LHDN 电子发票税务审计报表"
            >
              <span>LHDN 电子发票表</span>
            </button>
          </div>

          <button
            onClick={handleCopyTsv}
            className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-all"
            title="一键复制全部表格内容，可直接在 Excel 中 Ctrl+V 粘贴"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "已复制到剪贴板!" : "复制表格 (可粘贴到 Excel)"}</span>
          </button>

          <button
            onClick={() => onSaveToCloud("worksheet")}
            disabled={isSavingCloud}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Cloud className="w-4 h-4" />
            <span>{isSavingCloud ? "同步中..." : "保存到云盘"}</span>
          </button>
        </div>
      </div>

      {/* Formatting & Tidying Controls Bar */}
      <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* One click auto tidy button */}
          <button
            onClick={handleAutoTidy}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-emerald-500 hover:text-emerald-700 text-slate-700 font-semibold flex items-center space-x-1.5 shadow-2xs transition-colors"
            title="Trim whitespace, clean cells, and remove empty rows"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{tidiedNotification ? "✓ 排版已自动对齐整理！" : "一键自动整理排版 (Auto-Tidy)"}</span>
          </button>

          {/* Text Alignment */}
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5">
            <button
              onClick={() => setTextAlign("left")}
              className={`p-1.5 rounded-lg transition-colors ${
                textAlign === "left" ? "bg-slate-200 text-slate-900" : "text-slate-500 hover:text-slate-800"
              }`}
              title="Align Left (居左对齐)"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTextAlign("center")}
              className={`p-1.5 rounded-lg transition-colors ${
                textAlign === "center" ? "bg-slate-200 text-slate-900" : "text-slate-500 hover:text-slate-800"
              }`}
              title="Align Center (居中对齐)"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTextAlign("right")}
              className={`p-1.5 rounded-lg transition-colors ${
                textAlign === "right" ? "bg-slate-200 text-slate-900" : "text-slate-500 hover:text-slate-800"
              }`}
              title="Align Right (居右对齐)"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Zebra stripes toggle */}
          <button
            onClick={() => setIsZebra(!isZebra)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
              isZebra
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isZebra ? "✓ 斑马纹交替行已开启" : "开启斑马纹交替行"}
          </button>
        </div>

        <div className="text-[11px] text-slate-500 flex items-center space-x-1">
          <span>💡 提示：点击表头旁的</span>
          <ArrowUpDown className="w-3 h-3 inline text-slate-400" />
          <span>即可按该列排序，下载到 Excel 已自动为您设置好最适合的列宽与标题冻结</span>
        </div>
      </div>

      {/* Grid Edit Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs font-semibold text-slate-700">
            Spreadsheet Editor (点击任何单元格即可直接打字修改)
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleAddRow}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center space-x-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>Add Row</span>
            </button>
            <button
              onClick={handleAddColumn}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center space-x-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>Add Column</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 border-b border-slate-200 sticky top-0 z-10 shadow-2xs">
                <th className="py-2.5 px-3 w-12 text-center font-mono text-[10px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  #
                </th>
                {worksheet.headers.map((header, colIdx) => (
                  <th key={colIdx} className="py-2 px-3 border-r border-slate-200 min-w-[160px] bg-slate-100">
                    <div className="flex items-center justify-between space-x-1">
                      <input
                        type="text"
                        value={header}
                        onChange={(e) => handleHeaderChange(colIdx, e.target.value)}
                        className={`w-full bg-transparent font-bold text-slate-800 focus:bg-white focus:outline-emerald-500 rounded px-1.5 py-1 border border-transparent hover:border-slate-300 ${
                          textAlign === "center" ? "text-center" : textAlign === "right" ? "text-right" : "text-left"
                        }`}
                      />
                      <button
                        onClick={() => handleSortColumn(colIdx)}
                        title="Sort by this column"
                        className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 shrink-0"
                      >
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-2 w-12 text-center text-slate-400 font-normal bg-slate-100">
                  Del
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {worksheet.rows.map((row, rIdx) => {
                const isEven = rIdx % 2 === 1;
                const rowBg = isZebra && isEven ? "bg-slate-50/70" : "bg-white";

                return (
                  <tr key={rIdx} className={`${rowBg} hover:bg-emerald-50/30 transition-colors`}>
                    <td className="py-2 px-3 text-center font-mono text-[10px] text-slate-400 border-r border-slate-100 bg-slate-50/50">
                      {rIdx + 1}
                    </td>
                    {worksheet.headers.map((_, colIdx) => (
                      <td key={colIdx} className="py-1 px-2 border-r border-slate-100">
                        <input
                          type="text"
                          value={row[colIdx] || ""}
                          onChange={(e) => handleCellChange(rIdx, colIdx, e.target.value)}
                          className={`w-full bg-transparent text-slate-800 focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded px-2 py-1.5 border border-transparent hover:border-slate-200 text-xs ${
                            textAlign === "center"
                              ? "text-center"
                              : textAlign === "right"
                              ? "text-right"
                              : "text-left"
                          }`}
                        />
                      </td>
                    ))}
                    <td className="py-1 px-2 text-center">
                      <button
                        onClick={() => handleDeleteRow(rIdx)}
                        title="Delete row"
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Numeric Analytics / Formula summary */}
      {numericStats.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center space-x-2">
            <Calculator className="w-4 h-4 text-emerald-600" />
            <span>Automated Column Calculations & Summaries</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {numericStats.map((stat: any) => (
              <div
                key={stat.colIdx}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"
              >
                <div className="text-xs font-medium text-slate-600 truncate">{stat.header}</div>
                <div className="text-lg font-bold text-slate-900 mt-1">
                  {stat.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  <span className="text-[11px] font-normal text-slate-400 ml-1">Sum</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between border-t border-slate-200/60 pt-1.5">
                  <span>Avg: {stat.avg.toFixed(2)}</span>
                  <span>{stat.count} numeric values</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

