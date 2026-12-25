#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""check_consistency.py — ai-flavor-guard delivery 档：跨文档事实对账（DG-03）

对账以「键」为中心，把同一键在多份文档里的取值并列。脚本不猜基准：
- 默认只做算术核对（明细求和 vs 合计），不需要账本；不给账本不做跨文档键值比较；
- 传入 --ledger 才按账本的键/别名/正则比较；给 authority 时以权威源为准（不同 = 必须修），
  未给 authority 的不同取值 = 需确认（DG-03-01），由单一来源责任人裁决；
- 表格明细求和与合计/总计不符 → 必须修（DG-03-02），是已证实的算术错误；
- 指定账本里列出、但在所扫文档里完全没出现的键 → 需确认（DG-03-03）；
- --auto-discover 是实验模式：自动把表格首列当候选键，结果标「候选键，非结论」。

支持 .md / .txt / .docx（标准库解析）。文档里可直接读取的事实来源：
  1) 表格行：第一格为键，第二格为值（Markdown 表格与 Word 表格均可）；
  2) 行内「键：值」：仅当键列在 --ledger 的 keys/aliases 中，或 keys 里给了 pattern；
  3) 源文本里的自定义正则（ledger.patterns）。

用法:
  python check_consistency.py <文件或目录...> [--ledger facts.json] [--auto-discover] [--report report.md] [--json report.json]

ledger 示例（fact-ledger.json）:
  {
    "keys": [
      "SSH 端口",
      {"name": "PRD 应用版本", "aliases": ["PRD版本"], "pattern": "应用版本[：:]\\s*(v?[\\d.]+)",
       "unit": "", "range": "", "authority": "test-report.docx", "confirmed_version": "v1.2.0", "confirmed_by": "项目负责人"}
    ],
    "aliases": {"SSH 端口": ["SSH端口"]},
    "patterns": {"接口前缀": "接口前缀[：:]\\s*([^\\s|]+)"}
  }

退出码: 0 = 无已证实错误（可含需确认）；1 = 存在必须修/阻断（权威源不符或求和错误）; 2 = 参数/文件错误
"""
import argparse
import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
NUMERIC_HEADER = re.compile(r"数量|条数|个数|金额|处数|项数|笔数")


def norm_key(k):
    k = (k or "").strip().strip("*").strip()
    k = k.rstrip("：:").strip()
    return re.sub(r"\s+", "", k).lower()


def norm_val(v):
    v = (v or "").strip().strip("*").strip()
    return re.sub(r"\s+", " ", v)


def is_short_fact(val):
    if not val or len(val) > 80:
        return False
    if any(ch in val for ch in "\n\r"):
        return False
    return True


def parse_md(path):
    """返回 (tables, pairs, texts)。tables: [{header:[...], rows:[[...]], loc}]"""
    text = open(path, "r", encoding="utf-8-sig", errors="replace").read()
    lines = text.splitlines()
    tables, pairs, texts = [], [], []
    i = 0
    in_fence = False
    while i < len(lines):
        line = lines[i]
        if re.match(r"^\s*(```|~~~)", line):
            in_fence = not in_fence
            i += 1
            continue
        if in_fence:
            i += 1
            continue
        if re.match(r"^\s*\|.*\|\s*$", line):
            block = []
            start = i
            while i < len(lines) and re.match(r"^\s*\|.*\|\s*$", lines[i]):
                block.append(lines[i].strip().strip("|"))
                i += 1
            rows = []
            for cellrow in block:
                cells = [c.strip() for c in cellrow.split("|")]
                if all(re.fullmatch(r":?-{2,}:?", c or "-") for c in cells if c):
                    continue
                rows.append(cells)
            if len(rows) >= 2:
                tables.append({"header": rows[0], "rows": rows[1:], "loc": "L%d" % (start + 1)})
                for r in rows[1:]:
                    if len(r) >= 2 and r[0] and is_short_fact(r[1]):
                        pairs.append({"key": r[0], "value": r[1], "loc": "L%d" % (start + 1)})
            i += 0
            continue
        m = re.match(r"^\s*(?:\*\*)?([^：:|]{1,30}?)(?:\*\*)?\s*[：:]\s*(.+?)\s*$", line)
        if m and not line.lstrip().startswith(("#", ">", http_prefix())):
            pairs.append({"key": m.group(1).strip(), "value": m.group(2).strip(), "loc": "L%d" % (i + 1), "inline": True})
        if line.strip():
            texts.append((line, "L%d" % (i + 1)))
        i += 1
    return tables, pairs, texts


def http_prefix():
    return "http"


def docx_iter(path):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
        body = root.find(W + "body")
        if body is None:
            return
        for child in list(body):
            if child.tag == W + "p":
                t = "".join(x.text or "" for x in child.iter(W + "t"))
                if t.strip():
                    yield ("p", t, None)
            elif child.tag == W + "tbl":
                rows = []
                for tr in child.findall(W + "tr"):
                    cells = []
                    for tc in tr.findall(W + "tc"):
                        cells.append("".join(x.text or "" for x in tc.iter(W + "t")).strip())
                    rows.append(cells)
                yield ("tbl", None, rows)


def parse_docx(path):
    tables, pairs, texts = [], [], []
    for kind, text, rows in docx_iter(path):
        if kind == "p":
            m = re.match(r"^\s*(?:\*\*)?([^：:|]{1,30}?)(?:\*\*)?\s*[：:]\s*(.+?)\s*$", text)
            if m:
                pairs.append({"key": m.group(1).strip(), "value": m.group(2).strip(), "loc": "p", "inline": True})
            texts.append((text, "p"))
        else:
            if len(rows) >= 2:
                tables.append({"header": rows[0], "rows": rows[1:], "loc": "table"})
                for r in rows[1:]:
                    if len(r) >= 2 and r[0] and is_short_fact(r[1]):
                        pairs.append({"key": r[0], "value": r[1], "loc": "table", "inline": False})
    return tables, pairs, texts


def parse_txt(path):
    pairs, texts = [], []
    for i, line in enumerate(open(path, "r", encoding="utf-8-sig", errors="replace"), 1):
        line = line.rstrip("\n")
        if line.strip():
            texts.append((line, "L%d" % i))
    return [], pairs, texts


def load_ledger(path):
    if not path:
        return None
    with open(path, "r", encoding="utf-8-sig") as f:
        led = json.load(f)
    canon = {}
    specs = {}

    def reg(name, aliases=None, spec=None):
        canon[norm_key(name)] = name
        specs[name] = spec or {}
        for a in aliases or []:
            canon[norm_key(a)] = name

    for item in led.get("keys", []):
        if isinstance(item, dict):
            name = item.get("name") or item.get("key")
            if not name:
                continue
            reg(name, item.get("aliases") or [], item)
            if item.get("pattern"):
                led.setdefault("patterns", {})[name] = item["pattern"]
        else:
            reg(str(item))
    for k, aliases in (led.get("aliases") or {}).items():
        canon[norm_key(k)] = k
        specs.setdefault(k, {})
        for a in aliases:
            canon[norm_key(a)] = k
    for key in (led.get("patterns") or {}):
        if norm_key(key) not in canon:
            reg(key)
    led["_canon"] = canon
    led["_specs"] = specs
    return led


def parse_number(s):
    s = s.strip().replace(",", "").replace("，", "").replace(" ", "")
    m = re.fullmatch(r"[-+]?\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else None


def main(argv=None):
    ap = argparse.ArgumentParser(description="跨文档事实对账（DG-03）")
    ap.add_argument("paths", nargs="+", help="文件或目录（.md/.txt/.docx）")
    ap.add_argument("--ledger", help="事实账本 JSON（keys 可为字符串或含 name/aliases/pattern/unit/range/authority/confirmed_version/confirmed_by 的对象；另有 aliases / patterns）")
    ap.add_argument("--auto-discover", action="store_true", help="实验模式：未给账本时把表格键值自动当候选比较；结果标「候选键，非结论」")
    ap.add_argument("--report", help="Markdown 报告输出路径")
    ap.add_argument("--json", dest="json_out", help="JSON 输出路径")
    args = ap.parse_args(argv)

    try:
        ledger = load_ledger(args.ledger)
    except Exception as e:
        print("ERROR 账本无法读取：%s" % e, file=sys.stderr)
        return 2

    files = []
    for p in args.paths:
        if os.path.isdir(p):
            for root, dirs, names in os.walk(p):
                dirs[:] = [d for d in dirs if not d.startswith(".") and d != "__pycache__"]
                for n in sorted(names):
                    if os.path.splitext(n)[1].lower() in (".md", ".txt", ".docx") and not n.startswith("~$"):
                        files.append(os.path.join(root, n))
        elif os.path.isfile(p):
            files.append(p)
        else:
            print("ERROR 路径不存在：%s" % p, file=sys.stderr)
            return 2
    if not files:
        print("ERROR 未找到可对账文件", file=sys.stderr)
        return 2

    findings = []
    entries = []          # {key, value, file, loc}
    tables_all = []       # {file, header, rows, loc}
    texts_all = []        # {file, text, loc}

    def add(rule, severity, fname, loc, key, judgement, detail, suggestion):
        findings.append({"rule": rule, "severity": severity, "file": fname, "location": loc,
                         "key": key, "judgement": judgement, "detail": detail, "suggestion": suggestion})

    canon = ledger.get("_canon", {}) if ledger else {}
    patterns = (ledger.get("patterns") or {}) if ledger else {}

    for path in files:
        ext = os.path.splitext(path)[1].lower()
        try:
            if ext == ".docx":
                tables, pairs, texts = parse_docx(path)
            elif ext == ".md":
                tables, pairs, texts = parse_md(path)
            else:
                tables, pairs, texts = parse_txt(path)
        except Exception as e:
            print("ERROR 无法读取 %s：%s" % (path, e), file=sys.stderr)
            return 2
        for t in tables:
            t["file"] = path
            tables_all.append(t)
        for tx in texts:
            texts_all.append({"file": path, "text": tx[0], "loc": tx[1]})
        for pr in pairs:
            k = norm_key(pr["key"])
            if ledger is not None:
                if k not in canon:
                    continue
                canonical = canon[k]
            elif args.auto_discover:
                # 实验模式：仅当显式 --auto-discover 才比较通用表头；结果标候选非结论
                if pr.get("inline"):
                    continue
                canonical = pr["key"].strip()
            else:
                # 默认：不给账本不做跨文档比较（只做下方求和算术核对）
                continue
            v = norm_val(pr["value"])
            if not is_short_fact(v):
                continue
            # 过滤纯数值句尾标点
            entries.append({"key": canonical, "value": v, "file": path, "loc": pr["loc"]})
        if ledger:
            for key, pattern in patterns.items():
                try:
                    rx = re.compile(pattern)
                except re.error:
                    continue
                for tx, loc in texts:
                    for m in rx.finditer(tx):
                        val = norm_val(m.group(1) if m.groups() else m.group(0))
                        entries.append({"key": key, "value": val, "file": path, "loc": loc})

    # ---- DG-03-01 同键多值冲突（需确认）----
    groups = {}
    for e in entries:
        groups.setdefault(norm_key(e["key"]), []).append(e)
    keys_seen = set()
    for gk, es in groups.items():
        key = es[0]["key"]
        keys_seen.add(norm_key(key))
        values = {}
        for e in es:
            values.setdefault(norm_val(e["value"]), []).append("%s @ %s" % (os.path.basename(e["file"]), e["loc"]))
        if len(values) > 1:
            detail = "；".join("%s（%s）" % (v, "、".join(where)) for v, where in sorted(values.items()))
            if ledger is None:
                add("DG-03-01", "需确认", "", "", key, "候选键，非结论：跨文档取值差异（%d 种）" % len(values), detail,
                    "这是自动发现的候选键，不是结论；请建立 facts.json 明确键、别名、权威来源后再判断")
                continue
            spec = (ledger.get("_specs") or {}).get(key) or {}
            auth = spec.get("authority") or spec.get("authoritative_source") or spec.get("source")
            if isinstance(auth, dict):
                auth = auth.get("doc") or auth.get("file")
            if auth:
                auth_base = os.path.basename(str(auth)).lower()
                matches = [v for v, where in values.items() if any(auth_base in w.lower() for w in where)]
                if len(matches) == 1:
                    auth_val = matches[0]
                    detail = detail + "；权威源（%s）= %s" % (os.path.basename(str(auth)), auth_val)
                    add("DG-03-01", "必须修", "", "", key, "与权威来源不符（%d 种取值）" % len(values), detail,
                        "以权威来源为准；确认版本 %s / 确认人 %s；同步更新其余文档" % (
                            spec.get("confirmed_version") or "未填", spec.get("confirmed_by") or "未填"))
                    continue
            add("DG-03-01", "需确认", "", "", key, "跨文档取值冲突（%d 种）" % len(values), detail,
                "按事实账本确认权威来源与适用版本；一次采集同时更新所有文档，不代改数字")

    # ---- DG-03-03 账本指定键未出现（需确认）----
    if ledger:
        for nk, key in canon.items():
            if nk not in keys_seen:
                add("DG-03-03", "需确认", "", "", key, "账本键在所扫文档中未找到", "未提取到该键的任何取值",
                    "核对键名、别名或 pattern；确认是否漏写该事实")

    # ---- DG-03-02 表格求和核对（已证实错误）----
    for t in tables_all:
        header = t["header"]
        rows = t["rows"]
        if not rows:
            continue
        col = None
        for ci, h in enumerate(header):
            if NUMERIC_HEADER.search(h or ""):
                col = ci
                break
        if col is None:
            continue
        total_row = None
        for r in rows:
            if r and re.search(r"合计|总计", r[0] or ""):
                total_row = r
                break
        if total_row is None or col >= len(total_row):
            continue
        total = parse_number(total_row[col])
        if total is None:
            continue
        vals = []
        for r in rows:
            if r is total_row or len(r) <= col:
                continue
            n = parse_number(r[col])
            if n is not None:
                vals.append(n)
        if not vals:
            continue
        s = sum(vals)
        if abs(s - total) > 1e-6 * max(1.0, abs(total)):
            add("DG-03-02", "必须修", t["file"], t["loc"], header[col] or "合计",
                "明细求和与合计不符（合计 %s，明细和 %s）" % (total_row[col], ("%g" % s)),
                "表中数值列逐行相加与合计/总计行不一致",
                "核对明细或合计单元格；以原始明细数据为准修正")

    summary = {"阻断": 0, "必须修": 0, "需确认": 0, "可选润色": 0, "误报保留": 0}
    for f in findings:
        summary[f["severity"]] += 1
    report = {
        "schema": "fde.ai-flavor-guard.consistency-check/v1",
        "tool": "check_consistency.py",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "inputs": files,
        "ledger": args.ledger,
        "summary": summary,
        "findings": findings,
    }
    if args.json_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.json_out)), exist_ok=True)
        open(args.json_out, "w", encoding="utf-8").write(json.dumps(report, ensure_ascii=False, indent=2))
    lines = ["# 跨文档事实对账报告（ai-flavor-guard · delivery 档 · DG-03）", "",
             "> 生成时间：%s · 扫描文件：%d 个 · 需确认 %d / 必须修 %d" % (
                 report["generated_at"], len(files), summary["需确认"], summary["必须修"]), "",
             "> 脚本只做差异定位，不猜哪个值正确；「需确认」由单一来源责任人裁决。", ""]
    if findings:
        lines += ["| 严重度 | 规则 | 键 | 文件 | 位置 | 判定 | 详情 | 建议 |", "| --- | --- | --- | --- | --- | --- | --- | --- |"]
        order = {"阻断": 0, "必须修": 1, "需确认": 2}
        for f in sorted(findings, key=lambda x: (order.get(x["severity"], 9), x["rule"], x["key"])):
            lines.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % (
                f["severity"], f["rule"], f["key"], os.path.basename(f["file"]), f["location"],
                f["judgement"], f["detail"].replace("|", "\\|"), f["suggestion"].replace("|", "\\|")))
    else:
        lines.append("未发现冲突。")
    md = "\n".join(lines) + "\n"
    if args.report:
        os.makedirs(os.path.dirname(os.path.abspath(args.report)), exist_ok=True)
        open(args.report, "w", encoding="utf-8").write(md)
    print("check_consistency: 扫描 %d 个文件 · 已证实错误 %d / 待确认 %d" % (
        len(files), summary["必须修"] + summary["阻断"], summary["需确认"]))
    for f in findings:
        print("  [%s] %s %s：%s" % (f["severity"], f["rule"], f["key"], f["judgement"]))
    return 1 if (summary["必须修"] or summary["阻断"]) else 0


if __name__ == "__main__":
    sys.exit(main())
