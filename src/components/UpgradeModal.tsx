import React, { useState } from "react";
import {
  X, Sparkles, Check, Crown, CreditCard, Key, ShieldCheck,
  CheckCircle2, AlertCircle, Zap, Building, Lock, MessageCircle,
  MessageSquare, Copy,
} from "lucide-react";
import { MetaAnalytics } from "../services/metaPixelService";
import {
  redeemCardKey, getDeviceId, buildWhatsAppOrderUrl, COMPANY_DETAILS,
  OWNER_WHATSAPP_DISPLAY, OWNER_WHATSAPP_NUMBER,
} from "../services/licenseService";

interface UpgradeModalProps {
  isOpen: boolean; onClose: () => void; onOpenAdmin: () => void; onSuccessRefresh?: () => void;
}
type Lang = "zh" | "ms" | "en";

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ isOpen, onClose, onOpenAdmin, onSuccessRefresh }) => {
  const [lang, setLang] = useState<Lang>("zh");
  const [promoCode, setPromoCode] = useState("");
  const [redeemError, setRedeemError] = useState("");
  const [redeemSuccess, setRedeemSuccess] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [copiedBank, setCopiedBank] = useState(false);
  const [buyerPhone, setBuyerPhone] = useState("");
  const deviceId = getDeviceId();
  if (!isOpen) return null;

  const STRIPE_LINKS = {
    starter: "https://buy.stripe.com/aFa5kEaRLaG6eIK8UobbG00",
    pro: "https://buy.stripe.com/4gM6oI9NHeWmdEGfiMbbG01",
    enterprise: "https://buy.stripe.com/aFa00kf81cOe4463A4bbG02",
  };

  const handleStripePay = (planId: "starter" | "pro" | "enterprise", price: number) => {
    try {
      localStorage.setItem("pendingPlan", planId);
      localStorage.setItem("paidPlan", planId);
      localStorage.setItem("plan", planId);
      MetaAnalytics.initiateCheckout(planId, price);
      const base = STRIPE_LINKS[planId];
      window.location.href = base;
    } catch (err:any) {
      setCheckoutError(err.message || "支付启动失败");
    }
  };

  const handleWhatsAppAutoOrder = (planName: string, price: string) => {
    const numPrice = parseInt(price.replace(/\D/g, "")) || 0;
    MetaAnalytics.contactWhatsApp(planName, numPrice);
    const url = buildWhatsAppOrderUrl(planName, price, lang);
    window.open(url, "_blank");
  };

  const handleWhatsAppProof = () => {
    MetaAnalytics.contactWhatsApp("Bank Transfer Proof", 199);
    let msg = lang === "ms"? `Halo Bos! Saya dah buat pembayaran bank kepada ${COMPANY_DETAILS.companyName}. ID Peranti Saya: ${deviceId} Sila semak resit dan hantar Kod Pengaktifan ya!` : lang === "en"? `Hello! I have transferred payment to ${COMPANY_DETAILS.companyName}. My Device ID: ${deviceId} Please verify receipt and send activation key!` : `你好老板！我已通过 OCBC / DuitNow 完成转账给 ${COMPANY_DETAILS.companyName}。我的设备号：${deviceId} 这是付款水单，请核对并发送激活码！`;
    window.open(`https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleCopyBank = () => { navigator.clipboard.writeText(COMPANY_DETAILS.accountNumber); setCopiedBank(true); setTimeout(()=>setCopiedBank(false),2000); };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault(); setRedeemError(""); setRedeemSuccess("");
    const result = redeemCardKey(promoCode);
    if (result.success) { setRedeemSuccess(result.message); onSuccessRefresh?.(); setTimeout(()=>{ onClose(); setPromoCode(""); setRedeemSuccess(""); }, 1500); }
    else setRedeemError(result.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[95vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"><X className="w-5 h-5" /></button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-4">
          <div>
            <div className="flex items-center space-x-2"><div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600"><Sparkles className="w-4 h-4" /></div><h3 className="text-base sm:text-lg font-bold text-slate-900">{lang === "zh"? "双通道极速升级 · Stripe AUTO / WhatsApp AUTO" : lang === "ms"? "Langganan Automatik · Stripe AUTO" : "Fast Upgrade · Stripe AUTO"}</h3></div>
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5"><span>本机ID:</span><span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{deviceId}</span><span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 flex items-center gap-1"><Lock className="w-3 h-3" />支持 GrabPay · 信用卡 · FPX</span></p>
          </div>
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0"><button onClick={()=>setLang("zh")} className={"px-2.5 py-1 text-xs font-semibold rounded-lg "+(lang==="zh"?"bg-white text-indigo-600 shadow-xs":"text-slate-600")}>中文</button><button onClick={()=>setLang("ms")} className={"px-2.5 py-1 text-xs font-semibold rounded-lg "+(lang==="ms"?"bg-white text-indigo-600 shadow-xs":"text-slate-600")}>Melayu</button><button onClick={()=>setLang("en")} className={"px-2.5 py-1 text-xs font-semibold rounded-lg "+(lang==="en"?"bg-white text-indigo-600 shadow-xs":"text-slate-600")}>English</button></div>
        </div>

        {checkoutError && <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"><AlertCircle className="w-4 h-4" /><span>{checkoutError}</span></div>}

        <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 border border-emerald-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5"><div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center"><MessageSquare className="w-4 h-4" /></div><div><span className="text-xs font-bold text-emerald-950">⚡ WhatsApp 官方自动发货已接入 秒级送达</span><p className="text-[11px] text-slate-600">付款成功后，VIP激活码自动推送至WhatsApp！</p></div></div>
          <input type="tel" value={buyerPhone} onChange={(e)=>setBuyerPhone(e.target.value)} placeholder="WhatsApp 手机号 (选填)" className="px-3 py-1.5 text-xs rounded-xl border border-emerald-300 bg-white w-full sm:w-44" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <div className="p-5 rounded-2xl border-2 border-slate-200 bg-gradient-to-b from-slate-50 to-white flex flex-col justify-between">
            <div><h4 className="text-base font-bold">入门版 Starter</h4><div className="mt-3 flex items-baseline gap-1"><span className="text-3xl font-black">RM 49</span><span className="text-xs text-slate-500">一次性·30天</span></div></div>
            <ul className="mt-4 space-y-2 text-[11px] text-slate-600"><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" />100张额度</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" />转Excel/Word</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600" />无自动扣费</li></ul>
            <div className="mt-5 space-y-2">
              <button onClick={()=>handleStripePay("starter",49)} className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"><CreditCard className="w-3.5 h-3.5" />💳 Stripe 支付 RM49</button>
              <button onClick={()=>handleWhatsAppAutoOrder("入门版 Starter Plan","RM 49")} className="w-full py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" />💬 WhatsApp订购</button>
            </div>
          </div>
          <div className="p-5 rounded-2xl border-2 border-amber-400 bg-slate-900 text-white flex flex-col justify-between shadow-xl">
            <div><h4 className="text-base font-bold flex gap-1.5">专业版 Pro <Crown className="w-4 h-4 text-amber-400" /></h4><div className="mt-3 flex items-baseline gap-1"><span className="text-3xl font-black text-amber-400">RM 199</span><span className="text-xs text-slate-400">30天无限</span></div></div>
            <ul className="mt-4 space-y-2 text-[11px] text-slate-200"><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-amber-400" />无限张识别</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-amber-400" />99%高精度</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-amber-400" />兼容AutoCount/SQL</li></ul>
            <div className="mt-5 space-y-2">
              <button onClick={()=>handleStripePay("pro",199)} className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"><Zap className="w-3.5 h-3.5" />⚡ 立即支付 RM199</button>
              <button onClick={()=>handleWhatsAppAutoOrder("专业版 Pro Plan","RM 199")} className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" />💬 WhatsApp订购</button>
            </div>
          </div>
          <div className="p-5 rounded-2xl border-2 border-indigo-500/50 bg-indigo-50/20 flex flex-col justify-between">
            <div><h4 className="text-base font-bold flex gap-1.5">旗舰版 Ultra <Building className="w-4 h-4 text-indigo-600" /></h4><div className="mt-3 flex items-baseline gap-1"><span className="text-3xl font-black text-indigo-900">RM 599</span><span className="text-xs text-slate-500">团队无限</span></div></div>
            <ul className="mt-4 space-y-2 text-[11px] text-slate-600"><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" />团队无限+SSO</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" />API接入</li><li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-indigo-600" />24h专属客服</li></ul>
            <div className="mt-5 space-y-2">
              <button onClick={()=>handleStripePay("enterprise",599)} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" />🛡️ 支付 Ultra RM599</button>
              <button onClick={()=>handleWhatsAppAutoOrder("旗舰版 Ultra Plan","RM 599")} className="w-full py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5" />💬 WhatsApp订购</button>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-4 flex flex-col md:flex-row items-center justify-between gap-3">
          <div><span className="font-bold">马来西亚公户 OCBC {COMPANY_DETAILS.accountNumber}</span><span className="ml-2">公司: {COMPANY_DETAILS.companyName}</span></div>
          <div className="flex gap-2"><button onClick={handleCopyBank} className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-semibold flex items-center gap-1"><Copy className="w-3.5 h-3.5" />{copiedBank?"已复制!":"复制账号"}</button><button onClick={handleWhatsAppProof} className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">📤 传水单开通</button></div>
        </div>

        <div className="p-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/50">
          <form onSubmit={handleRedeem} className="flex gap-2"><input type="text" value={promoCode} onChange={(e)=>setPromoCode(e.target.value.toUpperCase())} placeholder="PRO19-XXXX 或 STR49-XXXX" className="flex-1 px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-300" /><button type="submit" className="px-6 py-2.5 bg-indigo-600 text-white text-xs font-bold rounded-xl">激活</button></form>
          {redeemError && <div className="mt-2 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex gap-2"><AlertCircle className="w-4 h-4" />{redeemError}</div>}
          {redeemSuccess && <div className="mt-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex gap-2"><CheckCircle2 className="w-4 h-4" />{redeemSuccess}</div>}
        </div>
        <div className="pt-3 border-t border-slate-100 flex justify-between text-[11px] text-slate-400"><span>{COMPANY_DETAILS.companyName} · Stripe安全支付</span><button onClick={()=>{onClose(); onOpenAdmin();}} className="underline">站长后台</button></div>
      </div>
    </div>
  );
};
