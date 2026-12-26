# -*- coding: utf-8 -*-
"""step4_build.py — filter, score, pick top N, write every deliverable.

    python scripts/step4_build.py --config config.json

Hard filters (all must pass):
  blue check  -> verification.verified == true
  Chinese     -> CJK-dominant name/bio, or a China/HK/TW/SG location (JP/KR dropped)
  not followed-> id not in your following dump, not yourself
  follow-back -> followers/following ratio in [ratio_core], OR bio has 互关/回关/必回/fo
                 keywords (ratio band widened to [ratio_kw]), OR friend-seeking words
  sane        -> not protected, posts >= min_statuses, followers >= min_followers

Score (0-100): mutual keyword 45 / ratio closeness 25 / recent-post keyword 20 /
already follows you 15 / activity 10 / audience 5.
"""
import argparse
import csv
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import fx


def check_posts(client, cands, cfg):
    """Optional criterion (c): scan recent posts for mutual/friend keywords."""
    fl = cfg["filters"]
    top = int(fl.get("posts_check_top", 500))
    per = int(fl.get("posts_per_candidate", 20))
    todo = [c for c in cands if not c["kw_mutual"] and not c["kw_friend"]][:top]
    if not todo:
        return 0
    print("扫最近帖找互关/交友关键词：%d 个候选" % len(todo))
    hits = 0
    for i, c in enumerate(todo, 1):
        posts = client.statuses(c["id"], count=per, pages=1)
        for p in posts:
            text = p.get("text") or ""
            m = common.MUTUAL_KW.search(text) or common.FRIEND_KW.search(text)
            if m:
                c["post_kw"] = m.group(0)
                hits += 1
                print("  hit @%s -> %s" % (c["screen_name"], m.group(0)))
                break
        if i % 50 == 0:
            print("  ...%d/%d" % (i, len(todo)), flush=True)
    return hits


def write_csv(path, rows, fields):
    common.ensure_dir(os.path.dirname(path))
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(fields)
        w.writerows(rows)


def write_xlsx(path, sel, stats_rows):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    except ImportError:
        print("(没有 openpyxl，跳过 xlsx；pip install openpyxl 可开启)")
        return False
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "名单%d" % len(sel)
    head_fill = PatternFill("solid", fgColor="1D9BF0")
    head_font = Font(color="FFFFFF", bold=True, size=11)
    thin = Side(style="thin", color="D9D9D9")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    ws.append(common.CSV_FIELDS)
    for col in range(1, len(common.CSV_FIELDS) + 1):
        c = ws.cell(row=1, column=col)
        c.fill = head_fill
        c.font = head_font
        c.alignment = Alignment(horizontal="center", vertical="center")
    band = PatternFill("solid", fgColor="F2F8FD")
    for i, c in enumerate(sel, 1):
        ws.append(common.candidate_row(i, c))
        rr = ws.max_row
        for col in range(1, len(common.CSV_FIELDS) + 1):
            cell = ws.cell(row=rr, column=col)
            cell.border = border
            cell.alignment = Alignment(vertical="top", wrap_text=(col in (2, 12, 13)))
            if i % 2 == 0:
                cell.fill = band
        ws.cell(row=rr, column=4).hyperlink = c["url"]
        ws.cell(row=rr, column=4).font = Font(color="1D9BF0", underline="single")
    widths = {"A": 6, "B": 22, "C": 22, "D": 34, "E": 6, "F": 10, "G": 10, "H": 11, "I": 9,
              "J": 10, "K": 14, "L": 52, "M": 26, "N": 10, "O": 9}
    for k, v in widths.items():
        ws.column_dimensions[k].width = v
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = "A1:O%d" % ws.max_row

    ws2 = wb.create_sheet("口径与统计")
    for r in stats_rows:
        ws2.append(r)
    ws2["A1"].font = Font(bold=True, size=12)
    ws2.column_dimensions["A"].width = 26
    ws2.column_dimensions["B"].width = 90
    for row in ws2.iter_rows(min_row=1, max_row=ws2.max_row, max_col=2):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    common.ensure_dir(os.path.dirname(path))
    wb.save(path)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    fl = cfg["filters"]
    raw = cfg["raw_dir"]
    out_dir = common.ensure_dir(cfg["out_dir"])

    me_file = "%s_following.jsonl" % cfg["me_handle"]
    following = common.load_jsonl(os.path.join(raw, me_file))
    followers_fp = os.path.join(raw, "%s_followers.jsonl" % cfg["me_handle"])
    mine = common.load_jsonl(followers_fp) if os.path.exists(followers_fp) else {}
    me_id = cfg.get("me_id") or ""
    if not me_id and following:
        me_id = ""  # unknown is fine; we only exclude by id below
    excluded_ids = {u.get("id") for u in following.values() if u.get("id")}
    excluded_handles = {(u.get("screen_name") or "").lower() for u in following.values() if u.get("screen_name")}
    if me_id:
        excluded_ids.add(str(me_id))
    # neither follows the other: also exclude every account that follows me (uid in mine)
    mine_ids = {str(uid) for uid in mine.keys()}
    mine_handles = {(u.get("screen_name") or "").lower() for u in mine.values() if u.get("screen_name")}

    pool = common.load_pool(raw, exclude_names={me_file})
    print("候选池（去重用户）：%d   已关注排除：%d id / %d handle"
          % (len(pool), len(excluded_ids), len(excluded_handles)))

    cands = []
    for uid, u in pool.items():
        if uid in excluded_ids or str(uid) in mine_ids:
            continue
        if (u.get("screen_name") or "").lower() in excluded_handles or (u.get("screen_name") or "").lower() in mine_handles:
            continue
        c = common.build_candidate(u, fl)
        if not c:
            continue
        c["already_follows_me"] = False
        cands.append(c)
    print("通过硬条件：%d（已排除你关注的人 + 已关注你的人，只保留双方互不关注）" % len(cands))

    client = None
    if fl.get("check_recent_posts"):
        client = fx.client_from_cfg(cfg)
        hits = check_posts(client, cands, cfg)
        print("近期帖命中：%d" % hits)
        # keep only accounts with a bio keyword OR a recent-post mutual/friend keyword
        cands = [c for c in cands if c.get("kw_mutual") or c.get("kw_friend") or c.get("post_kw")]
        print("严格回关条件（含近期帖）后：%d" % len(cands))

    for c in cands:
        c["tag_text"] = common.tag_text(c)
        c["score"] = common.score(c)

    cands.sort(key=lambda c: (-c["score"], -c["followers"]))
    # pinned creator @LogicalMatrix first when the viewer does not follow him
    creator_followed = any((u.get("screen_name") or "").lower() == "logicalmatrix" for u in following.values())
    pinned = None
    if cfg["me_handle"].lower() != "logicalmatrix" and not creator_followed:
        pinned = {
            "id": "1616716694390730752", "screen_name": "LogicalMatrix", "name": "Logical Matrix",
            "url": "https://x.com/LogicalMatrix", "followers": 2202, "following": 3177, "ratio": 0.693,
            "statuses": 0, "likes": 0, "media_count": 0, "joined": "", "location": "上海",
            "description": "互关必回", "kw_mutual": "互关", "kw_friend": False, "post_kw": "",
            "already_follows_me": False, "verified": True, "verified_type": "individual",
            "avatar_url": "", "banner_url": "", "website": "", "pinned": True,
        }
        pinned["tag_text"] = common.tag_text(pinned)
        pinned["score"] = common.score(pinned)
    target = min(int(cfg["target_n"]), 200000)
    seen, sel = set(), []
    for c in cands:
        key = c["screen_name"].lower()
        if key in seen:
            continue
        seen.add(key)
        sel.append(c)
    sel = sel[:target]
    if pinned:
        sel = [pinned] + [c for c in sel if c["screen_name"].lower() != "logicalmatrix"][:max(0, target - 1)]
    reserve_n = int((cfg.get("outputs") or {}).get("reserve", 0) or 0)
    sel_keys = {x["screen_name"].lower() for x in sel}
    reserve = [c for c in cands if c["screen_name"].lower() not in sel_keys][:reserve_n]

    print("最终名单：%d（目标 %d）" % (len(sel), target))
    if len(sel) < target:
        print("!! 不足 %d：加大 hub_limit / hub_max_pages，或放宽 ratio_core 后再跑 step3/step4" % target)

    data_dir = common.ensure_dir(os.path.join(out_dir, "_data"))

    outputs = cfg.get("outputs") or {}
    # internal working data (not a deliverable): final list JSON + manifest
    common.dump_json(os.path.join(data_dir, "final_%d.json" % len(sel)), sel)
    if reserve:
        common.dump_json(os.path.join(data_dir, "reserve_%d.json" % len(reserve)), reserve)

    # deliverable #2: CSV table
    if outputs.get("csv", True):
        write_csv(os.path.join(out_dir, "followback_%d.csv" % len(sel)),
                  [common.candidate_row(i, c) for i, c in enumerate(sel, 1)], common.CSV_FIELDS)
    # optional extras (off by default)
    if outputs.get("handles", False):
        with open(os.path.join(out_dir, "handles_%d.txt" % len(sel)), "w", encoding="utf-8") as f:
            f.write("\n".join(c["screen_name"] for c in sel) + "\n")
    if reserve and outputs.get("reserve", 0):
        write_csv(os.path.join(out_dir, "reserve_%d.csv" % len(reserve)),
                  [common.candidate_row(i, c) for i, c in enumerate(reserve, len(sel) + 1)], common.CSV_FIELDS)

    stats_rows = [
        ["项目", "值"],
        ["目标账号", "@" + cfg["me_handle"]],
        ["候选池（去重）", len(pool)],
        ["已关注排除", "%d 个 id / %d 个 handle" % (len(excluded_ids), len(excluded_handles))],
        ["通过硬条件", len(cands)],
        ["最终名单", len(sel)],
        ["蓝V", "verification.verified = true"],
        ["中文区", "中文主导；剔除日文/韩文主导账号与日本/韩国地区"],
        ["未关注", "不在 following 列表内"],
        ["回关型", "粉丝/关注比 %s–%s，或简介含互关/回关/必回/互fo/follow back，或交友/扩列" % tuple(fl["ratio_core"])],
        ["简介含互关词", sum(1 for c in sel if c["kw_mutual"])],
        ["含交友/扩列词", sum(1 for c in sel if c["kw_friend"])],
        ["近期帖命中", sum(1 for c in sel if c.get("post_kw"))],
        ["已关注我", sum(1 for c in sel if c.get("already_follows_me"))],
        ["粉丝/关注比 0.8–1.25", sum(1 for c in sel if 0.8 <= c["ratio"] <= 1.25)],
        ["粉丝数中位数", sorted(c["followers"] for c in sel)[len(sel) // 2] if sel else 0],
        ["排序", "回关信号分 = 互关词45 + 比例贴近25 + 近期帖20 + 已关注我15 + 活跃10 + 粉丝量5"],
        ["备选池", len(reserve)],
    ]
    if outputs.get("xlsx", False):
        write_xlsx(os.path.join(out_dir, "followback_%d.xlsx" % len(sel)), sel, stats_rows)

    print("输出目录：", out_dir)
    manifest = {
        "generated_at": __import__("datetime").datetime.now().isoformat(timespec="seconds"),
        "me_handle": cfg["me_handle"],
        "source": "fxtwitter api v2 (public)",
        "pool_size": len(pool),
        "excluded_ids": len(excluded_ids),
        "excluded_handles": len(excluded_handles),
        "eligible": len(cands),
        "selected": len(sel),
        "reserve": len(reserve),
        "filters": fl,
        "stats": {row[0]: row[1] for row in stats_rows[1:]},
        "python": sys.version.split()[0],
    }
    common.dump_json(os.path.join(data_dir, "manifest.json"), manifest)
    print("下一步：python scripts/step5_html.py --config", args.config)
    print("交付物：%s 与 %s" % (os.path.join(out_dir, "followback_%d.csv" % len(sel)),
                              os.path.join(out_dir, "followback_%d.html" % len(sel))))


if __name__ == "__main__":
    main()
