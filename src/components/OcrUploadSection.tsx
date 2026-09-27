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
} from "lucide-react";
import { SAMPLE_PRESETS, SamplePreset } from "../data/samplePresets";

interface OcrUploadSectionProps {
  onProcessImage: (base64: string, mimeType: string, filename: string) => void;
  onProcessText: (text: string, title?: string) => void;
  isLoading: boolean;
  loadingStep: string;
}

export const OcrUploadSection: React.FC<OcrUploadSectionProps> = ({
  onProcessImage,
  onProcessText,
  isLoading,
  loadingStep,
}) => {
  const [dragActive, setDragActive] = useState(false);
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

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file (PNG, JPG, WebP, etc.)");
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
                  accept="image/*"
                  onChange={handleFileInput}
                  className="hidden"
                />
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Drop your document scan or image here, or{" "}
                  <span className="text-indigo-600 underline">browse files</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Supports PNG, JPG, JPEG, WebP (Receipts, tables, handwritten memos, contracts, invoices)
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
