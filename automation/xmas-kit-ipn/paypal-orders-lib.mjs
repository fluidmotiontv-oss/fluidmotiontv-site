import { SKU_MAP } from './paypal-ipn-worker.mjs';

const TIER_3_PRODUCT = SKU_MAP['prod-xmas-kit-3'];

function makeTierProduct(fulfillmentSku, title, amountUsd, deliveryPath = '/delivery-xmas-kit-3.html') {
  return {
    fulfillmentSku,
    title,
    amountCents: amountUsd * 100,
    currency: 'USD',
    deliveryPath,
    cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
    assets: TIER_3_PRODUCT.assets,
  };
}

const TIER_9_PRODUCT = makeTierProduct('prod-aetheria-reader-9', 'Fluid Motion TV — Harmonic 9 & Aetheria Omnibus ($9 USD)', 9, '/delivery-tier-9.html');
const TIER_18_PRODUCT = makeTierProduct('prod-tauranganui-surf-18', 'Fluid Motion TV — Apex 18 & Tauranganui Swell Guide ($18 USD)', 18, '/delivery-tier-18.html');
const TIER_27_PRODUCT = makeTierProduct('prod-chronos-dial-27', 'Fluid Motion TV — Aetheria Reader Pass & 26x54m Chronos Dial ($27 USD)', 27, '/delivery-tier-27.html');
const TIER_54_PRODUCT = makeTierProduct('prod-harmonic-432-54', 'Fluid Motion TV — Flagship 54 Harmonic Pack ($54 USD)', 54, '/delivery-tier-54.html');
const TIER_108_PRODUCT = makeTierProduct('prod-resonant-archive-108', 'Fluid Motion TV — 108 Resonant Archive & 432/528 Hz Pack ($108 USD)', 108);
const TIER_270_PRODUCT = makeTierProduct('prod-flowtouch-pedestal-270', 'Fluid Motion TV — FlowTouch 3D Pedestal Module Edition ($270 USD)', 270);
const TIER_540_PRODUCT = makeTierProduct('prod-sovereign-broadcast-540', 'Fluid Motion TV — Dragon 9 Sovereign Broadcast Edition ($540 USD)', 540);
const TIER_810_PRODUCT = makeTierProduct('prod-showroom-anthology-810', 'Fluid Motion TV — Showroom 810 Spatial Anthology ($810 USD)', 810);
const TIER_1800_PRODUCT = makeTierProduct('prod-sovereign-patron-1800', 'Fluid Motion TV — Sovereign Studio Patronage Suite ($1800 USD)', 1800);
const TIER_2700_PRODUCT = makeTierProduct('prod-commercial-showroom-2700', 'Fluid Motion TV — Commercial 3D Showroom License Pass ($2700 USD)', 2700);
const TIER_5400_PRODUCT = makeTierProduct('prod-master-compendium-5400', 'Fluid Motion TV — Sovereign Master Compendium Patron ($5400 USD)', 5400);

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
  'D9-TIER-06-108USD': TIER_108_PRODUCT,
  'prod-resonant-archive-108': TIER_108_PRODUCT,
  'D9-TIER-07-270USD': TIER_270_PRODUCT,
  'prod-flowtouch-pedestal-270': TIER_270_PRODUCT,
  'xmas-augmentum-270': TIER_270_PRODUCT,
  'D9-TIER-08-540USD': TIER_540_PRODUCT,
  'prod-sovereign-broadcast-540': TIER_540_PRODUCT,
  'xmas-sovereign-540': TIER_540_PRODUCT,
  'D9-TIER-09-810USD': TIER_810_PRODUCT,
  'prod-showroom-anthology-810': TIER_810_PRODUCT,
  'xmas-showroom-810': TIER_810_PRODUCT,
  'D9-TIER-10-1800USD': TIER_1800_PRODUCT,
  'prod-sovereign-patron-1800': TIER_1800_PRODUCT,
  'D9-TIER-11-2700USD': TIER_2700_PRODUCT,
  'prod-commercial-showroom-2700': TIER_2700_PRODUCT,
  'D9-TIER-12-5400USD': TIER_5400_PRODUCT,
  'prod-master-compendium-5400': TIER_5400_PRODUCT,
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
  const from = String(env?.DELIVERY_FROM_EMAIL || 'delivery@amail.fluidmotiontv.site').trim();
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
