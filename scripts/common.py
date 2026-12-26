# -*- coding: utf-8 -*-
"""common.py — config, io, language detection, filter + scoring rules.

Everything user specific lives in config.json; this file has zero personal data.
"""
import json
import math
import os
import re

# ---------------------------------------------------------------- config
DEFAULT_CONFIG = {
    "me_handle": "YOUR_HANDLE",          # required: the account you follow from
    "me_id": "",                          # optional: numeric id, skips one lookup
    "me_name": "",                        # filled by step_init from the public profile
    "me_avatar": "",                      # avatar URL or local image path for the dashboard brand mark
    "proxy": "",                          # e.g. http://127.0.0.1:7897
    "proxies": [],                        # extra proxies rotated on 403/429/451/5xx
    "rate_per_second": 10.0,              # global request rate (quota ~1000/min/IP)
    "rate_per_minute": 900,               # hard cap per rolling minute    "concurrency": 6,                     # parallel hub crawlers
    "target_n": 2000,                     # how many accounts the final list needs
    "raw_dir": "raw",
    "out_dir": "out",
    "me_max_pages": 250,
    "hub_limit": 20,                      # how many hub accounts to mine
    "hub_max_pages": 160,                 # 160 pages * 50 = 8000 users per hub
    "hub_min_following": 500,
    "filters": {
        "require_verified": True,
        "zh_only": True,
        "min_followers": 50,
        "min_following": 50,
        "min_statuses": 5,
        "ratio_core": [0.65, 1.55],
        "ratio_kw": [0.4, 2.5],
        "drop_protected": True,
        "check_recent_posts": False,
        "posts_check_top": 500,
        "posts_per_candidate": 20
    },
    "outputs": {
        "csv": True,          # deliverable #2
        "html": True,         # deliverable #1 (Claude-light dashboard)
        "xlsx": False,        # optional extras, off by default
        "handles": False,
        "reserve": 0,
        "docx": False
    }
}

# ---------------------------------------------------------------- language
CJK = re.compile(r"[\u4e00-\u9fff]")
KANA = re.compile(r"[\u3040-\u30ff]")
HANGUL = re.compile(r"[\uac00-\ud7af]")
ARABIC = re.compile(r"[\u0600-\u06ff]")
DEVANAGARI = re.compile(r"[\u0900-\u097f]")
CYRILLIC = re.compile(r"[\u0400-\u04ff]")
THAI = re.compile(r"[\u0e00-\u0e7f]")

ZH_LOC = re.compile(
    r"中国|中國|大陆|大陸|北京|上海|广东|廣東|广州|廣州|深圳|杭州|成都|武汉|武漢|南京|西安|重庆|重慶|"
    r"苏州|蘇州|厦门|廈門|长沙|長沙|天津|青岛|青島|郑州|鄭州|合肥|福州|济南|濟南|昆明|沈阳|瀋陽|大连|大連|"
    r"哈尔滨|哈爾濱|香港|台湾|台灣|台北|新北|台中|高雄|澳门|澳門|新加坡|马来西亚|馬來西亞|吉隆坡|"
    r"China|Beijing|Shanghai|Shenzhen|Guangzhou|Hangzhou|Hong ?Kong|Taiwan|Taipei|Macau|Macao|Singapore|Malaysia|Kuala ?Lumpur",
    re.I,
)
JP_LOC = re.compile(r"Tokyo|Japan|東京|大阪|京都|埼玉|神奈川|名古屋|福岡|札幌|横浜|千葉|日本", re.I)
KR_LOC = re.compile(r"Korea|Seoul|서울|한국|韩国|韓國", re.I)

MUTUAL_KW = re.compile(
    r"互关|互關|互粉|回关|回關|回粉|互fo|互Fo|互FO|必回|follow\s*back|followback|f4f|l4l|互赞|互讚|互推|互惠|"
    r"回fo|回Fo|回關|關必回|关必回|关注必回|關注必回|必关注|必關注|互註|浇友|浇回|互浇|互澆|浇朋友|有关必回|有関必回|有必回",
    re.I,
)
FRIEND_KW = re.compile(r"交友|扩列|擴列|找朋友|交个朋友|交個朋友|make friends|new friends", re.I)

# ---------------------------------------------------------------- io
def load_config(path=None, overrides=None):
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))  # deep copy
    if path and os.path.exists(path):
        with open(path, encoding="utf-8-sig") as f:
            user = json.load(f)
        for k, v in user.items():
            if isinstance(v, dict) and isinstance(cfg.get(k), dict):
                cfg[k].update(v)
            else:
                cfg[k] = v
    for k, v in (overrides or {}).items():
        if isinstance(v, dict) and isinstance(cfg.get(k), dict):
            cfg[k].update(v)
        else:
            cfg[k] = v
    return cfg


def ensure_dir(path):
    if path and not os.path.isdir(path):
        os.makedirs(path, exist_ok=True)
    return path


def load_jsonl(path, pool=None):
    pool = {} if pool is None else pool
    if not os.path.exists(path):
        return pool
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                u = json.loads(line)
            except ValueError:
                continue
            # imported lists may carry only a handle -> keep the row anyway
            key = u.get("id") or ("@" + (u.get("screen_name") or "").lower())
            if key and key != "@":
                pool[key] = u
    return pool


def load_pool(raw_dir, exclude_names=()):
    pool = {}
    if not os.path.isdir(raw_dir):
        return pool
    for name in sorted(os.listdir(raw_dir)):
        if not name.endswith(".jsonl"):
            continue
        if name in exclude_names:
            continue
        load_jsonl(os.path.join(raw_dir, name), pool)
    return pool


def dump_json(path, data):
    ensure_dir(os.path.dirname(path))
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


# ---------------------------------------------------------------- rules
def is_verified(u):
    return bool((u.get("verification") or {}).get("verified"))


def ratio(u):
    f = u.get("followers") or 0
    g = u.get("following") or 0
    return (f / g) if g > 0 else None


def zh_ok(u):
    """Chinese-language / Chinese-region speaker. JP/KR led accounts are dropped."""
    name = u.get("name") or ""
    desc = u.get("description") or ""
    loc = u.get("location") or ""
    blob = name + " " + desc
    cjk = len(CJK.findall(blob))
    kana = len(KANA.findall(blob))
    hangul = len(HANGUL.findall(blob))
    other = sum(len(rx.findall(blob)) for rx in (ARABIC, DEVANAGARI, CYRILLIC, THAI))
    if hangul > 0:
        return False
    if JP_LOC.search(loc) or KR_LOC.search(loc):
        return False
    loc_cn = bool(ZH_LOC.search(loc))
    if kana > 0 and not (loc_cn and kana * 5 <= cjk):
        return False
    if other > cjk:
        return False
    return cjk >= 2 or loc_cn


def parse_joined(s):
    """'Tue Aug 04 04:27:59 +0000 2026' -> '2026-08'."""
    if not s:
        return ""
    import datetime
    try:
        return datetime.datetime.strptime(s, "%a %b %d %H:%M:%S %z %Y").strftime("%Y-%m")
    except ValueError:
        return s[:10]


def tag_text(c):
    tags = []
    if c["kw_mutual"]:
        tags.append("简介含「%s」" % c["kw_mutual"])
    if c["kw_friend"]:
        tags.append("有交友/扩列表述")
    if c.get("post_kw"):
        tags.append("近期帖含「%s」" % c["post_kw"])
    if c.get("already_follows_me"):
        tags.append("已关注你")
    if 0.8 <= c["ratio"] <= 1.25:
        tags.append("粉丝≈关注")
    elif 0.65 <= c["ratio"] <= 1.55:
        tags.append("粉丝≈关注(边缘)")
    if not tags:
        tags.append("粉丝≈关注")
    return "；".join(tags)


def norm_website(w):
    if isinstance(w, dict):
        w = w.get("url") or w.get("display_url") or ""
    return w or ""


def build_candidate(u, filters):
    """Apply hard filters; return a scored dict or None."""
    f = u.get("followers") or 0
    g = u.get("following") or 0
    if filters.get("drop_protected", True) and u.get("protected"):
        return None
    if filters.get("require_verified", True) and not is_verified(u):
        return None
    if filters.get("zh_only", True) and not zh_ok(u):
        return None
    r = ratio(u)
    if r is None:
        return None
    name = u.get("name") or ""
    desc = (u.get("description") or "").replace("\r", "")
    blob = name + " " + desc
    m = MUTUAL_KW.search(blob)
    fr = FRIEND_KW.search(blob)
    kw_m, kw_f = (m.group(0) if m else ""), bool(fr)
    core = (filters["ratio_core"][0] <= r <= filters["ratio_core"][1]
            and f >= filters.get("min_followers", 0) and g >= filters.get("min_following", 0))
    kw_band = (kw_m or kw_f) and filters["ratio_kw"][0] <= r <= filters["ratio_kw"][1] \
        and f >= filters.get("min_followers", 0)
    if not (core or kw_band):
        return None
    if (u.get("statuses") or 0) < filters.get("min_statuses", 0):
        return None
    return {
        "id": u["id"], "screen_name": u["screen_name"], "name": name,
        "url": "https://x.com/" + u["screen_name"],
        "followers": f, "following": g, "ratio": round(r, 3),
        "statuses": u.get("statuses") or 0, "likes": u.get("likes") or 0,
        "media_count": u.get("media_count") or 0,
        "joined": parse_joined(u.get("joined")),
        "location": u.get("location") or "",
        "description": re.sub(r"\s+", " ", desc).strip(),
        "kw_mutual": kw_m, "kw_friend": kw_f, "post_kw": "",
        "already_follows_me": False,
        "verified": True,
        "verified_type": (u.get("verification") or {}).get("type") or "",
        "avatar_url": u.get("avatar_url") or "",
        "banner_url": u.get("banner_url") or "",
        "website": norm_website(u.get("website")),
    }


def score(c):
    """0-100 follow-back signal score."""
    s_kw = 45 if c["kw_mutual"] else (0 if not c["kw_friend"] else 25)
    closeness = max(0.0, 1 - min(1.0, abs(math.log(c["ratio"])) / math.log(1.6)))
    s_close = 25 * closeness
    s_myf = 15 if c.get("already_follows_me") else 0
    s_post = 20 if c.get("post_kw") else 0
    s_act = 10 * min(1.0, math.log10(c["statuses"] + 1) / 3.5)
    s_fol = 5 * min(1.0, math.log10(c["followers"] + 1) / 5)
    return round(min(100.0, s_kw + s_close + s_post + s_myf + s_act + s_fol), 1)


CSV_FIELDS = ["序号", "昵称", "Handle", "主页", "蓝V", "粉丝数", "关注数", "粉丝/关注比", "发帖数",
              "加入时间", "地区", "简介", "回关信号", "回关信号分", "已关注我"]


def candidate_row(i, c):
    return [i, c["name"], "@" + c["screen_name"], c["url"], "是", c["followers"],
            c["following"], "%.3f" % c["ratio"], c["statuses"], c["joined"],
            c["location"], c["description"], c["tag_text"], c["score"],
            "是" if c.get("already_follows_me") else "否"]
