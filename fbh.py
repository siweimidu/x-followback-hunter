#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""fbh.py — the one-word entry point. No LLM, no token, no API key.

    fbh LogicalMatrix            # or @LogicalMatrix / x.com/LogicalMatrix / numeric id
    python fbh.py LogicalMatrix

Flow: config → doctor → crawl your following/followers → find mutual-follow hubs →
crawl hubs → filter + score → pick top 2000 → CSV + Claude-light HTML dashboard → verify.
"""
import argparse
import json
import os
import subprocess
import sys
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))


def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="fbh",
        description="X 回关型蓝V名单：只给一个账号（例 @LogicalMatrix），一键生成 HTML 看板 + CSV。")
    ap.add_argument("handle_pos", nargs="?", help="@LogicalMatrix / LogicalMatrix / x.com/LogicalMatrix / 数字ID")
    ap.add_argument("count_pos", nargs="?", type=int, help="要多少条：500 / 1000 / 3000（默认 2000）")
    ap.add_argument("--handle", "-H", dest="handle", default="", help="同位置参数")
    ap.add_argument("--target", "--count", "-n", dest="target", type=int, default=0, help="要多少条；默认 2000")
    ap.add_argument("--proxy", default=None, help="代理，如 http://127.0.0.1:7897")
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--steps", default="1,2,3,4,5,7", help="默认 1,2,3,4,5,7；只重出表用 4,5；6=可选 Word")
    ap.add_argument("--skip-doctor", action="store_true")
    ap.add_argument("--no-open", action="store_true", help="跑完不自动打开看板")
    args = ap.parse_args(argv)

    pos = (args.handle_pos or "").strip()
    count = args.target or args.count_pos or 0
    if not count and args.handle and pos.isdigit():
        count = int(pos)
        pos = ""
    if args.target and int(args.target) < 1:
        ap.error("数量必须是正整数，例如 500 / 1000 / 3000")
    if args.count_pos is not None and int(args.count_pos) < 1:
        ap.error("数量必须是正整数，例如 500 / 1000 / 3000")
    handle = (args.handle or pos).strip()
    os.chdir(HERE)

    cmd = [sys.executable, os.path.join("scripts", "run_all.py"), "--config", args.config]
    if handle:
        cmd += ["--handle", handle]
    if count:
        cmd += ["--target", str(count)]
    if args.proxy is not None:
        cmd += ["--proxy", args.proxy]
    if args.steps:
        cmd += ["--steps", args.steps]
    if args.skip_doctor:
        cmd += ["--skip-doctor"]

    rc = subprocess.call(cmd)
    if rc == 0 and not args.no_open:
        try:
            cfg = json.load(open(args.config, encoding="utf-8-sig"))
            out_dir = os.path.join(HERE, cfg.get("out_dir", "out"))
            names = [f for f in os.listdir(out_dir) if f.startswith("followback_") and f.endswith(".html")] or \
                    [f for f in os.listdir(out_dir) if f.endswith(".html")]
            htmls = sorted(names, key=lambda f: os.path.getmtime(os.path.join(out_dir, f)), reverse=True)
            if htmls:
                target = os.path.join(out_dir, htmls[0])
                print("\n打开看板：%s" % target)
                webbrowser.open("file:///" + target.replace("\\", "/"))
        except Exception:
            pass
    return rc


if __name__ == "__main__":
    sys.exit(main())
