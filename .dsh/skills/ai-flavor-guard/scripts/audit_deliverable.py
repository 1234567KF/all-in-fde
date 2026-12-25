#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""audit_deliverable.py — ai-flavor-guard delivery 档：交付物字面与结构确定性检查

只做确定性和候选标记，不替代语义审查，不判断「是否伪造」或「谁签的字」。
支持 .md / .txt / .docx（docx 用标准库 zipfile + XML 解析，不依赖 python-docx）。

用法:
  python audit_deliverable.py <文件或目录> [--report report.md] [--json report.json]

退出码: 0 = 无「阻断」「必须修」（可有需确认）; 1 = 存在阻断或必须修; 2 = 参数/文件错误

规则（与 references/delivery-integrity.md 一致；语言层 AF-* 由 scan_flavor.py 管，本脚本不重复）:
  DG-01-01 叠词/虚词重复（必须修）
  DG-01-02 括号未闭合（必须修）
  DG-01-03 裸 Markdown 残留 / 批注标记泄漏（必须修；仅 DOCX 正文）
  DG-01-04 字面转义 \\r\\n（必须修）/ \\n、\\t（需确认）
  DG-01-05 URL 截断或占位（必须修）
  DG-01-06 异常 Unicode：U+FFFD、零宽字符（必须修/需确认）
  DG-01-07 表格空单元格占位（必须修/需确认）
  DG-02-01 标题层级跳号（必须修）
  DG-02-02 空节候选（需确认）
  DG-02-03 章内自指引用（必须修）
  DG-02-04 引用目标未找到（需确认；目录缓存页码请用 Word/LibreOffice 实测）
  DG-04-01 疑似以 grep / 文件数 / 行数当依据（需确认）
  DG-06-01 本机绝对路径（必须修）
  DG-06-02 内网 IP（需确认）
  DG-06-03 凭据/口令回显（阻断；报告只报位置，值已遮蔽）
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

# 合法叠字白名单（常见的 AA 副词/量词）
AA_WHITELIST = {
    "人人", "天天", "常常", "往往", "渐渐", "刚刚", "仅仅", "各各", "处处", "时时",
    "事事", "步步", "层层", "件件", "条条", "项项", "种种", "样样", "家家", "户户",
    "年年", "月月", "日日", "夜夜", "久久", "缓缓", "慢慢", "轻轻", "悄悄", "默默",
    "纷纷", "连连", "频频", "屡屡", "一一", "多多", "少少", "偏偏", "恰恰", "明明",
    "稍稍", "略略", "微微", "早早", "好好", "白白", "真真", "处处",
}
REPEAT_WORD = re.compile(r"([\u4e00-\u9fa5]{2})\1")
REPEAT_FUNC = re.compile(r"([的了和与及在是为对把被就都也而且或])\1")
PLACEHOLDER_HARD = {"/", "TODO", "TBD", "待补"}
PLACEHOLDER_SOFT = {"待定", "暂无"}

BRACKET_PAIRS = [("（", "）"), ("(", ")"), ("【", "】"), ("《", "》"), ("〈", "〉")]


def excerpt(text, start, end, width=36):
    s = max(0, start - 12)
    e = min(len(text), end + 12)
    out = text[s:e].replace("\n", " ").replace("\r", " ").strip()
    return out[:width * 2]


def heading_num(text):
    m = re.match(r"^(\d+(?:\.\d+)*)(?:[\s、.．]|$)", text.strip())
    return m.group(1) if m else None


def heading_level(style, outline):
    if outline is not None:
        return outline + 1
    if not style:
        return None
    s = style.strip().lower()
    m = re.match(r"^(?:heading|标题)\s*([1-9])$", s)
    if m:
        return int(m.group(1))
    if s.isdigit() and 1 <= int(s) <= 9:
        return int(s)
    return None


def read_docx(path):
    units = []
    has_toc = False
    image_count = 0
    creator = desc = ""
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        image_count = len([n for n in names if n.startswith("word/media/")])
        root = ET.fromstring(z.read("word/document.xml"))
        body = root.find(W + "body")
        p_idx = 0
        t_idx = 0
        if body is not None:
            for child in list(body):
                if child.tag == W + "p":
                    instr = "".join(t.text or "" for t in child.iter(W + "instrText"))
                    if "TOC" in instr.upper():
                        has_toc = True
                    text = "".join(t.text or "" for t in child.iter(W + "t"))
                    if not text.strip():
                        continue
                    style = ""
                    outline = None
                    pPr = child.find(W + "pPr")
                    if pPr is not None:
                        ps = pPr.find(W + "pStyle")
                        if ps is not None:
                            style = ps.get(W + "val") or ""
                        ol = pPr.find(W + "outlineLvl")
                        if ol is not None and ol.get(W + "val") is not None:
                            try:
                                outline = int(ol.get(W + "val"))
                            except ValueError:
                                outline = None
                    lvl = heading_level(style, outline)
                    p_idx += 1
                    units.append({
                        "kind": "heading" if lvl else "paragraph",
                        "level": lvl,
                        "text": text,
                        "loc": "p%d" % p_idx,
                    })
                elif child.tag == W + "tbl":
                    t_idx += 1
                    rows = child.findall(W + "tr")
                    for ri, tr in enumerate(rows, 1):
                        cells = tr.findall(W + "tc")
                        for ci, tc in enumerate(cells, 1):
                            text = "".join(t.text or "" for t in tc.iter(W + "t"))
                            if text.strip():
                                units.append({
                                    "kind": "table_cell",
                                    "level": None,
                                    "text": text,
                                    "loc": "t%d[%d,%d]" % (t_idx, ri, ci),
                                })
        if "docProps/core.xml" in names:
            try:
                c = ET.fromstring(z.read("docProps/core.xml"))
                for e in c.iter():
                    tag = e.tag.split("}")[-1]
                    if tag == "creator":
                        creator = e.text or ""
                    if tag == "description":
                        desc = e.text or ""
            except Exception:
                pass
    return units, has_toc, image_count, creator, desc


def read_markdown(path):
    text = open(path, "r", encoding="utf-8-sig", errors="replace").read()
    lines = text.splitlines()
    units = []
    in_fence = False
    buf = []
    p_idx = 0
    h_idx = 0
    t_idx = 0

    def flush():
        nonlocal buf, p_idx
        if buf:
            p_idx += 1
            units.append({"kind": "paragraph", "level": None, "text": " ".join(buf), "loc": "p%d" % p_idx})
            buf = []

    for raw in lines:
        line = raw.rstrip("\n")
        if re.match(r"^\s*(```|~~~)", line):
            flush()
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m:
            flush()
            h_idx += 1
            units.append({"kind": "heading", "level": len(m.group(1)), "text": m.group(2).strip(), "loc": "h%d" % h_idx})
            continue
        if re.match(r"^\s*\|.*\|\s*$", line):
            flush()
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-{2,}:?", c or "-") for c in cells if c):
                continue
            t_idx += 1
            for ci, c in enumerate(cells, 1):
                if c:
                    units.append({"kind": "table_cell", "level": None, "text": c, "loc": "tbl%d[%d]" % (t_idx, ci)})
            continue
        if not line.strip():
            flush()
            continue
        buf.append(line.strip())
    flush()
    has_toc = bool(re.search(r"\[TOC\]|^\s*#+\s*目录\s*$", text, re.M))
    return units, has_toc, 0, "", ""


def read_text(path):
    text = open(path, "r", encoding="utf-8-sig", errors="replace").read()
    units = []
    for i, line in enumerate(text.splitlines(), 1):
        if line.strip():
            units.append({"kind": "paragraph", "level": None, "text": line.strip(), "loc": "L%d" % i})
    return units, False, 0, "", ""


def audit_units(fname, units, kind):
    findings = []
    notes = []

    def add(rule, severity, loc, ex, judgement, basis, suggestion):
        findings.append({
            "rule": rule, "severity": severity, "file": fname, "location": loc,
            "excerpt": ex, "judgement": judgement, "basis": basis, "suggestion": suggestion,
        })

    # ---- 预备：标题编号集合、图/表/附录题注集合 ----
    heading_nums = set()
    fig_caps, tbl_caps, app_caps = set(), set(), set()
    for u in units:
        t = u["text"].strip()
        if u["kind"] == "heading":
            hn = heading_num(t)
            if hn:
                heading_nums.add(hn)
            m = re.match(r"^附录\s*([A-Z\d]+)", t)
            if m:
                app_caps.add(m.group(1))
        m = re.match(r"^图\s*(\d+)\s*[-–—]\s*(\d+)", t)
        if m:
            fig_caps.add("%s-%s" % (m.group(1), m.group(2)))
        m = re.match(r"^表\s*(\d+)\s*[-–—]\s*(\d+)", t)
        if m:
            tbl_caps.add("%s-%s" % (m.group(1), m.group(2)))

    # 标题层级检查、空节与本节点
    seen_finding_keys = set()

    def dedupe(rule, loc):
        k = (rule, loc)
        if k in seen_finding_keys:
            return False
        seen_finding_keys.add(k)
        return True

    cur_section = None
    prev_level = None
    for i, u in enumerate(units):
        text = u["text"]
        loc = u["loc"]
        if u["kind"] == "heading":
            lvl = u["level"] or 1
            if prev_level is not None and lvl > prev_level + 1:
                add("DG-02-01", "必须修", loc,
                    text.strip()[:60],
                    "标题层级跳号（H%d → H%d）" % (prev_level, lvl),
                    "标题层级应逐级递增",
                    "补齐中间层级或调整标题级别")
            prev_level = lvl
            hn = heading_num(text.strip())
            if hn:
                cur_section = hn
            # 空节候选
            nxt = units[i + 1] if i + 1 < len(units) else None
            if nxt is None or (nxt["kind"] == "heading" and (nxt["level"] or 1) <= lvl):
                add("DG-02-02", "需确认", loc,
                    text.strip()[:60],
                    "空节候选：标题后没有正文",
                    "标题与下级标题或文末之间无内容",
                    "确认是否漏写正文，或删除空标题")

        # ============ DG-01 字面完整性 ============
        # 叠词/虚词重复
        for m in REPEAT_WORD.finditer(text):
            w = m.group(0)
            if w in AA_WHITELIST:
                continue
            if "。" in w:
                continue
            if dedupe("DG-01-01", loc):
                add("DG-01-01", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "重复词：%s" % w, "连续两个相同双字词，疑似叠字", "删去重复的一次")
                break
        for m in REPEAT_FUNC.finditer(text):
            if dedupe("DG-01-01", loc):
                add("DG-01-01", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "虚词重复：%s" % m.group(0), "相邻重复的虚词", "删去重复虚词")
                break

        # 括号未闭合
        for op, cl in BRACKET_PAIRS:
            if text.count(op) != text.count(cl):
                if dedupe("DG-01-02", loc):
                    add("DG-01-02", "必须修", loc, text.strip()[:60],
                        "括号未闭合：%s=%d、%s=%d" % (op, text.count(op), cl, text.count(cl)),
                        "同一段内左右括号数量不一致", "补齐缺失括号或删除多余括号")
                    break

        if kind == "docx":
            # 裸 Markdown / 批注标记泄漏
            if "`" in text or "{{批注:" in text or "{{批注：" in text:
                if dedupe("DG-01-03", loc):
                    add("DG-01-03", "必须修", loc, text.strip()[:60],
                        "DOCX 正文残留裸 Markdown 反引号或 {{批注: ...}} 标记",
                        "交付 DOCX 正文不应出现 Markdown 语法或未转换的批注标记",
                        "去掉反引号保留内容；批注请走 Word 批注转换")

        # 字面转义
        m = re.search(r"\\r\\n", text)
        if m and dedupe("DG-01-04", loc):
            add("DG-01-04", "必须修", loc, excerpt(text, m.start(), m.end()),
                "字面转义 \\r\\n", "文本中出现字面反斜杠序列，疑似转义残留", "删除字面转义，恢复真实换行或空格")
        else:
            m = re.search(r"\\[nt]", text)
            if m and dedupe("DG-01-04", loc):
                add("DG-01-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                    "字面转义 %s" % m.group(0), "疑似转义残留，也可能是代码/正则写法", "确认是否为正文残留；代码中的合法转义保留")

        # URL 截断/占位
        m = re.search(r"https?://[^\s)）>\]]*(?:\.\.\.|…)", text)
        if not m:
            m = re.search(r"https?://\s*[)）\]\s]*$", text.strip())
        if not m:
            m = re.search(r"https?://\.\.\.", text)
        if m and dedupe("DG-01-05", loc):
            add("DG-01-05", "必须修", loc, excerpt(text, m.start(), m.end()),
                "URL 截断或占位", "链接不完整，读者无法访问或核对来源", "补全可访问 URL；无法提供则删除链接并说明来源")

        # 异常 Unicode
        bad = [ch for ch in text if ch == "\ufffd"]
        if bad and dedupe("DG-01-06", loc):
            add("DG-01-06", "必须修", loc, text.strip()[:60], "包含替换字符 U+FFFD", "编码损坏的典型表现", "回到原始文件重新导出该段")
        zw = [ch for ch in text if ch in "\u200b\u200c\u200d\ufeff"]
        if zw and dedupe("DG-01-06-zw", loc):
            add("DG-01-06", "需确认", loc, text.strip()[:60],
                "包含零宽字符 %d 处" % len(zw), "复制/导出残留，可能影响检索与比对", "清除零宽字符")

        # 表格空单元格占位
        if u["kind"] == "table_cell":
            cell = text.strip()
            if cell in PLACEHOLDER_HARD and dedupe("DG-01-07", loc):
                add("DG-01-07", "必须修", loc, "表格单元格为 %r" % cell,
                    "空单元格占位", "交付文件不能以 /、TODO、TBD 等占位代替内容", "补真实内容或删除空单元格/行")
            elif cell in PLACEHOLDER_SOFT and dedupe("DG-01-07", loc):
                add("DG-01-07", "需确认", loc, "表格单元格为 %r" % cell,
                    "疑似占位符", "交付文件不应以「待定/暂无」代替已确认内容", "确认后补内容；确属待办需标责任人与日期")

        # 正文/表格单元的引用检查
        if u["kind"] in ("paragraph", "table_cell"):
            # 自指
            for m in re.finditer(r"(?:详见|参见|见|如见)\s*第\s*(\d+(?:\.\d+)*)\s*节", text):
                if cur_section and m.group(1) == cur_section and dedupe("DG-02-03", loc):
                    add("DG-02-03", "必须修", loc, excerpt(text, m.start(), m.end()),
                        "章内自指引用：第 %s 节" % m.group(1), "所在章节即被引用的章节（当前 %s）" % cur_section,
                        "删去自指括号，或改为具体子节/保留正文")
            m = re.search(r"(?:详见|参见|见)\s*本节", text)
            if m and dedupe("DG-02-03", loc):
                add("DG-02-03", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "章内自指引用：本节", "所在段落已在目标节内", "删去自指表述")

            # 引用目标未找到（仅在文档有编号标题时检查，避免误伤未编号文档）
            if heading_nums:
                for m in re.finditer(r"第\s*(\d+(?:\.\d+)*)\s*[章节]", text):
                    target = m.group(1)
                    if target != cur_section and target not in heading_nums and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：第 %s 节" % target, "文档标题中未见编号 %s" % target,
                            "核对章节编号；确属其他文档则注明「见另册」")
                for m in re.finditer(r"§\s*(\d+(?:\.\d+)*)", text):
                    target = m.group(1)
                    if target not in heading_nums and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：§%s" % target, "文档标题中未见编号 %s" % target,
                            "核对章节编号或补交被引用文件")
                for m in re.finditer(r"(?:详见|参见|见)\s*(\d+(?:\.\d+)+)(?!\s*[章节])", text):
                    target = m.group(1)
                    if target not in heading_nums and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：%s" % target, "文档标题中未见编号 %s" % target,
                            "核对章节编号或补交被引用文件")
            if fig_caps:
                for m in re.finditer(r"图\s*(\d+)\s*[-–—]\s*(\d+)", text):
                    key = "%s-%s" % (m.group(1), m.group(2))
                    if key not in fig_caps and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：图 %s" % key, "文档中未见题注「图 %s」" % key,
                            "核对图号，或补交被引用附件")
            if tbl_caps:
                for m in re.finditer(r"表\s*(\d+)\s*[-–—]\s*(\d+)", text):
                    key = "%s-%s" % (m.group(1), m.group(2))
                    if key not in tbl_caps and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：表 %s" % key, "文档中未见题注「表 %s」" % key,
                            "核对表号，或补交被引用附件")
            if app_caps:
                for m in re.finditer(r"附录\s*([A-Z\d]+)", text):
                    key = m.group(1)
                    if key not in app_caps and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：附录 %s" % key, "文档中未见附录 %s" % key,
                            "核对附录编号，或补交被引用文件")

        # ---- DG-04 依据与口吻（仅标记模式）----
        if re.search(r"\bgrep\b|wc\s+-l|共\s*\d+\s*个文件|\d+\s*行代码|源码行数", text, re.I):
            if dedupe("DG-04-01", loc):
                add("DG-04-01", "需确认", loc, text.strip()[:60],
                    "疑似以 grep / 文件数 / 行数当设计依据", "设计文档应以设计决策与约束为主，代码盘点只能作实现映射并注明范围",
                    "确认是否为可追溯的实现说明；若是，注明采集日期与范围，改为可检查的设计约束")

        # ---- DG-06 控制与安全 ----
        for m in re.finditer(r"(?<![A-Za-z])[A-Za-z]:\\[^\s\"'<>|]+", text):
            if dedupe("DG-06-01", loc):
                add("DG-06-01", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "本机绝对路径", "文档泄露本机目录结构，换机器不可用", "改为模块名/相对路径/占位符")
        for m in re.finditer(r"/(?:Users|home)/[A-Za-z0-9_.-]+/[^\s\"'<>|]*", text):
            if dedupe("DG-06-01", loc):
                add("DG-06-01", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "本机绝对路径（Unix）", "文档泄露本机目录结构", "改为模块名/相对路径/占位符")
        for m in re.finditer(r"\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b", text):
            if dedupe("DG-06-02", loc):
                add("DG-06-02", "需确认", loc, excerpt(text, m.start(), m.end()),
                    "内网 IP 地址", "文档含内网地址，交付前确认是否属可公开内容", "替换为占位符或删去；确属配置说明则保留并做交付边界确认")

        cred = (
            re.search(r"(?i)\b(?:password|passwd|pwd|secret|token|api[_-]?key)\s*[=:]\s*([^\s'\"，。；;]+)", text)
            or re.search(r"(?i)echo\s+\$?[A-Za-z0-9_]*PASSWORD", text)
            or re.search(r"-----BEGIN [A-Z ]*PRIVATE KEY-----", text)
            or re.search(r"(?i)Authorization:\s*Bearer\s+\S+", text)
            or re.search(r"\b(?:sk|pk)-[A-Za-z0-9]{12,}", text)
        )
        if cred and dedupe("DG-06-03", loc):
            prefix = text[:cred.start()].strip().replace("\n", " ")
            ex = (prefix[-16:] + " " if prefix else "") + "[凭据值已遮蔽]"
            add("DG-06-03", "阻断", loc, ex,
                "疑似凭据/口令回显", "匹配到凭据或令牌模式（报告不复述值）", "立即移除明文凭据；轮换已泄露凭证；改由密钥管理提供")

    if has_toc_placeholder(units):
        notes.append("%s：检测到目录标记/域；目录缓存页码须用 Word 或 LibreOffice 无界面渲染实测，本脚本不判页码。" % fname)
    return findings, notes


def has_toc_placeholder(units):
    for u in units:
        if u["kind"] == "heading" and u["text"].strip() == "目录":
            return True
    return False


def collect_files(paths):
    out = []
    for p in paths:
        if os.path.isdir(p):
            for root, dirs, files in os.walk(p):
                dirs[:] = [d for d in dirs if not d.startswith(".") and d != "__pycache__"]
                for f in sorted(files):
                    if f.startswith("~$"):
                        continue
                    if os.path.splitext(f)[1].lower() in (".md", ".txt", ".docx"):
                        out.append(os.path.join(root, f))
        elif os.path.isfile(p):
            out.append(p)
        else:
            raise FileNotFoundError(p)
    return out


def render_md(report):
    lines = []
    lines.append("# 交付物完整性审查报告（ai-flavor-guard · delivery 档）")
    lines.append("")
    lines.append("> 生成时间：%s" % report["generated_at"])
    lines.append("> 扫描文件：%d 个 · 发现：阻断 %d / 必须修 %d / 需确认 %d" % (
        len(report["inputs"]), report["summary"]["阻断"], report["summary"]["必须修"], report["summary"]["需确认"]))
    lines.append("")
    lines.append("## 交付缺陷（DG-*）")
    lines.append("")
    if report["findings"]:
        lines.append("| 严重度 | 规则 | 文件 | 位置 | 摘录 | 判定 | 依据 | 建议 |")
        lines.append("| --- | --- | --- | --- | --- | --- | --- | --- |")
        order = {"阻断": 0, "必须修": 1, "需确认": 2, "可选润色": 3, "误报保留": 4}
        for f in sorted(report["findings"], key=lambda x: (order.get(x["severity"], 9), x["rule"], x["file"])):
            ex = str(f["excerpt"]).replace("|", "\\|")
            lines.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % (
                f["severity"], f["rule"], os.path.basename(f["file"]), f["location"], ex,
                f["judgement"].replace("|", "\\|"), f["basis"].replace("|", "\\|"), f["suggestion"].replace("|", "\\|")))
    else:
        lines.append("无发现。")
    lines.append("")
    lines.append("## 语言风格（AF-*）")
    lines.append("")
    lines.append("本报告不含 AF-* 词汇/口吻指标；请另行运行 `scan_flavor.py --profile <档ID>`。两层结果分栏，不互相抵消（词汇零 ERROR 不能放过空章、断链或证据缺口）。")
    lines.append("")
    if report["notes"]:
        lines.append("## 备注（线索与人工项，不判）")
        lines.append("")
        for n in report["notes"]:
            lines.append("- " + n)
        lines.append("")
    lines.append("> 边界：脚本只做确定性和候选标记；「是否伪造」「谁签的字」「真值以哪份为准」必须由责任人看原件后裁决。")
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="交付物字面与结构确定性检查（DG-01/02/04/06）")
    ap.add_argument("paths", nargs="+", help="文件或目录（.md/.txt/.docx）")
    ap.add_argument("--report", help="Markdown 报告输出路径")
    ap.add_argument("--json", dest="json_out", help="JSON 输出路径")
    args = ap.parse_args(argv)
    try:
        files = collect_files(args.paths)
    except FileNotFoundError as e:
        print("ERROR 路径不存在：%s" % e, file=sys.stderr)
        return 2
    if not files:
        print("ERROR 未找到可审查文件（.md/.txt/.docx）", file=sys.stderr)
        return 2

    findings, notes, inputs = [], [], []
    for path in files:
        ext = os.path.splitext(path)[1].lower()
        try:
            if ext == ".docx":
                units, has_toc, imgs, creator, desc = read_docx(path)
                kind = "docx"
            elif ext == ".md":
                units, has_toc, imgs, creator, desc = read_markdown(path)
                kind = "md"
            else:
                units, has_toc, imgs, creator, desc = read_text(path)
                kind = "txt"
        except Exception as e:
            print("ERROR 无法读取 %s：%s" % (path, e), file=sys.stderr)
            return 2
        inputs.append(path)
        fs, ns = audit_units(path, units, kind)
        findings.extend(fs)
        notes.extend(ns)
        if kind == "docx":
            if has_toc:
                notes.append("%s：DOCX 含目录域（TOC）；目录缓存页码需 Word/LibreOffice 更新后实测。" % path)
            if imgs:
                notes.append("%s：含图片 %d 张；截图/签章/时间戳一致性需人工看原件（DG-05），脚本不判伪造。" % (path, imgs))
            if "python-docx" in (creator + " " + desc).lower():
                notes.append("%s：元数据含生成工具线索（creator/description 含 python-docx）——仅线索，不据此判内容虚假，也不清洗冒充人工。" % path)

    summary = {"阻断": 0, "必须修": 0, "需确认": 0, "可选润色": 0, "误报保留": 0}
    for f in findings:
        if f["severity"] in summary:
            summary[f["severity"]] += 1
    report = {
        "schema": "fde.ai-flavor-guard.delivery-audit/v1",
        "tool": "audit_deliverable.py",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "inputs": inputs,
        "summary": summary,
        "findings": findings,
        "notes": notes,
    }
    if args.json_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.json_out)), exist_ok=True)
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)
    md = render_md(report)
    if args.report:
        os.makedirs(os.path.dirname(os.path.abspath(args.report)), exist_ok=True)
        with open(args.report, "w", encoding="utf-8") as f:
            f.write(md)
    print("audit_deliverable: 扫描 %d 个文件 · 阻断 %d / 必须修 %d / 需确认 %d" % (
        len(inputs), summary["阻断"], summary["必须修"], summary["需确认"]))
    for f in findings:
        print("  [%s] %s %s %s：%s" % (f["severity"], f["rule"], os.path.basename(f["file"]), f["location"], f["judgement"]))
    return 1 if (summary["阻断"] or summary["必须修"]) else 0


if __name__ == "__main__":
    sys.exit(main())
