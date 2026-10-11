// ★ 完整修好版 - 已加入打包修复，解决 INSERT_INPUT_HERE
import React, { useState, useRef } from "react";
import { Upload, Image as ImageIcon, Sparkles, Zap, X, FileText, ArrowRight, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { SAMPLE_PRESETS, SamplePreset } from "../data/samplePresets";
import { convertPdfAllPages } from "../services/pdfRenderer";
import { Loader2, AlertCircle } from "lucide-react";

export const OcrUploadSection: React.FC<any> = ({ onProcessImage, onProcessText, isLoading, loadingStep, onOpenPdfEditor }) => {
  const [dragActive, setDragActive] = useState(false);
  const [isConvertingPdf, setIsConvertingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<any>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [pageSelectionMode, setPageSelectionMode] = useState<"all" | "range">("all");
  const [pageRangeInput, setPageRangeInput] = useState("1-10");
  const [textInput, setTextInput] = useState("");
  const [inputMode, setInputMode] = useState<"image" | "text">("image");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ★★★ 打包修复1：加在这里 ★★★
  const cleanBase64 = (b64: string) => {
    if (!b64) return b64;
    let c = b64;
    if (c.includes(",")) c = c.split(",")[1];
    return c.replace(/\s/g, "");
  };

  const parsePageRange = (input: string, maxPages: number): number[] => {
    if (!input ||!input.trim()) return Array.from({ length: maxPages }, (_, i) => i + 1);
    const clean = input.replace(/\s+/g, "");
    const pagesSet = new Set<number>();
    const parts = clean.split(/[,，]/);
    for (const part of parts) {
      if (part.includes("-")) {
        const [s, e] = part.split("-");
        const start = parseInt(s, 10); const end = parseInt(e, 10);
        if (!isNaN(start) &&!isNaN(end)) {
          for (let p = Math.max(1, Math.min(start, end)); p <= Math.min(maxPages, Math.max(start, end)); p++) pagesSet.add(p);
        }
      } else {
        const p = parseInt(part, 10);
        if (!isNaN(p) && p >= 1 && p <= maxPages) pagesSet.add(p);
      }
    }
    const result = Array.from(pagesSet).sort((a, b) => a - b);
    return result.length > 0? result : [1];
  };

  const handleFile = async (file: File) => {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage = file.type.startsWith("image/");
    if (!isImage &&!isPdf) { setFileError("请选择图片或PDF！"); return; }
    if (isPdf) {
      setIsConvertingPdf(true);
      try {
        const buffer = await file.arrayBuffer();
        const { pages, pageCount, firstPageBase64, mimeType } = await convertPdfAllPages(buffer, { onProgress: (c, t) => setPdfProgress({ current: c, total: t }) });
        setSelectedImage({ base64: firstPageBase64, mimeType, name: file.name, pages, pageCount, activePreviewPage: 1 });
        setInputMode("image");
      } catch { setFileError("无法解析PDF"); } finally { setIsConvertingPdf(false); setPdfProgress(null); }
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setSelectedImage({ base64: e.target?.result as string, mimeType: file.type, name: file.name, pageCount: 1, activePreviewPage: 1 });
      setInputMode("image");
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: SamplePreset) => {
    setTextInput(preset.textInput); setSelectedImage(null); setInputMode("text");
    onProcessText(preset.textInput, preset.name);
  };

  // ★★★ 打包修复2：核心修复，解决 INSERT_INPUT_HERE ★★★
  const handleTriggerConversion = () => {
    if (inputMode === "image" && selectedImage) {
      let pagesToProcess = selectedImage.pages;
      if (selectedImage.pages && selectedImage.pages.length > 1 && pageSelectionMode === "range") {
        const allowed = parsePageRange(pageRangeInput, selectedImage.pageCount || selectedImage.pages.length);
        pagesToProcess = selectedImage.pages.filter((p: any) => allowed.includes(p.pageNumber));
      }
      const cleanedMain = cleanBase64(selectedImage.base64);
      const cleanedPages = pagesToProcess?.map((p: any) => ({...p, base64: cleanBase64(p.base64) }));
      onProcessImage(cleanedMain, selectedImage.mimeType, selectedImage.name, cleanedPages);
    } else if (inputMode === "text" && textInput.trim()) {
      onProcessText(textInput.trim());
    }
  };

  return (
    <div className="bg-white rounded-2xl border p-6">
      <input ref={fileInputRef} type="file" accept="image/*,application/pdf" onChange={e => e.target.files && handleFile(e.target.files[0])} className="hidden" />
      {!selectedImage? (
        <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer">
          <Upload className="w-6 h-6 mx-auto mb-2" />
          <p>点击上传 Receipt / PDF</p>
        </div>
      ) : (
        <div className="flex gap-6 items-center">
          <img src={selectedImage.base64} className="w-48 h-48 object-contain border rounded-lg" />
          <div>
            <p className="text-sm font-semibold">{selectedImage.name}</p>
            <button id="start-ocr-btn" onClick={handleTriggerConversion} disabled={isLoading} className="mt-4 px-5 py-2.5 bg-indigo-600 text-white rounded-xl">
              {isLoading? loadingStep : "Run OCR & Convert"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
