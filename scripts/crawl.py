# -*- coding: utf-8 -*-
"""crawl.py — resumable followers/following crawler (cursor state kept on disk)."""
import json
import os


def _load_ids(fp):
    ids = set()
    if os.path.exists(fp):
        with open(fp, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    ids.add(json.loads(line)["id"])
                except (ValueError, KeyError):
                    continue
    return ids


def _read_state(fp):
    if os.path.exists(fp):
        try:
            with open(fp, encoding="utf-8") as f:
                return json.load(f)
        except ValueError:
            return {}
    return {}


def _write_state(fp, state):
    with open(fp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False)


def crawl_list(client, handle_or_id, kind, fp, count=50, max_pages=200, log=None):
    """Append users to fp; resume from saved cursor when the last run stopped early."""
    ids = _load_ids(fp)
    state_fp = fp + ".state.json"
    state = _read_state(state_fp)
    cursor = None if state.get("done", True) else state.get("cursor")
    pages = int(state.get("pages", 0)) if not state.get("done", True) else 0
    path = "/2/profile/%s/%s" % (client.key(handle_or_id), kind)
    done = False
    with open(fp, "a", encoding="utf-8") as f:
        while pages < max_pages:
            params = {"count": count}
            if cursor:
                params["cursor"] = cursor
            st, js, err = client.get(path, params)
            if st != 200 or not isinstance(js, dict):
                _write_state(state_fp, {"done": False, "cursor": cursor, "pages": pages, "err": str(err)[:200]})
                if log:
                    log("  stop @%s/%s: status=%s %s" % (handle_or_id, kind, st, err))
                break
            res = js.get("results") or []
            new = 0
            for u in res:
                uid = u.get("id")
                if uid and uid not in ids:
                    ids.add(uid)
                    f.write(json.dumps(u, ensure_ascii=False) + "\n")
                    new += 1
            pages += 1
            cursor = (js.get("cursor") or {}).get("bottom")
            _write_state(state_fp, {"done": False, "cursor": cursor, "pages": pages})
            if log and (pages % 5 == 0 or not res):
                log("  @%s/%s page=%s new=%s total=%s" % (handle_or_id, kind, pages, new, len(ids)))
            if not res or not cursor:
                done = True
                break
        else:
            done = True
    _write_state(state_fp, {"done": done, "cursor": None, "pages": pages})
    return len(ids), pages
