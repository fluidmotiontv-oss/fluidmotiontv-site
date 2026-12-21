#!/usr/bin/env bash
set -euo pipefail

INPUT_HTML="${1:-}"
OUT_AETH="${2:-dragon9_aetheria_smart_sample.aeth}"
OUT_READER="aeth_reader_v2.html"

if [[ -z "$INPUT_HTML" ]]; then
  if [[ -f "./aetheria.html" ]]; then
    INPUT_HTML="./aetheria.html"
  elif [[ -f "./public/aetheria.html" ]]; then
    INPUT_HTML="./public/aetheria.html"
  else
    echo "ERROR: Could not find aetheria.html. Pass its path: ./build_aeth_bundle_and_reader.sh /path/to/aetheria.html" >&2
    exit 1
  fi
fi

command -v python3 >/dev/null 2>&1 || { echo "ERROR: python3 is required." >&2; exit 1; }

echo "[1/2] Building '$OUT_AETH' from '$INPUT_HTML' ..."

python3 - "$INPUT_HTML" "$OUT_AETH" <<'PYEOF'
import base64, datetime, hashlib, json, sys
from pathlib import Path

in_path = Path(sys.argv[1])
out_path = Path(sys.argv[2])

html_raw = in_path.read_text(encoding="utf-8")
html_b64 = base64.b64encode(html_raw.encode("utf-8")).decode("ascii")
html_sha = hashlib.sha256(html_raw.encode("utf-8")).hexdigest()

thumb_svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#0b1f2e"/>
      <stop offset="60%" stop-color="#050b14"/>
      <stop offset="100%" stop-color="#020408"/>
    </radialGradient>
    <linearGradient id="cyanGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00f0ff"/>
      <stop offset="50%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#ffb703"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="320" cy="180" r="118" fill="none" stroke="#00f0ff" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="10 8"/>
  <circle cx="320" cy="180" r="92" fill="none" stroke="#ffb703" stroke-opacity="0.45" stroke-width="1.5"/>
  <path d="M210 112 Q320 128 430 112 L422 126 Q320 140 218 126 Z" fill="url(#cyanGold)" opacity="0.9"/>
  <rect x="242" y="138" width="156" height="8" rx="2" fill="#00f0ff" opacity="0.85"/>
  <rect x="258" y="128" width="12" height="128" rx="2" fill="#ffb703" opacity="0.9"/>
  <rect x="370" y="128" width="12" height="128" rx="2" fill="#ffb703" opacity="0.9"/>
  <path d="M0 268 Q160 242 320 268 T640 268 L640 360 L0 360 Z" fill="#00f0ff" opacity="0.12"/>
  <path d="M0 282 Q160 258 320 282 T640 282" fill="none" stroke="#00f0ff" stroke-width="2" opacity="0.6"/>
  <text x="320" y="308" text-anchor="middle" fill="#e8fbff" font-family="sans-serif" font-size="22" font-weight="700" letter-spacing="3">AETHERIA.AETH</text>
  <text x="320" y="332" text-anchor="middle" fill="#ffb703" font-family="sans-serif" font-size="11" letter-spacing="2">DRAGON 9 • 3-DOMAIN LATTICE • 432 Hz</text>
</svg>"""
thumb_b64 = base64.b64encode(thumb_svg.encode("utf-8")).decode("ascii")

bundle = {
    "format": "AETH-2.0-SELF-CONTAINED",
    "schema_version": "2.0.0",
    "title": "Aetheria.AETH — The Subliminal Shopping Spree",
    "author": "Timothy Mark Dwen (Dr. Agonine)",
    "publisher": "Fluid Motion TV / Dragon 9",
    "created_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "license": "Sovereign Local-First — Zero Telemetry",
    "domains": ["fluidmotiontv.site", "fluidmotiontv.tech", "dragon9.online"],
    "harmonic_tiers_nzd": [3, 9, 18, 27, 54, 108, 270, 540, 810, 1800, 2700, 5400],
    "flagship_tier": 54,
    "paypal_checkout": "fluidmotion.tv@gmail.com",
    "thumbnail": {
        "mime": "image/svg+xml",
        "width": 640,
        "height": 360,
        "data_uri": f"data:image/svg+xml;base64,{thumb_b64}"
    },
    "built_in_engines": {
        "renderer": "Three.js / WebGL 3-Domain Lattice with 2D fallback",
        "clock": "Dragon 9 Nonary Clock (26x54m + twin 18m Apex windows)",
        "story": "15-node bilingual EN/JA Pick-a-Path engine",
        "audio": "Web Audio API 432Hz/528Hz synth + Web Speech API narration",
        "commerce": "Local Relic Drawer (12 harmonic tiers, zero tracking)",
        "external_dependencies": []
    },
    "payload": {
        "entry": "index.html",
        "mime": "text/html; charset=utf-8",
        "encoding": "base64",
        "bytes": len(html_raw.encode("utf-8")),
        "sha256": html_sha,
        "data": html_b64
    }
}

out_bytes = json.dumps(bundle, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
out_path.write_bytes(out_bytes)
print(f"    Bundle  : {out_path} ({len(out_bytes):,} bytes)")
print(f"    SHA-256 : {hashlib.sha256(out_bytes).hexdigest()}")
PYEOF

echo "[2/2] Writing zero-dependency reader '$OUT_READER' ..."

cat > "$OUT_READER" <<'HTMLEOF'
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Aetheria .AETH 2.0 Reader — Zero Dependency</title>
<style>
  :root { --bg:#050811; --cyan:#00f0ff; --gold:#ffb703; --emerald:#10b981; --glass:rgba(10,18,32,0.85); }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:var(--bg); color:#e8fbff; font-family:system-ui,-apple-system,sans-serif; min-height:100vh; display:flex; flex-direction:column; }
  header { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:0.75rem 1.25rem; background:var(--glass); border-bottom:1px solid rgba(0,240,255,0.25); }
  header h1 { font-size:1rem; letter-spacing:1.5px; color:var(--cyan); }
  .controls { display:flex; gap:0.6rem; align-items:center; }
  label.btn, button.btn { background:rgba(0,240,255,0.12); border:1px solid var(--cyan); color:#e8fbff; padding:0.4rem 0.85rem; border-radius:6px; font-size:0.85rem; cursor:pointer; }
  label.btn:hover, button.btn:hover { background:rgba(0,240,255,0.25); }
  input[type=file] { display:none; }
  #launcher { max-width:720px; margin:2.5rem auto; padding:1.5rem; background:var(--glass); border:1px solid rgba(255,183,3,0.35); border-radius:12px; text-align:center; }
  #thumb { width:100%; max-width:560px; border-radius:8px; border:1px solid rgba(0,240,255,0.3); margin:1rem auto; display:none; }
  #meta { text-align:left; font-size:0.85rem; line-height:1.6; color:#b8d8e8; margin:1rem 0; display:none; background:rgba(0,0,0,0.35); padding:0.85rem; border-radius:8px; }
  #meta strong { color:var(--gold); }
  iframe#stage { flex:1; width:100%; border:none; display:none; min-height:calc(100vh - 54px); background:#000; }
  .status { font-size:0.8rem; color:var(--emerald); margin-top:0.5rem; }
</style>
</head>
<body>
<header>
  <h1>AETHERIA .AETH 2.0 READER</h1>
  <div class="controls">
    <label class="btn" for="fileInput">Open .aeth File</label>
    <input id="fileInput" type="file" accept=".aeth,.json">
    <button class="btn" id="closeBtn" style="display:none;">Close Viewer</button>
  </div>
</header>

<main id="launcher">
  <h2 style="color:var(--gold);font-size:1.25rem;">Self-Contained .AETH Bundle Loader</h2>
  <p style="font-size:0.9rem;color:#9cc2d4;margin-top:0.5rem;">
    Open any <code>AETH-2.0-SELF-CONTAINED</code> file to preview its embedded thumbnail, verify its built-in engines, and launch it offline in a sandboxed iframe.
  </p>
  <img id="thumb" alt="Embedded .aeth thumbnail">
  <div id="meta"></div>
  <button class="btn" id="launchBtn" style="display:none;margin-top:0.5rem;border-color:var(--gold);color:var(--gold);font-weight:700;">▶ Launch 3D Experience</button>
  <div class="status" id="status">Waiting for .aeth file…</div>
</main>

<iframe id="stage" sandbox="allow-scripts allow-forms allow-downloads allow-modals allow-popups"></iframe>

<script>
const fileInput = document.getElementById('fileInput');
const launcher = document.getElementById('launcher');
const thumb = document.getElementById('thumb');
const meta = document.getElementById('meta');
const launchBtn = document.getElementById('launchBtn');
const closeBtn = document.getElementById('closeBtn');
const statusEl = document.getElementById('status');
const stage = document.getElementById('stage');

let loadedHtml = null;

function decodeBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const bundle = JSON.parse(text);
    if (bundle.format !== 'AETH-2.0-SELF-CONTAINED' || !bundle.payload || !bundle.payload.data) {
      statusEl.textContent = 'Unsupported format. Expected AETH-2.0-SELF-CONTAINED.';
      statusEl.style.color = '#ff6b6b';
      return;
    }
    loadedHtml = decodeBase64Utf8(bundle.payload.data);
    if (bundle.thumbnail && bundle.thumbnail.data_uri) {
      thumb.src = bundle.thumbnail.data_uri;
      thumb.style.display = 'block';
    }
    const eng = bundle.built_in_engines || {};
    meta.innerHTML =
      `<div><strong>Title:</strong> ${bundle.title || file.name}</div>` +
      `<div><strong>Author:</strong> ${bundle.author || 'Unknown'}</div>` +
      `<div><strong>Domains:</strong> ${(bundle.domains || []).join(', ')}</div>` +
      `<div><strong>Renderer:</strong> ${eng.renderer || 'Embedded HTML5'}</div>` +
      `<div><strong>Clock:</strong> ${eng.clock || 'N/A'}</div>` +
      `<div><strong>Audio:</strong> ${eng.audio || 'N/A'}</div>` +
      `<div><strong>Payload SHA-256:</strong> <code>${bundle.payload.sha256 || 'N/A'}</code></div>`;
    meta.style.display = 'block';
    launchBtn.style.display = 'inline-block';
    statusEl.textContent = `Loaded ${file.name} (${(bundle.payload.bytes || 0).toLocaleString()} bytes payload). Ready.`;
    statusEl.style.color = '#10b981';
  } catch (err) {
    statusEl.textContent = 'Failed to parse .aeth file: ' + err.message;
    statusEl.style.color = '#ff6b6b';
  }
});

launchBtn.addEventListener('click', () => {
  if (!loadedHtml) return;
  stage.srcdoc = loadedHtml;
  launcher.style.display = 'none';
  stage.style.display = 'block';
  closeBtn.style.display = 'inline-block';
});

closeBtn.addEventListener('click', () => {
  stage.srcdoc = '';
  stage.style.display = 'none';
  closeBtn.style.display = 'none';
  launcher.style.display = 'block';
});
</script>
</body>
</html>
HTMLEOF

echo "Done! Created:"
echo "  - $OUT_AETH"
echo "  - $OUT_READER"
