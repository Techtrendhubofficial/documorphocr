/**
 * License and Card-Key Activation Service for DocuMorph OCR
 * Manages device IDs, card key generation, validation, and redemption.
 * Supporting:
 * - Free Tier (5 free scans)
 * - Starter Plan (RM 49 - 100 receipts / 30 days)
 * - Pro Plan (RM 199 - Unlimited / 30 days - Most Popular)
 * - Enterprise Plan (RM 599 - Unlimited / 30 days + AutoCount/SQL/Xero Export & VIP Support)
 */

const DEVICE_ID_KEY = "documorph_device_id";
const REDEEMED_KEYS_STORAGE = "documorph_redeemed_keys";
const EXTRA_PAID_USES_KEY = "documorph_extra_paid_uses";
const VIP_EXPIRE_AT_KEY = "documorph_vip_expire_at";
const IS_ENTERPRISE_KEY = "documorph_is_enterprise";

export const OWNER_WHATSAPP_NUMBER = "60166787883";
export const OWNER_WHATSAPP_DISPLAY = "016-678 7883";

// Official Corporate & Banking Information
export const COMPANY_DETAILS = {
  companyName: "PAVILION VENTURE ENTERPRISE",
  bankName: "OCBC BANK",
  accountNumber: "7051421795",
  duitNowId: "202603191407",
  ssmRegistration: "202603191407 (JR0193489-X)",
  supportWhatsApp: "016-678 7883",
  officialDomain: "https://documorphocr.pavilionventure.com",
};

// Simple deterministic salt for generating verifiable offline codes
const SALT = "DM_OCR_2026_MY";

/**
 * Returns a persistent unique device ID for this browser (e.g. DEV-7B92)
 */
export function getDeviceId(): string {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return "DEV-DEMO";
  }
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase();
    id = `DEV-${randomHex}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

/**
 * Deterministic 4-character checksum for a prefix and salt
 */
function calculateChecksum(payload: string): string {
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(4, "0");
  return hex.substring(hex.length - 4);
}

export type PlanKeyType = "STARTER_100" | "PRO_UNLIMITED" | "ENTERPRISE_TEAM" | "50_USES" | "VIP_MONTH";

/**
 * Generates an authentic activation card-key for admin distribution
 */
export function generateCardKey(type: PlanKeyType): { code: string; label: string; plan: string } {
  let prefix = "STR49";
  let label = "入门版 (Starter Plan) - 100张收据 (RM 49)";
  let plan = "starter";

  if (type === "PRO_UNLIMITED" || type === "VIP_MONTH") {
    prefix = "PRO19";
    label = "🔥 专业版 (Pro Plan) - 30天无限量 (RM 199)";
    plan = "pro";
  } else if (type === "ENTERPRISE_TEAM") {
    prefix = "ENT59";
    label = "🚀 企业版 (Enterprise Plan) - 团队无限+会计对接 (RM 599)";
    plan = "enterprise";
  } else if (type === "50_USES") {
    prefix = "STR49";
    label = "入门版 (Starter Plan) - 100张收据 (RM 49)";
    plan = "starter";
  }

  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  const checksum = calculateChecksum(`${prefix}-${randomChars}-${SALT}`);
  const code = `${prefix}-${randomChars}-${checksum}`;

  return { code, label, plan };
}

export interface RedeemResult {
  success: boolean;
  message: string;
  type?: "STARTER_100" | "PRO_UNLIMITED" | "ENTERPRISE_TEAM" | "50_USES" | "VIP_MONTH" | "ADMIN_PERMANENT";
  addedUses?: number;
  vipDays?: number;
  isEnterprise?: boolean;
}

/**
 * Validates and redeems a card key
 */
export function redeemCardKey(inputKey: string): RedeemResult {
  const clean = inputKey.trim().toUpperCase();
  if (!clean) {
    return { success: false, message: "请输入激活码" };
  }

  // Master key override
  if (clean === "888888") {
    setEnterpriseActive(true);
    addVipDays(365);
    return {
      success: true,
      type: "ADMIN_PERMANENT",
      message: "🎉 创始人永久管理与企业旗舰特权已全开！",
    };
  }

  // Check if already redeemed on this device
  const redeemed = getRedeemedKeys();
  if (redeemed.includes(clean)) {
    return { success: false, message: "该激活码已被使用过，不能重复兑换。" };
  }

  const parts = clean.split("-");
  if (parts.length !== 3) {
    return { success: false, message: "激活码格式不正确，标准格式如：PRO19-XXXX-XXXX" };
  }

  const [prefix, randomPart, checksum] = parts;
  const validPrefixes = ["STR49", "PRO19", "ENT59", "VIP50", "VIPMO"];
  if (!validPrefixes.includes(prefix)) {
    return { success: false, message: "无效的激活码前缀，请核对后重试。" };
  }

  // Verify mathematical checksum
  const expectedChecksum = calculateChecksum(`${prefix}-${randomPart}-${SALT}`);
  if (checksum !== expectedChecksum) {
    return { success: false, message: "激活码无效或输入有误，请核对每个字母数字。" };
  }

  // Valid! Save to redeemed list
  markKeyAsRedeemed(clean);

  if (prefix === "STR49" || prefix === "VIP50") {
    const uses = prefix === "STR49" ? 100 : 50;
    addExtraPaidUses(uses);
    addVipDays(30);
    return {
      success: true,
      type: "STARTER_100",
      addedUses: uses,
      vipDays: 30,
      message: `🎉 兑换成功！已为您开通【入门版】（+${uses}次额度，30天有效，无自动扣款）！`,
    };
  } else if (prefix === "ENT59") {
    setEnterpriseActive(true);
    addVipDays(30);
    return {
      success: true,
      type: "ENTERPRISE_TEAM",
      vipDays: 30,
      isEnterprise: true,
      message: "🚀 恭喜！【DocuMorph 企业旗舰版】特权已全面激活！享受无限收据处理与会计软件对接！",
    };
  } else {
    // Pro 30 Days VIP
    addVipDays(30);
    return {
      success: true,
      type: "PRO_UNLIMITED",
      vipDays: 30,
      message: "👑 恭喜！【专业版 Pro Plan】特权已激活，未来 30 天内无限张收据快速识别！",
    };
  }
}

export function getRedeemedKeys(): string[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(REDEEMED_KEYS_STORAGE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markKeyAsRedeemed(key: string) {
  const list = getRedeemedKeys();
  list.push(key);
  localStorage.setItem(REDEEMED_KEYS_STORAGE, JSON.stringify(list));
}

export function getExtraPaidUses(): number {
  try {
    if (typeof localStorage === "undefined") return 0;
    const val = localStorage.getItem(EXTRA_PAID_USES_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch {
    return 0;
  }
}

export function addExtraPaidUses(count: number) {
  const current = getExtraPaidUses();
  const next = current + count;
  localStorage.setItem(EXTRA_PAID_USES_KEY, next.toString());
}

export function consumeOneExtraPaidUse(): boolean {
  const current = getExtraPaidUses();
  if (current > 0) {
    localStorage.setItem(EXTRA_PAID_USES_KEY, (current - 1).toString());
    return true;
  }
  return false;
}

export function getVipExpireAt(): number | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const val = localStorage.getItem(VIP_EXPIRE_AT_KEY);
    return val ? parseInt(val, 10) : null;
  } catch {
    return null;
  }
}

export function isVipActive(): boolean {
  if (typeof localStorage !== "undefined") {
    if (localStorage.getItem("isPremium") === "true") {
      return true;
    }
  }
  const expire = getVipExpireAt();
  if (!expire) return false;
  return Date.now() < expire;
}

export function addVipDays(days: number) {
  const now = Date.now();
  const currentExpire = getVipExpireAt();
  const baseTime = currentExpire && currentExpire > now ? currentExpire : now;
  const newExpire = baseTime + days * 24 * 60 * 60 * 1000;
  localStorage.setItem(VIP_EXPIRE_AT_KEY, newExpire.toString());
}

export function isEnterpriseActive(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(IS_ENTERPRISE_KEY) === "true" || isVipActive();
}

export function setEnterpriseActive(active: boolean) {
  localStorage.setItem(IS_ENTERPRISE_KEY, active ? "true" : "false");
}

/**
 * Builds direct WhatsApp URL with pre-filled automated message
 * Supports 中文 (zh), Bahasa Melayu (ms), and English (en)
 */
export function buildWhatsAppOrderUrl(
  planName: string,
  price: string,
  lang: "zh" | "ms" | "en" = "zh"
): string {
  const devId = getDeviceId();

  let text = "";
  if (lang === "ms") {
    text = `Halo Bos! Saya berminat nak langgan DocuMorph OCR:
📦 Pakej Pilihan: ${planName} (${price})
✅ 100% Tiada Yuran Bulanan / Sekali Bayar Sahaja!
📱 ID Peranti Saya: ${devId}
🏢 Pembayaran Kepada: ${COMPANY_DETAILS.companyName}
🏦 OCBC Bank: ${COMPANY_DETAILS.accountNumber}
🆔 DuitNow ID: ${COMPANY_DETAILS.duitNowId}

Sila sahkan pembayaran dan berikan Kod Pengaktifan (Activation Key) saya ya. Terima kasih!`;
  } else if (lang === "en") {
    text = `Hello! I would like to subscribe to DocuMorph OCR:
📦 Selected Plan: ${planName} (${price})
✅ One-time payment only / No auto-deduction
📱 My Device ID: ${devId}
🏢 Payable To: ${COMPANY_DETAILS.companyName}
🏦 OCBC Bank: ${COMPANY_DETAILS.accountNumber}
🆔 DuitNow ID: ${COMPANY_DETAILS.duitNowId}

Please verify payment and issue my Activation Card Key, thank you!`;
  } else {
    text = `你好老板！我想订购 DocuMorph OCR 智能识别器：
📦 订购方案：${planName} (${price})
✅ 一次性付款 · 绝无自动续费扣款陷阱
📱 我的设备专属编号：${devId}
🏢 收款公司：${COMPANY_DETAILS.companyName}
🏦 OCBC 银行：${COMPANY_DETAILS.accountNumber}
🆔 DuitNow ID：${COMPANY_DETAILS.duitNowId}

我准备好付款了，请发给我确认并发送专属激活码，谢谢！`;
  }

  return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/**
 * Builds ready-to-copy response template for WhatsApp
 */
export function buildAdminWhatsAppReplyTemplate(cardKey: string, planName: string): string {
  return `老板您好！您的款项已收到（PAVILION VENTURE ENTERPRISE），感谢您的信任！
已为您成功开通：
📦 订购方案：${planName}
🎟️ 专属激活码：${cardKey}
👉 激活方法：
1. 打开 DocuMorph OCR 转换器网页；
2. 点击右上角或升级窗口中的【输入激活码】；
3. 粘贴上述卡密并点击【立即激活】，即可立刻使用！

⚠️ 提示：本方案付一次用一个月，绝不绑定信用卡，绝无自动扣款，放心使用！
官方支持 WhatsApp: ${OWNER_WHATSAPP_DISPLAY}，祝您生意兴隆！`;
}
