# -*- coding: utf-8 -*-
"""Refresh docs/data/creator-network.json with @LogicalMatrix's live following/followers.

Run from the repo root:  python scripts/sync_creator_network.py
Writes the compact [[id, handle], ...] arrays consumed by docs/assets/app.js.
"""
import json
import os
import sys
import time

import requests

HANDLE = 'LogicalMatrix'
MID_DEFAULT = '1616716694390730752'
BASE = 'https://api.fxtwitter.com'
HEADERS = {'Accept': 'application/json', 'User-Agent': 'fbh-sync-creator-network/1.0'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'data', 'creator-network.json')


def fetch(kind, mid):
    users = []
    cursor = None
    pages = 0
    while True:
        params = {'count': '50'}
        if cursor:
            params['cursor'] = cursor
        d = None
        for attempt in range(4):
            try:
                r = requests.get(f'{BASE}/2/profile/id:{mid}/{kind}', params=params,
                                 headers=HEADERS, timeout=30)
                if r.status_code == 200:
                    d = r.json()
                    break
            except Exception:
                pass
            time.sleep(1.5)
        if d is None:
            print(f'{kind}: page {pages} failed', flush=True)
            break
        res = d.get('results') or []
        for u in res:
            if isinstance(u, dict) and u.get('id'):
                users.append([str(u['id']), str(u.get('screen_name') or '')])
        pages += 1
        cur = d.get('cursor')
        cursor = cur.get('bottom') if isinstance(cur, dict) else None
        if not res or not cursor:
            break
    print(f'{kind}: pages={pages} users={len(users)}', flush=True)
    return users


def main():
    mid = MID_DEFAULT
    try:
        r = requests.get(f'{BASE}/2/profile/{HANDLE}', headers=HEADERS, timeout=20)
        if r.status_code == 200:
            j = r.json().get('user') or {}
            if j.get('id'):
                mid = str(j['id'])
    except Exception:
        pass
    following = fetch('following', mid)
    followers = fetch('followers', mid)
    if not following and not followers:
        print('nothing fetched, keeping old snapshot', flush=True)
        return 1
    old = None
    try:
        with open(OUT, encoding='utf-8') as f:
            old = json.load(f)
    except Exception:
        pass
    data = {
        'updatedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'handle': HANDLE,
        'id': mid,
        'following': following,
        'followers': followers,
    }
    if old and old.get('following') == following and old.get('followers') == followers:
        print('snapshot unchanged, not rewriting', flush=True)
        return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'wrote {OUT} following={len(following)} followers={len(followers)}', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
