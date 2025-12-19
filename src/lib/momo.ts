import Constants from "expo-constants";
import HmacSHA256 from "crypto-js/hmac-sha256";
import encHex from "crypto-js/enc-hex";

type MomoConfig = {
  partnerCode: string;
  accessKey: string;
  secretKey: string;
  createEndpoint: string;
  defaultRedirectUrl?: string;
  ipnUrl?: string;
};

function extra() {
  return (Constants?.expoConfig as any)?.extra ?? {};
}

export function getMomoConfig(): MomoConfig {
  const e = extra();
  // Fallback to MoMo public sandbox credentials if not provided
  const fallback = {
    partnerCode: "MOMO",
    accessKey: "F8BBA842ECF85",
    secretKey: "K951B6PE1waDMi640xX08PD3vg6EkVlz",
  };
  return {
    partnerCode: (e.MOMO_PARTNER_CODE as string) || fallback.partnerCode,
    accessKey: (e.MOMO_ACCESS_KEY as string) || fallback.accessKey,
    secretKey: (e.MOMO_SECRET_KEY as string) || fallback.secretKey,
    createEndpoint: (e.MOMO_CREATE_ENDPOINT as string) || "https://test-payment.momo.vn/v2/gateway/api/create",
    defaultRedirectUrl: (e.MOMO_REDIRECT_URL as string) || undefined,
    ipnUrl: (e.MOMO_IPN_URL as string) || undefined,
  };
}

function randomId(prefix: string) {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

export type CreateMomoParams = {
  amount: number;
  orderInfo: string;
  redirectUrl?: string; // default from config or Linking.createURL
  ipnUrl?: string; // optional
  orderId?: string;
  requestId?: string;
  extraData?: string; // optional (can be base64 or json string)
  requestType?: "captureWallet" | string;
};

export async function createMoMoPayment(p: CreateMomoParams): Promise<any> {
  const cfg = getMomoConfig();
  const orderId = p.orderId || randomId("inv-");
  const requestId = p.requestId || randomId("req-");
  const amount = Math.max(Math.round(p.amount || 0), 0).toString();
  const redirectUrl = p.redirectUrl || cfg.defaultRedirectUrl || "";
  const ipnUrl = p.ipnUrl || cfg.ipnUrl || redirectUrl || "https://momo.vn/callback";
  const extraData = p.extraData || "";
  const requestType = p.requestType || "captureWallet";

  const rawSignature = [
    `accessKey=${cfg.accessKey}`,
    `amount=${amount}`,
    `extraData=${extraData}`,
    `ipnUrl=${ipnUrl}`,
    `orderId=${orderId}`,
    `orderInfo=${p.orderInfo}`,
    `partnerCode=${cfg.partnerCode}`,
    `redirectUrl=${redirectUrl}`,
    `requestId=${requestId}`,
    `requestType=${requestType}`,
  ].join("&");

  const signature = HmacSHA256(rawSignature, cfg.secretKey).toString(encHex);

  const body = {
    partnerCode: cfg.partnerCode,
    accessKey: cfg.accessKey,
    requestId,
    amount,
    orderId,
    orderInfo: p.orderInfo,
    redirectUrl,
    ipnUrl,
    requestType,
    extraData,
    lang: "vi",
    autoCapture: true,
    orderGroupId: "",
    signature,
  };

  const res = await fetch(cfg.createEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = await res.text();
    try {
      const j = JSON.parse(detail);
      detail = JSON.stringify(j);
    } catch {}
    throw new Error(`MoMo create failed: ${res.status} ${detail}`);
  }
  return res.json();
}

export function parseUrlParams(url: string): Record<string, string> {
  const q = url.split("?")[1] || "";
  const out: Record<string, string> = {};
  q.split("&").forEach((pair) => {
    const [k, v] = pair.split("=");
    if (!k) return;
    out[decodeURIComponent(k)] = v ? decodeURIComponent(v) : "";
  });
  return out;
}
