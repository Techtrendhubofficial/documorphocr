import React, { useState } from "react";
import { X, Layers, Scissors, Plus, Trash2, Download, Loader2, ArrowUpDown, FileText, CheckCircle2 } from "lucide-react";
import { mergePdfs, splitPdf } from "../../services/pdfEngine";

interface MergeSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPdfBuffer?: ArrayBuffer | null;
  currentPdfName?: string;
  totalCurrentPages?: number;
}

export const MergeSplitModal: React.FC<MergeSplitModalProps> = ({
  isOpen,
  onClose,
  currentPdfBuffer,
  currentPdfName = "Document.pdf",
  totalCurrentPages = 1,
}) => {
  const [activeTab, setActiveTab] = useState<"merge" | "split">("merge");

  // Merge state
  const [mergeFiles, setMergeFiles] = useState<
    { id: string; name: string; size: string; buffer: ArrayBuffer }[]
  >([]);
  const [isMerging, setIsMerging] = useState(false);

  // Split state
  const [pageRange, setPageRange] = useState("1");
  const [isSplitting, setIsSplitting] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newEntries: { id: string; name: string; size: string; buffer: ArrayBuffer }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const buffer = await file.arrayBuffer();
      newEntries.push({
        id: Math.random().toString(36).substring(7),
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        buffer,
      });
    }

    setMergeFiles((prev) => [...prev, ...newEntries]);
  };

  const removeMergeFile = (id: string) => {
    setMergeFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleExecuteMerge = async () => {
    if (mergeFiles.length < 2) return;
    try {
      setIsMerging(true);
      const buffers = mergeFiles.map((f) => f.buffer);
      const mergedBytes = await mergePdfs(buffers);

      // Trigger download
      const blob = new Blob([mergedBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Merged_Document_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onClose();
    } catch (e: any) {
      alert("合并失败: " + e.message);
    } finally {
      setIsMerging(false);
    }
  };

  const handleExecuteSplit = async () => {
    if (!currentPdfBuffer) {
      alert("请先在主界面打开一份 PDF 文件");
      return;
    }

    try {
      setIsSplitting(true);
      // Parse page range: e.g. "1-3, 5, 8"
      const pagesToExtract: number[] = [];
      const parts = pageRange.split(",").map((s) => s.trim());

      for (const part of parts) {
        if (part.includes("-")) {
          const [startStr, endStr] = part.split("-").map((s) => s.trim());
          const start = parseInt(startStr, 10);
          const end = parseInt(endStr, 10);
          if (!isNaN(start) && !isNaN(end)) {
            for (let p = Math.min(start, end); p <= Math.max(start, end); p++) {
              if (p >= 1 && p <= totalCurrentPages && !pagesToExtract.includes(p)) {
                pagesToExtract.push(p);
              }
            }
          }
        } else {
          const p = parseInt(part, 10);
          if (!isNaN(p) && p >= 1 && p <= totalCurrentPages && !pagesToExtract.includes(p)) {
            pagesToExtract.push(p);
          }
        }
      }

      if (pagesToExtract.length === 0) {
        alert("请输入有效的页码范围，例如: 1-3 或 1, 3");
        return;
      }

      const splitBytes = await splitPdf(currentPdfBuffer, pagesToExtract);
      const blob = new Blob([splitBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Extracted_Pages_${pagesToExtract.join("_")}_${currentPdfName}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onClose();
    } catch (e: any) {
      alert("拆分提取失败: " + e.message);
    } finally {
      setIsSplitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-xs">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">PDF 合并与拆分工具箱</h3>
              <p className="text-[11px] text-slate-500">快速组合多份单据或提取指定重要页面</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="px-5 pt-3 flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("merge")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "merge"
                ? "border-violet-600 text-violet-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>合并多份 PDF (Merge)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("split")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "split"
                ? "border-violet-600 text-violet-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>按页码拆分提取 (Split)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 flex-1 max-h-[60vh] overflow-y-auto">
          {activeTab === "merge" && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">
                上传 2 个或更多 PDF 文件，系统将按顺序无损拼接合并为一份文件：
              </p>

              {/* Upload Input */}
              <label className="border-2 border-dashed border-slate-300 hover:border-violet-400 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer bg-slate-50 hover:bg-violet-50/20 transition-all">
                <Plus className="w-6 h-6 text-violet-600 mb-1" />
                <span className="text-xs font-bold text-slate-800">点击添加 PDF 文件</span>
                <span className="text-[10px] text-slate-400 mt-0.5">支持一次性选择多个 .pdf 文件</span>
                <input
                  type="file"
                  multiple
                  accept="application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Files List */}
              {mergeFiles.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-600">待合并队列 ({mergeFiles.length}):</span>
                  {mergeFiles.map((file, idx) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white text-xs shadow-2xs"
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <span className="w-5 h-5 rounded-md bg-violet-100 text-violet-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{file.name}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">({file.size})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMergeFile(file.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "split" && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-violet-50/60 rounded-xl border border-violet-100">
                <span className="font-bold text-violet-900 block mb-0.5">当前正在编辑的文档:</span>
                <p className="text-slate-600 truncate">{currentPdfName}</p>
                <p className="text-violet-700 font-semibold mt-1">总页数: {totalCurrentPages} 页</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  输入需要提取的页码或范围:
                </label>
                <input
                  type="text"
                  value={pageRange}
                  onChange={(e) => setPageRange(e.target.value)}
                  placeholder="例如: 1-2, 4 或 1"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono text-sm"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  💡 提示: 用逗号分隔单个页码，用连字符表示范围。例如 `1-3, 5` 表示提取第 1 至 3 页以及第 5 页。
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            取消
          </button>
          {activeTab === "merge" ? (
            <button
              type="button"
              disabled={mergeFiles.length < 2 || isMerging}
              onClick={handleExecuteMerge}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
            >
              {isMerging ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>正在合并并下载...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>立即合并并下载 PDF</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={isSplitting}
              onClick={handleExecuteSplit}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
            >
              {isSplitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>正在提取中...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>提取指定页面并下载</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
