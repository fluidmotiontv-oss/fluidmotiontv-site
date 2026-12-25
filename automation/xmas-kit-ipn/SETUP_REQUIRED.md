# Automated PayPal IPN Delivery — Setup & Missing Credentials

**Current Status:** **STOPPED / NOT ACTIVATED** (Manual delivery active via `delivery-xmas-kit-3.html`).

Inspection of Cloudflare Pages project `fluidmotiontv-foyer-preview` confirmed **0 secrets configured** (`wrangler pages secret list` returned empty). Per project guardrails, automatic delivery has **not** been enabled, and the verified implementation remains isolated in `automation/xmas-kit-ipn/paypal-ipn-worker.mjs` (unit-tested offline with mocked `fetch` + KV; zero fake IPN events sent).

## Exact Cloudflare Credentials & Bindings Required Before Enabling

1. **Cloudflare KV Namespace Binding** (attach to the target Pages project):
   - Binding name: `ORDERS_KV` (stores `ipn:txn:<txn_id>` for idempotent duplicate handling)
2. **Cloudflare Pages Encrypted Environment Secrets** (`npx wrangler pages secret put <NAME> --project-name=<PROJECT>`):
   - `PAYPAL_RECEIVER_EMAIL` = `fluidmotion.tv@gmail.com`
   - `PAYPAL_IPN_VERIFY_URL` = `https://ipnpb.paypal.com/cgi-bin/webscr`
   - `DELIVERY_EMAIL_PROVIDER` = `resend` or `postmark`
   - `DELIVERY_EMAIL_API_KEY` = API key from the chosen transactional email provider (verified sender domain required)
   - `DELIVERY_FROM_EMAIL` = verified sender address (e.g. `downloads@fluidmotiontv.site`)
   - `DELIVERY_BASE_URL` = `https://fluidmotiontv.site` (or preview origin during staging)
3. **PayPal Business Account Configuration** (manual dashboard step):
   - Enable Instant Payment Notifications (IPN) pointing to `https://<live-domain>/api/paypal/ipn` (or pass `notify_url` once the live checkout is explicitly authorized for update).
   - Confirm DNS SPF/DKIM records for the transactional email sender domain.

## Activation Steps (Only After Credentials Are Configured & Authorized)
1. Mount a thin Cloudflare Pages Function wrapper at `functions/api/paypal/ipn.ts` delegating `onRequestPost` to `handlePayPalIpnPost`.
2. Verify fail-closed behavior and perform a real end-to-end verification before advertising instant automated email delivery.
