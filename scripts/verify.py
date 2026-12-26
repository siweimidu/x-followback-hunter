# -*- coding: utf-8 -*-
"""verify.py — sanity check every artifact before you use the list.

    python scripts/verify.py --config config.json
"""
import argparse
import csv
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--json", default="")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    out = cfg["out_dir"]
    if args.json:
        fp = args.json
    else:
        cands = glob.glob(os.path.join(out, "_data", "final_*.json")) or glob.glob(os.path.join(out, "final_*.json"))
        fp = max(cands, key=os.path.getmtime)
    sel = json.load(open(fp, encoding="utf-8-sig"))
    n = len(sel)
    ok = True

    def check(cond, msg):
        nonlocal ok
        print(("  OK   " if cond else "  FAIL ") + msg)
        ok = ok and cond

    print("verify %s  (%d rows)" % (fp, n))
    handles = [c["screen_name"].lower() for c in sel]
    check(len(set(handles)) == n, "handle 唯一：%d / %d" % (len(set(handles)), n))
    check(all(c.get("verified") for c in sel), "全部蓝V")
    check(all(c["url"] == "https://x.com/" + c["screen_name"] for c in sel), "URL 与 handle 一致")
    check(all(c["ratio"] > 0 for c in sel), "ratio 全部 > 0")

    following_fp = os.path.join(cfg["raw_dir"], "%s_following.jsonl" % cfg["me_handle"])
    if os.path.exists(following_fp):
        following = common.load_jsonl(following_fp)
        leak = [c["screen_name"] for c in sel if c["id"] in following]
        check(not leak, "没有混进已关注账号（按 id，%d 个）" % len(leak))
        f_handles = {(u.get("screen_name") or "").lower() for u in following.values() if u.get("screen_name")}
        leak2 = [c["screen_name"] for c in sel if c["screen_name"].lower() in f_handles]
        check(not leak2, "没有混进已关注账号（按 handle，%d 个）" % len(leak2))

    csv_fp = os.path.join(out, "followback_%d.csv" % n)
    if os.path.exists(csv_fp):
        with open(csv_fp, encoding="utf-8-sig") as f:
            rows = list(csv.reader(f))
        check(len(rows) == n + 1, "csv 行数 = %d + 表头" % n)

    hand_fp = os.path.join(out, "handles_%d.txt" % n)
    if os.path.exists(hand_fp):
        lines = [x for x in open(hand_fp, encoding="utf-8").read().split("\n") if x.strip()]
        check(len(lines) == n, "handles.txt 行数 = %d" % n)

    html_fp = os.path.join(out, "followback_%d.html" % n)
    if not os.path.exists(html_fp):
        html_fp = os.path.join(out, "clickable_%d.html" % n)
    check(os.path.exists(html_fp), "HTML 看板存在：%s" % os.path.basename(html_fp))
    check(os.path.exists(csv_fp), "CSV 表格存在：%s" % os.path.basename(csv_fp))
    if os.path.exists(html_fp):
        h = open(html_fp, encoding="utf-8").read()
        trs = re.findall(r'<tr class="row".*?</tr>', h, flags=re.S)
        per_row = [len(re.findall(r'href="(https://x\.com/[^"]+)"', tr)) for tr in trs]
        anchors = re.findall(r'href="(https://x\.com/[^"]+)"', "\n".join(trs))
        check(len(trs) == n, "html 行数 = %d" % n)
        check(len(anchors) == n * 3 and all(x == 3 for x in per_row), "每行 3 个外链，共 %d 个" % (n * 3))
        check(all(u.startswith("https://x.com/") for u in anchors), "html 链接域名全部为 x.com")
        left = [k for k in ("__TITLE__", "__ROWS__", "__CARDS__", "__DIST__", "__FOOT__", "__CSS__", "__JS__",
                            "__SNAPSHOT__", "__ME__", "__ME_NAME__", "__BRAND_MARK__", "__AVATAR_BIG__", "__AVATAR_SMALL__",
                            "__FAVICON__", "__ME_URL__", "__POOL_NOTE__") if k in h]
        check(not left, "html 模板占位已全部替换")

    docx_fp = os.path.join(out, "followback_%d.docx" % n)
    if os.path.exists(docx_fp):
        try:
            from docx import Document
            d = Document(docx_fp)
            t = d.tables[-1]
            check(len(t.rows) == n + 1, "docx 行数 = %d + 表头" % n)
            z = __import__("zipfile").ZipFile(docx_fp)
            xml = z.read("word/document.xml").decode("utf-8")
            check(xml.count("<w:hyperlink ") == n * 2, "docx 超链接 = 2 × %d" % n)
        except Exception as e:
            print("  SKIP  docx 检查：%s" % e)

    print("\n结论：" + ("全部通过" if ok else "有失败项，见上"))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
