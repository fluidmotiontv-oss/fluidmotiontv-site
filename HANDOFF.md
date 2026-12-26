# Handover — Customer-Safe $3 Delivery & Self-Playing 3D `.aeth` Reader

**Date:** 2026-12-25  
**Repository:** `fluidmotiontv-oss/fluidmotiontv-site`  
**Working Clone:** `/home/tim/fluidmotiontv-site-recovery`  
**Feature Branch (pushed, unmerged):** `feature/aeth-self-playing-reader`  
**Feature Implementation Commit:** `f19b03582a545b7858f527e6f1b887d019f0a754`  
**Recovery Checkpoint (untouched, Draft PR #4 untouched):** `preview/foyer-pimpout-recovered` @ `b89de57e60c10b956bac15fb3151827e8cfc8754`  
**Cloudflare Pages Project (existing):** `fluidmotiontv-foyer-preview`  
**New Live Deployment:** `c8a82997` (`https://c8a82997.fluidmotiontv-foyer-preview.pages.dev`)

---

## Live Verified URLs (21/21 HTTP 200)

- **3D Foyer Preview:** https://foyer.fluidmotiontv.site/ (and `/ferns-preview`)
- **Customer-Safe $3 Delivery Hub (`D9-TIER-01-3USD` → `prod-xmas-kit-3`):** https://foyer.fluidmotiontv.site/delivery-xmas-kit-3
- **Self-Playing 3D `.aeth` eBook Reader:** https://foyer.fluidmotiontv.site/aeth_player
- **Deep Link Example (Dragon 9 Chronos):** https://foyer.fluidmotiontv.site/aeth_player#chapter=ch4-dragon9-clock&page=1
- **2D / No-WebGL Fallback Example:** https://foyer.fluidmotiontv.site/aeth_player?fallback=2d
- **Clean Customer Starter ZIP (`10.26 MiB`, zero internal paths):** https://foyer.fluidmotiontv.site/packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip
- **Self-Playing `.aeth` Collection Bundle (`7.78 KiB`):** https://foyer.fluidmotiontv.site/books/aetheria_ferns_collection.aeth
- **All 8 Verified Assets:** `/audio/raw-power.mp3`, `/audio/dawn1music.mp3`, `/audio/peace-to-the-world.mp3`, `/books/01_distinguished_thoughts.md` .. `/books/05_the_augmentum.md` (all HTTP 200)
- **Main Homepage & Shop Unchanged:** `https://fluidmotiontv.site/` (`HTTP 200`, Sovereign Storefront intact, DNS unchanged)

---

## Files Changed (`f19b0358` + `HANDOFF.md`)

- `docs/AETH_FORMAT_SPEC.md` — Documents existing ZIP `AETH-2.0`, JSON `AETH-2.0-SELF-CONTAINED`, raw HTML `.aeth`, and backward-compatible `AETH-2.1-SELF-PLAYING` extension.
- `scripts/build_clean_xmas_kit.mjs` — Zero-dependency builder for `books/aetheria_ferns_collection.aeth`, `packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip`, and `packs/xmas_kit_3_manifest.json`.
- `books/aetheria_ferns_collection.aeth` — Packaged 6-chapter, 18-scene backward-compatible ZIP `.aeth` collection (`sha256: b3891e6269f74fe849631ce5e476193e3afe7771973add3ab8d18a9a1376233c`).
- `packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip` — Clean customer starter bundle (`10.26 MiB`, `< 25 MiB` limit, zero internal paths; `sha256: 92b41cf2246cf5f850456406cc3aa258c0065ee74a741cafecd10b3201e0dbdd`).
- `packs/xmas_kit_3_manifest.json` — Clean public manifest mapping `D9-TIER-01-3USD` → `prod-xmas-kit-3` with SHA-256 hashes for all 8 verified assets.
- `delivery-xmas-kit-3.html` — Bilingual EN/JA customer-safe delivery page with all 8 verified downloads, clean starter ZIP, user-gesture audio previews, honest manual-delivery fallback, and zero false client-side "Verified" claims.
- `aeth_player.html` — Zero-CDN self-playing 3D `.aeth` reader integrated with Ferns & Flows (WebGL + 2D/no-WebGL fallback, Play/Pause/Resume, timed scene progression + speed `0.5×–2×`, Prev/Next + chapter drawer + deep links, `localStorage` resume, touch/keyboard/fullscreen, reduced motion, gesture-gated MP3 & Web Speech narration, Kombucha `K` easter egg, offline Cache API save, backward compatibility with legacy `.aeth` bundles).
- `ferns-preview.html` — Non-destructive links added to `./aeth_player.html` and `./delivery-xmas-kit-3.html` (3D foyer, Kombucha easter egg, and checkout preserved intact).
- `manifest.webmanifest` & `sw.js` — PWA manifest + `dragon9-pwa-v3.2` offline cache preserving native Cloudflare Pages redirects.
- `automation/xmas-kit-ipn/paypal-ipn-worker.mjs`, `paypal-ipn-worker.test.mjs`, `SETUP_REQUIRED.md` — Isolated future PayPal IPN verifier + transactional email dispatcher (NOT deployed live; fails closed `503` without credentials).
- `HANDOFF.md` — This handover record.

---

## Test Evidence

- **Static & Package Hygiene:** PASS (`node --check` on all scripts & inline JS; zero `/data/data/com.termux` or `/home/tim` paths in customer packages/new pages; zero personal names; zero files > 25 MiB; `0` secrets committed).
- **Isolated PayPal IPN Unit Tests (Offline Mocked):** `10/10` PASS (`503` fail-closed missing env, valid `D9-TIER-01-3USD` `$3.00 USD` → `prod-xmas-kit-3` email dispatch with all 8 assets, duplicate `txn_id` idempotency, rejections for `INVALID`, wrong receiver/SKU/amount/currency, `Pending`, missing `txn_id`).
- **Local HTTP Asset Probe:** `17/17` HTTP 200.
- **Headless Google Chrome CDP Gate (Desktop `1280×800` & Mobile `390×844`):**
  - `ferns-preview.html` (desktop & mobile): PASS (0 console errors, 0 404s, 0 horizontal overflow, Kombucha toast intact)
  - `delivery-xmas-kit-3.html` (desktop & mobile): PASS (8 verified assets, clean ZIP, honest fallback, 0 errors/404s/overflow)
  - `aeth_player.html` (desktop 3D WebGL, 2× timed auto-advance + pause, Prev/Next, chapter nav, `localStorage` reload resume, Kombucha `K`, reduced motion): PASS
  - `aeth_player.html` (deep link `#chapter=` / `?chapter=` + 2D/no-WebGL fallback): PASS
  - `aeth_player.html` (mobile `390×844`): PASS (0 errors/404s/overflow)
  - `aeth_player.html` (legacy `AETH-2.0` ZIP `distinguished-thoughts.aeth` backward compatibility): PASS (`4` nodes loaded)
  - `aeth_player.html` (offline Cache API + Service Worker reload under `offline: true`): PASS
- **Live Post-Deploy Verification:** `21/21` HTTP 200 on `https://foyer.fluidmotiontv.site`; `3/3` HTTP 200 on unchanged `https://fluidmotiontv.site`.

---

## Rollback Instructions

1. **Instant Cloudflare Pages Rollback (Preferred):**
   - In Cloudflare Dashboard → Pages → `fluidmotiontv-foyer-preview` → Deployments → select known-good deployment **`044634fc`** → **Rollback to this deployment**.
2. **CLI Redeploy of Known-Good Commit `b89de57e60c10b956bac15fb3151827e8cfc8754`:**
   - Check out `preview/foyer-pimpout-recovered` (`b89de57`) in `/home/tim/fluidmotiontv-site-recovery`, stage `ferns-preview.html` (copied to `index.html`) + `js/three.min.js` + existing assets into `/tmp/foyer-rollback`, and deploy with `npx wrangler pages deploy /tmp/foyer-rollback --project-name=fluidmotiontv-foyer-preview --branch=main`.
3. **Damaged Worktree & Backups:** Untouched and protected (`/home/tim/foyer-preview-file-backup-*`). No Git reset/clean/gc/force-push performed.

---

## Remaining Blockers

1. **Automated PayPal IPN & Email Delivery — STOPPED (Manual Delivery Active):**
   - `wrangler pages secret list --project-name=fluidmotiontv-foyer-preview` confirmed **0 secrets configured**.
   - Required before enabling automatic delivery:
     - Cloudflare KV binding: `ORDERS_KV`
     - Encrypted Pages secrets: `PAYPAL_RECEIVER_EMAIL`, `PAYPAL_IPN_VERIFY_URL`, `DELIVERY_EMAIL_PROVIDER` (`resend` or `postmark`), `DELIVERY_EMAIL_API_KEY`, `DELIVERY_FROM_EMAIL`, `DELIVERY_BASE_URL`
     - PayPal Business IPN URL configured + sender domain SPF/DKIM verified.
2. **`$54` Flagship eBook:** Remains `TBD_BY_CREATOR` (unchanged, not substituted).
3. **Vault ZIP Hygiene:** Existing `/home/tim/private_vault/FluidMotionTV_Creator_Xmas_Kit_3.zip` and `audio/FluidMotionTV_Creator_Xmas_Kit_3.zip` were intentionally excluded from customer links and staging (replaced for customers by `packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip` + direct 8-asset links).
