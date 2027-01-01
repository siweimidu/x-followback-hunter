#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Daily pool cleaner: verify accounts in docs/data/global-pool and drop the dead / non-blue-V ones.

Rules (only definitive results drop an account):
  * HTTP 404/410            -> removed (frozen / deleted)
  * HTTP 200 and verification.verified != True -> removed (not a blue check any more)
  * HTTP 200 and protected == True             -> removed (private)
  * HTTP 403/429/5xx/network -> KEPT (transient; retried next day)
Incremental: a cursor file rotates through the pool so each run checks a bounded slice
(POOL_VERIFY_LIMIT, default 5000). When the cursor reaches the end it wraps to 0.
"""
import json
import os
import sys
import time
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
POOL_DIR = os.path.join(ROOT, "docs", "data", "global-pool")
MANIFEST = os.path.join(POOL_DIR, "manifest.json")
CURSOR = os.path.join(POOL_DIR, "verify-cursor.json")
LIMIT = int(os.environ.get("POOL_VERIFY_LIMIT", "5000"))
THREADS = int(os.environ.get("POOL_VERIFY_THREADS", "16"))
UA = {"Accept": "application/json", "User-Agent": "x-followback-hunter/1.3 (pool-cleaner)"}


def http_get_json(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode("utf-8", "replace"))
        except Exception:
            body = {}
        return e.code, body
    except Exception as e:
        return 0, {"error": str(e)[:120]}


def check(user):
    """returns ('keep'|'drop'|'unknown', reason, updated_verification)"""
    uid = str(user.get("id") or "")
    sn = str(user.get("screen_name") or "")
    if not uid and not sn:
        return "drop", "no-id", None
    path = ("/2/profile/id:" + uid) if uid else ("/2/profile/" + sn)
    st, body = http_get_json("https://api.fxtwitter.com" + path)
    if st in (404, 410):
        return "drop", "http-%d" % st, None
    if st != 200:
        return "unknown", "http-%d" % st, None
    u = body.get("user") or {}
    if not u.get("id"):
        return "drop", "no-user", None
    if u.get("suspended") is True:
        return "drop", "suspended", None
    ver = u.get("verification") or {}
    if ver.get("verified") is not True:
        return "drop", "not-verified", None
    if u.get("protected") is True:
        return "drop", "protected", None
    return "keep", "ok", {
        "followers": u.get("followers", user.get("followers")),
        "following": u.get("following", user.get("following")),
        "description": u.get("description", user.get("description", "")),
        "name": u.get("name", user.get("name", "")),
        "verification": {"verified": True, "type": ver.get("type") or ""},
    }


def main():
    manifest = json.load(open(MANIFEST, encoding="utf-8"))
    shards = manifest.get("shards") or []
    files = [s["file"] if isinstance(s, dict) else s for s in shards]
    parts = []
    for f in files:
        p = os.path.join(POOL_DIR, f)
        if os.path.exists(p):
            parts.append((f, json.load(open(p, encoding="utf-8"))))

    total = sum(len(p.get("users") or []) for _, p in parts)
    cursor = 0
    if os.path.exists(CURSOR):
        try:
            cursor = int(json.load(open(CURSOR, encoding="utf-8")).get("index", 0))
        except Exception:
            cursor = 0
    cursor %= max(1, total)
    end = min(total, cursor + LIMIT)
    print(f"verifying pool indices {cursor}..{end-1} of {total}")

    idx = 0
    done = 0
    dropped = 0
    kept = 0
    unknown = 0
    reasons = {}
    jobs = []  # (part_index, user_index, user)
    for pi, (fname, part) in enumerate(parts):
        for ui, u in enumerate(part.get("users") or []):
            if cursor <= idx < end:
                jobs.append((pi, ui, u))
            idx += 1

    results = {}
    with ThreadPoolExecutor(max_workers=THREADS) as ex:
        futs = {ex.submit(check, u): (pi, ui, u) for (pi, ui, u) in jobs}
        for fut in futs:
            pi, ui, u = futs[fut]
            try:
                verdict, reason, upd = fut.result()
            except Exception as e:
                verdict, reason, upd = "unknown", "err", None
            results[(pi, ui)] = (verdict, reason, upd)
            reasons[reason] = reasons.get(reason, 0) + 1
            done += 1

    for pi, (fname, part) in enumerate(parts):
        new_users = []
        for ui, u in enumerate(part.get("users") or []):
            r = results.get((pi, ui))
            if r is None:
                new_users.append(u); continue
            verdict, reason, upd = r
            if verdict == "drop":
                dropped += 1; continue
            if verdict == "unknown":
                unknown += 1; new_users.append(u); continue
            kept += 1
            if upd:
                u.update(upd)
            new_users.append(u)
        part["users"] = new_users
        part["count"] = len(new_users)
        json.dump(part, open(os.path.join(POOL_DIR, fname), "w", encoding="utf-8"), ensure_ascii=False)

    new_manifest = dict(manifest)
    new_manifest["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    existing = [f for f in files if os.path.exists(os.path.join(POOL_DIR, f))]
    counts = [len(json.load(open(os.path.join(POOL_DIR, f), encoding="utf-8")).get("users") or []) for f in existing]
    new_manifest["shards"] = [{"file": f, "count": c} for f, c in zip(existing, counts)]
    new_manifest["count"] = sum(counts)
    json.dump(new_manifest, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False)

    json.dump({"index": end % max(1, total), "updatedAt": new_manifest["updatedAt"]}, open(CURSOR, "w", encoding="utf-8"))

    print(json.dumps({"checked": done, "dropped": dropped, "kept": kept, "unknown": unknown,
                      "reasons": reasons, "poolNow": new_manifest["count"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
