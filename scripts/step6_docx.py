# -*- coding: utf-8 -*-
"""step6_docx.py — Word version of the list, with real (clickable) hyperlinks.

    python scripts/step6_docx.py --config config.json [--json out/final_2000.json]

Word needs Ctrl+Click for hyperlinks and some builds block external links;
the HTML from step5 is the one-click option. Element order below follows the
OOXML schema (tblPr / trPr / rPr), otherwise Word reports the file as broken.
"""
import argparse
import glob
import html
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

try:
    from docx import Document
    from docx.shared import Pt, Cm, RGBColor
    from docx.enum.section import WD_ORIENT
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement
    from docx.opc.constants import RELATIONSHIP_TYPE as RT
except ImportError:
    print("需要 python-docx：pip install python-docx")
    raise SystemExit(1)

FONT = "Microsoft YaHei"
LINK_COLOR = "1D9BF0"
DARK = "0F1419"
GRAY = "536471"
HEAD_FILL = "1D9BF0"
BAND_FILL = "F2F8FD"

TBLPR_ORDER = ["tblStyle", "tblpPr", "tblOverlap", "bidiVisual", "tblStyleRowBandSize",
               "tblStyleColBandSize", "tblW", "jc", "tblCellSpacing", "tblInd", "tblBorders",
               "shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription", "tblPrChange"]


def style_run(run, size=9, bold=False, color=None, font=FONT):
    run.font.size = Pt(size)
    run.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    run.font.name = font
    rpr = run._element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.insert(0, rf)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(attr), font)


def add_par(doc, text="", size=9, bold=False, color=None, align=None,
            space_before=0, space_after=0, line=1.15):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if align is not None:
        p.alignment = align
    if text:
        style_run(p.add_run(text), size, bold, color)
    return p


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def set_text(cell, text, size=7, bold=False, color=None, align=None):
    p = cell.paragraphs[0]
    pf = p.paragraph_format
    pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.0
    if align is not None:
        p.alignment = align
    for r in list(p.runs):
        r._element.getparent().remove(r._element)
    style_run(p.add_run(str(text)), size, bold, color)


def set_link(cell, url, text, size=6.5):
    p = cell.paragraphs[0]
    pf = p.paragraph_format
    pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.0
    for r in list(p.runs):
        r._element.getparent().remove(r._element)
    r_id = p.part.relate_to(url, RT.HYPERLINK, is_external=True)
    h = OxmlElement("w:hyperlink"); h.set(qn("r:id"), r_id)
    r = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rf = OxmlElement("w:rFonts")
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia"):
        rf.set(qn(attr), FONT)
    rPr.append(rf)
    col = OxmlElement("w:color"); col.set(qn("w:val"), LINK_COLOR); rPr.append(col)
    sz = OxmlElement("w:sz"); sz.set(qn("w:val"), str(int(round(size * 2)))); rPr.append(sz)
    szcs = OxmlElement("w:szCs"); szcs.set(qn("w:val"), str(int(round(size * 2)))); rPr.append(szcs)
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); rPr.append(u)
    r.append(rPr)
    t = OxmlElement("w:t"); t.set(qn("xml:space"), "preserve"); t.text = text
    r.append(t); h.append(r); p._p.append(h)


def insert_ordered(parent, elem, order):
    tag = elem.tag.split("}")[1]
    idx = order.index(tag)
    for child in list(parent):
        ctag = child.tag.split("}")[1]
        if ctag in order and order.index(ctag) > idx:
            child.addprevious(elem)
            return
    parent.append(elem)


def table_setup(table, widths_cm, cell_margin=25):
    tblPr = table._tbl.tblPr
    for tag in ("tblLayout", "tblCellMar"):
        for old in tblPr.findall(qn("w:" + tag)):
            tblPr.remove(old)
    layout = OxmlElement("w:tblLayout"); layout.set(qn("w:type"), "fixed")
    insert_ordered(tblPr, layout, TBLPR_ORDER)
    mar = OxmlElement("w:tblCellMar")
    for side in ("top", "left", "bottom", "right"):
        e = OxmlElement("w:" + side)
        e.set(qn("w:w"), "30" if side in ("left", "right") else str(cell_margin))
        e.set(qn("w:type"), "dxa")
        mar.append(e)
    insert_ordered(tblPr, mar, TBLPR_ORDER)
    table.autofit = False
    for i, w in enumerate(widths_cm):
        table.columns[i].width = Cm(w)
        for cell in table.columns[i].cells:
            cell.width = Cm(w)


def row_no_split(row):
    row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))


def row_header(row):
    h = OxmlElement("w:tblHeader"); h.set(qn("w:val"), "true")
    row._tr.get_or_add_trPr().append(h)


def add_page_field(par):
    run = par.add_run()
    f1 = OxmlElement("w:fldChar"); f1.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = " PAGE "
    f2 = OxmlElement("w:fldChar"); f2.set(qn("w:fldCharType"), "end")
    run._r.append(f1); run._r.append(instr); run._r.append(f2)
    style_run(run, 8, False, GRAY)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--json", default="")
    args = ap.parse_args()
    cfg = common.load_config(args.config)
    if args.json:
        fp = args.json
    else:
        cands = glob.glob(os.path.join(cfg["out_dir"], "_data", "final_*.json")) or \
            glob.glob(os.path.join(cfg["out_dir"], "final_*.json"))
        fp = max(cands, key=os.path.getmtime)
    s = json.load(open(fp, encoding="utf-8-sig"))
    N = len(s)
    me = cfg["me_handle"]

    doc = Document()
    sec = doc.sections[0]
    sec.orientation = WD_ORIENT.LANDSCAPE
    sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
    sec.left_margin = sec.right_margin = Cm(0.8)
    sec.top_margin = Cm(1.0); sec.bottom_margin = Cm(0.9)
    normal = doc.styles["Normal"]
    normal.font.name = FONT; normal.font.size = Pt(9)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

    fpgh = sec.footer.paragraphs[0]
    fpgh.alignment = WD_ALIGN_PARAGRAPH.CENTER
    style_run(fpgh.add_run("X 回关型蓝V名单 · %d · 第 " % N), 8, False, GRAY)
    add_page_field(fpgh)
    style_run(fpgh.add_run(" 页"), 8, False, GRAY)

    add_par(doc, "X 回关型蓝V名单 · %d" % N, size=24, bold=True, color=DARK, space_after=4)
    add_par(doc, "中文区 · 蓝V · 未关注（@%s） · 粉丝≈关注 / 简介明示互关" % me, size=12, color=GRAY, space_after=8)
    add_par(doc, "数据源 fxtwitter API v2（公开接口）· 共 %d 条 · 按回关信号分降序" % N, size=9.5, color=GRAY, space_after=10)

    add_par(doc, "一、统计", size=13, bold=True, color=DARK, space_after=4)
    stats = [
        ("名单条数", format(N, ",")),
        ("简介明示互关词", format(sum(1 for c in s if c["kw_mutual"]), ",")),
        ("含交友 / 扩列词", format(sum(1 for c in s if c["kw_friend"]), ",")),
        ("近期帖命中互关词", format(sum(1 for c in s if c.get("post_kw")), ",")),
        ("已关注我", format(sum(1 for c in s if c.get("already_follows_me")), ",")),
        ("粉丝/关注比 0.8–1.25", format(sum(1 for c in s if 0.8 <= c["ratio"] <= 1.25), ",")),
        ("粉丝数中位 / 最大", "%s / %s" % (format(sorted(c["followers"] for c in s)[N // 2], ","), format(max(c["followers"] for c in s), ","))),
    ]
    st = doc.add_table(rows=0, cols=2)
    st.style = "Table Grid"
    for k, v in stats:
        row = st.add_row()
        set_text(row.cells[0], k, size=9, bold=True, color=DARK)
        set_text(row.cells[1], v, size=9, color=DARK)
        shade(row.cells[0], "F2F8FD")
        row_no_split(row)
    table_setup(st, [9.0, 12.0])

    add_par(doc, "二、用法", size=13, bold=True, color=DARK, space_before=8, space_after=4)
    for t in [
        "点击「Handle」或「主页」列的蓝色文字打开对应的 X 主页（Word 按住 Ctrl 再点；WPS 直接单击）。",
        "整张表按「回关信号分」从高到低排列，序号 1 优先。",
        "「已关注我=是」表示对方已经在关注你，回关即互关。",
        "同目录另有点击直达 HTML、Excel、CSV、纯 handle 列表与备选池。",
    ]:
        add_par(doc, "• " + t, size=9.5, color=DARK, space_after=2)

    doc.add_page_break()
    add_par(doc, "三、完整名单（%d 条）" % N, size=15, bold=True, color=DARK, space_after=2)
    add_par(doc, "按回关信号分降序 · 点击 Handle 或 主页 直达 X · 表头每页重复", size=8.5, color=GRAY, space_after=5)

    cols = common.CSV_FIELDS
    widths = [0.78, 2.45, 2.55, 4.25, 0.68, 1.12, 1.12, 0.86, 0.92, 1.02, 1.48, 4.55, 2.95, 0.86, 0.90]
    tbl = doc.add_table(rows=1, cols=len(cols))
    tbl.style = "Table Grid"; tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = tbl.rows[0]
    row_no_split(hdr); row_header(hdr)
    for i, name in enumerate(cols):
        c = hdr.cells[i]
        set_text(c, name, size=7.5, bold=True, color="FFFFFF",
                 align=WD_ALIGN_PARAGRAPH.CENTER if i not in (1, 11) else WD_ALIGN_PARAGRAPH.LEFT)
        shade(c, HEAD_FILL)
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER

    for idx, c in enumerate(s, 1):
        row = tbl.add_row()
        row_no_split(row)
        cells = row.cells
        set_text(cells[0], idx, size=7, align=WD_ALIGN_PARAGRAPH.CENTER)
        set_text(cells[1], c["name"], size=7)
        set_link(cells[2], c["url"], "@" + c["screen_name"], size=6.5)
        set_link(cells[3], c["url"], c["url"], size=6.2)
        set_text(cells[4], "是", size=7, align=WD_ALIGN_PARAGRAPH.CENTER)
        set_text(cells[5], c["followers"], size=7, align=WD_ALIGN_PARAGRAPH.RIGHT)
        set_text(cells[6], c["following"], size=7, align=WD_ALIGN_PARAGRAPH.RIGHT)
        set_text(cells[7], "%.3f" % c["ratio"], size=7, align=WD_ALIGN_PARAGRAPH.RIGHT)
        set_text(cells[8], c["statuses"], size=7, align=WD_ALIGN_PARAGRAPH.RIGHT)
        set_text(cells[9], c["joined"], size=7, align=WD_ALIGN_PARAGRAPH.CENTER)
        set_text(cells[10], c["location"], size=7)
        set_text(cells[11], c["description"], size=6.5)
        set_text(cells[12], c["tag_text"], size=6.5)
        set_text(cells[13], c["score"], size=7, align=WD_ALIGN_PARAGRAPH.RIGHT)
        set_text(cells[14], "是" if c.get("already_follows_me") else "否", size=7, align=WD_ALIGN_PARAGRAPH.CENTER)
        if idx % 2 == 0:
            for i in range(len(cols)):
                shade(cells[i], BAND_FILL)
    table_setup(tbl, widths)

    cp = doc.core_properties
    cp.title = "X 回关型蓝V名单 · %d" % N
    cp.subject = "blue-check accounts with follow-back signals"

    out = os.path.join(cfg["out_dir"], "followback_%d.docx" % N)
    common.ensure_dir(cfg["out_dir"])
    doc.save(out)
    print("wrote", out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
