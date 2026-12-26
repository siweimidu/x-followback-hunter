# -*- coding: utf-8 -*-
"""step2_hubs.py — find mutual-follow hub accounts inside your own following list.

A hub = verified + Chinese + bio mentions 互关/回关/互fo/follow back + follows many.
Their following lists are where follow-back-minded Chinese blue-V accounts cluster.

    python scripts/step2_hubs.py --config config.json
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    raw = cfg["raw_dir"]
    fp = os.path.join(raw, "%s_following.jsonl" % cfg["me_handle"])
    following = common.load_jsonl(fp)
    if not following:
        sys.exit("找不到 %s，先跑 step1_me.py" % fp)

    hubs = []
    for u in following.values():
        if not common.is_verified(u):
            continue
        if u.get("protected"):
            continue
        blob = (u.get("name") or "") + " " + (u.get("description") or "")
        if not common.MUTUAL_KW.search(blob):
            continue
        if not common.zh_ok(u):
            continue
        if (u.get("following") or 0) < cfg.get("hub_min_following", 500):
            continue
        hubs.append({
            "id": u["id"], "screen_name": u["screen_name"], "name": u.get("name"),
            "followers": u.get("followers") or 0, "following": u.get("following") or 0,
            "desc": (u.get("description") or "").replace("\n", " ")[:120],
        })

    hubs.sort(key=lambda h: -h["following"])
    out = os.path.join(os.path.dirname(raw.rstrip("/\\")) or ".", "hubs.json")
    common.dump_json(out, hubs)
    print("hubs: %d 个 -> %s" % (len(hubs), out))
    for i, h in enumerate(hubs[:30], 1):
        print("%2d @%-20s G=%-7s F=%-7s %s" % (i, h["screen_name"], h["following"], h["followers"], h["desc"][:60]))
    print("下一步：python scripts/step3_hubs.py --config", args.config, "--limit",
          cfg.get("hub_limit", 20))


if __name__ == "__main__":
    main()
