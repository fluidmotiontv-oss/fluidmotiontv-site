#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "=== Fluid Motion TV Catalog, Checkout & Integrity Verification ==="

python3 - <<'PY'
import hashlib, json, os, re, sys
from html.parser import HTMLParser
from pathlib import Path

root = Path(".")
errors = []

EXPECTED_TIERS = [3, 9, 18, 27, 54, 108, 270, 540, 810, 1800, 2700, 5400]
EXPECTED_EMAIL = "fluidmotion.tv@gmail.com"
EXPECTED_RETURN = "https://fluidmotiontv.site/thank-you-d9.html"
EXPECTED_CANCEL = "https://fluidmotiontv.site/"

# 1. Verify products_catalog.json (root, data/, public/, public/data/)
for cat_path in [root / "products_catalog.json", root / "public/products_catalog.json", root / "data/products_catalog.json", root / "public/data/products_catalog.json"]:
    if not cat_path.exists():
        errors.append(f"Missing catalog: {cat_path}")
        continue
    data = json.loads(cat_path.read_text(encoding="utf-8"))
    if data.get("paypal_business") != EXPECTED_EMAIL:
        errors.append(f"{cat_path}: paypal_business={data.get('paypal_business')} != {EXPECTED_EMAIL}")
    if data.get("currency") != "USD":
        errors.append(f"{cat_path}: currency={data.get('currency')} != USD")
    prices = [int(t["price"]) for t in data.get("tiers", [])]
    if prices != EXPECTED_TIERS:
        errors.append(f"{cat_path}: tiers={prices} != {EXPECTED_TIERS}")
    else:
        print(f"[OK] {cat_path}: all 12 harmonic tiers verified ({prices})")

# 2. Verify ebooks_manifest.json & SHA-256 hashes (books/ and public/ebooks/)
for m_path, base_dir, expected_prefix in [
    (root / "books/ebooks_manifest.json", root / "books", "/books/"),
    (root / "public/ebooks/ebooks_manifest.json", root / "public/ebooks", "/ebooks/"),
]:
    if not m_path.exists():
        errors.append(f"Missing manifest: {m_path}")
        continue
    manifest = json.loads(m_path.read_text(encoding="utf-8"))
    ebooks = manifest.get("ebooks", [])
    if len(ebooks) != 5:
        errors.append(f"{m_path}: expected 5 ebooks, found {len(ebooks)}")
    for e in ebooks:
        f = base_dir / e["file"]
        if not f.exists():
            errors.append(f"{m_path}: missing file {f}")
            continue
        digest = hashlib.sha256(f.read_bytes()).hexdigest()
        if digest != e["sha256"]:
            errors.append(f"{f}: sha256 mismatch ({digest} != {e['sha256']})")
        if f.stat().st_size != e["bytes"]:
            errors.append(f"{f}: size mismatch ({f.stat().st_size} != {e['bytes']})")
        if not e.get("url", "").startswith(expected_prefix):
            errors.append(f"{m_path}: url={e.get('url')} does not start with {expected_prefix}")
    print(f"[OK] {m_path}: all {len(ebooks)} ebook SHA-256 hashes & byte sizes match")

# 3. Verify index.html, public/index.html, thank-you-d9.html, public/thank-you-d9.html
class PageAuditor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.forms = []
        self.current_form = None
        self.local_refs = []
        self.external_scripts_or_links = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "form":
            self.current_form = {"action": d.get("action", ""), "inputs": {}}
            self.forms.append(self.current_form)
        elif tag == "input" and self.current_form is not None:
            name = d.get("name")
            if name:
                self.current_form["inputs"][name] = d.get("value", "")
        for attr in ("href", "src"):
            val = d.get(attr)
            if not val:
                continue
            if val.startswith(("http://", "https://")):
                if tag in ("script", "link", "iframe"):
                    self.external_scripts_or_links.append((tag, val))
            elif val.startswith(("#", "mailto:", "data:", "javascript:")):
                continue
            else:
                self.local_refs.append((tag, attr, val))

    def handle_endtag(self, tag):
        if tag == "form":
            self.current_form = None

for page_path, check_root in [
    (root / "index.html", root),
    (root / "thank-you-d9.html", root),
]:
    text = page_path.read_text(encoding="utf-8")
    low = text.lower()
    for bad in ("fluidmotion.com", "dwen", "tim doing", "timothy", "port waikato", "spotify", "googletagmanager", "google-analytics", "cdn.tailwindcss", "fonts.googleapis"):
        if bad in low:
            errors.append(f"{page_path}: forbidden string found: {bad!r}")

    auditor = PageAuditor()
    auditor.feed(text)

    if auditor.external_scripts_or_links:
        errors.append(f"{page_path}: unexpected external script/link/iframe: {auditor.external_scripts_or_links}")

    # Verify every local ref exists on disk
    missing_refs = []
    for tag, attr, val in auditor.local_refs:
        clean = val.split("#", 1)[0].split("?", 1)[0]
        if clean in ("", "./", "/"):
            continue
        rel = clean[1:] if clean.startswith("/") else clean[2:] if clean.startswith("./") else clean
        target = check_root / rel
        if not target.exists() and not (check_root / f"{rel}.html").exists():
            missing_refs.append(val)
    if missing_refs:
        errors.append(f"{page_path}: broken local refs: {sorted(set(missing_refs))}")
    else:
        print(f"[OK] {page_path}: {len(auditor.local_refs)} local refs verified, 0 broken")

    if page_path.name == "index.html":
        pp_forms = [f for f in auditor.forms if f["action"] == "https://www.paypal.com/cgi-bin/webscr"]
        if len(pp_forms) < 18:
            errors.append(f"{page_path}: expected >=18 PayPal forms (hero + holo + 12 tiers + 5 ebooks), found {len(pp_forms)}")
        tier_amounts = set()
        for f in pp_forms:
            inp = f["inputs"]
            if inp.get("business") != EXPECTED_EMAIL:
                errors.append(f"{page_path}: form business={inp.get('business')} != {EXPECTED_EMAIL}")
            if inp.get("currency_code") != "USD":
                errors.append(f"{page_path}: form currency_code={inp.get('currency_code')} != USD")
            if inp.get("return") != EXPECTED_RETURN:
                errors.append(f"{page_path}: form return={inp.get('return')} != {EXPECTED_RETURN}")
            if inp.get("cancel_return") != EXPECTED_CANCEL:
                errors.append(f"{page_path}: form cancel_return={inp.get('cancel_return')} != {EXPECTED_CANCEL}")
            if not inp.get("item_name") or not inp.get("item_number"):
                errors.append(f"{page_path}: form missing item_name or item_number: {inp}")
            if inp.get("item_number", "").startswith("D9-TIER-"):
                tier_amounts.add(int(float(inp.get("amount", "0"))))
        if sorted(tier_amounts) != EXPECTED_TIERS:
            errors.append(f"{page_path}: PayPal tier form amounts={sorted(tier_amounts)} != {EXPECTED_TIERS}")
        else:
            print(f"[OK] {page_path}: {len(pp_forms)} PayPal Business forms verified across all 12 tiers -> {EXPECTED_EMAIL}")

# 4. Verify root <-> public sync for index.html and thank-you-d9.html
for fname in ("index.html", "thank-you-d9.html"):
    a = (root / fname).read_bytes()
    b_path = root / "public" / fname
    if not b_path.exists() or b_path.read_bytes() != a:
        errors.append(f"Sync mismatch: {fname} vs public/{fname}")
    else:
        print(f"[OK] {fname} synced identically to public/{fname}")

if errors:
    print("\nFAILURES:")
    for err in errors:
        print(" -", err)
    sys.exit(1)

print("\nALL VERIFICATION CHECKS PASSED.")
PY
