#!/usr/bin/env python3
"""Puts the counter (/count.js) into the game pages that are copied here from other projects. Safe to run again. Run it after every new copy of a game."""
import os
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAG = '<script defer src="/count.js"></script>'
for p in ("qyran/play", "apex", "jungle-coder/play", "code-caravan/play", "segizqyr", "readery", "oceancoach"):
    f = os.path.join(SITE, "apps", p, "index.html")
    b = open(f, "rb").read()
    if TAG.encode() in b: continue
    i = b.find(b"</head>")
    if i < 0: raise SystemExit("no </head> in " + f)
    open(f, "wb").write(b[:i] + TAG.encode() + b"\n" + b[i:]); print("counter added:", p)
