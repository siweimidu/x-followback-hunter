# -*- coding: utf-8 -*-
"""doctor.py — 先跑这个，30 秒看清环境能不能用。

    python scripts/doctor.py --config config.json
"""
import argparse
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
import fx

OK, BAD, WARN = "[OK]  ", "[FAIL]", "[WARN]"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--skip-network", action="store_true")
    args = ap.parse_args()
    problems = 0

    def line(tag, msg):
        nonlocal problems
        if tag is BAD:
            problems += 1
        print(tag, msg)

    # 1) python
    v = sys.version_info
    line(OK if v >= (3, 9) else BAD, "Python %d.%d.%d（需要 3.9+）" % (v.major, v.minor, v.micro))

    # 2) packages
    try:
        import requests  # noqa: F401
        line(OK, "requests %s" % requests.__version__)
    except ImportError:
        line(BAD, "缺 requests：pip install -r requirements.txt")
    for name, mod in (("openpyxl", "openpyxl"), ("python-docx", "docx")):
        try:
            m = __import__(mod)
            line(OK, "%s %s" % (name, getattr(m, "__version__", "")))
        except ImportError:
            line(WARN, "缺 %s（Excel/Word 输出会跳过，其余功能不受影响）" % name)

    # 3) config
    cfg_path = args.config
    if not os.path.exists(cfg_path):
        line(WARN, "还没有 %s —— 先跑 python scripts/step_init.py" % cfg_path)
        cfg = common.load_config(None)
    else:
        cfg = common.load_config(cfg_path)
        handle = cfg.get("me_handle") or ""
        if handle in ("", "YOUR_HANDLE"):
            line(BAD, "config.json 里 me_handle 还是空的 —— 跑 step_init.py 填你的 X 用户名")
        else:
            line(OK, "me_handle=@%s  target_n=%s  proxy=%s"
                 % (handle, cfg.get("target_n"), cfg.get("proxy") or "(直连)"))

    # 4) network
    if not args.skip_network:
        client = fx.client_from_cfg(cfg)
        t0 = time.time()
        st, js, err = client.get("/2/profile/id:12")
        dt = (time.time() - t0) * 1000
        if st == 200 and isinstance(js, dict):
            u = js.get("user") or {}
            line(OK, "api.fxtwitter.com 可达（%.0f ms，@%s id=%s）" % (dt, u.get("screen_name"), u.get("id")))
        else:
            line(BAD, "api.fxtwitter.com 不通：status=%s %s" % (st, err))
            line(WARN, "需要代理时把 proxy 填进 config.json（如 http://127.0.0.1:7897）再跑一次")
        print("      本轮请求统计：%s" % client.stats)

    # 5) dirs
    for d in (cfg.get("raw_dir", "raw"), cfg.get("out_dir", "out")):
        try:
            common.ensure_dir(d)
            probe = os.path.join(d, ".write-test")
            with open(probe, "w", encoding="utf-8") as f:
                f.write("ok")
            os.remove(probe)
            line(OK, "目录可写：%s" % os.path.abspath(d))
        except OSError as e:
            line(BAD, "目录不可写：%s（%s）" % (d, e))

    print("\n结论：" + ("环境可用，跑 step1 或 step0_import 开始" if problems == 0
                       else "有 %d 项需要先修" % problems))
    return 0 if problems == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
