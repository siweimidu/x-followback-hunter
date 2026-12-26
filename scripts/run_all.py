# -*- coding: utf-8 -*-
"""run_all.py — 一条命令从「账号 ID」跑到「可视化 HTML 看板」。

    python scripts/run_all.py --handle @LogicalMatrix
    python scripts/run_all.py --handle @LogicalMatrix --target 2000 --proxy http://127.0.0.1:7897
    python scripts/run_all.py --config config.json --steps 4,5,6,7      # 只重跑后半段
    python scripts/run_all.py --config config.json --skip-doctor

流程：
  0) 若给了 --handle（或 config.json 还没有 me_handle）→ 调 step_init 写入 config.json
  1) doctor.py 环境/网络自检
  2) step1_me → step2_hubs → step3_hubs → step4_build → step5_html → step6_docx → verify
"""
import argparse
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = {
    "1": "step1_me.py",
    "2": "step2_hubs.py",
    "3": "step3_hubs.py",
    "4": "step4_build.py",
    "5": "step5_html.py",
    "6": "step6_docx.py",
    "7": "verify.py",
}


def run(script, *extra):
    cmd = [sys.executable, os.path.join(HERE, script)] + list(extra)
    print("\n===== %s %s =====" % (script, " ".join(extra)))
    return subprocess.call(cmd)


def current_handle(cfg_path):
    if not os.path.exists(cfg_path):
        return ""
    try:
        cfg = json.load(open(cfg_path, encoding="utf-8-sig"))
        h = cfg.get("me_handle") or ""
        return "" if h == "YOUR_HANDLE" else h
    except Exception:
        return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--handle", default="", help="你的 X 账号：@LogicalMatrix 或 LogicalMatrix 或数字 id")
    ap.add_argument("--id", default="", help="数字 id（可选）")
    ap.add_argument("--proxy", default=None, help="代理，如 http://127.0.0.1:7897")
    ap.add_argument("--target", type=int, default=0, help="目标人数（默认沿用 config 的 2000）")
    ap.add_argument("--steps", default="1,2,3,4,5,7", help="默认 1,2,3,4,5,7（HTML 看板 + CSV + 自检）；6=可选 Word")
    ap.add_argument("--skip-doctor", action="store_true")
    args = ap.parse_args()

    # --- step_init: 账号 -> config.json -----------------------------
    handle = args.handle.strip()
    if handle or args.id:
        init_args = ["--config", args.config, "--yes", "--handle", handle or args.id]
        if args.id:
            init_args += ["--id", args.id]
        if args.target:
            init_args += ["--target", str(args.target)]
        if args.proxy is not None:
            init_args += ["--proxy", args.proxy]
        rc = run("step_init.py", *init_args)
        if rc != 0:
            sys.exit("step_init 失败（exit %s）" % rc)
    elif not current_handle(args.config):
        rc = run("step_init.py", "--config", args.config)
        if rc != 0:
            sys.exit("step_init 失败（exit %s）" % rc)

    # --- doctor ------------------------------------------------------
    if not args.skip_doctor:
        rc = run("doctor.py", "--config", args.config)
        if rc != 0:
            print("doctor 有未通过项；修好后重跑，或 --skip-doctor 跳过自检继续")

    # --- pipeline ----------------------------------------------------
    order = [s.strip() for s in args.steps.split(",") if s.strip()]
    for key in order:
        if key not in STEPS:
            sys.exit("未知 step：%s（可用：%s）" % (key, ",".join(sorted(STEPS))))
        rc = run(STEPS[key], "--config", args.config)
        if rc != 0:
            sys.exit("step %s 失败（exit %s），修好后用 --steps %s 继续"
                     % (key, rc, ",".join(order[order.index(key):])))

    # --- 告诉用户最终交付物在哪 ------------------------------------
    try:
        cfg = json.load(open(args.config, encoding="utf-8-sig"))
        out_dir = cfg.get("out_dir", "out")
        html_names = [f for f in os.listdir(out_dir) if f.startswith("followback_") and f.endswith(".html")] or \
                     [f for f in os.listdir(out_dir) if f.endswith(".html")]
        htmls = sorted(html_names, key=lambda f: os.path.getmtime(os.path.join(out_dir, f)), reverse=True)
        if htmls:
            print("\n交付物 1 · 可视化看板（双击用 Chrome / Edge 打开）：%s"
                  % os.path.abspath(os.path.join(out_dir, htmls[0])))
        csv_names = [f for f in os.listdir(out_dir) if f.startswith("followback_") and f.endswith(".csv")] or \
                    [f for f in os.listdir(out_dir) if f.endswith(".csv")]
        csvs = sorted(csv_names, key=lambda f: os.path.getmtime(os.path.join(out_dir, f)), reverse=True)
        if csvs:
            print("交付物 2 · CSV 表格：%s" % os.path.abspath(os.path.join(out_dir, csvs[0])))
    except Exception:
        pass


if __name__ == "__main__":
    main()
