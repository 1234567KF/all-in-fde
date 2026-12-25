#!/usr/bin/env python3
"""
Convert Markdown to DOCX with comprehensive formatting:
1. Mermaid diagrams rendered to PNG (CLI primary, Playwright fallback, API fallback)
2. ASCII flowcharts auto-converted to Mermaid and rendered
3. Word template styles applied (Heading 1-4, 表格文本, etc.)
4. Table borders and formatting
5. Code block styling
6. Images centered and capped to page width

Templates:
    Default          -> 标准文档模板.docx          (shipped with the skill, no auto numbering)
    Auto numbering   -> 标准文档模板-带编号标题.docx  (select with --numbered)

Usage:
    python convert_md_to_docx.py input.md                          # default template
    python convert_md_to_docx.py input.md output.docx              # default template
    python convert_md_to_docx.py input.md --numbered               # auto-numbered headings
    python convert_md_to_docx.py input.md --numbered output.docx   # auto-numbered headings
    python convert_md_to_docx.py input.md my_template.docx output.docx   # explicit template
"""

import re
import os
import sys
import base64
import hashlib
import shutil
import subprocess
import requests
from pathlib import Path


def _ensure_dependencies():
    missing = []
    try:
        __import__("docx")
    except ImportError:
        missing.append("python-docx")
    try:
        __import__("pypandoc")
    except ImportError:
        missing.append("pypandoc")
    try:
        __import__("requests")
    except ImportError:
        missing.append("requests")
    if missing:
        print(f"[Auto-install] Missing: {missing}")
        setup = Path(__file__).parent / "setup.py"
        if setup.exists():
            r = subprocess.run([sys.executable, str(setup)], capture_output=True, text=True)
            if r.returncode != 0:
                print("Setup failed. Run manually: pip install " + " ".join(missing))
                sys.exit(1)
        else:
            print("Run: pip install " + " ".join(missing))
            sys.exit(1)


_ensure_dependencies()

from docx import Document
from docx.shared import Pt
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import pypandoc


# =============================================================================
# ASCII Flowchart Detection & Conversion
# =============================================================================

def detect_ascii_flowchart(text):
    lines = text.strip().split("\n")
    if len(lines) < 3:
        return False
    score = 0
    for line in lines:
        if re.search(r"[\+\|\-]{2,}", line):
            score += 1
        if re.search(r"(-+>|==+>)", line):
            score += 2
        if "|" in line:
            score += 1
    return score >= 3


def convert_ascii_to_mermaid(ascii_text):
    lines = ascii_text.strip().split("\n")
    nodes = {}
    edges = []
    nc = 0

    def get_id(t):
        nonlocal nc
        t = t.strip()
        if not t:
            return None
        for k, v in nodes.items():
            if v == t:
                return k
        nc += 1
        nid = f"N{nc}"
        nodes[nid] = t
        return nid

    for line in lines:
        for m in re.findall(r"[\+\|]([^\+\|]{2,})[\+\|]", line):
            get_id(m.strip())
        am = re.search(r"(.+?)(-+>|==+>)(.+)", line)
        if am:
            s = get_id(am.group(1).strip())
            d = get_id(am.group(3).strip())
            if s and d:
                edges.append((s, d))

    if not nodes:
        prev = None
        for line in lines:
            line = line.strip()
            if not line or line[0] in "+-":
                continue
            c = re.sub(r"[^\w\s\u4e00-\u9fff]", "", line).strip()
            if len(c) > 1:
                nid = get_id(c)
                if prev and nid:
                    edges.append((prev, nid))
                prev = nid

    if not nodes:
        return None

    out = ["graph LR"]
    for nid, t in nodes.items():
        safe = t.replace('"', '#quot;')
        out.append(f"    {nid}[{safe}]")
    for s, d in edges:
        out.append(f"    {s} --> {d}")
    return "\n".join(out)


def process_ascii_flowcharts(content):
    reps = []
    for m in re.finditer(r"```\n(.*?)\n```", content, re.DOTALL):
        block = m.group(1)
        if detect_ascii_flowchart(block):
            mm = convert_ascii_to_mermaid(block)
            if mm:
                reps.append((m.start(), m.end(), f"```mermaid\n{mm}\n```"))
    new = content
    for s, e, r in reversed(reps):
        new = new[:s] + r + new[e:]
    return new, len(reps)


# =============================================================================
# Mermaid Rendering (3-layer fallback)
# =============================================================================

def render_mermaid_via_api(code, path):
    try:
        enc = base64.b64encode(code.encode("utf-8")).decode("ascii")
        url = f"https://mermaid.ink/img/{enc}?type=png&bgColor=white"
        r = requests.get(url, timeout=30)
        if r.status_code == 200:
            path.write_bytes(r.content)
            return True
    except Exception:
        pass
    return False


def render_mermaid_via_cli(code, path, cwd=None):
    tmp = None
    try:
        tmp = path.with_suffix(".mmd")
        tmp.write_text(code, encoding="utf-8")
        chrome_paths = [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ]
        lad = os.environ.get("LOCALAPPDATA", "")
        if lad:
            chrome_paths.append(os.path.join(lad, "Google", "Chrome", "Application", "chrome.exe"))
        cp = next((c for c in chrome_paths if os.path.exists(c)), None)
        env = os.environ.copy()
        if cp:
            env["PUPPETEER_EXECUTABLE_PATH"] = cp
        win = sys.platform == "win32"
        npx = shutil.which("npx") or "npx"
        subprocess.run(
            [npx, "mmdc", "-i", str(tmp), "-o", str(path)],
            check=True, capture_output=True, timeout=120, env=env, shell=win, cwd=cwd,
        )
        if tmp.exists():
            tmp.unlink(missing_ok=True)
        return True
    except Exception as e:
        print(f"    CLI error: {type(e).__name__}")
        if tmp and tmp.exists():
            tmp.unlink(missing_ok=True)
        return False


def render_mermaid_via_playwright(code, path):
    try:
        from playwright.sync_api import sync_playwright
        assets = Path(__file__).parent.parent / "assets"
        js = assets / "mermaid.min.js"
        src = js.resolve().as_uri() if js.exists() else "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"
        html = f"""<!DOCTYPE html><html><head><script src="{src}"></script>
<script>mermaid.initialize({{startOnLoad:true,theme:"default"}});</script>
<style>body{{margin:0}}svg{{height:auto}}</style>
</head><body><div class="mermaid">{code}</div></body></html>"""
        th = path.with_suffix(".html")
        th.write_text(html, encoding="utf-8")
        p = sync_playwright().start()
        try:
            b = p.chromium.launch()
            page = b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
            page.goto(th.resolve().as_uri(), wait_until="networkidle")
            page.wait_for_selector(".mermaid svg", timeout=15000)
            # mermaid svg 无显式 width 时浏览器默认 300px 宽，导致截图被压缩；
            # 显式设置为 viewBox 尺寸后再截图，保证输出完整清晰
            page.evaluate(
                "() => { const s = document.querySelector('.mermaid svg');"
                "s.style.width = s.viewBox.baseVal.width + 'px';"
                "s.style.height = s.viewBox.baseVal.height + 'px'; }"
            )
            page.locator(".mermaid svg").screenshot(path=str(path))
            b.close()
        finally:
            p.stop()
        th.unlink(missing_ok=True)
        return True
    except Exception as e:
        print(f"    PW error: {type(e).__name__} {str(e)[:80]}")
        th = path.with_suffix(".html")
        if th.exists():
            th.unlink(missing_ok=True)
        return False


def render_mermaid(code, path, cwd=None):
    if render_mermaid_via_cli(code, path, cwd=cwd):
        return "cli"
    if render_mermaid_via_playwright(code, path):
        return "playwright"
    if render_mermaid_via_api(code, path):
        return "api"
    return None


def process_mermaid_diagrams(content, images_dir, cwd=None):
    pat = r"```mermaid\n(.*?)\n```"
    matches = list(re.finditer(pat, content, re.DOTALL))
    if not matches:
        return content, 0, 0
    print(f"Found {len(matches)} Mermaid diagram(s)")
    rendered = failed = 0
    reps = []
    for i, m in enumerate(matches):
        code = m.group(1).strip()
        h = hashlib.md5(code.encode()).hexdigest()[:8]
        ip = images_dir / f"diagram_{i+1}_{h}.png"
        print(f"Rendering diagram {i+1}/{len(matches)}...")
        method = render_mermaid(code, ip, cwd=cwd)
        if method:
            reps.append((m.start(), m.end(), f"![Diagram {i+1}]({ip.resolve()})"))
            print(f"  OK ({method})")
            rendered += 1
        else:
            print(f"  Failed - keeping as code")
            failed += 1
    new = content
    for s, e, r in reversed(reps):
        new = new[:s] + r + new[e:]
    return new, rendered, failed


# =============================================================================
# SVG Data URI → PNG 预处理 (用于当 rsvg-convert 缺失时)
# Pandoc 在处理 SVG data URI 时需 rsvg-convert 转换为 DOCX 可嵌入格式;
# Windows 通常缺少 rsvg-convert, 此函数在 Pandoc 前将 SVG → PNG 文件。
# =============================================================================

def _render_svg_to_png(svg_xml, png_path):
    """使用浏览器 (Edge/Chrome) 将 SVG XML 渲染为 PNG。"""
    import tempfile as _tf
    import base64 as _b64

    # 解析 SVG 尺寸 (默认 800x600)
    _w, _h = 800, 600
    _m = re.search(r'width=["\'](\d+)', svg_xml)
    if _m:
        _w = int(_m.group(1))
    _m = re.search(r'height=["\'](\d+)', svg_xml)
    if _m:
        _h = int(_m.group(1))

    # 创建 HTML 包装
    _pad = 20  # 边距
    _svg_b64 = _b64.b64encode(svg_xml.encode("utf-8")).decode("ascii")
    _html = f'''<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
*{{margin:0;padding:0}}
body{{background:white;display:flex;justify-content:center;align-items:center;width:{_w+_pad*2}px;height:{_h+_pad*2}px}}
img{{width:{_w}px;height:{_h}px}}
</style></head>
<body><img src="data:image/svg+xml;base64,{_svg_b64}"/></body></html>'''

    _tmp_html = _tf.NamedTemporaryFile(
        delete=False, suffix=".html", prefix="svg2png_",
        dir=str(png_path.parent))
    _tmp_html.write(_html.encode("utf-8"))
    _tmp_html.close()

    # 查找浏览器
    _browser = None
    _candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for _c in _candidates:
        if os.path.exists(_c):
            _browser = _c
            break
    if not _browser and shutil.which("msedge"):
        _browser = "msedge"
    if not _browser and shutil.which("chrome"):
        _browser = "chrome"

    if not _browser:
        try:
            os.unlink(_tmp_html.name)
        except Exception:
            pass
        return False

    try:
        subprocess.run(
            [_browser, "--headless", "--disable-gpu", "--no-sandbox",
             "--disable-dev-shm-usage",
             f"--window-size={_w+_pad*2+2},{_h+_pad*2+2}",
             f"--screenshot={png_path}",
             f"file:///{_tmp_html.name.replace(chr(92), '/')}"],
            check=True, capture_output=True, timeout=30,
            env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        )
        return os.path.exists(png_path) and os.path.getsize(png_path) > 0
    except Exception as _e:
        print(f"    SVG render error: {type(_e).__name__}")
        return False
    finally:
        try:
            os.unlink(_tmp_html.name)
        except Exception:
            pass


def process_svg_data_uris(content, images_dir):
    """将 Markdown 中的 SVG data URI 转换为 PNG 文件并替换引用。"""
    import base64 as _b64
    import hashlib as _hl

    pat = r'!\[([^\]]*)\]\(data:image/svg\+xml;base64,([^)]+)\)'
    matches = list(re.finditer(pat, content, re.IGNORECASE))
    if not matches:
        return content, 0, 0

    print(f"Found {len(matches)} SVG data URI(s)")
    converted = failed = 0
    reps = []

    for i, m in enumerate(matches):
        alt_text = m.group(1)
        b64_data = m.group(2).strip()
        try:
            svg_xml = _b64.b64decode(b64_data).decode("utf-8")
            h = _hl.md5(svg_xml.encode()).hexdigest()[:8]
            png_path = images_dir / f"svg_{i+1}_{h}.png"

            # 如果已有缓存的 PNG, 跳过
            if not png_path.exists():
                print(f"  Rendering SVG {i+1}/{len(matches)}...")
                ok = _render_svg_to_png(svg_xml, png_path)
                if not ok:
                    print(f"  SVG {i+1} FAILED, keeping as data URI")
                    failed += 1
                    continue
                print(f"  SVG {i+1} OK -> {png_path.name}")

            # 用 PNG 文件引用替换 data URI
            original = f"![{alt_text}](data:image/svg+xml;base64,{b64_data})"
            replacement = f"![{alt_text}]({png_path.resolve()})"
            reps.append((m.start(), m.end(), replacement))
            converted += 1
        except Exception as _e:
            print(f"  SVG {i+1} error: {_e}")
            failed += 1

    new = content
    for s, e, r in reversed(reps):
        new = new[:s] + r + new[e:]
    if converted:
        print(f"  SVG: {converted} converted, {failed} failed")
    return new, converted, failed


# =============================================================================
# Table & Code Formatting
# =============================================================================

def fix_table_borders(table):
    tbl = table._tbl
    pr = tbl.tblPr if tbl.tblPr is not None else OxmlElement("w:tblPr")
    borders = OxmlElement("w:tblBorders")
    for bn in ["top", "left", "bottom", "right", "insideH", "insideV"]:
        b = OxmlElement(f"w:{bn}")
        b.set(qn("w:val"), "single")
        b.set(qn("w:sz"), "4")
        b.set(qn("w:space"), "0")
        b.set(qn("w:color"), "000000")
        borders.append(b)
    pr.append(borders)


def find_table_style_name(doc):
    names = [s.name for s in doc.styles]
    for c in ["表格文本", "Table Text", "TableText"]:
        if c in names:
            return c
    for n in names:
        lo = n.lower()
        if "table" in lo and "text" in lo:
            return n
        if "表格" in n and "文本" in n:
            return n
    return None


def apply_table_styles(doc):
    """Apply the template's table text style (表格文本) to every table cell."""
    sn = find_table_style_name(doc)
    if not sn:
        print("  [Table style] No table text style in template, borders only")
        for t in doc.tables:
            fix_table_borders(t)
        return 0
    print(f"  [Table style] Using: {sn}")
    count = 0
    for t in doc.tables:
        fix_table_borders(t)
        for row in t.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    p.style = doc.styles[sn]
                    # Drop direct indentation so the style's own indent applies
                    pPr = p._p.get_or_add_pPr()
                    ind = pPr.find(qn("w:ind"))
                    if ind is not None:
                        pPr.remove(ind)
                    count += 1
    return count


def format_code_blocks(doc):
    """
    Format code-like paragraphs to look like normal document text,
    not pasted code blocks. Uses monospace font for alignment but
    NO gray background, NO borders - just clean professional styling.
    """
    count = 0
    keywords = [
        "graph ", "sequenceDiagram", "gantt", "flowchart",
        "classDiagram", "stateDiagram", "erDiagram", "journey", "pie",
    ]
    for p in doc.paragraphs:
        t = p.text.strip()
        sn = p.style.name if p.style else ""
        is_code = sn in ["Source Code", "Code"] or any(t.startswith(k) for k in keywords)
        if is_code:
            for r in p.runs:
                r.font.name = "Courier New"
                r.font.size = Pt(10.5)
            # No gray background - looks like pasted AI output
            # No extra spacing - keep consistent with normal paragraphs
            count += 1
    return count


def fix_list_indent(doc):
    """
    Remove excessive indentation from list paragraphs.
    Pandoc converts Markdown lists using numPr (numbering properties) in XML.
    The list indentation is controlled by the numbering definition (num.xml),
    NOT by paragraph_format. We must directly modify the XML:
    1. Remove any w:ind element from paragraph properties (pPr)
    2. In the numbering definitions, set list indent to 0
    """
    from docx.shared import Inches
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement
    count = 0
    list_style_names = ["List Paragraph", "List Number", "List Bullet",
                        "List Continue", "List Number 2", "List Bullet 2"]

    # Step 1: Remove w:ind from paragraph properties for list paragraphs
    for p in doc.paragraphs:
        sn = p.style.name if p.style else ""
        is_list = sn in list_style_names or "List" in sn
        if not is_list:
            pPr = p._p.get_or_add_pPr()
            is_list = pPr.numPr is not None
        if is_list:
            pPr = p._p.get_or_add_pPr()
            # Remove existing w:ind element if present
            ind = pPr.find(qn("w:ind"))
            if ind is not None:
                pPr.remove(ind)
            # Also set paragraph format for good measure
            pf = p.paragraph_format
            pf.left_indent = Inches(0)
            pf.first_line_indent = Inches(0)
            count += 1

    # Step 2: Modify numbering definitions to set indent to 0
    # This is the key - Word list indent comes from numbering.xml, not paragraph properties
    try:
        numbering_part = doc.part.numbering_part
        if numbering_part:
            numbering_elm = numbering_part.element
            for lvl in numbering_elm.findall(qn("w:lvl")):
                pPr = lvl.find(qn("w:pPr"))
                if pPr is not None:
                    ind = pPr.find(qn("w:ind"))
                    if ind is not None:
                        # Set left indent to 0 (twips = 0)
                        ind.set(qn("w:left"), "0")
                        # Also set hanging indent to 0 if present
                        if qn("w:hanging") in ind.attrib:
                            ind.set(qn("w:hanging"), "0")
                        if qn("w:firstLine") in ind.attrib:
                            ind.set(qn("w:firstLine"), "0")
    except Exception as e:
        print(f"  [List indent] Numbering part warning: {e}")

    return count


def normalize_body_text_styles(doc):
    """
    Convert non-heading body paragraphs to Normal style.

    Pandoc's --reference-doc has complex style mapping rules for body text:
    - First paragraph after a heading → 'FirstParagraph' / 'First Paragraph'
    - Subsequent consecutive paragraphs → 'Body Text' / 'Body Text 2' / 'Body Text 3'
    - Blockquotes → 'Block Text' (if template has it, else falls back)
    - Indented body → 'Body Text Indent'
    - Compact / Narrow body → 'Compact', 'No Spacing'

    In Chinese Word UI, 'Body Text' displays as '正文文本', 'Normal' as '正文'.

    Strategy: XML-level detection (bypasses python-docx style resolution for
    styles not explicitly defined in styles.xml, e.g. Pandoc's FirstParagraph).
      1. Collect body-text style IDs from known names in doc.styles
      2. Collect body-text style IDs from known Pandoc IDs (FirstParagraph, etc.)
      3. For each paragraph, check its w:pStyle XML element directly
      4. Remove w:pStyle → paragraph falls back to document default (Normal)
      5. After removal, reset paragraph's direct formatting to match Normal
    """
    from docx.oxml.ns import qn

    # Known body-text style IDs Pandoc may write (may NOT be in styles.xml)
    pandoc_body_ids = {
        "BodyText", "BodyText2", "BodyText3", "BodyTextIndent",
        "BodyTextIndent2", "BodyTextIndent3",
        "FirstParagraph",
        "BlockText",
        "NoSpacing", "Compact",
        "NormalIndent",
        # Pandoc 3.x uses these IDs for body text in some locales
        "BodyTextChar", "BodyText2Char", "BodyText3Char",
    }

    # Known body-text style names (English + Chinese + Japanese localizations)
    body_text_names = {
        # English
        "Body Text", "Body Text 2", "Body Text 3",
        "Body Text Indent",
        "First Paragraph", "FirstParagraph",
        "Block Text",
        "No Spacing", "Normal Indent", "Compact",
        "Default", "Default Paragraph Font",
        # Chinese (Simplified)
        "正文文本", "正文文本 2", "正文文本 3",
        "正文文本缩进",
        "首段", "首段落",
        "正文块",
        "无间隔", "分点缩进正文", "紧凑",
        "默认段落字体",
        # Chinese (Traditional) - some templates use
        "內文", "內文 2", "內文 3",
        "本文",
        # Japanese - Pandoc may use in some templates
        "標準の本文", "本文",
    }

    # Collect body-text style IDs from doc.styles:
    #   (a) exact name match → add numeric/template IDs (e.g. "13" for Body Text)
    #   (b) base_style=Normal + not structural → catch unknown variants
    structural_kw = (
        "heading", "toc", "title", "subtitle",
        "list", "table", "grid", "code", "source",
        "header", "footer", "footnote", "caption", "index",
        "annotation", "comment", "endnote",
    )
    for s in doc.styles:
        if not s.style_id:
            continue
        if s.name in body_text_names:
            pandoc_body_ids.add(s.style_id)
        elif s.type is not None and str(s.type) == 'PARAGRAPH (1)':
            base = s.base_style
            if base is not None and base.name == "Normal":
                sn_lower = s.name.lower() if s.name else ""
                if not any(kw in sn_lower for kw in structural_kw):
                    pandoc_body_ids.add(s.style_id)

    # Find the Normal style font properties for resetting
    normal_font = {}
    try:
        normal_style = doc.styles["Normal"]
        if normal_style.font.name:
            normal_font["name"] = normal_style.font.name
        if normal_style.font.size:
            normal_font["size"] = normal_style.font.size
    except (KeyError, AttributeError):
        pass

    ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    count = 0
    for p in doc.paragraphs:
        # Skip table cell paragraphs (handled by apply_table_styles)
        parent_tag = p._p.getparent().tag if p._p.getparent() is not None else ""
        if parent_tag == f"{ns}tc":
            continue

        pPr = p._p.get_or_add_pPr()
        pStyle = pPr.find(qn('w:pStyle'))
        if pStyle is not None:
            style_id = pStyle.get(qn('w:val'))
            if style_id in pandoc_body_ids:
                # Remove style reference → defaults to Normal
                pPr.remove(pStyle)
                count += 1

                # Reset direct font formatting to ensure consistency with Normal
                for run in p.runs:
                    try:
                        if normal_font.get("name"):
                            run.font.name = normal_font["name"]
                            # Also set East Asian font for CJK documents
                            rPr = run._r.get_or_add_rPr()
                            rFonts = rPr.find(qn('w:rFonts'))
                            if rFonts is None:
                                from docx.oxml import OxmlElement
                                rFonts = OxmlElement('w:rFonts')
                                rPr.insert(0, rFonts)
                            rFonts.set(qn('w:eastAsia'), normal_font["name"])
                        if normal_font.get("size"):
                            run.font.size = normal_font["size"]
                    except Exception:
                        pass

    if count:
        print(f"  [Body Text] Normalized {count} paragraph(s) → Normal")
    return count


# =============================================================================
# Image Formatting
# =============================================================================

def absolutize_image_paths(content, base_dir):
    """
    Rewrite relative image paths to absolute forward-slash paths.

    The Markdown is converted from a temp directory, so a relative image path
    (e.g. ../assets/fig1.png) or a backslash Windows path would no longer
    resolve and Pandoc would silently drop the picture. Returns the rewritten
    content plus the number of paths that were rewritten.
    """
    count = 0

    def repl(m):
        nonlocal count
        alt, target = m.group(1), m.group(2).strip()
        title = ""
        mt = re.match(r'^(.*?)\s+(".*")$', target)
        if mt:
            target, title = mt.group(1).strip(), mt.group(2)
        if target.startswith("<") and target.endswith(">"):
            target = target[1:-1].strip()
        if not target or re.match(r"(?i)^(data:|https?:|file:|//)", target):
            return m.group(0)
        p = Path(target.replace("\\", "/"))
        if not p.is_absolute():
            p = base_dir / p
        try:
            p = p.resolve()
        except OSError:
            return m.group(0)
        s = p.as_posix()
        if " " in s:
            s = f"<{s}>"
        count += 1
        return f"![{alt}]({s}{' ' + title if title else ''})"

    return re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", repl, content), count


def format_images(doc, max_width_cm=None):
    """
    Center every paragraph that carries an image and cap image width.

    Markdown images (and PNGs rendered from Mermaid/SVG) end up as inline
    shapes inside body paragraphs. The paragraph is centered and any direct
    indent is dropped, otherwise "indent + center" would push the picture
    off-center in Word. Table cell images keep the table text style instead.

    max_width_cm defaults to the template page's usable text width, so a
    picture can never overflow the margins.
    """
    from docx.shared import Cm
    from docx.enum.text import WD_ALIGN_PARAGRAPH

    if max_width_cm is None:
        max_width_cm = 15.5
        try:
            sec = doc.sections[0]
            avail = sec.page_width - sec.left_margin - sec.right_margin
            if avail and avail.cm > 0:
                max_width_cm = avail.cm
        except (IndexError, AttributeError, TypeError):
            pass

    centered = 0
    for p in doc.paragraphs:
        p_el = p._p
        if not (p_el.findall(".//" + qn("w:drawing")) or p_el.findall(".//" + qn("w:pict"))):
            continue
        pPr = p_el.get_or_add_pPr()
        ind = pPr.find(qn("w:ind"))
        if ind is not None:
            pPr.remove(ind)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        centered += 1

    capped = 0
    for shape in doc.inline_shapes:
        if shape.width > Cm(max_width_cm):
            ratio = shape.height / shape.width
            shape.width = Cm(max_width_cm)
            shape.height = Cm(max_width_cm * ratio)
            capped += 1
    return centered, capped


# =============================================================================
# Template Resolution
# =============================================================================

SKILL_ROOT = Path(__file__).resolve().parent.parent

DEFAULT_TEMPLATE_NAME = "标准文档模板.docx"
NUMBERED_TEMPLATE_NAME = "标准文档模板-带编号标题.docx"


def resolve_template(kind="default"):
    """Resolve a bundled template: 'default' (no auto numbering) or 'numbered'."""
    name = NUMBERED_TEMPLATE_NAME if kind == "numbered" else DEFAULT_TEMPLATE_NAME
    candidates = [
        SKILL_ROOT / name,
        SKILL_ROOT / "assets" / name,
        Path.cwd() / name,
    ]
    for c in candidates:
        if c.exists():
            return c
    print(f"Error: template not found: {name}")
    print("  Searched: " + ", ".join(str(c) for c in candidates))
    return None


# =============================================================================
# Main Conversion
# =============================================================================

def apply_inline_comments(doc):
    """把 Markdown 里的 {{批注: 内容}} 转成 Word 原生批注，并从正文移除标记。

    用途：给文档的审阅反馈、待确认项，用批注挂在原文旁边，不混进正文。
    批注作者默认「审阅人」，可用环境变量 DOCX_COMMENT_AUTHOR / DOCX_COMMENT_INITIALS 覆盖。
    返回生成的批注数量。
    """
    import os
    author = os.environ.get("DOCX_COMMENT_AUTHOR") or "审阅人"
    initials = os.environ.get("DOCX_COMMENT_INITIALS") or author[:2]
    pattern = re.compile(r"\{\{\s*批注[:：]\s*(.+?)\s*\}\}")
    count = 0

    def handle_paragraph(p):
        nonlocal count
        if not p.runs:
            return
        full = "".join(r.text or "" for r in p.runs)
        if "{{" not in full or "批注" not in full:
            return
        matches = pattern.findall(full)
        if not matches:
            return
        # Pandoc 会把 {{...}} 拆到多个 run 里，逐 run 正则匹配不到；
        # 按合并文本清掉标记，再写回首个 run（其余 run 清空）。
        cleaned = pattern.sub("", full)
        p.runs[0].text = cleaned
        for r in p.runs[1:]:
            r.text = ""
        anchor = [p.runs[0]] if cleaned.strip() else p.runs[:1]
        for m in matches:
            doc.add_comment(anchor, text=m.strip(), author=author, initials=initials)
            count += 1

    for p in doc.paragraphs:
        handle_paragraph(p)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    handle_paragraph(p)
    return count


def convert_md_to_docx(md_path, template_path, output_path):
    md_path = Path(md_path)
    template_path = Path(template_path)
    output_path = Path(output_path)
    if not md_path.exists():
        print(f"Error: Markdown not found: {md_path}")
        return False
    if not template_path.exists():
        print(f"Error: Template not found: {template_path}")
        return False

    images_dir = md_path.parent / "mermaid-images"
    images_dir.mkdir(exist_ok=True)

    content = md_path.read_text(encoding="utf-8")

    # Remove horizontal rules (---, ***, ___) that Pandoc converts to Word horizontal lines
    # These are often used as visual separators in Markdown but look unprofessional in DOCX
    content = re.sub(r'\n\s*[-_*]{3,}\s*\n', '\n\n', content)

    # Skip ASCII-to-Mermaid conversion and Mermaid rendering
    # ASCII flowcharts are kept as-is in code blocks for clean display
    ascii_n = 0
    rendered = 0
    failed = 0

    # Check for existing mermaid diagrams in original markdown only
    print("[Step 1] Checking Mermaid diagrams...")
    content, rendered, failed = process_mermaid_diagrams(content, images_dir, cwd=str(md_path.parent))
    if rendered or failed:
        print(f"\n  Diagrams: {rendered} rendered, {failed} kept as code")

    # Convert SVG data URIs to PNG (Windows lacks rsvg-convert for Pandoc)
    print("[Step 2] Processing SVG data URIs...")
    content, svg_ok, svg_fail = process_svg_data_uris(content, images_dir)
    svg_total = svg_ok + svg_fail

    # Relative / backslash image paths would no longer resolve when converted
    # from the temp dir, so make them absolute before writing the temp markdown
    content, img_paths = absolutize_image_paths(content, md_path.parent)
    if img_paths:
        print(f"  Image paths absolutized: {img_paths}")

    # Use temp directory with ASCII-only path to avoid Pandoc unicode issues on Windows
    import tempfile
    temp_dir = Path(tempfile.gettempdir()) / "md2docx"
    temp_dir.mkdir(exist_ok=True)
    tmp = temp_dir / f"temp_{md_path.stem}.md"
    tmp.write_text(content, encoding="utf-8")

    # Copy the template into the temp dir. Named by content hash so that
    # switching between the default and the numbered template can never
    # reuse a stale copy of the other one.
    tpl_hash = hashlib.md5(template_path.read_bytes()).hexdigest()[:8]
    temp_template = temp_dir / f"template_{tpl_hash}.docx"
    if not temp_template.exists():
        shutil.copy2(str(template_path), str(temp_template))

    temp_output = temp_dir / "output.docx"

    print("\n[Step 3] Converting to DOCX...")
    try:
        pypandoc.convert_file(
            str(tmp), "docx", outputfile=str(temp_output),
            extra_args=["-f", "markdown+tex_math_single_backslash",
                        f"--reference-doc={temp_template}"],
        )
    except Exception as e:
        print(f"  Template failed: {e}, using basic...")
        pypandoc.convert_file(
            str(tmp), "docx", outputfile=str(temp_output),
            extra_args=["-f", "markdown+tex_math_single_backslash"],
        )
    finally:
        tmp.unlink(missing_ok=True)

    print("[Step 4] Post-processing...")
    doc = Document(str(temp_output))

    # Center images and cap their width to page width (15.5cm),
    # so wide Mermaid flowcharts don't overflow the page in Word
    img_centered, img_capped = format_images(doc)
    if img_centered:
        print(f"  Images centered: {img_centered}")
    if img_capped:
        print(f"  Images capped to page width: {img_capped}")

    bt = normalize_body_text_styles(doc)
    tc = apply_table_styles(doc)
    cb = format_code_blocks(doc)
    li = fix_list_indent(doc)

    # {{批注: 内容}} → Word 原生批注（审阅反馈挂在原文旁边，不混进正文）
    cm = apply_inline_comments(doc)
    if cm:
        print(f"  Inline comments created: {cm}")

    # Remove document protection (inherited from template)
    settings = doc.settings.element
    ns = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
    for prot in settings.findall(f'{ns}documentProtection'):
        settings.remove(prot)
        print("  Document protection removed")

    doc.save(str(output_path))
    temp_output.unlink(missing_ok=True)

    print(f"\nDone! {output_path}")
    print(f"  Template: {template_path.name}")
    print(f"  ASCII converted: {ascii_n}")
    print(f"  Diagrams rendered: {rendered}")
    print(f"  SVG→PNG converted: {svg_ok}")
    print(f"  Image paths absolutized: {img_paths}")
    print(f"  Images centered: {img_centered}")
    print(f"  Body Text normalized: {bt}")
    print(f"  Table cells styled: {tc}")
    print(f"  Code blocks formatted: {cb}")
    print(f"  List indents fixed: {li}")
    return True


def parse_args(argv):
    """
    Parse CLI arguments.

    Positional order: input, [template], [output]

        input.md                                   -> default template, input.docx
        input.md output.docx                       -> default template
        input.md --numbered [output.docx]          -> auto-numbered heading template
        input.md --template T.docx [output.docx]   -> explicit template
        input.md T.docx output.docx                -> legacy explicit template
    """
    kind = "default"
    explicit_template = None
    positionals = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a in ("--numbered", "-n"):
            kind = "numbered"
        elif a in ("--template", "-t"):
            i += 1
            if i >= len(argv):
                print("Error: --template requires a path")
                return None
            explicit_template = Path(argv[i])
        elif a.startswith("--template="):
            explicit_template = Path(a.split("=", 1)[1])
        elif a in ("-h", "--help"):
            return "help"
        elif a.startswith("-"):
            print(f"Error: unknown option: {a}")
            return None
        else:
            positionals.append(a)
        i += 1

    if not positionals:
        return None

    md = Path(positionals[0])
    rest = positionals[1:]
    template = explicit_template
    output = None

    if template is not None:
        # Template already given by flag: at most one positional left (output)
        if len(rest) > 1:
            print(f"Error: unexpected argument(s): {' '.join(rest[1:])}")
            return None
        if rest:
            output = Path(rest[0])
    elif len(rest) >= 2:
        # Legacy form: input.md template.docx output.docx
        template = Path(rest[0])
        output = Path(rest[1])
        if len(rest) > 2:
            print(f"Error: unexpected argument(s): {' '.join(rest[2:])}")
            return None
    elif len(rest) == 1:
        output = Path(rest[0])

    if output is None:
        output = md.with_suffix(".docx")

    return {"md": md, "template": template, "kind": kind, "output": output}


def main(argv):
    parsed = parse_args(argv)
    if parsed == "help":
        print(__doc__.strip())
        return 0
    if parsed is None:
        print("Usage: python convert_md_to_docx.py <input.md> [output.docx]")
        print("       python convert_md_to_docx.py <input.md> --numbered [output.docx]")
        print("       python convert_md_to_docx.py <input.md> --template <template.docx> [output.docx]")
        return 1

    template = parsed["template"]
    if template is None:
        template = resolve_template(parsed["kind"])
        if template is None:
            return 1
        label = "auto-numbered" if parsed["kind"] == "numbered" else "default"
        print(f"Using {label} template: {template.name}")
    if not template.exists():
        print(f"Error: Template not found: {template}")
        return 1

    ok = convert_md_to_docx(parsed["md"], template, parsed["output"])
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
