# -*- coding: utf-8 -*-
"""step5_html.py — build the Claude-light editorial dashboard (main deliverable).

    python scripts/step5_html.py --config config.json
    python scripts/step5_html.py --config config.json --json out/_data/final_2000.json \
                                 --out out/followback_2000.html --snapshot 2026-12-24

Design: Claude light theme tokens from the Claude Design System
(paper #faf9f5 / warm ink #3d3929 / terracotta #c96442 / olive #788c5d /
Newsreader + Lora + Poppins + Geist Mono / 16-24px radii / quiet shadows).

The page is fully self-contained: every row is in the HTML at build time,
3 real <a target="_blank"> links per row, clicking a row opens the profile.
"""
import argparse
import base64
import datetime
import glob
import html
import json
import os
import re
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common


# ------------------------------------------------------------------ helpers
AUTHOR_HANDLE = 'LogicalMatrix'
AUTHOR_NAME = 'Logical Matrix'
AUTHOR_URL = 'https://x.com/LogicalMatrix'
AUTHOR_AVATAR_DATA_URI = 'data:image/png;base64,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'

def esc(x):
    return html.escape("" if x is None else str(x), quote=True)


def fmt(n):
    try:
        return format(int(n), ",")
    except (TypeError, ValueError):
        return "0"


def score_cls(s):
    if s >= 70:
        return "s-high"
    if s >= 55:
        return "s-mid"
    return "s-low"


MUTUAL_TAG_RE = re.compile(
    r"互关|互關|回关|回關|互粉|回粉|必回|互fo|回fo|互Fo|回Fo|follow\s*back|followback|f4f|浇友|互浇|互澆", re.I)


def tag_cls(t):
    if "置顶" in t:
        return "tg tg-teal tg-pin"
    if MUTUAL_TAG_RE.search(t):
        return "tg tg-blue"
    if "交友" in t or "扩列" in t:
        return "tg tg-purple"
    if "近期帖" in t:
        return "tg tg-teal"
    return "tg tg-gray"


def tags_html(tag_text):
    return "".join('<span class="%s">%s</span>' % (tag_cls(t), esc(t))
                   for t in (tag_text or "").split("；") if t)


def initial(name, handle):
    s = (name or handle or "?").strip()
    return esc(s[0].upper() if s else "?")


def avatar_src(av):
    """Return a data URI for a local image path, or pass through http(s)/data URLs."""
    if not av:
        return ""
    av = str(av).strip()
    if av.startswith("data:") or av.startswith("http://") or av.startswith("https://"):
        return av
    if not os.path.exists(av):
        return ""
    ext = os.path.splitext(av)[1].lower()
    mime = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "gif": "image/gif"}.get(ext.lstrip("."), "image/png")
    try:
        with open(av, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        return "data:%s;base64,%s" % (mime, b64)
    except OSError:
        return ""


def row_html(i, c):
    sn = c["screen_name"]
    url = c.get("url") or ("https://x.com/" + sn)
    name = c.get("name") or sn
    f = c.get("followers") or 0
    g = c.get("following") or 0
    r = c.get("ratio") or 0
    score = c.get("score") or 0
    scls = score_cls(score)
    rcls = ratio_cls(r)
    bar_w = min(100.0, max(6.0, r / 2.0 * 100.0))
    blob = " ".join([name, sn, c.get("description") or "", c.get("location") or "",
                     c.get("tag_text") or "", c.get("joined") or "", c.get("website") or ""]).lower()
    myf = bool(c.get("already_follows_me"))
    pin = ' data-pin="1"' if c.get("pinned") else ''
    vt = c.get("verified_type") or ""
    vt_text = {"individual": "个人", "business": "企业", "government": "政府"}.get(vt, vt or "未标注")
    return (
        '<tr class="row" data-i="{i}"{pin} data-s="{blob}" data-sn="{sn}" data-url="{url}" '
        'data-f="{f}" data-g="{g}" data-r="{r}" data-st="{st}" data-sc="{sc}" data-lk="{lk}" '
        'data-kw="{kw}" data-fr="{fr}" data-j="{j}">'
        '<td class="c-no">{i}</td>'
        '<td class="c-name"><span class="nm" title="{nametip}">{name}</span></td>'
        '<td class="c-h"><a class="hl" href="{url}" target="_blank" rel="noopener noreferrer" '
        'title="点击打开 @{sn} 的 X 主页">@{sn}</a></td>'
        '<td class="c-url"><a class="ul" href="{url}" target="_blank" rel="noopener noreferrer" '
        'title="{url}">{url}</a></td>'
        '<td class="ctr"><span class="vbadge" title="X 蓝V认证 · {vt2}">✓ 蓝V</span></td>'
        '<td class="num">{f2}</td><td class="num">{g2}</td>'
        '<td><span class="ratio {rcls}" title="粉丝 ÷ 关注 = {r}（越接近 1 越像互关号）">'
        '<span class="rbar"><span style="width:{bw:.0f}%"></span></span><span class="rnum">{r}</span></span></td>'
        '<td class="num">{st}</td><td class="num">{lk}</td><td class="num">{md}</td>'
        '<td class="c-j">{j2}</td><td class="c-loc" title="{loc}">{loc}</td>'
        '<td class="c-desc" title="{desctip}">{desc}</td>'
        '<td class="c-tags">{tags}</td>'
        '<td class="num"><span class="score {scls}" title="回关信号分 {sc}">{sc}</span></td>'
        '<td class="c-open"><a class="openbtn" href="{url}" target="_blank" rel="noopener noreferrer">打开 ↗</a></td>'
        '</tr>'
    ).format(
        i=i, blob=esc(blob), sn=esc(sn), url=esc(url), f=f, g=g, r="%.3f" % r,
        st=c.get("statuses") or 0, sc=score, lk=c.get("likes") or 0,
        pin=pin, kw=1 if c.get("kw_mutual") else 0,
        fr=1 if c.get("kw_friend") else 0, j=esc(c.get("joined") or ""),
        name=esc(name),
        nametip=esc(name + ("｜" + (c.get("description") or "")[:80] if c.get("description") else "")),
        f2=fmt(f), g2=fmt(g), rcls=rcls, bw=bar_w,
        md=fmt(c.get("media_count") or 0), j2=esc(c.get("joined") or ""),
        loc=esc(c.get("location") or ""), desc=esc(c.get("description") or ""),
        desctip=esc(c.get("description") or ""), tags=tags_html(c.get("tag_text") or ""),
        scls=scls, vt2=esc(vt_text),
    )


def ratio_cls(r):
    if 0.8 <= r <= 1.25:
        return "r-good"
    if 0.65 <= r <= 1.55:
        return "r-ok"
    return "r-off"


# ------------------------------------------------------------------ CSS
CSS = """

@import url('https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;1,6..72,400&family=Lora:ital,wght@0,400;0,500;1,400&family=Poppins:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');

:root{
  /* Claude light tokens */
  --brand-50:#fbf2ed; --brand-100:#f4e0d5; --brand-200:#ebc6b6; --brand-300:#e0a892;
  --brand-400:#d6866a; --brand-500:#c96442; --brand-600:#b0562f; --brand-700:#934828;
  --brand-800:#753a22; --brand-900:#582e1d;
  --text-50:#f6f5f0; --text-100:#ece9de; --text-200:#dad9d4; --text-300:#c2c0b6;
  --text-400:#9b988c; --text-500:#6e6d68; --text-600:#535146; --text-700:#46443b;
  --text-800:#3d3929; --text-900:#28261b;
  --bg-50:#ffffff; --bg-100:#faf9f5; --bg-200:#f5f4ef; --bg-300:#ede9de;
  --bg-400:#e3e0d4; --bg-500:#dad9d4; --bg-600:#cdcabf;
  --border-100:#ebebeb; --border-200:#e3e0d4; --border-300:#dad9d4; --border-400:#cdcabf; --border-500:#b4b2a7;
  --success-50:#f0f3ea; --success-100:#e7ecdd; --success-500:#788c5d; --success-700:#4f5d3a;
  --error-500:#d64545;
  --chart-1:#b05730; --chart-2:#9c87f5; --chart-3:#ded8c4; --chart-4:#dbd3f0; --chart-5:#b4552d;
  --background:var(--bg-100); --foreground:var(--text-800); --card:var(--bg-200); --popover:var(--bg-50);
  --muted:var(--bg-300); --muted-foreground:var(--text-500); --border:var(--border-300);
  --primary:var(--brand-500); --primary-foreground:#ffffff; --secondary:#e9e6dc; --secondary-foreground:var(--text-600);
  --ring:var(--brand-500);
  --font-display:"Newsreader","Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun",Georgia,serif;
  --font-sans:"Poppins","PingFang SC","Hiragino Sans GB","Microsoft YaHei",ui-sans-serif,system-ui,sans-serif;
  --font-serif:"Lora","Songti SC","Noto Serif SC",Georgia,serif;
  --font-mono:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  --radius-sm:8px; --radius-md:12px; --radius:16px; --radius-xl:20px; --radius-2xl:24px;
  --shadow-xs:0 1px 3px rgba(0,0,0,.05);
  --shadow-sm:0 1px 3px rgba(0,0,0,.08),0 1px 2px -1px rgba(0,0,0,.08);
  --shadow-lg:0 1px 3px rgba(0,0,0,.08),0 4px 6px -1px rgba(0,0,0,.08);
}
*{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;background:var(--background);color:var(--foreground);font-family:var(--font-sans);
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;}
a{color:var(--brand-700);}
button,input,select{font:inherit;}
.wrap{max-width:1560px;margin:0 auto;padding:0 28px;}

/* ---------- hero ---------- */
.hero{position:relative;overflow:hidden;padding:22px 0 36px;border-bottom:1px solid var(--border);
  background:linear-gradient(180deg,#fbf4ee 0%,var(--background) 82%);}
.hero::before{content:"";position:absolute;right:-160px;top:-260px;width:640px;height:640px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(201,100,66,.16),transparent 70%);pointer-events:none;}
.hero::after{content:"";position:absolute;left:-180px;bottom:-320px;width:520px;height:520px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(156,135,245,.08),transparent 70%);pointer-events:none;}
.hero .wrap{position:relative;z-index:1;}
.brandbar{display:flex;align-items:center;gap:12px;margin-bottom:36px;flex-wrap:wrap;row-gap:8px;}
.mark{width:36px;height:36px;border-radius:11px;background:var(--brand-500);color:#fff;display:inline-flex;
  align-items:center;justify-content:center;font-family:var(--font-display);font-size:20px;font-weight:500;
  box-shadow:var(--shadow-sm);flex:none;overflow:hidden;}
.mark.logo{background:#0f1419;color:#fff;padding:7px;border:1px solid rgba(255,255,255,.08);}
.mark.logo svg{width:100%;height:100%;fill:currentColor;display:block;}
.brand-id{display:flex;align-items:baseline;gap:10px;min-width:0;}
.brandname{font-family:var(--font-display);font-size:20px;font-weight:500;letter-spacing:-.01em;color:var(--text-800);}
.brandsub{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-400);}
.issue{margin-left:auto;font-family:var(--font-mono);font-size:10.5px;letter-spacing:.06em;color:var(--text-500);
  border:1px solid var(--border);border-radius:999px;padding:6px 12px;background:rgba(255,255,255,.6);white-space:nowrap;}
.hero-grid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:48px;align-items:end;}
.hero-copy{min-width:0;order:1;}
.profile-card{order:2;}
.pc-cta{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-2px 0 12px;padding-bottom:11px;
  border-bottom:1px dashed var(--border);font-size:12.5px;font-weight:600;color:var(--brand-700);text-decoration:none;}
.pc-cta:hover{color:var(--brand-500);}
.pc-cta span{font-family:var(--font-mono);font-size:11px;transition:transform .15s ease;}
.pc-cta:hover span{transform:translate(2px,-2px);}
.eyebrow{margin:0 0 10px;font-family:var(--font-sans);font-size:11px;font-weight:600;letter-spacing:.16em;
  text-transform:uppercase;color:var(--brand-600);}
h1{margin:0;font-family:var(--font-display);font-weight:400;font-size:clamp(40px,4.4vw,62px);line-height:1.06;
  letter-spacing:-.015em;color:var(--text-800);}
h1 .dot{color:var(--primary);font-weight:500;}
.lead{margin:18px 0 0;max-width:700px;font-family:var(--font-serif);font-size:16px;line-height:1.75;color:var(--text-500);}
.lead b{color:var(--text-800);font-weight:600;}
.lead a{color:var(--brand-700);text-decoration:underline;text-decoration-color:var(--brand-300);text-underline-offset:3px;}
.lead a:hover{text-decoration-color:var(--brand-500);}
.htags{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px;}
.htag{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--border);
  border-radius:999px;background:rgba(255,255,255,.65);font-size:12px;color:var(--text-600);line-height:1.2;}
.htag i{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none;}
.profile-card{background:rgba(255,255,255,.78);border:1px solid var(--border);border-radius:var(--radius-2xl);
  padding:20px 22px 18px;box-shadow:var(--shadow-sm);backdrop-filter:blur(10px);min-width:0;}
.pc-top{display:flex;align-items:center;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--border-100);}
.pc-avatar{width:52px;height:52px;border-radius:15px;overflow:hidden;flex:none;background:#0a1525;color:#fff;
  display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:26px;font-weight:500;
  box-shadow:var(--shadow-sm);border:1px solid var(--border);}
.pc-avatar img{width:100%;height:100%;object-fit:cover;display:block;}
.pc-id{min-width:0;}
.pc-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-family:var(--font-display);font-size:21px;
  font-weight:500;line-height:1.2;color:var(--text-800);}
.pc-role{font-family:var(--font-mono);font-size:8.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:500;
  color:var(--brand-700);background:var(--brand-100);border:1px solid var(--brand-200);border-radius:999px;padding:2px 7px;line-height:1.5;}
.pc-handle{display:inline-block;margin-top:4px;font-size:12.5px;font-weight:500;color:var(--brand-700);text-decoration:none;}
.pc-handle:hover{text-decoration:underline;text-underline-offset:3px;}
.pc-handle span{display:inline-block;margin-left:2px;transition:transform .15s ease;}
.pc-handle:hover span{transform:translate(1px,-1px);}
.pc-meta{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;padding-top:13px;}
.pc-meta .k{display:block;margin-bottom:3px;font-family:var(--font-mono);font-size:9px;letter-spacing:.09em;
  text-transform:uppercase;color:var(--text-400);}
.pc-meta .v{display:block;font-size:12.5px;font-weight:500;line-height:1.35;color:var(--text-700);}
.pc-meta .v.small{font-family:var(--font-mono);font-size:10.5px;letter-spacing:-.01em;font-weight:500;font-variant-numeric:tabular-nums;}

/* ---------- stats ---------- */
.stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px;margin-top:28px;}
.stat{min-width:0;background:var(--popover);border:1px solid var(--border);border-radius:var(--radius-xl);
  padding:18px 20px 16px;box-shadow:var(--shadow-xs);transition:transform .16s ease,box-shadow .16s ease;}
.stat:hover{transform:translateY(-1px);box-shadow:var(--shadow-lg);}
.stat-hero{background:var(--primary);border-color:var(--primary);color:#fff;box-shadow:var(--shadow-lg);}
.stat-k{margin:0 0 15px;display:flex;align-items:center;gap:6px;font-family:var(--font-mono);font-size:9.5px;
  letter-spacing:.09em;text-transform:uppercase;color:var(--text-400);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.stat-k i{width:6px;height:6px;border-radius:50%;flex:none;display:inline-block;}
.stat-hero .stat-k{color:rgba(255,255,255,.74);}
.stat-v{margin:0;font-family:var(--font-sans);font-size:34px;font-weight:600;line-height:1;letter-spacing:-.03em;
  font-variant-numeric:tabular-nums;color:var(--text-800);}
.stat-hero .stat-v{font-size:40px;color:#fff;}
.stat-l{margin:11px 0 0;font-size:13px;font-weight:600;color:var(--text-800);}
.stat-hero .stat-l{color:#fff;}
.stat-h{margin:4px 0 0;font-size:11.5px;line-height:1.5;color:var(--muted-foreground);}
.stat-hero .stat-h{color:rgba(255,255,255,.78);}

/* ---------- panels ---------- */
.panels{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1.3fr);gap:16px;margin-top:16px;}
.panel{background:var(--popover);border:1px solid var(--border);border-radius:var(--radius-2xl);padding:22px 24px 20px;box-shadow:var(--shadow-xs);min-width:0;}
.panel-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:16px;}
.panel-title{margin:0;font-family:var(--font-display);font-size:23px;font-weight:500;letter-spacing:-.01em;color:var(--text-800);line-height:1.15;}
.panel-note{font-family:var(--font-mono);font-size:10px;letter-spacing:.05em;color:var(--text-400);white-space:nowrap;}
.distbar{display:flex;height:18px;border-radius:999px;overflow:hidden;background:var(--bg-300);gap:2px;}
.distbar span{display:block;height:100%;min-width:0;transition:filter .15s ease;}
.distbar span:hover{filter:brightness(1.07);}
.distbar span:first-child{border-radius:999px 0 0 999px;}
.distbar span:last-child{border-radius:0 999px 999px 0;}
.distbar span:only-child{border-radius:999px;}
.dlegend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px;font-size:12px;color:var(--text-500);}
.dlegend span{display:inline-flex;align-items:center;gap:7px;}
.dlegend i{width:9px;height:9px;border-radius:3px;display:inline-block;flex:none;}
.dlegend b{color:var(--text-800);font-weight:600;font-variant-numeric:tabular-nums;}
.lgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 18px;font-size:12px;color:var(--text-600);line-height:1.55;}
.lgi{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;}
.lgi .lgx{color:var(--text-500);}

/* ---------- toolbar ---------- */
.toolbar{position:sticky;top:0;z-index:40;margin-top:26px;padding:10px 0;
  background:linear-gradient(180deg,rgba(250,249,245,.96) 55%,rgba(250,249,245,0));}
.bar-inner{width:calc(100% - 56px);max-width:1504px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px 7px;align-items:center;
  padding:10px 14px;background:var(--popover);border:1px solid var(--border);border-radius:18px;box-shadow:var(--shadow-sm);}
.search{display:flex;align-items:center;gap:7px;flex:0 1 224px;min-width:172px;background:var(--bg-100);
  border:1px solid var(--border-100);border-radius:999px;padding:7px 10px 7px 13px;
  transition:border-color .15s ease,box-shadow .15s ease,background .15s ease;}
.search:focus-within{background:#fff;border-color:var(--brand-300);box-shadow:0 0 0 3px rgba(201,100,66,.13);}
.search svg{flex:none;color:var(--text-400);}
.search input{border:0;outline:0;background:transparent;width:100%;font-size:12.5px;color:var(--text-800);}
.search input::placeholder{color:var(--text-400);}
.search kbd{flex:none;font-family:var(--font-mono);font-size:9.5px;line-height:1;padding:3px 5px;border:1px solid var(--border);border-radius:5px;color:var(--text-400);background:var(--popover);}
.chips{display:flex;flex-wrap:wrap;gap:2px;padding:3px;background:var(--bg-200);border:1px solid var(--border-100);border-radius:999px;}
.chip{border:0;background:transparent;border-radius:999px;padding:5px 8px;font-size:11px;line-height:1.45;
  color:var(--text-500);cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:3px;
  transition:background .15s ease,color .15s ease,box-shadow .15s ease;}
.chip:hover{background:rgba(255,255,255,.75);color:var(--text-800);}
.chip.on{background:var(--popover);color:var(--brand-700);font-weight:600;box-shadow:var(--shadow-xs);}
.chip .c{font-family:var(--font-mono);font-size:9.5px;color:var(--text-400);font-weight:400;}
.chip.on .c{color:var(--brand-500);}
select{appearance:none;-webkit-appearance:none;border:1px solid var(--border-100);background-color:var(--bg-100);background-repeat:no-repeat;background-position:right 10px center;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%236e6d68' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E");
  padding:7px 26px 7px 11px;border-radius:999px;font-size:11.5px;color:var(--text-700);cursor:pointer;transition:border-color .15s,background-color .15s;}
select:hover{border-color:var(--border-400);background-color:var(--popover);}
select:focus-visible,button:focus-visible,a:focus-visible,.search input:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
.spacer{flex:1 1 auto;}
.btn{appearance:none;border:1px solid var(--border);background:var(--popover);color:var(--text-700);border-radius:10px;
  padding:7px 10px;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s,border-color .15s;}
.btn:hover{background:var(--bg-200);border-color:var(--border-400);}
.btn.primary{background:var(--primary);border-color:var(--primary);color:#fff;box-shadow:var(--shadow-xs);}
.btn.primary:hover{background:var(--brand-600);border-color:var(--brand-600);}
.btn.ghost{background:transparent;border-color:transparent;color:var(--text-500);}
.btn.ghost:hover{background:var(--bg-200);color:var(--text-700);}
.range-open{display:inline-flex;align-items:center;gap:4px;flex:none;}
.range-open input{width:56px;height:36px;border:1px solid var(--border);border-radius:9px;background:var(--popover);color:var(--text-700);font:inherit;font-size:13px;padding:0 4px;text-align:center;box-sizing:border-box;}
.range-open input:focus{outline:2px solid var(--brand-200);outline-offset:1px;border-color:var(--brand-400);}
.range-open .range-dash{color:var(--text-400);font-size:12px;}
.range-open .btn{padding-left:10px;padding-right:10px;}
html:not(.sort-score) .tg-pin{display:none;}

/* ---------- list card ---------- */
.list-wrap{padding-top:4px;padding-bottom:6px;}
.table-card{background:var(--popover);border:1px solid var(--border);border-radius:var(--radius-2xl);
  box-shadow:var(--shadow-sm);overflow:hidden;}
.card-head{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;padding:24px 26px 18px;}
.card-head .eyebrow{margin-bottom:6px;}
.card-title{margin:0;font-family:var(--font-display);font-size:30px;font-weight:500;letter-spacing:-.01em;line-height:1.12;color:var(--text-800);}
.card-title small{margin-left:10px;font-family:var(--font-sans);font-size:12.5px;font-weight:400;color:var(--text-400);letter-spacing:0;}
.count{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.02em;color:var(--text-500);white-space:nowrap;padding-bottom:4px;font-variant-numeric:tabular-nums;}
.tablewrap{width:100%;overflow:auto;max-height:calc(100vh - var(--barh,104px) - 26px);border-top:1px solid var(--border);scrollbar-width:thin;scrollbar-color:var(--border-400) transparent;}
.tablewrap::-webkit-scrollbar{width:10px;height:10px;}
.tablewrap::-webkit-scrollbar-thumb{background:var(--border-400);border-radius:999px;border:3px solid var(--popover);}
table{border-collapse:separate;border-spacing:0;width:100%;min-width:1472px;table-layout:fixed;background:var(--popover);}
/* explicit percentage column widths: fill 100% at every breakpoint (no right blank) */
#tbl col:nth-child(1){width:2.6950% !important;}
#tbl col:nth-child(2){width:9.6454% !important;}
#tbl col:nth-child(3){width:8.3688% !important;}
#tbl col:nth-child(4){width:8.7943% !important;}
#tbl col:nth-child(5){width:3.6879% !important;}
#tbl col:nth-child(6){width:4.2553% !important;}
#tbl col:nth-child(7){width:4.2553% !important;}
#tbl col:nth-child(8){width:6.2411% !important;}
#tbl col:nth-child(9){width:3.6879% !important;}
#tbl col:nth-child(10){width:3.9716% !important;}
#tbl col:nth-child(11){width:3.5461% !important;}
#tbl col:nth-child(12){width:4.5390% !important;}
#tbl col:nth-child(13){width:3.8298% !important;}
#tbl col:nth-child(14){width:14.7518% !important;}
#tbl col:nth-child(15){width:9.6454% !important;}
#tbl col:nth-child(16){width:3.6879% !important;}
#tbl col:nth-child(17){width:4.3972% !important;}
@media (max-width:1527px){
  #tbl col:nth-child(1){width:3.2040% !important;}
  #tbl col:nth-child(2){width:11.4671% !important;}
  #tbl col:nth-child(3){width:9.9494% !important;}
  #tbl col:nth-child(4){width:10.4553% !important;}
  #tbl col:nth-child(5){width:4.3845% !important;}
  #tbl col:nth-child(6){width:5.0590% !important;}
  #tbl col:nth-child(7){width:5.0590% !important;}
  #tbl col:nth-child(8){width:7.4199% !important;}
  #tbl col:nth-child(9){width:4.3845% !important;}
  #tbl col:nth-child(14){width:17.5379% !important;}
  #tbl col:nth-child(15){width:11.4671% !important;}
  #tbl col:nth-child(16){width:4.3845% !important;}
  #tbl col:nth-child(17){width:5.2277% !important;}
}
@media (max-width:1303px){
  #tbl col:nth-child(1){width:3.7624% !important;}
  #tbl col:nth-child(2){width:13.4653% !important;}
  #tbl col:nth-child(3){width:11.6832% !important;}
  #tbl col:nth-child(5){width:5.1485% !important;}
  #tbl col:nth-child(6){width:5.9406% !important;}
  #tbl col:nth-child(7){width:5.9406% !important;}
  #tbl col:nth-child(8){width:8.7129% !important;}
  #tbl col:nth-child(14){width:20.5941% !important;}
  #tbl col:nth-child(15){width:13.4653% !important;}
  #tbl col:nth-child(16){width:5.1485% !important;}
  #tbl col:nth-child(17){width:6.1386% !important;}
}
@media (max-width:1127px){
  #tbl col:nth-child(1){width:4.7382% !important;}
  #tbl col:nth-child(2){width:16.9576% !important;}
  #tbl col:nth-child(3){width:14.7132% !important;}
  #tbl col:nth-child(5){width:6.4838% !important;}
  #tbl col:nth-child(6){width:7.4813% !important;}
  #tbl col:nth-child(7){width:7.4813% !important;}
  #tbl col:nth-child(8){width:10.9726% !important;}
  #tbl col:nth-child(15){width:16.9576% !important;}
  #tbl col:nth-child(16){width:6.4838% !important;}
  #tbl col:nth-child(17){width:7.7307% !important;}
}
@media (max-width:900px){
  #tbl col:nth-child(1){width:6.0510% !important;}
  #tbl col:nth-child(2){width:21.6561% !important;}
  #tbl col:nth-child(3){width:18.7898% !important;}
  #tbl col:nth-child(6){width:9.5541% !important;}
  #tbl col:nth-child(8){width:14.0127% !important;}
  #tbl col:nth-child(15){width:21.6561% !important;}
  #tbl col:nth-child(16){width:8.2803% !important;}
}

thead th{position:sticky;top:0;z-index:20;background:#f7f5f0;text-align:left;padding:10px 6px 9px;
  border-bottom:1px solid var(--border-400);vertical-align:bottom;white-space:normal;line-height:1.2;}
.th-en{display:block;margin-bottom:3px;font-family:var(--font-mono);font-size:8px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--text-400);white-space:nowrap;}
.th-zh{display:block;font-family:var(--font-sans);font-size:12px;font-weight:600;color:var(--text-700);white-space:nowrap;}
thead th.num{text-align:right;}
thead th.ctr{text-align:center;}
tbody td{padding:9px 8px;border-bottom:1px solid #f0eee8;vertical-align:middle;}
tbody tr.row{cursor:pointer;transition:background .12s ease;}
tbody tr.row:hover{background:var(--brand-50);}
tbody tr.row:last-child td{border-bottom:none;}
td.num{text-align:right;font-size:12px;color:var(--text-700);font-variant-numeric:tabular-nums;white-space:nowrap;}
td.ctr{text-align:center;}
.c-no{font-family:var(--font-mono);font-size:10.5px !important;color:var(--text-400) !important;}
.c-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--text-800);}
.c-h{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.c-h a{font-size:12.5px;font-weight:600;color:var(--brand-700);text-decoration:underline;text-decoration-color:var(--brand-200);text-underline-offset:3px;transition:color .15s,text-decoration-color .15s;}
.c-h a:hover{color:var(--brand-500);text-decoration-color:var(--brand-500);}
.c-url{overflow:hidden;}
.c-url a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--text-400);text-decoration:none;}
.c-url a:hover{color:var(--brand-700);text-decoration:underline;}
.vbadge{display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:999px;background:var(--brand-100);
  border:1px solid var(--brand-200);color:var(--brand-800);font-size:10px;font-weight:600;white-space:nowrap;line-height:1.4;}
.ratio{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}
.rbar{display:inline-block;width:28px;height:5px;border-radius:999px;background:var(--bg-400);overflow:hidden;}
.rbar span{display:block;height:100%;border-radius:999px;background:var(--text-300);}
.rnum{font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--text-500);}
.ratio.r-good .rbar span{background:var(--success-500);}
.ratio.r-good .rnum{color:var(--success-700);font-weight:600;}
.ratio.r-ok .rbar span{background:var(--brand-500);}
.ratio.r-ok .rnum{color:var(--brand-700);font-weight:600;}
.ratio.r-off .rbar span{background:var(--text-300);}
.c-j{font-size:11.5px;color:var(--text-500);white-space:nowrap;font-variant-numeric:tabular-nums;}
.c-loc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:var(--text-500);}
.c-desc{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;
  font-family:var(--font-serif);font-size:12px;line-height:1.55;color:var(--text-600);}
.c-tags{line-height:1.3;}
.tg{display:inline-block;padding:1.5px 7px;border-radius:999px;margin:0 3px 3px 0;font-size:10px;line-height:1.6;white-space:nowrap;font-weight:500;}
.tg-blue{background:var(--brand-100);color:var(--brand-800);}
.tg-purple{background:#ece8fb;color:#5a47a8;}
.tg-green{background:var(--success-100);color:var(--success-700);}
.tg-teal{background:var(--bg-200);color:var(--brand-700);border:1px solid var(--brand-200);}
.tg-gray{background:var(--bg-300);color:var(--text-600);}
.score{display:inline-block;padding:2px 7px;border-radius:8px;font-size:11.5px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.45;}
.score.s-high{background:var(--success-100);color:var(--success-700);}
.score.s-mid{background:var(--brand-100);color:var(--brand-800);}
.score.s-low{background:var(--bg-300);color:var(--text-500);}
.myf-yes{display:inline-block;padding:1px 8px;border-radius:999px;background:var(--brand-500);color:#fff;font-size:10.5px;font-weight:600;line-height:1.6;}
.myf-no{font-size:11.5px;color:var(--text-300);}
.c-open{white-space:nowrap;}
.openbtn{display:inline-block;padding:3px 9px;border:1px solid var(--border-400);border-radius:999px;background:var(--popover);
  color:var(--text-700);font-size:11px;font-weight:500;text-decoration:none;white-space:nowrap;transition:all .15s ease;}
.openbtn:hover{background:var(--primary);border-color:var(--primary);color:#fff;}
.table-foot{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 26px 15px;border-top:1px solid var(--border-100);font-size:11.5px;color:var(--text-400);}
.table-foot a{color:var(--brand-700);}

/* ---------- floating follow card (visible on every page) ---------- */
/* compact circular FAB; expands on hover/focus so it never covers content */
.follow-card{position:fixed;right:22px;bottom:22px;z-index:70;display:flex;align-items:center;justify-content:center;gap:0;
  width:54px;height:54px;padding:6px;background:rgba(255,255,255,.95);border:1px solid var(--border);border-radius:999px;
  box-shadow:0 10px 28px rgba(61,57,41,.20),var(--shadow-sm);backdrop-filter:blur(12px);text-decoration:none;
  color:var(--text-800);overflow:hidden;transition:width .28s cubic-bezier(.34,1.56,.64,1),border-radius .22s ease,padding .22s ease,gap .22s ease,transform .18s ease,box-shadow .2s ease;}
.follow-card:hover,.follow-card:focus-visible{width:auto;justify-content:flex-start;gap:10px;border-radius:20px;padding:8px 12px 8px 8px;
  transform:translateY(-2px);border-color:var(--brand-300);box-shadow:0 14px 36px rgba(61,57,41,.24);}
.fc-avatar{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:#0a1525;color:#fff;
  display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:19px;font-weight:500;}
.fc-avatar img{width:100%;height:100%;object-fit:cover;display:block;}
.fc-text{display:none;flex-direction:column;line-height:1.2;min-width:0;}
.fc-btn{display:none;align-items:center;gap:5px;height:30px;padding:0 12px;border-radius:999px;
  background:var(--text-800);color:#fff;font-size:12px;font-weight:600;white-space:nowrap;}
.fc-btn svg{width:12px;height:12px;fill:currentColor;flex:none;}
.follow-card:hover .fc-text,.follow-card:focus-visible .fc-text{display:flex;}
.follow-card:hover .fc-btn,.follow-card:focus-visible .fc-btn{display:inline-flex;background:var(--brand-500);}
.fc-kicker{font-family:var(--font-mono);font-size:8.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--brand-600);}
.fc-handle{font-family:var(--font-sans);font-size:13px;font-weight:600;color:var(--text-800);white-space:nowrap;}

/* ---------- pager ---------- */
.pager{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;padding:22px 12px 30px;}
.pager button{border:1px solid var(--border);background:var(--popover);color:var(--text-600);border-radius:10px;
  padding:6px 11px;font-size:12px;cursor:pointer;min-width:34px;transition:background .15s ease;}
.pager button:hover{background:var(--bg-200);}
.pager button.on{background:var(--primary);border-color:var(--primary);color:#fff;font-weight:600;}
.pager button:disabled{opacity:.35;cursor:default;}
.pager .dots{color:var(--text-400);}
.pager .jump{display:flex;align-items:center;gap:5px;margin-left:8px;font-size:12px;color:var(--muted-foreground);}
.pager .jump input{width:54px;padding:5px 7px;border:1px solid var(--border);border-radius:8px;font-size:12px;background:var(--popover);color:var(--foreground);}

/* ---------- footer ---------- */
.foot{border-top:1px solid var(--border);padding:26px 0 100px;color:var(--text-500);font-size:12px;line-height:1.85;}
.foot .wrap{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;}
.foot-main{max-width:900px;}
.foot b{font-weight:600;color:var(--text-700);}
.foot-side{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;color:var(--text-400);text-transform:uppercase;white-space:nowrap;padding-top:3px;}
#toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(16px);background:var(--foreground);color:var(--background);
  padding:10px 18px;border-radius:999px;font-size:12.5px;opacity:0;pointer-events:none;transition:.25s;z-index:99;box-shadow:var(--shadow-lg);}
#toast.show{opacity:1;transform:translateX(-50%);}

@media (max-width:1527px){
  table{min-width:1248px;}
  #tbl col:nth-child(10),#tbl th:nth-child(10),#tbl td:nth-child(10),
  #tbl col:nth-child(11),#tbl th:nth-child(11),#tbl td:nth-child(11),
  #tbl col:nth-child(12),#tbl th:nth-child(12),#tbl td:nth-child(12),
  #tbl col:nth-child(13),#tbl th:nth-child(13),#tbl td:nth-child(13){display:none;}
}
@media (max-width:1303px){
  table{min-width:1072px;}
  #tbl col:nth-child(4),#tbl th:nth-child(4),#tbl td:nth-child(4),
  #tbl col:nth-child(9),#tbl th:nth-child(9),#tbl td:nth-child(9){display:none;}
}
@media (max-width:1250px){
  .stats{grid-template-columns:repeat(3,minmax(0,1fr));}
  .hero-grid{grid-template-columns:1fr;gap:26px;}
  .hero-copy{order:1;}
  .profile-card{order:2;max-width:460px;}
}
@media (max-width:1127px){
  table{min-width:864px;}
  #tbl col:nth-child(14),#tbl th:nth-child(14),#tbl td:nth-child(14){display:none;}
}
@media (max-width:980px){
  .panels{grid-template-columns:1fr;}
}
@media (max-width:900px){
  .wrap{padding:0 16px;}
  .bar-inner{width:calc(100% - 32px);}
  table{min-width:690px;}
  #tbl col:nth-child(5),#tbl th:nth-child(5),#tbl td:nth-child(5),
  #tbl col:nth-child(7),#tbl th:nth-child(7),#tbl td:nth-child(7),
  #tbl col:nth-child(17),#tbl th:nth-child(17),#tbl td:nth-child(17){display:none;}
}
@media (max-width:760px){
  .wrap{padding:0 16px;}
  .bar-inner{width:calc(100% - 32px);padding:9px 10px;border-radius:14px;}
  .stats{grid-template-columns:repeat(2,minmax(0,1fr));}
  .hero{padding:16px 0 26px;}
  h1{font-size:36px;}
  .card-head{flex-direction:column;align-items:flex-start;gap:8px;padding:20px 18px 14px;}
  .lead{font-size:15px;}
  .lgrid{grid-template-columns:1fr;}
  .brandsub{display:none;}
  .chips{border-radius:16px;}
}
@media (max-width:600px){
  .follow-card{right:12px;bottom:12px;width:50px;height:50px;padding:5px;}
  .fc-avatar{width:34px;height:34px;border-radius:10px;}
  .fc-kicker{display:none;}
  .fc-handle{font-size:12.5px;}
}

/* ---------- mobile: table becomes a clean card list, no horizontal scroll ---------- */
@media (max-width:760px){
  .stats .stat:first-child{grid-column:1 / -1;}
  .follow-card{display:none !important;}
}
@media (max-width:680px){
  .table-card{border-radius:18px;}
  .card-head{padding:18px 16px 14px;gap:6px;}
  .card-title{font-size:26px;}
  .card-title small{display:block;margin:6px 0 0;font-size:12px;line-height:1.5;}
  .count{padding-bottom:0;font-size:10px;}
  .tablewrap{max-height:none;overflow:visible;border-top:1px solid var(--border);}
  #tbl{display:block;width:100%;min-width:0 !important;border-collapse:separate;}
  #tbl colgroup,#tbl thead{display:none;}
  #tbl tbody{display:block;}
  #tbl tr.row{display:grid;grid-template-columns:22px auto minmax(0,1fr) auto auto auto;
    grid-template-areas:
      "no name name name name score"
      "handle handle handle handle blue open"
      "fans fans following following ratio ratio"
      "tags tags tags tags tags tags"
      "desc desc desc desc desc desc";
    column-gap:8px;row-gap:7px;align-items:center;padding:14px 14px 13px;border-bottom:1px solid var(--border);cursor:pointer;}
  #tbl tr.row:hover{background:var(--brand-50);}
  #tbl tr.row:last-child{border-bottom:0;}
  #tbl tr.row>td{display:block !important;width:auto !important;min-width:0;padding:0;border:0;text-align:left !important;white-space:normal;background:transparent !important;}
  #tbl tr.row>td:nth-child(4),#tbl tr.row>td:nth-child(9),#tbl tr.row>td:nth-child(10),#tbl tr.row>td:nth-child(11),#tbl tr.row>td:nth-child(12),#tbl tr.row>td:nth-child(13){display:none !important;}
  #tbl tr.row>td.c-no{grid-area:no;width:22px !important;height:22px;border-radius:50%;background:var(--bg-200) !important;color:var(--text-500) !important;font-family:var(--font-mono);font-size:10px !important;display:flex !important;align-items:center;justify-content:center;}
  #tbl tr.row>td.c-name{grid-area:name;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #tbl tr.row .nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--font-display);font-size:16px;font-weight:500;line-height:1.3;color:var(--text-800);}
  #tbl tr.row>td:nth-child(16){grid-area:score;justify-self:end;}
  #tbl tr.row>td.c-h{grid-area:handle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #tbl tr.row>td.c-h a{font-size:12.5px;font-weight:600;}
  #tbl tr.row>td.ctr{grid-area:blue;justify-self:end;display:inline-flex !important;align-items:center;justify-content:flex-end;}
  #tbl tr.row>td.c-open{grid-area:open;justify-self:end;display:inline-flex !important;}
  #tbl tr.row>td:nth-child(6){grid-area:fans;}
  #tbl tr.row>td:nth-child(7){grid-area:following;}
  #tbl tr.row>td:nth-child(8){grid-area:ratio;justify-self:end;}
  #tbl tr.row>td:nth-child(6),#tbl tr.row>td:nth-child(7),#tbl tr.row>td:nth-child(8){font-size:11.5px;color:var(--text-600);font-variant-numeric:tabular-nums;white-space:nowrap;display:flex !important;align-items:center;gap:4px;min-width:0;}
  #tbl tr.row>td:nth-child(6)::before,#tbl tr.row>td:nth-child(7)::before,#tbl tr.row>td:nth-child(8)::before{content:attr(data-label);font-family:var(--font-mono);font-size:9px;letter-spacing:.02em;color:var(--text-400);font-weight:500;}
  #tbl tr.row>td:nth-child(8) .ratio{font-variant-numeric:tabular-nums;}
  #tbl tr.row>td:nth-child(8) .rbar{width:24px;}
  #tbl tr.row>td.c-tags{grid-area:tags;line-height:1.4;}
  #tbl tr.row>td.c-desc{grid-area:desc;display:-webkit-box !important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.55;}
  .openbtn{padding:4px 10px;font-size:11.5px;}
  .table-foot{padding:12px 16px 14px;font-size:11px;line-height:1.6;}
  .pager{padding:18px 4px 24px;gap:5px;}
  .pager button{padding:6px 9px;font-size:11.5px;min-width:32px;}
  .pager .jump{margin-left:0;flex:1 1 100%;justify-content:center;margin-top:6px;}
}

@media (max-width:680px){
  .toolbar{position:static;top:auto;margin-top:16px;padding:0;background:none;z-index:auto;}
  .bar-inner{width:calc(100% - 32px);gap:7px 6px;padding:10px;border-radius:16px;}
  .search{flex:1 1 100%;min-width:0;box-sizing:border-box;}
  .chips{flex:1 1 100%;border-radius:14px;padding:3px;gap:1px;}
  .chip{padding:6px 8px;}
  .toolbar select{flex:1 1 auto;min-width:0;padding:7px 24px 7px 10px;font-size:11px;}
  #copyh{flex:1 1 100%;border:1px solid var(--border);background:var(--bg-100);border-radius:10px;padding:7px 10px;color:var(--text-600);font-size:11.5px;text-align:center;}
  #copyh:hover{background:var(--bg-200);color:var(--text-800);}
  .stats .stat-d{text-wrap:balance;}
}
@media print{
  .toolbar,.pager,.hero::before,.hero::after,.follow-card{display:none;}
  .tablewrap{max-height:none;overflow:visible;}
}
"""

# ------------------------------------------------------------------ JS
JS = r"""
(function () {
  var tb = document.getElementById('tb');
  var all = Array.prototype.slice.call(tb.querySelectorAll('tr.row'));
  var st = { q: '', chip: 'all', sort: 'score', page: 1, size: 100 };
  var elQ = document.getElementById('q'), elCount = document.getElementById('count'),
      elPager = document.getElementById('pager'), elSort = document.getElementById('sort'),
      elSize = document.getElementById('size'), elBar = document.getElementById('bar');
  var wrap = document.querySelector('.tablewrap');
  var cur = [], pageRows = [];

  function setBarH() {
    if (elBar) document.documentElement.style.setProperty('--barh', (elBar.offsetHeight + 2) + 'px');
  }
  window.addEventListener('resize', setBarH); setBarH();

  function match(r) {
    var d = r.dataset;
    if (st.chip === 'kw' && d.kw !== '1') return false;
    if (st.chip === 'fr' && d.fr !== '1') return false;
    if (st.chip === 'high' && parseFloat(d.sc) < 60) return false;
    if (st.chip === 'near' && !(parseFloat(d.r) >= 0.8 && parseFloat(d.r) <= 1.25)) return false;
    if (st.q && d.s.indexOf(st.q) === -1) return false;
    return true;
  }
  var cmp = {
    score: function (a, b) { return b.dataset.sc - a.dataset.sc || a.dataset.i - b.dataset.i; },
    f: function (a, b) { return b.dataset.f - a.dataset.f; },
    r: function (a, b) { return Math.abs(Math.log(a.dataset.r)) - Math.abs(Math.log(b.dataset.r)); },
    st: function (a, b) { return b.dataset.st - a.dataset.st; },
    lk: function (a, b) { return b.dataset.lk - a.dataset.lk; },
    j: function (a, b) { return b.dataset.j.localeCompare(a.dataset.j); },
    i: function (a, b) { return a.dataset.i - b.dataset.i; }
  };

  function render() {
    setBarH(); wrap.scrollTop = 0;
    cur = all.filter(match).sort(cmp[st.sort] || cmp.score);
    if (st.sort === 'score') {
      var pinRows = cur.filter(function (r) { return r.dataset.pin === '1'; });
      if (pinRows.length) cur = pinRows.concat(cur.filter(function (r) { return r.dataset.pin !== '1'; }));
    }
    document.documentElement.classList.toggle('sort-score', st.sort === 'score');
    var total = cur.length, pages = Math.max(1, Math.ceil(total / st.size));
    if (st.page > pages) st.page = pages;
    if (st.page < 1) st.page = 1;
    var start = (st.page - 1) * st.size;
    pageRows = cur.slice(start, start + st.size);
    all.forEach(function (r) { r.style.display = 'none'; });
    tb.innerHTML = '';
    var headCells = document.querySelectorAll('#tbl thead th');
    pageRows.forEach(function (r) {
      Array.prototype.forEach.call(r.children, function (td, idx) {
        var th = headCells[idx]; if (!th) return;
        var lab = th.querySelector('.th-zh') || th;
        td.setAttribute('data-label', (lab.textContent || '').trim());
      });
      r.style.display = ''; tb.appendChild(r);
    });
    elCount.textContent = total
      ? '第 ' + (start + 1) + '–' + (start + pageRows.length) + ' 条 · 共 ' + total.toLocaleString() + ' 条 · 第 ' + st.page + ' / ' + pages + ' 页'
      : '没有匹配的账号';
    var html = '', p = st.page;
    html += '<button data-p="1"' + (p === 1 ? ' disabled' : '') + '>« 首页</button>';
    html += '<button data-p="' + (p - 1) + '"' + (p === 1 ? ' disabled' : '') + '>‹ 上一页</button>';
    var nums = [];
    for (var k = 2; k <= pages - 1; k++) {
      if (Math.abs(k - p) <= 2) nums.push(k);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    [1].concat(nums, pages > 1 ? [pages] : []).forEach(function (n) {
      if (n === '…') html += '<span class="dots">…</span>';
      else html += '<button data-p="' + n + '"' + (n === p ? ' class="on"' : '') + '>' + n + '</button>';
    });
    html += '<button data-p="' + (p + 1) + '"' + (p === pages ? ' disabled' : '') + '>下一页 ›</button>';
    html += '<button data-p="' + pages + '"' + (p === pages ? ' disabled' : '') + '>末页 »</button>';
    html += '<span class="jump">跳到 <input id="jump" type="number" min="1" max="' + pages + '" value="' + p + '"> 页</span>';
    elPager.innerHTML = html;
    var jump = document.getElementById('jump');
    if (jump) jump.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { st.page = Math.min(pages, Math.max(1, parseInt(jump.value) || 1)); render(); }
    });
  }

  elPager.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]');
    if (!b || b.disabled) return;
    st.page = parseInt(b.dataset.p); render();
  });

  var timer = null;
  elQ.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { st.q = elQ.value.trim().toLowerCase(); st.page = 1; render(); }, 120);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== elQ) { e.preventDefault(); elQ.focus(); }
    if (e.key === 'Escape' && document.activeElement === elQ) { elQ.value = ''; st.q = ''; st.page = 1; render(); elQ.blur(); }
  });
  document.getElementById('chips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    Array.prototype.forEach.call(this.querySelectorAll('.chip'), function (c) { c.classList.remove('on'); });
    b.classList.add('on'); st.chip = b.dataset.chip; st.page = 1; render();
  });
  elSort.addEventListener('change', function () { st.sort = elSort.value; st.page = 1; render(); });
  elSize.addEventListener('change', function () { st.size = parseInt(elSize.value); st.page = 1; render(); });

  tb.addEventListener('click', function (e) {
    if (e.target.closest('a, button, input, select')) return;
    if (window.getSelection && window.getSelection().toString()) return;
    var tr = e.target.closest('tr.row'); if (!tr) return;
    window.open(tr.dataset.url, '_blank', 'noopener');
  });

  function openOne(url) {
    if (!url) return false;
    try { var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) {} return true; } } catch (e) {}
    try { var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 0); } catch (e) {}
    return false;
  }
  function openBatch(rows) {
    if (!rows || !rows.length) { toast('没有可打开的账号'); return; }
    var n = 0;
    // synchronous inside the click handler so browsers keep the user gesture for every tab
    rows.forEach(function (r) {
      var url = r.dataset.url || (r.querySelector('a.openbtn') ? r.querySelector('a.openbtn').href : '');
      if (url) { openOne(url); n++; }
    });
    toast('已尝试在新标签页打开 ' + n + ' 个；如只弹出部分，请允许本页弹出窗口');
  }
  document.getElementById('open10').addEventListener('click', function () { openBatch(cur.slice(0, 10)); });
  document.getElementById('openall').addEventListener('click', function () { openBatch(pageRows); });
  var rangeFrom = document.getElementById('rangeFrom'), rangeTo = document.getElementById('rangeTo'), openRangeBtn = document.getElementById('openRange');
  if (openRangeBtn && rangeFrom && rangeTo) {
    openRangeBtn.addEventListener('click', function () {
      var total = cur.length, a = parseInt(rangeFrom.value, 10), b = parseInt(rangeTo.value, 10);
      if (!isFinite(a) || !isFinite(b) || a < 1 || b < a || b > total) { toast('请输入有效区间（1–' + total + '，起始 ≤ 结束）'); return; }
      openBatch(cur.slice(a - 1, b));
    });
    [rangeFrom, rangeTo].forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); openRangeBtn.click(); } }); });
  }

  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  document.getElementById('copyh').addEventListener('click', function () {
    var txt = cur.map(function (r) { return r.dataset.sn; }).join('\n');
    function done() { toast('已复制当前筛选结果 ' + cur.length + ' 个 Handle'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt, done); });
    else fallback(txt, done);
  });
  function fallback(txt, done) {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请手动选择'); }
    document.body.removeChild(ta);
  }
  // author cards (profile card + floating follow card): open the profile AND send the follow intent in one click
  function authorCardClick(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    if (window.getSelection && String(window.getSelection()).length) return;
    var card = e.currentTarget;
    var handleEl = document.querySelector('.follow-card .fc-handle');
    var author = handleEl ? handleEl.textContent.replace(/^@+/, '').trim() : '';
    var a = card.tagName === 'A' ? card : card.querySelector('a[href*="x.com"]');
    var profile = (a && a.href) || (author ? 'https://x.com/' + encodeURIComponent(author) : '');
    if (!author || !profile) return;
    e.preventDefault();
    var followUrl = 'https://x.com/intent/follow?screen_name=' + encodeURIComponent(author) +
      '&original_referer=' + encodeURIComponent(location.href) +
      '&ref_src=' + encodeURIComponent('twsrc^tfw|twcamp^buttonembed|twterm^follow|twgr^' + author);
    var wFollow = null, wProfile = null;
    var w = Math.max(520, Math.min(600, window.innerWidth - 80));
    var left = Math.round((window.screenX || 0) + Math.max(0, (window.innerWidth - w) / 2));
    var top = Math.round((window.screenY || 0) + 90);
    try { wFollow = window.open(followUrl, 'fbh_follow', 'popup=yes,width=' + w + ',height=420,left=' + left + ',top=' + top); if (wFollow) wFollow.opener = null; } catch (err) {}
    try { wProfile = window.open(profile, '_blank'); if (wProfile) wProfile.opener = null; } catch (err) {}
    // always open NEW windows/tabs; never navigate the dashboard away
    function spawnNew(url) {
      try { var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.display = 'none';
        document.body.appendChild(a); a.click(); setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 0); } catch (err) {}
    }
    if (!wFollow) spawnNew(followUrl);
    if (!wProfile) spawnNew(profile);
    toast('正在打开 @' + author + ' 的主页，并同时提交关注请求…');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.profile-card, .follow-card'), function (card) {
    card.addEventListener('click', authorCardClick);
  });
  render();
})();
"""

# ------------------------------------------------------------------ page
PAGE = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
__FAVICON__
<style>__CSS__</style>
</head>
<body>
<div class="page">

<header class="hero">
  <div class="wrap">
    <div class="brandbar">
      __BRAND_MARK__
      <div class="brand-id">
        <span class="brandname">Follow-back Hunter</span>
        <span class="brandsub">Editorial Dashboard</span>
      </div>
      <span class="issue">数据快照 · __SNAPSHOT__</span>
    </div>
    <div class="hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">Follow-back Blue-Check Index</p>
        <h1>回关型蓝V账号名单<span class="dot">.</span></h1>
        <p class="lead">为 <a href="__ME_URL__" target="_blank" rel="noopener noreferrer">@__ME__</a> 筛出的中文区蓝V候选。未关注 · 粉丝数≈关注数 · 简介明示互关或交友，共 <b>__N__</b> 位，按回关信号分从高到低排列。</p>
        <div class="htags">
          <span class="htag"><i style="background:var(--brand-500)"></i>中文区</span>
          <span class="htag"><i style="background:var(--brand-400)"></i>蓝V 认证</span>
          <span class="htag"><i style="background:var(--success-500)"></i>未关注</span>
          <span class="htag"><i style="background:var(--chart-2)"></i>粉丝 ≈ 关注</span>
          <span class="htag"><i style="background:var(--text-400)"></i>互关 / 交友</span>
        </div>
      </div>
      <aside class="profile-card" aria-label="账号与数据说明">
        <a class="pc-cta" href="__AUTHOR_URL__" target="_blank" rel="noopener noreferrer">点击关注作者 <span>↗</span></a>
        <div class="pc-top">
          <span class="pc-avatar">__AVATAR_BIG__</span>
          <div class="pc-id">
            <div class="pc-name">__AUTHOR_NAME__<span class="pc-role">作者账号</span></div>
            <a class="pc-handle" href="__AUTHOR_URL__" target="_blank" rel="noopener noreferrer">@__AUTHOR__ <span>↗</span></a>
          </div>
        </div>
        <div class="pc-meta">
          <div><span class="k">Source</span><span class="v">FxTwitter API v2</span></div>
          <div><span class="k">Snapshot</span><span class="v">__SNAPSHOT__</span></div>
          <div style="grid-column:1 / -1"><span class="k">Screened</span><span class="v small">__POOL_NOTE__</span></div>
          <div style="grid-column:1 / -1"><span class="k">Sort</span><span class="v">回关信号分 ↓</span></div>
        </div>
      </aside>
    </div>
  </div>
</header>

<main class="wrap">
  <section class="stats" aria-label="名单统计">
    __CARDS__
  </section>

  <section class="panels">
    <article class="panel">
      <div class="panel-head">
        <div>
          <p class="eyebrow" style="margin-bottom:5px">Distribution</p>
          <h2 class="panel-title">回关信号分分布</h2>
        </div>
        <span class="panel-note">满分 100</span>
      </div>
      <div class="distbar">__DIST__</div>
      <div class="dlegend">__DIST_LEGEND__</div>
    </article>
    <article class="panel">
      <div class="panel-head">
        <div>
          <p class="eyebrow" style="margin-bottom:5px">Reading key</p>
          <h2 class="panel-title">颜色与标签说明</h2>
        </div>
        <span class="panel-note">悬停表头可看列释义</span>
      </div>
      <div class="lgrid">
        <div class="lgi"><span class="vbadge">✓ 蓝V</span><span class="lgx">X 认证账号（verification.verified）</span></div>
        <div class="lgi"><span class="tg tg-blue">互关词</span><span class="lgx">简介明示互关 / 必回 / 互fo / Followback</span></div>
        <div class="lgi"><span class="tg tg-purple">交友扩列</span><span class="lgx">简介含交友 / 扩列 / 找朋友</span></div>
        <div class="lgi"><span class="tg tg-gray">粉丝≈关注</span><span class="lgx">粉丝/关注比在区间内（≈ 1）</span></div>
        <div class="lgi"><span class="score s-high">高</span><span class="score s-mid">中</span><span class="score s-low">一般</span><span class="lgx">信号分 ≥70 / 55–69 / &lt;55</span></div>
        <div class="lgi"><span class="ratio r-good"><span class="rbar"><span style="width:56%"></span></span><span class="rnum">0.8–1.25</span></span><span class="lgx">绿条 · 最接近 1</span></div>
        <div class="lgi"><span class="ratio r-ok"><span class="rbar"><span style="width:38%"></span></span><span class="rnum">0.65–1.55</span></span><span class="lgx">橙条 · 区间边缘</span></div>
        <div class="lgi"><span class="ratio r-off"><span class="rbar"><span style="width:22%"></span></span><span class="rnum">区间外</span></span><span class="lgx">灰色 · 靠互关词放宽入选</span></div>
      </div>
    </article>
  </section>
</main>

<div class="toolbar" id="bar">
  <div class="bar-inner">
    <label class="search">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.6 15.6L21 21"/></svg>
      <input id="q" placeholder="搜索 昵称 / Handle / 简介…" autocomplete="off" aria-label="搜索账号">
      <kbd>/</kbd>
    </label>
    <div class="chips" id="chips" role="group" aria-label="筛选">
      <button class="chip on" data-chip="all" type="button">全部<span class="c">__N__</span></button>
      <button class="chip" data-chip="kw" type="button">互关词<span class="c">__N_KW__</span></button>
      <button class="chip" data-chip="fr" type="button">交友扩列<span class="c">__N_FR__</span></button>
      <button class="chip" data-chip="high" type="button">高信号 ≥60<span class="c">__N_HIGH__</span></button>
      <button class="chip" data-chip="near" type="button">比 0.8–1.25<span class="c">__N_NEAR__</span></button>
    </div>
    <div class="spacer"></div>
    <select id="sort" aria-label="排序">
      <option value="score">排序：回关信号分 ↓</option>
      <option value="f">粉丝数 ↓</option>
      <option value="r">粉丝/关注比 最接近 1</option>
      <option value="st">发帖数 ↓</option>
      <option value="lk">获赞数 ↓</option>
      <option value="j">加入时间 ↓</option>
      <option value="i">序号 ↑</option>
    </select>
    <select id="size" aria-label="每页条数">
      <option value="50">50 / 页</option>
      <option value="100" selected>100 / 页</option>
      <option value="200">200 / 页</option>
      <option value="500">500 / 页</option>
      <option value="2000">全部</option>
    </select>
    <button class="btn" id="open10" type="button" title="在新标签页打开当前筛选/排序结果的前 10 个（被拦截时请允许本页弹出窗口）">打开前 10 个</button>
    <button class="btn primary" id="openall" type="button" title="在新标签页打开当前页全部">打开本页全部</button>
    <span class="range-open"><input id="rangeFrom" type="number" min="1" step="1" value="11" inputmode="numeric" aria-label="起始序号" title="起始序号"><span class="range-dash">–</span><input id="rangeTo" type="number" min="1" step="1" value="20" inputmode="numeric" aria-label="结束序号" title="结束序号"><button class="btn" id="openRange" type="button" title="打开当前筛选/排序结果的第 X–Y 个（可编辑）">打开区间</button></span>
    <button class="btn ghost" id="copyh" type="button" title="把当前筛选结果的全部 Handle 复制到剪贴板">复制 Handle</button>
  </div>
</div>

<main class="wrap list-wrap">
  <section class="table-card" aria-label="完整名单">
    <div class="card-head">
      <div>
        <p class="eyebrow">The List</p>
        <h2 class="card-title">完整名单<small>点击任意一行，直接打开 X 主页</small></h2>
      </div>
      <div class="count" id="count"></div>
    </div>
    <div class="tablewrap">
      <table id="tbl">
      <colgroup>
        <col><col><col><col><col><col><col><col><col>
        <col><col><col><col><col><col><col><col>
      </colgroup>
        <thead>
        <tr>
          <th title="按回关信号分排序后的序号"><span class="th-en">Index</span><span class="th-zh">#</span></th>
          <th title="账号昵称（纯文字，不显示账号头像）"><span class="th-en">Account</span><span class="th-zh">昵称</span></th>
          <th title="点击 @Handle 直接打开该账号的 X 主页"><span class="th-en">Handle</span><span class="th-zh">点击直达</span></th>
          <th title="主页链接 https://x.com/账号名"><span class="th-en">Profile</span><span class="th-zh">主页</span></th>
          <th class="ctr" title="X 蓝V认证：verification.verified = true"><span class="th-en">Verified</span><span class="th-zh">蓝V</span></th>
          <th class="num" title="粉丝数（followers）"><span class="th-en">Followers</span><span class="th-zh">粉丝数</span></th>
          <th class="num" title="关注数（following）"><span class="th-en">Following</span><span class="th-zh">关注数</span></th>
          <th title="粉丝数 ÷ 关注数，越接近 1 越像互关号；绿=0.8–1.25，橙=0.65–1.55，灰=靠互关词放宽入选"><span class="th-en">Ratio</span><span class="th-zh">粉丝/关注比</span></th>
          <th class="num" title="发帖数（statuses）"><span class="th-en">Posts</span><span class="th-zh">发帖数</span></th>
          <th class="num" title="获赞总数（likes）"><span class="th-en">Likes</span><span class="th-zh">获赞数</span></th>
          <th class="num" title="媒体帖子数（media_count）"><span class="th-en">Media</span><span class="th-zh">媒体数</span></th>
          <th title="账号加入 X 的时间（年月）"><span class="th-en">Joined</span><span class="th-zh">加入时间</span></th>
          <th title="账号资料里填写的地区"><span class="th-en">Location</span><span class="th-zh">地区</span></th>
          <th title="账号简介原文（回车已压成空格）"><span class="th-en">Bio</span><span class="th-zh">简介</span></th>
          <th title="回关信号：简介互关词 / 交友扩列 / 粉丝≈关注 / 近期帖命中"><span class="th-en">Signals</span><span class="th-zh">回关信号</span></th>
          <th class="num" title="回关信号分 0–100：互关词45 + 比例贴近25 + 近期帖20 + 活跃度10 + 粉丝量5"><span class="th-en">Score</span><span class="th-zh">信号分</span></th>
          <th class="ctr" title="在新标签页打开该账号的 X 主页"><span class="th-en">Open</span><span class="th-zh">操作</span></th>
        </tr>
        </thead>
        <tbody id="tb">
        __ROWS__
        </tbody>
      </table>
    </div>
    <div class="table-foot">
      <span>数据口径：__FOOT__</span>
      <span>悬停表头 / 标签 / 比例条可看完整释义</span>
    </div>
  </section>

  <div class="pager" id="pager"></div>
</main>

<footer class="foot">
  <div class="wrap">
    <div class="foot-main">
      <b>回关信号分：</b>互关词 45 + 粉丝关注比贴近 1 得 25 + 近期帖命中 20 + 活跃度 10 + 粉丝量 5（最高 105 封顶 100）。<br>
      <b>点击规则：</b>单击任意一行的 @Handle、主页 URL、「打开 ↗」按钮，或整行空白处 → 新标签页打开对应 X 主页。同目录 CSV：<b>followback___N___.csv</b>。
    </div>
    <div class="foot-side">x-followback-hunter<br>Official dashboard</div>
  </div>
</footer>

</div>
<div id="toast"></div>

<a class="follow-card" href="__AUTHOR_URL__" target="_blank" rel="noopener noreferrer" aria-label="关注作者 @__AUTHOR__">
  <span class="fc-avatar">__AVATAR_SMALL__</span>
  <span class="fc-text"><span class="fc-kicker">关注作者</span><span class="fc-handle">@__AUTHOR__</span></span>
  <span class="fc-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>关注</span>
</a>
<script>__JS__</script>
</body>
</html>
"""


def snapshot_of(fp, arg):
    if arg:
        return arg
    # manifest generated_at next to out/_data or out/
    for cand in (os.path.join(os.path.dirname(os.path.dirname(fp)), "_data", "manifest.json"),
                 os.path.join(os.path.dirname(os.path.dirname(fp)), "manifest.json"),
                 os.path.join(os.path.dirname(fp), "manifest.json")):
        if os.path.exists(cand):
            try:
                g = json.load(open(cand, encoding="utf-8-sig")).get("generated_at") or ""
                if g:
                    return g[:10]
            except Exception:
                pass
    try:
        return datetime.date.fromtimestamp(os.path.getmtime(fp)).strftime("%Y-%m-%d")
    except Exception:
        return datetime.date.today().strftime("%Y-%m-%d")


def card_html(c):
    if c.get("hero"):
        return ('<article class="stat stat-hero"><p class="stat-k">{k}</p><p class="stat-v">{v}</p>'
                '<p class="stat-l">{l}</p><p class="stat-h">{h}</p></article>').format(
                    k=c["k"], v=c["v"], l=c["l"], h=c["h"])
    return ('<article class="stat"><p class="stat-k"><i style="background:{dot}"></i>{k}</p>'
            '<p class="stat-v">{v}</p><p class="stat-l">{l}</p><p class="stat-h">{h}</p></article>').format(
                dot=c.get("dot", "var(--brand-500)"), k=c["k"], v=c["v"], l=c["l"], h=c["h"])


def build(sel, me, out_path, snapshot="", pool_size=0, eligible=0, me_name="", me_avatar=""):
    n = len(sel)
    kw = sum(1 for c in sel if c.get("kw_mutual"))
    fr = sum(1 for c in sel if c.get("kw_friend"))
    myf = 0  # neither follows the other: accounts that follow me are excluded from the list
    near = sum(1 for c in sel if 0.8 <= (c.get("ratio") or 0) <= 1.25)
    high = sum(1 for c in sel if (c.get("score") or 0) >= 60)
    med = int(statistics.median([c.get("followers") or 0 for c in sel])) if sel else 0
    snap = snapshot or "-"
    me_clean = (me or "").lstrip("@")
    name_clean = (me_name or "").strip() or me_clean
    av = avatar_src(me_avatar)
    brand_mark = ('<span class="mark logo"><svg viewBox="0 0 24 24" aria-hidden="true">'
                  '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68'
                  'l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></span>')
    if av:
        avatar_big = '<img src="%s" alt="">' % esc(av)
        avatar_small = avatar_big
    else:
        avatar_big = initial(name_clean, me_clean)
        avatar_small = avatar_big
    favicon = ('<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E'
               '%3Crect width=\'24\' height=\'24\' rx=\'5\' fill=\'%230f1419\'/%3E%3Cpath fill=\'%23fff\' '
               'd=\'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08'
               'l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z\'/%3E%3C/svg%3E">')

    cards = [
        {"hero": True, "k": "Total", "v": fmt(n), "l": "最终名单", "h": "蓝V · 双方互不关注 · 中文区"},
        {"dot": "#b05730", "k": "Mutual keywords", "v": fmt(kw), "l": "简介明示互关词", "h": "互关 / 回关 / 必回 / 互fo"},
        {"dot": "#9c87f5", "k": "Friend seeking", "v": fmt(fr), "l": "交友 / 扩列", "h": "简介含交友类表述"},
        {"dot": "#c96442", "k": "Near 1 : 1", "v": fmt(near), "l": "粉丝≈关注", "h": "粉丝/关注比 0.8–1.25"},
        {"dot": "#6e6d68", "k": "Median followers", "v": fmt(med), "l": "粉丝数中位数", "h": "高信号(≥60) " + fmt(high) + " 个"},
    ]
    cards_html = "".join(card_html(c) for c in cards)

    bins = [("80+", "#934828", 80, 10 ** 9), ("70–79", "#c96442", 70, 80),
            ("60–69", "#d6866a", 60, 70), ("<60", "#e0dacf", -10, 60)]
    dist = dlegend = ""
    for label, color, lo, hi in bins:
        cnt = sum(1 for c in sel if lo <= (c.get("score") or 0) < hi)
        pct = (100.0 * cnt / n) if n else 0
        dist += '<span style="width:%.2f%%;background:%s" title="%s 分：%d 个（%.1f%%）"></span>' % (pct, color, label, cnt, pct)
        dlegend += '<span><i style="background:%s"></i>%s 分 <b>%s</b></span>' % (color, label, fmt(cnt))

    # screened note
    if pool_size and eligible:
        pool_note = "%s → %s → %s" % (fmt(pool_size), fmt(eligible), fmt(n))
    elif pool_size:
        pool_note = "%s → %s" % (fmt(pool_size), fmt(n))
    else:
        pool_note = fmt(n) + " 位入选"

    title = "X 回关型蓝V名单 · %s · @%s" % (fmt(n), me_clean)
    foot = ("蓝V（verification.verified=true）· 中文区（中文主导）· 双方互不关注（不在 @%s 的 following 内，也不在 @%s 的 followers 内，按 id 与 handle 双匹配）· "
            "回关型（粉丝/关注比 0.65–1.55，或简介含互关/回关/必回/互fo/follow back，或交友/扩列）· 非受保护 · 发帖 ≥ 5。" % (esc(me_clean), esc(me_clean)))

    rows = "\n".join(row_html(i, c) for i, c in enumerate(sel, 1))
    author_avatar_html = '<img src="%s" alt="">' % AUTHOR_AVATAR_DATA_URI
    html_out = (PAGE.replace("__TITLE__", esc(title)).replace("__SNAPSHOT__", esc(snap))
                .replace("__FAVICON__", favicon)
                .replace("__BRAND_MARK__", brand_mark)
                .replace("__AVATAR_BIG__", author_avatar_html).replace("__AVATAR_SMALL__", author_avatar_html)
                .replace("__AUTHOR_URL__", AUTHOR_URL).replace("__AUTHOR__", AUTHOR_HANDLE).replace("__AUTHOR_NAME__", AUTHOR_NAME)
                .replace("__ME_URL__", esc("https://x.com/" + me_clean))
                .replace("__ME_NAME__", esc(name_clean))
                .replace("__ME__", esc(me_clean))
                .replace("__POOL_NOTE__", esc(pool_note))
                .replace("__N__", fmt(n)).replace("__N_KW__", fmt(kw)).replace("__N_FR__", fmt(fr))
                .replace("__N_MYF__", fmt(myf)).replace("__N_HIGH__", fmt(high)).replace("__N_NEAR__", fmt(near))
                .replace("__CARDS__", cards_html).replace("__DIST__", dist).replace("__DIST_LEGEND__", dlegend)
                .replace("__FOOT__", foot).replace("__ROWS__", rows)
                .replace("__CSS__", CSS).replace("__JS__", JS))
    common.ensure_dir(os.path.dirname(os.path.abspath(out_path)))
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html_out)
    return {"out": out_path, "bytes": os.path.getsize(out_path), "rows": html_out.count('<tr class="row"'),
            "anchors": html_out.count("<a "), "n": n, "kw": kw, "fr": fr, "myf": myf, "near": near, "high": high}


def find_final_json(out_dir, explicit=""):
    if explicit:
        return explicit
    cands = []
    for pat in (os.path.join(out_dir, "_data", "final_*.json"), os.path.join(out_dir, "final_*.json")):
        cands.extend(glob.glob(pat))
    if cands:
        return max(cands, key=os.path.getmtime)
    raise SystemExit("找不到 final_*.json（先跑 step4_build.py，或传 --json 路径）")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--json", default="", help="default: out/_data/final_*.json")
    ap.add_argument("--out", default="", help="default: out/followback_<n>.html")
    ap.add_argument("--me", default="", help="override @handle shown in the title")
    ap.add_argument("--me-name", default="", help="display name of the target account (profile card)")
    ap.add_argument("--me-avatar", default="", help="local image path or URL for the account avatar / brand mark")
    ap.add_argument("--snapshot", default="", help="snapshot date shown in hero, e.g. 2026-12-24")
    ap.add_argument("--pool-size", type=int, default=0)
    ap.add_argument("--eligible", type=int, default=0)
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    out_dir = cfg.get("out_dir") or "out"
    fp = find_final_json(out_dir, args.json)
    sel = json.load(open(fp, encoding="utf-8-sig"))
    me = args.me or cfg.get("me_handle") or "me"
    me_name = args.me_name or cfg.get("me_name") or ""
    me_avatar = args.me_avatar or cfg.get("me_avatar") or ""
    out = args.out or os.path.join(out_dir, "followback_%d.html" % len(sel))
    # try manifest for pool numbers when not passed
    pool, elig = args.pool_size, args.eligible
    for cand in (os.path.join(os.path.dirname(fp), "manifest.json"),
                 os.path.join(out_dir, "_data", "manifest.json"), os.path.join(out_dir, "manifest.json")):
        if os.path.exists(cand):
            try:
                m = json.load(open(cand, encoding="utf-8-sig"))
                pool = pool or int(m.get("pool_size") or 0)
                elig = elig or int(m.get("eligible") or 0)
            except Exception:
                pass
            break
    info = build(sel, me, out, snapshot_of(fp, args.snapshot), pool, elig, me_name=me_name, me_avatar=me_avatar)
    print("wrote %s  (%.2f MB)  rows=%d anchors=%d" %
          (info["out"], info["bytes"] / 1048576.0, info["rows"], info["anchors"]))
    print("stats: n=%d kw=%d fr=%d myf=%d near=%d high=%d" %
          (info["n"], info["kw"], info["fr"], info["myf"], info["near"], info["high"]))


if __name__ == "__main__":
    main()
