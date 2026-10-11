import React, { useState, useEffect, useRef } from "react";
import {
  Download,
  Copy,
  Check,
  Layout,
  Palette,
  Sparkles,
  Cloud,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { PictureCardData, PictureCardStyle, ConvertedDocument } from "../../types";
import { renderPictureToCanvas, downloadCanvasAsImage } from "../../utils/canvasExport";

interface PictureConverterProps {
  document: ConvertedDocument;
  onUpdatePictureData: (data: PictureCardData) => void;
  onSaveToCloud: (format: "picture", customName?: string) => void;
  isSavingCloud: boolean;
}

export const PictureConverter: React.FC<PictureConverterProps> = ({
  document: doc,
  onUpdatePictureData,
  onSaveToCloud,
  isSavingCloud,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);

  // Styling state
    const cleanBase64 = (b64: string) => {
    if (!b64) return b64;
    let c = b64;
    if (c.includes(",")) c = c.split(",")[1];
    return c.replace(/\s/g, "");
  };
  const [style, setStyle] = useState<PictureCardStyle>({
    template: "editorial",
    aspectRatio: "1:1",
    fontSize: "base",
    align: "left",
    showWatermark: true,
    watermarkText: "Converted with DocuMorph OCR",
    customColor: "#2563eb",
  });

  const cardData = doc.pictureCard || {
    headline: doc.name || "Converted Document",
    subtitle: doc.category || "Extracted OCR Summary",
    bodySnippet: doc.summary || doc.extractedRawText.slice(0, 200),
    badge: doc.category,
    quoteAuthor: "OCR Engine",
  };

  // Re-render canvas whenever cardData or style changes
  useEffect(() => {
    if (canvasRef.current) {
      renderPictureToCanvas(canvasRef.current, cardData, style);
    }
  }, [cardData, style]);

  const handleDownload = () => {
    if (canvasRef.current) {
      const filename = `${doc.name.replace(/\s+/g, "_")}_picture_card.png`;
      downloadCanvasAsImage(canvasRef.current, filename);
    }
  };

  const handleCopyImage = async () => {
    if (!canvasRef.current) return;
    try {
      canvasRef.current.toBlob(async (blob) => {
        if (blob && navigator.clipboard && (window as any).ClipboardItem) {
          await navigator.clipboard.write([
            new (window as any).ClipboardItem({ "image/png": blob }),
          ]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } else {
          handleDownload();
        }
      });
    } catch (err) {
      handleDownload();
    }
  };

  const templates: { id: PictureCardStyle["template"]; label: string; desc: string }[] = [
    { id: "editorial", label: "Editorial Serif", desc: "Classic high-contrast frame & serif typography" },
    { id: "slate", label: "Modern Slate", desc: "Dark tech aesthetic with glowing grid & accents" },
    { id: "warm", label: "Warm Parchment", desc: "Soft organic tone with elegant dual borders" },
    { id: "receipt", label: "Receipt Ticket", desc: "Monospaced receipt format with ticket dashes" },
    { id: "notion", label: "Notion Clean", desc: "Minimalist modern document card layout" },
    { id: "vibrant", label: "Vibrant Social", desc: "Bold gradient framing with high-impact color" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Controls & Customization Panel (5 cols) */}
      <div className="lg:col-span-5 space-y-5">
        {/* Template Selector */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-3 flex items-center space-x-1.5">
            <Palette className="w-4 h-4 text-indigo-600" />
            <span>Picture Style Template</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => setStyle({ ...style, template: t.id })}
                className={`p-2.5 rounded-xl text-left border transition-all ${
                  style.template === t.id
                    ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                }`}
              >
                <div className="text-xs font-semibold text-slate-800">{t.label}</div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Aspect Ratio & Settings */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-3 flex items-center space-x-1.5">
            <Layout className="w-4 h-4 text-indigo-600" />
            <span>Aspect Ratio & Canvas Settings</span>
          </label>
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { id: "1:1", label: "1:1 Square" },
              { id: "4:5", label: "4:5 Portrait" },
              { id: "16:9", label: "16:9 Deck" },
              { id: "9:16", label: "9:16 Story" },
            ].map((ratio) => (
              <button
                key={ratio.id}
                onClick={() => setStyle({ ...style, aspectRatio: ratio.id as any })}
                className={`py-2 px-1 text-center rounded-lg border text-xs font-medium transition-all ${
                  style.aspectRatio === ratio.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {ratio.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-600">Show Timestamp Watermark</span>
            <input
              type="checkbox"
              checked={style.showWatermark}
              onChange={(e) => setStyle({ ...style, showWatermark: e.target.checked })}
              className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
            />
          </div>
        </div>

        {/* Card Content Editable Fields */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block flex items-center space-x-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Card Text Fields (Live Update)</span>
          </label>

          <div>
            <label className="text-[11px] font-medium text-slate-600 block mb-1">Badge Tag</label>
            <input
              type="text"
              value={cardData.badge}
              onChange={(e) => onUpdatePictureData({ ...cardData, badge: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-600 block mb-1">Headline</label>
            <input
              type="text"
              value={cardData.headline}
              onChange={(e) => onUpdatePictureData({ ...cardData, headline: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-600 block mb-1">Subtitle</label>
            <input
              type="text"
              value={cardData.subtitle}
              onChange={(e) => onUpdatePictureData({ ...cardData, subtitle: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-600 block mb-1">Main Body Extract</label>
            <textarea
              rows={3}
              value={cardData.bodySnippet}
              onChange={(e) => onUpdatePictureData({ ...cardData, bodySnippet: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleDownload}
            className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs flex items-center justify-center space-x-2 transition-all"
            title="下载高清 PNG 格式卡片图片"
          >
            <Download className="w-4 h-4" />
            <span>📥 下载高清图片 (.png)</span>
          </button>

          <button
            onClick={handleCopyImage}
            className="py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center space-x-2 transition-all"
            title="复制图片到剪贴板"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "已复制!" : "复制图片"}</span>
          </button>

          <button
            onClick={() => onSaveToCloud("picture")}
            disabled={isSavingCloud}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            <Cloud className="w-4 h-4" />
            <span>{isSavingCloud ? "同步中..." : "保存图片到云盘"}</span>
          </button>
        </div>
      </div>

      {/* Picture Canvas Live Preview (7 cols) */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-100/80 p-6 rounded-2xl border border-slate-200/80">
        <div className="w-full flex items-center justify-between mb-3 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Live Render Canvas (Ultra HD 2X)</span>
          <span>{style.aspectRatio} Aspect Ratio</span>
        </div>

        <div className="w-full max-w-md shadow-2xl rounded-xl overflow-hidden border border-slate-300 bg-white">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block object-contain"
          />
        </div>

        <p className="text-[11px] text-slate-400 mt-4 text-center">
          Rendered via HTML5 Canvas 2D engine with clean subpixel rendering. Ready for sharing, printing, or social posting.
        </p>
      </div>
    </div>
  );
};
