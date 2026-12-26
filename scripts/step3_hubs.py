# -*- coding: utf-8 -*-
"""step3_hubs.py — crawl the following lists of hub accounts (the candidate pool).

    python scripts/step3_hubs.py --config config.json [--limit 20] [--kinds following,followers]

Each hub contributes up to max_pages*50 users (160 pages -> 8,000). Hubs overlap
heavily, so de-duplication is done later by numeric id.
"""
import argparse
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from crawl import crawl_list
import fx


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--limit", type=int, default=0, help="how many hubs (default: config hub_limit)")
    ap.add_argument("--kinds", default="following", help="following and/or followers")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    raw = common.ensure_dir(cfg["raw_dir"])
    hubs_fp = os.path.join(os.path.dirname(raw.rstrip("/\\")) or ".", "hubs.json")
    if not os.path.exists(hubs_fp):
        sys.exit("找不到 %s，先跑 step2_hubs.py" % hubs_fp)
    hubs = json.load(open(hubs_fp, encoding="utf-8-sig"))
    limit = args.limit or int(cfg.get("hub_limit", 20))
    target_n = int(cfg.get("target_n", 0) or 0)
    if not args.limit and target_n > 0:
        # one hub yields ~500–600 qualified accounts; scale up only when the target needs it
        need = min(len(hubs), max(1, -(-target_n // 400)))
        if need > limit:
            print("目标 %d 条 -> hub_limit 自动从 %d 提高到 %d" % (target_n, limit, need))
            limit = need
    sel = hubs[:limit]
    kinds = [k.strip() for k in args.kinds.split(",") if k.strip()]

    client = fx.client_from_cfg(cfg)
    workers = max(1, min(int(cfg.get("concurrency", 6)), len(sel) * len(kinds)))

    def job(hub, kind):
        fp = os.path.join(raw, "hub_%s_%s.jsonl" % (hub["screen_name"], kind))
        n, pages = crawl_list(client, hub["id"], kind, fp, count=50,
                              max_pages=cfg.get("hub_max_pages", 160), log=None)
        return hub["screen_name"], kind, n, pages

    import time
    t0 = time.time()
    done = 0
    total = len(sel) * len(kinds)
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(job, h, k) for h in sel for k in kinds]
        for fu in as_completed(futs):
            try:
                sn, kind, n, pages = fu.result()
            except Exception as e:
                sn, kind, n, pages = "?", "?", 0, "ERR:%s" % e
            done += 1
            print("[%d/%d] @%s %s -> %s users / %s pages  (%.0fs)" %
                  (done, total, sn, kind, n, pages, time.time() - t0), flush=True)

    pool = common.load_pool(raw, exclude_names={"%s_following.jsonl" % cfg["me_handle"]})
    print("去重后候选池：%d 人" % len(pool))
    print("下一步：python scripts/step4_build.py --config", args.config)


if __name__ == "__main__":
    main()
