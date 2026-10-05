import React, { useState, useEffect } from "react";
import { WhatsAppAutomationPanel } from "./WhatsAppAutomationPanel";
import { MetaAdsTutorialPanel } from "./MetaAdsTutorialPanel";
import {
  Crown,
  Key,
  Lock,
  CheckCircle2,
  ShieldCheck,
  X,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Send,
  Smartphone,
  Gift,
  RefreshCw,
  Download,
  MessageSquare,
  Target,
} from "lucide-react";
import {
  generateCardKey,
  PlanKeyType,
  buildAdminWhatsAppReplyTemplate,
  getDeviceId,
  getExtraPaidUses,
  isVipActive,
  getVipExpireAt,
  OWNER_WHATSAPP_DISPLAY,
  COMPANY_DETAILS,
} from "../services/licenseService";

const MASTER_KEY = "888888";
const ADMIN_STORAGE_KEY = "ocr_app_admin_unlimited_access";
const USAGE_COUNT_KEY = "ocr_app_guest_usage_count";
const MAX_FREE_GUEST_USES = 5;

export interface AdminAccessState {
  isAdmin: boolean;
  isVip: boolean;
  extraPaidUses: number;
  guestUsageCount: number;
  remainingFreeUses: number;
  consumeUsage: () => boolean;
  unlockAdmin: (key: string) => boolean;
  lockAdmin: () => void;
  refreshState: () => void;
  deviceId: string;
}

export function useAdminAccess(): AdminAccessState {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem(ADMIN_STORAGE_KEY) === "true";
  });

  const [guestUsageCount, setGuestUsageCount] = useState<number>(() => {
    const val = localStorage.getItem(USAGE_COUNT_KEY);
    return val ? parseInt(val, 10) : 0;
  });

  const [extraPaidUses, setExtraPaidUses] = useState<number>(getExtraPaidUses());
  const [isVip, setIsVip] = useState<boolean>(isVipActive());
  const [deviceId] = useState<string>(getDeviceId());

  const refreshState = () => {
    setIsAdmin(localStorage.getItem(ADMIN_STORAGE_KEY) === "true");
    setGuestUsageCount(() => {
      const val = localStorage.getItem(USAGE_COUNT_KEY);
      return val ? parseInt(val, 10) : 0;
    });
    setExtraPaidUses(getExtraPaidUses());
    setIsVip(isVipActive());
  };

  const remainingFreeUses = Math.max(0, MAX_FREE_GUEST_USES - guestUsageCount);

  const unlockAdmin = (key: string): boolean => {
    if (key.trim() === MASTER_KEY) {
      localStorage.setItem(ADMIN_STORAGE_KEY, "true");
      setIsAdmin(true);
      return true;
    }
    return false;
  };

  const lockAdmin = () => {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
    setIsAdmin(false);
  };

  const consumeUsage = (): boolean => {
    // 1. Admin gets permanent unlimited access
    if (isAdmin) return true;

    // 2. VIP gets unlimited access during VIP period
    if (isVipActive()) return true;

    // 3. Paid balance uses
    const paidLeft = getExtraPaidUses();
    if (paidLeft > 0) {
      const next = paidLeft - 1;
      localStorage.setItem("documorph_extra_paid_uses", next.toString());
      setExtraPaidUses(next);
      return true;
    }

    // 4. Free guest trial uses
    if (guestUsageCount < MAX_FREE_GUEST_USES) {
      const next = guestUsageCount + 1;
      setGuestUsageCount(next);
      localStorage.setItem(USAGE_COUNT_KEY, next.toString());
      return true;
    }

    // Out of quota
    return false;
  };

  return {
    isAdmin,
    isVip,
    extraPaidUses,
    guestUsageCount,
    remainingFreeUses,
    consumeUsage,
    unlockAdmin,
    lockAdmin,
    refreshState,
    deviceId,
  };
}

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  onUnlock: (key: string) => boolean;
  onLock: () => void;
  guestUsageCount: number;
  remainingFreeUses: number;
  onRefreshQuota?: () => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  onUnlock,
  onLock,
  guestUsageCount,
  remainingFreeUses,
  onRefreshQuota,
}) => {
  const [inputKey, setInputKey] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Card key generator state
  const [generatedCard, setGeneratedCard] = useState<{
    code: string;
    label: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [adminTab, setAdminTab] = useState<"whatsapp" | "keys" | "profile" | "meta-ads">("whatsapp");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const success = onUnlock(inputKey);
    if (success) {
      setSuccessMsg("🎉 验证成功！创始人特权已激活，本机已永久解锁无限使用！");
      setTimeout(() => {
        setInputKey("");
        setSuccessMsg("");
      }, 1000);
    } else {
      setErrorMsg("口令不正确，请输入正确的创始人管理员口令（默认: 888888）");
    }
  };

  const handleGenerateKey = (type: PlanKeyType) => {
    const card = generateCardKey(type);
    setGeneratedCard(card);
    setCopiedCode(false);
    setCopiedTemplate(false);
  };

  const handleCopyCode = () => {
    if (!generatedCard) return;
    navigator.clipboard.writeText(generatedCard.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyTemplate = () => {
    if (!generatedCard) return;
    const template = buildAdminWhatsAppReplyTemplate(
      generatedCard.code,
      generatedCard.label
    );
    navigator.clipboard.writeText(template);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        {isAdmin ? (
          <div className="space-y-5">
            {/* Header */}
            
            {/* Header */}
            <div className="text-center pt-2">
              <div className="w-14 h-14 mx-auto mb-2 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shadow-sm">
                <Crown className="w-8 h-8 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center justify-center gap-1.5">
                创始人/站长管理中心
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                  站长身份生效中
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                关联 WhatsApp：<span className="font-semibold text-emerald-600">{OWNER_WHATSAPP_DISPLAY}</span>
              </p>
            </div>

            {/* Navigation Tabs */}
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setAdminTab("whatsapp")}
                className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                  adminTab === "whatsapp"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp 自动化</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("keys")}
                className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                  adminTab === "keys"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Gift className="w-4 h-4 text-indigo-600" />
                <span>卡密发货生成器</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("meta-ads")}
                className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                  adminTab === "meta-ads"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Target className="w-4 h-4 text-blue-600" />
                <span>FB 广告与 Pixel</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab("profile")}
                className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                  adminTab === "profile"
                    ? "bg-white text-slate-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Crown className="w-4 h-4 text-amber-500" />
                <span>公户与商业资产</span>
              </button>
            </div>

            {/* TAB 1: WhatsApp Automation Engine */}
            {adminTab === "whatsapp" && (
              <div className="animate-in fade-in duration-150">
                <WhatsAppAutomationPanel />
              </div>
            )}

            {/* TAB 2: Card Key Generator */}
            {adminTab === "keys" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* KEY GENERATOR TOOL FOR MONEY-MAKING */}
            <div className="p-4 rounded-xl border-2 border-indigo-500/30 bg-indigo-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Gift className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wide">
                    🎟️ 客户激活码 / 卡密生成与发货
                  </h4>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-semibold">
                  收到转账后点此生成
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                当客人在 WhatsApp 转账付款后，点击下方按钮生成专属激活码发给客户即可：
              </p>

              {/* Action buttons for 3 tiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleGenerateKey("STARTER_100")}
                  className="py-2.5 px-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shadow-xs transition-all active:scale-95 flex items-center justify-center space-x-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>入门版 RM49 (100次)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateKey("PRO_UNLIMITED")}
                  className="py-2.5 px-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] shadow-xs transition-all active:scale-95 flex items-center justify-center space-x-1"
                >
                  <Crown className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                  <span>专业版 RM199 (无限月卡)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateKey("ENTERPRISE_TEAM")}
                  className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold text-[11px] shadow-xs transition-all active:scale-95 flex items-center justify-center space-x-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>企业旗舰 RM599 (定制对接)</span>
                </button>
              </div>

              {/* Generated display */}
              {generatedCard && (
                <div className="mt-3 p-3 bg-white rounded-xl border border-indigo-200 space-y-2 animate-in fade-in duration-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-600">
                      已生成【{generatedCard.label}】：
                    </span>
                    <button
                      onClick={handleCopyCode}
                      className="px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center space-x-1 transition-colors"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">已复制卡密</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>仅复制卡密</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-2.5 bg-slate-900 text-emerald-400 font-mono text-center font-bold tracking-widest text-base rounded-lg select-all">
                    {generatedCard.code}
                  </div>

                  {/* One-click WhatsApp Full Reply Copy */}
                  <button
                    onClick={handleCopyTemplate}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition-all"
                  >
                    {copiedTemplate ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>已复制整段 WhatsApp 回复文案！直接粘贴给客户</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>📋 一键复制整段 WhatsApp 发货文案</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
              </div>
            )}

            {/* TAB 3: Business Entity & Assets */}
            {adminTab === "profile" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Status card */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-600">
              <div className="flex justify-between items-center">
                <span>当前设备特权：</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 永久无限免扣费
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>收款商业实体：</span>
                <span className="font-semibold text-slate-800">{COMPANY_DETAILS.companyName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>银行对公户口：</span>
                <span className="font-mono text-slate-700 font-semibold">{COMPANY_DETAILS.bankName} {COMPANY_DETAILS.accountNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>DuitNow 商业 ID：</span>
                <span className="font-mono text-slate-700 font-semibold">{COMPANY_DETAILS.ssmRegistration}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>本机识别号：</span>
                <span className="font-mono text-slate-500 font-semibold">{getDeviceId()}</span>
              </div>
            </div>

            {/* BRAND AVATAR & ASSETS SECTION */}
            <div className="p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    🖼️ Pavilion Venture 专属高清商业头像
                  </h4>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                  WhatsApp / 社交官方头像
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                专为 Pavilion Venture 设计的高清 1:1 商业头像，点击下方按钮可直接保存或右键下载：
              </p>

              <div className="flex items-center gap-4 bg-black/40 p-3 rounded-xl border border-white/10">
                <div className="relative group shrink-0">
                  <img
                    src="/avatar.jpg"
                    alt="Pavilion Venture Official Avatar"
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-400/50 shadow-lg ring-2 ring-emerald-400/20"
                  />
                  <div className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black uppercase shadow">
                    HD
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  <div className="text-xs font-bold text-white">
                    Pavilion Venture Logo (1:1 正方)
                  </div>
                  <p className="text-[10px] text-slate-400">
                    适用于 WhatsApp Business、Facebook、网站 Favicon 与名片
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href="/avatar.jpg"
                      download="Pavilion_Venture_Avatar.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] inline-flex items-center space-x-1.5 transition-all shadow-sm active:scale-95"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>⬇️ 下载高清头像图片</span>
                    </a>
                    <a
                      href="/avatar.jpg"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-[11px] inline-flex items-center space-x-1 transition-all"
                    >
                      <span>🔍 网页直接打开看大图</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
              </div>
            )}

            {/* TAB 4: Meta Ads & Pixel */}
            {adminTab === "meta-ads" && (
              <div className="animate-in fade-in duration-150">
                <MetaAdsTutorialPanel />
              </div>
            )}
            {/* Actions */}
            <div className="pt-2 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onLock();
                  onClose();
                }}
                className="px-3.5 py-2 text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                title="退出站长身份，切换回普通客人视角体验收费流程"
              >
                退出特权(体验客人视角)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors"
              >
                关闭返回
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  站长 / 创始人专属入口
                </h3>
                <p className="text-xs text-slate-500">
                  输入专属密码解锁本设备的无限次免扣费特权与激活码发货后台
                </p>
              </div>
            </div>

            {/* Guest usage info */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-900">
              <div className="flex justify-between items-center font-medium">
                <span>普通客人体验额度：</span>
                <span className="font-bold text-amber-700">剩余 {remainingFreeUses} 次 / 共 5 次 (免费试用)</span>
              </div>
              <p className="text-[11px] text-amber-700 mt-1">
                客人用完 5 次免费试用后将自动唤醒您的 WhatsApp 与 Stripe 收银台 <strong>({OWNER_WHATSAPP_DISPLAY})</strong> 进行购买。
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                创始人管理口令（默认：888888）
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder="在此输入 888888"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-mono tracking-widest"
                  autoFocus
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                💡 只需要在本机输入一次，浏览器就会永久记住您的站长身份！
              </p>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-xs"
              >
                验证并永久激活特权
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
