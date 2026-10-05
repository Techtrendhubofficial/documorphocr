import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  Upload,
  Download,
  Plus,
  Trash2,
  RotateCw,
  Droplets,
  Layers,
  PenTool,
  Award,
  Type,
  EyeOff,
  Highlighter,
  Move,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Undo2,
  X,
  FileCheck,
} from "lucide-react";
import { loadPdfDocument, renderPageToCanvas } from "../../services/pdfRenderer";
import {
  TextAnnotation,
  ImageAnnotation,
  RedactionAnnotation,
  PageEdits,
  PageEditsMap,
  exportCompositePdf,
  createSampleInvoicePdf,
  rotatePdfPage,
  deletePdfPage,
  addBlankPage,
  addWatermarkToPdf,
} from "../../services/pdfEngine";
import { SignaturePadModal } from "./SignaturePadModal";
import { StampGeneratorModal } from "./StampGeneratorModal";
import { WatermarkModal } from "./WatermarkModal";
import { MergeSplitModal } from "./MergeSplitModal";

interface PdfEditorStudioProps {
  onBackToOcr?: () => void;
}

export const PdfEditorStudio: React.FC<PdfEditorStudioProps> = ({ onBackToOcr }) => {
  // Document state
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any | null>(null);
  const [fileName, setFileName] = useState<string>("document.pdf");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [pageEdits, setPageEdits] = useState<PageEditsMap>({});
  const [zoom, setZoom] = useState<number>(1.0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);

  // Active Tool
  const [activeTool, setActiveTool] = useState<
    "select" | "text" | "redact" | "pen" | "highlight"
  >("select");

  // Selected element for repositioning / resizing
  const [selectedElement, setSelectedElement] = useState<{
    type: "text" | "image" | "redaction";
    id: string;
  } | null>(null);

  // Text formatting
  const [currentTextColor, setCurrentTextColor] = useState("#0f172a");
  const [currentFontSize, setCurrentFontSize] = useState(16);
  const [isBold, setIsBold] = useState(false);

  // Pen / Drawing layer
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Redaction drag creation
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  // Modals
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [isStampModalOpen, setIsStampModalOpen] = useState(false);
  const [isWatermarkModalOpen, setIsWatermarkModalOpen] = useState(false);
  const [isMergeSplitModalOpen, setIsMergeSplitModalOpen] = useState(false);

  // Canvas refs
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Status Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load PDF when buffer changes
  useEffect(() => {
    if (!pdfBuffer) return;

    let isMounted = true;
    setIsLoadingPdf(true);

    loadPdfDocument(pdfBuffer)
      .then((doc) => {
        if (!isMounted) return;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setCurrentPage(1);
        setIsLoadingPdf(false);
      })
      .catch((err) => {
        console.error("Error loading PDF document:", err);
        setIsLoadingPdf(false);
        alert("无法打开此 PDF 文件，可能文件已损坏或设置了密码。");
      });

    return () => {
      isMounted = false;
    };
  }, [pdfBuffer]);

  // Render current page when page or pdfDoc changes
  useEffect(() => {
    if (!pdfDoc || !pdfCanvasRef.current || currentPage < 1) return;

    const canvas = pdfCanvasRef.current;
    renderPageToCanvas(pdfDoc, currentPage, canvas)
      .then(() => {
        // Clear or sync drawing canvas
        syncDrawingCanvas();
      })
      .catch((err) => console.error("Error rendering page:", err));
  }, [pdfDoc, currentPage, zoom]);

  // Sync drawing canvas overlay with page canvas dimensions
  const syncDrawingCanvas = () => {
    if (!pdfCanvasRef.current || !drawingCanvasRef.current) return;
    const pageCanvas = pdfCanvasRef.current;
    const drawCanvas = drawingCanvasRef.current;
    drawCanvas.width = pageCanvas.width;
    drawCanvas.height = pageCanvas.height;

    // Load existing drawing for this page if exists
    const currentEdits = pageEdits[currentPage];
    if (currentEdits?.drawings && currentEdits.drawings.length > 0) {
      const ctx = drawCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
        const lastDrawing = currentEdits.drawings[currentEdits.drawings.length - 1];
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0);
        img.src = lastDrawing.dataUrl;
      }
    }
  };

  // Handle uploading PDF from user
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    setFileName(file.name);
    setPdfBuffer(buffer);
    setPageEdits({});
    showToast(`成功打开: ${file.name}`);
  };

  // Open Sample Invoice PDF
  const handleLoadSamplePdf = async () => {
    setIsLoadingPdf(true);
    try {
      const sampleBytes = await createSampleInvoicePdf();
      setFileName("Sample_Commercial_Invoice.pdf");
      setPdfBuffer(sampleBytes.buffer);
      setPageEdits({});
      showToast("已打开示例商业发票 / 合同！您可以自由测试签名、盖章与修改文字。");
    } catch (err: any) {
      alert("加载示例失败: " + err.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // Helper to get or init current page edits
  const getCurrentPageEdits = (): PageEdits => {
    return (
      pageEdits[currentPage] || {
        texts: [],
        images: [],
        redactions: [],
        drawings: [],
      }
    );
  };

  // Click on Page to add text or place items
  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== "text") return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    const newText: TextAnnotation = {
      id: "txt_" + Date.now(),
      x: Math.max(0, Math.min(90, xPct)),
      y: Math.max(0, Math.min(90, yPct)),
      text: "点击编辑文字",
      fontSize: currentFontSize,
      color: currentTextColor,
      isBold: isBold,
    };

    setPageEdits((prev) => {
      const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
      return {
        ...prev,
        [currentPage]: {
          ...cur,
          texts: [...cur.texts, newText],
        },
      };
    });

    setSelectedElement({ type: "text", id: newText.id });
    setActiveTool("select");
  };

  // Add signature or stamp image
  const handleAddImageAnnotation = (dataUrl: string, defaultWidth: number = 25) => {
    const newImage: ImageAnnotation = {
      id: "img_" + Date.now(),
      x: 35, // centered horizontally
      y: 40,
      width: defaultWidth,
      height: defaultWidth * 0.5,
      dataUrl,
    };

    setPageEdits((prev) => {
      const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
      return {
        ...prev,
        [currentPage]: {
          ...cur,
          images: [...cur.images, newImage],
        },
      };
    });

    setSelectedElement({ type: "image", id: newImage.id });
    setActiveTool("select");
    showToast("已成功放置！您可以拖拽调整位置或在右侧调整大小。");
  };

  // Redaction Drag Handlers
  const handleRedactionMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== "redact") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDragStart({ x, y });
    setDragCurrent({ x, y });
  };

  const handleRedactionMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== "redact" || !dragStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDragCurrent({ x, y });
  };

  const handleRedactionMouseUp = () => {
    if (activeTool !== "redact" || !dragStart || !dragCurrent) return;

    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.abs(dragCurrent.x - dragStart.x);
    const height = Math.abs(dragCurrent.y - dragStart.y);

    if (width > 2 && height > 1) {
      const newRedaction: RedactionAnnotation = {
        id: "red_" + Date.now(),
        x,
        y,
        width,
        height,
        color: "#000000",
      };

      setPageEdits((prev) => {
        const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
        return {
          ...prev,
          [currentPage]: {
            ...cur,
            redactions: [...cur.redactions, newRedaction],
          },
        };
      });
      showToast("已遮盖敏感信息！");
    }

    setDragStart(null);
    setDragCurrent(null);
    setActiveTool("select");
  };

  // Freehand Pen / Highlighter Drawing
  const handleDrawMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool !== "pen" && activeTool !== "highlight") return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    ctx.beginPath();
    ctx.moveTo(x, y);

    if (activeTool === "highlight") {
      ctx.strokeStyle = "rgba(250, 204, 21, 0.45)"; // Translucent yellow
      ctx.lineWidth = 24;
      ctx.lineCap = "square";
    } else {
      ctx.strokeStyle = currentTextColor;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
  };

  const handleDrawMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleDrawMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL("image/png");
    setPageEdits((prev) => {
      const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
      return {
        ...prev,
        [currentPage]: {
          ...cur,
          drawings: [{ id: "draw_" + Date.now(), dataUrl }],
        },
      };
    });
  };

  // Rotate Current Page
  const handleRotateCurrentPage = async () => {
    if (!pdfBuffer) return;
    try {
      setIsLoadingPdf(true);
      const newBytes = await rotatePdfPage(pdfBuffer, currentPage, 90);
      setPdfBuffer(newBytes.buffer);
      showToast(`第 ${currentPage} 页已旋转 90°`);
    } catch (e: any) {
      alert("旋转失败: " + e.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // Delete Current Page
  const handleDeleteCurrentPage = async () => {
    if (!pdfBuffer || totalPages <= 1) {
      alert("不能删除单页 PDF 的唯一页面。");
      return;
    }
    if (!confirm(`确定要彻底删除第 ${currentPage} 页吗？`)) return;

    try {
      setIsLoadingPdf(true);
      const newBytes = await deletePdfPage(pdfBuffer, currentPage);
      setPdfBuffer(newBytes.buffer);
      if (currentPage > 1) setCurrentPage((p) => p - 1);
      showToast(`已删除第 ${currentPage} 页`);
    } catch (e: any) {
      alert("删除失败: " + e.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // Add Blank Page
  const handleAddBlankPage = async () => {
    if (!pdfBuffer) return;
    try {
      setIsLoadingPdf(true);
      const newBytes = await addBlankPage(pdfBuffer);
      setPdfBuffer(newBytes.buffer);
      showToast("已成功插入新空白页！");
    } catch (e: any) {
      alert("添加页面失败: " + e.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // Apply Watermark
  const handleApplyWatermark = async (text: string, opacity: number, color: string) => {
    if (!pdfBuffer) return;
    try {
      setIsLoadingPdf(true);
      const newBytes = await addWatermarkToPdf(pdfBuffer, text, opacity, color);
      setPdfBuffer(newBytes.buffer);
      showToast(`已成功为全部 ${totalPages} 页打上防伪水印: ${text}`);
    } catch (e: any) {
      alert("添加水印失败: " + e.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

  // Clear current page annotations
  const handleClearCurrentPageEdits = () => {
    if (!confirm("确定要清除当前页所有添加的文字、签名、公章与标注吗？")) return;
    setPageEdits((prev) => ({
      ...prev,
      [currentPage]: { texts: [], images: [], redactions: [], drawings: [] },
    }));
    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSelectedElement(null);
    showToast("已清空当前页标注");
  };

  // Export & Download PDF
  const handleExportPdf = async () => {
    if (!pdfBuffer) return;
    try {
      setIsExporting(true);
      const compositeBytes = await exportCompositePdf(pdfBuffer, pageEdits);
      const blob = new Blob([compositeBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName.replace(".pdf", "") + "_Edited.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast("🎉 PDF 导出并保存成功！所有文字、印章与签名已永久烘焙至文件中！");
    } catch (err: any) {
      console.error("Export error:", err);
      alert("导出失败: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  const currentEdits = getCurrentPageEdits();

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-900 text-slate-100 overflow-hidden select-none">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center space-x-2 text-xs font-bold animate-in slide-in-from-top-4">
          <Sparkles className="w-4 h-4 shrink-0 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Studio Toolbar */}
      <div className="h-14 bg-slate-950 border-b border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0">
        {/* Left: Mode Title & File Name */}
        <div className="flex items-center space-x-3 truncate">
          {onBackToOcr && (
            <button
              onClick={onBackToOcr}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
              title="返回 OCR 记账提取"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">OCR 提取</span>
            </button>
          )}
          <div className="flex items-center space-x-2 truncate">
            <span className="px-2 py-0.5 rounded-md bg-indigo-600/30 text-indigo-400 border border-indigo-500/40 text-[10px] font-bold shrink-0">
              PDF PRO
            </span>
            <span className="text-xs font-bold text-slate-200 truncate max-w-[140px] sm:max-w-[220px]">
              {fileName}
            </span>
          </div>
        </div>

        {/* Center: Tools (Desktop) */}
        {pdfBuffer && (
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTool("select")}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                activeTool === "select"
                  ? "bg-indigo-600 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="选择 / 移动工具"
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden md:inline">选择</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool("text")}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                activeTool === "text"
                  ? "bg-indigo-600 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="点击页面插入文字"
            >
              <Type className="w-3.5 h-3.5" />
              <span className="hidden md:inline">加文字</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSignatureModalOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1"
              title="电子手写签名"
            >
              <PenTool className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden md:inline">手写签名</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStampModalOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1"
              title="盖公司公章"
            >
              <Award className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden md:inline">盖公章</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool("redact")}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                activeTool === "redact"
                  ? "bg-rose-700 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="拖拽涂抹遮盖敏感信息"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">涂抹遮盖</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool(activeTool === "highlight" ? "select" : "highlight")}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                activeTool === "highlight"
                  ? "bg-amber-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="荧光高亮笔"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">荧光笔</span>
            </button>

            <button
              type="button"
              onClick={() => setIsWatermarkModalOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1"
              title="批量加防伪水印"
            >
              <Droplets className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden lg:inline">防伪水印</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMergeSplitModalOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1"
              title="合并与拆分 PDF"
            >
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              <span className="hidden lg:inline">合并/拆分</span>
            </button>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center space-x-2 shrink-0">
          {pdfBuffer ? (
            <>
              {/* Clear Edits */}
              <button
                type="button"
                onClick={handleClearCurrentPageEdits}
                title="清空当前页全部标注"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors"
              >
                <Undo2 className="w-4 h-4" />
              </button>

              {/* Big Export Button */}
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExporting}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>合成中...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>导出并下载 PDF</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLoadSamplePdf}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>打开示例发票快速体验</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace Body */}
      {pdfBuffer ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: Page Thumbnails & Management */}
          <div className="w-20 sm:w-48 bg-slate-950 border-r border-slate-800 flex flex-col shrink-0">
            <div className="p-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 hidden sm:inline">页面管理</span>
              <span className="text-[10px] text-slate-500 font-mono">
                {currentPage}/{totalPages}
              </span>
            </div>

            {/* Thumbnails List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <div
                  key={pNum}
                  onClick={() => setCurrentPage(pNum)}
                  className={`p-2 rounded-xl border text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                    currentPage === pNum
                      ? "border-indigo-500 bg-indigo-950/40 text-white shadow-xs"
                      : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <div className="w-12 h-16 sm:w-20 sm:h-28 bg-white/10 rounded border border-white/10 flex items-center justify-center mb-1 text-[11px] font-mono">
                    P.{pNum}
                  </div>
                  <span className="text-[10px] font-bold">第 {pNum} 页</span>
                </div>
              ))}
            </div>

            {/* Page Actions at Sidebar Bottom */}
            <div className="p-2 border-t border-slate-800 space-y-1">
              <button
                type="button"
                onClick={handleRotateCurrentPage}
                className="w-full py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 flex items-center justify-center gap-1 transition-colors"
                title="旋转当前页 90°"
              >
                <RotateCw className="w-3 h-3 text-indigo-400" />
                <span className="hidden sm:inline">旋转本页</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteCurrentPage}
                className="w-full py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-rose-950/40 border border-slate-800 text-[11px] text-slate-300 hover:text-rose-400 flex items-center justify-center gap-1 transition-colors"
                title="删除当前页"
              >
                <Trash2 className="w-3 h-3 text-rose-500" />
                <span className="hidden sm:inline">删除本页</span>
              </button>
              <button
                type="button"
                onClick={handleAddBlankPage}
                className="w-full py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 flex items-center justify-center gap-1 transition-colors"
                title="追加一张空白页"
              >
                <Plus className="w-3 h-3 text-emerald-400" />
                <span className="hidden sm:inline">加空白页</span>
              </button>
            </div>
          </div>

          {/* Center: Canvas Viewport */}
          <div
            ref={containerRef}
            className="flex-1 overflow-auto bg-slate-900 p-4 sm:p-8 flex items-start justify-center relative"
          >
            {isLoadingPdf && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center z-40 text-slate-300">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
                <span className="text-xs font-semibold">正在渲染 PDF 矢量图元...</span>
              </div>
            )}

            {/* Document Page Box */}
            <div
              className="relative shadow-2xl rounded-lg bg-white overflow-hidden"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                transition: "transform 0.15s ease",
              }}
              onClick={handlePageClick}
              onMouseDown={handleRedactionMouseDown}
              onMouseMove={handleRedactionMouseMove}
              onMouseUp={handleRedactionMouseUp}
            >
              {/* Underlying Base PDF Canvas */}
              <canvas ref={pdfCanvasRef} className="block pointer-events-none" />

              {/* Freehand Pen & Highlighter Overlay Canvas */}
              <canvas
                ref={drawingCanvasRef}
                onMouseDown={handleDrawMouseDown}
                onMouseMove={handleDrawMouseMove}
                onMouseUp={handleDrawMouseUp}
                className={`absolute inset-0 z-20 ${
                  activeTool === "pen" || activeTool === "highlight"
                    ? "cursor-crosshair pointer-events-auto"
                    : "pointer-events-none"
                }`}
              />

              {/* Active Redaction Drag Preview */}
              {activeTool === "redact" && dragStart && dragCurrent && (
                <div
                  className="absolute bg-black/80 border border-rose-500 pointer-events-none z-30"
                  style={{
                    left: `${Math.min(dragStart.x, dragCurrent.x)}%`,
                    top: `${Math.min(dragStart.y, dragCurrent.y)}%`,
                    width: `${Math.abs(dragCurrent.x - dragStart.x)}%`,
                    height: `${Math.abs(dragCurrent.y - dragStart.y)}%`,
                  }}
                />
              )}

              {/* Interactive Redactions */}
              {currentEdits.redactions.map((red) => (
                <div
                  key={red.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedElement({ type: "redaction", id: red.id });
                  }}
                  className={`absolute bg-black cursor-pointer group z-25 ${
                    selectedElement?.id === red.id ? "ring-2 ring-rose-500" : ""
                  }`}
                  style={{
                    left: `${red.x}%`,
                    top: `${red.y}%`,
                    width: `${red.width}%`,
                    height: `${red.height}%`,
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPageEdits((prev) => ({
                        ...prev,
                        [currentPage]: {
                          ...prev[currentPage],
                          redactions: prev[currentPage].redactions.filter((r) => r.id !== red.id),
                        },
                      }));
                      setSelectedElement(null);
                    }}
                    className="absolute -top-3 -right-3 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {/* Interactive Images (Signatures & Stamps) */}
              {currentEdits.images.map((img) => (
                <div
                  key={img.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedElement({ type: "image", id: img.id });
                  }}
                  className={`absolute cursor-move group z-25 p-1 ${
                    selectedElement?.id === img.id
                      ? "ring-2 ring-indigo-500 bg-indigo-500/10 rounded-lg"
                      : "hover:ring-1 hover:ring-slate-400"
                  }`}
                  style={{
                    left: `${img.x}%`,
                    top: `${img.y}%`,
                    width: `${img.width}%`,
                  }}
                >
                  <img
                    src={img.dataUrl}
                    alt="annotation"
                    className="w-full h-auto pointer-events-none select-none drop-shadow-sm"
                  />

                  {/* Controls on hover/select */}
                  <div className="absolute -top-3.5 right-0 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 rounded-md px-1.5 py-0.5 shadow-md">
                    {/* Size controls */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPageEdits((prev) => ({
                          ...prev,
                          [currentPage]: {
                            ...prev[currentPage],
                            images: prev[currentPage].images.map((im) =>
                              im.id === img.id
                                ? { ...im, width: Math.max(10, im.width - 4) }
                                : im
                            ),
                          },
                        }));
                      }}
                      className="text-white hover:text-indigo-300 text-[10px] font-bold px-1"
                      title="缩小"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPageEdits((prev) => ({
                          ...prev,
                          [currentPage]: {
                            ...prev[currentPage],
                            images: prev[currentPage].images.map((im) =>
                              im.id === img.id
                                ? { ...im, width: Math.min(80, im.width + 4) }
                                : im
                            ),
                          },
                        }));
                      }}
                      className="text-white hover:text-indigo-300 text-[10px] font-bold px-1"
                      title="放大"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPageEdits((prev) => ({
                          ...prev,
                          [currentPage]: {
                            ...prev[currentPage],
                            images: prev[currentPage].images.filter((im) => im.id !== img.id),
                          },
                        }));
                        setSelectedElement(null);
                      }}
                      className="text-rose-400 hover:text-rose-300 ml-1"
                      title="删除"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Interactive Texts */}
              {currentEdits.texts.map((txt) => (
                <div
                  key={txt.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedElement({ type: "text", id: txt.id });
                  }}
                  className={`absolute z-25 group p-1 ${
                    selectedElement?.id === txt.id
                      ? "ring-2 ring-indigo-500 bg-indigo-50/80 rounded"
                      : "hover:ring-1 hover:ring-slate-300"
                  }`}
                  style={{
                    left: `${txt.x}%`,
                    top: `${txt.y}%`,
                  }}
                >
                  <input
                    type="text"
                    value={txt.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPageEdits((prev) => ({
                        ...prev,
                        [currentPage]: {
                          ...prev[currentPage],
                          texts: prev[currentPage].texts.map((t) =>
                            t.id === txt.id ? { ...t, text: val } : t
                          ),
                        },
                      }));
                    }}
                    style={{
                      fontSize: `${txt.fontSize}px`,
                      color: txt.color,
                      fontWeight: txt.isBold ? "bold" : "normal",
                    }}
                    className="bg-transparent border-none outline-none font-sans min-w-[60px]"
                  />

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPageEdits((prev) => ({
                        ...prev,
                        [currentPage]: {
                          ...prev[currentPage],
                          texts: prev[currentPage].texts.filter((t) => t.id !== txt.id),
                        },
                      }));
                      setSelectedElement(null);
                    }}
                    className="absolute -top-3 -right-3 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Floating Zoom and Navigation Controls */}
            <div className="fixed bottom-6 z-30 bg-slate-950/90 backdrop-blur border border-slate-800 px-3 py-1.5 rounded-2xl shadow-xl flex items-center space-x-2 text-xs">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-slate-300 px-1">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="w-px h-4 bg-slate-800 mx-1" />

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                title="缩小"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono text-slate-300 text-[11px] w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                title="放大"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty / Landing Hero State */
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center">
          <div className="max-w-2xl w-full text-center space-y-6">
            {/* Header Badge */}
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>替代 Microsoft 365 & Adobe Acrobat 昂贵付费订阅</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                专业级 PDF 智能编辑器 (全功能免费)
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                手写签名、盖公司公章、修改文字、敏感数据涂黑、防伪水印、PDF 合并与拆分，纯本地浏览器离线运算，商业隐私 100% 绝不泄露！
              </p>
            </div>

            {/* Drop Zone Box */}
            <label className="border-2 border-dashed border-indigo-500/40 hover:border-indigo-400 bg-slate-950/60 hover:bg-slate-950 rounded-3xl p-8 sm:p-12 flex flex-col items-center justify-center cursor-pointer transition-all shadow-xl group">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 text-indigo-400 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all flex items-center justify-center mb-4 shadow-inner">
                <Upload className="w-8 h-8" />
              </div>
              <span className="text-base font-bold text-slate-200">
                拖拽任意 PDF 文件到这里，或点击浏览上传
              </span>
              <span className="text-xs text-slate-500 mt-1">
                支持商业发票、购销合同、银行对账单、公司报表
              </span>
              <input
                type="file"
                accept="application/pdf"
                onChange={handlePdfUpload}
                className="hidden"
              />
            </label>

            {/* Quick Experience / Secondary Tools */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLoadSamplePdf}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
              >
                <FileCheck className="w-4 h-4" />
                <span>立即打开示例商业发票 (免找文件直接体验)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMergeSplitModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold transition-all flex items-center gap-2"
              >
                <Layers className="w-4 h-4 text-violet-400" />
                <span>合并多份 PDF</span>
              </button>
            </div>

            {/* 3 Privacy & Power Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-slate-800/80 text-left text-xs">
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60">
                <ShieldCheck className="w-4 h-4 text-emerald-400 mb-1" />
                <span className="font-bold text-slate-200 block">100% 本地运算</span>
                <span className="text-slate-400 text-[11px]">文件不经过第三方服务器，银行级隐私</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60">
                <Award className="w-4 h-4 text-rose-400 mb-1" />
                <span className="font-bold text-slate-200 block">官方级印章与签名</span>
                <span className="text-slate-400 text-[11px]">内置马来西亚双环公章生成器与手写板</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800/60">
                <Sparkles className="w-4 h-4 text-amber-400 mb-1" />
                <span className="font-bold text-slate-200 block">永久免费替代 MS/Adobe</span>
                <span className="text-slate-400 text-[11px]">无页面数量限制，无月费扣费套路</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <SignaturePadModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        onSaveSignature={(dataUrl) => handleAddImageAnnotation(dataUrl, 28)}
      />

      <StampGeneratorModal
        isOpen={isStampModalOpen}
        onClose={() => setIsStampModalOpen(false)}
        onSaveStamp={(dataUrl) => handleAddImageAnnotation(dataUrl, 26)}
      />

      <WatermarkModal
        isOpen={isWatermarkModalOpen}
        onClose={() => setIsWatermarkModalOpen(false)}
        onApplyWatermark={handleApplyWatermark}
      />

      <MergeSplitModal
        isOpen={isMergeSplitModalOpen}
        onClose={() => setIsMergeSplitModalOpen(false)}
        currentPdfBuffer={pdfBuffer}
        currentPdfName={fileName}
        totalCurrentPages={totalPages}
      />
    </div>
  );
};
