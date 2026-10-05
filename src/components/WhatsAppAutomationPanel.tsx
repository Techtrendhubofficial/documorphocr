import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Send,
  FileSpreadsheet,
  Zap,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Bot,
  Truck,
  FileText,
  Sliders,
  AlertTriangle,
  Play,
  Download,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface WhatsAppStatusData {
  config: {
    phoneNumberId: string;
    wabaId: string;
    accessTokenMasked: string;
    verifyToken: string;
    autoDelivery: boolean;
    autoOcr: boolean;
    autoReply: boolean;
    ownerPhone: string;
  };
  webhookUrl: string;
  stats: {
    total: number;
    deliveries: number;
    ocr: number;
    replies: number;
    isLiveConfigured: boolean;
  };
  logs: Array<{
    id: string;
    timestamp: string;
    type: "delivery" | "ocr" | "reply" | "system";
    phone: string;
    senderName?: string;
    summary: string;
    content?: string;
    excelFileId?: string;
    excelFileName?: string;
    status: "success" | "simulated" | "failed";
  }>;
}

export const WhatsAppAutomationPanel: React.FC = () => {
  const [data, setData] = useState<WhatsAppStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Edit config modal / state
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [verifyToken, setVerifyToken] = useState("documorph_verify_token_2026");
  const [ownerPhone, setOwnerPhone] = useState("60166787883");
  const [saveStatus, setSaveStatus] = useState<string>("");

  // Test state
  const [testTab, setTestTab] = useState<"delivery" | "ocr" | "reply" | "direct">("delivery");
  const [testPhone, setTestPhone] = useState("016-678 7883");
  const [testName, setTestName] = useState("Jason Ang (贵宾测试)");
  const [testPlan, setTestPlan] = useState<"starter" | "pro" | "enterprise">("pro");
  const [testVendor, setTestVendor] = useState("MR. D.I.Y. (M) SDN BHD");
  const [testQuestion, setTestQuestion] = useState("请问你们系统支持直接导入 AutoCount 和 SQL Accounting 吗？怎么收费？");
  const [directMessage, setDirectMessage] = useState("您好！这是来自 DocuMorph OCR 的 WhatsApp 自动化直发测试。");

  const [testingRunning, setTestingRunning] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  // Fetch status
  const loadStatus = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/whatsapp/status");
      const json = await res.json();
      if (json.success) {
        setData(json);
        setPhoneNumberId(json.config.phoneNumberId || "");
        setWabaId(json.config.wabaId || "");
        setVerifyToken(json.config.verifyToken || "documorph_verify_token_2026");
        setOwnerPhone(json.config.ownerPhone || "60166787883");
      }
    } catch (e) {
      console.error("Failed to load WhatsApp status", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleCopy = (text: string, type: "webhook" | "token") => {
    navigator.clipboard.writeText(text);
    if (type === "webhook") {
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    } else {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaveStatus("正在保存中...");
      const res = await fetch("/api/whatsapp/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumberId: phoneNumberId.trim(),
          wabaId: wabaId.trim(),
          accessToken: accessToken.trim() || undefined,
          verifyToken: verifyToken.trim(),
          ownerPhone: ownerPhone.trim(),
        }),
      });
      const resData = await res.json();
      if (resData.success) {
        setSaveStatus("✅ 配置已成功保存！");
        setTimeout(() => {
          setSaveStatus("");
          setIsConfigOpen(false);
        }, 1200);
        loadStatus();
      } else {
        setSaveStatus("❌ 保存失败：" + (resData.error || "未知错误"));
      }
    } catch (err: any) {
      setSaveStatus("❌ 请求失败：" + err.message);
    }
  };

  const runSimulation = async (eventType: "simulate_payment" | "simulate_receipt" | "simulate_question") => {
    try {
      setTestingRunning(true);
      setTestResult(null);

      const payload: any = {
        eventType,
        phone: testPhone,
        customerName: testName,
      };

      if (eventType === "simulate_payment") {
        payload.planId = testPlan;
      } else if (eventType === "simulate_receipt") {
        payload.receiptVendor = testVendor;
      } else if (eventType === "simulate_question") {
        payload.question = testQuestion;
      }

      const res = await fetch("/api/whatsapp/simulate-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      setTestResult(result);
      loadStatus();
    } catch (err: any) {
      setTestResult({ error: err.message || "测试执行失败" });
    } finally {
      setTestingRunning(false);
    }
  };

  const runDirectMessage = async () => {
    try {
      setTestingRunning(true);
      setTestResult(null);
      const res = await fetch("/api/whatsapp/test-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: testPhone,
          message: directMessage,
        }),
      });
      const result = await res.json();
      setTestResult(result);
      loadStatus();
    } catch (err: any) {
      setTestResult({ error: err.message || "发送失败" });
    } finally {
      setTestingRunning(false);
    }
  };

  const webhookFullUrl =
    data?.webhookUrl ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/api/webhook/whatsapp`
      : "https://documorphocr.pavilionventure.com/api/webhook/whatsapp");

  return (
    <div className="space-y-5 text-slate-800">
      {/* Top Banner: Core 3 Workflows Status */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-indigo-950 text-white shadow-xl border border-emerald-500/20">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold border border-emerald-400/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              WhatsApp 三大核心自动化已接通
            </div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              WhatsApp API 全自动业务引擎
            </h3>
            <p className="text-xs text-slate-300">
              自动发货 · 单据识别回传 Excel · 24h AI 客服获客促成交
            </p>
          </div>
          <button
            onClick={() => setIsConfigOpen(!isConfigOpen)}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center gap-1.5 transition-all"
          >
            <Sliders className="w-3.5 h-3.5" />
            {isConfigOpen ? "收起配置" : "Meta API 配置"}
          </button>
        </div>

        {/* 3 Core Workflow Status Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-3 border-t border-slate-700/50">
          {/* Card 1 */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5" /> 场景 1：自动发货
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            </div>
            <p className="text-[11px] font-bold text-slate-200">有人付款 → WhatsApp 秒发</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Stripe/FPX付款成功，自动推送激活码 + 官方收据 + AutoCount 教程
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-indigo-400 flex items-center gap-1">
                <FileSpreadsheet className="w-3.5 h-3.5" /> 场景 2：收据转 Excel
              </span>
              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
            </div>
            <p className="text-[11px] font-bold text-slate-200">丢收据来 → 自动回传 Excel</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              客户发单据照片，AI 3秒提取生成 AutoCount/SQL 凭证表回传
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
                <Bot className="w-3.5 h-3.5" /> 场景 3：AI 促单
              </span>
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            </div>
            <p className="text-[11px] font-bold text-slate-200">有人问问题 → AI 促成成交</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              懂大马会计与SST/LHDN规范，24h极速回复并带付款链接促单
            </p>
          </div>
        </div>
      </div>

      {/* Meta API Configuration Form (Collapsible) */}
      {isConfigOpen && (
        <form
          onSubmit={handleSaveConfig}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5 animate-in slide-in-from-top-2 duration-150"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Meta 官方 WhatsApp Business Cloud API 配置
            </h4>
            <span className="text-[10px] text-slate-500">
              在 developers.facebook.com &gt; WhatsApp &gt; API Setup 获取
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Phone Number ID (电话号码 ID)
              </label>
              <input
                type="text"
                value={phoneNumberId}
                onChange={(e) => setPhoneNumberId(e.target.value)}
                placeholder="例如: 106382918274918"
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                WhatsApp Business Account ID (WABA ID)
              </label>
              <input
                type="text"
                value={wabaId}
                onChange={(e) => setWabaId(e.target.value)}
                placeholder="例如: 298174829104829"
                className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              Permanent Access Token (永久访问令牌)
            </label>
            <input
              type="password"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              placeholder={data?.config.accessTokenMasked ? `已配置 (${data.config.accessTokenMasked})，留空则保持不变` : "EAAG..."}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          {/* Webhook URL & Verify Token for Meta Portal */}
          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
            <p className="text-[11px] font-bold text-slate-800">
              📌 Meta 开发者后台 Webhook 填写指南：
            </p>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div className="truncate mr-2">
                  <span className="text-[10px] text-slate-400 block">Callback URL (回调地址)：</span>
                  <span className="font-mono text-slate-700 text-xs font-semibold">{webhookFullUrl}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(webhookFullUrl, "webhook")}
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center gap-1 border border-emerald-200"
                >
                  {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedWebhook ? "已复制" : "复制"}
                </button>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 block">Verify Token (验证口令)：</span>
                  <span className="font-mono text-slate-700 text-xs font-semibold">{verifyToken}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(verifyToken, "token")}
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center gap-1 border border-emerald-200"
                >
                  {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedToken ? "已复制" : "复制"}
                </button>
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              💡 在 Meta Webhook 订阅勾选【messages】事件即可，无需任何代码！
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-emerald-700">{saveStatus}</span>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
            >
              保存 Meta API 配置
            </button>
          </div>
        </form>
      )}

      {/* Interactive Testing Workbench */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Play className="w-4 h-4 text-indigo-600" />
              三大场景现场即时测试工作台
            </h4>
            <p className="text-[10px] text-slate-500">
              无需等待客户上门，站长可直接现场模拟体验完整的全自动化闭环！
            </p>
          </div>
          <button
            onClick={loadStatus}
            disabled={isLoading}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            title="刷新数据"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Tab switcher for testing */}
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs">
          <button
            onClick={() => {
              setTestTab("delivery");
              setTestResult(null);
            }}
            className={`flex-1 py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
              testTab === "delivery"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> 1. 测试付款发货
          </button>
          <button
            onClick={() => {
              setTestTab("ocr");
              setTestResult(null);
            }}
            className={`flex-1 py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
              testTab === "ocr"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> 2. 测试单据转Excel
          </button>
          <button
            onClick={() => {
              setTestTab("reply");
              setTestResult(null);
            }}
            className={`flex-1 py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
              testTab === "reply"
                ? "bg-white text-amber-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> 3. 测试AI客服促单
          </button>
          <button
            onClick={() => {
              setTestTab("direct");
              setTestResult(null);
            }}
            className={`flex-1 py-1.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1 ${
              testTab === "direct"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Send className="w-3.5 h-3.5" /> 4. 直发测试
          </button>
        </div>

        {/* Tab 1: Delivery Test */}
        {testTab === "delivery" && (
          <div className="space-y-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/60">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                  接收手机号 (WhatsApp)
                </label>
                <input
                  type="text"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                  模拟买家名称
                </label>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                  模拟购买套餐
                </label>
                <select
                  value={testPlan}
                  onChange={(e: any) => setTestPlan(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="pro">👑 专业版 (RM 199/月 - 热门)</option>
                  <option value="enterprise">💎 企业旗舰版 (RM 599)</option>
                  <option value="starter">🚀 入门版 (RM 49)</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => runSimulation("simulate_payment")}
              disabled={testingRunning}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {testingRunning ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Zap className="w-4 h-4" />
              )}
              立即触发【有人付款 → WhatsApp 自动发货】测试
            </button>
          </div>
        )}

        {/* Tab 2: OCR to Excel Test */}
        {testTab === "ocr" && (
          <div className="space-y-3 p-3 rounded-xl bg-indigo-50/50 border border-indigo-200/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                  模拟商户/供应商名称
                </label>
                <input
                  type="text"
                  value={testVendor}
                  onChange={(e) => setTestVendor(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                  发送目标手机号
                </label>
                <input
                  type="text"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>

            <button
              onClick={() => runSimulation("simulate_receipt")}
              disabled={testingRunning}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {testingRunning ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              立即触发【有人丢收据来 → AI 识别并生成标准 Excel】测试
            </button>
          </div>
        )}

        {/* Tab 3: AI Reply & Closing Test */}
        {testTab === "reply" && (
          <div className="space-y-3 p-3 rounded-xl bg-amber-50/50 border border-amber-200/60">
            <div>
              <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                模拟客户在 WhatsApp 提出的咨询问题
              </label>
              <textarea
                value={testQuestion}
                onChange={(e) => setTestQuestion(e.target.value)}
                rows={2}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>

            <button
              onClick={() => runSimulation("simulate_question")}
              disabled={testingRunning}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {testingRunning ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              立即触发【有人问问题 → AI 自动专业解答并推单成交】测试
            </button>
          </div>
        )}

        {/* Tab 4: Direct Message Test */}
        {testTab === "direct" && (
          <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                接收手机号码
              </label>
              <input
                type="text"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="例如: 0166787883 或 60166787883"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                消息正文
              </label>
              <textarea
                value={directMessage}
                onChange={(e) => setDirectMessage(e.target.value)}
                rows={2}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <button
              onClick={runDirectMessage}
              disabled={testingRunning}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {testingRunning ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              一键发送真实 WhatsApp 测试消息
            </button>
          </div>
        )}

        {/* Test Result Display */}
        {testResult && (
          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs space-y-2 border border-slate-700 animate-in fade-in duration-200">
            <div className="flex items-center justify-between text-emerald-400 font-bold border-b border-slate-800 pb-1.5">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                测试执行成功！模拟消息已生成：
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {new Date().toLocaleTimeString()}
              </span>
            </div>

            {/* If Excel download is available */}
            {testResult.downloadUrl && (
              <div className="p-2.5 rounded-lg bg-indigo-950/80 border border-indigo-500/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-indigo-300 font-semibold block">
                    📊 已自动生成专属 AutoCount / SQL Accounting 标准 Excel：
                  </span>
                  <span className="text-xs font-mono text-white">
                    {testResult.filename || "DocuMorph_Receipt.xlsx"}
                  </span>
                </div>
                <a
                  href={testResult.downloadUrl}
                  download
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> 立即下载 Excel
                </a>
              </div>
            )}

            {/* Generated Message Content */}
            <div className="p-2.5 rounded-lg bg-slate-800/90 text-slate-200 font-sans whitespace-pre-wrap text-[11px] leading-relaxed max-h-48 overflow-y-auto border border-slate-700/60">
              {testResult.reply ||
                testResult.replySummary ||
                testResult.result?.log?.content ||
                JSON.stringify(testResult, null, 2)}
            </div>
          </div>
        )}
      </div>

      {/* Live Event Stream / Activity Logs */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            WhatsApp 自动化实时活动流水日志
          </h4>
          <span className="text-[10px] text-slate-500">
            总记录: {data?.logs.length || 0} 条
          </span>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {(!data?.logs || data.logs.length === 0) ? (
            <p className="text-xs text-slate-400 text-center py-4">暂无活动日志</p>
          ) : (
            data.logs.map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-start justify-between gap-2 hover:bg-slate-100/70 transition-all"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                        log.type === "delivery"
                          ? "bg-emerald-100 text-emerald-800"
                          : log.type === "ocr"
                          ? "bg-indigo-100 text-indigo-800"
                          : log.type === "reply"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-800"
                      }`}
                    >
                      {log.type === "delivery"
                        ? "自动发货"
                        : log.type === "ocr"
                        ? "单据OCR"
                        : log.type === "reply"
                        ? "AI客服"
                        : "系统"}
                    </span>
                    <span className="font-mono text-slate-500 text-[10px]">{log.timestamp}</span>
                    <span className="font-bold text-slate-800 text-[11px] truncate">
                      {log.senderName ? `${log.senderName} (${log.phone})` : log.phone}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px] line-clamp-1">{log.summary}</p>
                </div>

                {log.excelFileId && (
                  <a
                    href={`/api/whatsapp/download/${log.excelFileId}`}
                    download
                    className="shrink-0 p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[10px] flex items-center gap-1"
                    title="下载生成的Excel"
                  >
                    <Download className="w-3.5 h-3.5" /> Excel
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
