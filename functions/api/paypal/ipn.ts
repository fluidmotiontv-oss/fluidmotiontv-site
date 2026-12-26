import { handlePayPalIpnPost } from '../../../automation/xmas-kit-ipn/paypal-ipn-worker.mjs';

export interface PagesFunctionContext {
  request: Request;
  env: Record<string, unknown>;
}

/**
 * Cloudflare Pages Function POST /api/paypal/ipn
 * Delegates to isolated PayPal IPN verifier & transactional email dispatcher.
 * Fails closed (503) until ORDERS_KV and all 6 encrypted secrets are bound.
 */
export async function onRequestPost(context: PagesFunctionContext): Promise<Response> {
  return handlePayPalIpnPost(context);
}
