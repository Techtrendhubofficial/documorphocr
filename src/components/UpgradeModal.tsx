import React, { useState } from "react";
import {
  X,
  Sparkles,
  Check,
  Crown,
  CreditCard,
  MessageCircle,
  Key,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Building2,
  Smartphone,
  ExternalLink,
  Loader2,
  Zap,
} from "lucide-react";
import {
  buildWhatsAppOrderUrl,
  redeemCardKey,
  getDeviceId,
  COMPANY_DETAILS,
  OWNER_WHATSAPP_DISPLAY,
  OWNER_WHATSAPP_NUMBER,
} from "../services/licenseService";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
  onSuccessRefresh?: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  onOpenAdmin,
  onSuccessRefresh,
}) => {
  const [promoCode, setPromoCode] = useState("");
  const [redeemError, setRedeemError] = useState("");
  const [redeemSuccess, setRedeemSuccess] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isStripeLoading, setIsStripeLoading] = useState<"pack_50" | "vip_monthly" | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const deviceId = getDeviceId();

  if (!isOpen) return null;

  const handleStripeCheckout = async (planId: "pack_50" | "vip_monthly") => {
    try {
      setIsStripeLoading(planId);
      setCheckoutError("");
      const res = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, deviceId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "未能创建支付链接，请稍后重试或使用 WhatsApp 转账");
      }
      // Redirect to Stripe's official secure payment page
      window.location.href = data.url;
    } catch (err: any) {
      console.error("Stripe Checkout Error:", err);
      setCheckoutError(err.message || "支付启动失败，请检查网络或使用 WhatsApp 购买");
      setIsStripeLoading(null);
    }
  };

  const handleOpenWhatsApp = (planName: string, price: string) => {
    const url = buildWhatsAppOrderUrl(planName, price);
    window.open(url, "_blank");
  };

  const handleOpenWhatsAppProof = () => {
    const text = `你好老板！我已通过 OCBC / DuitNow 完成转账给 PAVILION VENTURE ENTERPRISE。
📱 我的设备号：${deviceId}
请核对并发送我的专属激活码，谢谢！`;
    const url = `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemError("");
    setRedeemSuccess("");

    const result = redeemCardKey(promoCode);
    if (result.success) {
      setRedeemSuccess(result.message);
      if (onSuccessRefresh) {
        onSuccessRefresh();
      }
      setTimeout(() => {
        onClose();
        setPromoCode("");
        setRedeemSuccess("");
      }, 2000);
    } else {
      setRedeemError(result.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[94vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shadow-xs">
            <Sparkles className="w-6 h-6 text-amber-500" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900">
            免费试用已用完，升级继续使用
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            本机专属识别号：<span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{deviceId}</span>
          </p>
        </div>

        {checkoutError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{checkoutError}</span>
          </div>
        )}

        {/* Pricing Cards with direct Stripe instant checkout & WhatsApp button */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          {/* Option 1: 50 Pack */}
          <div className="p-4 rounded-xl border-2 border-indigo-500 bg-indigo-50/25 flex flex-col justify-between relative shadow-xs">
            <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
              新手推荐
            </span>
            <div>
              <h4 className="text-sm font-bold text-slate-900">50 次按次充值包</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">永久有效 · 拍多少扣多少</p>
              <div className="mt-2.5 flex items-baseline gap-1">
                <span className="text-2xl font-black text-indigo-600">RM 9.90</span>
                <span className="text-xs text-slate-400">/ 50次</span>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-[11px] text-slate-600">
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>拍照转可编辑 Word / Excel</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>智能去除空格与规范排版</span>
              </li>
            </ul>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => handleStripeCheckout("pack_50")}
                disabled={isStripeLoading !== null}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                {isStripeLoading === "pack_50" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>正在连接 Stripe 安全收银台...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>立即在线支付 (RM 9.90)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOpenWhatsApp("50次按次充值包", "RM 9.90")}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                <span>WhatsApp 转账订购</span>
              </button>
            </div>
            <p className="text-[10px] text-center text-slate-400 mt-1.5">
              💳 支持 FPX 网银 / 信用卡 / Apple Pay
            </p>
          </div>

          {/* Option 2: Unlimited VIP */}
          <div className="p-4 rounded-xl border-2 border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 text-white flex flex-col justify-between relative shadow-sm">
            <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
              商业无限款
            </span>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-1">
                <span>包月 VIP 会员</span>
                <Crown className="w-3.5 h-3.5 text-amber-400" />
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">30 天无限次 · 畅享所有功能</p>
              <div className="mt-2.5 flex items-baseline gap-1">
                <span className="text-2xl font-black text-amber-400">RM 29</span>
                <span className="text-xs text-slate-400">/ 月</span>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-[11px] text-slate-300">
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-amber-400" />
                <span>无限次智能 OCR 文档提取</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-amber-400" />
                <span>云端智能自动归类与永久存储</span>
              </li>
            </ul>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => handleStripeCheckout("vip_monthly")}
                disabled={isStripeLoading !== null}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                {isStripeLoading === "vip_monthly" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>正在连接 Stripe 安全收银台...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-slate-950" />
                    <span>立即开通 VIP (RM 29)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOpenWhatsApp("包月无限 VIP", "RM 29/月")}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                <span>WhatsApp 转账开通</span>
              </button>
            </div>
            <p className="text-[10px] text-center text-slate-400 mt-1.5">
              💳 支持 FPX 网银 / 信用卡 / Apple Pay
            </p>
          </div>
        </div>

        {/* OFFICIAL CORPORATE BANK & DUITNOW PAYMENT SECTION */}
        <div className="mb-5 rounded-2xl border-2 border-emerald-600/30 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50 p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>官方对公银行账户 / DuitNow 转账</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800 font-semibold">
                    SSM 认证
                  </span>
                </h4>
                <p className="text-[10px] text-slate-500">
                  支持全马所有银行网银及 Touch 'n Go / GrabPay 电子钱包即时转账
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            {/* Company Name */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-400 block">收款商业户名 (Company Name)</span>
                <span className="font-bold text-slate-800 font-mono text-xs">
                  {COMPANY_DETAILS.companyName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(COMPANY_DETAILS.companyName, "company")}
                className="px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-1 transition-colors"
              >
                {copiedField === "company" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>复制</span>
                  </>
                )}
              </button>
            </div>

            {/* Bank Account */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-400 block">开户银行与账号 (Bank & Account)</span>
                <div className="flex items-center space-x-2">
                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                    {COMPANY_DETAILS.bankName}
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {COMPANY_DETAILS.accountNumber}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(COMPANY_DETAILS.accountNumber, "account")}
                className="px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-1 transition-colors"
              >
                {copiedField === "account" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>复制账号</span>
                  </>
                )}
              </button>
            </div>

            {/* DuitNow ID */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-400 block">DuitNow ID (SSM 注册编号 / TNG钱包转账)</span>
                <div className="flex items-center space-x-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-pink-50 text-pink-700 font-bold text-[10px] border border-pink-200">
                    DuitNow
                  </span>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    {COMPANY_DETAILS.ssmRegistration}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(COMPANY_DETAILS.duitNowId, "duitnow")}
                className="px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-1 transition-colors"
              >
                {copiedField === "duitnow" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>复制 ID</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action button to send receipt */}
          <button
            type="button"
            onClick={handleOpenWhatsAppProof}
            className="mt-3 w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-xs"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>已完成转账？点击把水单发给 WhatsApp ({OWNER_WHATSAPP_DISPLAY}) 领激活码</span>
          </button>
        </div>

        {/* REDEEM CARD KEY FORM */}
        <form onSubmit={handleRedeem} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-indigo-600" />
              <span>输入激活码 / 兑换码直接开通：</span>
            </label>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="例如：VIP50-XXXX-XXXX"
              className="flex-1 px-3 py-2 text-xs font-mono tracking-wider rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors shrink-0"
            >
              立即激活
            </button>
          </div>

          {redeemError && (
            <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{redeemError}</span>
            </div>
          )}

          {redeemSuccess && (
            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{redeemSuccess}</span>
            </div>
          )}
        </form>

        {/* Founder / Admin secret bypass shortcut */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-400 text-[11px]">创始人 / 站长管理通道</span>
          <button
            onClick={() => {
              onClose();
              onOpenAdmin();
            }}
            className="text-[11px] text-amber-700 hover:text-amber-800 font-semibold underline flex items-center gap-1"
          >
            <span>输入管理口令发货</span>
          </button>
        </div>
      </div>
    </div>
  );
};
