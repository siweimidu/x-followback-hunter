# -*- coding: utf-8 -*-
"""step_init.py — 第一次运行的引导：向使用者要三样东西，写出 config.json。

    python scripts/step_init.py                       # 交互式
    python scripts/step_init.py --handle LogicalMatrix --target 2000
    python scripts/step_init.py --handle @LogicalMatrix --proxy http://127.0.0.1:7897 --yes
    python scripts/step_init.py --handle 123456789012345678 --yes   # 数字 ID 也行

要的三样（都可以跳过，后面随时改）：
  1. 你的 X 账号：@LogicalMatrix / LogicalMatrix / x.com/LogicalMatrix / 数字 ID
  2. 网络代理（例：http://127.0.0.1:7897；直连就回车）
  3. 目标人数（默认 2000）
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import fx

HANDLE_RE = re.compile(r"^@?([A-Za-z0-9_]{1,15})$")
URL_RE = re.compile(r"(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})", re.I)


def ask(prompt, default=""):
    tip = " [%s]" % default if default not in ("", None) else ""
    try:
        val = input("%s%s: " % (prompt, tip)).strip()
    except EOFError:
        return default
    return val or default


def parse_account(raw):
    """Return (handle, numeric_id); either may be ''."""
    raw = (raw or "").strip()
    if not raw:
        return "", ""
    m = URL_RE.search(raw)
    if m:
        return m.group(1), ""
    if raw.isdigit() and len(raw) > 15:
        return "", raw
    if raw.isdigit() and len(raw) <= 15:
        return "", raw
    m = HANDLE_RE.match(raw)
    if m:
        return m.group(1), ""
    return "", ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--handle", default="", help="@LogicalMatrix / LogicalMatrix / 主页链接 / 数字ID")
    ap.add_argument("--id", default="")
    ap.add_argument("--proxy", default=None)
    ap.add_argument("--target", type=int, default=0)
    ap.add_argument("--yes", action="store_true", help="不问，全部用参数/默认值")
    args = ap.parse_args()

    cfg = common.load_config(args.config)
    interactive = not args.yes

    # 1) account ------------------------------------------------------
    handle, num_id = parse_account(args.handle)
    if args.id:
        num_id = args.id.strip()
    while not handle and not num_id:
        raw = ask("你的 X 账号（@LogicalMatrix / LogicalMatrix / 数字ID 都行）", "")
        handle, num_id = parse_account(raw)
        if not handle and not num_id:
            print("  格式不对：请输入 1–15 位字母/数字/下划线的用户名，或纯数字 ID，或 x.com/用户名 链接。")
            if args.yes:
                sys.exit(1)
    if not handle and num_id:
        handle = num_id  # resolved to screen_name below when the API answers

    # 2) live check + optional numeric id -----------------------------
    client = fx.client_from_cfg(cfg)
    me_id = num_id.strip()
    user, err = None, ""
    if handle and not handle.isdigit():
        user, err = client.profile(handle)
        if not user and not me_id:
            # 按用户名 404 是常态：若能从其它途径拿到 id，用数字 id 再试一次即可
            pass
    if not user and me_id:
        user, err = client.profile("id:" + me_id)
    if user:
        me_id = str(user.get("id") or me_id)
        handle = user.get("screen_name") or handle
        print("账号：@%s（%s）" % (handle, user.get("name") or ""))
        print("  已确认：%s 粉丝 / %s 关注 / %s 帖，id=%s"
              % (user.get("followers"), user.get("following"), user.get("statuses"), me_id))
    else:
        print("账号：@%s" % handle)
        print("  注意：公开接口暂时查不到（%s）。这不阻塞：抓取时若按用户名读不到，"
              "会提示你用数据导出 step0_import.py 导入 following.js。" % err)

    # 3) proxy --------------------------------------------------------
    if args.proxy is not None:
        proxy = args.proxy.strip()
    elif interactive:
        proxy = ask("代理（例 http://127.0.0.1:7897，直连回车）", cfg.get("proxy", ""))
    else:
        proxy = cfg.get("proxy", "")

    # 4) target -------------------------------------------------------
    target = args.target
    if target and target < 1:
        sys.exit("--target 必须是正整数，例如 500 / 1000 / 3000（默认 2000）")
    if not target and interactive:
        raw = ask("目标人数", str(cfg.get("target_n", 2000)))
        target = int(raw) if raw.isdigit() and int(raw) > 0 else cfg.get("target_n", 2000)
    target = target or cfg.get("target_n", 2000)

    existing = {"me_name": cfg.get("me_name") or "", "me_avatar": cfg.get("me_avatar") or ""}
    if user:
        existing = {"me_name": user.get("name") or handle,
                    "me_avatar": user.get("avatar_url") or cfg.get("me_avatar") or ""}
    cfg.update({"me_handle": handle, "me_id": me_id, "proxy": proxy, "target_n": target,
                "me_name": existing["me_name"], "me_avatar": existing["me_avatar"]})
    with open(args.config, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    print("\n已写入 %s：me_handle=%s  me_id=%s  proxy=%s  target_n=%d"
          % (args.config, handle, me_id or "(空)", proxy or "(直连)", target))
    print("下一步：python scripts/run_all.py --config %s（或单步 step1_me.py）" % args.config)
    print("        读不到你的关注列表时：python scripts/step0_import.py --config %s --kind following data/following.js"
          % args.config)


if __name__ == "__main__":
    main()
