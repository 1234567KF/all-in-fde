#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""audit_deliverable.py — ai-flavor-guard delivery 档：交付物字面与结构确定性检查

只做确定性和候选标记，不替代语义审查，不判断「是否伪造」或「谁签的字」。
支持 .md / .txt / .docx（docx 用标准库 zipfile + XML 解析，不依赖 python-docx）。

用法:
  python audit_deliverable.py <文件或目录> [--report report.md] [--json report.json] [--allow-yellow]

退出码: 0 = 无「阻断」「必须修」（可有需确认）; 1 = 存在阻断或必须修; 2 = 参数/文件错误

规则（与 references/delivery-integrity.md 一致；语言层 AF-* 由 scan_flavor.py 管，本脚本不重复）:
  DG-01-01 叠词/虚词重复（必须修）
  DG-01-02 括号未闭合（必须修）
  DG-01-03 裸 Markdown 残留 / 批注标记泄漏（必须修；仅 DOCX 正文；合法配置表达式保留）
  DG-01-04 字面转义 \\r\\n（必须修）/ \\n、\\t（需确认）
  DG-01-05 URL 截断或占位（必须修）
  DG-01-06 异常 Unicode：U+FFFD、零宽字符（必须修/需确认）
  DG-01-07 表格空单元格占位（必须修/需确认）
  DG-01-08 正文黄色高亮 / 【待补…】模板占位（默认必须修；--allow-yellow 草稿模式降需确认）
            只查正文（word/document.xml），不读 comments.xml：拿不准的反馈应放 Word 批注
  DG-02-01 标题层级跳号（必须修）
  DG-02-02 空节候选（需确认）
  DG-02-03 章内自指引用（必须修）
  DG-02-04 引用目标未找到（需确认；外部可研/标准 § 只记未核原文，不判内部断链；目录缓存页码人工实测）
  DG-04-01 疑似以 grep / 文件数 / 行数当依据（需确认）
  DG-06-01 本机绝对路径：Windows 盘符与 /Users 必须修；容器/部署上下文的 /home 误报保留
  DG-06-02 内网 IP（需确认；按文档聚合计数、不回显值）
  DG-06-03 凭据/口令回显（阻断；报告只报位置，值已遮蔽）
  DG-07    文体与时态候选：方案/预案/承诺写已完成/实测（需确认）；报告结果列混设计值（必须修）
  DG-08    状态/资质/环境声明缺证据要素（需确认；至少需 E1/E2 证据）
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
RISK_CLAIM = re.compile(
    r"(?:已完成?信创适配|信创适配(?:完成|通过)|等保(?:三级|四级)?(?:测评|评估)?通过|"
    r"通过等保(?:三级|四级)?|等保(?:三级|四级)(?:建成|测评通过)|达到等保(?:三级|四级)?|"
    r"密码应用合规|国密认证|第三方检测报告通过|兼容性通过|试运行完成|已完成试运行|"
    r"上线成功|投运|通过验收|生产实测)"
)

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


def has_yellow_highlight(elem):
    """DOCX 段落/单元格是否含黄色高亮或黄色底纹（交付前需处理）。"""
    for h in elem.iter(W + "highlight"):
        v = (h.get(W + "val") or "").lower()
        if v in ("yellow", "darkyellow"):
            return True
    for s in elem.iter(W + "shd"):
        f = (s.get(W + "fill") or "").upper()
        if f in ("FFFF00", "FFEB9C", "FFE699", "FFD966"):
            return True
    return False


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
                        "highlight": has_yellow_highlight(child),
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
                                    "highlight": has_yellow_highlight(tc),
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


def audit_units(fname, units, kind, allow_yellow=False):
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
    ip_count = 0
    external_unverified = 0
    heading_text = " ".join(u["text"] for u in units if u["kind"] == "heading")
    doc_label = os.path.basename(fname) + " " + heading_text
    plan_like = bool(re.search(r"方案|计划|预案|承诺书|规划", doc_label)) and not re.search(r"报告|记录", doc_label)
    report_like = bool(re.search(r"报告|记录", doc_label))
    yellow_sev = "需确认" if allow_yellow else "必须修"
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

        # 模板占位与黄色高亮（DG-01-08；草稿模式 --allow-yellow 降需确认）
        ph = re.search(r"【[^】\n]{0,40}(?:待补|待确认|待办|待定|实际|建议)[^】\n]{0,40}】", text)
        if ph and dedupe("DG-01-08-ph", loc):
            add("DG-01-08", yellow_sev, loc, ph.group(0)[:60],
                "模板占位符未处理（【待补…】等）",
                "正文不留待补：把要问人的问题、待核实项写成批注（{{批注: ...}} → Word 原生批注），不混进正文；无可靠来源的据实写边界或删除，不编造",
                "补可靠依据或删除，拿不准的放批注；草稿模式可用 --allow-yellow 降为需确认")
        if u.get("highlight") and dedupe("DG-01-08-hl", loc):
            add("DG-01-08", yellow_sev, loc, text.strip()[:60],
                "黄色高亮残留（待补标记）",
                "正文不得用黄色高亮表示拿不准；交给人看的疑问/建议写成 Word 批注或 {{批注: ...}}，正文只留确定内容",
                "去除正文高亮；把待确认项移到批注；无证据的删除或如实写边界；草稿模式可用 --allow-yellow 降为需确认")

        if kind == "docx":
            # 裸 Markdown / 批注标记泄漏：保留 ${...}、@Wps、路径、参数默认值等合法表达式
            if "{{批注:" in text or "{{批注：" in text:
                if dedupe("DG-01-03", loc):
                    add("DG-01-03", "必须修", loc, text.strip()[:60],
                        "DOCX 正文残留 {{批注: ...}} 标记",
                        "批注应已转为 Word 原生批注或删除", "走 kf-markdown-to-docx 的批注转换")
            bad_backtick = False
            for spans in re.findall(r"`([^`\n]+)`", text):
                han = bool(re.search(r"[\u4e00-\u9fa5]", spans))
                config_like = bool(re.search(r"[=$\{\}\\@/%]|^[A-Za-z]:[\\/]|^\S+\.(?:json|ya?ml|xml|jar|sh|ps1|md|txt|conf)$", spans))
                if han and not config_like:
                    bad_backtick = True
            residual = re.sub(r"`[^`\n]+`", "", text)
            if "`" in residual:
                bad_backtick = True
            if bad_backtick and dedupe("DG-01-03", loc):
                add("DG-01-03", "必须修", loc, text.strip()[:60],
                    "DOCX 正文残留 Markdown 反引号（成对/不成对）",
                    "凡包住中文正文的反引号按 Markdown 残留处理；${...}、@Wps、路径、参数默认值等合法表达式保留",
                    "去掉反引号保留内容；合法配置表达式不要为过检查改坏")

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
                    ctx = text[max(0, m.start() - 18):m.end() + 4]
                    if re.search(r"可研|可行|标准|规范|合同|招标|批复|白皮书|指南|指引|制度|手册|《|》", ctx):
                        continue  # 外部依据的节号不是本文内部交叉引用
                    if target != cur_section and target not in heading_nums and dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：第 %s 节" % target, "文档标题中未见编号 %s" % target,
                            "核对章节编号；确属其他文档则注明「见另册」")
                for m in re.finditer(r"§\s*(\d+(?:\.\d+)*)", text):
                    target = m.group(1)
                    if target in heading_nums:
                        continue
                    ctx = text[max(0, m.start() - 22):m.end() + 4]
                    if re.search(r"可研|可行|标准|规范|合同|招标|批复|白皮书|指南|指引|制度|手册|《|》", ctx):
                        external_unverified += 1
                        continue  # 外部文件节号：未提供原文，只记「未核原文」，不判内部断链
                    if dedupe("DG-02-04", loc):
                        add("DG-02-04", "需确认", loc, excerpt(text, m.start(), m.end()),
                            "引用目标未找到：§%s" % target, "文档标题中未见编号 %s" % target,
                            "核对章节编号或补交被引用文件")
                for m in re.finditer(r"(?:详见|参见|见)\s*(\d+(?:\.\d+)+)(?!\s*[章节])", text):
                    target = m.group(1)
                    ctx = text[max(0, m.start() - 18):m.end() + 4]
                    if re.search(r"可研|可行|标准|规范|合同|招标|批复|白皮书|指南|指引|制度|手册|《|》", ctx):
                        continue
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
                    "本机绝对路径（Windows 盘符）", "文档泄露开发机目录结构，换机器不可用", "改为模块名/相对路径/占位符")
        for m in re.finditer(r"/Users/[A-Za-z0-9_.-]+/[^\s\"'<>|]*", text):
            if dedupe("DG-06-01", loc):
                add("DG-06-01", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "本机绝对路径（macOS /Users）", "文档泄露个人目录", "改为模块名/相对路径/占位符")
        for m in re.finditer(r"/home/[A-Za-z0-9_.-]+/[^\s\"'<>|]*", text):
            # /home 可能是容器/服务运行路径（如 /home/admin/app/app.jar），属合法部署写法；
            # 只有脱离容器/部署上下文时才提示核对。
            if re.search(r"容器|镜像|compose|docker|kubernetes|k8s|Dockerfile|部署路径|运行目录|helm", text, re.I):
                continue
            if dedupe("DG-06-01", loc):
                add("DG-06-01", "需确认", loc, excerpt(text, m.start(), m.end()),
                    "Unix /home 路径", "可能是服务运行目录，也可能是个人本机目录",
                    "容器/部署上下文保留；确属本机目录则改模块名/相对路径")
        for m in re.finditer(r"\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b", text):
            ip_count += 1  # 按文档聚合，不逐 IP 刷屏、不回显值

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

    # ---- DG-07 文体与时态一致（候选：需人工确认；报告结果列混入设计值=必须修）----
    for u in units:
        if u["kind"] not in ("paragraph", "table_cell"):
            continue
        text = u["text"]
        loc = u["loc"]
        if plan_like:
            m = re.search(r"实测(?:结果|值)?|已完成|已通过|运行正常|已按要求执行|工程实测显示|已就绪|已准备完成", text)
            if m and dedupe("DG-07-plan", loc):
                add("DG-07", "需确认", loc, excerpt(text, m.start(), m.end()),
                    "事前文档（方案/计划/预案/承诺）出现完成/实测措辞：%s" % m.group(0),
                    "方案写要求、报告写结果；缺原始证据不得把计划写成既有事实",
                    "改为要求、门槛、计划或证据项；有对应原始证据时注明出处、日期与范围")
        if report_like:
            m = re.search(r"(?:实测(?:结果|值)?|验收结果|测试结果)[^。\n]{0,40}(?:设计目标|目标值|设计值|估算|待补|预计|规划值)", text) \
                or re.search(r"(?:设计目标|目标值|设计值|估算|待补|预计|规划值)[^。\n]{0,40}(?:实测(?:结果|值)?|验收结果|测试结果)", text)
            if m and dedupe("DG-07-result", loc):
                add("DG-07", "必须修", loc, excerpt(text, m.start(), m.end()),
                    "报告/结果列出现设计目标、估算或待补，不能当实测结果",
                    "报告只写已发生的结果，需有环境、日期、范围与原始记录",
                    "改为真实实测值；未测的如实说未测，或移出结果列")

        # ---- DG-08 高风险状态/资质/环境声明缺证据要素（需确认）----
        m8 = RISK_CLAIM.search(text)
        if m8:
            evidence = re.search(r"报告编号|证书编号|编号[：:]|签发|日期[：:]|20\d{2}[-/年]|版本|环境|签章|盖章|原始记录|附件", text)
            if not evidence and dedupe("DG-08", loc):
                add("DG-08", "需确认", loc, excerpt(text, m8.start(), m8.end()),
                    "高风险状态/资质/环境声明缺证据要素：%s" % m8.group(0),
                    "状态/资格声明至少需 E1/E2 证据（报告编号、签发机构、日期、原始记录等）；设计目标不得写成已完成",
                    "无证据不写；删去或如实写边界（如现有归档未包含第三方检测报告，不列通过结论），需责任人确认")

    if ip_count:
        add("DG-06-02", "需确认", "全文", "内网 IP %d 处（值不回显）" % ip_count,
            "文档含内网地址", "配置基线/IP规划/部署手册可能属正当内容；交付前确认公开范围",
            "按文档类型确认是否可公开；需脱敏时整篇统一处理，不逐 IP 报错")
    if external_unverified:
        notes.append("%s：§ 引用指向外部依据（可研/标准等）%d 处，未核原文，不判内部断链；有原文时请对照。" % (fname, external_unverified))
    if has_toc_placeholder(units):
        notes.append("%s：检测到目录标记/域；目录缓存页码须用 Word 或 LibreOffice 无界面渲染实测，本脚本不判页码。" % fname)
    notes.append("%s：脚本只读正文（DOCX 的 word/document.xml）；Word 原生批注（comments.xml）不参与正文检查——拿不准的反馈请放批注，不要放正文。" % fname)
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
    ap.add_argument("--allow-yellow", action="store_true", help="仅草稿模式：黄色高亮/【待补】从必须修改为需确认；最终交付不要加")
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
        fs, ns = audit_units(path, units, kind, allow_yellow=args.allow_yellow)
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
