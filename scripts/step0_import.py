# -*- coding: utf-8 -*-
"""step0_import.py — build the following/followers table from your OWN export.

Use this when the public API cannot read your account (private account, 404,
or you simply prefer an offline path). It never touches a browser, cookies or
passwords.

Supported inputs
  1. X data export: `following.js` / `follower.js`
     (starts with `window.YTD.following.part0 = [...]`)
  2. plain text: one handle per line, `@` optional
  3. CSV: first column, or a column named handle / screen_name / username

Usage
  python scripts/step0_import.py --config config.json --kind following data/following.js
  python scripts/step0_import.py --config config.json --kind followers data/follower.js
  python scripts/step0_import.py --config config.json --kind following my_handles.txt
"""
import argparse
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

HANDLE_RE = re.compile(r"^@?([A-Za-z0-9_]{1,15})$")
URL_RE = re.compile(r"(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})")


def parse_x_export(text):
    """window.YTD.following.part0 = [{"following":{"accountId":"12","userLink":"https://x.com/jack"}}]"""
    i = text.find("[")
    if i == -1:
        return []
    data = json.loads(text[i:])
    out = []
    for item in data:
        node = item.get("following") or item.get("follower") or item
        uid = str(node.get("accountId") or node.get("id") or "")
        link = node.get("userLink") or node.get("url") or ""
        m = URL_RE.search(link)
        sn = node.get("screenName") or node.get("screen_name") or (m.group(1) if m else "")
        if sn:
            out.append({"id": uid, "screen_name": sn})
    return out


def parse_plain(text):
    out = []
    for raw in text.splitlines():
        line = raw.strip().strip(",").strip()
        if not line:
            continue
        m = URL_RE.search(line)
        if m:
            out.append({"id": "", "screen_name": m.group(1)})
            continue
        m = HANDLE_RE.match(line)
        if m:
            out.append({"id": "", "screen_name": m.group(1)})
    return out


def parse_csv(path):
    out = []
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = [x.lower() for x in (reader.fieldnames or [])]
        key = None
        for cand in ("handle", "screen_name", "username", "user", "账号", "用户名"):
            if cand in fields:
                key = reader.fieldnames[fields.index(cand)]
                break
        for row in reader:
            val = row.get(key) if key else list(row.values())[0] if row else ""
            val = (val or "").strip()
            m = URL_RE.search(val) or HANDLE_RE.match(val)
            if m:
                out.append({"id": "", "screen_name": m.group(1)})
    return out


def parse_file(path):
    if path.lower().endswith(".csv"):
        return parse_csv(path)
    text = open(path, encoding="utf-8-sig", errors="replace").read()
    if "window.YTD" in text[:200]:
        return parse_x_export(text)
    return parse_plain(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--kind", choices=["following", "followers"], default="following")
    ap.add_argument("paths", nargs="+", help="following.js / follower.js / .txt / .csv")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    raw = common.ensure_dir(cfg["raw_dir"])

    rows, seen = [], set()
    for p in args.paths:
        if not os.path.exists(p):
            sys.exit("找不到文件：" + p)
        got = parse_file(p)
        print("%-50s %6d 条" % (os.path.basename(p), len(got)))
        for r in got:
            key = r["screen_name"].lower()
            if key in seen:
                continue
            seen.add(key)
            rows.append(r)

    out = os.path.join(raw, "%s_%s.jsonl" % (cfg["me_handle"], args.kind))
    with open(out, "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print("写入 %s：%d 条（去重后）" % (out, len(rows)))
    print("下一步：Python 直接跑 step2_hubs.py；若这份清单里没有 id，也可以正常继续 —— 排除是按 handle 匹配的。")


if __name__ == "__main__":
    main()
