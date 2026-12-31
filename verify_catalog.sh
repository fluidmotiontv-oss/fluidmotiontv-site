#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "=== Fluid Motion TV Catalog, Checkout & Integrity Verification ==="

python3 - <<'PY'
import hashlib, json, os, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

root = Path(".")
errors = []

EXPECTED_TIERS = [3, 9, 18, 27, 54, 270, 540, 810, 1800, 2700, 5400]
ALLOWED_TIER_SET = set(EXPECTED_TIERS)
EXPECTED_EMAIL = "fluidmotion.tv@gmail.com"
EXPECTED_RETURN = "https://fluidmotiontv.site/thank-you-d9.html"
EXPECTED_CANCEL = "https://fluidmotiontv.site/"

FORBIDDEN_SUBSTRINGS = (
    "/data/data/com.termux",
    "fluidmotion.com",
    "dwen",
    "tim doing",
    "timothy",
    "port waikato",
    "port_waikato",
    "port-waikato",
    "spotify",
    "googletagmanager",
    "google-analytics",
    "cdn.tailwindcss",
    "fonts.googleapis",
)

RAW_CODE_CATEGORY_TERMS = (
    "raw script",
    "automation script",
    "source code",
    "backend script",
    "shell script",
    "raw_script",
    "raw_code",
    "automation_script",
    "source_code",
)

RAW_CODE_EXTENSIONS = (".sh", ".py", ".cjs", ".mjs", ".ts", ".env", ".pem", ".key")
EMAIL_RE = re.compile(r"\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b")

# 1. Verify all 4 products_catalog.json copies (schema, prices, raw code guard, SHA-256 identity)
CATALOG_PATHS = [
    root / "products_catalog.json",
    root / "public/products_catalog.json",
    root / "data/products_catalog.json",
    root / "public/data/products_catalog.json",
]

catalog_digests = {}
for cat_path in CATALOG_PATHS:
    if not cat_path.exists():
        errors.append(f"Missing catalog: {cat_path}")
        continue
    raw_bytes = cat_path.read_bytes()
    raw_text = raw_bytes.decode("utf-8")
    low_text = raw_text.lower()
    catalog_digests[str(cat_path)] = hashlib.sha256(raw_bytes).hexdigest()

    for bad in FORBIDDEN_SUBSTRINGS:
        if bad in low_text:
            errors.append(f"{cat_path}: forbidden string found: {bad!r}")

    for email in set(EMAIL_RE.findall(raw_text)):
        if email.lower() != EXPECTED_EMAIL:
            errors.append(f"{cat_path}: non-canonical email found: {email!r}")

    data = json.loads(raw_text)
    if data.get("paypal_business") != EXPECTED_EMAIL:
        errors.append(f"{cat_path}: paypal_business={data.get('paypal_business')} != {EXPECTED_EMAIL}")
    if data.get("currency") != "USD":
        errors.append(f"{cat_path}: currency={data.get('currency')} != USD")

    prices = [int(t["price"]) for t in data.get("tiers", [])]
    if prices != EXPECTED_TIERS:
        errors.append(f"{cat_path}: tiers={prices} != {EXPECTED_TIERS}")

    collections = data.get("collections", [])
    if not collections:
        errors.append(f"{cat_path}: missing collections array")

    ebook_54_found = False
    for entry in collections:
        sku = entry.get("sku", "<missing>")
        p_usd = entry.get("price_usd")
        p_cents = entry.get("price_cents")
        if p_usd not in ALLOWED_TIER_SET:
            errors.append(f"{cat_path}: SKU {sku} has non-harmonic price_usd={p_usd!r}")
        if p_cents != int(p_usd or 0) * 100:
            errors.append(f"{cat_path}: SKU {sku} price_cents={p_cents!r} != {p_usd}*100")

        cat_val = str(entry.get("category", "")).lower()
        for bad_cat in RAW_CODE_CATEGORY_TERMS:
            if bad_cat in cat_val:
                errors.append(f"{cat_path}: SKU {sku} exposes raw code/script category {entry.get('category')!r}")

        deliv = entry.get("deliverable")
        if deliv and str(deliv).lower().endswith(RAW_CODE_EXTENSIONS):
            errors.append(f"{cat_path}: SKU {sku} exposes raw script deliverable {deliv!r}")

        if sku == "aetheria-ebook-54-slot":
            ebook_54_found = True
            if entry.get("status") not in ("for_sale", "LOCKED"):
                errors.append(f"{cat_path}: $54 eBook slot status must be for_sale or LOCKED, got {entry.get('status')!r}")
            if entry.get("title") != "The 54-Minute Hour":
                errors.append(f"{cat_path}: $54 eBook slot title must be 'The 54-Minute Hour', got {entry.get('title')!r}")

    for prod in data.get("products", []):
        cat_val = str(prod.get("category", "")).lower()
        for bad_cat in RAW_CODE_CATEGORY_TERMS:
            if bad_cat in cat_val:
                errors.append(f"{cat_path}: product {prod.get('id')} exposes raw code/script category {prod.get('category')!r}")
        fp = str(prod.get("file_path", "")).lower()
        if fp.endswith(RAW_CODE_EXTENSIONS):
            errors.append(f"{cat_path}: product {prod.get('id')} exposes raw script file_path {fp!r}")

    if not ebook_54_found:
        errors.append(f"{cat_path}: missing aetheria-ebook-54-slot (TBD_BY_CREATOR)")

if len(catalog_digests) == 4:
    unique_digests = set(catalog_digests.values())
    if len(unique_digests) != 1:
        errors.append(f"products_catalog.json sha256sum mismatch across 4 copies: {catalog_digests}")
    else:
        digest_val = next(iter(unique_digests))
        print(f"[OK] All 4 products_catalog.json copies match sha256={digest_val} ({len(EXPECTED_TIERS)} tiers + {len(collections)} collection SKUs)")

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

# 3. Audit storefront HTML pages
class PageAuditor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.forms = []
        self.current_form = None
        self.local_refs = []
        self.external_scripts_or_links = []
        self.paypal_links = []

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
            if "paypal.com/cgi-bin/webscr" in val:
                self.paypal_links.append(val)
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

AUDITED_PAGES = [
    root / "index.html",
    root / "thank-you-d9.html",
    root / "xmas-drop.html",
    root / "aetheria.html",
    root / "xmas-packs.html",
    root / "deniro9.html",
]

for page_path in AUDITED_PAGES:
    if not page_path.exists():
        errors.append(f"Missing audited page: {page_path}")
        continue

    text = page_path.read_text(encoding="utf-8")
    low = text.lower()

    for bad in FORBIDDEN_SUBSTRINGS:
        if bad in low:
            errors.append(f"{page_path}: forbidden string found: {bad!r}")

    for email in set(EMAIL_RE.findall(text)):
        if email.lower() != EXPECTED_EMAIL:
            errors.append(f"{page_path}: non-canonical checkout/contact email found: {email!r}")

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
        target = root / rel
        if not target.exists() and not (root / f"{rel}.html").exists():
            missing_refs.append(val)
    if missing_refs:
        errors.append(f"{page_path}: broken local refs: {sorted(set(missing_refs))}")

    # Validate every PayPal <form> on any audited page
    pp_forms = [f for f in auditor.forms if f["action"] == "https://www.paypal.com/cgi-bin/webscr"]
    for f in pp_forms:
        inp = f["inputs"]
        if inp.get("business") != EXPECTED_EMAIL:
            errors.append(f"{page_path}: form business={inp.get('business')!r} != {EXPECTED_EMAIL!r}")
        if inp.get("currency_code") != "USD":
            errors.append(f"{page_path}: form currency_code={inp.get('currency_code')!r} != 'USD'")
        amt_raw = inp.get("amount", "")
        if amt_raw:
            try:
                amt_val = float(amt_raw)
                if not amt_val.is_integer() or int(amt_val) not in ALLOWED_TIER_SET:
                    errors.append(f"{page_path}: form amount={amt_raw!r} outside harmonic tiers")
            except ValueError:
                errors.append(f"{page_path}: non-numeric form amount={amt_raw!r}")

    # Validate every PayPal <a href="...paypal.com/cgi-bin/webscr?..."> link
    for link in auditor.paypal_links:
        qs = parse_qs(urlparse(link).query)
        biz = unquote(qs.get("business", [""])[0])
        if biz and biz.lower() != EXPECTED_EMAIL:
            errors.append(f"{page_path}: PayPal link business={biz!r} != {EXPECTED_EMAIL!r}")
        amt_list = qs.get("amount", [])
        if amt_list:
            try:
                amt_val = float(amt_list[0])
                if not amt_val.is_integer() or int(amt_val) not in ALLOWED_TIER_SET:
                    errors.append(f"{page_path}: PayPal link amount={amt_list[0]!r} outside harmonic tiers")
            except ValueError:
                errors.append(f"{page_path}: non-numeric PayPal link amount={amt_list[0]!r}")

    # Validate inline JS price: <number> entries inside audited catalog pages (xmas-packs.html, aetheria.html)
    if page_path.name in ("xmas-packs.html", "aetheria.html"):
        for m in re.finditer(r"\bprice\s*:\s*(\d+(?:\.\d+)?)\b", text):
            val = float(m.group(1))
            if not val.is_integer() or int(val) not in ALLOWED_TIER_SET:
                errors.append(f"{page_path}: inline JS price={m.group(1)!r} outside harmonic tiers")

    # Validate TIERS array in deniro9.html
    if page_path.name == "deniro9.html":
        if "12 harmonic usd tiers" in low:
            errors.append(f"{page_path}: stale '12 Harmonic USD Tiers' header found")
        tm = re.search(r"const\s+TIERS\s*=\s*\[([^\]]+)\]", text)
        if not tm:
            errors.append(f"{page_path}: missing const TIERS array")
        else:
            parsed_tiers = [int(x.strip()) for x in tm.group(1).split(",") if x.strip()]
            if parsed_tiers != EXPECTED_TIERS:
                errors.append(f"{page_path}: TIERS={parsed_tiers} != {EXPECTED_TIERS}")

    if page_path.name == "index.html":
        if len(pp_forms) < 18:
            errors.append(f"{page_path}: expected >=18 PayPal forms (hero + holo + 11 tiers + 5 ebooks), found {len(pp_forms)}")
        tier_amounts = set()
        for f in pp_forms:
            inp = f["inputs"]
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

    print(f"[OK] {page_path}: {len(auditor.local_refs)} local refs, {len(pp_forms)} PayPal forms, 0 policy violations")

# 4. Verify root <-> public sync for key storefront pages
for fname in ("index.html", "thank-you-d9.html", "xmas-drop.html", "deniro9.html"):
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
