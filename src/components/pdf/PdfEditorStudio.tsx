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
  Eraser,
  Copy,
  Clipboard,
  Maximize2,
  Edit3,
  Check,
} from "lucide-react";
import {
  loadPdfDocument,
  renderPageToCanvas,
  extractPageTextItems,
  ExtractedTextItem,
} from "../../services/pdfRenderer";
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
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | Uint8Array | null>(null);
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
    "select" | "edit-original" | "erase" | "text" | "redact" | "pen" | "highlight"
  >("select");

  // Extracted original text items for interactive text layer & in-place editing
  const [originalTextItems, setOriginalTextItems] = useState<ExtractedTextItem[]>([]);
  const [isLoadingText, setIsLoadingText] = useState(false);

  // Selected element for repositioning / resizing / copying
  const [selectedElement, setSelectedElement] = useState<{
    type: "text" | "image" | "redaction";
    id: string;
  } | null>(null);

  // Text formatting
  const [currentTextColor, setCurrentTextColor] = useState("#0f172a");
  const [currentFontSize, setCurrentFontSize] = useState(16);
  const [isBold, setIsBold] = useState(false);

  // Eraser options: whiteout (抹白消除) or blackout (涂黑保密)
  const [eraseMode, setEraseMode] = useState<"whiteout" | "blackout">("whiteout");

  // Pen tool mode: regular pen vs whiteout brush eraser
  const [penMode, setPenMode] = useState<"pen" | "whiteout">("pen");

  // Internal clipboard for copying & pasting annotations
  const [clipboardItem, setClipboardItem] = useState<{
    type: "text" | "image" | "redaction";
    data: any;
  } | null>(null);

  // Auto-fit flag
  const [hasAutoFitted, setHasAutoFitted] = useState(false);

  // Drawing layer
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Redaction / Eraser drag creation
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

  // 1. Fit Full A4 Page into view (完整展现整页A4，居中且完全可见无需强制滚动)
  const handleFitPage = (showFeedback = true) => {
    if (!containerRef.current || !pdfCanvasRef.current) return;
    const container = containerRef.current;
    const canvas = pdfCanvasRef.current;
    if (!canvas.width || !canvas.height) return;

    const availW = Math.max(200, container.clientWidth - 32);
    const availH = Math.max(200, container.clientHeight - 32);
    const scaleW = availW / canvas.width;
    const scaleH = availH / canvas.height;
    const bestScale = Math.min(scaleW, scaleH);
    const targetZoom = Math.max(0.25, Math.min(2.0, Math.round(bestScale * 100) / 100));
    setZoom(targetZoom);
    if (showFeedback) {
      showToast(`已完美适应整页 A4 (${Math.round(targetZoom * 100)}%)`);
    }
  };

  // 2. Fit Width (适应视窗宽度)
  const handleFitWidth = () => {
    if (!containerRef.current || !pdfCanvasRef.current) return;
    const container = containerRef.current;
    const canvas = pdfCanvasRef.current;
    if (!canvas.width) return;
    const availW = Math.max(200, container.clientWidth - 32);
    const targetZoom = Math.max(0.3, Math.min(2.0, Math.round((availW / canvas.width) * 100) / 100));
    setZoom(targetZoom);
    showToast(`已适应页面宽度 (${Math.round(targetZoom * 100)}%)`);
  };

  // Load PDF when buffer changes
  useEffect(() => {
    if (!pdfBuffer) return;

    let isMounted = true;
    setIsLoadingPdf(true);
    setHasAutoFitted(false);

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
        showToast("无法打开此 PDF 文件，请检查文件是否损坏或设置了密码。");
      });

    return () => {
      isMounted = false;
    };
  }, [pdfBuffer]);

  // Render current page and extract text when page or pdfDoc changes
  useEffect(() => {
    if (!pdfDoc || !pdfCanvasRef.current || currentPage < 1) return;

    const canvas = pdfCanvasRef.current;
    renderPageToCanvas(pdfDoc, currentPage, canvas)
      .then(() => {
        syncDrawingCanvas();
        if (!hasAutoFitted) {
          setTimeout(() => {
            handleFitPage(false);
            setHasAutoFitted(true);
          }, 80);
        }
      })
      .catch((err) => console.error("Error rendering page:", err));

    setIsLoadingText(true);
    extractPageTextItems(pdfDoc, currentPage)
      .then((items) => {
        setOriginalTextItems(items);
        setIsLoadingText(false);
      })
      .catch((e) => {
        console.error("Text extract error:", e);
        setIsLoadingText(false);
      });
  }, [pdfDoc, currentPage, zoom]);

  const syncDrawingCanvas = () => {
    if (!pdfCanvasRef.current || !drawingCanvasRef.current) return;
    const pageCanvas = pdfCanvasRef.current;
    const drawCanvas = drawingCanvasRef.current;
    drawCanvas.width = pageCanvas.width;
    drawCanvas.height = pageCanvas.height;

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

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    setFileName(file.name);
    setPdfBuffer(buffer);
    setPageEdits({});
    setHasAutoFitted(false);
    showToast(`成功打开: ${file.name}`);
  };

  const handleLoadSamplePdf = async () => {
    setIsLoadingPdf(true);
    try {
      const sampleBytes = await createSampleInvoicePdf();
      setFileName("Sample_Commercial_Invoice.pdf");
      setPdfBuffer(sampleBytes);
      setPageEdits({});
      setHasAutoFitted(false);
      showToast("已打开示例商业发票！您可以编辑原文、消除区域、手写签名或复制粘贴。");
    } catch (err: any) {
      showToast("加载示例失败: " + err.message);
    } finally {
      setIsLoadingPdf(false);
    }
  };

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

  const handleConvertOriginalTextToEditable = (item: ExtractedTextItem) => {
    const whitePatch: RedactionAnnotation = {
      id: "patch_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      x: Math.max(0, item.xPct - 0.2),
      y: Math.max(0, item.yPct - 0.1),
      width: Math.min(100 - item.xPct, item.widthPct + 0.6),
      height: Math.min(100 - item.yPct, item.heightPct + 0.4),
      color: "#ffffff",
    };

    const newText: TextAnnotation = {
      id: "txt_" + Date.now(),
      x: item.xPct,
      y: item.yPct,
      text: item.str,
      fontSize: item.fontSizePt,
      color: "#0f172a",
      backgroundColor: "#ffffff",
      originalTextId: item.id,
      width: item.widthPct,
    };

    setPageEdits((prev) => {
      const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
      return {
        ...prev,
        [currentPage]: {
          ...cur,
          redactions: [...cur.redactions, whitePatch],
          texts: [...cur.texts, newText],
        },
      };
    });

    setSelectedElement({ type: "text", id: newText.id });
    setActiveTool("select");
    showToast(`已开启原文编辑：输入新内容即可替换原字（原字已自动涂白擦除）！`);
  };

  const handleConvertAllPageTextToEditable = () => {
    if (originalTextItems.length === 0) {
      showToast("当前页未检测到可选文本图元（可能是纯扫描图片）");
      return;
    }
    const cur = pageEdits[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
    const newPatches: RedactionAnnotation[] = [];
    const newTexts: TextAnnotation[] = [];

    originalTextItems.forEach((item, idx) => {
      if (cur.texts.some((t) => t.originalTextId === item.id)) return;

      newPatches.push({
        id: "patch_all_" + Date.now() + "_" + idx,
        x: Math.max(0, item.xPct - 0.2),
        y: Math.max(0, item.yPct - 0.1),
        width: Math.min(100 - item.xPct, item.widthPct + 0.6),
        height: Math.min(100 - item.yPct, item.heightPct + 0.4),
        color: "#ffffff",
      });

      newTexts.push({
        id: "txt_all_" + Date.now() + "_" + idx,
        x: item.xPct,
        y: item.yPct,
        text: item.str,
        fontSize: item.fontSizePt,
        color: "#0f172a",
        backgroundColor: "#ffffff",
        originalTextId: item.id,
        width: item.widthPct,
      });
    });

    setPageEdits((prev) => ({
      ...prev,
      [currentPage]: {
        ...cur,
        redactions: [...cur.redactions, ...newPatches],
        texts: [...cur.texts, ...newTexts],
      },
    }));

    setActiveTool("select");
    showToast(`已将本页 ${newTexts.length} 处文本全部转换为可自由修改图元！`);
  };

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
      backgroundColor: "#ffffff",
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

  const handleAddImageAnnotation = (dataUrl: string, defaultWidth: number = 25) => {
    const newImage: ImageAnnotation = {
      id: "img_" + Date.now(),
      x: 35,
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

  const handleRedactionMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== "redact" && activeTool !== "erase") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDragStart({ x, y });
    setDragCurrent({ x, y });
  };

  const handleRedactionMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((activeTool !== "redact" && activeTool !== "erase") || !dragStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDragCurrent({ x, y });
  };

  const handleRedactionMouseUp = () => {
    if ((activeTool !== "redact" && activeTool !== "erase") || !dragStart || !dragCurrent) return;

    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const width = Math.abs(dragCurrent.x - dragStart.x);
    const height = Math.abs(dragCurrent.y - dragStart.y);

    if (width > 1.5 && height > 0.8) {
      const color =
        activeTool === "erase"
          ? "#ffffff"
          : eraseMode === "whiteout"
          ? "#ffffff"
          : "#000000";

      const newRedaction: RedactionAnnotation = {
        id: "red_" + Date.now(),
        x,
        y,
        width,
        height,
        color,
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
      showToast(color === "#ffffff" ? "⚪ 已涂白消除该区域内容！" : "⚫ 已黑色保密遮盖该区域！");
    }

    setDragStart(null);
    setDragCurrent(null);
    setActiveTool("select");
  };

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
      ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
      ctx.lineWidth = 24;
      ctx.lineCap = "square";
    } else if (penMode === "whiteout") {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 20;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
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

  const handleCopySelected = () => {
    if (!selectedElement) {
      showToast("请先点击选中要复制的文字、印章或消除块");
      return;
    }
    const cur = getCurrentPageEdits();
    if (selectedElement.type === "text") {
      const item = cur.texts.find((t) => t.id === selectedElement.id);
      if (item) {
        setClipboardItem({ type: "text", data: { ...item } });
        navigator.clipboard?.writeText(item.text).catch(() => {});
        showToast(`已复制文字：“${item.text.slice(0, 18)}”！按 Ctrl+V 或点击“粘贴”`);
      }
    } else if (selectedElement.type === "image") {
      const item = cur.images.find((i) => i.id === selectedElement.id);
      if (item) {
        setClipboardItem({ type: "image", data: { ...item } });
        showToast("已复制印章/签名！按 Ctrl+V 或点击“粘贴”");
      }
    } else if (selectedElement.type === "redaction") {
      const item = cur.redactions.find((r) => r.id === selectedElement.id);
      if (item) {
        setClipboardItem({ type: "redaction", data: { ...item } });
        showToast("已复制消除色块！按 Ctrl+V 或点击“粘贴”");
      }
    }
  };

  const handlePasteAction = async () => {
    try {
      const clipText = await navigator.clipboard?.readText();
      if (clipText && clipText.trim()) {
        const newText: TextAnnotation = {
          id: "txt_" + Date.now(),
          x: 40,
          y: 45,
          text: clipText.trim(),
          fontSize: currentFontSize,
          color: currentTextColor,
          isBold: isBold,
          backgroundColor: "#ffffff",
        };
        setPageEdits((prev) => {
          const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
          return {
            ...prev,
            [currentPage]: { ...cur, texts: [...cur.texts, newText] },
          };
        });
        setSelectedElement({ type: "text", id: newText.id });
        showToast(`📋 已粘贴剪贴板文字到 PDF！`);
        return;
      }
    } catch (_) {}

    if (clipboardItem) {
      if (clipboardItem.type === "text") {
        const dup: TextAnnotation = {
          ...clipboardItem.data,
          id: "txt_" + Date.now(),
          x: Math.min(85, clipboardItem.data.x + 3),
          y: Math.min(85, clipboardItem.data.y + 3),
        };
        setPageEdits((prev) => {
          const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
          return {
            ...prev,
            [currentPage]: { ...cur, texts: [...cur.texts, dup] },
          };
        });
        setSelectedElement({ type: "text", id: dup.id });
        showToast("📋 已粘贴文字副本！");
      } else if (clipboardItem.type === "image") {
        const dup: ImageAnnotation = {
          ...clipboardItem.data,
          id: "img_" + Date.now(),
          x: Math.min(80, clipboardItem.data.x + 4),
          y: Math.min(80, clipboardItem.data.y + 4),
        };
        setPageEdits((prev) => {
          const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
          return {
            ...prev,
            [currentPage]: { ...cur, images: [...cur.images, dup] },
          };
        });
        setSelectedElement({ type: "image", id: dup.id });
        showToast("📋 已粘贴印章/签名副本！");
      } else if (clipboardItem.type === "redaction") {
        const dup: RedactionAnnotation = {
          ...clipboardItem.data,
          id: "red_" + Date.now(),
          x: Math.min(80, clipboardItem.data.x + 3),
          y: Math.min(80, clipboardItem.data.y + 3),
        };
        setPageEdits((prev) => {
          const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
          return {
            ...prev,
            [currentPage]: { ...cur, redactions: [...cur.redactions, dup] },
          };
        });
        setSelectedElement({ type: "redaction", id: dup.id });
        showToast("📋 已粘贴涂抹消除块副本！");
      }
    } else {
      showToast("剪贴板为空，请先在其他位置或文档中复制内容");
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedElement) return;
    setPageEdits((prev) => {
      const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
      if (selectedElement.type === "text") {
        return {
          ...prev,
          [currentPage]: { ...cur, texts: cur.texts.filter((t) => t.id !== selectedElement.id) },
        };
      }
      if (selectedElement.type === "image") {
        return {
          ...prev,
          [currentPage]: { ...cur, images: cur.images.filter((i) => i.id !== selectedElement.id) },
        };
      }
      if (selectedElement.type === "redaction") {
        return {
          ...prev,
          [currentPage]: { ...cur, redactions: cur.redactions.filter((r) => r.id !== selectedElement.id) },
        };
      }
      return prev;
    });
    setSelectedElement(null);
    showToast("已消除/删除所选元素");
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");

      if (e.key === "Delete" || e.key === "Backspace") {
        if (!isInput && selectedElement) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        if (!isInput && selectedElement) {
          handleCopySelected();
        }
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }

      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf("image") !== -1) {
            const blob = items[i].getAsFile();
            if (blob) {
              e.preventDefault();
              const reader = new FileReader();
              reader.onload = (loadEvt) => {
                const dataUrl = loadEvt.target?.result as string;
                if (dataUrl) {
                  handleAddImageAnnotation(dataUrl, 28);
                  showToast("🖼️ 已粘贴剪贴板图片/签名到 PDF！可自由移动与缩放。");
                }
              };
              reader.readAsDataURL(blob);
              return;
            }
          }
        }
      }

      const pastedText = e.clipboardData?.getData("text");
      if (pastedText && pastedText.trim()) {
        e.preventDefault();
        const newText: TextAnnotation = {
          id: "txt_" + Date.now(),
          x: 40,
          y: 45,
          text: pastedText.trim(),
          fontSize: currentFontSize,
          color: currentTextColor,
          isBold: isBold,
          backgroundColor: "#ffffff",
        };
        setPageEdits((prev) => {
          const cur = prev[currentPage] || { texts: [], images: [], redactions: [], drawings: [] };
          return {
            ...prev,
            [currentPage]: { ...cur, texts: [...cur.texts, newText] },
          };
        });
        setSelectedElement({ type: "text", id: newText.id });
        showToast("📋 已粘贴文字到 PDF！");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("paste", handlePaste);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("paste", handlePaste);
    };
  }, [selectedElement, clipboardItem, currentPage]);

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
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center space-x-2 text-xs font-bold animate-in slide-in-from-top-4">
          <Sparkles className="w-4 h-4 shrink-0 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Studio Toolbar */}
      <div className="h-14 bg-slate-950 border-b border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0">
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
            <span className="text-xs font-bold text-slate-200 truncate max-w-[130px] sm:max-w-[200px]">
              {fileName}
            </span>
          </div>
        </div>

        {pdfBuffer && (
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 text-xs overflow-x-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setActiveTool("select")}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 shrink-0 ${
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
              onClick={() => {
                setActiveTool(activeTool === "edit-original" ? "select" : "edit-original");
                if (activeTool !== "edit-original") {
                  showToast("✏️ 原文编辑模式已开启：点击或双击 PDF 上的任意文
