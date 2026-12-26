import {
  getPayPalAccessToken,
  jsonResponse,
  resolveOrderSku,
} from '../../../automation/xmas-kit-ipn/paypal-orders-lib.mjs';

export interface PagesContext {
  request: Request;
  env: Record<string, any>;
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  let body: { sku?: string };
  try {
    body = (await request.json()) as { sku?: string };
  } catch {
    return jsonResponse(400, { ok: false, error: 'invalid_json_body' });
  }

  const resolved = resolveOrderSku(body?.sku);
  if (!resolved) {
    return jsonResponse(400, { ok: false, error: 'unknown_sku' });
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

  const baseUrl = String(env.DELIVERY_BASE_URL || 'https://foyer.fluidmotiontv.site').replace(/\/+$/, '');
  const valueUsd = (resolved.product.amountCents / 100).toFixed(2);

  const orderRes = await fetch(`${auth.apiBase}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: resolved.product.fulfillmentSku,
          custom_id: resolved.sku,
          description: resolved.product.title,
          amount: {
            currency_code: resolved.product.currency,
            value: valueUsd,
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: `${baseUrl}${resolved.product.deliveryPath}`,
            cancel_url: `${baseUrl}${resolved.product.deliveryPath}`,
          },
        },
      },
    }),
  });

  const orderData = (await orderRes.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    links?: Array<{ rel?: string; href?: string }>;
    message?: string;
    details?: Array<{ field?: string; issue?: string; description?: string }>;
    debug_id?: string;
  };

  if (!orderRes.ok || !orderData.id) {
    return jsonResponse(502, {
      ok: false,
      error: 'paypal_create_order_failed',
      status: orderRes.status,
      detail: orderData.message || 'Order creation failed',
      details: orderData.details || [],
      debug_id: orderData.debug_id || null,
    });
  }

  const approveUrl =
    orderData.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href ?? null;

  return jsonResponse(200, {
    ok: true,
    id: orderData.id,
    status: orderData.status,
    sku: resolved.product.fulfillmentSku,
    approve_url: approveUrl,
  });
}
