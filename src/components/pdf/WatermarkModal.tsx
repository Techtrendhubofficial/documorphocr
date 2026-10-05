import React, { useState } from "react";
import { X, Droplets, Check } from "lucide-react";

interface WatermarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyWatermark: (text: string, opacity: number, color: string) => void;
}

export const WatermarkModal: React.FC<WatermarkModalProps> = ({
  isOpen,
  onClose,
  onApplyWatermark,
}) => {
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.25);
  const [color, setColor] = useState("#dc2626");

  const presets = [
    "CONFIDENTIAL",
    "COPY / 副本",
    "PAID / 已付款",
    "SAMPLE / 样品",
    "ORIGINAL / 正本",
    "DRAFT / 草稿",
    "PAVILION VENTURE",
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">批量添加防伪水印 (Watermark)</h3>
              <p className="text-[11px] text-slate-500">以 45° 倾斜角自动应用至全部 PDF 页面</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">水印文字内容:</label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="例如: CONFIDENTIAL 或 公司名称"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">常用快捷预设:</label>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setText(p)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                    text === p
                      ? "bg-teal-50 border-teal-500 text-teal-700 shadow-xs"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-semibold text-slate-700">水印透明度 (Opacity):</label>
              <span className="font-mono text-slate-500">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.6"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="w-full accent-teal-600 cursor-pointer"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">水印颜色:</label>
            <div className="flex items-center space-x-3">
              {[
                { hex: "#dc2626", label: "警示红" },
                { hex: "#475569", label: "素雅灰" },
                { hex: "#2563eb", label: "商务蓝" },
              ].map((c) => (
                <label key={c.hex} className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="wmColor"
                    checked={color === c.hex}
                    onChange={() => setColor(c.hex)}
                    className="hidden"
                  />
                  <span
                    style={{ backgroundColor: c.hex }}
                    className={`w-6 h-6 rounded-full inline-block transition-transform ${
                      color === c.hex ? "ring-2 ring-teal-500 ring-offset-2 scale-110" : ""
                    }`}
                  />
                  <span className="text-[11px] text-slate-600">{c.label}</span>
                </label>
              ))}
            </div>
          </div>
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
          <button
            type="button"
            disabled={!text.trim()}
            onClick={() => {
              onApplyWatermark(text.trim(), opacity, color);
              onClose();
            }}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            <span>应用到所有页面</span>
          </button>
        </div>
      </div>
    </div>
  );
};
