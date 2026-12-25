"""
MD → PDF 通用转换脚本 (KaTeX 公式渲染 + 无头浏览器)

技术路线: Python markdown + pymdownx.arithmatex (generic 保留 LaTeX 分隔符)
         → KaTeX auto-render (浏览器端渲染) → Edge/Chrome headless --print-to-pdf

适用场景: 学术论文 / 国标团标 / 技术规范 / 含 LaTeX 公式的 Markdown 文档

用法:
    python md2pdf.py input.md                           # 输出 input.pdf (academic 预设)
    python md2pdf.py input.md -o output.pdf              # 指定输出路径
    python md2pdf.py input.md --preset standard          # 标准文档 CSS
    python md2pdf.py input.md --preset academic          # 学术论文 CSS (默认)
    python md2pdf.py input.md --title "文档标题"          # 自定义 HTML title
    python md2pdf.py input.md --cdn jsdelivr             # 切换 KaTeX CDN
    python md2pdf.py input.md --keep-html                # 保留中间 HTML
    python md2pdf.py input.md --browser chrome           # 指定浏览器
    python md2pdf.py input.md --timeout 60               # 浏览器等待时间 (秒)

依赖: pip install markdown pymdown-extensions
      浏览器: Edge (默认) 或 Chrome / Chromium
"""
import argparse
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

# ============================================================================
# KaTeX CDN 预设
# ============================================================================
CDN_PRESETS = {
    "bootcdn": {  # 国内镜像，默认
        "css": "https://cdn.bootcdn.net/ajax/libs/KaTeX/0.16.9/katex.min.css",
        "js":  "https://cdn.bootcdn.net/ajax/libs/KaTeX/0.16.9/katex.min.js",
        "ar":  "https://cdn.bootcdn.net/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js",
    },
    "jsdelivr": {  # 国际 CDN
        "css": "https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css",
        "js":  "https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js",
        "ar":  "https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js",
    },
    "unpkg": {
        "css": "https://unpkg.com/katex@0.16.9/dist/katex.min.css",
        "js":  "https://unpkg.com/katex@0.16.9/dist/katex.min.js",
        "ar":  "https://unpkg.com/katex@0.16.9/dist/contrib/auto-render.min.js",
    },
}

# ============================================================================
# CSS 预设
# ============================================================================

# 学术论文 CSS (A4, 宋体正文, 黑体标题, 作者居中)
ACADEMIC_CSS = r"""
    @page {
      size: A4;
      margin: 2.54cm 3.18cm 2.54cm 3.18cm;
      @bottom-center {
        content: counter(page);
        font-family: "Times New Roman", serif;
        font-size: 10pt;
      }
    }
    body {
      font-family: "宋体", "SimSun", "Noto Serif CJK SC", serif;
      font-size: 12pt;
      line-height: 1.8;
      color: #000;
      max-width: 100%;
      text-align: justify;
    }
    h1 { font-family: "黑体", "SimHei", sans-serif; font-size: 16pt; font-weight: bold; text-align: center; margin: 20pt 0 15pt 0; }
    h2 { font-family: "黑体", "SimHei", sans-serif; font-size: 14pt; font-weight: bold; margin: 18pt 0 12pt 0; }
    h3 { font-family: "黑体", "SimHei", sans-serif; font-size: 13pt; font-weight: bold; margin: 14pt 0 8pt 0; }
    h4 { font-family: "黑体", "SimHei", sans-serif; font-size: 12pt; font-weight: bold; margin: 12pt 0 6pt 0; }
    h5 { font-family: "黑体", "SimHei", sans-serif; font-size: 12pt; font-weight: bold; margin: 10pt 0 5pt 0; }
    p { text-indent: 2em; margin: 6pt 0; }
    h1 + p, h2 + p, h3 + p, h4 + p, h5 + p { text-indent: 2em; }
    /* 作者和单位：标题后居中 */
    h1 + p { text-align: center; text-indent: 0; font-size: 11pt; margin-top: 12pt; }
    h1 + p + p { text-align: center; text-indent: 0; font-size: 10pt; }
    /* 英文作者块：hr 后居中 */
    hr + p { text-align: center; text-indent: 0; }
    hr + p + p { text-align: center; text-indent: 0; font-size: 10pt; }
    table {
      border-collapse: collapse; width: 100%; margin: 10pt 0; font-size: 10pt;
    }
    table th, table td {
      border: 1px solid #000; padding: 4pt 6pt; text-align: center; vertical-align: middle;
    }
    table th { font-weight: bold; background-color: #f0f0f0; }
    table caption { font-weight: bold; margin-bottom: 4pt; }
    code {
      white-space: pre-wrap; font-family: "Courier New", "Consolas", monospace;
      font-size: 9pt; background: #f5f5f5; padding: 1pt 3pt; border-radius: 2pt;
    }
    pre {
      background: #f5f5f5; border: 1px solid #ddd; padding: 8pt;
      overflow-x: auto; font-size: 9pt; line-height: 1.4;
    }
    pre code { background: transparent; padding: 0; }
    blockquote {
      border-left: 3px solid #999; margin: 8pt 0; padding: 4pt 12pt; color: #333;
    }
    blockquote p { text-indent: 0; }
    hr { border: none; border-top: 1px solid #000; margin: 15pt 0; }
    ul, ol { margin: 6pt 0; padding-left: 2em; }
    li { margin: 2pt 0; }
    figure { text-align: center; margin: 12pt 0; }
    figure img, p img { max-width: 100%; height: auto; }
    figcaption { font-size: 10pt; margin-top: 4pt; }
    .arithmatex { display: inline; }
    div.arithmatex { display: block; text-align: center; margin: 8pt 0; }
    .katex-display { margin: 8pt 0 !important; }
    .katex { font-size: 1.1em !important; }
    span.smallcaps { font-variant: small-caps; }
    sup { font-size: 0.75em; vertical-align: super; }
    sub { font-size: 0.75em; vertical-align: sub; }
    a { color: #000; text-decoration: none; }
    @media print {
      body { font-size: 11pt; }
      h1 { page-break-before: always; }
      h1:first-of-type { page-break-before: avoid; }
      h2, h3, h4 { page-break-after: avoid; }
      table, figure, pre { page-break-inside: avoid; }
    }
"""

# 标准文档 CSS (A4, 适合国标/团标/技术规范 — 无作者居中, 更紧凑)
STANDARD_CSS = r"""
    @page {
      size: A4;
      margin: 2.54cm 3.18cm 2.54cm 3.18cm;
      @bottom-center {
        content: counter(page);
        font-family: "Times New Roman", serif;
        font-size: 9pt;
      }
    }
    body {
      font-family: "宋体", "SimSun", "Noto Serif CJK SC", serif;
      font-size: 10.5pt;
      line-height: 1.7;
      color: #000;
      max-width: 100%;
      text-align: justify;
    }
    h1 { font-family: "黑体", "SimHei", sans-serif; font-size: 14pt; font-weight: bold; text-align: center; margin: 16pt 0 12pt 0; }
    h2 { font-family: "黑体", "SimHei", sans-serif; font-size: 12pt; font-weight: bold; margin: 14pt 0 10pt 0; }
    h3 { font-family: "黑体", "SimHei", sans-serif; font-size: 11pt; font-weight: bold; margin: 12pt 0 8pt 0; }
    h4 { font-family: "黑体", "SimHei", sans-serif; font-size: 10.5pt; font-weight: bold; margin: 10pt 0 6pt 0; }
    h5 { font-family: "黑体", "SimHei", sans-serif; font-size: 10.5pt; font-weight: bold; margin: 8pt 0 4pt 0; }
    p { text-indent: 2em; margin: 4pt 0; }
    table {
      border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9pt;
    }
    table th, table td {
      border: 1px solid #000; padding: 3pt 5pt; text-align: center; vertical-align: middle;
    }
    table th { font-weight: bold; background-color: #f0f0f0; }
    table caption { font-weight: bold; margin-bottom: 3pt; font-size: 9pt; }
    code {
      white-space: pre-wrap; font-family: "Courier New", "Consolas", monospace;
      font-size: 8pt; background: #f5f5f5; padding: 1pt 2pt; border-radius: 2pt;
    }
    pre {
      background: #f5f5f5; border: 1px solid #ddd; padding: 6pt;
      overflow-x: auto; font-size: 8pt; line-height: 1.3;
    }
    pre code { background: transparent; padding: 0; }
    blockquote {
      border-left: 3px solid #999; margin: 6pt 0; padding: 3pt 10pt; color: #333;
    }
    blockquote p { text-indent: 0; }
    hr { border: none; border-top: 1px solid #000; margin: 12pt 0; }
    ul, ol { margin: 4pt 0; padding-left: 2em; }
    li { margin: 2pt 0; }
    figure { text-align: center; margin: 10pt 0; }
    figure img, p img { max-width: 100%; height: auto; }
    figcaption { font-size: 9pt; margin-top: 3pt; }
    .arithmatex { display: inline; }
    div.arithmatex { display: block; text-align: center; margin: 6pt 0; }
    .katex-display { margin: 6pt 0 !important; }
    .katex { font-size: 1em !important; }
    span.smallcaps { font-variant: small-caps; }
    sup { font-size: 0.75em; vertical-align: super; }
    sub { font-size: 0.75em; vertical-align: sub; }
    a { color: #000; text-decoration: none; }
    @media print {
      body { font-size: 10pt; }
      h1 { page-break-before: always; }
      h1:first-of-type { page-break-before: avoid; }
      h2, h3, h4 { page-break-after: avoid; }
      table, figure, pre { page-break-inside: avoid; }
    }
"""

CSS_PRESETS = {
    "academic": ACADEMIC_CSS,
    "standard": STANDARD_CSS,
}

# ============================================================================
# HTML 模板
# ============================================================================
HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">
<title>{title}</title>
<link rel="stylesheet" href="{katex_css}">
<style>
{css_preset}
</style>
</head>
<body>
{body}
<script src="{katex_js}"></script>
<script src="{katex_ar}"></script>
<script>
(function() {{
  try {{
    renderMathInElement(document.body, {{
      delimiters: [
        {{left: "\\\\[", right: "\\\\]", display: true}},
        {{left: "\\\\(", right: "\\\\)", display: false}}
      ],
      throwOnError: false,
      strict: false
    }});
  }} catch(e) {{
    console.error("KaTeX render error:", e);
  }}
}})();
</script>
</body>
</html>"""


# ============================================================================
# 浏览器自动检测
# ============================================================================
def find_browser(preferred: str = "edge") -> str:
    """自动查找浏览器可执行文件路径。"""
    candidates = {
        "edge": [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            "msedge",
        ],
        "chrome": [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            "chrome",
            "google-chrome",
        ],
        "chromium": [
            r"C:\Program Files\Chromium\Application\chrome.exe",
            "chromium",
            "chromium-browser",
        ],
    }

    # 优先查找用户指定浏览器
    if preferred in candidates:
        order = [preferred] + [b for b in candidates if b != preferred]
    else:
        order = list(candidates.keys())

    for browser in order:
        for path in candidates[browser]:
            if os.path.exists(path):
                return path
            # 检查 PATH 中是否可用
            if "\\" not in path and "/" not in path:
                try:
                    subprocess.run([path, "--version"], capture_output=True, timeout=5)
                    return path
                except (FileNotFoundError, subprocess.TimeoutExpired):
                    continue

    raise FileNotFoundError(
        "未找到可用浏览器。请安装 Edge 或 Chrome，或通过 --browser 参数指定路径。\n"
        "搜索路径: " + ", ".join(candidates["edge"][:2] + candidates["chrome"][:2])
    )


# ============================================================================
# 核心转换函数
# ============================================================================
def md_to_html(md_path: str) -> str:
    """Markdown → HTML body (使用 pymdownx.arithmatex generic 模式)。"""
    try:
        import markdown
    except ImportError:
        sys.exit("[FAIL] 缺少依赖: pip install markdown pymdown-extensions")

    with open(md_path, "r", encoding="utf-8") as f:
        md_content = f.read()

    extensions = [
        "pymdownx.arithmatex",
        "tables",
        "pymdownx.superfences",
        "pymdownx.tasklist",
        "sane_lists",
        "toc",
    ]
    extension_configs = {
        "pymdownx.arithmatex": {"generic": True},
        "pymdownx.superfences": {},
        "pymdownx.tasklist": {"custom_checkbox": True},
    }

    html_body = markdown.markdown(
        md_content,
        extensions=extensions,
        extension_configs=extension_configs,
        output_format="html5",
    )

    # =========================================================================
    # 修复: HTML 实体反转义 (arithmatex 块内的公式)
    # Python markdown 的 HTML serializer 会将 & < > " 等字符 HTML 转义, 
    # 即使在 math block 内部也不例外, 导致 KaTeX 无法解析下列公式:
    #   \begin{cases} ... & ... \end{cases}  → & 被转义为 &amp;
    #   \text{if } x < 0                       → < 被转义为 &lt;
    #   \{x \in \mathbb{R} \}                  → " 被转义为 &quot;
    # =========================================================================
    def _unescape_math_block(m):
        content = m.group(0)
        # 标准 HTML 实体
        content = content.replace("&amp;", "&")
        content = content.replace("&lt;", "<")
        content = content.replace("&gt;", ">")
        content = content.replace("&quot;", '"')
        content = content.replace("&#39;", "'")
        # 数字实体 (十进制 & 十六进制)
        def _num_entity(m2):
            try:
                return chr(int(m2.group(1)))
            except (ValueError, OverflowError):
                return m2.group(0)
        content = re.sub(r'&#(\d+);', _num_entity, content)
        def _hex_entity(m2):
            try:
                return chr(int(m2.group(1), 16))
            except (ValueError, OverflowError):
                return m2.group(0)
        content = re.sub(r'&#[xX]([0-9a-fA-F]+);', _hex_entity, content)
        # 常见命名实体
        content = content.replace("&apos;", "'")
        content = content.replace("&#160;", " ")
        content = content.replace("&nbsp;", " ")
        return content
    html_body = re.sub(
        r'<div class="arithmatex">.*?</div>',
        _unescape_math_block, html_body, flags=re.DOTALL)
    html_body = re.sub(
        r'<span class="arithmatex">.*?</span>',
        _unescape_math_block, html_body, flags=re.DOTALL)

    # =========================================================================
    # 修复: 超大 data URI 保护 (> 512KB)
    # 超大 base64 data URI 会导致浏览器加载缓慢甚至崩溃。
    # 将其提取为临时外部文件, 用 file:// URL 替换
    # =========================================================================
    _data_uri_fixes = 0
    def _handle_large_data_uri(m):
        nonlocal _data_uri_fixes
        uri = m.group(1)
        if len(uri) > 512 * 1024:  # > 512KB
            import tempfile as _tf
            # 提取 MIME 类型和 base64 数据
            _header, _b64 = uri.split(",", 1)
            _ext = ".png"
            if "svg" in _header:
                _ext = ".svg"
            elif "jpg" in _header or "jpeg" in _header:
                _ext = ".jpg"
            elif "gif" in _header:
                _ext = ".gif"
            try:
                _data = __import__("base64").b64decode(_b64)
                _tmpf = _tf.NamedTemporaryFile(
                    delete=False, suffix=_ext, prefix="md2pdf_img_",
                    dir=os.path.dirname(os.path.abspath(md_path)))
                _tmpf.write(_data)
                _tmpf.close()
                _data_uri_fixes += 1
                return f'src="file:///{_tmpf.name.replace(chr(92), "/")}"'
            except Exception:
                pass
        return m.group(0)
    html_body = re.sub(
        r'src="(data:[^"]+)"', _handle_large_data_uri, html_body)
    if _data_uri_fixes:
        print(f"  [DataURI] Extracted {_data_uri_fixes} large embedded image(s) to external files")

    # =========================================================================
    # 修复: SVG 内 font-size 属性重复声明
    # 某些 Mermaid 生成的 SVG 在同一元素上多次声明 font-size,
    # 浏览器可能选取错误的值, 导致文字变形
    # =========================================================================
    def _fix_duplicate_font_size(m):
        svg_text = m.group(0)
        # 匹配 font-size="..." font-size="..." 模式, 保留最后一个
        svg_text = re.sub(
            r'(font-size="[^"]+")\s+(font-size="[^"]+")',
            r'\2', svg_text)
        return svg_text
    # 仅处理内联 SVG
    html_body = re.sub(
        r'<svg[^>]*>.*?</svg>', _fix_duplicate_font_size, html_body, flags=re.DOTALL)

    display_count = html_body.count('<div class="arithmatex">\\[')
    inline_count = html_body.count('<span class="arithmatex">\\(')
    img_count = html_body.count("<img ")

    print(f"  [OK] Markdown -> HTML: {len(md_content.splitlines())} lines -> {len(html_body)} chars")
    print(f"  [Math] formulas: {display_count} display, {inline_count} inline")
    print(f"  [Img] images: {img_count}")

    return html_body


def html_to_pdf(html_path: str, pdf_path: str, browser_path: str, timeout: int) -> None:
    """HTML → PDF (无头浏览器 --print-to-pdf)。"""
    html_url = "file:///" + html_path.replace("\\", "/")

    print(f"  [Browser] {browser_path}")
    print(f"  [Wait] {timeout}s (KaTeX render buffer)")

    result = subprocess.run(
        [
            browser_path,
            "--headless",
            "--disable-gpu",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-extensions",
            "--disable-background-networking",
            "--disable-sync",
            "--no-first-run",
            "--disable-features=TranslateUI",
            "--disable-ipc-flooding-protection",
            f"--virtual-time-budget={timeout * 1000}",
            "--run-all-compositor-stages-before-draw",
            f"--print-to-pdf={pdf_path}",
            "--no-pdf-header-footer",
            html_url,
        ],
        capture_output=True,
        timeout=timeout + 60,
        env={**os.environ, "PYTHONIOENCODING": "utf-8"},
    )

    if os.path.exists(pdf_path):
        size_kb = os.path.getsize(pdf_path) / 1024
        print(f"  [OK] PDF generated: {pdf_path} ({size_kb:.1f} KB)")
    else:
        print("  [FAIL] PDF generation failed!")
        stderr_tail = result.stderr[-500:].decode("utf-8", "ignore") if result.stderr else "(无输出)"
        print(f"  Edge stderr: {stderr_tail}")
        sys.exit(1)


def convert(md_path: str, pdf_path: str, *,
            preset: str = "academic",
            cdn: str = "bootcdn",
            title: str = "Document",
            browser: str = "edge",
            timeout: int = 30,
            keep_html: bool = False) -> None:
    """执行完整 MD → PDF 转换。

    Args:
        md_path:   输入 Markdown 文件路径
        pdf_path:  输出 PDF 文件路径
        preset:    CSS 预设 (academic / standard)
        cdn:       KaTeX CDN 预设 (bootcdn / jsdelivr / unpkg)
        title:     HTML 标题
        browser:   浏览器 (edge / chrome / chromium / 自定义路径)
        timeout:   浏览器等待渲染时间 (秒)
        keep_html: 是否保留中间 HTML 文件
    """
    # 验证输入
    if not os.path.exists(md_path):
        sys.exit(f"[FAIL] file not found: {md_path}")
    if preset not in CSS_PRESETS:
        sys.exit(f"[FAIL] unknown preset '{preset}', available: {', '.join(CSS_PRESETS)}")
    if cdn not in CDN_PRESETS:
        sys.exit(f"[FAIL] unknown CDN '{cdn}', available: {', '.join(CDN_PRESETS)}")

    # 查找浏览器
    if os.path.exists(browser):
        browser_path = browser
    else:
        print(f"  [Search] auto-detecting browser (preferred: {browser})...")
        browser_path = find_browser(browser)

    cdn_urls = CDN_PRESETS[cdn]
    css_content = CSS_PRESETS[preset]

    # 确保输出目录存在
    pdf_dir = os.path.dirname(os.path.abspath(pdf_path))
    if pdf_dir and not os.path.exists(pdf_dir):
        os.makedirs(pdf_dir)

    print(f"[Input]  {md_path}")
    print(f"[Output] {pdf_path}")
    print(f"[Preset] {preset} | CDN: {cdn}")

    # Step 1: MD → HTML body
    print("\n=== Step 1: Markdown → HTML ===")
    html_body = md_to_html(md_path)

    # Step 2: Assemble full HTML
    print("\n=== Step 2: Assembly HTML ===")
    full_html = HTML_TEMPLATE.format(
        title=title,
        katex_css=cdn_urls["css"],
        katex_js=cdn_urls["js"],
        katex_ar=cdn_urls["ar"],
        css_preset=css_content,
        body=html_body,
    )

    # 写入临时 HTML
    if keep_html:
        html_path = os.path.splitext(pdf_path)[0] + ".html"
    else:
        tmp_fd, html_path = tempfile.mkstemp(suffix=".html", prefix="md2pdf_")
        os.close(tmp_fd)

    with open(html_path, "w", encoding="utf-8") as f:
        f.write(full_html)
    print(f"  [HTML] {html_path} ({len(full_html)} chars)")

    # Step 3: HTML → PDF
    print("\n=== Step 3: Browser → PDF ===")
    try:
        html_to_pdf(html_path, pdf_path, browser_path, timeout)
    finally:
        if not keep_html:
            try:
                os.remove(html_path)
            except OSError:
                pass
            else:
                print("  [Clean] temp HTML removed")


# ============================================================================
# CLI 入口
# ============================================================================
def main() -> None:
    parser = argparse.ArgumentParser(
        description="MD → PDF 通用转换 (KaTeX + 无头浏览器)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""示例:
  python md2pdf.py paper.md                          # 学术论文模式
  python md2pdf.py paper.md -o output.pdf             # 指定输出
  python md2pdf.py standard.md --preset standard       # 标准文档模式
  python md2pdf.py paper.md --cdn jsdelivr --keep-html # 国际CDN + 保留HTML
  python md2pdf.py paper.md --browser chrome --timeout 60""",
    )
    parser.add_argument("input", help="输入 Markdown 文件路径")
    parser.add_argument("-o", "--output", default=None, help="输出 PDF 文件路径 (默认: 与输入同名)")
    parser.add_argument("--preset", default="academic", choices=list(CSS_PRESETS),
                        help="CSS 预设 (默认: academic)")
    parser.add_argument("--cdn", default="bootcdn", choices=list(CDN_PRESETS),
                        help="KaTeX CDN (默认: bootcdn 国内镜像)")
    parser.add_argument("--title", default=None, help="HTML 标题 (默认: 使用文件名)")
    parser.add_argument("--browser", default="edge",
                        help="浏览器: edge/chrome/chromium 或可执行文件路径 (默认: edge)")
    parser.add_argument("--timeout", type=int, default=30,
                        help="浏览器等待渲染时间, 秒 (默认: 30)")
    parser.add_argument("--keep-html", action="store_true", help="保留中间 HTML 文件")

    args = parser.parse_args()

    # 推导输出路径
    if args.output:
        pdf_path = args.output
    else:
        pdf_path = os.path.splitext(args.input)[0] + ".pdf"

    # 推导标题
    if args.title:
        title = args.title
    else:
        title = os.path.splitext(os.path.basename(args.input))[0]

    convert(
        md_path=args.input,
        pdf_path=pdf_path,
        preset=args.preset,
        cdn=args.cdn,
        title=title,
        browser=args.browser,
        timeout=args.timeout,
        keep_html=args.keep_html,
    )


if __name__ == "__main__":
    main()
