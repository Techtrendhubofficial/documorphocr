import React, { useState } from "react";
import {
  X,
  Sparkles,
  Check,
  Crown,
  CreditCard,
  Key,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Zap,
  Globe,
  Building,
  Lock,
  MessageCircle,
  MessageSquare,
  Phone,
  Copy,
  QrCode,
  ArrowRight,
} from "lucide-react";
import { MetaAnalytics } from "../services/metaPixelService";
import {
  redeemCardKey,
  getDeviceId,
  buildWhatsAppOrderUrl,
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

type Lang = "zh" | "ms" | "en";

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  onOpenAdmin,
  onSuccessRefresh,
}) => {
  const [lang, setLang] = useState<Lang>("zh");
  const [promoCode, setPromoCode] = useState("");
  const [redeemError, setRedeemError] = useState("");
  const [redeemSuccess, setRedeemSuccess] = useState("");
  const [isStripeLoading, setIsStripeLoading] = useState<"starter" | "pro" | "enterprise" | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [copiedBank, setCopiedBank] = useState(false);
  const [buyerPhone, setBuyerPhone] = useState("");

  const deviceId = getDeviceId();

  if (!isOpen) return null;

  // 1. Stripe AUTO: Instant direct checkout with official Stripe FPX & Card
  const handleStripeCheckout = async (planId: "starter" | "pro" | "enterprise") => {
    try {
      setIsStripeLoading(planId);
      setCheckoutError("");

      const res = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, deviceId, customerPhone: buyerPhone.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || (lang === "ms" ? "Gagal membuat sesi pembayaran Stripe." : "未能创建支付链接，请稍后重试"));
      }

      // Direct redirection to Stripe official checkout page
      window.location.href = data.url;
    } catch (err: any) {
      console.error("Stripe Checkout Error:", err);
      setCheckoutError(err.message || (lang === "ms" ? "Gagal menyambung ke Stripe." : "支付启动失败，请检查网络后重试"));
      setIsStripeLoading(null);
    }
  };

  // 2. WhatsApp AUTO: 1-click open WhatsApp with pre-filled plan, price, device ID & bank details
  const handleWhatsAppAutoOrder = (planName: string, price: string) => {
    const numPrice = parseInt(price.replace(/\D/g, "")) || 0;
    MetaAnalytics.contactWhatsApp(planName, numPrice);
    const url = buildWhatsAppOrderUrl(planName, price, lang);
    window.open(url, "_blank");
  };

  // 3. Bank Proof WhatsApp AUTO
  const handleWhatsAppProof = () => {
    MetaAnalytics.contactWhatsApp("Bank Transfer Proof", 199);
    let msg = "";
    if (lang === "ms") {
      msg = `Halo Bos! Saya dah buat pembayaran bank kepada ${COMPANY_DETAILS.companyName}.
ID Peranti Saya: ${deviceId}
Sila semak resit dan hantar Kod Pengaktifan ya, terima kasih!`;
    } else if (lang === "en") {
      msg = `Hello! I have transferred the payment to ${COMPANY_DETAILS.companyName}.
My Device ID: ${deviceId}
Please verify my receipt and send my activation key, thank you!`;
    } else {
      msg = `你好老板！我已通过 OCBC / DuitNow 完成转账给 ${COMPANY_DETAILS.companyName}。
我的设备号：${deviceId}
这是我的付款水单，请核对并发送我的专属激活码，谢谢！`;
    }
    const url = `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  const handleCopyBank = () => {
    navigator.clipboard.writeText(COMPANY_DETAILS.accountNumber);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

  // 4. Direct Code Redemption (我给代码的直接输入)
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[95vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header & Language Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shadow-xs">
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {lang === "zh" && "双通道极速升级 · Stripe AUTO 在线秒开通 / WhatsApp AUTO"}
                {lang === "ms" && "Langganan Automatik · Stripe AUTO / WhatsApp AUTO"}
                {lang === "en" && "Fast Upgrade · Stripe AUTO / WhatsApp AUTO"}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
              <span>{lang === "zh" ? "本机绑定编号：" : lang === "ms" ? "ID Peranti Anda: " : "Your Device ID: "}</span>
              <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{deviceId}</span>
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-600" />
                {lang === "zh" && "支持 GrabPay · 信用卡 · FPX 线上网银 · Stripe 在线全自动秒开通"}
                {lang === "ms" && "Sokong GrabPay, Kad Kredit & FPX Online Banking"}
                {lang === "en" && "Supports GrabPay, Credit Card & FPX Online Banking"}
              </span>
            </p>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl shrink-0 self-start sm:self-center border border-slate-200">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" />
            <button
              type="button"
              onClick={() => setLang("zh")}
              className={"px-2.5 py-1 text-xs font-semibold rounded-lg transition-all " + (lang === "zh" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-600 hover:text-slate-900")}
            >
              中文
            </button>
            <button
              type="button"
              onClick={() => setLang("ms")}
              className={"px-2.5 py-1 text-xs font-semibold rounded-lg transition-all " + (lang === "ms" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-600 hover:text-slate-900")}
            >
              Melayu
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={"px-2.5 py-1 text-xs font-semibold rounded-lg transition-all " + (lang === "en" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-600 hover:text-slate-900")}
            >
              English
            </button>
          </div>
        </div>

        {checkoutError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{checkoutError}</span>
          </div>
        )}

        
        {/* WhatsApp Instant Delivery Banner & Phone Prompt */}
        <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 border border-emerald-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <span>⚡ WhatsApp 官方自动发货已接入</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-200 text-emerald-800 font-bold">
                  秒级送达
                </span>
              </span>
              <p className="text-[11px] text-slate-600">
                {lang === "zh" && "付款成功后，专属 VIP 激活码与官方收据将自动推送至您的 WhatsApp！"}
                {lang === "ms" && "Selepas bayaran, kunci VIP & resit rasmi akan dihantar ke WhatsApp anda!"}
                {lang === "en" && "Upon payment, your VIP license & official receipt will be sent to your WhatsApp!"}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-auto shrink-0 flex items-center gap-1.5">
            <input
              type="tel"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="WhatsApp 手机号 (选填)"
              className="px-3 py-1.5 text-xs rounded-xl border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white placeholder-slate-400 w-full sm:w-44"
            />
          </div>
        </div>

        {/* 3 Pricing Cards with Stripe AUTO and WhatsApp AUTO */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          
          {/* Card 1: Starter Plan (RM 49) */}
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 bg-gradient-to-b from-slate-50 via-white to-white flex flex-col justify-between relative shadow-xs transition-all">
            <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-bold shadow-xs">
              {lang === "zh" && "新手入门"}
              {lang === "ms" && "Starter"}
              {lang === "en" && "Starter"}
            </span>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {lang === "zh" && "入门版 Starter"}
                {lang === "ms" && "Starter Plan"}
                {lang === "en" && "Starter Plan"}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === "zh" && "适合 Freelancer & 小型 SME"}
                {lang === "ms" && "Sesuai untuk freelancer & SME kecil"}
                {lang === "en" && "For freelancers & small businesses"}
              </p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-black text-slate-900">RM 49</span>
                <span className="text-xs text-slate-500 font-medium">
                  {lang === "zh" && "一次性付款 · 30天有效"}
                  {lang === "ms" && "Sekali Bayar · 30 Hari"}
                  {lang === "en" && "One-time · 30 Days"}
                </span>
              </div>
            </div>

            <ul className="mt-4 space-y-2 text-[11px] text-slate-600">
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && <strong>100 张收据识别额度</strong>}
                  {lang === "ms" && <strong>100 resit sebulan</strong>}
                  {lang === "en" && <strong>100 receipts / month</strong>}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && "3秒极速提取转 Excel / Word"}
                  {lang === "ms" && "Auto extract ke Excel"}
                  {lang === "en" && "Auto extract to Excel"}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && "100% 无自动扣费！付一次用一个月"}
                  {lang === "ms" && "Tiada yuran bulanan! Sekali bayar"}
                  {lang === "en" && "No recurring fee! One-time"}
                </span>
              </li>
            </ul>

            <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
              {/* Stripe AUTO Button */}
              <a
                href="https://buy.stripe.com/aFa5kEaRLaG6eIK8UobbG00"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center space-x-1.5 text-center"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>💳 Stripe 支付: GrabPay / 信用卡 / FPX (RM 49)</span>
              </a>

              {/* WhatsApp AUTO Button */}
              <button
                type="button"
                onClick={() => handleWhatsAppAutoOrder("入门版 Starter Plan", "RM 49")}
                className="w-full py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>💬 [AUTO] WhatsApp 一键订购</span>
              </button>
            </div>
          </div>

          {/* Card 2: Pro Plan (RM 199) - Most Popular */}
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white flex flex-col justify-between relative shadow-xl ring-2 ring-amber-400/40">
            <span className="absolute -top-3 right-3 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
              {lang === "zh" && "🔥 最热门 · 爆款推荐"}
              {lang === "ms" && "🔥 Paling Popular!"}
              {lang === "en" && "🔥 Most Popular!"}
            </span>
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-1.5">
                <span>{lang === "zh" ? "专业版 Pro Plan" : "Pro Plan"}</span>
                <Crown className="w-4 h-4 text-amber-400" />
              </h4>
              <p className="text-[11px] text-amber-300/80 mt-0.5">
                {lang === "zh" && "适合收据多的 SME & 会计师 · 节省75%时间"}
                {lang === "ms" && "Untuk SME & Accountant yang banyak resit"}
                {lang === "en" && "For busy SMEs & Accountants · Save 75% time"}
              </p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-black text-amber-400">RM 199</span>
                <span className="text-xs text-slate-400 font-medium">
                  {lang === "zh" && "一次性付款 · 30天无限量"}
                  {lang === "ms" && "Sekali Bayar · 1 Bulan Unlimited"}
                  {lang === "en" && "One-Time · 1 Month Unlimited"}
                </span>
              </div>
            </div>

            <ul className="mt-4 space-y-2 text-[11px] text-slate-200">
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span className="font-bold text-white">
                  {lang === "zh" && "一个月无限张收据快速识别"}
                  {lang === "ms" && "UNLIMITED resit sebulan"}
                  {lang === "en" && "UNLIMITED receipts / month"}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && "99% OCR 高精度识别 · 自动转 Excel/CSV"}
                  {lang === "ms" && "99% ketepatan OCR · Auto extract"}
                  {lang === "en" && "99% OCR accuracy · Auto extract"}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span className="text-emerald-300 font-semibold">
                  {lang === "zh" && "一键导出兼容 AutoCount / SQL Accounting"}
                  {lang === "ms" && "Format AutoCount & SQL Accounting"}
                  {lang === "en" && "AutoCount & SQL Accounting formats"}
                </span>
              </li>
            </ul>

            <div className="mt-5 pt-3 border-t border-slate-800 space-y-2">
              {/* Stripe AUTO Button */}
              <a
                href="https://buy.stripe.com/4gM6oI9NHeWmdEGfiMbbG01"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 hover:from-amber-300 hover:to-amber-200 text-slate-950 text-xs font-black shadow-lg transition-all active:scale-95 flex items-center justify-center space-x-1.5 text-center"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950" />
                <span>⚡ 立即支付: GrabPay / 信用卡 / FPX (RM 199)</span>
              </a>

              {/* WhatsApp AUTO Button */}
              <button
                type="button"
                onClick={() => handleWhatsAppAutoOrder("专业版 Pro Plan", "RM 199")}
                className="w-full py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>💬 [AUTO] WhatsApp 一键订购 (RM 199)</span>
              </button>
            </div>
          </div>

          {/* Card 3: Ultra Plan (RM 599) */}
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-indigo-500/50 bg-gradient-to-b from-indigo-950/20 via-white to-slate-50 flex flex-col justify-between relative shadow-xs">
            <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold shadow-xs">
              {lang === "zh" && "🚀 旗舰大团队 Ultra"}
              {lang === "ms" && "🚀 Pelan Ultra"}
              {lang === "en" && "🚀 Ultra Plan"}
            </span>
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                <span>{lang === "zh" ? "旗舰版 Ultra Plan" : "Ultra Plan"}</span>
                <Building className="w-4 h-4 text-indigo-600" />
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === "zh" && "适合大公司团队 · 无限量 + 专属客户经理"}
                {lang === "ms" && "Untuk syarikat & Unlimited resit + Dedicated Manager"}
                {lang === "en" && "For teams & Unlimited receipts + Dedicated Manager"}
              </p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-black text-indigo-900">RM 599</span>
                <span className="text-xs text-slate-500 font-medium">
                  {lang === "zh" && "一次性付款 · 团队无限"}
                  {lang === "ms" && "Sekali Bayar · Pasukan"}
                  {lang === "en" && "One-Time · Team Unlimited"}
                </span>
              </div>
            </div>

            <ul className="mt-4 space-y-2 text-[11px] text-slate-600">
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && <strong>无限量 + 多人多端协同 + SSO</strong>}
                  {lang === "ms" && <strong>UNLIMITED resit + Multi-company + SSO</strong>}
                  {lang === "en" && <strong>UNLIMITED receipts + Multi-company + SSO</strong>}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && "API 接入 + 会计软件深度定制对接"}
                  {lang === "ms" && "API + Integrasi Accounting"}
                  {lang === "en" && "API + Custom Integrations"}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  {lang === "zh" && "24小时专属 AI 客服 + 专属客户经理指导"}
                  {lang === "ms" && "24 Jam AI Support & Dedicated Manager"}
                  {lang === "en" && "24/7 AI Support & Dedicated Manager"}
                </span>
              </li>
            </ul>

            <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
              {/* Stripe AUTO Button */}
              <a
                href="https://buy.stripe.com/aFa00kf81cOe4463A4bbG02"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center space-x-1.5 text-center"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>🛡️ Ultra 支付: GrabPay / 信用卡 / FPX (RM 599)</span>
              </a>

              {/* WhatsApp AUTO Button */}
              <button
                type="button"
                onClick={() => handleWhatsAppAutoOrder("旗舰版 Ultra Plan", "RM 599")}
                className="w-full py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-all active:scale-95 flex items-center justify-center space-x-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>💬 [AUTO] WhatsApp 订购 Ultra 版</span>
              </button>
            </div>
          </div>

        </div>

        {/* BANK TRANSFER (OCBC / DuitNow) + AUTO WHATSAPP PROOF */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 mb-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-950 flex items-center gap-1">
                <Building className="w-4 h-4 text-amber-700" />
                <span>马来西亚公户转账 (OCBC / DuitNow)</span>
              </span>
              <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded font-mono">
                SSM: {COMPANY_DETAILS.ssmRegistration}
              </span>
            </div>
            <div className="text-[11px] text-amber-800 flex flex-wrap items-center gap-3">
              <span>收款公司: <strong>{COMPANY_DETAILS.companyName}</strong></span>
              <span>OCBC 银行: <strong className="font-mono">{COMPANY_DETAILS.accountNumber}</strong></span>
              <span>DuitNow ID: <strong className="font-mono">{COMPANY_DETAILS.duitNowId}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyBank}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center gap-1 transition-all"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedBank ? "已复制卡号!" : "复制 OCBC 账号"}</span>
            </button>
            <button
              onClick={handleWhatsAppProof}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all active:scale-95"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>📤 [AUTO] WhatsApp 传水单开通</span>
            </button>
          </div>
        </div>

        {/* REDEEM CARD KEY FORM (我给代码的直接输入) */}
        <div className="p-4 sm:p-5 rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 shadow-xs mb-3">
          <form onSubmit={handleRedeem} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Key className="w-4 h-4 text-indigo-600" />
                <span>
                  {lang === "zh" && "🎟️ 已有激活码 / 站长赠送代码？在此直接输入立即开通："}
                  {lang === "ms" && "🎟️ Masukkan Kod Pengaktifan Anda Untuk Aktifkan:"}
                  {lang === "en" && "🎟️ Have an Activation Code? Enter here to unlock:"}
                </span>
              </label>
              <span className="text-[11px] text-slate-500">
                支持 STR49-、PRO19-、ENT59- 等标准卡密
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="例如：PRO19-XXXX-XXXX / STR49-XXXX-XXXX"
                className="flex-1 px-3.5 py-2.5 text-xs font-mono tracking-wider rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-2xs uppercase placeholder:normal-case"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition-all shrink-0 flex items-center space-x-1"
              >
                <span>{lang === "zh" ? "立即激活代码" : lang === "ms" ? "Aktifkan Kod" : "Activate Code"}</span>
              </button>
            </div>

            {redeemError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{redeemError}</span>
              </div>
            )}

            {redeemSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{redeemSuccess}</span>
              </div>
            )}
          </form>
        </div>

        {/* Footer info & Admin secret shortcut */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-400 text-[11px]">
            {COMPANY_DETAILS.companyName} ({COMPANY_DETAILS.ssmRegistration}) · Stripe 官方认证安全支付 · 官方 WhatsApp: {OWNER_WHATSAPP_DISPLAY}
          </span>
          <button
            onClick={() => {
              onClose();
              onOpenAdmin();
            }}
            className="text-[11px] text-slate-400 hover:text-amber-700 font-medium underline flex items-center gap-1 shrink-0 transition-colors"
          >
            <span>站长后台发卡</span>
          </button>
        </div>
      </div>
    </div>
  );
};
