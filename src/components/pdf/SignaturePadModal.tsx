import React, { useRef, useState, useEffect } from "react";
import { X, Check, Trash2, PenTool, Upload, Type, Sparkles } from "lucide-react";

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSignature: (dataUrl: string) => void;
}

export const SignaturePadModal: React.FC<SignaturePadModalProps> = ({
  isOpen,
  onClose,
  onSaveSignature,
}) => {
  const [activeTab, setActiveTab] = useState<"draw" | "type" | "upload">("draw");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState("#0f172a"); // Default business navy/black
  const [penWidth, setPenWidth] = useState(3);
  const [typedName, setTypedName] = useState("");
  const [typedFontIndex, setTypedFontIndex] = useState(0);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (isOpen && activeTab === "draw" && canvasRef.current) {
      initCanvas();
    }
  }, [isOpen, activeTab]);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Reset with transparent background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e) {
      const touch = e.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    setHasDrawn(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.closePath();
  };

  // Convert Typed Name to transparent PNG
  const renderTypedSignature = (name: string, fontStyle: string): string => {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontStyle;
    ctx.fillStyle = penColor;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(name || "Your Signature", canvas.width / 2, canvas.height / 2);

    return canvas.toDataURL("image/png");
  };

  const fontOptions = [
    { name: "Cursive Elegant", style: "italic 52px 'Brush Script MT', 'Segoe Script', cursive" },
    { name: "Executive Bold", style: "italic 46px 'Lucida Handwriting', cursive" },
    { name: "Modern Script", style: "50px 'Snell Roundhand', 'Dancing Script', cursive" },
  ];

  // Upload image and make white background transparent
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

        // Auto remove white/light background
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // If close to white, make transparent
          if (r > 210 && g > 210 && b > 210) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        onSaveSignature(canvas.toDataURL("image/png"));
        onClose();
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (activeTab === "draw") {
      const canvas = canvasRef.current;
      if (!canvas || !hasDrawn) return;
      onSaveSignature(canvas.toDataURL("image/png"));
      onClose();
    } else if (activeTab === "type") {
      if (!typedName.trim()) return;
      const dataUrl = renderTypedSignature(typedName, fontOptions[typedFontIndex].style);
      onSaveSignature(dataUrl);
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
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <PenTool className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">电子签名 (E-Signature)</h3>
              <p className="text-[11px] text-slate-500">签署商业合同、发票凭据与确认单</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-5 pt-3 flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("draw")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "draw"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>手写签名 (Draw)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("type")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "type"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>键盘打字生成 (Type)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`pb-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === "upload"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>上传签名图片 (Upload)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 flex-1">
          {activeTab === "draw" && (
            <div className="space-y-3">
              {/* Color & Size Controls */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-500 font-medium">笔刷颜色:</span>
                  {[
                    { color: "#0f172a", label: "商务黑" },
                    { color: "#1d4ed8", label: "正楷蓝" },
                    { color: "#dc2626", label: "行政红" },
                  ].map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setPenColor(c.color)}
                      style={{ backgroundColor: c.color }}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        penColor === c.color ? "ring-2 ring-indigo-500 ring-offset-2 scale-110" : ""
                      }`}
                      title={c.label}
                    />
                  ))}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-slate-500 font-medium">粗细:</span>
                  <input
                    type="range"
                    min="1.5"
                    max="6"
                    step="0.5"
                    value={penWidth}
                    onChange={(e) => setPenWidth(parseFloat(e.target.value))}
                    className="w-20 accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Drawing Canvas */}
              <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 overflow-hidden shadow-inner">
                <canvas
                  ref={canvasRef}
                  width={560}
                  height={220}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-48 cursor-crosshair touch-none bg-white"
                />
                {!hasDrawn && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-400 text-xs">
                    <PenTool className="w-6 h-6 mb-1 opacity-50" />
                    <span>在此处使用鼠标或手指书写签名</span>
                  </div>
                )}
                {/* Clear button */}
                <button
                  type="button"
                  onClick={initCanvas}
                  className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-medium border border-slate-200 flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>清除重写</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === "type" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  输入您的姓名或签署字样:
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder="例如: Jason Ang / Pavilion Venture"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  选择艺术字体样式:
                </label>
                <div className="space-y-2">
                  {fontOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      onClick={() => setTypedFontIndex(idx)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                        typedFontIndex === idx
                          ? "border-indigo-600 bg-indigo-50/50 shadow-xs"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <span
                        style={{
                          fontFamily: "cursive",
                          fontSize: "24px",
                          fontStyle: "italic",
                          color: penColor,
                        }}
                      >
                        {typedName || "Sample Signature"}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{opt.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "upload" && (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-indigo-50/30 transition-colors">
              <Upload className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
              <p className="text-xs font-bold text-slate-800">上传已有的签名图片 (PNG / JPG)</p>
              <p className="text-[11px] text-slate-500 mt-1 mb-4">
                ✨ 系统将自动识别并剔除白色背景，生成透明矢量签名！
              </p>
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs">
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
          {activeTab !== "upload" && (
            <button
              type="button"
              onClick={handleSave}
              disabled={activeTab === "draw" ? !hasDrawn : !typedName.trim()}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              <span>放置到当前 PDF 页面</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
