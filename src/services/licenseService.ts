/**
 * License and Card-Key Activation Service for DocuMorph OCR
 * Manages device IDs, card key generation, validation, and redemption.
 */

const DEVICE_ID_KEY = "documorph_device_id";
const REDEEMED_KEYS_STORAGE = "documorph_redeemed_keys";
const EXTRA_PAID_USES_KEY = "documorph_extra_paid_uses";
const VIP_EXPIRE_AT_KEY = "documorph_vip_expire_at";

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
};

// Simple deterministic salt for generating verifiable offline codes
const SALT = "DM_OCR_2026_MY";

/**
 * Returns a persistent unique device ID for this browser (e.g. DEV-7B92)
 */
export function getDeviceId(): string {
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

/**
 * Generates an authentic activation card-key for admin distribution
 * Types:
 * - '50_USES': Gives 50 extra uses (VIP50-XXXX-YYYY)
 * - 'VIP_MONTH': Gives 30 days unlimited access (VIPMO-XXXX-YYYY)
 */
export function generateCardKey(type: "50_USES" | "VIP_MONTH"): { code: string; label: string } {
  const prefix = type === "50_USES" ? "VIP50" : "VIPMO";
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  const checksum = calculateChecksum(`${prefix}-${randomChars}-${SALT}`);
  const code = `${prefix}-${randomChars}-${checksum}`;
  const label = type === "50_USES" ? "50 次充值包 (RM 9.90)" : "包月无限 VIP (RM 29/月)";
  return { code, label };
}

export interface RedeemResult {
  success: boolean;
  message: string;
  type?: "50_USES" | "VIP_MONTH" | "ADMIN_PERMANENT";
  addedUses?: number;
  vipDays?: number;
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
    return {
      success: true,
      type: "ADMIN_PERMANENT",
      message: "🎉 创始人永久管理特权已激活！",
    };
  }

  // Check if already redeemed on this device
  const redeemed = getRedeemedKeys();
  if (redeemed.includes(clean)) {
    return { success: false, message: "该激活码已被使用过，不能重复兑换。" };
  }

  const parts = clean.split("-");
  if (parts.length !== 3) {
    return { success: false, message: "激活码格式不正确，标准格式如：VIP50-XXXX-XXXX" };
  }

  const [prefix, randomPart, checksum] = parts;

  if (prefix !== "VIP50" && prefix !== "VIPMO") {
    return { success: false, message: "无效的激活码前缀，请核对后重试。" };
  }

  // Verify mathematical checksum
  const expectedChecksum = calculateChecksum(`${prefix}-${randomPart}-${SALT}`);
  if (checksum !== expectedChecksum) {
    return { success: false, message: "激活码无效或输入有误，请核对每个字母数字。" };
  }

  // Valid! Save to redeemed list
  markKeyAsRedeemed(clean);

  if (prefix === "VIP50") {
    addExtraPaidUses(50);
    return {
      success: true,
      type: "50_USES",
      addedUses: 50,
      message: "🎉 兑换成功！已为您成功增加 50 次使用额度！",
    };
  } else {
    // 30 Days VIP
    addVipDays(30);
    return {
      success: true,
      type: "VIP_MONTH",
      vipDays: 30,
      message: "👑 恭喜！包月 VIP 特权已激活，未来 30 天内无限次使用！",
    };
  }
}

export function getRedeemedKeys(): string[] {
  try {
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
    const val = localStorage.getItem(VIP_EXPIRE_AT_KEY);
    return val ? parseInt(val, 10) : null;
  } catch {
    return null;
  }
}

export function isVipActive(): boolean {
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

/**
 * Builds direct WhatsApp URL with pre-filled automated message
 */
export function buildWhatsAppOrderUrl(planName: string, price: string): string {
  const devId = getDeviceId();
  const text = `你好老板！我想购买 DocuMorph OCR 转换器：
📦 订购方案：${planName} (${price})
📱 我的设备专属编号：${devId}
🏢 收款公司：PAVILION VENTURE ENTERPRISE
请发给我 OCBC / DuitNow 付款确认和激活码，谢谢！`;

  return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/**
 * Builds ready-to-copy response template for WhatsApp
 */
export function buildAdminWhatsAppReplyTemplate(cardKey: string, planName: string): string {
  return `老板您好！您的款项已收到（PAVILION VENTURE ENTERPRISE），已为您开通：
📦 订购方案：${planName}
🎟️ 专属激活码：${cardKey}

👉 激活方法：
打开 DocuMorph OCR 转换器，点击弹出窗口下方的【🎟️ 输入激活码】，粘贴进去点【立即激活】即可立刻到账使用！
官方支持 WhatsApp: ${OWNER_WHATSAPP_DISPLAY}，感谢您的支持！`;
}
