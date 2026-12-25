#!/usr/bin/env node
/**
 * Isolated offline unit tests for automation/xmas-kit-ipn/paypal-ipn-worker.mjs
 * Uses mocked fetch + in-memory KV only — sends ZERO network requests or fake PayPal events.
 */

import assert from 'node:assert/strict';
import { handlePayPalIpnPost, checkMissingConfiguration } from './paypal-ipn-worker.mjs';

function makeKv() {
  const store = new Map();
  return {
    async get(k) { return store.has(k) ? store.get(k) : null; },
    async put(k, v) { store.set(k, v); },
    async delete(k) { store.delete(k); },
    _store: store
  };
}

function makeEnv(kv) {
  return {
    PAYPAL_RECEIVER_EMAIL: 'fluidmotion.tv@gmail.com',
    PAYPAL_IPN_VERIFY_URL: 'https://ipnpb.paypal.com/cgi-bin/webscr',
    DELIVERY_EMAIL_PROVIDER: 'resend',
    DELIVERY_EMAIL_API_KEY: 'test-placeholder-only',
    DELIVERY_FROM_EMAIL: 'downloads@fluidmotiontv.site',
    DELIVERY_BASE_URL: 'https://fluidmotiontv.site',
    ORDERS_KV: kv
  };
}

async function runTests() {
  // 1. Missing credentials fail closed with 503
  {
    const missing = checkMissingConfiguration({});
    assert.ok(missing.length >= 6);
    const req = new Request('https://example.invalid/api/paypal/ipn', { method: 'POST', body: 'txn_id=1' });
    const res = await handlePayPalIpnPost({ request: req, env: {} });
    assert.equal(res.status, 503);
    const json = await res.json();
    assert.equal(json.error, 'automation_not_configured');
  }

  // 2. Valid Completed $3 USD D9-TIER-01-3USD -> maps to prod-xmas-kit-3 & sends 8 verified assets; duplicate is idempotent
  {
    const kv = makeKv();
    const env = makeEnv(kv);
    const sentEmails = [];
    let verifyEcho = '';

    const mockFetch = async (url, init) => {
      if (url === env.PAYPAL_IPN_VERIFY_URL) {
        verifyEcho = init.body;
        return new Response('VERIFIED', { status: 200 });
      }
      if (url === 'https://api.resend.com/emails') {
        sentEmails.push(JSON.parse(init.body));
        return new Response(JSON.stringify({ id: 'msg_1' }), { status: 200 });
      }
      throw new Error('Unexpected fetch URL: ' + url);
    };

    const rawIpn = 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=USD&txn_id=TXN-TEST-001&payer_email=buyer%40example.invalid';
    const res1 = await handlePayPalIpnPost({
      request: new Request('https://example.invalid/api/paypal/ipn', { method: 'POST', body: rawIpn }),
      env
    }, mockFetch);

    assert.equal(res1.status, 200);
    const j1 = await res1.json();
    assert.equal(j1.status, 'verified_and_delivered');
    assert.equal(j1.fulfillment_sku, 'prod-xmas-kit-3');
    assert.equal(verifyEcho, `cmd=_notify-validate&${rawIpn}`);
    assert.equal(sentEmails.length, 1);
    assert.ok(sentEmails[0].text.includes('audio/raw-power.mp3'));
    assert.ok(sentEmails[0].text.includes('audio/dawn1music.mp3'));
    assert.ok(sentEmails[0].text.includes('audio/peace-to-the-world.mp3'));
    assert.ok(sentEmails[0].text.includes('books/01_distinguished_thoughts.md'));
    assert.ok(sentEmails[0].text.includes('books/05_the_augmentum.md'));

    // Duplicate IPN must be idempotent (zero second email)
    const res2 = await handlePayPalIpnPost({
      request: new Request('https://example.invalid/api/paypal/ipn', { method: 'POST', body: rawIpn }),
      env
    }, mockFetch);
    assert.equal(res2.status, 200);
    const j2 = await res2.json();
    assert.equal(j2.status, 'duplicate_ignored');
    assert.equal(sentEmails.length, 1);
  }

  // 3. Rejections: INVALID, wrong receiver, wrong SKU, wrong amount, wrong currency, Pending, missing txn_id
  const cases = [
    { name: 'INVALID PayPal', verifyResp: 'INVALID', body: 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=USD&txn_id=T2&payer_email=a%40b.invalid', expectStatus: 403 },
    { name: 'Wrong receiver', verifyResp: 'VERIFIED', body: 'payment_status=Completed&receiver_email=wrong%40example.invalid&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=USD&txn_id=T3&payer_email=a%40b.invalid', expectStatus: 400 },
    { name: 'Wrong SKU', verifyResp: 'VERIFIED', body: 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-05-54USD&mc_gross=3.00&mc_currency=USD&txn_id=T4&payer_email=a%40b.invalid', expectStatus: 400 },
    { name: 'Wrong amount', verifyResp: 'VERIFIED', body: 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=2.99&mc_currency=USD&txn_id=T5&payer_email=a%40b.invalid', expectStatus: 400 },
    { name: 'Wrong currency', verifyResp: 'VERIFIED', body: 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=NZD&txn_id=T6&payer_email=a%40b.invalid', expectStatus: 400 },
    { name: 'Pending status', verifyResp: 'VERIFIED', body: 'payment_status=Pending&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=USD&txn_id=T7&payer_email=a%40b.invalid', expectStatus: 202 },
    { name: 'Missing txn_id', verifyResp: 'VERIFIED', body: 'payment_status=Completed&receiver_email=fluidmotion.tv%40gmail.com&item_number=D9-TIER-01-3USD&mc_gross=3.00&mc_currency=USD&payer_email=a%40b.invalid', expectStatus: 400 }
  ];

  for (const tc of cases) {
    const kv = makeKv();
    const env = makeEnv(kv);
    let emails = 0;
    const mockFetch = async (url) => {
      if (url === env.PAYPAL_IPN_VERIFY_URL) return new Response(tc.verifyResp, { status: 200 });
      emails++;
      return new Response('{}', { status: 200 });
    };
    const res = await handlePayPalIpnPost({
      request: new Request('https://example.invalid/api/paypal/ipn', { method: 'POST', body: tc.body }),
      env
    }, mockFetch);
    assert.equal(res.status, tc.expectStatus, `Case failed: ${tc.name}`);
    assert.equal(emails, 0, `Email must not be sent for case: ${tc.name}`);
  }

  console.log('ALL_IPN_AUTOMATION_UNIT_TESTS_PASSED (10/10)');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
