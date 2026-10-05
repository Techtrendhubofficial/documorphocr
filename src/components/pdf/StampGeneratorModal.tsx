import React, { useState, useEffect, useRef } from "react";
import { X, Check, Award, Upload, RefreshCw, Sparkles } from "lucide-react";
import { generateCompanyStamp } from "../../services/pdfEngine";

interface StampGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveStamp: (dataUrl: string) => void;
}

export const StampGeneratorModal: React.FC<StampGeneratorModalProps> = ({
  isOpen,
  onClose,
  onSaveStamp,
}) => {
  const [activeTab, setActiveTab] = useState<"generate" | "upload">("generate");
  const [companyName, setCompanyName] = useState("PAVILION VENTURE SDN BHD");
  const [regNo, setRegNo] = useState("202401012345 (123456-X)");
  const [stampType, setStampType] = useState<
    "APPROVED" | "PAID" | "OFFICIAL SEAL" | "CONFIDENTIAL" | "VERIFIED"
  >("OFFICIAL SEAL");
  const [dateText, setDateText] = useState(new Date().toISOString().split("T")[0]);
  const [stampColor, setStampColor] = useState("#dc2626"); // Red
  const [previewDataUrl, setPreviewDataUrl] = useState("");

  useEffect(() => {
    if (isOpen && activeTab === "generate") {
      updatePreview();
    }
  }, [isOpen, activeTab, companyName, regNo, stampType, dateText, stampColor]);

  const updatePreview = () => {
    try {
      const dataUrl = generateCompanyStamp({
        companyName: companyName.trim() || "PAVILION VENTURE SDN BHD",
        regNo: regNo.trim(),
        stampType,
        dateText,
        color: stampColor,
      });
      setPreviewDataUrl(dataUrl);
    } catch (e) {
      console.error("Failed to generate stamp preview", e);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // Auto remove white background
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (r > 220 && g > 220 && b > 220) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        onSaveStamp(canvas.toDataURL("image/png"));
        onClose();
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    if (previewDataUrl) {
      onSaveStamp(previewDataUrl);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">盖公司公章 (Company Stamp)</h3>
              <p className="text-[11px] text-slate-500">符合马来西亚商业标准的双环红印章生成器</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("generate")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "generate"
                ? "border-rose-600 text-rose-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>智能印章生成 (Generate)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "upload"
                ? "border-rose-600 text-rose-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>上传真实公章 (Upload Chop)</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 overflow-y-auto max-h-[70vh]">
          {activeTab === "generate" && (
            <div className="space-y-4">
              {/* Live Preview Box */}
              <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  印章实时预览 (Live Stamp Preview)
                </span>
                <div className="w-36 h-36 relative flex items-center justify-center bg-white rounded-xl shadow-xs border border-slate-200/60 p-2">
                  {previewDataUrl ? (
                    <img
                      src={previewDataUrl}
                      alt="Stamp Preview"
                      className="w-full h-full object-contain drop-shadow-sm"
                    />
                  ) : (
                    <RefreshCw className="w-6 h-6 animate-spin text-slate-300" />
                  )}
                </div>
              </div>

              {/* Form Controls */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">公司全名 (Company Name):</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="例如: PAVILION VENTURE SDN BHD"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">注册号 (SSM Reg No):</label>
                    <input
                      type="text"
                      value={regNo}
                      onChange={(e) => setRegNo(e.target.value)}
                      placeholder="202401012345 (123456-X)"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">印章日期 (Date):</label>
                    <input
                      type="date"
                      value={dateText}
                      onChange={(e) => setDateText(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">印章类型 (Stamp Badge):</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "OFFICIAL SEAL", label: "公章 SEAL" },
                      { key: "APPROVED", label: "APPROVED (核准)" },
                      { key: "PAID", label: "PAID (已付讫)" },
                      { key: "VERIFIED", label: "VERIFIED (已核验)" },
                      { key: "CONFIDENTIAL", label: "CONFIDENTIAL (机密)" },
                    ].map((type) => (
                      <button
                        key={type.key}
                        type="button"
                        onClick={() => setStampType(type.key as any)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all text-center ${
                          stampType === type.key
                            ? "bg-rose-50 border-rose-500 text-rose-700 shadow-xs"
                            : "border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">印油颜色 (Stamp Color):</label>
                  <div className="flex items-center space-x-3">
                    {[
                      { color: "#dc2626", label: "传统正红 (印泥红)" },
                      { color: "#2563eb", label: "商务正蓝" },
                      { color: "#059669", label: "检验翠绿" },
                      { color: "#0f172a", label: "行政黑" },
                    ].map((c) => (
                      <label key={c.color} className="flex items-center space-x-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="stampColor"
                          checked={stampColor === c.color}
                          onChange={() => setStampColor(c.color)}
                          className="hidden"
                        />
                        <span
                          style={{ backgroundColor: c.color }}
                          className={`w-6 h-6 rounded-full inline-block transition-transform ${
                            stampColor === c.color ? "ring-2 ring-rose-500 ring-offset-2 scale-110" : ""
                          }`}
                        />
                        <span className="text-[11px] text-slate-600">{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "upload" && (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-rose-50/30 transition-colors">
              <Upload className="w-10 h-10 text-rose-500 mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-800">上传真实公司公章图片 (Chop)</p>
              <p className="text-[11px] text-slate-500 mt-1 mb-4">
                ✨ 自动去除白色背景，保留真实公章印泥纹理！
              </p>
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs">
                <span>浏览本地文件</span>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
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
          {activeTab === "generate" && (
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              <span>盖章到当前页面</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
