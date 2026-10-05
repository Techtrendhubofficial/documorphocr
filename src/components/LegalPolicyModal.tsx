import React, { useState } from "react";
import { Shield, FileText, RefreshCw, Mail, Phone, Building2, Globe, X } from "lucide-react";

interface LegalPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "terms" | "privacy" | "refund" | "company";
}

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({
  isOpen,
  onClose,
  initialTab = "company"
}) => {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy" | "refund" | "company">(initialTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-800">
              PAVILION VENTURE ENTERPRISE — 法律政策与企业信息
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 px-6 bg-white overflow-x-auto text-xs font-medium">
          <button
            onClick={() => setActiveTab("company")}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "company"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            企业资质与联络
          </button>
          <button
            onClick={() => setActiveTab("refund")}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "refund"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            退款与取消政策 (Refund)
          </button>
          <button
            onClick={() => setActiveTab("terms")}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "terms"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            服务条款 (Terms)
          </button>
          <button
            onClick={() => setActiveTab("privacy")}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === "privacy"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            隐私政策 (Privacy)
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-600">
          {activeTab === "company" && (
            <div className="space-y-4">
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-indigo-900 text-sm">法定运营实体与商业信息</h3>
                <p className="text-slate-700">
                  DocuMorph OCR 系统由马来西亚注册企业 <strong>PAVILION VENTURE ENTERPRISE</strong> 全资运营与技术维护。
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-400 block">注册企业全称</span>
                  <span className="font-semibold text-slate-800">PAVILION VENTURE ENTERPRISE</span>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-400 block">官方授权网站</span>
                  <span className="font-semibold text-indigo-600 flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    https://documorphocr.pavilionventure.com
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-400 block">官方客户支持邮箱</span>
                  <span className="font-semibold text-slate-800 flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    pavilionventureenterprise@gmail.com
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-400 block">客服热线 / WhatsApp</span>
                  <span className="font-semibold text-emerald-600 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    +6016-678 7883 (016-678 7883)
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "refund" && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800 text-sm">退款与保障政策 (Refund & Cancellation Policy)</h3>
              <p>
                我们致力于为每一位中小企业主、会计师与出纳文员提供最精准高效的单据识别转换体验。
              </p>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1">
                <strong className="block font-bold">7 天无理由与技术保障退款承诺：</strong>
                <span>
                  若因系统故障、识别算法无法满足您的特定单据格式要求，或用户误操作重复扣款，自购买之日起 7 个自然日内，您可随时通过 WhatsApp 或邮件联系我们申请全额退款。
                </span>
              </div>
              <p>
                <strong>退款流程：</strong>请将您的付款凭据、激活码及注册邮箱发送至{" "}
                <code className="text-indigo-600 font-mono bg-slate-100 px-1 py-0.5 rounded">
                  pavilionventureenterprise@gmail.com
                </code>{" "}
                或联系官方客服微信/WhatsApp，财务团队将在 1-3 个工作日内原路退回至您的支付账户。
              </p>
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800 text-sm">服务条款 (Terms of Service)</h3>
              <p>
                欢迎使用由 <strong>PAVILION VENTURE ENTERPRISE</strong> 提供的 DocuMorph OCR 服务。使用本服务即表示您同意遵守以下规定：
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li><strong>服务内容：</strong>提供单据拍照、文字 OCR 提取、表格生成及云端分类归档工具。</li>
                <li><strong>合法使用：</strong>用户应确保上传处理的票据、合同和商业文件合法合规，不得利用本服务处理任何违反马来西亚及国际法律的文件。</li>
                <li><strong>知识产权：</strong>用户保留其原始上传数据的所有权利；DocuMorph 软件系统所有权归 PAVILION VENTURE ENTERPRISE 所有。</li>
              </ul>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800 text-sm">隐私与数据安全政策 (Privacy Policy)</h3>
              <p>
                我们高度重视您的商业机密与财务单据安全，严格遵循马来西亚个人资料保护法令 (PDPA 2010)：
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li><strong>数据仅用于识别：</strong>您上传的票据图片仅在安全的内存流中进行 AI 结构化转换，绝不向任何第三方转售或共享。</li>
                <li><strong>端到端加密：</strong>所有网络通信均经由高强度 SSL / TLS 加密传输，保障数据在传输过程中的绝对安全。</li>
                <li><strong>随时删除：</strong>用户在系统内可一键删除历史识别记录与单据存档。</li>
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-400">© 2026 PAVILION VENTURE ENTERPRISE. All Rights Reserved.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-lg transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
