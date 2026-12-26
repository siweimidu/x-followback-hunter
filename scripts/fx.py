# -*- coding: utf-8 -*-
"""fx.py — client for the public FxTwitter API v2.

Yes: this skill runs on **FxTwitter** (`https://api.fxtwitter.com`), the same
public endpoint family that x-agent-reader uses. No login, no API key, no
browser, no cookie.

Borrowed from x-agent-reader's fx_api.py:
  * custom User-Agent (browser UAs are rejected by fxtwitter)
  * retryable status set {403,408,425,429,451,5xx} -> rotate proxy
  * per-IP budget ~1000 req/min, tracked locally as a sliding window
  * explicit error classes (FxError / FxNotFound) instead of raising HTTP
  * `id:{numeric}` fallback because `/2/profile/{screen_name}` 404s often
"""
import os
import random
import threading
import time
from collections import deque

import requests

BASE = "https://api.fxtwitter.com"
UA = os.environ.get("FX_UA", "x-followback-hunter/1.2 (+https://api.fxtwitter.com)")
BROWSER_UA_MARKS = ("mozilla/", "chrome/", "safari/", "applewebkit", "firefox/", "edg/", "opera/")
RETRY_STATUS = {403, 408, 425, 429, 451, 500, 502, 503, 504}


class FxError(RuntimeError):
    def __init__(self, msg, status=None, endpoint=""):
        super().__init__(msg)
        self.status = status
        self.endpoint = endpoint


class FxNotFound(FxError):
    pass


def user_agent():
    ua = UA
    if any(m in ua.lower() for m in BROWSER_UA_MARKS):
        ua = "x-followback-hunter/1.2 (+https://api.fxtwitter.com)"
    return ua


class FxClient:
    def __init__(self, proxy="", proxies=None, rate_per_second=10.0, rate_per_minute=900,
                 timeout=25, retries=5):
        # ordered proxy list: first entry = primary, rest = rotations
        pool = []
        for p in [proxy] + list(proxies or []):
            if p and p not in pool:
                pool.append(p)
        self.proxies = pool
        self.rate_per_second = max(0.5, float(rate_per_second))
        self.rate_per_minute = max(30, int(rate_per_minute))
        self.timeout = timeout
        self.retries = retries
        self._lock = threading.Lock()
        self._last = [0.0]
        self._window = deque()
        self._local = threading.local()
        self.stats = {"requests": 0, "retries": 0, "rotations": 0, "errors": 0, "404": 0}

    # -- transport ---------------------------------------------------
    def _session(self, proxy):
        store = getattr(self._local, "sessions", None)
        if store is None:
            store = {}
            self._local.sessions = store
        s = store.get(proxy)
        if s is None:
            s = requests.Session()
            s.headers.update({"User-Agent": user_agent(), "Accept": "application/json"})
            if proxy:
                s.proxies.update({"http": proxy, "https": proxy})
            store[proxy] = s
        return s

    def _gate(self):
        with self._lock:
            now = time.time()
            wait = self._last[0] + (1.0 / self.rate_per_second) - now
            if wait > 0:
                time.sleep(wait)
                now = time.time()
            # sliding 60s window
            while self._window and now - self._window[0] > 60:
                self._window.popleft()
            if len(self._window) >= self.rate_per_minute:
                sleep_for = 60 - (now - self._window[0]) + 0.2
                if sleep_for > 0:
                    time.sleep(sleep_for)
            self._last[0] = time.time()
            self._window.append(self._last[0])

    def _proxy_for(self, attempt):
        if not self.proxies:
            return ""
        return self.proxies[attempt % len(self.proxies)]

    def get(self, path, params=None):
        """Return (status, json_dict_or_None, error_text)."""
        url = BASE + path
        last_err = ""
        for attempt in range(self.retries):
            proxy = self._proxy_for(attempt)
            self._gate()
            try:
                with self._lock:
                    self.stats["requests"] += 1
                r = self._session(proxy).get(url, params=params, timeout=self.timeout)
                if r.status_code == 200:
                    try:
                        return 200, r.json(), ""
                    except ValueError as e:
                        last_err = "json: %s: %s" % (e, r.text[:120])
                elif r.status_code == 404:
                    with self._lock:
                        self.stats["404"] += 1
                    try:
                        return 404, r.json(), ""
                    except ValueError:
                        return 404, None, r.text[:200]
                else:
                    last_err = "HTTP %s: %s" % (r.status_code, r.text[:160])
                    if r.status_code not in RETRY_STATUS:
                        with self._lock:
                            self.stats["errors"] += 1
                        return r.status_code, None, last_err
            except Exception as e:  # network / TLS / timeout -> next proxy
                last_err = "%s: %s" % (type(e).__name__, e)
            with self._lock:
                self.stats["retries"] += 1
                if self.proxies:
                    self.stats["rotations"] += 1
            time.sleep(min(20.0, (1.6 ** attempt) + random.random() * 0.5))
        with self._lock:
            self.stats["errors"] += 1
        return 0, None, last_err

    # -- endpoints ---------------------------------------------------
    @staticmethod
    def key(handle_or_id):
        h = str(handle_or_id).strip().lstrip("@")
        if h.startswith("id:"):
            return h
        if h.isdigit():
            return "id:" + h
        return h

    def profile(self, handle_or_id):
        st, js, err = self.get("/2/profile/" + self.key(handle_or_id))
        if st == 200 and isinstance(js, dict):
            return js.get("user"), ""
        return None, "status=%s %s" % (st, err)

    def resolve_id(self, handle):
        if str(handle).isdigit():
            return str(handle), ""
        u, err = self.profile(handle)
        return (u or {}).get("id"), err

    def paged(self, handle_or_id, kind, count=50, max_pages=200, cursor=None, on_page=None):
        path = "/2/profile/%s/%s" % (self.key(handle_or_id), kind)
        cur = cursor
        for _ in range(max_pages):
            params = {"count": count}
            if cur:
                params["cursor"] = cur
            st, js, err = self.get(path, params)
            if st != 200 or not isinstance(js, dict):
                raise FxError("%s %s paged stop: status=%s %s" % (handle_or_id, kind, st, err), st, path)
            res = js.get("results") or []
            cur = (js.get("cursor") or {}).get("bottom")
            if on_page:
                on_page(res, cur)
            yield res, cur
            if not res or not cur:
                return

    def statuses(self, handle_or_id, count=20, pages=1):
        path = "/2/profile/%s/statuses" % self.key(handle_or_id)
        out, cur = [], None
        for _ in range(max(1, pages)):
            params = {"count": count}
            if cur:
                params["cursor"] = cur
            st, js, err = self.get(path, params)
            if st != 200 or not isinstance(js, dict):
                break
            out.extend(js.get("results") or [])
            cur = (js.get("cursor") or {}).get("bottom")
            if not cur:
                break
        return out


def client_from_cfg(cfg):
    """Build a client from a config dict (proxy + proxies + rate limits)."""
    return FxClient(proxy=cfg.get("proxy", ""),
                    proxies=cfg.get("proxies") or [],
                    rate_per_second=cfg.get("rate_per_second", 10),
                    rate_per_minute=cfg.get("rate_per_minute", 900))
