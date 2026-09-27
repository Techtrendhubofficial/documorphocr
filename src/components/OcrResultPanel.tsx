import React, { useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Layers,
  Sparkles,
  FolderSync,
  Tag,
  Copy,
  Check,
  CheckCircle2,
  Folder,
} from "lucide-react";
import { ConvertedDocument } from "../types";
import { PictureConverter } from "./converters/PictureConverter";
import { WorksheetConverter } from "./converters/WorksheetConverter";
import { WordConverter } from "./converters/WordConverter";

interface OcrResultPanelProps {
  document: ConvertedDocument;
  onUpdateDocument: (updated: ConvertedDocument) => void;
  onSaveToCloud: (format: "picture" | "worksheet" | "word") => void;
  isSavingCloud: boolean;
}

export const OcrResultPanel: React.FC<OcrResultPanelProps> = ({
  document: doc,
  onUpdateDocument,
  onSaveToCloud,
  isSavingCloud,
}) => {
  const [activeFormatTab, setActiveFormatTab] = useState<"picture" | "worksheet" | "word" | "raw">("picture");
  const [copiedRaw, setCopiedRaw] = useState(false);

  const handleCopyRawText = () => {
    navigator.clipboard.writeText(doc.extractedRawText);
    setCopiedRaw(true);
    setTimeout(() => setCopiedRaw(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Document Metadata & Auto-Sort Routing Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>{doc.category}</span>
              </span>

              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                OCR Confidence: {doc.confidence}%
              </span>

              {doc.cloudSynced ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 flex items-center space-x-1">
                  <CheckCircle2 className="w-3 h-3 text-blue-600" />
                  <span>Synced to {doc.cloudProvider}</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                  Ready for Cloud Sync
                </span>
              )}
            </div>

            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {doc.name}
            </h1>
          </div>

          {/* Auto-Sorted Folder Badge */}
          <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs">
            <Folder className="w-4 h-4 text-amber-500" />
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                Automated Folder Destination
              </span>
              <span className="font-semibold text-slate-800">{doc.folderPath}</span>
            </div>
          </div>
        </div>

        {/* Summary and Tags */}
        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <p className="text-slate-600 leading-relaxed max-w-3xl">
            <span className="font-semibold text-slate-800">Summary: </span>
            {doc.summary}
          </p>

          {/* Tags */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Tag className="w-3 h-3 text-slate-400" />
            {doc.tags?.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px]"
              >
                #{t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Format Switcher Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
          <button
            id="tab-format-picture"
            onClick={() => setActiveFormatTab("picture")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-all ${
              activeFormatTab === "picture"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ImageIcon className="w-4 h-4 text-indigo-600" />
            <span>1. Picture Format</span>
          </button>

          <button
            id="tab-format-worksheet"
            onClick={() => setActiveFormatTab("worksheet")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-all ${
              activeFormatTab === "worksheet"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>2. Worksheet Format</span>
          </button>

          <button
            id="tab-format-word"
            onClick={() => setActiveFormatTab("word")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-all ${
              activeFormatTab === "word"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>3. Word Format (.DOCX)</span>
          </button>

          <button
            id="tab-format-raw"
            onClick={() => setActiveFormatTab("raw")}
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition-all ${
              activeFormatTab === "raw"
                ? "bg-white text-slate-900 shadow-xs font-semibold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>Raw OCR Text</span>
          </button>
        </div>

        <span className="text-xs text-slate-400 hidden sm:inline">
          Select any format above to preview, refine & export
        </span>
      </div>

      {/* Converter Views */}
      <div>
        {activeFormatTab === "picture" && (
          <PictureConverter
            document={doc}
            onUpdatePictureData={(pictureCard) =>
              onUpdateDocument({ ...doc, pictureCard })
            }
            onSaveToCloud={onSaveToCloud}
            isSavingCloud={isSavingCloud}
          />
        )}

        {activeFormatTab === "worksheet" && (
          <WorksheetConverter
            document={doc}
            onUpdateWorksheet={(worksheet) =>
              onUpdateDocument({ ...doc, worksheet })
            }
            onSaveToCloud={onSaveToCloud}
            isSavingCloud={isSavingCloud}
          />
        )}

        {activeFormatTab === "word" && (
          <WordConverter
            document={doc}
            onUpdateWordDoc={(wordDocument) =>
              onUpdateDocument({ ...doc, wordDocument })
            }
            onSaveToCloud={onSaveToCloud}
            isSavingCloud={isSavingCloud}
          />
        )}

        {activeFormatTab === "raw" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Extracted Raw OCR Text Stream</span>
              </h3>
              <button
                onClick={handleCopyRawText}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs text-slate-700 font-medium flex items-center space-x-1.5 transition-all"
              >
                {copiedRaw ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedRaw ? "Copied!" : "Copy Raw Text"}</span>
              </button>
            </div>

            <textarea
              rows={16}
              value={doc.extractedRawText}
              onChange={(e) =>
                onUpdateDocument({ ...doc, extractedRawText: e.target.value })
              }
              className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};
