#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Daily merge of user-submitted candidate lists (MantleDB paths `c-*`) into docs/data/global-pool.

For each submitted handle:
  * fetch live profile -> keep only: 200, verification.verified == True, not protected, not suspended
  * skip if the account (id) is already in the pool
  * append to a shard (creates part-NNN if full)
After processing, delete the `c-*` entry from MantleDB so it is not merged twice.
"""
import re
import json
import os
import sys
import time
import urllib.request
import urllib.error
import urllib.parse

BASE = "https://mantledb.sh"
NS = "fbh-siweimidu-26x12x26"
KEY = "55dea43244c94898fff2ceecc95a524874124d1315df5cb323b8341067414446"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
POOL_DIR = os.path.join(ROOT, "docs", "data", "global-pool")
MANIFEST = os.path.join(POOL_DIR, "manifest.json")
UA = {"Accept": "application/json", "User-Agent": "x-followback-hunter/1.3 (pool-merge)"}


def http(url, method="GET", body=None, headers=None, timeout=40):
    h = dict(UA)
    if headers:
        h.update(headers)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return r.status, (json.loads(raw) if raw.strip().startswith("{") or raw.strip().startswith("[") else raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw
    except Exception as e:
        return 0, {"error": str(e)[:120]}


def mantle_list():
    st, j = http(BASE + "/v2/list/" + NS, headers={"X-Mantle-Key": KEY})
    if st != 200 or not isinstance(j, dict):
        return []
    return [e for e in (j.get("entries") or []) if str(e.get("path", "")).startswith("c-")]


def backfill_ledger(handle):
    """Ensure a used handle exists in the ledger (u-<handle>) — every user who produced a list counts."""
    h = str(handle or '').strip().lstrip('@')
    if not h:
        return False
    key = re.sub(r'[^a-z0-9_]', '_', h.lower())[:48]
    path = 'u-' + key
    st, cur = http(BASE + '/v2/' + NS + '/' + path, headers={'X-Mantle-Key': KEY})
    if st == 200 and isinstance(cur, dict) and (cur.get('users') or []):
        return False
    u = fetch_user(h) or {}
    rec = {'users': [{'h': u.get('screen_name') or h,
                      'n': u.get('name') or h,
                      'a': u.get('avatar_url') or ('https://unavatar.io/x/' + h + '?fallback=false'),
                      'u': 1, 't': int(time.time() * 1000)}]}
    st2, _ = http(BASE + '/v2/' + NS + '/' + path, method='POST', body=rec,
                  headers={'X-Mantle-Key': KEY, 'Content-Type': 'application/json'})
    if st2 in (200, 201):
        http(BASE + '/v2/visibility/' + NS + '/' + path, method='PUT', body={'public_read': True},
             headers={'X-Mantle-Key': KEY, 'Content-Type': 'application/json'})
        print('backfilled ledger for submitter:', h)
        return True
    return False


def fetch_user(handle):
    st, j = http("https://api.fxtwitter.com/2/profile/" + urllib.parse.quote(handle))
    if st == 200 and isinstance(j, dict):
        u = j.get("user") or {}
        if u.get("id"):
            return u
    if "/" in handle or not handle:
        return None
    return None


def main():
    manifest = json.load(open(MANIFEST, encoding="utf-8"))
    shards = manifest.get("shards") or []
    files = [s["file"] if isinstance(s, dict) else s for s in shards]
    parts = []
    for f in files:
        fp = os.path.join(POOL_DIR, f)
        if os.path.exists(fp):
            parts.append([f, json.load(open(fp, encoding="utf-8"))])
    if not parts:
        print("no pool shards"); return 0

    seen_ids = set()
    seen_names = set()
    for _, part in parts:
        for u in part.get("users") or []:
            if u.get("id"): seen_ids.add(str(u["id"]))
            if u.get("screen_name"): seen_names.add(str(u["screen_name"]).lower())

    entries = mantle_list()
    print("submission entries:", len(entries))
    added = 0
    checked = 0
    rejected = {"frozen": 0, "unverified": 0, "protected": 0, "unknown": 0, "dup": 0}
    handled = 0

    for e in entries:
        path = e["path"]
        st, j = http(BASE + "/v2/" + NS + "/" + path, headers={"X-Mantle-Key": KEY})
        if st != 200 or not isinstance(j, dict):
            continue
        handles = j.get("handles") or []
        if isinstance(handles, str):
            handles = [handles]
        ok_entry = True
        for raw in handles[:500]:
            h = str(raw or "").strip().lstrip("@")
            if not h:
                continue
            if h.lower() in seen_names:
                rejected["dup"] += 1
                continue
            checked += 1
            u = fetch_user(h)
            if not u:
                rejected["unknown"] += 1
                continue
            uid = str(u.get("id"))
            if uid in seen_ids:
                rejected["dup"] += 1
                continue
            if u.get("suspended") is True:
                rejected["frozen"] += 1
                continue
            ver = u.get("verification") or {}
            if ver.get("verified") is not True:
                rejected["unverified"] += 1
                continue
            if u.get("protected") is True:
                rejected["protected"] += 1
                continue
            rec = {
                "id": uid,
                "screen_name": u.get("screen_name") or h,
                "name": u.get("name") or "",
                "description": u.get("description") or "",
                "location": u.get("location") or "",
                "followers": u.get("followers") or 0,
                "following": u.get("following") or 0,
                "statuses": u.get("statuses") or 0,
                "likes": u.get("likes") or 0,
                "media_count": u.get("media_count") or 0,
                "joined": u.get("joined") or "",
                "verification": {"verified": True, "type": ver.get("type") or ""},
                "protected": False,
                "score": 100.0,
            }
            # append to last shard (or new one when full)
            shard_size = int(manifest.get("shardSize") or 10000)
            if len(parts[-1][1].get("users") or []) >= shard_size:
                idx = len(parts)
                parts.append(["part-%03d.json" % idx, {"region": "all", "count": 0, "users": []}])
            parts[-1][1].setdefault("users", []).append(rec)
            parts[-1][1]["count"] = len(parts[-1][1]["users"])
            seen_ids.add(uid); seen_names.add(rec["screen_name"].lower())
            added += 1
        try:
            by = str(j.get("by") or "").strip().lstrip("@")
            if by:
                backfill_ledger(by)
        except Exception as e:
            print("backfill failed:", str(e)[:80])
        # delete processed submission entry
        st2, _ = http(BASE + "/v2/" + NS + "/" + path, method="DELETE", headers={"X-Mantle-Key": KEY})
        if st2 in (200, 204):
            handled += 1
        else:
            ok_entry = False

    # write shards + manifest
    for fname, part in parts:
        json.dump(part, open(os.path.join(POOL_DIR, fname), "w", encoding="utf-8"), ensure_ascii=False)
    files = [f for f, _ in parts]
    counts = [len(p.get("users") or []) for _, p in parts]
    manifest["shards"] = [{"file": f, "count": c} for f, c in zip(files, counts)]
    manifest["count"] = sum(counts)
    manifest["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False)

    print(json.dumps({"submissions": len(entries), "handled": handled, "checked": checked,
                      "added": added, "rejected": rejected, "poolNow": manifest["count"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
