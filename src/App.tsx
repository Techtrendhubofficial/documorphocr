import React, { useState, useEffect } from "react";
import { Navbar } from "./components/Navbar";
import { OcrUploadSection } from "./components/OcrUploadSection";
import { OcrResultPanel } from "./components/OcrResultPanel";
import { CloudLibrarySection } from "./components/CloudLibrarySection";
import { OfflineIndicator } from "./components/pwa/OfflineIndicator";
import { PWAInstallModal } from "./components/pwa/PWAInstallModal";
import { AdminAccessModal, useAdminAccess } from "./components/AdminAccessModal";
import { UpgradeModal } from "./components/UpgradeModal";
import { AiCustomerSupportWidget } from "./components/AiCustomerSupportWidget";
import { LegalPolicyModal } from "./components/LegalPolicyModal";
import { AvatarViewerModal } from "./components/AvatarViewerModal";
import { PdfEditorStudio } from "./components/pdf/PdfEditorStudio";
import { ConvertedDocument, CloudStorageStats } from "./types";
import { SAMPLE_PRESETS } from "./data/samplePresets";
import { CheckCircle2, AlertCircle, Sparkles, Cloud, Download } from "lucide-react";
import { addExtraPaidUses, addVipDays, setEnterpriseActive } from "./services/licenseService";
import { initMetaPixel, MetaAnalytics } from "./services/metaPixelService";

export default function App() {
  const [activeTab, setActiveTab] = useState<"converter" | "pdf-editor" | "cloud-library">("converter");
  const [documents, setDocuments] = useState<ConvertedDocument[]>([]);
  const [activeDocument, setActiveDocument] = useState<ConvertedDocument | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [isAutoSorting, setIsAutoSorting] = useState(false);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // Admin and Quota controls
  const {
    isAdmin,
    isVip,
    extraPaidUses,
    guestUsageCount,
    remainingFreeUses,
    consumeUsage,
    unlockAdmin,
    lockAdmin,
    refreshState,
  } = useAdminAccess();

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<"terms" | "privacy" | "refund" | "company">("company");

  const [cloudStats, setCloudStats] = useState<CloudStorageStats>({
    usedBytes: 1024 * 1024 * 1.8, // ~1.8 MB initial
    totalCapacityBytes: 15 * 1024 * 1024 * 1024, // 15 GB
    fileCount: 0,
    lastSyncTime: new Date().toISOString(),
    provider: "Google Drive",
  });

  const cleanErrorMessage = (rawMsg: string): string => {
    try {
      const jsonMatch = rawMsg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.error?.message) {
          return parsed.error.message;
        }
      }
    } catch (_) {}
    if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE") || rawMsg.includes("high demand")) {
      return "The AI vision model is experiencing high demand. Please try again in a few moments or use the sample presets.";
    }
    return rawMsg;
  };

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const cleanMsg = cleanErrorMessage(message);
    setNotification({ type, message: cleanMsg });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === cleanMsg ? null : curr));
    }, 6000);
  };

  // Initialize Meta Pixel
  useEffect(() => {
    initMetaPixel();
  }, []);

  // Handle Return from Stripe Checkout
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get("payment");
      const sessionId = params.get("session_id");
      const plan = params.get("plan");

      if (payment === "success" && sessionId) {
        fetch(`/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.paid) {
              const currentPlan = data.planId || plan;
              if (currentPlan === "enterprise") {
                setEnterpriseActive(true);
                addVipDays(30);
                showToast("🚀 支付成功！已为您开通【DocuMorph 企业旗舰版】30天特权（团队无限用量 + 兼容AutoCount/SQL做账导出 + 24h VIP客服）！感谢支持 PAVILION VENTURE ENTERPRISE！", "success");
              } else if (currentPlan === "pro" || currentPlan === "vip_monthly") {
                addVipDays(30);
                showToast("👑 支付成功！已为您激活【专业版 Pro Plan】30 天无限次高精识别特权！感谢支持 PAVILION VENTURE ENTERPRISE！", "success");
              } else {
                addExtraPaidUses(100);
                addVipDays(30);
                showToast("🎉 支付成功！已为您充值【入门版 Starter Plan】100 次高精识别额度（30天有效，无自动扣款）！感谢支持 PAVILION VENTURE ENTERPRISE！", "success");
              }
              refreshState();
            } else {
              showToast("款项正在处理中，确认入账后额度将自动更新。", "info");
            }
          })
          .catch((err) => {
            console.error("Session verification failed:", err);
          })
          .finally(() => {
            // Clean up the URL query params without reloading
            window.history.replaceState({}, document.title, window.location.pathname);
          });
      } else if (payment === "cancelled") {
        showToast("您已取消支付，如有任何疑问欢迎随时通过 WhatsApp 咨询我们！", "info");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (e) {
      console.error("Error checking URL params:", e);
    }
  }, []);

  // Initial Seed & Cloud Fetch
  useEffect(() => {
    async function initData() {
      try {
        // Fetch existing cloud files from server
        const res = await fetch("/api/cloud-files");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.files) && data.files.length > 0) {
            // Map cloud files
            const mapped: ConvertedDocument[] = data.files.map((f: any) => ({
              id: f.id,
              name: f.name,
              category: f.category,
              tags: f.tags || ["ocr"],
              suggestedFolder: f.folderPath || "Documents/Auto-Sorted",
              folderPath: f.folderPath || "Documents/Auto-Sorted",
              confidence: 98,
              language: "English",
              summary: f.ocrText.slice(0, 160),
              extractedRawText: f.ocrText,
              worksheet: f.tableData || {
                sheetName: "Sheet1",
                headers: ["Item", "Qty", "Total"],
                rows: [["Item 1", "1", "100"]],
              },
              wordDocument: {
                title: f.name,
                sections: [
                  {
                    heading: "Document Overview",
                    paragraphs: [f.ocrText.slice(0, 300)],
                    bullets: ["Auto-sorted document record"],
                  },
                ],
              },
              pictureCard: {
                headline: f.name,
                subtitle: f.category,
                bodySnippet: f.ocrText.slice(0, 200),
                badge: f.category,
                quoteAuthor: "DocuMorph OCR",
              },
              createdAt: f.createdAt,
              lastSyncedAt: f.lastSyncedAt,
              cloudSynced: true,
              cloudProvider: f.provider,
              fileSize: f.fileSize || 4096,
              sortPriority: f.sortRank || 1,
            }));

            setDocuments(mapped);
            setActiveDocument(mapped[0]);
            setCloudStats((prev) => ({
              ...prev,
              usedBytes: data.quotaUsedBytes || prev.usedBytes,
              fileCount: mapped.length,
            }));
            return;
          }
        }
      } catch (e) {
        console.warn("Could not reach /api/cloud-files, generating initial state:", e);
      }

      // Initial rich sample conversion: Apex Receipt
      const initialDoc: ConvertedDocument = {
        id: "seed-apex-invoice",
        name: "Apex Hardware Store Receipt & Tax Invoice",
        category: "Invoices & Receipts",
        tags: ["finance", "tax2026", "invoice", "receipt", "hardware"],
        suggestedFolder: "Finance & Accounting/Invoices",
        folderPath: "Finance & Accounting/Invoices",
        confidence: 99,
        language: "English",
        summary:
          "Itemized corporate hardware store purchase totaling $2,890.24, with 5 equipment items, sales tax calculated at 8.25%, and paid in full status.",
        extractedRawText: SAMPLE_PRESETS[0].textInput,
        worksheet: {
          sheetName: "Invoice Breakdown",
          headers: ["Item Description", "Qty", "Unit Price ($)", "Total ($)"],
          rows: [
            ["Ultra-Wide 4K Monitor", "2", "429.00", "858.00"],
            ["Ergonomic Mesh Chair", "3", "249.50", "748.50"],
            ["USB-C Thunderbolt Dock", "4", "129.00", "516.00"],
            ["Mechanical Keyboard", "4", "89.00", "356.00"],
            ["Braided Cable Pack", "10", "14.99", "149.90"],
            ["Sales Tax (8.25%)", "1", "216.84", "216.84"],
            ["Shipping & Delivery", "1", "45.00", "45.00"],
            ["GRAND TOTAL", "25", "-", "2,890.24"],
          ],
        },
        wordDocument: {
          title: "Apex Hardware Store - Commercial Tax Invoice",
          sections: [
            {
              heading: "1. Transaction Summary & Invoice Details",
              paragraphs: [
                "Invoice Number: INV-2026-8891 | Date: September 12, 2026",
                "Customer: Global Tech Innovations Inc. (Tax ID: US-89921402)",
                "This document records the official commercial transaction for corporate workspace hardware and peripherals. All goods received in sound commercial condition.",
              ],
              bullets: [
                "Payment Method: Corporate Visa ending in 4109",
                "Payment Status: Paid in Full ($2,890.24)",
                "Warranty: 2-year enterprise on-site replacement included",
              ],
            },
            {
              heading: "2. Equipment & Quantity Specifications",
              paragraphs: [
                "The procurement package equips two engineering workstations with Ultra-Wide 4K displays and ergonomic seating, along with high-throughput Thunderbolt docking accessories.",
              ],
              bullets: [
                "2x Ultra-Wide 4K Monitors ($858.00)",
                "3x Ergonomic Mesh Chairs ($748.50)",
                "4x USB-C Thunderbolt Docks ($516.00)",
                "4x Mechanical Keyboards ($356.00)",
                "10x Braided Cable Packs ($149.90)",
              ],
            },
          ],
        },
        pictureCard: {
          headline: "Apex Hardware Store Invoice",
          subtitle: "Total: $2,890.24 • Paid in Full",
          bodySnippet:
            "Itemized equipment procurement for Global Tech Innovations Inc. Ultra-wide displays, ergonomic chairs, and Thunderbolt docking stations.",
          badge: "Tax Invoice #8891",
          quoteAuthor: "Apex Hardware Corp",
          accentColor: "#f59e0b",
        },
        createdAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
        cloudSynced: true,
        cloudProvider: "Google Drive",
        fileSize: 14200,
        sortPriority: 1,
      };

      setDocuments([initialDoc]);
      setActiveDocument(initialDoc);
      setCloudStats((prev) => ({
        ...prev,
        usedBytes: 14200,
        fileCount: 1,
      }));

      // Sync initial seed to server cloud storage
      try {
        fetch("/api/cloud-files", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: initialDoc.id,
            name: initialDoc.name,
            category: initialDoc.category,
            tags: initialDoc.tags,
            format: "word",
            ocrText: initialDoc.extractedRawText,
            tableData: initialDoc.worksheet,
            wordContent: initialDoc.wordDocument.title,
            folderPath: initialDoc.folderPath,
            provider: initialDoc.cloudProvider,
            fileSize: initialDoc.fileSize,
          }),
        });
      } catch (err) {
        // silent
      }
    }

    initData();

    // Check if user came with ?plan= or returned from success.html with paidPlan / isPremium
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlPlan = urlParams.get("plan");
      const storedPlan = localStorage.getItem("paidPlan") || localStorage.getItem("plan");
      const effectivePlan = urlPlan || storedPlan;

      if (localStorage.getItem("isPremium") === "true" || urlPlan) {
        localStorage.setItem("isPremium", "true");
        if (effectivePlan) {
          localStorage.setItem("paidPlan", effectivePlan);
          localStorage.setItem("plan", effectivePlan);
        }
        if (!localStorage.getItem("paidAt")) {
          localStorage.setItem("paidAt", Date.now().toString());
        }

        if (effectivePlan === "starter") {
          addExtraPaidUses(100);
        } else if (effectivePlan === "ultra" || effectivePlan === "enterprise") {
          setEnterpriseActive(true);
        }
        addVipDays(30);
        refreshState();

        if (urlPlan || (localStorage.getItem("justUnlocked") !== "true")) {
          localStorage.setItem("justUnlocked", "true");
          setNotification({
            type: "success",
            message: `🎉 Bayaran Berjaya! Pelan ${(effectivePlan || "VIP").toUpperCase()} telah diaktifkan secara automatik (Auto-Unlock).`,
          });
        }
      }
    } catch {
      // silent
    }
  }, []);

  // Process Image OCR
  const handleProcessImage = async (
    imageBase64: string,
    mimeType: string,
    filename: string
  ) => {
    // Quota check for guests
    const allowed = consumeUsage();
    if (!allowed) {
      setIsUpgradeModalOpen(true);
      return;
    }

    setIsLoading(true);
    setLoadingStep("Extracting text and analyzing document layout with Gemini Vision...");

    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "OCR processing failed.");
      }

      const result = await response.json();
      const ocrData = result.data;

      setLoadingStep("Structuring Picture, Worksheet, and Word formats...");

      const newDoc: ConvertedDocument = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: ocrData.documentTitle || filename.replace(/\.[^/.]+$/, ""),
        category: ocrData.category || "General Documents",
        tags: ocrData.tags || ["ocr", "converted"],
        suggestedFolder: ocrData.suggestedFolder || "Documents/Auto-Sorted",
        folderPath: ocrData.suggestedFolder || "Documents/Auto-Sorted",
        confidence: ocrData.confidence || 97,
        language: ocrData.language || "English",
        summary: ocrData.summary || "OCR extracted document content.",
        extractedRawText: ocrData.extractedRawText || "",
        worksheet: ocrData.worksheet || {
          sheetName: "Extracted Sheet",
          headers: ["Column 1", "Column 2"],
          rows: [["Data A", "Data B"]],
        },
        wordDocument: ocrData.wordDocument || {
          title: ocrData.documentTitle || filename,
          sections: [
            {
              heading: "Overview",
              paragraphs: [ocrData.summary || ""],
              bullets: [],
            },
          ],
        },
        pictureCard: ocrData.pictureCard || {
          headline: ocrData.documentTitle || filename,
          subtitle: ocrData.category || "Document",
          bodySnippet: ocrData.summary || "",
          badge: ocrData.category || "OCR",
        },
        inputImagePreview: imageBase64,
        createdAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
        cloudSynced: true,
        cloudProvider: cloudStats.provider as any,
        fileSize: Math.max(2048, imageBase64.length / 2),
        sortPriority: 1,
      };

      // Auto-sync to Cloud Storage backend
      await syncSingleDocToCloud(newDoc);

      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocument(newDoc);
      setActiveTab("converter");

      showToast(
        `OCR Completed! Converted to Picture, Worksheet & Word, auto-sorted into "${newDoc.folderPath}"`,
        "success"
      );
    } catch (err: any) {
      console.error("OCR Error:", err);
      showToast(err.message || "Failed to process image.", "error");
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  // Process Text Input
  const handleProcessText = async (text: string, title?: string) => {
    setIsLoading(true);
    setLoadingStep("Structuring text into Picture, Worksheet, and Word formats...");

    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textInput: text }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Text structuring failed.");
      }

      const result = await response.json();
      const ocrData = result.data;

      const docName =
        title ||
        ocrData.documentTitle ||
        text.split("\n")[0]?.slice(0, 40) ||
        "Converted Document";

      const newDoc: ConvertedDocument = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: docName,
        category: ocrData.category || "General Documents",
        tags: ocrData.tags || ["converted"],
        suggestedFolder: ocrData.suggestedFolder || "Documents/Auto-Sorted",
        folderPath: ocrData.suggestedFolder || "Documents/Auto-Sorted",
        confidence: 99,
        language: ocrData.language || "English",
        summary: ocrData.summary || "Structured document content.",
        extractedRawText: text,
        worksheet: ocrData.worksheet || {
          sheetName: "Sheet1",
          headers: ["Item", "Value"],
          rows: [["Row 1", "Value 1"]],
        },
        wordDocument: ocrData.wordDocument || {
          title: docName,
          sections: [
            {
              heading: "Overview",
              paragraphs: [ocrData.summary || text.slice(0, 200)],
              bullets: [],
            },
          ],
        },
        pictureCard: ocrData.pictureCard || {
          headline: docName,
          subtitle: ocrData.category,
          bodySnippet: ocrData.summary || text.slice(0, 180),
          badge: ocrData.category,
        },
        createdAt: new Date().toISOString(),
        lastSyncedAt: new Date().toISOString(),
        cloudSynced: true,
        cloudProvider: cloudStats.provider as any,
        fileSize: Math.max(1024, text.length * 3),
        sortPriority: 1,
      };

      await syncSingleDocToCloud(newDoc);

      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocument(newDoc);
      setActiveTab("converter");

      showToast(
        `Document converted & auto-sorted into "${newDoc.folderPath}"!`,
        "success"
      );
    } catch (err: any) {
      console.error("Text Structuring Error:", err);
      showToast(err.message || "Failed to process text.", "error");
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  // Helper to save a single document to cloud
  const syncSingleDocToCloud = async (doc: ConvertedDocument) => {
    try {
      const res = await fetch("/api/cloud-files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: doc.id,
          name: doc.name,
          category: doc.category,
          tags: doc.tags,
          format: "word",
          ocrText: doc.extractedRawText,
          tableData: doc.worksheet,
          wordContent: doc.wordDocument?.title,
          folderPath: doc.folderPath,
          provider: cloudStats.provider,
          fileSize: doc.fileSize,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCloudStats((prev) => ({
          ...prev,
          fileCount: prev.fileCount + 1,
          usedBytes: prev.usedBytes + doc.fileSize,
          lastSyncTime: new Date().toISOString(),
        }));
      }
    } catch (e) {
      console.warn("Cloud sync warning:", e);
    }
  };

  // Explicit Save to Cloud from Converter tab
  const handleSaveToCloud = async (
    format: "picture" | "worksheet" | "word",
    customName?: string
  ) => {
    if (!activeDocument) return;
    setIsSavingCloud(true);
    try {
      const updatedDoc: ConvertedDocument = {
        ...activeDocument,
        name: customName || activeDocument.name,
        cloudSynced: true,
        cloudProvider: cloudStats.provider as any,
        lastSyncedAt: new Date().toISOString(),
      };

      await fetch("/api/cloud-files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: updatedDoc.id,
          name: updatedDoc.name,
          category: updatedDoc.category,
          tags: updatedDoc.tags,
          format,
          ocrText: updatedDoc.extractedRawText,
          tableData: updatedDoc.worksheet,
          wordContent: updatedDoc.wordDocument.title,
          folderPath: updatedDoc.folderPath,
          provider: cloudStats.provider,
          fileSize: updatedDoc.fileSize,
        }),
      });

      setDocuments((prev) =>
        prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
      );
      setActiveDocument(updatedDoc);

      showToast(
        `Successfully synced ${format.toUpperCase()} version to ${cloudStats.provider} under "${updatedDoc.folderPath}"!`,
        "success"
      );
    } catch (err: any) {
      showToast("Cloud sync failed. Please try again.", "error");
    } finally {
      setIsSavingCloud(false);
    }
  };

  // Run Batch Automated Sorting
  const handleBatchAutoSort = async () => {
    if (documents.length === 0) return;
    setIsAutoSorting(true);
    try {
      const res = await fetch("/api/auto-sort", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: documents.map((d) => ({
            id: d.id,
            name: d.name,
            category: d.category,
            format: "word",
            summary: d.summary,
            folderPath: d.folderPath,
          })),
        }),
      });

      if (!res.ok) throw new Error("Auto-sort engine returned an error.");

      const data = await res.json();
      const sortedMap = new Map<string, any>();
      (data.sortedFiles || []).forEach((item: any) => {
        sortedMap.set(item.id, item);
      });

      const reOrganized = documents.map((doc) => {
        const sortingInfo = sortedMap.get(doc.id);
        if (sortingInfo) {
          return {
            ...doc,
            folderPath: sortingInfo.folderPath || doc.folderPath,
            tags: Array.from(new Set([...doc.tags, ...(sortingInfo.tags || [])])),
            sortPriority: sortingInfo.sortPriority || doc.sortPriority,
          };
        }
        return doc;
      });

      setDocuments(reOrganized);
      if (activeDocument) {
        const updatedActive = reOrganized.find((d) => d.id === activeDocument.id);
        if (updatedActive) setActiveDocument(updatedActive);
      }

      showToast(
        `Automated sorting completed! ${documents.length} files organized into Smart Folders.`,
        "success"
      );
    } catch (err: any) {
      console.error("Auto sort error:", err);
      showToast("Failed to run automated sorting.", "error");
    } finally {
      setIsAutoSorting(false);
    }
  };

  // Sync All Files to Cloud
  const handleSyncAll = async () => {
    setIsSyncingAll(true);
    try {
      const res = await fetch("/api/cloud-files/batch-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: documents.map((d) => ({
            id: d.id,
            name: d.name,
            category: d.category,
            tags: d.tags,
            format: "word",
            ocrText: d.extractedRawText,
            tableData: d.worksheet,
            wordContent: d.wordDocument.title,
            folderPath: d.folderPath,
            provider: cloudStats.provider,
            fileSize: d.fileSize,
          })),
          provider: cloudStats.provider,
        }),
      });

      if (res.ok) {
        const now = new Date().toISOString();
        setDocuments((prev) =>
          prev.map((d) => ({
            ...d,
            cloudSynced: true,
            lastSyncedAt: now,
            cloudProvider: cloudStats.provider as any,
          }))
        );

        setCloudStats((prev) => ({
          ...prev,
          fileCount: documents.length,
          lastSyncTime: now,
        }));

        showToast(
          `All ${documents.length} files successfully synchronized to ${cloudStats.provider}!`,
          "success"
        );
      }
    } catch (err) {
      showToast("Failed to sync all files to cloud.", "error");
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleDeleteDocument = async (id: string) => {
    try {
      await fetch(`/api/cloud-files/${id}`, { method: "DELETE" });
    } catch (e) {
      // silent
    }
    const filtered = documents.filter((d) => d.id !== id);
    setDocuments(filtered);
    if (activeDocument?.id === id) {
      setActiveDocument(filtered[0] || null);
    }
    showToast("Document removed from library.", "info");
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex flex-col font-sans antialiased">
      {/* Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cloudStats={cloudStats}
        onBatchAutoSort={handleBatchAutoSort}
        isAutoSorting={isAutoSorting}
        onSyncAll={handleSyncAll}
        isSyncingAll={isSyncingAll}
        isAdmin={isAdmin}
        isVip={isVip}
        extraPaidUses={extraPaidUses}
        remainingFreeUses={remainingFreeUses}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
        onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
        onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
      />

      {/* PWA Download Notice Banner (Always visible and easy to spot!) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-indigo-500/30 text-slate-200 px-3 sm:px-6 py-2.5 text-xs shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center space-x-2.5 text-center sm:text-left">
            <span className="flex h-2.5 w-2.5 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-slate-300">
              <strong className="text-white font-semibold">📱 手机 / 电脑 App 下载：</strong>
              本软件可直接下载到手机桌面，免去应用商城搜索，秒开全屏运行！
            </span>
          </div>
          <button
            onClick={() => setIsInstallModalOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all active:scale-95 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>📥 点击查看下载 / 安装到桌面教程</span>
          </button>
        </div>
      </div>

      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md animate-in slide-in-from-bottom-5">
          <div
            className={`p-4 rounded-2xl shadow-xl border flex items-center space-x-3 text-xs font-medium ${
              notification.type === "success"
                ? "bg-emerald-900 text-emerald-50 border-emerald-700"
                : notification.type === "error"
                ? "bg-rose-900 text-rose-50 border-rose-700"
                : "bg-slate-900 text-slate-50 border-slate-700"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : notification.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            ) : (
              <Cloud className="w-4 h-4 text-indigo-300 shrink-0" />
            )}
            <span className="leading-snug">{notification.message}</span>
          </div>
        </div>
      )}

      {/* Main Studio View when PDF Editor active */}
      {activeTab === "pdf-editor" ? (
        <PdfEditorStudio onBackToOcr={() => setActiveTab("converter")} />
      ) : (
        /* Main Container */
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === "converter" ? (
          <div className="space-y-8">
            {/* OCR Upload & Input Section */}
            <OcrUploadSection
              onProcessImage={handleProcessImage}
              onProcessText={handleProcessText}
              isLoading={isLoading}
              loadingStep={loadingStep}
              onOpenPdfEditor={() => setActiveTab("pdf-editor")}
            />

            {/* Converted Document Output with 3 Format Converters */}
            {activeDocument ? (
              <OcrResultPanel
                document={activeDocument}
                onUpdateDocument={(updated) => {
                  setActiveDocument(updated);
                  setDocuments((prev) =>
                    prev.map((d) => (d.id === updated.id ? updated : d))
                  );
                }}
                onSaveToCloud={handleSaveToCloud}
                isSavingCloud={isSavingCloud}
              />
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-8">
                <Sparkles className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Ready for OCR Document Processing
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload an image scan above or click any sample demo to inspect Picture, Worksheet, and Word outputs.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Cloud Library & Automated Sorting Tab */
          <CloudLibrarySection
            documents={documents}
            activeDocument={activeDocument}
            onSelectDocument={(doc) => {
              setActiveDocument(doc);
              setActiveTab("converter");
            }}
            onDeleteDocument={handleDeleteDocument}
            onBatchAutoSort={handleBatchAutoSort}
            isAutoSorting={isAutoSorting}
            onSyncAll={handleSyncAll}
            isSyncingAll={isSyncingAll}
            cloudStats={cloudStats}
            onChangeProvider={(provider) => {
              setCloudStats((prev) => ({ ...prev, provider }));
              showToast(`Connected cloud storage provider set to ${provider}`, "info");
            }}
          />
        )}
      </main>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-800">DocuMorph OCR</span>
              <span>•</span>
              <span className="font-semibold text-indigo-700">PAVILION VENTURE ENTERPRISE</span>
              <span className="hidden sm:inline">•</span>
              <span className="text-slate-400">Picture, Worksheet & Word Multi-Format Engine</span>
            </div>

            {/* Compliance & Legal Navigation */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
              <button
                onClick={() => {
                  setLegalInitialTab("company");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-indigo-600 transition-colors"
              >
                企业资质与联系
              </button>
              <button
                onClick={() => {
                  setLegalInitialTab("refund");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-indigo-600 transition-colors"
              >
                退款与取消政策
              </button>
              <button
                onClick={() => {
                  setLegalInitialTab("terms");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-indigo-600 transition-colors"
              >
                服务条款
              </button>
              <button
                onClick={() => {
                  setLegalInitialTab("privacy");
                  setIsLegalModalOpen(true);
                }}
                className="hover:text-indigo-600 transition-colors"
              >
                隐私政策
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span>Official Domain: <a href="https://pavilionventure.com" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">pavilionventure.com</a></span>
              <span>|</span>
              <span>Email: <a href="mailto:pavilionventureenterprise@gmail.com" className="text-slate-600 hover:underline">pavilionventureenterprise@gmail.com</a></span>
              <span>|</span>
              <span>WhatsApp: <a href="https://wa.me/60166787883" target="_blank" rel="noreferrer" className="text-emerald-600 font-medium hover:underline">+6016-678 7883</a></span>
            </div>
            <div>
              <span>© {new Date().getFullYear()} PAVILION VENTURE ENTERPRISE. All Rights Reserved.</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Admin Founder Master Key Modal */}
      <AdminAccessModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        isAdmin={isAdmin}
        onUnlock={unlockAdmin}
        onLock={lockAdmin}
        guestUsageCount={guestUsageCount}
        remainingFreeUses={remainingFreeUses}
        onRefreshQuota={refreshState}
      />

      {/* Guest Paywall Upgrade Modal */}
      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        onOpenAdmin={() => {
          setIsUpgradeModalOpen(false);
          setIsAdminModalOpen(true);
        }}
        onSuccessRefresh={refreshState}
      />

      {/* Legal & Policy Compliance Modal */}
      <LegalPolicyModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        initialTab={legalInitialTab}
      />

      {/* PWA Download / Install App Modal */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Brand Official Avatar Viewer & Downloader Modal */}
      <AvatarViewerModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />

      {/* 24/7 Dedicated AI Customer Support Assistant */}
      <AiCustomerSupportWidget />
    </div>
  );
}
