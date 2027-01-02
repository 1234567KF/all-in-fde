#!/usr/bin/env python3
"""Generate assets/tokens.css from assets/sunshower-tokens.json.

The JSON is the single source of truth. Edit it, then run this script.
Only the CSS custom-property block is generated; semantic components in
assets/sunshower.css are hand-authored and never overwritten.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "sunshower-tokens.json"
OUT = ROOT / "assets" / "tokens.css"
CSS_GROUPS = ("color", "light", "type", "space", "radius", "shadow", "motion")


def kebab(name: str) -> str:
    name = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", name)
    name = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1-\2", name)
    return name.replace("_", "-").lower()


def flatten(node: dict, prefix: list[str]):
    for key, value in node.items():
        if key.startswith("$") or key.startswith("_"):
            continue
        path = prefix + [kebab(key)]
        if isinstance(value, dict):
            yield from flatten(value, path)
        elif isinstance(value, (str, int, float)):
            yield path, value
        else:
            raise TypeError(f"Unsupported token value at {'.'.join(path)}: {type(value).__name__}")


def main() -> int:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    meta = data["meta"]
    lines = [
        "/* GENERATED FILE — do not edit by hand.",
        f"   Source: assets/sunshower-tokens.json · {meta['title']} v{meta['version']} ({meta['status']})",
        "   Rebuild: python scripts/build_tokens.py */",
        ":root {",
    ]
    count = 0
    for group in CSS_GROUPS:
        if group not in data:
            continue
        lines.append(f"  /* {group} */")
        for path, value in flatten(data[group], [meta["prefix"], group]):
            name = "--" + "-".join(path)
            lines.append(f"  {name}: {value};")
            count += 1
        lines.append("")
    lines.append("}")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} with {count} custom properties from {len(data)} groups.")
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    raise SystemExit(main())
