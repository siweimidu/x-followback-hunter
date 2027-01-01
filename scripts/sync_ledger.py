#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sync the public account ledger from MantleDB into the GitHub repository.

The website appends records to MantleDB (namespace fbh-siweimidu-26x12x26,
chunks ledger-0, ledger-1, ...; every entry is public_read). This script is
run by .github/workflows/sync-ledger.yml every 15 minutes and writes the
merged, sorted snapshot to data/used-accounts.json + docs/data/used-accounts.json.
"""
import json
import os
import re
import sys
import time
import urllib.request

BASE = "https://mantledb.sh"
NS = "fbh-siweimidu-26x12x26"


def fetch_json(url):
    last = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "fbh-ledger-sync/1.0", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            last = e
            time.sleep(1.5 * (attempt + 1))
    raise last


def patch_inline_seed(doc):
    """Keep the inline first-paint seed in docs/index.html in lockstep with the snapshot."""
    path = os.path.join("docs", "index.html")
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as f:
        html = f.read()
    seed = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    tag = '<script id="ledgerSeed" type="application/json">' + seed + "</script>"
    if '<script id="ledgerSeed"' in html:
        html2 = re.sub(r'<script id="ledgerSeed" type="application/json">.*?</script>', lambda m: tag, html, count=1, flags=re.S)
    else:
        marker = '<script src="assets/dash-i18n.js'
        if marker not in html:
            return
        html2 = html.replace(marker, tag + "\n" + marker, 1)
    if html2 != html:
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(html2)


def main():
    listing = fetch_json(f"{BASE}/v2/list/{NS}")
    all_entries = listing.get("entries") or []
    entries = [e for e in all_entries if str(e.get("path", "")).startswith("ledger-")]
    per_user = [e for e in all_entries if str(e.get("path", "")).startswith("u-")]
    entries.sort(key=lambda e: int(str(e.get("path", "ledger-0")).split("-")[1] or 0))
    if not entries:
        print("no ledger entries; leaving snapshot untouched")
        return 0
    users = {}
    for e in entries:
        payload = fetch_json(f"{BASE}/v2/{NS}/{e['path']}")
        for raw in payload.get("users") or []:
            handle = str(raw.get("h") or raw.get("handle") or "").strip().lstrip("@")
            if not handle:
                continue
            key = handle.lower()
            rec = {
                "handle": handle,
                "name": raw.get("n") or raw.get("name") or handle,
                "avatar": raw.get("a") or raw.get("avatar") or f"https://unavatar.io/x/{handle}?fallback=false",
                "uses": int(raw.get("u") if raw.get("u") is not None else raw.get("uses") or 0),
                "lastUsed": int(raw.get("t") if raw.get("t") is not None else raw.get("lastUsed") or 0),
            }
            old = users.get(key)
            if not old:
                users[key] = rec
            else:
                if rec["uses"] > old["uses"]:
                    old["uses"] = rec["uses"]
                if rec["lastUsed"] >= old["lastUsed"]:
                    old["lastUsed"] = rec["lastUsed"]
                    old["name"] = rec["name"]
                    old["avatar"] = rec["avatar"]
    # per-account records written by the browser (one path per handle) — merge with max(), never reset
    for e in per_user:
        try:
            payload = fetch_json(f"{BASE}/v2/{NS}/{e['path']}")
        except Exception:
            continue
        for raw in payload.get("users") or []:
            handle = str(raw.get("h") or raw.get("handle") or "").strip().lstrip("@")
            if not handle:
                continue
            key = handle.lower()
            rec = {
                "handle": handle,
                "name": raw.get("n") or raw.get("name") or handle,
                "avatar": raw.get("a") or raw.get("avatar") or f"https://unavatar.io/x/{handle}?fallback=false",
                "uses": int(raw.get("u") if raw.get("u") is not None else raw.get("uses") or 0),
                "lastUsed": int(raw.get("t") if raw.get("t") is not None else raw.get("lastUsed") or 0),
            }
            old = users.get(key)
            if not old:
                users[key] = rec
            else:
                if rec["uses"] > old["uses"]:
                    old["uses"] = rec["uses"]
                if rec["lastUsed"] >= old["lastUsed"]:
                    old["lastUsed"] = rec["lastUsed"]
                    old["name"] = rec["name"]
                    old["avatar"] = rec["avatar"]

    ordered = sorted(users.values(), key=lambda u: (-u["uses"], -u["lastUsed"], u["handle"].lower()))
    total = sum(u["uses"] for u in ordered)
    doc = {
        "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "totalRuns": total,
        "userCount": len(ordered),
        "users": ordered,
    }
    text = json.dumps(doc, ensure_ascii=False, indent=2) + "\n"
    os.makedirs("data", exist_ok=True)
    os.makedirs(os.path.join("docs", "data"), exist_ok=True)
    for path in (os.path.join("data", "used-accounts.json"), os.path.join("docs", "data", "used-accounts.json")):
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
    patch_inline_seed(doc)
    print(f"synced {len(ordered)} accounts, {total} runs from {len(entries)} chunks")
    return 0


if __name__ == "__main__":
    sys.exit(main())
