import {
  getPayPalAccessToken,
  jsonResponse,
  parseUsdToCents,
  resolveOrderSku,
  sendOrderDeliveryEmail,
} from '../../../automation/xmas-kit-ipn/paypal-orders-lib.mjs';

export interface PagesContext {
  request: Request;
  env: Record<string, any>;
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!env?.ORDERS_KV || typeof env.ORDERS_KV.get !== 'function' || typeof env.ORDERS_KV.put !== 'function') {
    return jsonResponse(503, {
      ok: false,
      error: 'orders_kv_not_configured',
    });
  }

  let body: { orderId?: string; order_id?: string; sku?: string };
  try {
    body = (await request.json()) as { orderId?: string; order_id?: string; sku?: string };
  } catch {
    return jsonResponse(400, { ok: false, error: 'invalid_json_body' });
  }

  const orderId = String(body?.orderId || body?.order_id || '').trim();
  if (!orderId) {
    return jsonResponse(400, { ok: false, error: 'missing_order_id' });
  }

  const kvKey = `order:${orderId}`;
  const existing = await env.ORDERS_KV.get(kvKey);
  if (existing) {
    const parsed = JSON.parse(existing);
    return jsonResponse(200, {
      ok: true,
      status: 'already_captured',
      order_id: orderId,
      sku: parsed.sku,
      delivered: Boolean(parsed.email_dispatched),
      delivery_url: parsed.delivery_url,
    });
  }

  let auth;
  try {
    auth = await getPayPalAccessToken(env);
  } catch (err) {
    return jsonResponse(502, {
      ok: false,
      error: 'paypal_oauth_failed',
      detail: err instanceof Error ? err.message : String(err),
    });
  }

  if (!auth.ok) {
    return jsonResponse(503, {
      ok: false,
      error: 'paypal_credentials_not_configured',
      missing_configuration: auth.missing,
    });
  }

  const capRes = await fetch(`${auth.apiBase}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const capData = (await capRes.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    payer?: { email_address?: string };
    purchase_units?: Array<{
      custom_id?: string;
      reference_id?: string;
      payments?: {
        captures?: Array<{
          id?: string;
          status?: string;
          amount?: { currency_code?: string; value?: string };
        }>;
      };
    }>;
    message?: string;
  };

  if (!capRes.ok || capData.status !== 'COMPLETED') {
    return jsonResponse(400, {
      ok: false,
      error: 'capture_not_completed',
      paypal_status: capData.status || capRes.status,
      detail: capData.message || null,
    });
  }

  const unit = capData.purchase_units?.[0];
  const rawSku = unit?.custom_id || unit?.reference_id || body?.sku || 'xmas-kit-3';
  const resolved = resolveOrderSku(rawSku);
  if (!resolved) {
    return jsonResponse(400, {
      ok: false,
      error: 'unknown_captured_sku',
      raw_sku: rawSku,
    });
  }

  const capture = unit?.payments?.captures?.[0];
  const capturedCurrency = String(capture?.amount?.currency_code || '').trim().toUpperCase();
  const capturedCents = parseUsdToCents(capture?.amount?.value);
  if (capturedCurrency !== resolved.product.currency || capturedCents !== resolved.product.amountCents) {
    return jsonResponse(400, {
      ok: false,
      error: 'amount_or_currency_mismatch',
      expected_currency: resolved.product.currency,
      expected_cents: resolved.product.amountCents,
      captured_currency: capturedCurrency || null,
      captured_cents: capturedCents,
    });
  }

  const baseUrl = String(env.DELIVERY_BASE_URL || 'https://foyer.fluidmotiontv.site').replace(/\/+$/, '');
  const deliveryUrl = `${baseUrl}${resolved.product.deliveryPath}`;
  const payerEmail = capData.payer?.email_address || '';

  const emailResult = await sendOrderDeliveryEmail(env, fetch, {
    to: payerEmail,
    orderId,
    product: resolved.product,
  });

  await env.ORDERS_KV.put(
    kvKey,
    JSON.stringify({
      order_id: orderId,
      capture_id: capture?.id || null,
      sku: resolved.product.fulfillmentSku,
      amount_cents: capturedCents,
      currency: capturedCurrency,
      status: capData.status,
      email_dispatched: emailResult.sent,
      delivery_url: deliveryUrl,
      captured_at_utc: new Date().toISOString(),
    }),
  );

  return jsonResponse(200, {
    ok: true,
    order_id: orderId,
    status: capData.status,
    sku: resolved.product.fulfillmentSku,
    amount_cents: capturedCents,
    currency: capturedCurrency,
    delivered: emailResult.sent,
    delivery_url: deliveryUrl,
  });
}
