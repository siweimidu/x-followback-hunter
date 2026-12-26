# -*- coding: utf-8 -*-
"""step1_me.py — dump your own following + followers (exclusion table + mutual list).

    python scripts/step1_me.py --config config.json
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
from crawl import crawl_list
import fx


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--force", action="store_true", help="ignore saved cursor and start over")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    handle = cfg["me_handle"]
    if handle in ("", "YOUR_HANDLE"):
        sys.exit("config.json 里先把 me_handle 改成你自己的 X 用户名（不带 @）")

    raw = common.ensure_dir(cfg["raw_dir"])
    client = fx.client_from_cfg(cfg)
    me_id = cfg.get("me_id") or ""
    if not me_id:
        me_id, err = client.resolve_id(handle)
        if not me_id:
            print("按用户名查不到数字 id（%s）。改用用户名直接抓，能抓到就继续。" % err)
            me_id = handle
    print("me: @%s  id=%s" % (handle, me_id))

    for kind in ("following", "followers"):
        fp = os.path.join(raw, "%s_%s.jsonl" % (handle, kind))
        if args.force:
            for p in (fp, fp + ".state.json"):
                if os.path.exists(p):
                    os.remove(p)
        try:
            n, pages = crawl_list(client, me_id, kind, fp, count=50,
                                  max_pages=cfg.get("me_max_pages", 250),
                                  log=lambda m: print(m, flush=True))
        except Exception as e:
            n, pages = 0, 0
            print("  %s 抓取失败：%s" % (kind, e))
        print("%s: %s users / %s pages" % (kind, n, pages))
        if n == 0:
            print("  这条读不到（常见于私密账号 / 接口 404）。两种做法：")
            print("    ① config.json 的 me_id 填上你的数字 id 后再跑一次；")
            print("    ② 用 X 的数据导出：设置 → 你的账号 → 下载数据存档，解压后跑")
            print("       python scripts/step0_import.py --config %s --kind %s path/to/%s.js"
                  % (args.config, kind, "following" if kind == "following" else "follower"))

    print("写入", raw)
    print("下一步：python scripts/step2_hubs.py --config", args.config)


if __name__ == "__main__":
    main()
