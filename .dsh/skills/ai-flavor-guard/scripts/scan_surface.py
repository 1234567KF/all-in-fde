#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scan_surface.py — ai-flavor-guard 多输出面去味扫描（docx / html / 字幕 / 文本）

把非 Markdown 的输出面提取成“可见文本块”，再复用 scan_flavor.py 的同一套规则：
  - .md / .txt：直接按 scan_flavor 扫描；
  - .docx：读正文段落、表格、页眉/页脚、脚注/尾注（不读批注 comments.xml——批注不算正文）；
  - .html / .htm：读可见文本、title、meta description/og、alt/aria-label/placeholder/title、按钮 value；
    跳过 script/style/template/noscript/code/pre；
  - .srt / .vtt / .ass：读每条字幕文本（去时间轴与标记）。
图像/画面/视频画面内文字、音频/视频口播：本脚本不直接做 OCR/ASR，请先导出文字
（画面 OCR 文本 .txt；字幕/口播稿 .srt/.vtt/.txt）再跑本脚本。详见 references/surfaces.md。

用法:
  python scripts/scan_surface.py <文件或目录...> [--profile tech] [--gate error|warn]
         [--report report.md] [--json report.json]

退出码: 0 = 无 ERROR；1 = 有 ERROR；2 = 参数/文件错误
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))
FLAVOR = os.path.join(SCRIPTS_DIR, "scan_flavor.py")
sys.path.insert(0, SCRIPTS_DIR)
try:
    from scan_flavor import PROFILES as FLAVOR_PROFILES
except Exception:  # pragma: no cover
    FLAVOR_PROFILES = {k: {} for k in ["personal", "social", "chat", "marketing", "report", "bid", "application",
                                       "patent", "standard", "kb", "tech", "compliance", "academic", "official", "translation"]}

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
SUPPORTED = {".md": "markdown", ".txt": "text", ".docx": "docx", ".html": "html", ".htm": "html",
             ".srt": "subtitle", ".vtt": "subtitle", ".ass": "subtitle"}


def clean_text(s):
    return re.sub(r"\s+", " ", html.unescape(str(s or ""))).strip()


# ---------------- DOCX ----------------
def extract_docx(path):
    blocks = []
    # main body + tables via existing standard-library reader (no comments.xml)
    from audit_deliverable import read_docx
    units, _has_toc, _images, _creator, _desc = read_docx(path)
    for u in units:
        if u.get("text", "").strip():
            kind = u.get("kind", "paragraph")
            blocks.append((f"{u['loc']} [{kind}]", clean_text(u["text"])))
    # headers / footers / footnotes / endnotes: visible auxiliary text
    try:
        import zipfile as _zip
        with _zip.ZipFile(path) as z:
            names = z.namelist()
            wanted = [n for n in names if re.match(r"word/(header\d*|footer\d*|footnotes|endnotes)\.xml$", n)]
            for name in wanted:
                try:
                    root = ET.fromstring(z.read(name))
                except Exception:
                    continue
                for i, p in enumerate(root.iter(W + "p"), 1):
                    t = "".join(x.text or "" for x in p.iter(W + "t"))
                    t = clean_text(t)
                    if t and not t.isdigit():
                        blocks.append((f"{os.path.basename(name)}:p{i}", t))
    except Exception:
        pass
    return blocks


# ---------------- HTML ----------------
class _HTMLBlocks(HTMLParser):
    BLOCK = {"p", "div", "section", "article", "main", "header", "footer", "aside", "nav", "li", "ul", "ol",
             "tr", "td", "th", "table", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "figcaption",
             "form", "fieldset", "button", "option", "label", "title", "br", "hr", "pre"}
    SKIP = {"script", "style", "template", "noscript", "code", "pre"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self._buf = []
        self._loc = None
        self._skip = 0

    def _flush(self):
        if self._buf:
            t = clean_text("".join(self._buf))
            if t:
                self.blocks.append((self._loc or "html", t))
        self._buf = []
        self._loc = None

    def _attr_blocks(self, tag, attrs, line):
        d = {k.lower(): v for k, v in attrs if k}
        if tag == "meta":
            name = (d.get("name") or d.get("property") or "").lower()
            if name in ("description", "og:title", "og:description", "twitter:title", "twitter:description") and d.get("content"):
                t = clean_text(d["content"])
                if t:
                    self.blocks.append((f"L{line}:meta[{name}]", t))
        for attr in ("alt", "aria-label", "placeholder", "title"):
            if d.get(attr) and clean_text(d[attr]):
                self.blocks.append((f"L{line}:{tag}@{attr}", clean_text(d[attr])))
        if tag in ("input", "button") and d.get("value") and (d.get("type") or "text").lower() in ("submit", "button"):
            self.blocks.append((f"L{line}:{tag}@value", clean_text(d["value"])))

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        line = self.getpos()[0]
        if tag in self.SKIP:
            self._skip += 1
            return
        if self._skip:
            return
        if tag in self.BLOCK:
            self._flush()
            if tag != "br":
                self._loc = f"L{line}:{tag}"
        self._attr_blocks(tag, attrs, line)

    def handle_startendtag(self, tag, attrs):
        tag = tag.lower()
        line = self.getpos()[0]
        if tag in self.SKIP:
            return
        if self._skip:
            return
        self._attr_blocks(tag, attrs, line)
        if tag in ("br", "hr", "img", "input", "meta"):
            if tag in ("br", "hr"):
                self._flush()

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in self.SKIP:
            if self._skip > 0:
                self._skip -= 1
            return
        if self._skip:
            return
        if tag in self.BLOCK:
            self._flush()

    def handle_data(self, data):
        if self._skip:
            return
        if data and data.strip():
            if self._loc is None:
                self._loc = f"L{self.getpos()[0]}:text"
            self._buf.append(data)

    def close(self):
        super().close()
        self._flush()


def extract_html(path):
    text = Path(path).read_text(encoding="utf-8-sig", errors="replace")
    p = _HTMLBlocks()
    p.feed(text)
    p.close()
    out, seen = [], set()
    for loc, t in p.blocks:
        key = (loc, t)
        if key not in seen and t.strip():
            seen.add(key)
            out.append((loc, t))
    return out


# ---------------- subtitles ----------------
def _clean_sub_line(t):
    t = re.sub(r"<[^>]+>", " ", str(t or ""))
    t = re.sub(r"\{\\[^}]*\}", " ", t)
    t = t.replace("\\N", " ").replace("\\n", " ")
    return clean_text(t)


def extract_subtitle(path, ext):
    raw = Path(path).read_text(encoding="utf-8-sig", errors="replace").replace("\r\n", "\n").replace("\r", "\n")
    out = []
    if ext == ".ass":
        for line in raw.split("\n"):
            if line.startswith("Dialogue:"):
                parts = line.split(",", 9)
                if len(parts) == 10:
                    t = _clean_sub_line(parts[9])
                    if t:
                        out.append((f"Dialogue {len(out)+1} [{parts[1]}]", t))
        return out
    blocks = re.split(r"\n\s*\n", raw)
    for b in blocks:
        lines = [l.strip() for l in b.split("\n") if l.strip()]
        if not lines:
            continue
        if ext == ".srt" and lines[0].isdigit():
            lines = lines[1:]
        if lines and lines[0].upper().startswith("WEBVTT"):
            lines = lines[1:]
        if not lines or lines[0].upper().startswith(("NOTE", "STYLE", "REGION")):
            continue
        ti = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if ti is None:
            continue
        timing = lines[ti]
        t = _clean_sub_line(" ".join(lines[ti + 1:]))
        if t:
            out.append((f"cue {len(out)+1} [{timing}]", t))
    return out


# ---------------- driver ----------------
def extract_blocks(path, ext):
    if ext == ".docx":
        return extract_docx(path)
    if ext in (".html", ".htm"):
        return extract_html(path)
    if ext in (".srt", ".vtt", ".ass"):
        return extract_subtitle(path, ext)
    return None


def run_flavor_on_file(md_path, profile, gate):
    with tempfile.TemporaryDirectory(prefix="afg_surface_") as td:
        jp = os.path.join(td, "out.json")
        cmd = [sys.executable, FLAVOR, str(md_path), "--profile", profile, "--gate", gate, "--json", jp]
        p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if not os.path.exists(jp):
            raise RuntimeError("scan_flavor 失败：%s" % ((p.stderr or p.stdout or "").strip()[-400:]))
        return json.loads(Path(jp).read_text(encoding="utf-8"))


def collect_paths(inputs):
    files = []
    for raw in inputs:
        p = Path(raw)
        if p.is_dir():
            for root, dirs, names in os.walk(p):
                dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("node_modules", "__pycache__", "dist", "build")]
                for n in sorted(names):
                    ext = os.path.splitext(n)[1].lower()
                    if ext in SUPPORTED and not n.startswith("~$"):
                        files.append(Path(root) / n)
        elif p.is_file():
            ext = p.suffix.lower()
            if ext not in SUPPORTED:
                raise ValueError(f"不支持的文件类型：{p}（图像/视频画面/音视频请先 OCR 或导出字幕/文本为 .txt/.srt/.vtt）")
            files.append(p)
        else:
            raise FileNotFoundError(str(p))
    return files


def render_report(report):
    lines = ["# 多输出面去味扫描报告（ai-flavor-guard）", "",
             f"- 生成时间：{report['generated_at']}", f"- 预算档：{report['profile']} · 校验级别：{report['gate']}",
             f"- 扫描文件：{len(report['files'])} 个 · ERROR {report['totals']['ERROR']} / WARN {report['totals']['WARN']}",
             "- 结论：**%s**" % ("FAIL" if report['totals']['ERROR'] else "PASS"), ""]
    if not report["findings"]:
        lines.append("（无发现项）")
    else:
        lines += ["| 级别 | 规则 | 输出面 | 文件 | 位置 | 说明 |", "| --- | --- | --- | --- | --- | --- |"]
        for f in sorted(report["findings"], key=lambda x: (0 if x["severity"] == "ERROR" else 1, x["rule"])):
            msg = (f["message"] or "").replace("|", "\\|")
            lines.append(f"| {f['severity']} | {f['rule']} | {f['surface']} | {os.path.basename(f['file'])} | {f['location']} | {msg} |")
    lines += ["", "> 说明：docx 只扫正文/表格/页眉页脚/脚注尾注（不扫批注 comments.xml）；HTML 扫可见文本与 title/meta/alt/aria-label/placeholder 等；字幕扫每条字幕文本。",
              "> 图像/画面/音频/视频需先 OCR 或导出字幕/转写文本；本脚本只做确定性文本规则，不判断“谁写的”，也不代替人工语义复核。"]
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="多输出面去味扫描（docx/HTML/字幕/文本）")
    ap.add_argument("paths", nargs="+", help="待扫描文件或目录")
    ap.add_argument("--profile", default="tech", choices=sorted(FLAVOR_PROFILES), help="词汇/口吻预算档（默认 tech）")
    ap.add_argument("--gate", default="error", choices=["warn", "error"], help="阻断强度")
    ap.add_argument("--report", help="Markdown 报告输出路径")
    ap.add_argument("--json", dest="json_out", help="JSON 输出路径")
    args = ap.parse_args(argv)
    try:
        files = collect_paths(args.paths)
    except (ValueError, FileNotFoundError) as e:
        print("ERROR " + str(e), file=sys.stderr)
        return 2
    if not files:
        print("ERROR 没有可扫描文件（支持 .md .txt .docx .html .htm .srt .vtt .ass）", file=sys.stderr)
        return 2

    report = {"schema": "fde.ai-flavor-guard.surface-scan/v1", "tool": "scan_surface.py",
              "generated_at": datetime.now(timezone.utc).isoformat(),
              "profile": args.profile, "gate": args.gate, "files": [], "totals": {"ERROR": 0, "WARN": 0}, "findings": []}
    for path in files:
        ext = path.suffix.lower()
        surface = SUPPORTED[ext]
        entry = {"file": str(path), "surface": surface, "blocks": 0}
        try:
            blocks = extract_blocks(path, ext)
            if blocks is None:
                data = run_flavor_on_file(path, args.profile, args.gate)
                entry["blocks"] = data.get("word_count", 0)
                for fnd in data.get("findings", []):
                    f = dict(fnd)
                    f.update({"file": str(path), "surface": surface, "location": f"L{fnd.get('line', 0)}"})
                    report["findings"].append(f)
            else:
                blocks = [(loc, clean_text(t)) for loc, t in blocks if clean_text(t)]
                entry["blocks"] = len(blocks)
                if not blocks:
                    report["files"].append(entry)
                    continue
                with tempfile.TemporaryDirectory(prefix="afg_surface_md_") as td:
                    md = os.path.join(td, "surface.md")
                    with open(md, "w", encoding="utf-8") as fh:
                        for i, (loc, text) in enumerate(blocks):
                            fh.write(text.replace("\n", " ") + "\n\n")
                    data = run_flavor_on_file(md, args.profile, args.gate)
                for fnd in data.get("findings", []):
                    line = int(fnd.get("line", 1) or 1)
                    idx = max(0, min(len(blocks) - 1, (line - 1) // 2))
                    f = dict(fnd)
                    f.update({"file": str(path), "surface": surface, "location": blocks[idx][0]})
                    report["findings"].append(f)
        except Exception as e:
            print(f"ERROR 处理 {path} 失败：{e}", file=sys.stderr)
            return 2
        report["files"].append(entry)

    for fnd in report["findings"]:
        sev = fnd.get("severity", "WARN")
        if sev in report["totals"]:
            report["totals"][sev] += 1
    if args.json_out:
        Path(args.json_out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.json_out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    md = render_report(report)
    if args.report:
        Path(args.report).parent.mkdir(parents=True, exist_ok=True)
        Path(args.report).write_text(md, encoding="utf-8")
    print("scan_surface: 扫描 %d 个文件 · ERROR %d / WARN %d" % (len(report["files"]), report["totals"]["ERROR"], report["totals"]["WARN"]))
    for fnd in report["findings"]:
        print(f"  [{fnd['severity']}] {fnd['rule']} {fnd['surface']} {os.path.basename(fnd['file'])} {fnd['location']}：{fnd['message']}")
    return 1 if report["totals"]["ERROR"] else 0


if __name__ == "__main__":
    sys.exit(main())
