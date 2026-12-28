#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scan_surface / 豆包体词法 回归测试（只用标准库；DOCX 夹具预先生成）。
运行: python tests/run_surface_regression.py
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = os.path.join(HERE, "..", "scripts")
FX = os.path.join(HERE, "fixtures", "surface_case")
failures = []


def check(name, cond, detail=""):
    if cond:
        print("  PASS  " + name)
    else:
        failures.append(name)
        print("  FAIL  " + name + (" — " + str(detail)[:500] if detail else ""))


def run_scan(target, profile="tech"):
    with tempfile.TemporaryDirectory() as td:
        jp = os.path.join(td, "out.json")
        rp = os.path.join(td, "out.md")
        p = subprocess.run([sys.executable, os.path.join(SCRIPTS, "scan_surface.py"), target,
                            "--profile", profile, "--json", jp, "--report", rp],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        data = json.loads(open(jp, encoding="utf-8").read()) if os.path.exists(jp) else None
        return p.returncode, data, (p.stdout or "") + (p.stderr or "")


def run_flavor(path, profile="tech"):
    with tempfile.TemporaryDirectory() as td:
        jp = os.path.join(td, "f.json")
        p = subprocess.run([sys.executable, os.path.join(SCRIPTS, "scan_flavor.py"), path,
                            "--profile", profile, "--json", jp],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        data = json.loads(open(jp, encoding="utf-8").read()) if os.path.exists(jp) else None
        return p.returncode, data, (p.stdout or "") + (p.stderr or "")


print("== scan_surface: DOCX ==")
code, data, out = run_scan(os.path.join(FX, "sample.docx"))
fs = (data or {}).get("findings", [])
af17 = [f for f in fs if f["rule"] == "AF-17"]
check("docx 退出码 1", code == 1, out[-300:])
check("正文/页眉命中 AF-17 三项：掰开揉碎/核心结论先放前面/主打一个",
      len(af17) == 3 and any("掰开揉碎" in f["message"] for f in af17)
      and any("核心结论先放前面" in f["message"] for f in af17)
      and any("主打一个" in f["message"] for f in af17), [(f["message"], f["location"]) for f in fs])
check("统计口径/最大值最小值 不误报", not any("统计口径" in json.dumps(f, ensure_ascii=False) or "最大值" in json.dumps(f, ensure_ascii=False) for f in fs))
check("页眉页脚也被扫描到", any("footer" in f["location"] for f in af17))

print("== scan_surface: HTML ==")
code, data, out = run_scan(os.path.join(FX, "page.html"))
fs = (data or {}).get("findings", [])
af17 = [f for f in fs if f["rule"] == "AF-17"]
locs = " ".join(f["location"] for f in af17)
check("html 退出码 1", code == 1, out[-300:])
check("title/meta/aria-label/alt 四处命中 AF-17", all(x in locs for x in ("title", "meta[description]", "button@aria-label", "img@alt")), locs)
check("script/style/pre/code 内文字不命中", not any(f["location"].split(":")[-1] in ("script", "style", "pre", "code") for f in fs) and not any("核心结论先放前面" in f.get("message", "") + f.get("quote", "") for f in fs), [(f["location"], f.get("message")) for f in fs])
check("html 也命中 G 级口吻/G 排比（AF-11）", any(f["rule"] == "AF-11" for f in fs), [f["rule"] for f in fs])

print("== scan_surface: HTML 反例（合法术语/指标/代码应通过）==")
code, data, out = run_scan(os.path.join(FX, "clean.html"))
check("clean.html 退出码 0 且无发现", code == 0 and (data or {}).get("findings") == [], (code, (data or {}).get("findings")))

print("== scan_surface: SRT/VTT 字幕 ==")
code, data, out = run_scan(os.path.join(FX, "captions.srt"))
rs = {f["rule"] for f in (data or {}).get("findings", [])}
check("srt 退出码 1，命中 AF-17/AF-11", code == 1 and "AF-17" in rs and "AF-11" in rs, (code, (data or {}).get("findings")))
check("srt 定位到 cue 时间轴", any("cue 1" in f["location"] for f in (data or {}).get("findings", [])), [f["location"] for f in (data or {}).get("findings", [])])
code, data, out = run_scan(os.path.join(FX, "clean.vtt"))
check("clean.vtt 退出码 0 且无发现", code == 0 and (data or {}).get("findings") == [], (code, (data or {}).get("findings")))

print("== scan_surface: 纯文本 ==")
with tempfile.TemporaryDirectory() as td:
    t = os.path.join(td, "voiceover.txt")
    open(t, "w", encoding="utf-8").write("掰开揉碎，带你看懂这个功能。\n")
    code, data, out = run_scan(t)
    check("txt 口播稿命中 AF-17", code == 1 and any(f["rule"] == "AF-17" for f in (data or {}).get("findings", [])), (code, (data or {}).get("findings")))

print("== scan_flavor: 豆包体口癖与术语边界 ==")
with tempfile.TemporaryDirectory() as td:
    bad = os.path.join(td, "bad.md")
    open(bad, "w", encoding="utf-8").write("宝子，我太懂你了。掰开揉碎，直白跟你说清楚：这个方法最直接、最不绕弯。\n")
    code, data, out = run_flavor(bad)
    rules = {f["rule"] for f in (data or {}).get("findings", [])}
    check("专业档命中 AF-17 + AF-11", code == 1 and "AF-17" in rules and "AF-11" in rules, (code, (data or {}).get("findings")))

    clean = os.path.join(td, "clean.md")
    open(clean, "w", encoding="utf-8").write(
        "本系统按统计口径核对数据：数据口径、指标口径、计量口径均已写明。"
        "订单通过率 100%（58/58），响应时间范围 1.4%～4.1%，最大值为 25 秒、最小值为 3 秒、平均值为 12 秒。\n")
    code, data, out = run_flavor(clean)
    check("统计口径/指标值/100%通过率/数值范围不误报", code == 0 and not (data or {}).get("findings"), (code, (data or {}).get("findings"), out[-300:]))

    # 不代表“排比”误伤：一组有真实对比的陈述不该被判 AF-17
    contrast = os.path.join(td, "contrast.md")
    open(contrast, "w", encoding="utf-8").write("服务时间为工作日 9:00 至 18:00；节假日仅受理故障工单，不提供现场支持。\n")
    code, data, out = run_flavor(contrast)
    check("正常限定语不误报 AF-17", code == 0 and not (data or {}).get("findings"), (code, (data or {}).get("findings")))

print()
if failures:
    print("失败 %d 项：%s" % (len(failures), "；".join(failures)))
    sys.exit(1)
print("通过：多输出面扫描与豆包体规则回归全部通过")
sys.exit(0)
