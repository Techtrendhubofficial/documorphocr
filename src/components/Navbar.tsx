import React from "react";
import {
  FileText,
  Cloud,
  CheckCircle2,
  FolderSync,
  HardDrive,
  Sparkles,
  Key,
  Crown,
  FileEdit,
} from "lucide-react";
import { CloudStorageStats } from "../types";
import { PWAInstallButton } from "./pwa/PWAInstallButton";
import { AVATAR_DATA_URL } from "../assets/avatarBase64";

interface NavbarProps {
  activeTab: "converter" | "pdf-editor" | "cloud-library";
  setActiveTab: (tab: "converter" | "pdf-editor" | "cloud-library") => void;
  cloudStats: CloudStorageStats;
  onBatchAutoSort: () => void;
  isAutoSorting: boolean;
  onSyncAll: () => void;
  isSyncingAll: boolean;
  isAdmin: boolean;
  isVip?: boolean;
  extraPaidUses?: number;
  remainingFreeUses: number;
  onOpenAdminModal: () => void;
  onOpenUpgradeModal?: () => void;
  onOpenAvatarModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  cloudStats,
  onBatchAutoSort,
  isAutoSorting,
  onSyncAll,
  isSyncingAll,
  isAdmin,
  isVip = false,
  extraPaidUses = 0,
  remainingFreeUses,
  onOpenAdminModal,
  onOpenUpgradeModal,
  onOpenAvatarModal,
}) => {
  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <div
          onClick={onOpenAvatarModal}
          className="flex items-center space-x-2 sm:space-x-3 shrink-0 cursor-pointer group"
          title="点击查看并下载 Pavilion Venture 专属高清商业头像"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden ring-2 ring-indigo-500/50 group-hover:ring-emerald-400 transition-all shadow-lg shrink-0">
            <img
              src={AVATAR_DATA_URL}
              alt="Pavilion Venture"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            />
          </div>
          <div>
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <span className="font-bold tracking-tight text-white text-sm sm:text-base group-hover:text-emerald-300 transition-colors">
                Pavilion Venture
              </span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden lg:block">
              DocuMorph AI · OCR 识别转换系统 (点击看头像)
            </p>
          </div>
        </div>

        {/* Center Tabs (Desktop) */}
        <div className="hidden md:flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-medium">
          <button
            id="tab-converter-btn"
            onClick={() => setActiveTab("converter")}
            className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              activeTab === "converter"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>OCR 财务记账</span>
          </button>

          <button
            id="tab-pdf-editor-btn"
            onClick={() => setActiveTab("pdf-editor")}
            className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              activeTab === "pdf-editor"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileEdit className="w-3.5 h-3.5 text-emerald-400" />
            <span>PDF 智能编辑器</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
              FREE
            </span>
          </button>
          <button
            id="tab-cloud-library-btn"
            onClick={() => setActiveTab("cloud-library")}
            className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 ${
              activeTab === "cloud-library"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FolderSync className="w-3.5 h-3.5" />
            <span>Cloud Library</span>
            {cloudStats.fileCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-indigo-900 text-indigo-200 text-[10px] font-semibold border border-indigo-700">
                {cloudStats.fileCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Actions: Download App & Admin & Sync */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
          {/* Cloud Status Pill (Large screens only) */}
          <div className="hidden xl:flex items-center space-x-2 bg-slate-800/60 border border-slate-700/50 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
            <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Cloud:</span>
            <span className="text-slate-200 font-medium">{cloudStats.provider}</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">{formatBytes(cloudStats.usedBytes)}</span>
          </div>

          {/* PWA Install Button (Always visible on all screens!) */}
          <PWAInstallButton />

          {/* Admin Founder Mode / VIP / Free Quota Button */}
          {isAdmin ? (
            <button
              onClick={onOpenAdminModal}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border border-amber-500/50 text-amber-300 text-xs font-bold transition-all flex items-center space-x-1 shadow-xs shrink-0"
              title="您当前处于创始人/站长管理模式（点击打开管理后台与发货卡密生成）"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">👑 站长管理后台</span>
              <span className="sm:hidden">👑 站长</span>
            </button>
          ) : isVip ? (
            <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center space-x-1 shrink-0">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>👑 包月 VIP (无限次)</span>
            </div>
          ) : extraPaidUses > 0 ? (
            <button
              onClick={onOpenUpgradeModal}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center space-x-1 shrink-0"
              title="点击查看充值套餐"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>已充值：余 {extraPaidUses} 次</span>
            </button>
          ) : (
            <button
              onClick={onOpenUpgradeModal || onOpenAdminModal}
              className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-all flex items-center space-x-1 shrink-0"
              title="点击充值次数或输入站长管理口令"
            >
              <Key className="w-3.5 h-3.5 text-indigo-400" />
              <span>试用余{remainingFreeUses}次</span>
              <span className="hidden sm:inline text-amber-400 font-bold ml-1">
                充值/解锁
              </span>
            </button>
          )}

          {/* Quick Auto-Sort Button (Medium+ screens) */}
          <button
            id="batch-auto-sort-btn"
            onClick={onBatchAutoSort}
            disabled={isAutoSorting}
            title="一键智能归档所有已转换文档"
            className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors items-center space-x-1.5 disabled:opacity-50 shrink-0"
          >
            <FolderSync className={`w-3.5 h-3.5 text-amber-400 ${isAutoSorting ? "animate-spin" : ""}`} />
            <span className="hidden lg:inline">
              {isAutoSorting ? "Sorting..." : "Auto-Sort"}
            </span>
          </button>

          {/* Sync All Button (Medium+ screens) */}
          <button
            id="sync-all-cloud-btn"
            onClick={onSyncAll}
            disabled={isSyncingAll}
            title="同步所有文档到云盘"
            className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition-colors items-center space-x-1.5 shadow-sm disabled:opacity-50 shrink-0"
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${isSyncingAll ? "animate-bounce" : ""}`} />
            <span className="hidden lg:inline">
              {isSyncingAll ? "Syncing..." : "Sync"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Sub-Navbar Tabs */}
      <div className="md:hidden flex items-center justify-between bg-slate-900 border-t border-slate-800/80 px-3 py-1.5 gap-1.5 text-xs">
        <button
          onClick={() => setActiveTab("converter")}
          className={`flex-1 py-1.5 px-2 rounded-lg text-center font-medium flex items-center justify-center space-x-1 transition-all ${
            activeTab === "converter"
              ? "bg-indigo-600 text-white shadow"
              : "text-slate-400 hover:text-slate-200 bg-slate-800/60"
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>OCR</span>
        </button>

        <button
          onClick={() => setActiveTab("pdf-editor")}
          className={`flex-1 py-1.5 px-2 rounded-lg text-center font-medium flex items-center justify-center space-x-1 transition-all ${
            activeTab === "pdf-editor"
              ? "bg-indigo-600 text-white shadow"
              : "text-slate-400 hover:text-slate-200 bg-slate-800/60"
          }`}
        >
          <FileEdit className="w-3 h-3 text-emerald-400" />
          <span>PDF 编辑</span>
        </button>
        <button
          onClick={() => setActiveTab("cloud-library")}
          className={`flex-1 py-1.5 px-3 rounded-lg text-center font-medium flex items-center justify-center space-x-1.5 transition-all ${
            activeTab === "cloud-library"
              ? "bg-indigo-600 text-white shadow"
              : "text-slate-400 hover:text-slate-200 bg-slate-800/60"
          }`}
        >
          <FolderSync className="w-3 h-3" />
          <span>云端文档库</span>
          {cloudStats.fileCount > 0 && (
            <span className="ml-1 px-1.5 rounded-full bg-indigo-900 text-indigo-200 text-[10px] font-bold">
              {cloudStats.fileCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
