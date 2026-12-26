/**
 * ISOLATED FUTURE AUTOMATION — PayPal IPN -> Verified $3 Creator Xmas Kit Delivery
 *
 * IMPORTANT:
 * - Kept isolated under automation/xmas-kit-ipn/ (NOT mounted into live functions/ until
 *   Cloudflare secrets & ORDERS_KV are provisioned and explicitly authorized).
 * - Fails closed (503) if any required environment secret or KV namespace is missing.
 * - Never labels an order "Verified" without receiving exact "VERIFIED" from PayPal IPN.
 * - Zero secrets stored in Git or written to logs.
 */

export const SKU_MAP = Object.freeze({
  'D9-TIER-01-3USD': {
    fulfillmentSku: 'prod-xmas-kit-3',
    title: 'Fluid Motion TV — Creator Xmas Kit ($3 USD)',
    amountCents: 300,
    currency: 'USD',
    deliveryPath: '/delivery-xmas-kit-3.html',
    cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
    assets: [
      'audio/raw-power.mp3',
      'audio/dawn1music.mp3',
      'audio/peace-to-the-world.mp3',
      'books/01_distinguished_thoughts.md',
      'books/02_angles_and_daemons.md',
      'books/03_dragon9_clock_handbook.md',
      'books/04_future_fluid_media.md',
      'books/05_the_augmentum.md'
    ]
  },
  'prod-xmas-kit-3': {
    fulfillmentSku: 'prod-xmas-kit-3',
    title: 'Fluid Motion TV — Creator Xmas Kit ($3 USD)',
    amountCents: 300,
    currency: 'USD',
    deliveryPath: '/delivery-xmas-kit-3.html',
    cleanZipPath: '/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
    assets: [
      'audio/raw-power.mp3',
      'audio/dawn1music.mp3',
      'audio/peace-to-the-world.mp3',
      'books/01_distinguished_thoughts.md',
      'books/02_angles_and_daemons.md',
      'books/03_dragon9_clock_handbook.md',
      'books/04_future_fluid_media.md',
      'books/05_the_augmentum.md'
    ]
  }
});

const REQUIRED_ENV_KEYS = [
  'PAYPAL_RECEIVER_EMAIL',
  'PAYPAL_IPN_VERIFY_URL',
  'DELIVERY_EMAIL_PROVIDER',
  'DELIVERY_EMAIL_API_KEY',
  'DELIVERY_FROM_EMAIL',
  'DELIVERY_BASE_URL'
];

export function checkMissingConfiguration(env) {
  const missing = [];
  for (const key of REQUIRED_ENV_KEYS) {
    if (!env || typeof env[key] !== 'string' || !env[key].trim()) {
      missing.push(key);
    }
  }
  if (!env || !env.ORDERS_KV || typeof env.ORDERS_KV.get !== 'function' || typeof env.ORDERS_KV.put !== 'function') {
    missing.push('ORDERS_KV (Cloudflare KV namespace binding)');
  }
  return missing;
}

function parseCents(amountStr) {
  const s = String(amountStr || '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

function resolveSku(params) {
  const raw = (params.get('custom') || params.get('item_number') || params.get('item_number1') || '').trim();
  if (!raw) return null;
  // Allow optional "sku=D9-TIER-01-3USD" or bare SKU
  const normalized = raw.startsWith('sku=') ? raw.slice(4).trim() : raw;
  return SKU_MAP[normalized] ? { storefrontSku: normalized, product: SKU_MAP[normalized] } : null;
}

function buildDeliveryEmailText(baseUrl, txnId, product) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const assetLines = product.assets.map((p, i) => `${i + 1}. ${cleanBase}/${p}`).join('\n');
  return [
    `Thank you for supporting Fluid Motion TV.`,
    ``,
    `Product: ${product.title}`,
    `Fulfillment SKU: ${product.fulfillmentSku}`,
    `Verified PayPal Transaction ID: ${txnId}`,
    ``,
    `Customer Delivery Hub:`,
    `${cleanBase}${product.deliveryPath}`,
    ``,
    `Clean Starter Package ZIP (< 25 MiB):`,
    `${cleanBase}${product.cleanZipPath}`,
    ``,
    `All 8 Verified Downloads:`,
    assetLines,
    ``,
    `Support: fluidmotion.tv@gmail.com`
  ].join('\n');
}

async function sendTransactionalEmail(env, fetchImpl, { to, txnId, product }) {
  const provider = env.DELIVERY_EMAIL_PROVIDER.trim().toLowerCase();
  const subject = `Your Fluid Motion TV Downloads — ${product.title} (${product.fulfillmentSku})`;
  const text = buildDeliveryEmailText(env.DELIVERY_BASE_URL, txnId, product);

  if (provider === 'resend') {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.DELIVERY_EMAIL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.DELIVERY_FROM_EMAIL,
        to: [to],
        subject,
        text
      })
    });
    if (!res.ok) {
      throw new Error(`Transactional email provider (resend) returned HTTP ${res.status}`);
    }
    return { provider: 'resend', status: res.status };
  }

  if (provider === 'postmark') {
    const res = await fetchImpl('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        'X-Postmark-Server-Token': env.DELIVERY_EMAIL_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        From: env.DELIVERY_FROM_EMAIL,
        To: to,
        Subject: subject,
        TextBody: text
      })
    });
    if (!res.ok) {
      throw new Error(`Transactional email provider (postmark) returned HTTP ${res.status}`);
    }
    return { provider: 'postmark', status: res.status };
  }

  throw new Error(`Unsupported DELIVERY_EMAIL_PROVIDER: ${provider}`);
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store'
    }
  });
}

/**
 * Cloudflare Pages Function / Worker POST handler.
 * @param {{ request: Request, env: Record<string, any> }} context
 * @param {typeof fetch} [fetchImpl]
 */
export async function handlePayPalIpnPost({ request, env }, fetchImpl = fetch) {
  if (request.method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'method_not_allowed' });
  }

  // Fail closed when credentials or KV bindings are not configured
  const missing = checkMissingConfiguration(env);
  if (missing.length > 0) {
    return jsonResponse(503, {
      ok: false,
      error: 'automation_not_configured',
      missing_configuration: missing
    });
  }

  const rawBody = await request.text();
  if (!rawBody.trim()) {
    return jsonResponse(400, { ok: false, error: 'empty_body' });
  }

  // 1. Verify raw IPN payload verbatim with PayPal
  const verifyRes = await fetchImpl(env.PAYPAL_IPN_VERIFY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'FluidMotionTV-IPN-Verifier/1.0'
    },
    body: `cmd=_notify-validate&${rawBody}`
  });

  const verifyText = (await verifyRes.text()).trim();
  if (!verifyRes.ok || verifyText !== 'VERIFIED') {
    return jsonResponse(403, { ok: false, error: 'ipn_not_verified' });
  }

  // 2. Parse and validate all required PayPal fields
  const params = new URLSearchParams(rawBody);
  const paymentStatus = (params.get('payment_status') || '').trim();
  const txnId = (params.get('txn_id') || '').trim();
  const receiver = (params.get('receiver_email') || params.get('business') || '').trim().toLowerCase();
  const expectedReceiver = env.PAYPAL_RECEIVER_EMAIL.trim().toLowerCase();
  const currency = (params.get('mc_currency') || '').trim().toUpperCase();
  const amountCents = parseCents(params.get('mc_gross'));
  const payerEmail = (params.get('payer_email') || '').trim();

  if (!txnId) {
    return jsonResponse(400, { ok: false, error: 'missing_txn_id' });
  }

  if (paymentStatus !== 'Completed') {
    return jsonResponse(202, {
      ok: true,
      status: 'ignored_non_completed',
      payment_status: paymentStatus || 'unknown',
      delivered: false
    });
  }

  if (receiver !== expectedReceiver) {
    return jsonResponse(400, { ok: false, error: 'receiver_mismatch' });
  }

  const skuResolved = resolveSku(params);
  if (!skuResolved) {
    return jsonResponse(400, { ok: false, error: 'unknown_sku' });
  }

  const { storefrontSku, product } = skuResolved;
  if (currency !== product.currency) {
    return jsonResponse(400, { ok: false, error: 'currency_mismatch' });
  }

  if (amountCents !== product.amountCents) {
    return jsonResponse(400, { ok: false, error: 'amount_mismatch' });
  }

  if (!payerEmail || !payerEmail.includes('@')) {
    return jsonResponse(400, { ok: false, error: 'missing_payer_email' });
  }

  // 3. Idempotency check on txn_id before dispatching email
  const kvKey = `ipn:txn:${txnId}`;
  const existing = await env.ORDERS_KV.get(kvKey);
  if (existing) {
    return jsonResponse(200, {
      ok: true,
      status: 'duplicate_ignored',
      txn_id: txnId,
      fulfillment_sku: product.fulfillmentSku,
      delivered: false
    });
  }

  // Reserve key before sending to prevent concurrent duplicate dispatches
  const pendingRecord = {
    txn_id: txnId,
    storefront_sku: storefrontSku,
    fulfillment_sku: product.fulfillmentSku,
    amount_cents: amountCents,
    currency,
    server_verified: true,
    email_dispatched: false,
    verified_at_utc: new Date().toISOString()
  };
  await env.ORDERS_KV.put(kvKey, JSON.stringify(pendingRecord));

  try {
    const emailResult = await sendTransactionalEmail(env, fetchImpl, {
      to: payerEmail,
      txnId,
      product
    });
    const finalRecord = {
      ...pendingRecord,
      email_dispatched: true,
      email_provider: emailResult.provider,
      dispatched_at_utc: new Date().toISOString()
    };
    await env.ORDERS_KV.put(kvKey, JSON.stringify(finalRecord));
    return jsonResponse(200, {
      ok: true,
      status: 'verified_and_delivered',
      txn_id: txnId,
      fulfillment_sku: product.fulfillmentSku,
      delivered: true
    });
  } catch (err) {
    // Remove reservation on transient email dispatch failure so PayPal IPN retry can succeed
    if (typeof env.ORDERS_KV.delete === 'function') {
      await env.ORDERS_KV.delete(kvKey);
    }
    return jsonResponse(502, { ok: false, error: 'email_dispatch_failed' });
  }
}
