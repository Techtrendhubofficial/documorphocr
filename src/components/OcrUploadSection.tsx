import React, { useState, useRef } from "react";
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  Zap,
  Camera,
  X,
  FileText,
  HelpCircle,
  ArrowRight,
  FileEdit,
} from "lucide-react";
import { SAMPLE_PRESETS, SamplePreset } from "../data/samplePresets";
import { convertPdfPageToImage } from "../services/pdfRenderer";
import { Loader2, FileCode } from "lucide-react";

interface OcrUploadSectionProps {
  onProcessImage: (base64: string, mimeType: string, filename: string) => void;
  onProcessText: (text: string, title?: string) => void;
  isLoading: boolean;
  loadingStep: string;
  onOpenPdfEditor?: () => void;
}

export const OcrUploadSection: React.FC<OcrUploadSectionProps> = ({
  onProcessImage,
  onProcessText,
  isLoading,
  loadingStep,
  onOpenPdfEditor,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [isConvertingPdf, setIsConvertingPdf] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [inputMode, setInputMode] = useState<"image" | "text">("image");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage = file.type.startsWith("image/");

    if (!isImage && !isPdf) {
      alert("请选择支持的图片（PNG, JPG, WebP）或 PDF 电子发票文件！");
      return;
    }

    if (isPdf) {
      setIsConvertingPdf(true);
      try {
        const buffer = await file.arrayBuffer();
        const { base64, mimeType } = await convertPdfPageToImage(buffer, 1);
        setSelectedImage({
          base64,
          mimeType,
          name: file.name,
        });
        setInputMode("image");
      } catch (err: any) {
        console.error("PDF preview error:", err);
        alert("无法解析该 PDF 文件。请确认该 PDF 没有设置密码保护，或尝试在顶部【PDF 智能编辑器】中直接打开。");
      } finally {
        setIsConvertingPdf(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setSelectedImage({
        base64: result,
        mimeType: file.type,
        name: file.name,
      });
      setInputMode("image");
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: SamplePreset) => {
    setTextInput(preset.textInput);
    setSelectedImage(null);
    setInputMode("text");
    onProcessText(preset.textInput, preset.name);
  };

  const handleTriggerConversion = () => {
    if (inputMode === "image" && selectedImage) {
      onProcessImage(selectedImage.base64, selectedImage.mimeType, selectedImage.name);
    } else if (inputMode === "text" && textInput.trim()) {
      onProcessText(textInput.trim());
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-8">
            {/* PDF Pro Editor Promotion Banner */}
      {onOpenPdfEditor && (
        <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border-b border-emerald-500/20 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <span className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
              新
            </span>
            <span className="font-bold text-slate-800">
              📄 全新上线：免费 PDF 智能编辑器（替代 Microsoft / Adobe 昂贵订阅）
            </span>
            <span className="hidden md:inline text-slate-500 text-[11px]">
              — 手写电子签名、盖公司公章、文字修改、隐私涂黑、防伪水印与合并拆分！
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenPdfEditor}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-all active:scale-95"
          >
            <span>立即进入 PDF 编辑器</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
        <div>
          <h2 className="text-base font-semibold text-slate-800 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>OCR Document Input & Format Extraction</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload scans, photos, spreadsheets, or itemized receipts to automatically convert to Picture, Worksheet, and Word.
          </p>
        </div>

        {/* Input Mode Selector */}
        <div className="flex items-center space-x-1 bg-slate-200/70 p-1 rounded-lg text-xs font-medium text-slate-600">
          <button
            id="mode-image-btn"
            onClick={() => setInputMode("image")}
            className={`px-3 py-1 rounded-md transition-all flex items-center space-x-1.5 ${
              inputMode === "image"
                ? "bg-white text-indigo-700 shadow-xs font-semibold"
                : "hover:text-slate-900"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Upload Scan / Photo</span>
          </button>
          <button
            id="mode-text-btn"
            onClick={() => setInputMode("text")}
            className={`px-3 py-1 rounded-md transition-all flex items-center space-x-1.5 ${
              inputMode === "text"
                ? "bg-white text-indigo-700 shadow-xs font-semibold"
                : "hover:text-slate-900"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Paste Raw Text / Data</span>
          </button>
        </div>
      </div>

      <div className="p-6">
        {/* IMAGE UPLOAD MODE */}
        {inputMode === "image" && (
          <div>
            {!selectedImage ? (
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-300 hover:border-indigo-400 bg-slate-50/40 hover:bg-slate-50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={handleFileInput}
                  className="hidden"
                />
                {isConvertingPdf ? (
                  <div className="py-4">
                    <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-slate-800">
                      📄 正在高速解析 PDF 电子文档...
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      提取高清页面结构并准备 AI OCR 财务对账识别
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <Upload className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      拖拽或点击上传 <span className="text-rose-600 font-bold">PDF 电子发票</span> 或图片收据，或{" "}
                      <span className="text-indigo-600 underline">浏览电脑/手机文件</span>
                    </h3>
                  </>
                )}
                <p className="text-xs text-slate-500 mt-1">
                  全面支持 PDF 电子发票、PNG, JPG, JPEG, WebP (发票、水单、收据、表格拍照、报表汇总)
                </p>
                <div className="mt-4 flex items-center justify-center space-x-4 text-xs text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Instant Layout Analysis</span>
                  </span>
                  <span>•</span>
                  <span>Max file size 25MB</span>
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col md:flex-row items-center gap-6">
                <div className="relative w-48 h-48 rounded-lg overflow-hidden border border-slate-300 bg-white shrink-0 shadow-xs">
                  <img
                    src={selectedImage.base64}
                    alt="Upload Preview"
                    className="w-full h-full object-contain"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImage(null);
                    }}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1 text-left">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-100 text-indigo-700 border border-indigo-200">
                    Ready for OCR Processing
                  </span>
                  <h4 className="text-sm font-semibold text-slate-800 mt-2 truncate">
                    {selectedImage.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Image ready for multi-format conversion. The engine will extract text, reconstruct tabular data for spreadsheets, format rich Word layout, and build visual picture card styling.
                  </p>

                  <div className="mt-4 flex items-center space-x-3">
                    <button
                      id="start-ocr-btn"
                      onClick={handleTriggerConversion}
                      disabled={isLoading}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center space-x-2 disabled:opacity-50"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isLoading ? "Analyzing & Converting..." : "Run OCR & Convert Formats"}</span>
                    </button>
                    <button
                      onClick={() => setSelectedImage(null)}
                      className="px-3 py-2 text-xs text-slate-600 hover:text-slate-800"
                    >
                      Choose Different Image
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TEXT INPUT MODE */}
        {inputMode === "text" && (
          <div>
            <div className="relative">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Paste OCR text, scanned transcript, financial tables, meeting notes, or quotes here..."
                rows={7}
                className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
              {textInput && (
                <button
                  onClick={() => setTextInput("")}
                  className="absolute top-3 right-3 text-xs text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                {textInput.length} characters • {textInput.split(/\s+/).filter(Boolean).length} words
              </span>
              <button
                id="convert-text-btn"
                onClick={handleTriggerConversion}
                disabled={isLoading || !textInput.trim()}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isLoading ? "Structuring Formats..." : "Convert to Picture, Worksheet & Word"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Loading Progress State */}
        {isLoading && (
          <div className="mt-6 p-4 rounded-xl bg-indigo-50/80 border border-indigo-100 flex items-center space-x-4">
            <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin shrink-0"></div>
            <div>
              <p className="text-xs font-semibold text-indigo-900">
                {loadingStep || "Analyzing Document & Extracting Formats..."}
              </p>
              <p className="text-[11px] text-indigo-700 mt-0.5">
                Executing OCR text extraction, structuring tabular rows, crafting Word sections, and assigning automated sorting folders.
              </p>
            </div>
          </div>
        )}

        {/* Instant Test Presets */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-700 flex items-center space-x-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Instant Test Document Samples (1-Click Run):</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Click any sample to test instant conversion & auto-sorting
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`preset-${preset.id}-btn`}
                onClick={() => handleSelectPreset(preset)}
                disabled={isLoading}
                className="p-3 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 text-left transition-all group shadow-2xs"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                    {preset.badge}
                  </span>
                  <span className="text-[10px] text-slate-400 group-hover:text-indigo-600 font-medium">
                    Run Demo →
                  </span>
                </div>
                <h5 className="text-xs font-semibold text-slate-800 group-hover:text-indigo-900 line-clamp-1">
                  {preset.name}
                </h5>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                  {preset.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
