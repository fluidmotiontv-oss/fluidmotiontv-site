# Aetheria `.aeth` Format Specification (Existing + Backward-Compatible Self-Playing Extension)

**Scope:** Documents the existing `.aeth` bundle formats inspected in `aeth_reader.html`, `aeth_reader_v2.html`, `aeth_studio.html`, `build_aeth_bundle_and_reader.sh`, `books/*.aeth`, and `dragon9_aetheria_smart_sample.aeth`, and defines the backward-compatible `AETH-2.1` self-playing 3D eBook fields used by `aeth_player.html`.

---

## 1. Existing `.aeth` Variants (Preserved Without Breaking Changes)

### Variant A — ZIP `AETH-2.0` Pick-a-Path Archive
Used by `aeth_reader.html`, `aeth_studio.html`, `aeth_reader_v2.html`, and `books/*.aeth` (`distinguished-thoughts.aeth`, `angles-and-daemons.aeth`, `dragon9-clock-handbook.aeth`, `future-fluid-media.aeth`, `the-augmentum.aeth`, `The_Fluid_Motion_of_the_Future.aeth`).

- **Container:** Standard ZIP archive (`PK\x03\x04`, STORE or DEFLATE).
- **Files:**
  - `manifest.json` — Book metadata:
    ```json
    {
      "format": "AETH-2.0",
      "mode": "pick-a-path",
      "engine": "FluidMotionTV-Dragon9-FlowTouch",
      "title": "Distinguished Thoughts",
      "author": "Dr. Agonine",
      "location": "West Coast, New Zealand",
      "sku": "xmas-solstice-9",
      "price_usd": 9,
      "paypal_receiver": "fluidmotion.tv@gmail.com",
      "entry_node": "intro",
      "node_count": 4,
      "pedestal": {
        "accent_hex": "#00f0ff",
        "spine_depth": 0.28
      }
    }
    ```
  - `nodes/<id>.json` — Story nodes:
    ```json
    {
      "id": "intro",
      "heading": "Opening Pedestal",
      "body": "Enter the holographic reading room...",
      "holo_media": null,
      "choices": [
        { "label": "Trace the primary argument", "target": "path-core" }
      ]
    }
    ```
  - `media/*` (optional) — Local media blobs referenced by `holo_media.url`.
  - Optional HTML entry (`index.html` or `manifest.entry`) supported by `aeth_reader_v2.html`.

### Variant B — JSON `AETH-2.0-SELF-CONTAINED` Bundle
Used by `build_aeth_bundle_and_reader.sh`, `aeth_reader_v2.html`, and `dragon9_aetheria_smart_sample.aeth`.

- **Container:** Single UTF-8 JSON file.
- **Required fields:**
  - `format`: `"AETH-2.0-SELF-CONTAINED"`
  - `schema_version`: `"2.0.0"`
  - `title`, `author`, `publisher`, `location`, `domains`, `harmonic_tiers_usd`, `flagship_tier`, `paypal_checkout`
  - `thumbnail`: `{ "mime": "image/svg+xml", "width": 640, "height": 360, "data_uri": "data:image/svg+xml;base64,..." }`
  - `built_in_engines`: `{ "renderer", "clock", "story", "audio", "commerce", "external_dependencies": [] }`
  - `payload`: `{ "entry": "index.html", "mime": "text/html; charset=utf-8", "encoding": "base64" | "gzip+base64", "sha256": "<hex>", "data": "<b64>" }`

### Variant C — Raw HTML `.aeth`
- **Container:** Standalone HTML5/WebGL file starting with `<` (e.g. `<!DOCTYPE html>`).
- Loaded directly into the sandboxed iframe stage in `aeth_reader_v2.html` and `aeth_player.html`.

---

## 2. Backward-Compatible Self-Playing Extension (`AETH-2.0` + `playback` / `chapters`)

To enable cinematic timed 3D self-playing eBooks while keeping **100% compatibility** with existing `AETH-2.0` readers (`aeth_reader.html`, `aeth_reader_v2.html`, `aeth_studio.html`):

1. Keep `format: "AETH-2.0"`, `entry_node`, `pedestal`, and `nodes/<id>.json` (`id`, `heading`, `body`, `holo_media`, `choices`) intact inside the ZIP archive so legacy Pick-a-Path readers open and navigate every chapter seamlessly.
2. Add optional fields in `manifest.json`:
   - `extension`: `"AETH-2.1-SELF-PLAYING"`
   - `book_id`: Stable slug used for `localStorage` reading-position persistence and `#chapter=` deep links.
   - `chapter_order`: Ordered array of node IDs (`["ch1-ferns-gate", ...]`) for deterministic Next/Previous and self-playing progression.
   - `playback`:
     ```json
     {
       "default_speed": 1,
       "default_page_sec": 12,
       "speeds": [0.5, 0.75, 1, 1.5, 2],
       "audio_requires_gesture": true,
       "kombucha_easter_egg": true
     }
     ```
3. Add optional fields inside each `nodes/<id>.json`:
   - `chapter_num`: Integer chapter number (`1..N`).
   - `subtitle`: Short chapter subtitle.
   - `duration_sec`: Base display duration per page/scene at `1x` speed.
   - `audio_track`: Relative path to a local MP3 stem (e.g. `"./audio/raw-power.mp3"`), played **only** after an explicit user gesture.
   - `scene`: `{ "preset": "ferns" | "prism" | "icosa" | "chronos" | "wave" | "augmentum", "accent_hex": "#10b981", "sky_hex": "#030712" }`.
   - `pages`: Optional ordered array of timed scenes `{ "id", "title", "text", "duration_sec", "narration" }` (when omitted, `aeth_player.html` automatically synthesizes timed pages from `heading` + `body`, enabling self-play on **all legacy `books/*.aeth` files** automatically!).

---

## 3. Packaging Hygiene & Constraints

- **No internal device paths** (never include `/data/data/com.termux/...`, `/home/...`, or local build logs).
- **Relative asset paths only** (`./audio/...`, `./js/...`, `./books/...`); zero external CDN dependencies.
- **No personal names or restricted town headers** — public attribution uses `Fluid Motion TV`, `Dr. Agonine`, and `West Coast, New Zealand (Tauranganui)`.
- **File size limit:** Every individual deployed file must remain strictly under Cloudflare Pages' `25 MiB` limit.
- **Audio compliance:** 432 Hz / 528 Hz Pythagorean principles, direct local MP3s only, no continuous drone tones, no mic reactivity, no Spotify embeds, audio playback strictly gated behind user gesture.
