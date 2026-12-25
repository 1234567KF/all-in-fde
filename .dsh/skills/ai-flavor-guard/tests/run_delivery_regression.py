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

print("== check_consistency：跨文档冲突（需确认，不自动选基准）==")
cdir = os.path.join(FIX, "consistency")
code, data, out = run_tool("check_consistency.py", [cdir])
fs = (data or {}).get("findings", [])
check("冲突场景退出码 0（待确认不阻断）", code == 0, (code, out[-300:]))
conf = [f for f in fs if f["rule"] == "DG-03-01"]
check("冲突命中 DG-03-01 键=SSH 端口", any(f["key"] == "SSH 端口" for f in conf), fs)
check("冲突严重度为需确认", bool(conf) and all(f["severity"] == "需确认" for f in conf))
check("一致的键不报冲突", not any(f["key"] == "PRD 应用版本" for f in conf))

print("== check_consistency：带账本 ==")
code, data, out = run_tool("check_consistency.py", [cdir, "--ledger", os.path.join(FIX, "ledger.json")])
rs = rules_of(data)
check("账本场景退出码 0", code == 0, (code, out[-300:]))
check("账本场景仍报 SSH 端口冲突", any(f["rule"] == "DG-03-01" and f["key"] == "SSH 端口" for f in (data or {}).get("findings", [])))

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
