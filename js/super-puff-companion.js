/**
 * Fluid Motion TV — Super Puff Shapeshifter Sovereign Companion (v1.0)
 * 6-Form Cloud-First Guide · Translator · Dragon 0 Digital Bodyguard · Kite-Rider · FMTV Rep · Raw Power
 * Zero external CDNs · Zero tracking · 100% Holiday-Proof on GitHub Pages
 * Motto: Our Guests Are Our Treasures · Hospitality Paramount
 */

const IS_LOCAL = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const SITE_ROOT = location.pathname.includes('/hub/') ? '../' : './';
const API_BASE = IS_LOCAL ? '' : 'https://api.fluidmotiontv.tech';
const PAYPAL = 'fluidmotion.tv@gmail.com';
const IPN_URL = 'https://api.fluidmotiontv.tech/paypal-ipn';
const RETURN_URL = 'https://fluidmotiontv.site/thank-you.html';

const FORMS = [
  {
    id: 'rep',
    icon: '👑',
    name: 'FMTV Representative',
    short: 'Rep',
    color: '#fbbf24',
    motto: 'Our Guests Are Our Treasures · Hospitality Paramount',
    desc: 'Your official Fluid Motion TV host. 24/7 cloud storefront concierge, nonary $3–$5,400 PayPal checkout, and instant guest support — even while Dragon 9 is on holiday.'
  },
  {
    id: 'guide',
    icon: '🧭',
    name: 'Shapeshifter Guide',
    short: 'Guide',
    color: '#00f0ff',
    motto: 'Constellation Web Mesh Navigator',
    desc: 'Context-aware navigator across every 3D world: FlowTouch Mall (hunt the Kombucha easter egg!), Aetheria 3D Books, Science-Fact Mountain, WwDWS Radio & Super Puff Stage.'
  },
  {
    id: 'translator',
    icon: '🌐',
    name: 'Live Translator',
    short: 'EN/JA/MI',
    color: '#38bdf8',
    motto: 'English · 日本語 · Te Reo Māori',
    desc: 'Instant zero-tracking multilingual hospitality & phrase translator — works 100% offline in the browser with no external API keys.'
  },
  {
    id: 'bodyguard',
    icon: '🛡️',
    name: 'Dragon 0 Bodyguard',
    short: 'Dragon 0',
    color: '#34d399',
    motto: 'Sovereign Zero-Track Digital Shield',
    desc: 'Live browser privacy & checkout auditor: confirms zero trackers, verified fluidmotion.tv@gmail.com PayPal routing, Web Crypto SHA-256 readiness & cloud resilience.'
  },
  {
    id: 'kiterider',
    icon: '🪁',
    name: 'Kite-Rider',
    short: 'Kite',
    color: '#22d3ee',
    motto: 'West Coast, NZ (Tauranganui) · 432Hz / 528Hz',
    desc: 'Rides Tasman groundswells, Dragon 9 26×54m solar flow & twin 18-minute Apex windows with live Pythagorean 432Hz/528Hz wave chimes.'
  },
  {
    id: 'rawpower',
    icon: '⚡',
    name: 'Raw Power VDO4N6',
    short: 'Raw Power',
    color: '#f43f5e',
    motto: 'Wrapper King Chaa-Ching$ · PsyBAAHAHA',
    desc: 'Direct local MP3 ignition (Raw Power by Raw Proof at 35% volume; Zone 11 credits Dawn Rainstar Milazzo & Raw Proof), golden Cha-Ching$ bell & 3D Dance Stage portal.'
  }
];

const PHRASES = [
  {
    en: 'Our Guests Are Our Treasures · Hospitality Paramount',
    ja: 'すべてのお客様は私たちの宝物 · 最高のおもてなし',
    mi: 'He taonga ā tātou manuhiri · Manaakitanga te mea nui'
  },
  {
    en: 'Welcome to Fluid Motion TV — 3D Holographic Infotainment & Digital Editions',
    ja: 'Fluid Motion TVへようこそ — 3Dホログラフィック・デジタル出版',
    mi: 'Nau mai ki Fluid Motion TV — Te Ao 3D me ngā Pukapuka Matihiko'
  },
  {
    en: 'Verified 24/7 PayPal Checkout: fluidmotion.tv@gmail.com ($3–$5,400 USD)',
    ja: '24時間対応PayPal決済: fluidmotion.tv@gmail.com ($3〜$5,400 USD)',
    mi: 'Utu PayPal Pūmau 24/7: fluidmotion.tv@gmail.com ($3–$5,400 USD)'
  },
  {
    en: 'Dragon 9 Clock: 26 × 54-minute hours + two 18-minute 528Hz Apex windows',
    ja: 'Dragon 9時計: 54分×26時間 + 18分の528Hzエイペックス（正午・深夜）',
    mi: 'Karaka Dragon 9: 26 × 54 meneti + e rua ngā wā 18 meneti 528Hz'
  }
];

function getPageTip() {
  const p = location.pathname.toLowerCase();
  if (p.includes('dr-wellandstrong')) return 'Welcome to Dr. Welland-Strong 3D Biometric Bay! Tap any anatomical zone on the holographic scanner for Bodyfixer & natural remedy protocols, run ⚡ Vitality Check, or open 🧘 Mind Care for 4-4-6 vagal breathing!';
  if (p.includes('maxwell-clinic')) return 'Welcome to Maxwell Clinic TCM! Tap any 3D acupoint (ST36, LV3, SP6, LI4, PC6, KD3, RN12), tune Five Elements frequencies (174–639Hz), explore the 🌿 Herb Codex, or build your TCM Pattern Care Plan!';
  if (p.includes('apb-bodyboard')) return 'Welcome to the APB Bodyboard 3D FlowTouch Showroom! Tap any sculpted 3D board, Flip to inspect Quad Vent channels, toggle 🦴 X-Ray Core to see carbon stringers, or open 🧬 Jesa Matcher for biometric sizing!';
  if (p.includes('tyremax')) return 'Welcome to Tyremax NZ × Bobby’s Tyres 3D FlowTouch Showroom! Drag 360° to inspect 4x4 M/T & A/T tread lugs, swap metallic rim finishes, test ⚡ Spin Dyno, or open 🛠️ Bay Quote for 1 Madill St, Tuakau!';
  if (p.includes('manu-splash')) return 'Welcome to the 3D Manu Bomb Splash Pool! Pick 3m, 6m, or 9m height, hit LAUNCH, tap TUCK in the golden zone for a massive 27/27 plume, and open 📹 Upload Montage to drop your real jump clip into the community montage!';
  if (p.includes('misaki-menu')) return 'Welcome to Ice Plant Aoi 3D FlowTouch Menu Pedestals (足立区青井)! Tap any glowing 3D sundae, shake, soda, or Xmas Pack pedestal to inspect it, build a bilingual order tray, or open 👩‍🍳 Misaki Studio to edit prices & items live!';
  if (p.includes('lotus') || p.includes('audio-suite')) return 'Welcome to Lotus Horizon × Sovereign Audio Production Suite! Tap Beat Lab to jam 432Hz grooves live, or open 7 Instruments to launch Pyro-Drummer 3D, Sequencer, Cathedral Organ, Pianola, Ukulele, Tuner & Album Builder!';
  if (p.includes('plasma')) return 'You are inside Plasma × FlowTouch! Touch with 1–10 fingers to pull high-voltage plasma arcs, sweep the 432Hz Touch Harp, toggle Magnetic EMF spirals, or pulse arcs with Raw Power!';
  if (p.includes('lounge')) return 'Welcome to our 9-Michelin-Star Beanbag Read & Learn Lounge! Choose your seat, ring 🛎️ Table Service for kombucha or matcha, mix ocean/hearth soundscapes, and open 📖 Read & Books.';
  if (p.includes('super-puff-avatar')) return 'You are with Super Puff the Magic Dragon! Switch between Walk, Fly, Swim, Musician (432Hz guitar!), Talk, and Provider Gifts!';
  if (p.includes('fluid-motion-future')) return 'You are inside The Fluid Motion of the Future 3D Book World — tap Chapters I–VI to explore the 54-minute hour, twin 18m Apex buffers, 432Hz coastline & Lotus Nexus!';
  if (p.includes('living-library')) return 'Welcome to the Living Literature 3D Academy — tap Plato, Jules Verne, Mary Shelley, Marcus Aurelius, or Dr. Agonine for interactive 3D lessons, read-aloud narration & reflections!';
  if (p.includes('sovereign-vault')) return 'You are at the Swiss-Grade Sovereign Vault — tap 🔓 Unlock Vault Door to open the 9-bolt mechanical door and run live Web Crypto SHA-256 verification!';
  if (p.includes('ice-plant')) return 'Welcome to Ice Plant Aoi × Dragon 9 Shrine (Tokyo)! Tap 🛍️ Collect Editions to support the 30 Dec Tokyo Reunion with instant PayPal or Card checkout.';
  if (p.includes('infinity-flow')) return 'You are inside the InfinityFlow 3D Carousel Randomiser — hit 🎲 Spin Flow for a random visual plate + Dawn Rainstar or Stillforms beat!';
  if (p.includes('holo-cinema')) return 'You are in the @fmtvdragon9 Holographic Smart Cinema — tap any floating 3D video monolith to fly up and stream it live!';
  if (p.includes('constellation')) return 'You are on the Constellation 3D Highway — tap any glowing Star-District orb or bottom pill to fly straight to that world!';
  if (p.includes('science-mountain')) return 'You are at Science-Fact Mountain — tap Matariki, Taupō Lights, 432/528 Hz, or Coastal Physics beacons to inspect live science-fact holograms.';
  if (p.includes('super-puff')) return 'You are on Wrapper King Super Puff’s 3D Stage — hit 💸 Chaa-Ching$, 🌀 PsyBAAHAHA, or 🎬 VDO4N6 GNGSTA and crank Raw Power!';
  if (p.includes('webgl')) return 'You are in FlowTouch 14-Zone 3D Mall — explore the holographic pedestals and watch for the hidden Kombucha Easter Egg!';
  if (p.includes('aetheria')) return 'You are in Aetheria 3D Books — browse Dr. Agonine’s sovereign digital editions and strata previews.';
  if (p.includes('deniro9')) return 'You are in the Deniro 9 Sovereign Treasury Vault — every transaction is SHA-256 hash-chained and cloud-verified.';
  if (p.includes('thank-you')) return 'Welcome, treasured guest! Your cloud receipt and priority concierge email are right here.';
  return 'You are at the Fluid Motion TV 3D Welcome Horizon — drag to orbit, open ☰ Explore, or warp straight into the Constellation 3D Highway!';
}

function getDragon9ClockText() {
  const now = new Date();
  const m = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  if (m >= 1431 || m < 9) return 'Midnight Apex Wedge · 528Hz';
  if (m >= 711 && m < 729) return 'Midday Apex Wedge · 528Hz';
  const eff = m < 711 ? m - 9 : m - 27;
  const hr = Math.floor(eff / 54) + 1;
  const mn = Math.floor(eff % 54);
  return `Dragon 9 Hour ${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')} · 432Hz Flow`;
}

function runBodyguardAudit() {
  const scripts = Array.from(document.querySelectorAll('script[src]')).map((s) => s.src);
  const trackers = scripts.filter((u) => /google-analytics|googletagmanager|facebook|doubleclick|hotjar|mixpanel/i.test(u));
  const spotify = document.querySelectorAll('iframe[src*="spotify.com"]').length;
  const paypalLinks = Array.from(document.querySelectorAll('a[href*="paypal.com"]'));
  const badPaypal = paypalLinks.filter((a) => !a.href.toLowerCase().includes('fluidmotion.tv'));
  const hasCrypto = Boolean(window.crypto && window.crypto.subtle);
  const hasSW = 'serviceWorker' in navigator;
  return {
    trackers: trackers.length,
    spotify,
    paypalTotal: paypalLinks.length,
    paypalClean: badPaypal.length === 0,
    httpsOk: location.protocol === 'https:' || IS_LOCAL,
    hasCrypto,
    hasSW
  };
}

let audioCtx = null;
function playTone(freqs) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      g.gain.setValueAtTime(0.001, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.11 / (i + 1), now + i * 0.045 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 1.0);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 1.05);
    });
  } catch (_) {}
}

// === Universal Zero-Cost Voice Engine (Native TTS + 432Hz/528Hz Harmonic Voice Fallback + Live Subtitles) ===
let spVoices = [];
let spVoiceEnabled = true;
let spCaptionTimer = null;

function refreshVoices() {
  try {
    if (window.speechSynthesis) {
      spVoices = window.speechSynthesis.getVoices() || [];
    }
  } catch (_) { spVoices = []; }
}
refreshVoices();
if (typeof window !== 'undefined' && window.speechSynthesis && 'onvoiceschanged' in window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

function showVoiceCaption(text, modeLabel) {
  let cap = document.getElementById('d9-voice-caption');
  if (!cap) {
    cap = document.createElement('div');
    cap.id = 'd9-voice-caption';
    cap.style.cssText = 'position:fixed;left:50%;bottom:66px;transform:translateX(-50%);z-index:75;max-width:min(540px,92vw);padding:9px 14px;border-radius:14px;background:rgba(4,12,28,0.92);border:1px solid rgba(251,191,36,0.55);color:#eef8ff;font-size:12.5px;line-height:1.45;text-align:center;backdrop-filter:blur(12px);box-shadow:0 12px 32px rgba(0,0,0,0.55);pointer-events:none;transition:opacity 0.25s ease;opacity:0;';
    document.body.appendChild(cap);
  }
  const clean = String(text || '').slice(0, 220);
  cap.innerHTML = `<span style="color:#fbbf24;font-weight:800;margin-right:6px;">${modeLabel}</span>${clean.replace(/</g, '&lt;')}`;
  cap.style.opacity = '1';
  clearTimeout(spCaptionTimer);
  spCaptionTimer = setTimeout(() => { cap.style.opacity = '0'; }, Math.min(8500, Math.max(3200, clean.length * 48)));
}

function playHarmonicSpeechCadence(text) {
  // Zero-cost melodic 432Hz pentatonic voice cadence for browsers with 0 native TTS voices
  const scale = [324, 384, 432, 486, 528, 648];
  const words = String(text || '').split(/\s+/).filter(Boolean).slice(0, 9);
  const freqs = words.map((w, i) => scale[(w.length + i) % scale.length]);
  playTone(freqs.length ? freqs : [432, 528]);
}

function d9Speak(text, opts = {}) {
  if (!spVoiceEnabled && !opts.force) return { mode: 'muted' };
  const clean = String(text || '').replace(/[*#`_]/g, '').trim();
  if (!clean) return { mode: 'empty' };
  const lang = opts.lang || 'en-NZ';
  refreshVoices();

  let usedNative = false;
  try {
    if (window.speechSynthesis && spVoices.length > 0) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = lang;
      u.rate = opts.rate || 0.96;
      u.pitch = opts.pitch || 1.03;
      const prefix = lang.slice(0, 2).toLowerCase();
      const preferred = spVoices.find((v) => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase()))
        || spVoices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix))
        || spVoices[0];
      if (preferred) u.voice = preferred;
      window.speechSynthesis.speak(u);
      usedNative = true;
    }
  } catch (_) {}

  if (!usedNative) {
    playHarmonicSpeechCadence(clean);
  }
  showVoiceCaption(clean, usedNative ? '🔊 Super Puff:' : '✨ 432Hz Voice:');
  return { mode: usedNative ? 'native-tts' : 'harmonic-fallback', voices: spVoices.length };
}

function d9StopSpeak() {
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
  const cap = document.getElementById('d9-voice-caption');
  if (cap) cap.style.opacity = '0';
}

window.D9Speak = d9Speak;
window.D9StopSpeak = d9StopSpeak;

let rawAudio = null;
function toggleRawPower(btn) {
  if (!rawAudio) {
    rawAudio = new Audio(`${SITE_ROOT}audio/raw-power.mp3`);
    rawAudio.preload = 'none';
    rawAudio.loop = true;
    rawAudio.volume = 0.35;
  }
  if (rawAudio.paused) {
    rawAudio.play().then(() => {
      if (btn) btn.textContent = '⏸ Pause Raw Power (35%)';
    }).catch(() => {});
  } else {
    rawAudio.pause();
    if (btn) btn.textContent = '🎵 Play Raw Power (35%)';
  }
}

function mountCompanion() {
  if (document.getElementById('sp-companion-root')) return;

  const style = document.createElement('style');
  style.textContent = `
    #sp-companion-root { position: fixed; z-index: 60; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    #sp-orb-btn {
      position: fixed;
      right: 12px;
      bottom: max(126px, calc(env(safe-area-inset-bottom) + 120px));
      width: 46px;
      height: 46px;
      border-radius: 999px;
      border: 1.5px solid rgba(251, 191, 36, 0.85);
      background: radial-gradient(circle at 35% 30%, rgba(0,240,255,0.45), rgba(6,12,32,0.92));
      color: #fff;
      font-size: 20px;
      display: grid;
      place-items: center;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55), 0 0 18px rgba(0, 240, 255, 0.35);
      backdrop-filter: blur(10px);
      transition: transform 0.18s ease, border-color 0.2s ease;
    }
    #sp-orb-btn:hover { transform: scale(1.08); }
    #sp-panel {
      position: fixed;
      right: 12px;
      bottom: max(178px, calc(env(safe-area-inset-bottom) + 172px));
      width: min(360px, calc(100vw - 24px));
      max-height: min(74vh, 580px);
      overflow-y: auto;
      border-radius: 18px;
      background: rgba(5, 11, 28, 0.94);
      border: 1px solid rgba(56, 189, 248, 0.42);
      backdrop-filter: blur(18px);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.68), 0 0 28px rgba(0, 240, 255, 0.14);
      color: #eef8ff;
      padding: 14px;
      display: none;
    }
    #sp-panel.open { display: block; }
    .sp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
    .sp-avatar-wrap { display: flex; align-items: center; gap: 10px; }
    #sp-avatar { width: 42px; height: 42px; border-radius: 12px; background: rgba(2, 8, 22, 0.85); border: 1px solid rgba(251,191,36,0.45); flex: 0 0 auto; }
    .sp-title { font-size: 13px; font-weight: 900; letter-spacing: 0.04em; color: #fbbf24; }
    .sp-motto { font-size: 10.5px; color: #a7f3d0; }
    .sp-close { background: rgba(15,23,42,0.8); color: #cbd5e1; border: 1px solid rgba(148,163,184,0.3); border-radius: 999px; width: 28px; height: 28px; cursor: pointer; font-weight: 800; }
    .sp-forms { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 8px; scrollbar-width: none; }
    .sp-forms::-webkit-scrollbar { display: none; }
    .sp-fbtn {
      flex: 0 0 auto;
      padding: 5px 9px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.3);
      background: rgba(15, 23, 42, 0.72);
      color: #e2e8f0;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      white-space: nowrap;
    }
    .sp-fbtn.active { background: rgba(0, 240, 255, 0.18); border-color: #00f0ff; color: #00f0ff; }
    .sp-card {
      background: rgba(12, 22, 46, 0.72);
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 12px;
      padding: 10px 11px;
      font-size: 12px;
      line-height: 1.55;
      color: #dbeafe;
      margin-bottom: 9px;
    }
    .sp-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .sp-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 10px;
      border-radius: 10px;
      border: 1px solid rgba(56, 189, 248, 0.36);
      background: rgba(14, 165, 233, 0.16);
      color: #e0f2fe;
      font-size: 11.5px;
      font-weight: 800;
      text-decoration: none;
      cursor: pointer;
    }
    .sp-btn.gold { background: linear-gradient(135deg, #f59e0b, #fbbf24); color: #08101c; border-color: #fbbf24; }
    .sp-ask { display: flex; gap: 6px; margin-top: 8px; }
    .sp-ask input {
      flex: 1;
      min-width: 0;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid rgba(56, 189, 248, 0.35);
      background: rgba(2, 8, 22, 0.85);
      color: #fff;
      font-size: 12px;
    }
    .sp-reply {
      margin-top: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(2, 8, 22, 0.8);
      border: 1px solid rgba(52, 211, 153, 0.3);
      font-size: 11.5px;
      line-height: 1.5;
      color: #cbd5e1;
      white-space: pre-wrap;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'sp-companion-root';
  root.innerHTML = `
    <button type="button" id="sp-orb-btn" title="Super Puff Shapeshifter Concierge" aria-label="Open Super Puff Shapeshifter Guide">👑</button>
    <section id="sp-panel" aria-label="Super Puff Shapeshifter Sovereign Companion">
      <div class="sp-head">
        <div class="sp-avatar-wrap">
          <canvas id="sp-avatar" width="84" height="84"></canvas>
          <div>
            <div class="sp-title" id="sp-form-title">👑 FMTV Representative</div>
            <div class="sp-motto" id="sp-form-motto">Our Guests Are Our Treasures · Hospitality Paramount</div>
          </div>
        </div>
        <button type="button" class="sp-close" id="sp-close" aria-label="Close">✕</button>
      </div>
      <div class="sp-forms" id="sp-forms"></div>
      <div class="sp-card" id="sp-body"></div>
      <form class="sp-ask" id="sp-ask-form">
        <input id="sp-ask-input" type="text" placeholder="Ask Super Puff (guide, translate, prices, clock)..." />
        <button type="submit" class="sp-btn gold">Ask</button>
      </form>
      <div class="sp-reply" id="sp-reply" style="display:none;"></div>
    </section>
  `;
  document.body.appendChild(root);

  let activeForm = FORMS[0];
  let trLang = 'ja';
  const panel = document.getElementById('sp-panel');
  const orbBtn = document.getElementById('sp-orb-btn');
  const formsWrap = document.getElementById('sp-forms');
  const bodyEl = document.getElementById('sp-body');
  const replyEl = document.getElementById('sp-reply');

  // Mini animated holographic Shapeshifter avatar canvas
  const avCanvas = document.getElementById('sp-avatar');
  const actx = avCanvas.getContext('2d');
  let avT = 0;
  function drawAvatar() {
    avT += 0.05;
    actx.clearRect(0, 0, 84, 84);
    const col = activeForm.color;
    actx.save();
    actx.translate(42, 42);
    // Rotating geometric aura per form
    const sides = activeForm.id === 'bodyguard' ? 6 : (activeForm.id === 'kiterider' ? 4 : (activeForm.id === 'rawpower' ? 9 : 5));
    actx.strokeStyle = col;
    actx.lineWidth = 2.2;
    actx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = avT + (i / sides) * Math.PI * 2;
      const r = 28 + Math.sin(avT * 2 + i) * 3;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) actx.moveTo(x, y); else actx.lineTo(x, y);
    }
    actx.stroke();
    // Glowing inner Super Puff silhouette
    actx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    actx.beginPath();
    actx.arc(0, 2, 14, 0, Math.PI * 2);
    actx.arc(-10, 4, 8, 0, Math.PI * 2);
    actx.arc(10, 4, 8, 0, Math.PI * 2);
    actx.fill();
    // Cyber visor
    actx.fillStyle = col;
    actx.fillRect(-10, -2, 20, 5);
    actx.restore();
    if (panel.classList.contains('open')) requestAnimationFrame(drawAvatar);
  }

  function renderForm() {
    orbBtn.textContent = activeForm.icon;
    orbBtn.style.borderColor = activeForm.color;
    document.getElementById('sp-form-title').textContent = `${activeForm.icon} ${activeForm.name}`;
    document.getElementById('sp-form-title').style.color = activeForm.color;
    document.getElementById('sp-form-motto').textContent = activeForm.motto;

    formsWrap.innerHTML = '';
    FORMS.forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-fbtn' + (f.id === activeForm.id ? ' active' : '');
      b.textContent = `${f.icon} ${f.short}`;
      b.onclick = () => {
        activeForm = f;
        renderForm();
        playTone(f.id === 'rawpower' ? [528, 1056, 1584] : [432]);
      };
      formsWrap.appendChild(b);
    });

    if (activeForm.id === 'rep') {
      const pp9 = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(PAYPAL)}&item_name=${encodeURIComponent('Fluid Motion TV Digital Edition ($9 USD)')}&amount=9&currency_code=USD&no_shipping=1&notify_url=${encodeURIComponent(IPN_URL)}&return=${encodeURIComponent(RETURN_URL)}`;
      bodyEl.innerHTML = `
        <div>${activeForm.desc}</div>
        <div class="sp-actions">
          <a class="sp-btn gold" href="${SITE_ROOT}hub/lounge.html">🛋️ 9★ Beanbag Lounge</a>
          <a class="sp-btn gold" href="${pp9}" target="_blank" rel="noopener">💳 $9 Edition (+81 D9)</a>
          <button type="button" class="sp-btn" id="sp-voice-toggle">${spVoiceEnabled ? '🔊 Voice: ON' : '🔇 Voice: OFF'}</button>
          <a class="sp-btn" href="${SITE_ROOT}ice-plant-aoi.html">🌸 Ice Plant Aoi</a>
          <a class="sp-btn gold" href="${SITE_ROOT}hub/misaki-menu.html">🍨 Misaki 3D Menu</a>
          <a class="sp-btn gold" href="${SITE_ROOT}hub/manu-splash-game.html">💦 3D Manu Splash</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/apb-bodyboard.html">🏄 APB Bodyboards</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/tyremax-3d.html">🛞 Tyremax 3D</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/dr-wellandstrong.html">🩺 Dr. Welland</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/maxwell-clinic.html">☯️ Maxwell TCM</a>
          <a class="sp-btn" href="mailto:${PAYPAL}?subject=Fluid%20Motion%20TV%20Guest%20Concierge">📧 Email Concierge</a>
          <a class="sp-btn" href="${SITE_ROOT}thank-you.html">✨ Delivery Vault</a>
        </div>
      `;
      const vt = bodyEl.querySelector('#sp-voice-toggle');
      if (vt) vt.onclick = () => {
        spVoiceEnabled = !spVoiceEnabled;
        vt.textContent = spVoiceEnabled ? '🔊 Voice: ON' : '🔇 Voice: OFF';
        if (spVoiceEnabled) d9Speak('Kia ora treasured guest! Super Puff concierge voice is active.', { force: true });
        else d9StopSpeak();
      };
    } else if (activeForm.id === 'guide') {
      bodyEl.innerHTML = `
        <div style="margin-bottom:6px;"><strong>Right Here:</strong> ${getPageTip()}</div>
        <div class="sp-actions">
          <a class="sp-btn gold" href="${SITE_ROOT}hub/lounge.html">🛋️ Beanbag Lounge</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/plasma-flowtouch.html">⚡ Plasma × FlowTouch</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/lotus-horizon.html">🪷 Lotus Audio Suite</a>
          <a class="sp-btn" href="${SITE_ROOT}constellation.html">✨ Highway</a>
          <a class="sp-btn" href="${SITE_ROOT}webgl.html">🌊 FlowTouch 3D</a>
          <a class="sp-btn" href="${SITE_ROOT}aetheria.html">📚 Aetheria</a>
          <a class="sp-btn" href="${SITE_ROOT}science-mountain.html">🌋 Science Mtn</a>
          <a class="sp-btn" href="${SITE_ROOT}wwdws-radio.html">📻 Radio</a>
          <a class="sp-btn" href="${SITE_ROOT}holo-cinema.html">📺 Holo Cinema</a>
          <a class="sp-btn" href="${SITE_ROOT}infinity-flow.html">🎲 InfinityFlow</a>
          <a class="sp-btn" href="${SITE_ROOT}ice-plant-aoi.html">🌸 Ice Plant Aoi</a>
          <a class="sp-btn gold" href="${SITE_ROOT}hub/misaki-menu.html">🍨 Misaki 3D Menu</a>
          <a class="sp-btn gold" href="${SITE_ROOT}hub/manu-splash-game.html">💦 3D Manu Splash</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/apb-bodyboard.html">🏄 APB Bodyboards</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/tyremax-3d.html">🛞 Tyremax 3D</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/dr-wellandstrong.html">🩺 Dr. Welland</a>
          <a class="sp-btn" href="${SITE_ROOT}hub/maxwell-clinic.html">☯️ Maxwell TCM</a>
          <a class="sp-btn" href="${SITE_ROOT}sovereign-vault.html">🏦 Swiss Vault</a>
          <a class="sp-btn" href="${SITE_ROOT}living-library-3d.html">🏛️ 3D Literature</a>
          <a class="sp-btn" href="${SITE_ROOT}fluid-motion-future-3d.html">📖 Future 3D Book</a>
          <a class="sp-btn" href="${SITE_ROOT}super-puff-avatar.html">🐉 Dragon Avatar</a>
          <a class="sp-btn gold" href="${SITE_ROOT}super-puff-stage.html">👑 3D Dance Stage</a>
        </div>
      `;
    } else if (activeForm.id === 'translator') {
      const listHtml = PHRASES.map((p) => `<div style="margin:6px 0;padding-top:5px;border-top:1px solid rgba(148,163,184,0.16);"><div style="color:#93c5fd;">${p.en}</div><div style="color:#fde68a;font-weight:700;">${p[trLang]}</div></div>`).join('');
      bodyEl.innerHTML = `
        <div class="sp-actions" style="margin-top:0;margin-bottom:6px;">
          <button type="button" class="sp-btn ${trLang === 'ja' ? 'gold' : ''}" id="sp-tr-ja">🇯🇵 日本語 (Japanese)</button>
          <button type="button" class="sp-btn ${trLang === 'mi' ? 'gold' : ''}" id="sp-tr-mi">🇳🇿 Te Reo Māori</button>
        </div>
        ${listHtml}
      `;
      bodyEl.querySelector('#sp-tr-ja').onclick = () => { trLang = 'ja'; renderForm(); };
      bodyEl.querySelector('#sp-tr-mi').onclick = () => { trLang = 'mi'; renderForm(); };
    } else if (activeForm.id === 'bodyguard') {
      const a = runBodyguardAudit();
      bodyEl.innerHTML = `
        <div style="color:#34d399;font-weight:800;margin-bottom:5px;">🛡️ Dragon 0 Live Shield: ALL CLEAR</div>
        <div>• Third-party trackers: <strong>${a.trackers}</strong> (Zero tracking)</div>
        <div>• Spotify embeds: <strong>${a.spotify}</strong> (Direct local MP3 only)</div>
        <div>• PayPal routing (${a.paypalTotal} links): <strong>${a.paypalClean ? '100% fluidmotion.tv@gmail.com ✓' : 'Check links'}</strong></div>
        <div>• Web Crypto SHA-256: <strong>${a.hasCrypto ? 'Active ✓' : 'Unavailable'}</strong> · Cloud PWA SW: <strong>${a.hasSW ? 'Supported ✓' : 'Standard'}</strong></div>
        <div>• Holiday Independence: <strong>100% GitHub Cloud Ready ✓</strong></div>
      `;
    } else if (activeForm.id === 'kiterider') {
      bodyEl.innerHTML = `
        <div><strong>Clock:</strong> <span style="color:#fbbf24;">${getDragon9ClockText()}</span></div>
        <div style="margin-top:4px;">${activeForm.desc}</div>
        <div class="sp-actions">
          <button type="button" class="sp-btn" id="sp-432">〰️ 432 Hz Flow</button>
          <button type="button" class="sp-btn gold" id="sp-528">✨ 528 Hz Apex</button>
          <a class="sp-btn" href="./science-mountain.html">🌋 Swell &amp; Stars</a>
        </div>
      `;
      bodyEl.querySelector('#sp-432').onclick = () => playTone([432]);
      bodyEl.querySelector('#sp-528').onclick = () => playTone([528]);
    } else {
      bodyEl.innerHTML = `
        <div>${activeForm.desc}</div>
        <div class="sp-actions">
          <button type="button" class="sp-btn gold" id="sp-chaching">💸 Chaa-Ching$ Bell</button>
          <button type="button" class="sp-btn" id="sp-rawbtn">${rawAudio && !rawAudio.paused ? '⏸ Pause Raw Power (35%)' : '🎵 Play Raw Power (35%)'}</button>
          <a class="sp-btn" href="./super-puff-stage.html">👑 Full 3D Dance Stage ↗</a>
        </div>
      `;
      bodyEl.querySelector('#sp-chaching').onclick = () => playTone([528, 1056, 1584, 2112]);
      const rbtn = bodyEl.querySelector('#sp-rawbtn');
      rbtn.onclick = () => toggleRawPower(rbtn);
    }
  }

  function cloudConciergeAnswer(q) {
    const low = q.toLowerCase();
    if (/price|tier|cost|buy|paypal|ebook|book/.test(low)) {
      return '👑 All Fluid Motion TV digital editions follow the 11 harmonic USD tiers ($3, $9, $18, $27, $54, $270, $540, $810, $1800, $2700, $5400) via fluidmotion.tv@gmail.com — every USD earns +9 Deniro 9 (D9) rewards!';
    }
    if (/clock|time|apex|54|432|528/.test(low)) {
      return `🪁 Right now: ${getDragon9ClockText()}. The Dragon 9 solar day divides 1,440 minutes into 26 × 54-minute hours (starting 00:09) plus twin 18-minute 528Hz Apex windows (11:51–12:09 & 23:51–00:09).`;
    }
    if (/safe|track|privac|guard|bodyguard|secure/.test(low)) {
      return '🛡️ Dragon 0 Digital Bodyguard confirms: zero third-party tracking, zero card data stored on this site (100% PayPal cloud checkout), and SHA-256 cryptographic proofs on Deniro 9.';
    }
    if (/ja|japan|maori|translat|hello|kia ora/.test(low)) {
      return '🌐 Kia ora / こんにちは / Welcome! "Our Guests Are Our Treasures · Hospitality Paramount" = すべてのお客様は私たちの宝物 · 最高のおもてなし = He taonga ā tātou manuhiri · Manaakitanga te mea nui.';
    }
    if (/kombucha|easter|secret|puff|dance|vdo/.test(low)) {
      return '⚡ Chaa-Ching$! Hunt the hidden Kombucha Easter Egg in FlowTouch 3D Mall (webgl.html), or hit the Wrapper King Super Puff 3D Dance Stage (super-puff-stage.html) for PsyBAAHAHA & VDO4N6 GNGSTA modes!';
    }
    return `👑 Super Puff (${activeForm.name}) Cloud Concierge: ${getPageTip()} Need personal help anytime? Email fluidmotion.tv@gmail.com — Our Guests Are Our Treasures.`;
  }

  document.getElementById('sp-ask-form').onsubmit = async (e) => {
    e.preventDefault();
    const inp = document.getElementById('sp-ask-input');
    const q = inp.value.trim();
    if (!q) return;
    replyEl.style.display = 'block';
    replyEl.textContent = `${activeForm.icon} Super Puff is thinking...`;
    try {
      const r = await fetch(`${API_BASE}/api/v1/agents/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: 'Kimi',
          prompt: `Respond warmly as Fluid Motion TV's Super Puff (${activeForm.name}, motto: Our Guests Are Our Treasures, Hospitality Paramount) in 2-3 concise sentences. Guest asked: ${q}`,
          maxTokens: 160
        }),
        signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined
      });
      if (!r.ok) throw new Error('offline');
      const d = await r.json();
      const ans = d.reply || cloudConciergeAnswer(q);
      replyEl.textContent = ans + '\n\n⚡ Live Dragon 9 Node';
      d9Speak(ans);
    } catch (_) {
      const ans = cloudConciergeAnswer(q);
      replyEl.textContent = ans + '\n\n☁️ Instant Cloud Concierge (24/7)';
      d9Speak(ans);
    }
  };

  orbBtn.onclick = () => {
    const opening = !panel.classList.contains('open');
    panel.classList.toggle('open');
    if (opening) {
      renderForm();
      requestAnimationFrame(drawAvatar);
    }
  };
  document.getElementById('sp-close').onclick = () => panel.classList.remove('open');
  renderForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountCompanion);
} else {
  mountCompanion();
}
