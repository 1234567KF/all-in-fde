/**
 * 场景契约核对（把覆盖表从「输出文档」变成「脚本编写的硬契约」）。
 *
 * 背景：scenarios.json 注册表（总分结构）此前只被 coverage.mjs 渲染成表给人看，
 * 写脚本时没有机制强制「注册表里每个场景、每个步骤都被脚本严格执行」——表是表、
 * 脚本是脚本，两张皮。本脚本把注册表当成契约，逐条核对脚本是否真的执行了它：
 *
 *   1. 每个注册场景必须有对应用例（用例注解 scenario 指向场景 id），且用例通过；
 *      注册了但脚本没写 / 写了没跑过 → FAIL。
 *   2. 每个注册步骤（groups[].steps[].seq）必须有对应的 test.step（标题以 seq 开头）；
 *      步骤漏写 → FAIL。
 *   3. 用例带了 scenario 注解却不在注册表里 → WARN（孤儿用例，应补注册或删注解）。
 *
 * 用法：node e2e/scenario-check.mjs [--scenarios <json>] [--results <json>] [--out <目录>]
 * 退出码：0=契约满足（或无注册表跳过）；1=有缺口；2=参数/文件错误。
 * 产出 e2e-report/scenario-check.{md,json}，作 E6-11 场景契约 artifact。
 *
 * 这是「脚本有没有严格执行表格」的机械核对；「期望结果是否被正确断言」属语义判断，
 * 由 qa-judge 复核（脚本判不了断言内容是否真等于 expect）。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const scenariosPath = resolve(arg("scenarios", join(process.cwd(), "e2e", "scenarios.json")));
const resultsPath = resolve(arg("results", join(process.cwd(), ".e2e-artifacts", "results.json")));
const capDir = resolve(arg("capability-dir", join(process.cwd(), "spec")));
const outDir = resolve(arg("out", join(process.cwd(), "e2e-report")));

if (!existsSync(scenariosPath)) {
  console.log("[scenario-check] 无注册表（e2e/scenarios.json），平铺模式跳过场景契约核对。");
  process.exit(0);
}
if (!existsSync(resultsPath)) {
  console.error(`[scenario-check] 找不到 JSON 报告：${resultsPath}\n先跑 bun run test:e2e:headed。`);
  process.exit(2);
}

let registry, report;
try { registry = JSON.parse(readFileSync(scenariosPath, "utf8")); }
catch (e) { console.error(`[scenario-check] 注册表解析失败：${e.message}`); process.exit(2); }
try { report = JSON.parse(readFileSync(resultsPath, "utf8")); }
catch (e) { console.error(`[scenario-check] 报告解析失败：${e.message}`); process.exit(2); }

const scenarios = registry.scenarios || [];

// 收集带 scenario 注解的用例：id → {status, steps[]}
const byScenario = new Map();
const orphans = [];
function walk(suite) {
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const ann = {};
      for (const a of t.annotations || []) if (a.type) ann[a.type] = a.description || "";
      if (!ann.scenario) continue;
      const last = (t.results || [])[t.results.length - 1] || {};
      const steps = (last.steps || []).map((s) => s.title || "");
      const entry = { status: last.status || "unknown", steps, name: spec.title };
      if (byScenario.has(ann.scenario)) {
        // 同场景多用例：取最后一次结果，步骤合并
        const prev = byScenario.get(ann.scenario);
        prev.status = entry.status;
        prev.steps = [...prev.steps, ...entry.steps];
      } else {
        byScenario.set(ann.scenario, entry);
      }
    }
  }
  for (const child of suite.suites || []) walk(child);
}
for (const s of report.suites || []) walk(s);

const registryIds = new Set(scenarios.map((s) => s.id));
for (const id of byScenario.keys()) if (!registryIds.has(id)) orphans.push(id);

// 扁平化场景步骤
function flatSteps(sc) {
  const groups = sc.groups || [{ steps: sc.steps || [] }];
  const out = [];
  for (const g of groups) for (const st of g.steps || []) out.push(st);
  return out;
}

const errors = [];
const detail = [];
for (const sc of scenarios) {
  const t = byScenario.get(sc.id);
  const row = { id: sc.id, name: sc.name, steps: [], ok: true };
  if (!t) {
    errors.push(`场景 ${sc.id}「${sc.name}」注册了但无对应用例（脚本未写或未带 scenario 注解）`);
    row.ok = false; row.note = "无对应用例";
    detail.push(row); continue;
  }
  if (t.status !== "passed") {
    errors.push(`场景 ${sc.id}「${sc.name}」用例未通过（${t.status}）`);
    row.ok = false;
  }
  for (const st of flatSteps(sc)) {
    const seq = st.seq || "";
    const hit = seq && t.steps.some((title) => title.startsWith(seq));
    row.steps.push({ seq, do: st.do, covered: !!hit });
    if (seq && !hit) {
      errors.push(`场景 ${sc.id} 步骤 ${seq}「${st.do}」未被 test.step 覆盖（脚本漏写该步骤）`);
      row.ok = false;
    }
  }
  detail.push(row);
}
for (const id of orphans) console.warn(`[scenario-check] WARN 孤儿用例：scenario=${id} 不在注册表里（补注册或删注解）`);

// 能力矩阵 ↔ 注册表 cap 覆盖：闭合「需求→能力矩阵→注册表→脚本」链条。
// 能力矩阵里每个「已实现」的能力（cap ID），注册表必须有对应场景（cap 注解），
// 否则需求加了新能力但测试没跟上——这正是「需求变→测试变」要机械保证的一环。
const implementedCaps = new Map(); // capId -> 来源文件
if (existsSync(capDir)) {
  for (const f of readdirSync(capDir).filter((n) => /^capability-.*\.md$/.test(n))) {
    const lines = readFileSync(join(capDir, f), "utf8").split("\n");
    let idIdx = -1, verdictIdx = -1, inTable = false;
    for (const line of lines) {
      if (!line.trim().startsWith("|")) { inTable = false; continue; }
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (!inTable) {
        const ii = cells.findIndex((c) => /^ID$/i.test(c));
        const vi = cells.findIndex((c) => /结论/.test(c));
        if (ii >= 0 && vi >= 0) { idIdx = ii; verdictIdx = vi; inTable = true; }
        continue;
      }
      if (/^[-\s:]+$/.test(cells.join(""))) continue; // 分隔行
      const id = cells[idIdx], verdict = cells[verdictIdx] || "";
      if (id && /已实现/.test(verdict)) implementedCaps.set(id, f);
    }
  }
}
const registryCaps = new Set(scenarios.map((s) => s.cap).filter(Boolean));
const capGaps = [];
for (const [cap, src] of implementedCaps) {
  if (!registryCaps.has(cap)) {
    capGaps.push(cap);
    errors.push(`能力 ${cap}（${src}）已实现但注册表无对应场景——需求→测试链条断，补 scenarios.json 场景（cap=${cap}）`);
  }
}
const capNote = implementedCaps.size === 0
  ? "无能力矩阵（spec/capability-*.md），跳过 cap 覆盖核对"
  : `能力矩阵已实现 ${implementedCaps.size} 项，注册表覆盖缺口 ${capGaps.length}`;

const mode = errors.length === 0 ? "PASS" : "FAIL";
const now = new Date().toISOString();
const result = {
  schema: "fde.scenario-check/v1", mode, checked_at: now,
  scenarios: scenarios.length,
  executed: scenarios.filter((s) => byScenario.has(s.id)).length,
  capability: { implemented: implementedCaps.size, gaps: capGaps, note: capNote },
  errors, orphans, detail,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "scenario-check.json"), JSON.stringify(result, null, 2), "utf8");

const md = [];
md.push("# 场景契约核对（注册表 ↔ 脚本）");
md.push("");
md.push(`> 结论：**${mode}** · 注册场景 ${scenarios.length} · 已执行 ${result.executed} · 缺口 ${errors.length}`);
md.push(`> 能力矩阵：${capNote}`);
md.push("");
md.push("| 场景 | 名称 | 步骤覆盖 | 结论 |");
md.push("| --- | --- | --- | --- |");
for (const r of detail) {
  const cov = r.steps.length ? r.steps.map((s) => `${s.seq}${s.covered ? "✓" : "✗"}`).join(" ") : "—";
  md.push(`| ${r.id} | ${r.name} | ${cov} | ${r.ok ? "✅" : "❌ " + (r.note || "有缺口")} |`);
}
if (errors.length) {
  md.push(""); md.push("## 缺口（必须补齐才算严格执行表格）"); md.push("");
  for (const e of errors) md.push(`- ❌ ${e}`);
}
if (orphans.length) { md.push(""); md.push(`孤儿用例（不在注册表）：${orphans.join(", ")}`); }
md.push("");
md.push("> 机械核对：每场景有通过用例、每步骤有 test.step、能力矩阵每个已实现能力有对应场景。期望结果是否被正确断言属语义判断，由 qa-judge 复核。");
writeFileSync(join(outDir, "scenario-check.md"), md.join("\n"), "utf8");

for (const e of errors) console.error(`[scenario-check] FAIL ${e}`);
console.log(`[scenario-check] ${mode} · 注册 ${scenarios.length} · 已执行 ${result.executed} · 缺口 ${errors.length}`);
console.log(`[scenario-check] 能力矩阵：${capNote}`);
console.log(`[scenario-check] 报告：${join(outDir, "scenario-check.md")}`);
process.exit(mode === "PASS" ? 0 : 1);
