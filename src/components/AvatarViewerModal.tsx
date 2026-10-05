import React from "react";
import { X, Download, ExternalLink, ShieldCheck, Check, Copy } from "lucide-react";

interface AvatarViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AvatarViewerModal: React.FC<AvatarViewerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const avatarSrc = "/avatar.jpg";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin + avatarSrc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-sm shadow">
              PV
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                PAVILION VENTURE 官方品牌头像
              </h3>
              <p className="text-[11px] text-slate-500">
                1:1 正方形超高清商业标识
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 text-center space-y-5">
          <div className="relative mx-auto w-48 h-48 rounded-2xl overflow-hidden border-4 border-white shadow-xl ring-1 ring-slate-200 group">
            <img
              src={avatarSrc}
              alt="PAVILION VENTURE Logo Avatar"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow">
              HD 1024px
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center space-x-1.5 text-xs font-semibold text-emerald-600">
              <ShieldCheck className="w-4 h-4" />
              <span>官方认证品牌专属视觉资产</span>
            </div>
            <p className="text-xs text-slate-500">
              适用于 WhatsApp Business、小红书、Facebook、TikTok 与企业名片
            </p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href={avatarSrc}
              download="Pavilion_Venture_Official_Avatar.jpg"
              className="flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold text-xs shadow-md transition-all"
            >
              <Download className="w-4 h-4" />
              <span>下载保存高清图</span>
            </a>

            <button
              onClick={handleCopyLink}
              className="flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-semibold text-xs transition-all"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-600">已复制链接</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>复制图片链接</span>
                </>
              )}
            </button>
          </div>

          <a
            href={avatarSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1 text-[11px] text-indigo-600 hover:underline pt-1"
          >
            <span>在浏览器新标签页中打开原图</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
