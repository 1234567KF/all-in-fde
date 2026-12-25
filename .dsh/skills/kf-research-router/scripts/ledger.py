#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kf-research-router 证据账本（标准库，无第三方依赖）。

文件：sources.jsonl / evidence.jsonl / claims.jsonl / manifest.json
命令：init / add-source / add-evidence / add-claim / verify / status
退出码：0 成功或 verify 通过；1 verify 失败；2 参数/文件错误。
"""
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

STATUSES = ("supported", "contested", "unverified", "insufficient")
FILES = ("sources.jsonl", "evidence.jsonl", "claims.jsonl")


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_jsonl(p):
    if not p.exists():
        return []
    rows = []
    for line in p.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            rows.append(json.loads(line))
    return rows


def append_jsonl(p, row):
    with p.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def out(obj, code=0):
    print(json.dumps(obj, ensure_ascii=False, indent=1))
    sys.exit(code)


def err(msg):
    out({"ok": False, "error": msg}, 2)


def norm_url(u):
    try:
        s = urlsplit(u.strip())
        host = (s.netloc or "").lower()
        if host.startswith("www."):
            host = host[4:]
        q = [(k, v) for k, v in parse_qsl(s.query) if not k.lower().startswith("utm_")]
        path = s.path.rstrip("/") or "/"
        return urlunsplit((s.scheme.lower() or "https", host, path, urlencode(q), ""))
    except Exception:
        return u.strip().lower()


def domain_of(u):
    try:
        host = urlsplit(u).netloc.lower()
        return host[4:] if host.startswith("www.") else host
    except Exception:
        return ""


def get_payload(args):
    if getattr(args, "json_file", None):
        return json.loads(Path(args.json_file).read_text(encoding="utf-8"))
    if getattr(args, "json", None):
        return json.loads(args.json)
    err("需要 --json '<对象>' 或 --json-file <路径>")


def cmd_init(args):
    d = Path(args.dir)
    d.mkdir(parents=True, exist_ok=True)
    mp = d / "manifest.json"
    if mp.exists():
        m = json.loads(mp.read_text(encoding="utf-8"))
        out({"ok": True, "dir": str(d), "manifest": m, "note": "已存在，沿用"})
    for f in FILES:
        (d / f).touch()
    m = {"topic": args.topic or "", "tier": args.tier, "created": now(),
         "scenario": None, "routes": [], "backends": {}, "assumptions": [],
         "rounds": 0, "stop_reason": None, "request": None}
    mp.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")
    out({"ok": True, "dir": str(d), "manifest": m})


def cmd_add_source(args):
    d = Path(args.dir)
    if not (d / "manifest.json").exists():
        err("目录未 init")
    p = get_payload(args)
    url, doi = p.get("url", ""), (p.get("doi") or "").lower().strip()
    if not url and not doi:
        err("source 需要 url 或 doi")
    rows = load_jsonl(d / "sources.jsonl")
    key = norm_url(url) if url else "doi:" + doi
    for r in rows:
        if r.get("key") == key or (doi and r.get("doi") == doi):
            out({"ok": True, "source_id": r["id"], "dedup": True, "source": r})
    sid = "S%d" % (len(rows) + 1)
    group = p.get("independence_group") or p.get("publisher") or domain_of(url) or doi
    row = {"id": sid, "key": key, "url": url, "doi": doi or None,
           "title": p.get("title", ""), "type": p.get("type", "web"),
           "publisher": p.get("publisher", ""), "date": p.get("date", ""),
           "independence_group": group,
           "credibility": p.get("credibility"), "added": now()}
    append_jsonl(d / "sources.jsonl", row)
    out({"ok": True, "source_id": sid, "source": row})


def cmd_add_evidence(args):
    d = Path(args.dir)
    p = get_payload(args)
    sources = {r["id"]: r for r in load_jsonl(d / "sources.jsonl")}
    sid = p.get("source_id")
    if sid not in sources:
        err("source_id 不存在: %s" % sid)
    quote = (p.get("quote") or "").strip()
    if not quote:
        err("quote 不能为空")
    rows = load_jsonl(d / "evidence.jsonl")
    eid = "E%d" % (len(rows) + 1)
    row = {"id": eid, "source_id": sid, "quote": quote,
           "locator": p.get("locator", ""), "added": now()}
    append_jsonl(d / "evidence.jsonl", row)
    out({"ok": True, "evidence_id": eid, "evidence": row})


def cmd_add_claim(args):
    d = Path(args.dir)
    p = get_payload(args)
    text = (p.get("text") or "").strip()
    if not text:
        err("text 不能为空")
    status = p.get("status", "supported")
    if status not in STATUSES:
        err("status 必须是 %s" % "/".join(STATUSES))
    ev = {r["id"]: r for r in load_jsonl(d / "evidence.jsonl")}
    sources = {r["id"]: r for r in load_jsonl(d / "sources.jsonl")}
    eids = p.get("evidence_ids") or []
    groups = set()
    for eid in eids:
        if eid not in ev:
            err("evidence_id 不存在: %s" % eid)
        s = sources.get(ev[eid]["source_id"])
        if s:
            groups.add(s.get("independence_group") or s["id"])
    rows = load_jsonl(d / "claims.jsonl")
    cid = "C%d" % (len(rows) + 1)
    row = {"id": cid, "text": text, "status": status,
           "core": bool(p.get("core", True)), "evidence_ids": eids,
           "independent_sources": len(groups), "note": p.get("note", ""),
           "added": now()}
    append_jsonl(d / "claims.jsonl", row)
    out({"ok": True, "claim_id": cid, "claim": row})


def cmd_verify(args):
    d = Path(args.dir)
    errors, warnings = [], []
    sources = {r["id"]: r for r in load_jsonl(d / "sources.jsonl")}
    ev = {r["id"]: r for r in load_jsonl(d / "evidence.jsonl")}
    claims = load_jsonl(d / "claims.jsonl")
    if not (d / "manifest.json").exists():
        errors.append("缺 manifest.json")
    for r in ev.values():
        if r["source_id"] not in sources:
            errors.append("%s 指向不存在的来源 %s" % (r["id"], r["source_id"]))
        if not r.get("quote", "").strip():
            errors.append("%s quote 为空" % r["id"])
        if not r.get("locator", "").strip():
            warnings.append("%s 缺 locator（页码/章节/段落）" % r["id"])
    for s in sources.values():
        if s.get("credibility") is not None and s["credibility"] < 40:
            warnings.append("%s 低可信(%s)，不得单独支撑核心论断" % (s["id"], s["credibility"]))
    claim_report = []
    for c in claims:
        groups = set()
        for eid in c.get("evidence_ids", []):
            if eid not in ev:
                errors.append("%s 引用不存在的证据 %s" % (c["id"], eid))
                continue
            s = sources.get(ev[eid]["source_id"])
            if s:
                groups.add(s.get("independence_group") or s["id"])
        n = len(groups)
        required = args.min_per_claim if (c.get("core", True) and c["status"] == "supported") else 0
        ok = n >= required
        if not ok:
            errors.append("%s 独立来源 %d < 要求 %d（supported 核心论断）" % (c["id"], n, required))
        if c["status"] in ("contested", "unverified", "insufficient") and not c.get("note"):
            warnings.append("%s 状态 %s 建议写 note 说明原因/所需补证" % (c["id"], c["status"]))
        claim_report.append({"id": c["id"], "status": c["status"], "core": c.get("core", True),
                             "independent_sources": n, "required": required, "ok": ok})
    if args.report:
        rp = Path(args.report)
        if not rp.exists():
            errors.append("报告不存在: %s" % rp)
        else:
            txt = rp.read_text(encoding="utf-8")
            cited = set(re.findall(r"\[S(\d+)\]", txt))
            for num in sorted(cited, key=int):
                if "S" + num not in sources:
                    errors.append("报告引用 [S%s] 在账本中不存在" % num)
            if not cited and sources:
                warnings.append("报告没有任何 [S#] 引用")
    out({"ok": not errors, "errors": errors, "warnings": warnings,
         "counts": {"sources": len(sources), "evidence": len(ev), "claims": len(claims)},
         "claims": claim_report}, 0 if not errors else 1)


def cmd_status(args):
    d = Path(args.dir)
    sources = load_jsonl(d / "sources.jsonl")
    ev = load_jsonl(d / "evidence.jsonl")
    claims = load_jsonl(d / "claims.jsonl")
    groups = {s.get("independence_group") or s["id"] for s in sources}
    by_status = {st: sum(1 for c in claims if c["status"] == st) for st in STATUSES}
    weak = [c["id"] for c in claims if c.get("core", True) and c["status"] == "supported"
            and c.get("independent_sources", 0) < args.min_per_claim]
    out({"ok": True, "sources": len(sources), "independent_groups": len(groups),
         "evidence": len(ev), "claims": len(claims), "by_status": by_status,
         "supported_below_threshold": weak})


def main():
    ap = argparse.ArgumentParser(description="kf-research-router evidence ledger")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("init")
    p.add_argument("dir")
    p.add_argument("--topic", default="")
    p.add_argument("--tier", default="standard", choices=["quick", "standard", "deep", "exhaustive"])
    p.set_defaults(fn=cmd_init)

    for name, fn in (("add-source", cmd_add_source), ("add-evidence", cmd_add_evidence), ("add-claim", cmd_add_claim)):
        p = sub.add_parser(name)
        p.add_argument("dir")
        p.add_argument("--json", help="JSON 对象字符串")
        p.add_argument("--json-file", help="JSON 对象文件路径（避免 shell 引号问题）")
        p.set_defaults(fn=fn)

    p = sub.add_parser("verify")
    p.add_argument("dir")
    p.add_argument("--min-per-claim", type=int, default=2)
    p.add_argument("--report", help="report.md 路径，校验 [S#] 引用可解析")
    p.set_defaults(fn=cmd_verify)

    p = sub.add_parser("status")
    p.add_argument("dir")
    p.add_argument("--min-per-claim", type=int, default=2)
    p.set_defaults(fn=cmd_status)

    args = ap.parse_args()
    try:
        args.fn(args)
    except json.JSONDecodeError as e:
        err("JSON 解析失败: %s" % e)
    except FileNotFoundError as e:
        err("文件不存在: %s" % e)


if __name__ == "__main__":
    main()
