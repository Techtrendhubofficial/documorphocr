import React, { useState } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Cloud,
  CheckCircle2,
  Trash2,
  Download,
  Search,
  Filter,
  Sparkles,
  ArrowUpDown,
  FolderSync,
  Tag,
  ExternalLink,
  HardDrive,
  Eye,
} from "lucide-react";
import { ConvertedDocument, CloudStorageStats } from "../types";
import { exportToXLSX } from "../utils/xlsxExport";
import { generateDocxBlob, downloadBlob } from "../utils/docxExport";
import { downloadCanvasAsImage } from "../utils/canvasExport";

interface CloudLibrarySectionProps {
  documents: ConvertedDocument[];
  activeDocument: ConvertedDocument | null;
  onSelectDocument: (doc: ConvertedDocument) => void;
  onDeleteDocument: (id: string) => void;
  onBatchAutoSort: () => void;
  isAutoSorting: boolean;
  onSyncAll: () => void;
  isSyncingAll: boolean;
  cloudStats: CloudStorageStats;
  onChangeProvider: (provider: string) => void;
}

export const CloudLibrarySection: React.FC<CloudLibrarySectionProps> = ({
  documents,
  activeDocument,
  onSelectDocument,
  onDeleteDocument,
  onBatchAutoSort,
  isAutoSorting,
  onSyncAll,
  isSyncingAll,
  cloudStats,
  onChangeProvider,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"date" | "category" | "name" | "confidence">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Extract smart folders list from documents
  const folderCounts: Record<string, number> = {};
  for (const doc of documents) {
    const f = doc.folderPath || "Documents/Unsorted";
    folderCounts[f] = (folderCounts[f] || 0) + 1;
  }
  const folderList = Object.keys(folderCounts).sort();

  // Filter documents
  const filteredDocs = documents.filter((doc) => {
    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = doc.name.toLowerCase().includes(q);
      const matchText = doc.extractedRawText.toLowerCase().includes(q);
      const matchTag = doc.tags.some((t) => t.toLowerCase().includes(q));
      const matchCat = doc.category.toLowerCase().includes(q);
      if (!matchName && !matchText && !matchTag && !matchCat) return false;
    }

    // Folder
    if (selectedFolder !== "ALL") {
      if (doc.folderPath !== selectedFolder) return false;
    }

    // Format
    if (selectedFormat !== "ALL") {
      // Check if format matches
      if (selectedFormat === "picture" && !doc.pictureCard) return false;
      if (selectedFormat === "worksheet" && (!doc.worksheet || !doc.worksheet.headers.length)) return false;
      if (selectedFormat === "word" && (!doc.wordDocument || !doc.wordDocument.sections.length)) return false;
    }

    return true;
  });

  // Sort documents
  const sortedDocs = [...filteredDocs].sort((a, b) => {
    let comp = 0;
    if (sortBy === "date") {
      comp = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } else if (sortBy === "category") {
      comp = a.category.localeCompare(b.category);
    } else if (sortBy === "name") {
      comp = a.name.localeCompare(b.name);
    } else if (sortBy === "confidence") {
      comp = (b.confidence || 0) - (a.confidence || 0);
    }
    return sortOrder === "asc" ? -comp : comp;
  });

  const handleDownloadDoc = async (doc: ConvertedDocument, format: "picture" | "worksheet" | "word") => {
    if (format === "worksheet" && doc.worksheet) {
      exportToXLSX(doc.worksheet, `${doc.name.replace(/\s+/g, "_")}.xlsx`);
    } else if (format === "word" && doc.wordDocument) {
      const blob = await generateDocxBlob(doc.wordDocument, doc.summary);
      downloadBlob(blob, `${doc.name.replace(/\s+/g, "_")}.docx`);
    } else {
      // Download raw text as fallback or select doc
      onSelectDocument(doc);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const quotaPercent = Math.min(
    100,
    parseFloat(((cloudStats.usedBytes / cloudStats.totalCapacityBytes) * 100).toFixed(4))
  );

  return (
    <div className="space-y-6">
      {/* Cloud Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-6 md:p-8 rounded-3xl text-white shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 flex items-center space-x-1.5">
              <Cloud className="w-3.5 h-3.5" />
              <span>Integrated Cloud Storage Vault</span>
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>Automated Sorting Active</span>
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            Cloud Document Repository & Smart Folders
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Every converted OCR file is automatically analyzed, classified, and filed into dedicated Smart Folders. Fully synchronized with your connected cloud storage provider with search, tags, and multi-format exports.
          </p>
        </div>

        {/* Cloud Provider & Quota Card */}
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 shrink-0 min-w-[280px] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Cloud Provider:</span>
            <select
              value={cloudStats.provider}
              onChange={(e) => onChangeProvider(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="Google Drive">Google Drive (Cloud Sync)</option>
              <option value="Cloud Vault">Encrypted Cloud Vault</option>
              <option value="AWS S3">AWS S3 Bucket</option>
              <option value="Dropbox">Dropbox Workspace</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
              <span>Cloud Storage Quota</span>
              <span className="font-semibold text-white">
                {formatBytes(cloudStats.usedBytes)} / 15 GB
              </span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(2, quotaPercent)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-slate-700/60">
            <span>{documents.length} Files Auto-Sorted</span>
            <span className="flex items-center space-x-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Online & Synced</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Explorer Layout (Sidebar + Files Table) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Smart Folders Tree (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
            <div className="flex items-center justify-between px-2 py-1">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                <FolderSync className="w-4 h-4 text-indigo-600" />
                <span>Smart Folders</span>
              </h3>
              <button
                onClick={onBatchAutoSort}
                disabled={isAutoSorting}
                title="Run Automated Sorting Rule Engine"
                className="p-1 rounded text-indigo-600 hover:bg-indigo-50 transition-colors"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isAutoSorting ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="space-y-1 text-xs">
              <button
                onClick={() => setSelectedFolder("ALL")}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all ${
                  selectedFolder === "ALL"
                    ? "bg-indigo-600 text-white font-semibold shadow-xs"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <FolderOpen className="w-4 h-4" />
                  <span>All Converted Files</span>
                </div>
                <span
                  className={`text-[11px] px-2 py-0.2 rounded-full ${
                    selectedFolder === "ALL"
                      ? "bg-indigo-700 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {documents.length}
                </span>
              </button>

              {folderList.map((folder) => (
                <button
                  key={folder}
                  onClick={() => setSelectedFolder(folder)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all ${
                    selectedFolder === folder
                      ? "bg-indigo-600 text-white font-semibold shadow-xs"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center space-x-2 truncate">
                    <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="truncate">{folder}</span>
                  </div>
                  <span
                    className={`text-[11px] px-2 py-0.2 rounded-full shrink-0 ml-1.5 ${
                      selectedFolder === folder
                        ? "bg-indigo-700 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {folderCounts[folder]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Automated Sorting Rule Engine Card */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2">
            <span className="font-semibold text-slate-800 flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Automated Sorting Rules</span>
            </span>
            <p className="text-[11px] text-slate-500 leading-normal">
              Receipts & Invoices are routed to <span className="font-mono text-slate-700">Finance/Receipts</span>; Tabular reports are filed into <span className="font-mono text-slate-700">Spreadsheets</span>; Contracts and executive minutes are sorted into <span className="font-mono text-slate-700">Operations</span>.
            </p>
            <button
              onClick={onBatchAutoSort}
              disabled={isAutoSorting}
              className="w-full mt-2 py-2 px-3 rounded-xl bg-white border border-slate-300 hover:border-indigo-400 text-slate-800 font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <FolderSync className={`w-3.5 h-3.5 text-indigo-600 ${isAutoSorting ? "animate-spin" : ""}`} />
              <span>{isAutoSorting ? "Re-Sorting..." : "Re-Run Auto-Sorting Engine"}</span>
            </button>
          </div>
        </div>

        {/* Right Area: Search, Filter, and Files Grid (9 cols) */}
        <div className="lg:col-span-9 space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search OCR text, filename, tags, or categories..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Format Filter */}
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl text-xs font-medium text-slate-600">
              <button
                onClick={() => setSelectedFormat("ALL")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  selectedFormat === "ALL"
                    ? "bg-white text-slate-900 shadow-xs font-semibold"
                    : "hover:text-slate-900"
                }`}
              >
                All Formats
              </button>
              <button
                onClick={() => setSelectedFormat("picture")}
                className={`px-3 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                  selectedFormat === "picture"
                    ? "bg-white text-indigo-700 shadow-xs font-semibold"
                    : "hover:text-slate-900"
                }`}
              >
                <ImageIcon className="w-3 h-3 text-indigo-600" />
                <span>Picture</span>
              </button>
              <button
                onClick={() => setSelectedFormat("worksheet")}
                className={`px-3 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                  selectedFormat === "worksheet"
                    ? "bg-white text-emerald-700 shadow-xs font-semibold"
                    : "hover:text-slate-900"
                }`}
              >
                <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                <span>Worksheet</span>
              </button>
              <button
                onClick={() => setSelectedFormat("word")}
                className={`px-3 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                  selectedFormat === "word"
                    ? "bg-white text-blue-700 shadow-xs font-semibold"
                    : "hover:text-slate-900"
                }`}
              >
                <FileText className="w-3 h-3 text-blue-600" />
                <span>Word</span>
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-2 text-xs">
              <span className="text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-medium focus:outline-none"
              >
                <option value="date">Date Converted</option>
                <option value="category">Category</option>
                <option value="name">Name</option>
                <option value="confidence">OCR Confidence</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                title={`Order: ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Files List / Grid */}
          {sortedDocs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 mx-auto mb-3">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800">No documents found</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No converted files matched the current filters or folder. Convert a new scan in the OCR Converter tab!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedDocs.map((doc) => {
                const isActive = activeDocument?.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`bg-white rounded-2xl border p-5 transition-all relative flex flex-col justify-between ${
                      isActive
                        ? "border-indigo-600 ring-2 ring-indigo-500/20 shadow-sm"
                        : "border-slate-200/80 hover:border-slate-300 hover:shadow-sm"
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60 truncate">
                          {doc.category}
                        </span>

                        <div className="flex items-center space-x-1.5">
                          {doc.cloudSynced ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center space-x-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Synced</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500">
                              Local
                            </span>
                          )}
                        </div>
                      </div>

                      {/* File Title */}
                      <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                        {doc.name}
                      </h4>

                      {/* Auto-Sorted Folder path */}
                      <div className="mt-2 flex items-center space-x-1.5 text-xs text-amber-700 font-mono bg-amber-50/70 border border-amber-200/60 rounded-lg px-2.5 py-1">
                        <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">{doc.folderPath}</span>
                      </div>

                      {/* Snippet / Summary */}
                      <p className="text-xs text-slate-500 mt-2.5 line-clamp-2 leading-relaxed">
                        {doc.summary || doc.extractedRawText}
                      </p>

                      {/* Available Formats Icons */}
                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center space-x-3 text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">Formats:</span>
                        <span className="flex items-center space-x-1 text-indigo-600 font-medium">
                          <ImageIcon className="w-3 h-3" />
                          <span>Picture</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center space-x-1 text-emerald-600 font-medium">
                          <FileSpreadsheet className="w-3 h-3" />
                          <span>Worksheet</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center space-x-1 text-blue-600 font-medium">
                          <FileText className="w-3 h-3" />
                          <span>Word</span>
                        </span>
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onSelectDocument(doc)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center space-x-1.5 shadow-2xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Open & Edit</span>
                      </button>

                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => handleDownloadDoc(doc, "worksheet")}
                          title="Export as Excel .XLSX"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 transition-colors"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDownloadDoc(doc, "word")}
                          title="Export as Word .DOCX"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteDocument(doc.id)}
                          title="Delete from Library"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
