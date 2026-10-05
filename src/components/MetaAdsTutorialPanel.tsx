import React, { useState, useEffect } from "react";
import {
  getStoredPixelId,
  setStoredPixelId,
  MetaAnalytics,
} from "../services/metaPixelService";
import {
  Target,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  Sparkles,
  Zap,
  TrendingUp,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  MousePointerClick,
  Users,
} from "lucide-react";

export const MetaAdsTutorialPanel: React.FC = () => {
  const [pixelId, setPixelId] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    setPixelId(getStoredPixelId());
  }, []);

  const handleSavePixel = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredPixelId(pixelId);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleTestEvent = () => {
    MetaAnalytics.pageView();
    MetaAnalytics.initiateCheckout("测试专业版 Pro", 199);
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  // Ready-to-use Ad Copy Templates
  const adTemplates = [
    {
      title: "🔥 模板 1：痛点共鸣型（最适合老板、承包商、餐饮零售）",
      headline: "还在一张张手工敲收据进 Excel？拍照 1 秒自动生成会计表！",
      body: `【马来西亚老板/财务注意了】月底看到一整叠油站单、Supplier发票、手写收据就头疼？😭

以前：
❌ 员工一个字一个字慢慢敲，加班还容易算错
❌ AutoCount / SQL Accounting 手工录入到半夜
❌ 还要另外买一个月 RM80 的 Adobe 会员给 PDF 盖章签名

现在用【DocuMorph 智能 OCR 会计系统】：
✅ 手机拍照 / 上传图片，1秒自动提取【商家名、单据号、日期、SST 税额、总金额】！
✅ 一键导出【Excel 会计分录表】与【AutoCount / SQL Accounting 标准账目】
✅ 独家附赠：【免费 PDF 盖公章/电子签名/改字/涂黑机密】工具，彻底省下 Adobe 订阅费！
✅ 100% 本地浏览器离线安全处理，公司商业财务机密绝不外泄！

🇲🇾 本地公司 PAVILION VENTURE ENTERPRISE 官方研发
⚡ 现在点击下方链接，免注册立即免费体验 3 次试用！👇
🔗 https://documorphocr.pavilionventure.com`,
    },
    {
      title: "💼 模板 2：专业效率型（针对会计事务所、代账公司、Audit）",
      headline: "专为马来西亚中小企业量身打造的 AI 财务单据识别与 PDF 工作室",
      body: `做 Accounting / Bookkeeping 最花时间的，不是做账，而是【录入客户给的一堆破旧单据】！

有了 DocuMorph OCR，您的记账效率提升 10 倍以上：
📊 无论多模糊的餐饮小票、五金行手写单、长条收据，一键还原成排版整齐的数字表格！
💰 自动计算 0% / 6% / 8% / 10% SST 销售与服务税，完美对接 LHDN 电子发票报税标准！
📑 内置 PDF 双环红印章生成器与手写电子签名，合同随时在线盖章！

👉 永久买断 / 超值年费，无隐形费用！
💬 点击下方按钮，直接在 WhatsApp 咨询专属客服与专属优惠！`,
    },
  ];

  return (
    <div className="space-y-6 text-slate-700">
      {/* 1. Meta Pixel ID Configuration */}
      <div className="bg-gradient-to-br from-indigo-50/70 via-blue-50/40 to-white rounded-2xl p-5 border border-indigo-100 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
              <Target className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Meta (Facebook) 像素绑定 (Pixel ID)
              </h3>
              <p className="text-xs text-slate-500">
                绑定后，系统将自动为您的 Facebook 广告追踪「浏览网页、点击 WhatsApp 订购、付款完成」全流程！
              </p>
            </div>
          </div>
          {pixelId ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              像素已激活运行中
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
              未配置 Pixel
            </span>
          )}
        </div>

        <form onSubmit={handleSavePixel} className="mt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="例如：893712849102847（在 FB 事件管理工具里获取）"
                className="w-full pl-3 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all shadow-xs"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-xs shrink-0 flex items-center justify-center space-x-1.5 active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>保存并立即生效</span>
            </button>
          </div>

          {savedSuccess && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center space-x-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Pixel ID 保存成功！全站已注入 Meta 官方追踪代码，已开启 PageView 与转化追踪！
              </span>
            </div>
          )}

          {pixelId && (
            <div className="flex items-center justify-between pt-2 border-t border-indigo-100/80 text-xs">
              <span className="text-slate-500">
                当前监听事件：
                <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded mx-1">PageView</code>
                <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded mx-1">InitiateCheckout</code>
                <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded mx-1">Contact (WhatsApp)</code>
                <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded mx-1">Purchase</code>
              </span>
              <button
                type="button"
                onClick={handleTestEvent}
                className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-medium shadow-2xs transition-all active:scale-95"
              >
                {testSent ? "✅ 测试事件已发送！" : "⚡ 发送测试事件验证"}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* 2. Step by Step Guide: How to Get Pixel ID */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
          <HelpCircle className="w-4 h-4 text-indigo-600" />
          <span>新手指南：如何获取您的 Facebook Pixel ID？（只需 2 分钟）</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px]">
              1
            </span>
            <p className="font-semibold text-slate-800">打开 Meta 商务平台</p>
            <p className="text-slate-500 leading-relaxed">
              用电脑浏览器访问{" "}
              <a
                href="https://business.facebook.com"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 underline font-medium inline-flex items-center"
              >
                business.facebook.com <ExternalLink className="w-3 h-3 ml-0.5" />
              </a>
              ，登录您的 Facebook 账号。
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px]">
              2
            </span>
            <p className="font-semibold text-slate-800">进入事件管理工具</p>
            <p className="text-slate-500 leading-relaxed">
              左侧菜单点击「所有工具 (All Tools)」➔ 选择「事件管理工具 (Events Manager)」，点击「关联数据源 (Connect Data)」➔ 选择「网站 (Web)」。
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px]">
              3
            </span>
            <p className="font-semibold text-slate-800">复制 15-16 位数字 ID</p>
            <p className="text-slate-500 leading-relaxed">
              创建完成后，在数据源设置中会看到一串类似 <code className="bg-slate-200 px-1 py-0.5 rounded font-mono">128938219481923</code> 的数字，直接复制粘贴到上方保存即可！
            </p>
          </div>
        </div>
      </div>

      {/* 3. The Most Profitable Facebook Ad Strategy in Malaysia */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-emerald-600" />
          <h4 className="text-sm font-bold text-slate-900">
            🇲🇾 马来西亚本土 FB 广告投放大师攻略（低成本、高转化打法）
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Strategy A */}
          <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                打法一：直通 WhatsApp 互动广告（最推荐）
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800 font-bold text-[10px]">
                ROI 最高
              </span>
            </div>
            <ul className="space-y-1.5 text-slate-600 leading-relaxed list-disc list-inside">
              <li>
                <strong>广告目标选择</strong>：【互动 (Engagement)】➔ 转化位置选【消息应用 (Messaging Apps)】➔ 勾选您的 WhatsApp Business（60166787883）。
              </li>
              <li>
                <strong>受众年龄</strong>：28 岁 - 55 岁（中小企业老板、自雇人士、会计）。
              </li>
              <li>
                <strong>地域定位</strong>：雪隆 (Klang Valley)、柔佛 (Johor)、槟城 (Penang)。
              </li>
              <li>
                <strong>优势</strong>：客人一按广告直接进 WhatsApp，您可以直接发测试截图或直接收转账水单，成交极其迅速！
              </li>
            </ul>
          </div>

          {/* Strategy B */}
          <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-800 flex items-center gap-1.5">
                <MousePointerClick className="w-4 h-4 text-blue-600" />
                打法二：落地页免费试用引流广告
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-200 text-blue-800 font-bold text-[10px]">
                自动裂变
              </span>
            </div>
            <ul className="space-y-1.5 text-slate-600 leading-relaxed list-disc list-inside">
              <li>
                <strong>广告目标选择</strong>：【流量 (Traffic)】或【销售 (Sales)】➔ 目标网页填您的官网网址。
              </li>
              <li>
                <strong>转化优势</strong>：客户不需要注册账号，在手机上当场上传一张收据体验，1秒被震撼，免费额度用完自动触发付费升级。
              </li>
              <li>
                <strong>像素赋能</strong>：绑定 Pixel 后，FB 智能算法会自动寻找“最容易在网页点击购买”的人群进行精准追投！
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. Ready-to-Copy High-Converting Ad Copy Templates */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-900">
              爆款广告文案模板（已针对马来西亚市场调优 · 一键复制直接发帖）
            </h4>
          </div>
        </div>

        <div className="space-y-4">
          {adTemplates.map((template, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs sm:text-sm">
                  {template.title}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(template.body, idx)}
                  className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-medium shadow-2xs transition-all flex items-center space-x-1 active:scale-95"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">已复制全部文案！</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>一键复制广告文案</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200 font-medium text-slate-700 text-xs">
                <span className="text-indigo-600 font-bold mr-1">建议广告主标题：</span>
                {template.headline}
              </div>

              <pre className="p-3 bg-white rounded-lg border border-slate-200 font-sans text-slate-600 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                {template.body}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
