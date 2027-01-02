#!/usr/bin/env python3
"""Validate the Sunshower Harbor candidate skill package.

Checks token schema, generated CSS parity, required assets/docs, preview sizes,
and that no upstream binary media was bundled.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ERRORS: list[str] = []
WARNINGS: list[str] = []


def check(cond: bool, msg: str) -> None:
    if not cond:
        ERRORS.append(msg)


def flatten(d: dict, prefix: str = "") -> dict[str, object]:
    out: dict[str, object] = {}
    for k, v in d.items():
        key = f"{prefix}-{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        else:
            out[key] = v
    return out


def kebab(s: str) -> str:
    s = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", s)
    s = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1-\2", s)
    return s.replace("_", "-").replace(" ", "-").lower()


def main() -> int:
    tokens_path = ROOT / "assets" / "sunshower-tokens.json"
    check(tokens_path.exists(), "missing assets/sunshower-tokens.json")
    if not tokens_path.exists():
        print("\n".join(ERRORS)); return 1
    data = json.loads(tokens_path.read_text(encoding="utf-8"))
    meta = data.get("meta", {})
    check(meta.get("name") == "sunshower-harbor", "meta.name must be sunshower-harbor")
    check(meta.get("prefix") == "sh", "meta.prefix must be sh")
    check(meta.get("status") == "candidate", "meta.status must be candidate")
    check(meta.get("version") == "0.1.0", "meta.version must be 0.1.0")
    check(meta.get("sourceCommit") == "33729ef7067fcb479de89f5b4f53afc6061d8a6c", "sourceCommit mismatch")
    for group in ["color", "light", "type", "space", "radius", "shadow", "motion", "pptx", "hypit"]:
        check(group in data, f"missing token group: {group}")

    # key values
    check(data["color"]["accent"]["vermilion"] == "#E93923", "vermilion mismatch")
    check(data["color"]["ink"]["outline"] == "#0B2838", "ink outline mismatch")
    check(data["color"]["sea"]["deep"] == "#067D94", "sea deep mismatch")
    check([data["light"]["sunX"], data["light"]["sunY"], data["light"]["sunZ"]] == ["-0.53", "0.87", "0.43"], "sun vector mismatch")
    check(data["motion"]["loop"] == "96s", "loop mismatch")
    check(data["pptx"]["canvas"] == {"w": "10", "h": "5.625", "margin": "0.58", "railY": "5.243"}, "pptx canvas mismatch")
    check(data["hypit"]["sceneW"] == "1920" and data["hypit"]["sceneH"] == "1080", "hypit scene mismatch")

    # generated CSS parity
    css_path = ROOT / "assets" / "tokens.css"
    check(css_path.exists(), "missing assets/tokens.css")
    if css_path.exists():
        css = css_path.read_text(encoding="utf-8")
        vars_found = dict(re.findall(r"(--sh-[a-z0-9-]+)\s*:\s*([^;]+);", css))
        expected: dict[str, object] = {}
        for group in ["color", "light", "type", "space", "radius", "shadow", "motion"]:
            for k, v in flatten(data[group]).items():
                expected[f"--sh-{group}-{kebab(k)}"] = v
        check(len(vars_found) == len(expected), f"tokens.css count {len(vars_found)} != expected {len(expected)}")
        for k, v in expected.items():
            if k not in vars_found:
                ERRORS.append(f"tokens.css missing {k}")
            elif str(v).strip() != vars_found[k].strip():
                ERRORS.append(f"tokens.css value mismatch {k}: {vars_found[k]!r} != {v!r}")
        check(len(vars_found) == 217, f"expected 217 CSS custom properties, got {len(vars_found)}")

    # semantic CSS
    sem = ROOT / "assets" / "sunshower.css"
    check(sem.exists(), "missing assets/sunshower.css")
    if sem.exists():
        s = sem.read_text(encoding="utf-8")
        for sel in [".sh-scene", ".sh-sky", ".sh-sea", ".sh-rain", ".sh-rainbow", ".sh-display", ".sh-card", ".sh-btn", ".sh-lamp", ".sh-swatches"]:
            check(sel in s, f"sunshower.css missing selector {sel}")
        check("prefers-reduced-motion" in s, "sunshower.css missing reduced-motion rule")
        check("var(--sh-" in s, "sunshower.css does not consume tokens")

    # JS assets
    js = ROOT / "assets" / "sh-assets.js"
    check(js.exists(), "missing assets/sh-assets.js")
    if js.exists():
        j = js.read_text(encoding="utf-8")
        for needle in ["weatherAt", "paintHarbor", "drawPostcard", "#E93923", "#0B2838", "#067D94", "#FFFBDF", "#5875E4"]:
            check(needle in j, f"sh-assets.js missing {needle}")
        check(not re.search(r"\.(png|jpe?g|webp|glb|gltf|fbx|obj|mp3|wav|mp4)\b", j, re.I), "sh-assets.js references external media")
    motion = ROOT / "assets" / "sh-motion.js"
    check(motion.exists(), "missing assets/sh-motion.js")
    if motion.exists():
        m = motion.read_text(encoding="utf-8")
        check("prefers-reduced-motion" in m, "sh-motion.js missing reduced-motion handling")
        check("mountPostcard" in m, "sh-motion.js missing mountPostcard")

    # docs & examples
    for rel in ["SKILL.md", "references/design-tokens.md", "references/visual-system.md", "references/production.md", "references/provenance.md", "examples/specimen.html", "examples/starter.html", "examples/specimen.png", "examples/starter.png"]:
        check((ROOT / rel).exists(), f"missing {rel}")
    skill = (ROOT / "SKILL.md").read_text(encoding="utf-8") if (ROOT / "SKILL.md").exists() else ""
    check(skill.startswith("---\nname: sunshower-harbor\n"), "SKILL.md frontmatter name mismatch")
    check("candidate" in skill and "默认不替换澄光" in skill, "SKILL.md must state candidate status and default boundary")

    # preview dimensions
    try:
        from PIL import Image
        for rel, size in [("examples/specimen.png", (1920, 1080)), ("examples/starter.png", (1280, 720))]:
            p = ROOT / rel
            if p.exists():
                with Image.open(p) as im:
                    check(im.size == size, f"{rel} size {im.size} != {size}")
    except Exception as e:  # pragma: no cover
        WARNINGS.append(f"Pillow check skipped: {e}")

    # no upstream binary media bundled
    bad_ext = {".jpg", ".jpeg", ".webp", ".gif", ".glb", ".gltf", ".fbx", ".obj", ".mp3", ".wav", ".mp4", ".mov"}
    for p in ROOT.rglob("*"):
        if p.is_file() and p.suffix.lower() in bad_ext:
            ERRORS.append(f"unexpected upstream-like media in skill package: {p.relative_to(ROOT)}")
    check(not (ROOT / "shots").exists(), "shots directory must not be bundled")

    print(f"Sunshower Harbor validate: {len(ERRORS)} error(s), {len(WARNINGS)} warning(s)")
    for w in WARNINGS:
        print("WARN:", w)
    for e in ERRORS:
        print("ERROR:", e)
    if not ERRORS:
        print("OK — tokens, CSS, JS, docs and previews are consistent.")
    return 1 if ERRORS else 0


if __name__ == "__main__":
    raise SystemExit(main())
