import { SKU_MAP } from './paypal-ipn-worker.mjs';

const TIER_3_PRODUCT = SKU_MAP['prod-xmas-kit-3'];

const TIER_9_PRODUCT = {
  fulfillmentSku: 'prod-aetheria-reader-9',
  title: 'Fluid Motion TV — Harmonic 9 & Aetheria Omnibus ($9 USD)',
  amountCents: 900,
  currency: 'USD',
  deliveryPath: '/delivery-xmas-kit-3.html',
  cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
  assets: TIER_3_PRODUCT.assets,
};

const TIER_18_PRODUCT = {
  fulfillmentSku: 'prod-tauranganui-surf-18',
  title: 'Fluid Motion TV — Apex 18 & Tauranganui Swell Guide ($18 USD)',
  amountCents: 1800,
  currency: 'USD',
  deliveryPath: '/delivery-xmas-kit-3.html',
  cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
  assets: TIER_3_PRODUCT.assets,
};

const TIER_27_PRODUCT = {
  fulfillmentSku: 'prod-chronos-dial-27',
  title: 'Fluid Motion TV — Aetheria Reader Pass & 26x54m Chronos Dial ($27 USD)',
  amountCents: 2700,
  currency: 'USD',
  deliveryPath: '/delivery-xmas-kit-3.html',
  cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
  assets: TIER_3_PRODUCT.assets,
};

const TIER_54_PRODUCT = {
  fulfillmentSku: 'prod-harmonic-432-54',
  title: 'Fluid Motion TV — Flagship 54 Harmonic Pack ($54 USD)',
  amountCents: 5400,
  currency: 'USD',
  deliveryPath: '/delivery-xmas-kit-3.html',
  cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
  assets: TIER_3_PRODUCT.assets,
};

const EXTENDED_SKU_MAP = {
  ...SKU_MAP,
  'xmas-kit-3': TIER_3_PRODUCT,
  'D9-TIER-01-3USD': TIER_3_PRODUCT,
  'prod-xmas-kit-3': TIER_3_PRODUCT,
  'D9-TIER-02-9USD': TIER_9_PRODUCT,
  'prod-aetheria-reader-9': TIER_9_PRODUCT,
  'xmas-solstice-9': TIER_9_PRODUCT,
  'xmas-aoi-9': TIER_9_PRODUCT,
  'D9-TIER-03-18USD': TIER_18_PRODUCT,
  'prod-tauranganui-surf-18': TIER_18_PRODUCT,
  'xmas-codex-18': TIER_18_PRODUCT,
  'D9-TIER-04-27USD': TIER_27_PRODUCT,
  'prod-chronos-dial-27': TIER_27_PRODUCT,
  'xmas-lotus-27': TIER_27_PRODUCT,
  'xmas-wellness-27': TIER_27_PRODUCT,
  'D9-TIER-05-54USD': TIER_54_PRODUCT,
  'prod-harmonic-432-54': TIER_54_PRODUCT,
  'xmas-flagship-54': TIER_54_PRODUCT,
};

export function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}

export function parseUsdToCents(raw) {
  const s = String(raw ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function resolveOrderSku(rawSku) {
  const sku = String(rawSku || '').trim();
  const product = EXTENDED_SKU_MAP[sku];
  return product ? { sku, product } : null;
}

export function getPayPalApiBase(env) {
  const raw = typeof env?.PAYPAL_API_BASE === 'string' ? env.PAYPAL_API_BASE.trim() : '';
  return raw ? raw.replace(/\/+$/, '') : 'https://api-m.paypal.com';
}

export async function getPayPalAccessToken(env, fetchImpl = fetch) {
  const clientId = typeof env?.PAYPAL_CLIENT_ID === 'string' ? env.PAYPAL_CLIENT_ID.trim() : '';
  const clientSecret = typeof env?.PAYPAL_CLIENT_SECRET === 'string' ? env.PAYPAL_CLIENT_SECRET.trim() : '';
  if (!clientId || !clientSecret) {
    return { ok: false, missing: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'].filter((k) => !env?.[k]) };
  }

  const base = getPayPalApiBase(env);
  const auth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetchImpl(`${base}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`PayPal OAuth failed (${res.status}): ${data.error_description || data.error || 'unknown'}`);
  }
  return { ok: true, accessToken: data.access_token, apiBase: base };
}

export async function sendOrderDeliveryEmail(env, fetchImpl, { to, orderId, product }) {
  const provider = String(env?.DELIVERY_EMAIL_PROVIDER || 'resend').trim().toLowerCase();
  const apiKey = String(env?.DELIVERY_EMAIL_API_KEY || '').trim();
  const from = String(env?.DELIVERY_FROM_EMAIL || 'delivery@mail.fluidmotiontv.site').trim();
  const baseUrl = String(env?.DELIVERY_BASE_URL || 'https://foyer.fluidmotiontv.site').trim().replace(/\/+$/, '');

  if (!provider || !apiKey || !from || !to) {
    return { sent: false, reason: 'missing_email_config_or_recipient' };
  }

  const subject = `Your Fluid Motion TV Downloads — ${product.title} (${product.fulfillmentSku})`;
  const assetLines = product.assets.map((p, i) => `${i + 1}. ${baseUrl}/${p}`).join('\n');
  const text = [
    'Thank you for supporting Fluid Motion TV.',
    '',
    `Product: ${product.title}`,
    `Fulfillment SKU: ${product.fulfillmentSku}`,
    `PayPal Order ID: ${orderId}`,
    '',
    'Customer Delivery Hub:',
    `${baseUrl}${product.deliveryPath}`,
    '',
    'Clean Starter Package ZIP (< 25 MiB):',
    `${baseUrl}${product.cleanZipPath}`,
    '',
    'All 8 Verified Downloads:',
    assetLines,
    '',
    'Support: fluidmotion.tv@gmail.com',
  ].join('\n');

  if (provider === 'resend') {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    return { sent: res.ok, provider: 'resend', status: res.status };
  }

  if (provider === 'postmark') {
    const res = await fetchImpl('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        'X-Postmark-Server-Token': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ From: from, To: to, Subject: subject, TextBody: text }),
    });
    return { sent: res.ok, provider: 'postmark', status: res.status };
  }

  return { sent: false, reason: `unsupported_provider:${provider}` };
}
