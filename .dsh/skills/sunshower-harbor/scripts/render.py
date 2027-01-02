#!/usr/bin/env python3
"""Render a local HTML file to PNG with headless Edge/Chrome.

Usage:
  python scripts/render.py examples/specimen.html examples/specimen.png --size 1920x1080
  python scripts/render.py examples/starter.html examples/starter.png --size 1280x720 --query t=0
"""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

def browser_candidates() -> list[str]:
    """Locate a browser without hardcoding any machine-specific path."""
    found = [os.environ.get("SH_BROWSER", "")]
    if os.name == "nt":
        roots = [
            os.environ.get("ProgramFiles(x86)", ""),
            os.environ.get("ProgramFiles", ""),
            os.environ.get("LOCALAPPDATA", ""),
        ]
        relatives = [
            ("Microsoft", "Edge", "Application", "msedge.exe"),
            ("Google", "Chrome", "Application", "chrome.exe"),
        ]
        for root in roots:
            if root:
                found.extend(str(Path(root, *rel)) for rel in relatives)
    found.extend(
        [
            shutil.which("msedge") or "",
            shutil.which("google-chrome") or "",
            shutil.which("chromium") or "",
            shutil.which("chromium-browser") or "",
        ]
    )
    return found


def find_browser() -> str:
    for c in browser_candidates():
        if c and Path(c).exists():
            return c
    raise SystemExit("No Edge/Chrome found. Set SH_BROWSER to the executable path.")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("html", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--size", default="1920x1080", help="WIDTHxHEIGHT, default 1920x1080")
    ap.add_argument("--query", default="", help="optional query string, e.g. t=0")
    ap.add_argument("--budget", type=int, default=3500, help="virtual time budget in ms")
    ap.add_argument("--scale", type=float, default=1.0, help="device scale factor")
    args = ap.parse_args()

    html = args.html.resolve()
    if not html.exists():
        raise SystemExit(f"HTML not found: {html}")
    out = args.out.resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    w, h = args.size.lower().split("x")
    url = html.as_uri()
    if args.query:
        url += "?" + args.query.lstrip("?")
    browser = find_browser()
    with tempfile.TemporaryDirectory(prefix="sh-render-") as profile:
        cmd = [
            browser, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            "--no-first-run", "--disable-extensions", "--mute-audio",
            f"--force-device-scale-factor={args.scale}",
            f"--window-size={int(w)},{int(h)}",
            f"--user-data-dir={profile}",
            f"--virtual-time-budget={args.budget}",
            f"--screenshot={out}",
            url,
        ]
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=90)
        if not out.exists():
            sys.stderr.write(proc.stderr.decode("utf-8", "replace")[-2000:])
            raise SystemExit(f"Render failed (exit {proc.returncode})")
    print(f"Rendered {out} ({out.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
