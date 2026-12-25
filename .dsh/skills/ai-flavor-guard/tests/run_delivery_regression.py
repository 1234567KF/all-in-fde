#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""delivery 档回归测试：正例命中、反例零误报、冲突待确认、求和错误必须修。

运行: python tests/run_delivery_regression.py
只用标准库；DOCX 正例由 python-docx 预先生成后随仓库保存，本测试不依赖 python-docx。
"""
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "scripts")
FIX = os.path.join(ROOT, "tests", "fixtures", "delivery_case")

failures = []


def check(name, cond, detail=""):
    if cond:
        print("  PASS  " + name)
    else:
        print("  FAIL  " + name + ((" — " + str(detail)) if detail else ""))
        failures.append(name)


def run_tool(script, args):
    with tempfile.TemporaryDirectory() as td:
        jp = os.path.join(td, "out.json")
        rp = os.path.join(td, "out.md")
        p = subprocess.run(
            [sys.executable, os.path.join(SCRIPTS, script), *args, "--json", jp, "--report", rp],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        data = json.load(open(jp, encoding="utf-8")) if os.path.exists(jp) else None
        return p.returncode, data, (p.stdout or "") + (p.stderr or "")


def rules_of(data):
    return {f["rule"] for f in (data or {}).get("findings", [])}


print("== audit_deliverable：正例（Markdown）==")
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "positive", "positive_literal.md")])
rs = rules_of(data)
check("正例 md 退出码 1", code == 1, (code, out[-300:]))
for r in ("DG-01-01", "DG-01-02", "DG-01-04", "DG-01-05", "DG-01-07", "DG-02-01", "DG-02-03", "DG-04-01", "DG-06-01"):
    check("正例 md 命中 " + r, r in rs, sorted(rs))

print("== audit_deliverable：正例（DOCX）==")
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "positive", "positive_literal.docx")])
rs = rules_of(data)
check("正例 docx 退出码 1", code == 1, (code, out[-300:]))
for r in ("DG-01-03", "DG-06-03", "DG-06-01"):
    check("正例 docx 命中 " + r, r in rs, sorted(rs))
check("凭据值已遮蔽（JSON 不含 SuperSecret 片段）", data is not None and "SuperSecret" not in json.dumps(data, ensure_ascii=False))
cred = [f for f in (data or {}).get("findings", []) if f["rule"] == "DG-06-03"]
check("凭据规则严重度为阻断", bool(cred) and cred[0]["severity"] == "阻断")

print("== audit_deliverable：反例（合法写法不应误报）==")
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "negative", "negative_literal.md")])
check("反例 md 退出码 0", code == 0, (code, out[-400:]))
check("反例 md 无阻断/必须修", data is not None and data["summary"]["阻断"] == 0 and data["summary"]["必须修"] == 0,
      (data or {}).get("findings"))
print("    反例发现:", [(f["rule"], f["severity"], f["judgement"]) for f in (data or {}).get("findings", [])])

print("== audit_deliverable：黄色高亮/【待补】与批注豁免 ==")
hp = os.path.join(FIX, "positive", "highlight_placeholder.docx")
code, data, out = run_tool("audit_deliverable.py", [hp])
hits = [f for f in (data or {}).get("findings", []) if f["rule"] == "DG-01-08"]
check("高亮/【待补】退出码 1", code == 1, (code, out[-300:]))
check("正文【待补】或高亮被报 DG-01-08 且为必须修", bool(hits) and all(f["severity"] == "必须修" for f in hits), (data or {}).get("findings"))
check("批注内容不被正文扫描命中（comments.xml 不读）", data is not None and "供审阅人确认" not in json.dumps(data, ensure_ascii=False))
code2, data2, out2 = run_tool("audit_deliverable.py", [hp, "--allow-yellow"])
hits2 = [f for f in (data2 or {}).get("findings", []) if f["rule"] == "DG-01-08"]
check("草稿 --allow-yellow：DG-01-08 降为需确认且退出码 0", code2 == 0 and bool(hits2) and all(f["severity"] == "需确认" for f in hits2), (code2, hits2, out2[-200:]))

print("== audit_deliverable：方案/报告时态与资质声明 ==")
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "positive", "上线保障方案.md")])
rs = rules_of(data)
check("方案写已完成/实测 → DG-07（需确认）", code == 0 and "DG-07" in rs and any(f["rule"] == "DG-07" and f["severity"] == "需确认" for f in data["findings"]), (code, (data or {}).get("findings")))
check("信创适配完成/等保三级建成无证据 → DG-08（需确认）", any(f["rule"] == "DG-08" and f["severity"] == "需确认" for f in (data or {}).get("findings", [])), (data or {}).get("findings"))
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "positive", "性能测试报告.md")])
check("报告实测结果混入设计目标 → DG-07 必须修", code == 1 and any(f["rule"] == "DG-07" and f["severity"] == "必须修" for f in (data or {}).get("findings", [])), (code, (data or {}).get("findings")))

print("== audit_deliverable：容器路径、外部 § 引用 ==")
code, data, out = run_tool("audit_deliverable.py", [os.path.join(FIX, "negative", "container_path.md")])
rs = rules_of(data)
check("容器 /home 路径与可研 § 引用不报必须修", code == 0 and "DG-06-01" not in rs and "DG-02-04" not in rs, (code, sorted(rs), out[-200:]))
check("外部 § 引用只在 notes 记为未核原文", any("未核原文" in n for n in (data or {}).get("notes", [])), (data or {}).get("notes"))

print("== scan_flavor：指标 100% / 数值区间 / 行内代码不误报 ==")
with tempfile.TemporaryDirectory() as td:
    jp = os.path.join(td, "scan.json")
    p = subprocess.run([sys.executable, os.path.join(SCRIPTS, "scan_flavor.py"),
                        os.path.join(FIX, "negative", "flavor_metrics.md"), "--profile", "tech", "--json", jp],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    sd = json.load(open(jp, encoding="utf-8")) if os.path.exists(jp) else None
    check("指标类 100%/数值区间/代码 → 退出码 0 且无 findings", p.returncode == 0 and sd is not None and not sd.get("findings"), (p.returncode, (sd or {}).get("findings"), (p.stdout or p.stderr)[-200:]))

print("== check_consistency：默认只做算术（无账本不比较通用表头）==")
cdir = os.path.join(FIX, "consistency")
code, data, out = run_tool("check_consistency.py", [cdir])
check("无账本：不报 DG-03-01 且退出码 0", code == 0 and "DG-03-01" not in rules_of(data), (code, (data or {}).get("findings")))
print("== check_consistency：--auto-discover 仅出候选（需确认）==")
code, data, out = run_tool("check_consistency.py", [cdir, "--auto-discover"])
fs = (data or {}).get("findings", [])
check("auto-discover 报候选键且标「候选键，非结论」", code == 0 and any(f["rule"] == "DG-03-01" and f["key"] == "SSH 端口" and "候选键" in f["judgement"] for f in fs), fs)

print("== check_consistency：带账本（无 authority）==")
code, data, out = run_tool("check_consistency.py", [cdir, "--ledger", os.path.join(FIX, "ledger.json")])
fs = (data or {}).get("findings", [])
conf = [f for f in fs if f["rule"] == "DG-03-01"]
check("账本场景退出码 0（真值未定仍为需确认）", code == 0, (code, out[-300:]))
check("账本场景报 SSH 端口冲突且为需确认", any(f["key"] == "SSH 端口" and f["severity"] == "需确认" for f in conf), fs)
check("一致的键不报冲突", not any(f["key"] == "PRD 应用版本" for f in conf))

print("== check_consistency：带 authority 权威源 ==")
code, data, out = run_tool("check_consistency.py", [cdir, "--ledger", os.path.join(FIX, "ledger_authority.json")])
fs = (data or {}).get("findings", [])
auth = [f for f in fs if f["rule"] == "DG-03-01" and f["key"] == "SSH 端口"]
check("权威源不符 → 必须修且退出码 1", code == 1 and bool(auth) and any(f["severity"] == "必须修" for f in auth), (code, fs))

print("== check_consistency：明细求和 ==")
code_bad, data_bad, out_bad = run_tool("check_consistency.py", [os.path.join(FIX, "sums", "sum_bad.md")])
check("求和错误退出码 1", code_bad == 1, (code_bad, out_bad[-300:]))
bad = [f for f in (data_bad or {}).get("findings", []) if f["rule"] == "DG-03-02"]
check("求和错误命中 DG-03-02 且为必须修", bool(bad) and bad[0]["severity"] == "必须修", (data_bad or {}).get("findings"))
code_ok, data_ok, out_ok = run_tool("check_consistency.py", [os.path.join(FIX, "sums", "sum_ok.md")])
check("求和对时退出码 0 且无 DG-03-02", code_ok == 0 and "DG-03-02" not in rules_of(data_ok), (code_ok, out_ok[-300:]))

print()
if failures:
    print("失败 %d 项：%s" % (len(failures), "；".join(failures)))
    sys.exit(1)
print("通过：delivery 档回归测试全部通过")
sys.exit(0)
