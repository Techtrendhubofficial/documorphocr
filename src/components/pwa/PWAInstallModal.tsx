import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import {
  Smartphone,
  Download,
  Share2,
  CheckCircle2,
  X,
  Monitor,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'ios' | 'android' | 'desktop'>(
    isIOS ? 'ios' : isAndroid ? 'android' : 'ios'
  );
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200/90 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          title="关闭"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-emerald-500 flex items-center justify-center shadow-md shrink-0">
            <Download className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                下载 / 安装到手机与电脑桌面
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                独立 App
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              无需去应用商城，直接在手机或电脑桌面生成图标，秒开全屏运行！
            </p>
          </div>
        </div>

        {/* Direct install button if supported by browser (e.g. Chrome/Edge) */}
        {isInstallable ? (
          <div className="mb-4 p-4 bg-gradient-to-r from-emerald-50 to-indigo-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="text-xs text-slate-800">
              <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>您的浏览器已支持一键极速下载！</span>
              </p>
              <p className="text-slate-600 text-[11px] mt-0.5">
                点击右侧按钮，即可将 App 直接安装到桌面或主屏幕
              </p>
            </div>
            <button
              onClick={async () => {
                await install();
                onClose();
              }}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center space-x-1.5 shrink-0 transition-transform active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>🚀 立即一键下载安装</span>
            </button>
          </div>
        ) : (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-2">
            <span className="leading-snug">
              💡 <strong>提示：</strong>本程序采用标准渐进式 Web App 架构，请根据您当前所用设备查看下方对应的下载步骤：
            </span>
            <button
              onClick={handleCopyLink}
              className="px-2.5 py-1.5 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-amber-900 font-semibold text-[11px] flex items-center space-x-1 shrink-0"
              title="复制本网页网址"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? "已复制网址!" : "复制网页链接"}</span>
            </button>
          </div>
        )}

        {/* Platform Selection Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl mb-4 text-xs font-semibold text-slate-600">
          <button
            onClick={() => setActiveTab('ios')}
            className={`py-2 rounded-lg flex items-center justify-center space-x-1 transition-all ${
              activeTab === 'ios'
                ? 'bg-white text-indigo-700 shadow-xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <span>🍎 苹果 (iPhone)</span>
          </button>
          <button
            onClick={() => setActiveTab('android')}
            className={`py-2 rounded-lg flex items-center justify-center space-x-1 transition-all ${
              activeTab === 'android'
                ? 'bg-white text-indigo-700 shadow-xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <span>🤖 安卓 (Android)</span>
          </button>
          <button
            onClick={() => setActiveTab('desktop')}
            className={`py-2 rounded-lg flex items-center justify-center space-x-1 transition-all ${
              activeTab === 'desktop'
                ? 'bg-white text-indigo-700 shadow-xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>💻 电脑 (PC/Mac)</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 text-xs text-slate-700 space-y-3">
          {activeTab === 'ios' && (
            <div className="space-y-3">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-[13px]">
                <Share2 className="w-4 h-4 text-indigo-600" />
                <span>苹果 iPhone / iPad (Safari 浏览器) 下载指南：</span>
              </div>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-700 leading-relaxed">
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 1 步：</strong>使用苹果自带的 <strong>Safari 浏览器</strong> 打开当前网页网址。
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    （如果在微信中，请点右上角【...】选择“在 Safari 浏览器中打开”）
                  </div>
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 2 步：</strong>点击屏幕<strong>正下方最底栏中央</strong>的 <strong>【分享】图标</strong>
                  （一个方块中间带有一根向上的箭头 <Share2 className="w-3.5 h-3.5 inline text-blue-600 mx-0.5" />）。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 3 步：</strong>在弹出的功能菜单中<strong>向下轻轻滑动</strong>，找到并点击 <strong>【添加到主屏幕】(Add to Home Screen)</strong>。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 4 步：</strong>点击右上角的 <strong>【添加】</strong> 确认即可！
                </li>
              </ol>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>下载完成：</strong>您的 iPhone 桌面上就会出现一个叫 “DocuMorph OCR” 的 App，点击直接像原生软件一样全屏使用，再也不需要输入网址了！
                </span>
              </div>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="space-y-3">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-[13px]">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>安卓手机 (Chrome / 华为 / 小米 / 三星) 下载指南：</span>
              </div>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-700 leading-relaxed">
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 1 步：</strong>使用 <strong>Chrome 谷歌浏览器</strong> 或手机自带浏览器打开本网页。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 2 步：</strong>如果屏幕底部弹出 <strong>“添加 DocuMorph OCR 到主屏幕”</strong>，直接点击 <strong>【添加】或【安装】</strong>。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 3 步：</strong>若未自动弹出，点击浏览器右上角的 <strong>【三个点 ⋮ 】菜单</strong>。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 4 步：</strong>在下拉菜单中找到并点击 <strong>【安装应用】</strong> 或 <strong>【添加到主屏幕】</strong> 即可！
                </li>
              </ol>
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-900 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  <strong>下载完成：</strong>手机主屏幕将生成桌面图标，支持离线启动、本地缓存与瞬间秒开！
                </span>
              </div>
            </div>
          )}

          {activeTab === 'desktop' && (
            <div className="space-y-3">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-[13px]">
                <Monitor className="w-4 h-4 text-blue-600" />
                <span>电脑端 (Windows / Mac - Google Chrome / Edge) 下载指南：</span>
              </div>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-700 leading-relaxed">
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 1 步：</strong>在电脑使用 Chrome 或 Microsoft Edge 访问本系统网址。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 2 步：</strong>查看浏览器最顶部<strong>网址栏最右侧</strong>（靠近收藏夹五角星的位置）。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 3 步：</strong>你会看到一个电脑屏幕小图标或写着 <strong>【安装应用】(Install)</strong> 的小按钮。
                </li>
                <li className="bg-white p-2.5 rounded-lg border border-slate-200">
                  <strong>第 4 步：</strong>点击并选择 <strong>【安装】</strong>。本软件就会独立成为一个电脑桌面软件，并自动固定到电脑任务栏！
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="mt-5 flex items-center justify-between">
          <button
            onClick={handleCopyLink}
            className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? "网址已复制" : "复制网址到浏览器打开"}</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-xs"
          >
            我知道了，去添加
          </button>
        </div>
      </div>
    </div>
  );
};
