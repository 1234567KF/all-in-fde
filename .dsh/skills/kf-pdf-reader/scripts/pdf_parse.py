#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""pdf_parse.py — kf-pdf-reader：用 MinerU 4.x 把 PDF 解析为 Markdown + 结构化 JSON + 独立图片

用法:
  python scripts/pdf_parse.py <文件.pdf> --out <输出目录>
        [--tier flash|basic|standard|advanced] [--pages 1-5,8]
        [--ocr-mode auto|txt|ocr] [--force] [--keep-zip]

说明:
  - 默认完全本地处理；本脚本不传 --remote / --remote-url。
  - 不指定 --tier 时沿用 MinerU 默认档；首次使用某档位可能要下载模型。
  - 输出目录非空时默认拒绝（避免覆盖旧结果），加 --force 覆盖同名文件。

退出码: 0 成功; 2 参数/输入错误; 3 未找到 mineru-kit; 4 解析失败; 5 输出/解压失败
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path


def find_mineru():
    p = os.environ.get("MINERU_KIT")
    if p and Path(p).is_file():
        return p
    exe = shutil.which("mineru-kit")
    if exe:
        return exe
    home = Path.home()
    for cand in (
        home / ".local" / "bin" / ("mineru-kit.exe" if os.name == "nt" else "mineru-kit"),
        home / ".local" / "bin" / "mineru-kit",
    ):
        if cand.is_file():
            return str(cand)
    return None


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main(argv=None):
    ap = argparse.ArgumentParser(description="用 MinerU 本地解析 PDF（Markdown + JSON + 图片）")
    ap.add_argument("input", help="待解析的 PDF 文件路径")
    ap.add_argument("--out", required=True, help="输出目录")
    ap.add_argument("--tier", choices=["flash", "basic", "standard", "advanced"], help="MinerU 解析档位（默认按 MinerU 默认）")
    ap.add_argument("--pages", help="页码，如 1-5,8；省略为全部页面")
    ap.add_argument("--ocr-mode", choices=["auto", "txt", "ocr"], help="OCR 模式（默认 auto）")
    ap.add_argument("--force", action="store_true", help="输出目录非空时仍继续（覆盖同名文件）")
    ap.add_argument("--keep-zip", action="store_true", help="在输出目录保留原始 zip")
    args = ap.parse_args(argv)

    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    inp = Path(args.input).expanduser().resolve()
    if not inp.is_file():
        print(f"ERROR 输入文件不存在：{inp}", file=sys.stderr)
        return 2
    if inp.suffix.lower() != ".pdf":
        print("WARN 输入不是 .pdf；MinerU 也支持图片/Office，但本封装按 PDF 流程处理", file=sys.stderr)

    out = Path(args.out).expanduser().resolve()
    if out.exists() and any(out.iterdir()) and not args.force:
        print(f"ERROR 输出目录非空：{out}（换目录，或加 --force 覆盖同名文件）", file=sys.stderr)
        return 2
    out.mkdir(parents=True, exist_ok=True)

    cli = find_mineru()
    if not cli:
        print("ERROR 未找到 mineru-kit。请先安装：\n"
              "  uv tool install --python 3.12 \"mineru>=4.0,<5\"\n"
              "（Windows 默认在 %USERPROFILE%\\.local\\bin\\mineru-kit.exe；若不在 PATH，可设置 MINERU_KIT 指向它）",
              file=sys.stderr)
        return 3

    version = None
    try:
        r = subprocess.run([cli, "version", "--json"], capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=60)
        if r.returncode == 0:
            version = json.loads(r.stdout[r.stdout.find("{"):]).get("mineru_version")
    except Exception:
        pass

    tmp_dir = Path(tempfile.mkdtemp(prefix="mineru_zip_"))
    zip_path = out / "_mineru_raw.zip" if args.keep_zip else tmp_dir / "result.zip"
    cmd = [cli, "parse", str(inp), "-f", "zip", "-o", str(zip_path)]
    if args.tier:
        cmd += ["--tier", args.tier]
    if args.pages:
        cmd += ["--pages", args.pages]
    if args.ocr_mode:
        cmd += ["--ocr-mode", args.ocr_mode]

    print("[kf-pdf-reader] " + " ".join(cmd), flush=True)
    try:
        res = subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\n中断。", file=sys.stderr)
        return 4
    except Exception as e:
        print(f"ERROR 调用 mineru-kit 失败：{e}", file=sys.stderr)
        return 4

    try:
        if res.returncode != 0 or not zip_path.is_file():
            print(f"ERROR MinerU 解析失败（退出码 {res.returncode}）", file=sys.stderr)
            return 4

        extracted = []
        with zipfile.ZipFile(zip_path) as z:
            for info in z.infolist():
                if info.is_dir():
                    continue
                name = info.filename.replace("\\", "/")
                parts = name.split("/")
                if name.startswith("/") or ".." in parts or (len(name) > 1 and name[1] == ":"):
                    print(f"ERROR zip 条目路径可疑，拒绝解压：{name}", file=sys.stderr)
                    return 5
                z.extract(info, out)
                extracted.append(name)
    except Exception as e:
        print(f"ERROR 解压失败：{e}", file=sys.stderr)
        return 5
    finally:
        if not args.keep_zip:
            try:
                zip_path.unlink(missing_ok=True)
            except Exception:
                pass
        try:
            shutil.rmtree(tmp_dir, ignore_errors=True)
        except Exception:
            pass

    md = out / "markdown.md"
    if not md.is_file():
        print("ERROR 解析输出缺少 markdown.md", file=sys.stderr)
        return 5
    images_dir = out / "images"
    images = sorted(p.relative_to(out).as_posix() for p in images_dir.rglob("*") if p.is_file()) if images_dir.is_dir() else []
    md_text = md.read_text(encoding="utf-8", errors="replace")
    manifest = {
        "schema": "kf.pdf-reader/v1",
        "source": {"name": inp.name, "bytes": inp.stat().st_size, "sha256": sha256_file(inp)},
        "parser": {
            "engine": "MinerU",
            "version": version,
            "tier": args.tier or "default",
            "pages": args.pages or "all",
            "ocr_mode": args.ocr_mode or "auto",
            "local_only": True,
        },
        "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "outputs": {
            "markdown": "markdown.md",
            "middle_json": "middle_json.json" if (out / "middle_json.json").is_file() else None,
            "structured_content": "structured_content.json" if (out / "structured_content.json").is_file() else None,
            "images": images,
        },
        "stats": {"markdown_chars": len(md_text), "image_count": len(images)},
        "reading_notes": [
            "先读 markdown.md；长文档按页分批读，或从 structured_content.json 的 pages 取页。",
            "images/page_<N>_... 的 N 是 0 起步的页索引，人工页码 = N + 1。",
            "图片里的数值、趋势、图注需要把对应图片交给能读图的模型或人核对，不要只凭 OCR 文本推断。",
        ],
    }
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"[kf-pdf-reader] 完成：{out}")
    print(f"  markdown.md: {len(md_text)} 字符")
    print(f"  图片: {len(images)} 张（images/）")
    print(f"  结构化: middle_json.json={('yes' if (out / 'middle_json.json').is_file() else 'no')}, structured_content.json={('yes' if (out / 'structured_content.json').is_file() else 'no')}")
    print("  下一步：读 markdown.md；重要图表用 read_image / 能读图的模型看 images/ 下对应文件。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
