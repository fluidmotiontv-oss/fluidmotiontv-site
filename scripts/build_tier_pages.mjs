import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const TIERS = [
  {
    file: 'delivery-tier-9.html',
    price: 9,
    storefrontSku: 'D9-TIER-02-9USD',
    fulfillmentSku: 'prod-aetheria-reader-9',
    titleEn: 'Harmonic 9 Supporter & Aetheria 5-Book Omnibus ($9 USD)',
    titleJa: 'ハーモニック9サポーター & Aetheria 5冊オムニバス ($9 USD)',
    descEn: 'Includes the 5-Book Aetheria Digital Omnibus, bilingual EN/JA reader notes, and 81 Deniro 9 tokens (5/3/1 split) + Buy 1, Get 2 equal-tier bonus.',
    descJa: 'Aetheria 5冊デジタルオムニバス、日英バイリンガル解説、Deniro 9（5/3/1配分）81トークン＋初回購入同額2点特典付き。',
    badgeEn: 'TIER 02 · $9.00 USD',
    badgeJa: 'ティア 02 · $9.00 USD',
  },
  {
    file: 'delivery-tier-18.html',
    price: 18,
    storefrontSku: 'D9-TIER-03-18USD',
    fulfillmentSku: 'prod-tauranganui-surf-18',
    titleEn: 'Apex 18 Access & Tauranganui Swell Guide ($18 USD)',
    titleJa: 'アペックス18アクセス & タウランガヌイ・スウェルガイド ($18 USD)',
    descEn: 'Includes the Tauranganui & West Coast NZ Swell & Grid Field Guide, Aetheria collection access, and 162 Deniro 9 tokens + Buy 1, Get 2 bonus.',
    descJa: 'ニュージーランド西海岸タウランガヌイ・スウェル＆グリッドガイド、Aetheriaアクセス、Deniro 9 162トークン＋同額2点特典付き。',
    badgeEn: 'TIER 03 · $18.00 USD',
    badgeJa: 'ティア 03 · $18.00 USD',
  },
  {
    file: 'delivery-tier-27.html',
    price: 27,
    storefrontSku: 'D9-TIER-04-27USD',
    fulfillmentSku: 'prod-chronos-dial-27',
    titleEn: 'Aetheria Reader Pass & 26×54m Chronos Dial ($27 USD)',
    titleJa: 'Aetheriaリーダーパス & 26×54分クロノス・ダイヤル ($27 USD)',
    descEn: 'Includes the Dragon 9 26×54m Chronos Desk & Wall Dial Pack, twin 18m Apex framework guide, and 243 Deniro 9 tokens + Buy 1, Get 2 bonus.',
    descJa: 'Dragon 9 26×54分クロノス・ダイヤルパック、18分Apex周期ガイド、Deniro 9 243トークン＋同額2点特典付き。',
    badgeEn: 'TIER 04 · $27.00 USD',
    badgeJa: 'ティア 04 · $27.00 USD',
  },
  {
    file: 'delivery-tier-54.html',
    price: 54,
    storefrontSku: 'D9-TIER-05-54USD',
    fulfillmentSku: 'prod-harmonic-432-54',
    titleEn: 'Flagship 54 Harmonic Pack (432/528 Hz & Flagship Slot) ($54 USD)',
    titleJa: 'フラッグシップ54 ハーモニックパック (432/528 Hz) ($54 USD)',
    descEn: 'Includes the 432 Hz & 528 Hz Pythagorean Dub & Web Audio Patch Pack, 486 Deniro 9 tokens + Buy 1, Get 2 bonus. ($54 Flagship eBook title: TBD by Creator).',
    descJa: '432 Hz & 528 Hz ピタゴラス調和オーディオパック、Deniro 9 486トークン＋同額2点特典付き（※$54電子書籍タイトルは制作者選定中）。',
    badgeEn: 'TIER 05 · FLAGSHIP · $54.00 USD',
    badgeJa: 'ティア 05 · フラッグシップ · $54.00 USD',
  },
];

function renderTierHtml(t) {
  return `<!DOCTYPE html>
<html lang="en" style="background-color:#030712;color:#f8fafc;">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#030712">
  <link rel="icon" href="data:,">
  <link rel="manifest" href="./manifest.webmanifest">
  <title>${t.titleEn} | Fluid Motion TV</title>
  <style>
    :root { --bg:#030712; --panel:rgba(10,19,34,0.88); --border:rgba(16,185,129,0.34); --em:#10b981; --cy:#06b6d4; --gold:#fbbf24; --text:#f1f5f9; --muted:#94a3b8; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { min-height:100vh; background:radial-gradient(circle at 20% 0%, #072226 0%, #030712 60%); color:var(--text); font-family:system-ui,-apple-system,sans-serif; line-height:1.55; }
    .wrap { max-width:920px; margin:0 auto; padding:22px 16px 56px; }
    .topbar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:18px; }
    .kicker { font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--em); font-family:ui-monospace,monospace; }
    h1 { font-size:clamp(1.2rem,3vw,1.7rem); color:#fff; }
    .nav { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
    .pill, button.pill { padding:7px 12px; border-radius:999px; font-size:12px; font-weight:600; text-decoration:none; color:#e2e8f0; background:rgba(15,23,42,0.86); border:1px solid rgba(148,163,184,0.32); cursor:pointer; }
    .pill:hover { border-color:var(--em); color:#fff; }
    .pill.gold { border-color:rgba(251,191,36,0.6); color:#fde68a; background:rgba(245,158,11,0.14); }
    .card { background:var(--panel); border:1px solid var(--border); border-radius:16px; padding:18px; margin-bottom:16px; }
    .tags { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0; font-family:ui-monospace,monospace; font-size:12px; }
    .tag { padding:4px 9px; border-radius:8px; background:rgba(15,23,42,0.9); border:1px solid rgba(56,189,248,0.35); color:#bae6fd; }
    .btn-primary { display:inline-flex; align-items:center; gap:8px; padding:10px 18px; border-radius:10px; font-weight:700; font-size:13px; text-decoration:none; cursor:pointer; border:1px solid var(--em); background:linear-gradient(135deg,rgba(16,185,129,0.35),rgba(6,182,212,0.3)); color:#ecfdf5; }
    .btn-primary:hover { background:linear-gradient(135deg,rgba(16,185,129,0.52),rgba(6,182,212,0.46)); }
    .status-line { font-size:12px; color:#a7f3d0; font-family:ui-monospace,monospace; margin-left:8px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:12px; margin-top:12px; }
    .dl-box { padding:13px; border-radius:12px; background:rgba(7,13,26,0.85); border:1px solid rgba(56,189,248,0.24); display:flex; flex-direction:column; gap:8px; }
    footer { margin-top:20px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:12px; color:var(--muted); }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div>
        <div class="kicker" id="kickerText">Fluid Motion TV · West Coast, New Zealand (Tauranganui)</div>
        <h1 id="pageTitle">${t.titleEn}</h1>
      </div>
      <nav class="nav">
        <a href="./store.html" class="pill">Store Hub</a>
        <a href="./ferns-preview.html" class="pill">3D Foyer</a>
        <a href="./aeth_player.html" class="pill">3D .AETH Reader</a>
        <button type="button" class="pill gold" id="langToggle">日本語 / EN</button>
      </nav>
    </header>

    <section class="card">
      <p id="pageDesc">${t.descEn}</p>
      <div class="tags">
        <span class="tag" id="badgeTag">${t.badgeEn}</span>
        <span class="tag">Storefront SKU: ${t.storefrontSku}</span>
        <span class="tag">Fulfillment SKU: ${t.fulfillmentSku}</span>
        <span class="tag" id="orderStatus">PayPal Orders v2: Ready</span>
      </div>
      <div style="margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
        <button type="button" class="btn-primary" id="buyBtn">PayPal Checkout — $${t.price}.00 USD</button>
        <span class="status-line" id="captureStatus"></span>
      </div>
    </section>

    <section class="card">
      <h2 id="dlTitle" style="font-size:1.05rem;color:#ecfeff;">Verified Downloads &amp; Interactive Editions</h2>
      <div class="grid">
        <div class="dl-box">
          <strong>Clean Starter Package ZIP</strong>
          <span style="font-size:12px;color:var(--muted);">Zero internal paths · &lt; 25 MiB</span>
          <a href="./packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip" download class="pill">⬇ Download Starter ZIP</a>
        </div>
        <div class="dl-box">
          <strong>Aetheria Ferns Collection (.AETH)</strong>
          <span style="font-size:12px;color:var(--muted);">Self-playing 3D holographic book</span>
          <a href="./books/aetheria_ferns_collection.aeth" download class="pill">⬇ Download .AETH</a>
        </div>
        <div class="dl-box">
          <strong>432 Hz Audio Stems (Direct &amp; R2)</strong>
          <span style="font-size:12px;color:var(--muted);">raw-power.mp3 · dawn1music.mp3 · 05_still_form_.mp3 (R2)</span>
          <a href="./delivery-xmas-kit-3.html" class="pill">Open Full 8-Asset Hub ↗</a>
          <a id="r2AudioLink" href="./delivery-xmas-kit-3.html" target="_blank" rel="noopener" class="pill">Stream 05_still_form_.mp3 (R2) ↗</a>
        </div>
      </div>
    </section>

    <footer>
      <span>Fluid Motion TV · West Coast, New Zealand (Tauranganui) · Sole PayPal: fluidmotion.tv@gmail.com</span>
      <span>Deniro 9 Split: 5 Buyer / 3 Community / 1 Reserve · Zero Tracking</span>
    </footer>
  </div>

  <script>
    (function () {
      const SKU = ${JSON.stringify(t.storefrontSku)};
      const PRICE = ${t.price};
      let lang = 'en';

      const copy = {
        en: {
          kicker: 'Fluid Motion TV · West Coast, New Zealand (Tauranganui)',
          title: ${JSON.stringify(t.titleEn)},
          desc: ${JSON.stringify(t.descEn)},
          badge: ${JSON.stringify(t.badgeEn)},
          buy: 'PayPal Checkout — $' + PRICE + '.00 USD',
          dlTitle: 'Verified Downloads & Interactive Editions'
        },
        ja: {
          kicker: 'Fluid Motion TV · ニュージーランド西海岸（タウランガヌイ）',
          title: ${JSON.stringify(t.titleJa)},
          desc: ${JSON.stringify(t.descJa)},
          badge: ${JSON.stringify(t.badgeJa)},
          buy: 'PayPal決済 — $' + PRICE + '.00 USD',
          dlTitle: '確認済みダウンロード＆インタラクティブ版'
        }
      };

      document.getElementById('langToggle').addEventListener('click', () => {
        lang = lang === 'en' ? 'ja' : 'en';
        const c = copy[lang];
        document.getElementById('kickerText').textContent = c.kicker;
        document.getElementById('pageTitle').textContent = c.title;
        document.getElementById('pageDesc').textContent = c.desc;
        document.getElementById('badgeTag').textContent = c.badge;
        document.getElementById('buyBtn').textContent = c.buy;
        document.getElementById('dlTitle').textContent = c.dlTitle;
      });

      const buyBtn = document.getElementById('buyBtn');
      const statusEl = document.getElementById('captureStatus');
      const tagEl = document.getElementById('orderStatus');

      buyBtn.addEventListener('click', async () => {
        buyBtn.disabled = true;
        statusEl.textContent = 'Creating PayPal order…';
        try {
          const res = await fetch('/api/paypal/create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sku: SKU })
          });
          const data = await res.json();
          if (res.ok && data.approve_url) {
            window.location.href = data.approve_url;
            return;
          }
          statusEl.textContent = 'Checkout error: ' + (data.error || res.status);
        } catch {
          statusEl.textContent = 'Checkout network error';
        } finally {
          buyBtn.disabled = false;
        }
      });

      const r2Link = document.getElementById('r2AudioLink');
      if (r2Link) {
        fetch('/api/media/catalog').then(r => r.ok ? r.json() : null).then(d => {
          if (d && d.ok && d.still_form_05_url) r2Link.href = d.still_form_05_url;
        }).catch(() => {});
      }

      const token = new URLSearchParams(window.location.search).get('token');
      if (token) {
        tagEl.textContent = 'Capturing ' + token.slice(0, 12) + '…';
        statusEl.textContent = 'Verifying PayPal capture on server…';
        fetch('/api/paypal/capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: token, sku: SKU })
        })
          .then(r => r.json().then(d => ({ ok: r.ok, data: d })))
          .then(({ ok, data }) => {
            if (ok && data.ok) {
              const usd = data.amount_cents ? ' · $' + (data.amount_cents / 100).toFixed(2) + ' USD' : '';
              tagEl.textContent = 'Verified Order: ' + data.order_id + usd;
              statusEl.textContent = data.delivered ? 'Capture complete — download email sent.' : 'Capture complete — downloads unlocked.';
            } else {
              tagEl.textContent = 'Capture: ' + (data.error || 'Pending');
              statusEl.textContent = 'Order not captured (' + (data.error || 'cancelled') + ').';
            }
          })
          .catch(() => {
            statusEl.textContent = 'Could not reach capture-order endpoint.';
          });
      }
    })();
  </script>
</body>
</html>
`;
}

for (const tier of TIERS) {
  fs.writeFileSync(path.join(ROOT, tier.file), renderTierHtml(tier), 'utf8');
  console.log('Generated', tier.file);
}
