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
import { initMetaPixel } from "./services/metaPixelService";

export default function App() {
  const [activeTab, setActiveTab] = useState<"converter" | "pdf-editor" | "cloud-library">("converter");
  const [documents, setDocuments] = useState<ConvertedDocument[]>([]);
  const [activeDocument, setActiveDocument] = useState<ConvertedDocument | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [isAutoSorting, setIsAutoSorting] = useState(false);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);

  const { isAdmin, isVip, extraPaidUses, guestUsageCount, remainingFreeUses, consumeUsage, unlockAdmin, lockAdmin, refreshState } = useAdminAccess();
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<"terms" | "privacy" | "refund" | "company">("company");

  const [cloudStats, setCloudStats] = useState<CloudStorageStats>({
    usedBytes: 1024 * 1024 * 1.8,
    totalCapacityBytes: 15 * 1024 * 1024 * 1024,
    fileCount: 0,
    lastSyncTime: new Date().toISOString(),
    provider: "Google Drive",
  });

  const cleanErrorMessage = (rawMsg: string): string => {
    try {
      const jsonMatch = rawMsg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.error?.message) return parsed.error.message;
      }
    } catch (_) {}
    if (rawMsg.includes("503") || rawMsg.includes("UNAVAILABLE") || rawMsg.includes("high demand")) {
      return "The AI vision model is experiencing high demand. Please try again in a few moments.";
    }
    return rawMsg;
  };

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const cleanMsg = cleanErrorMessage(message);
    setNotification({ type, message: cleanMsg });
    setTimeout(() => setNotification((curr) => (curr?.message === cleanMsg? null : curr)), 6000);
  };

  useEffect(() => { initMetaPixel(); }, []);

  // === 修复版：支付回来立即解锁 ===
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get("payment");
      const sessionId = params.get("session_id");
      const plan = params.get("plan") || localStorage.getItem("paidPlan");

      const shouldUnlock = payment === "success" || (sessionId && plan);
      if (shouldUnlock && plan) {
        if (plan === "enterprise" || plan === "ultra") {
          setEnterpriseActive(true);
          addVipDays(30);
          showToast("🚀 支付成功！已为您开通【企业旗舰版】30天无限用量特权！", "success");
        } else if (plan === "pro" || plan === "vip_monthly") {
          addVipDays(30);
          showToast("👑 支付成功！已激活【专业版 Pro】30天无限次！", "success");
        } else {
          addExtraPaidUses(100);
          addVipDays(30);
          showToast("🎉 支付成功！已充值【入门版】100次额度！", "success");
        }
        localStorage.setItem("isPremium", "true");
        localStorage.setItem("paidPlan", plan);
        localStorage.setItem("plan", plan);
        localStorage.setItem("paidAt", Date.now().toString());
        refreshState();
        window.history.replaceState({}, document.title, window.location.pathname);
        if (sessionId) {
          fetch(`/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`).catch(()=>{});
        }
      } else if (payment === "cancelled") {
        showToast("您已取消支付", "info");
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    async function initData() {
      try {
        const res = await fetch("/api/cloud-files");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.files) && data.files.length > 0) {
            const mapped: ConvertedDocument[] = data.files.map((f: any) => ({
              id: f.id, name: f.name, category: f.category, tags: f.tags || ["ocr"],
              suggestedFolder: f.folderPath || "Documents/Auto-Sorted", folderPath: f.folderPath || "Documents/Auto-Sorted",
              confidence: 98, language: "English", summary: f.ocrText.slice(0, 160), extractedRawText: f.ocrText,
              worksheet: f.tableData || { sheetName: "Sheet1", headers: ["Item", "Qty", "Total"], rows: [["Item 1", "1", "100"]] },
              wordDocument: { title: f.name, sections: [{ heading: "Document Overview", paragraphs: [f.ocrText.slice(0, 300)], bullets: ["Auto-sorted document record"] }] },
              pictureCard: { headline: f.name, subtitle: f.category, bodySnippet: f.ocrText.slice(0, 200), badge: f.category, quoteAuthor: "DocuMorph OCR" },
              createdAt: f.createdAt, lastSyncedAt: f.lastSyncedAt, cloudSynced: true, cloudProvider: f.provider, fileSize: f.fileSize || 4096, sortPriority: f.sortRank || 1,
            }));
            setDocuments(mapped); setActiveDocument(mapped[0]);
            setCloudStats((prev) => ({...prev, usedBytes: data.quotaUsedBytes || prev.usedBytes, fileCount: mapped.length })); return;
          }
        }
      } catch (e) {}
      const initialDoc: ConvertedDocument = {
        id: "seed-apex-invoice", name: "Apex Hardware Store Receipt & Tax Invoice", category: "Invoices & Receipts",
        tags: ["finance", "tax2026", "invoice", "receipt", "hardware"], suggestedFolder: "Finance & Accounting/Invoices", folderPath: "Finance & Accounting/Invoices",
        confidence: 99, language: "English", summary: "Itemized corporate hardware store purchase totaling $2,890.24",
        extractedRawText: SAMPLE_PRESETS[0].textInput,
        worksheet: { sheetName: "Invoice Breakdown", headers: ["Item Description", "Qty", "Unit Price ($)", "Total ($)"], rows: [["Ultra-Wide 4K Monitor", "2", "429.00", "858.00"],["Ergonomic Mesh Chair", "3", "249.50", "748.50"],["USB-C Thunderbolt Dock", "4", "129.00", "516.00"],["Mechanical Keyboard", "4", "89.00", "356.00"],["Braided Cable Pack", "10", "14.99", "149.90"],["GRAND TOTAL", "25", "-", "2,890.24"]] },
        wordDocument: { title: "Apex Hardware Store - Commercial Tax Invoice", sections: [{ heading: "1. Transaction Summary", paragraphs: ["Invoice Number: INV-2026-8891 | Date: September 12, 2026"], bullets: ["Payment Status: Paid in Full ($2,890.24)"] }] },
        pictureCard: { headline: "Apex Hardware Store Invoice", subtitle: "Total: $2,890.24 • Paid in Full", bodySnippet: "Itemized equipment procurement", badge: "Tax Invoice #8891", quoteAuthor: "Apex Hardware Corp", accentColor: "#f59e0b" },
        createdAt: new Date().toISOString(), lastSyncedAt: new Date().toISOString(), cloudSynced: true, cloudProvider: "Google Drive", fileSize: 14200, sortPriority: 1,
      };
      setDocuments([initialDoc]); setActiveDocument(initialDoc);
      setCloudStats((prev) => ({...prev, usedBytes: 14200, fileCount: 1 }));
    }
    initData();
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlPlan = urlParams.get("plan");
      const storedPlan = localStorage.getItem("paidPlan") || localStorage.getItem("plan");
      const effectivePlan = urlPlan || storedPlan;
      if (localStorage.getItem("isPremium") === "true" || urlPlan) {
        localStorage.setItem("isPremium", "true");
        if (effectivePlan) { localStorage.setItem("paidPlan", effectivePlan); localStorage.setItem("plan", effectivePlan); }
        if (!localStorage.getItem("paidAt")) localStorage.setItem("paidAt", Date.now().toString());
        if (effectivePlan === "starter") addExtraPaidUses(100);
        else if (effectivePlan === "ultra" || effectivePlan === "enterprise") setEnterpriseActive(true);
        addVipDays(30); refreshState();
      }
    } catch {}
  }, []);

  const handleProcessImage = async (imageBase64: string, mimeType: string, filename: string) => {
    const allowed = consumeUsage(); if (!allowed) { setIsUpgradeModalOpen(true); return; }
    setIsLoading(true); setLoadingStep("Extracting text and analyzing document layout with Gemini Vision...");
    try {
      const response = await fetch("/api/ocr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageBase64, mimeType }) });
      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error || "OCR processing failed."); }
      const result = await response.json(); const ocrData = result.data; setLoadingStep("Structuring Picture, Worksheet, and Word formats...");
      const newDoc: ConvertedDocument = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, name: ocrData.documentTitle || filename.replace(/\.[^/.]+$/, ""),
        category: ocrData.category || "General Documents", tags: ocrData.tags || ["ocr", "converted"], suggestedFolder: ocrData.suggestedFolder || "Documents/Auto-Sorted", folderPath: ocrData.suggestedFolder || "Documents/Auto-Sorted",
        confidence: ocrData.confidence || 97, language: ocrData.language || "English", summary: ocrData.summary || "OCR extracted document content.", extractedRawText: ocrData.extractedRawText || "",
        worksheet: ocrData.worksheet || { sheetName: "Extracted Sheet", headers: ["Column 1", "Column 2"], rows: [["Data A", "Data B"]] },
        wordDocument: ocrData.wordDocument || { title: ocrData.documentTitle || filename, sections: [{ heading: "Overview", paragraphs: [ocrData.summary || ""], bullets: [] }] },
        pictureCard: ocrData.pictureCard || { headline: ocrData.documentTitle || filename, subtitle: ocrData.category || "Document", bodySnippet: ocrData.summary || "", badge: ocrData.category || "OCR" },
        inputImagePreview: imageBase64, createdAt: new Date().toISOString(), lastSyncedAt: new Date().toISOString(), cloudSynced: true, cloudProvider: cloudStats.provider as any,
        fileSize: Math.max(2048, imageBase64.length / 2), sortPriority: 1,
      };
      await syncSingleDocToCloud(newDoc); setDocuments((prev) => [newDoc,...prev]); setActiveDocument(newDoc); setActiveTab("converter");
      showToast(`OCR Completed! Converted to Picture, Worksheet & Word, auto-sorted into "${newDoc.folderPath}"`, "success");
    } catch (err: any) { showToast(err.message || "Failed to process image.", "error"); } finally { setIsLoading(false); setLoadingStep(""); }
  };

  const handleProcessText = async (text: string, title?: string) => {
    setIsLoading(true); setLoadingStep("Structuring text into Picture, Worksheet, and Word formats...");
    try {
      const response = await fetch("/api/ocr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ textInput: text }) });
      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.error || "Text structuring failed."); }
      const result = await response.json(); const ocrData = result.data;
      const docName = title || ocrData.documentTitle || text.split("\n")[0]?.slice(0, 40) || "Converted Document";
      const newDoc: ConvertedDocument = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, name: docName, category: ocrData.category || "General Documents", tags: ocrData.tags || ["converted"],
        suggestedFolder: ocrData.suggestedFolder || "Documents/Auto-Sorted", folderPath: ocrData.suggestedFolder || "Documents/Auto-Sorted", confidence: 99, language: ocrData.language || "English",
        summary: ocrData.summary || "Structured document content.", extractedRawText: text,
        worksheet: ocrData.worksheet || { sheetName: "Sheet1", headers: ["Item", "Value"], rows: [["Row 1", "Value 1"]] },
        wordDocument: ocrData.wordDocument || { title: docName, sections: [{ heading: "Overview", paragraphs: [ocrData.summary || text.slice(0, 200)], bullets: [] }] },
        pictureCard: ocrData.pictureCard || { headline: docName, subtitle: ocrData.category, bodySnippet: ocrData.summary || text.slice(0, 180), badge: ocrData.category },
        createdAt: new Date().toISOString(), lastSyncedAt: new Date().toISOString(), cloudSynced: true, cloudProvider: cloudStats.provider as any, fileSize: Math.max(1024, text.length * 3), sortPriority: 1,
      };
      await syncSingleDocToCloud(newDoc); setDocuments((prev) => [newDoc,...prev]); setActiveDocument(newDoc); setActiveTab("converter");
      showToast(`Document converted & auto-sorted into "${newDoc.folderPath}"!`, "success");
    } catch (err: any) { showToast(err.message || "Failed to process text.", "error"); } finally { setIsLoading(false); setLoadingStep(""); }
  };

  const syncSingleDocToCloud = async (doc: ConvertedDocument) => {
    try {
      await fetch("/api/cloud-files", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: doc.id, name: doc.name, category: doc.category, tags: doc.tags, format: "word", ocrText: doc.extractedRawText, tableData: doc.worksheet, wordContent: doc.wordDocument?.title, folderPath: doc.folderPath, provider: cloudStats.provider, fileSize: doc.fileSize }) });
      setCloudStats((prev) => ({...prev, fileCount: prev.fileCount + 1, usedBytes: prev.usedBytes + doc.fileSize, lastSyncTime: new Date().toISOString() }));
    } catch (e) {}
  };

  const handleSaveToCloud = async (format: "picture" | "worksheet" | "word", customName?: string) => {
    if (!activeDocument) return; setIsSavingCloud(true);
    try {
      const updatedDoc: ConvertedDocument = {...activeDocument, name: customName || activeDocument.name, cloudSynced: true, cloudProvider: cloudStats.provider as any, lastSyncedAt: new Date().toISOString() };
      await fetch("/api/cloud-files", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: updatedDoc.id, name: updatedDoc.name, category: updatedDoc.category, tags: updatedDoc.tags, format, ocrText: updatedDoc.extractedRawText, tableData: updatedDoc.worksheet, wordContent: updatedDoc.wordDocument.title, folderPath: updatedDoc.folderPath, provider: cloudStats.provider, fileSize: updatedDoc.fileSize }) });
      setDocuments((prev) => prev.map((d) => (d.id === updatedDoc.id? updatedDoc : d))); setActiveDocument(updatedDoc);
      showToast(`Successfully synced ${format.toUpperCase()} version to ${cloudStats.provider}!`, "success");
    } catch (err: any) { showToast("Cloud sync failed.", "error"); } finally { setIsSavingCloud(false); }
  };

  const handleBatchAutoSort = async () => {
    if (documents.length === 0) return; setIsAutoSorting(true);
    try {
      const res = await fetch("/api/auto-sort", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files: documents.map((d) => ({ id: d.id, name: d.name, category: d.category, format: "word", summary: d.summary, folderPath: d.folderPath })) }) });
      if (!res.ok) throw new Error("Auto-sort engine returned an error.");
      const data = await res.json
