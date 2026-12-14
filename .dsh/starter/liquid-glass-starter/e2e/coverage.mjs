/**
 * E2E 覆盖表格生成器（总分结构，参考人工测试脚本「贵高速订单逆向测试脚本」）。
 *
 * 两种模式：
 *  1. 总分模式（推荐，复杂逻辑分支场景）：提供 e2e/scenarios.json 注册表时启用。
 *     - 总表 = 场景覆盖矩阵：场景 × 操作类型，含前置状态/分支/能力矩阵行/测试人/轮次/通过状态。
 *       前置状态驱动分支——同一操作在不同前置状态下期望不同（如「仅退款审核」：
 *       发货单未审核→自动同意，已审核→拒绝）。矩阵让「哪个场景覆盖哪类操作的哪个分支」一眼可见。
 *     - 分表 = 每场景步骤明细：组(A-1/A-2)→子步骤(A1.1/A2.1)，含操作岗位/系统/期望结果/实际结果/是否通过/证据。
 *       期望来自注册表（测试脚本），实际来自 Playwright 运行结果——期望vs实际对照。
 *  2. 平铺模式（无注册表时）：一行一条用例，列 用例/模式/状态/耗时/能力行/四态/角色/页面/证据。
 *
 * 注册表与 Playwright 的关联：用例注解 { type:'scenario', description:'S-01' } 指向注册表场景 id。
 * 步骤实际结果按 test.step 标题匹配子步骤 seq/do；匹配不到用场景级状态。
 *
 * 用法：
 *   bun run e2e:coverage                       # 自动找 e2e/scenarios.json
 *   node e2e/coverage.mjs --results <json> --scenarios <scenarios.json> --out <目录>
 *
 * 输出 Markdown + 自包含 HTML 到 e2e-report/（在 outputDir 之外，免被下次运行清空）。
 * 这是报告不是门禁：退出码恒 0（门禁是测试运行本身，E6-11 串跑全绿）。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve, basename } from "node:path";

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const resultsPath = resolve(arg("results", join(process.cwd(), ".e2e-artifacts", "results.json")));
const outDir = resolve(arg("out", join(process.cwd(), "e2e-report")));
const scenariosArg = arg("scenarios", join(process.cwd(), "e2e", "scenarios.json"));

if (!existsSync(resultsPath)) {
  console.error(`[coverage] 找不到 JSON 报告：${resultsPath}\n先跑 bun run test:e2e 或 test:e2e:headed（config 已内置 json reporter）。`);
  process.exit(2);
}
const report = JSON.parse(readFileSync(resultsPath, "utf8"));

// ── 收集 Playwright 平铺结果 ──────────────────────────────────
const flat = [];
function walk(suite, trail) {
  const title = suite.title || "";
  const nextTrail = title ? [...trail, title] : trail;
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const ann = {};
      for (const a of t.annotations || []) if (a.type) ann[a.type] = a.description || "";
      const last = (t.results || [])[t.results.length - 1] || {};
      const shots = (last.attachments || []).filter((a) => a.contentType?.startsWith("image/")).map((a) => a.path || a.name);
      const steps = (last.steps || []).map((s) => ({ title: s.title, status: s.error ? "failed" : "passed", duration: s.duration }));
      flat.push({
        name: [...nextTrail, spec.title].filter(Boolean).join(" › "),
        file: suite.file || spec.file || "", project: t.projectName || "",
        status: last.status || "unknown", duration: last.duration ?? 0,
        ann, shots, steps,
      });
    }
  }
  for (const child of suite.suites || []) walk(child, nextTrail);
}
for (const s of report.suites || []) walk(s, []);

const STATUS = { passed: "✅ 通过", failed: "❌ 失败", timedOut: "⏱️ 超时", skipped: "⏭️ 跳过", interrupted: "⛔ 中断", unknown: "❓ 未知" };
const mode = (p) => (/headed/.test(p) ? "有头" : "无头");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mdEsc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

// ── 加载注册表（总分模式）──────────────────────────────────────
let registry = null;
if (existsSync(scenariosArg)) {
  try { registry = JSON.parse(readFileSync(scenariosArg, "utf8")); } catch (e) { console.error(`[coverage] 注册表解析失败：${e.message}`); }
}
const scenarios = registry?.scenarios || [];
const masterDetail = scenarios.length > 0;

// 场景 id → Playwright 结果（按 scenario 注解匹配）
const byScenario = new Map();
for (const f of flat) if (f.ann.scenario) byScenario.set(f.ann.scenario, f);

// 步骤实际结果：按 seq/do 匹配 test.step
function stepActual(sc, step) {
  const f = byScenario.get(sc.id);
  if (!f) return { status: "unknown", note: "未找到对应用例" };
  const hit = f.steps.find((s) => (step.seq && s.title.startsWith(step.seq)) || s.title.includes(step.do));
  if (hit) return { status: hit.status, note: "" };
  return { status: f.status, note: "场景级" };
}

const counts = { passed: 0, failed: 0, skipped: 0, other: 0 };
for (const r of flat) {
  if (r.status === "passed") counts.passed++;
  else if (r.status === "failed" || r.status === "timedOut") counts.failed++;
  else if (r.status === "skipped") counts.skipped++;
  else counts.other++;
}
const total = flat.length;
const rate = total ? Math.round((counts.passed / total) * 100) : 0;

// 操作类型列（总表矩阵的列）：注册表 opTypes 或从场景 op 收集
const opTypes = registry?.opTypes || [...new Set(scenarios.map((s) => s.op).filter(Boolean))];

// ── Markdown ──────────────────────────────────────────────
const md = [];
md.push("# E2E 测试覆盖表（总分结构）");
md.push("");
md.push(`> 共 ${total} 条用例 · 通过 ${counts.passed} / 失败 ${counts.failed} / 跳过 ${counts.skipped} · 通过率 ${rate}%`);
md.push("");

if (masterDetail) {
  // 总表：场景覆盖矩阵
  md.push("## 总表 · 场景覆盖矩阵");
  md.push("");
  md.push("> 行=场景（含前置状态），列=操作类型；✓=该场景覆盖此操作且通过，✗=覆盖但失败，空=未覆盖。前置状态驱动分支走向。");
  md.push("");
  if (opTypes.length) {
    md.push(`| 场景 | 前置状态 | ${opTypes.map(mdEsc).join(" | ")} | 分支 | 状态 |`);
    md.push(`| --- | --- | ${opTypes.map(() => "---").join(" | ")} | --- | --- |`);
    for (const sc of scenarios) {
      const f = byScenario.get(sc.id);
      const st = f ? (STATUS[f.status] || f.status) : "⚪ 未执行";
      const cells = opTypes.map((op) => (sc.op === op ? (f?.status === "passed" ? "✓" : f ? "✗" : "○") : ""));
      md.push(`| ${mdEsc(sc.id)} ${mdEsc(sc.name)} | ${mdEsc(sc.precondition || "—")} | ${cells.join(" | ")} | ${mdEsc(sc.branch || "—")} | ${st} |`);
    }
    md.push("");
  }
  // 总表：场景注册明细
  md.push("### 场景注册明细");
  md.push("");
  md.push("| 编号 | 场景描述 | 前置状态 | 操作类型 | 分支 | 能力矩阵行 | 正向编号 | 测试人 | 轮次 | 状态 |");
  md.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const sc of scenarios) {
    const f = byScenario.get(sc.id);
    const st = f ? (STATUS[f.status] || f.status) : "⚪ 未执行";
    md.push(`| ${mdEsc(sc.id)} | ${mdEsc(sc.name)} | ${mdEsc(sc.precondition || "—")} | ${mdEsc(sc.op || "—")} | ${mdEsc(sc.branch || "—")} | ${mdEsc(sc.cap || "—")} | ${mdEsc(sc.forwardRef || "—")} | ${mdEsc(sc.tester || "—")} | ${mdEsc(sc.rounds ?? "—")} | ${st} |`);
  }
  md.push("");
  // 分表：每场景步骤明细
  md.push("## 分表 · 场景步骤明细（期望 vs 实际）");
  md.push("");
  for (const sc of scenarios) {
    const f = byScenario.get(sc.id);
    md.push(`### ${sc.id} · ${sc.name}`);
    md.push("");
    md.push(`前置状态：${sc.precondition || "—"} · 操作：${sc.op || "—"} · 分支：${sc.branch || "—"} · 角色：${sc.role || "—"} · 能力行：${sc.cap || "—"}`);
    md.push("");
    md.push("| 顺序号 | 业务步骤 | 操作岗位 | 系统 | 期望结果 | 实际结果 | 是否通过 | 证据 |");
    md.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
    const groups = sc.groups || [{ seq: "", title: "", steps: sc.steps || [] }];
    for (const g of groups) {
      if (g.title) md.push(`| **${mdEsc(g.seq)}** | **${mdEsc(g.title)}${g.process ? "【" + mdEsc(g.process) + "】" : ""}** | | | | | | |`);
      for (const step of g.steps || []) {
        const act = stepActual(sc, step);
        const pass = act.status === "passed" ? "✅" : act.status === "failed" || act.status === "timedOut" ? "❌" : act.status === "skipped" ? "⏭️" : "⚪";
        const actualTxt = act.status === "passed" ? (step.expect || "成功") : act.status === "unknown" ? "未执行" : `失败${act.note ? "（" + act.note + "）" : ""}`;
        const ev = f?.shots?.length ? f.shots.map((s) => basename(s)).join(", ") : (step.doc || "—");
        md.push(`| ${mdEsc(step.seq || "")} | ${mdEsc(step.do)} | ${mdEsc(step.role || sc.role || "—")} | ${mdEsc(step.system || "—")} | ${mdEsc(step.expect || "—")} | ${mdEsc(actualTxt)} | ${pass} | ${mdEsc(ev)} |`);
      }
    }
    md.push("");
  }
}

// 平铺用例表（始终附在最后，总分模式下作为执行明细附录）
md.push(masterDetail ? "## 附录 · 用例执行明细（平铺）" : "## 用例覆盖表");
md.push("");
md.push("| # | 用例 | 文件 | 模式 | 状态 | 耗时(ms) | 能力矩阵行 | 四态 | 角色 | 页面 | 证据 |");
md.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
flat.forEach((r, i) => {
  md.push(`| ${i + 1} | ${mdEsc(r.name)} | ${basename(r.file)} | ${mode(r.project)} | ${STATUS[r.status] || r.status} | ${r.duration} | ${mdEsc(r.ann.cap || "—")} | ${mdEsc(r.ann.state || "—")} | ${mdEsc(r.ann.role || "—")} | ${mdEsc(r.ann.page || "—")} | ${r.shots.length ? r.shots.map((s) => basename(s)).join(", ") : "—"} |`);
});
md.push("");
md.push("## 汇总");
md.push("");
md.push(`- 用例总数：${total}（通过 ${counts.passed} / 失败 ${counts.failed} / 跳过 ${counts.skipped} / 其他 ${counts.other}）· 通过率 ${rate}%`);
if (masterDetail) {
  const executed = scenarios.filter((s) => byScenario.has(s.id)).length;
  md.push(`- 注册场景：${scenarios.length} · 已执行 ${executed} · 未执行 ${scenarios.length - executed}`);
  const states = ["空", "中间", "完整", "异常"];
  const sc = Object.fromEntries(states.map((s) => [s, flat.filter((r) => (r.ann.state || "").includes(s)).length]));
  md.push(`- 四态覆盖：空 ${sc["空"]} · 中间 ${sc["中间"]} · 完整 ${sc["完整"]} · 异常 ${sc["异常"]}`);
}
md.push("");
md.push("> 数据可复跑：每次运行前 e2e/reset-db.mjs 重置隔离库，整条套件从同一份干净种子起步。");
const mdText = md.join("\n");

// ── HTML（自包含）──────────────────────────────────────────
const badge = (st) => {
  const color = st === "passed" ? "#22c55e" : st === "failed" || st === "timedOut" ? "#ef4444" : st === "skipped" ? "#9ca3af" : "#f59e0b";
  return `<span style="color:${color};font-weight:600">${esc(STATUS[st] || st)}</span>`;
};
let htmlBody = "";
if (masterDetail) {
  // 总表矩阵
  if (opTypes.length) {
    htmlBody += `<h2>总表 · 场景覆盖矩阵</h2><p class="note">行=场景（含前置状态），列=操作类型；✓覆盖且通过 ✗覆盖但失败 ○未执行。前置状态驱动分支。</p>`;
    htmlBody += `<table><thead><tr><th>场景</th><th>前置状态</th>${opTypes.map((o) => `<th>${esc(o)}</th>`).join("")}<th>分支</th><th>状态</th></tr></thead><tbody>`;
    for (const sc of scenarios) {
      const f = byScenario.get(sc.id);
      const cells = opTypes.map((op) => sc.op === op ? (f?.status === "passed" ? "✓" : f ? "✗" : "○") : "");
      htmlBody += `<tr><td>${esc(sc.id)} ${esc(sc.name)}</td><td>${esc(sc.precondition || "—")}</td>${cells.map((c) => `<td style="text-align:center">${c}</td>`).join("")}<td>${esc(sc.branch || "—")}</td><td>${f ? badge(f.status) : "⚪ 未执行"}</td></tr>`;
    }
    htmlBody += `</tbody></table>`;
  }
  // 分表
  htmlBody += `<h2>分表 · 场景步骤明细（期望 vs 实际）</h2>`;
  for (const sc of scenarios) {
    const f = byScenario.get(sc.id);
    htmlBody += `<h3>${esc(sc.id)} · ${esc(sc.name)} ${f ? badge(f.status) : "⚪ 未执行"}</h3>`;
    htmlBody += `<p class="note">前置状态：${esc(sc.precondition || "—")} · 操作：${esc(sc.op || "—")} · 分支：${esc(sc.branch || "—")} · 角色：${esc(sc.role || "—")} · 能力行：${esc(sc.cap || "—")}</p>`;
    htmlBody += `<table><thead><tr><th>顺序号</th><th>业务步骤</th><th>操作岗位</th><th>系统</th><th>期望结果</th><th>实际结果</th><th>通过</th><th>证据</th></tr></thead><tbody>`;
    const groups = sc.groups || [{ seq: "", title: "", steps: sc.steps || [] }];
    for (const g of groups) {
      if (g.title) htmlBody += `<tr><td colspan="8" style="background:#1f1f22;font-weight:600">${esc(g.seq)} ${esc(g.title)}${g.process ? "【" + esc(g.process) + "】" : ""}</td></tr>`;
      for (const step of g.steps || []) {
        const act = stepActual(sc, step);
        const pass = act.status === "passed" ? "✅" : act.status === "failed" || act.status === "timedOut" ? "❌" : act.status === "skipped" ? "⏭️" : "⚪";
        const actualTxt = act.status === "passed" ? (step.expect || "成功") : act.status === "unknown" ? "未执行" : "失败";
        const ev = f?.shots?.length ? f.shots.map((s) => basename(s)).join(", ") : (step.doc || "—");
        htmlBody += `<tr><td class="mono">${esc(step.seq || "")}</td><td>${esc(step.do)}</td><td>${esc(step.role || sc.role || "—")}</td><td>${esc(step.system || "—")}</td><td>${esc(step.expect || "—")}</td><td>${esc(actualTxt)}</td><td>${pass}</td><td class="mono">${esc(ev)}</td></tr>`;
      }
    }
    htmlBody += `</tbody></table>`;
  }
}
// 平铺附录
htmlBody += `<h2>${masterDetail ? "附录 · " : ""}用例执行明细</h2>`;
htmlBody += `<table><thead><tr><th>#</th><th>用例</th><th>文件</th><th>模式</th><th>状态</th><th>耗时(ms)</th><th>能力行</th><th>四态</th><th>角色</th><th>页面</th><th>证据</th></tr></thead><tbody>`;
flat.forEach((r, i) => {
  htmlBody += `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td class="mono">${esc(basename(r.file))}</td><td>${mode(r.project)}</td><td>${badge(r.status)}</td><td>${r.duration}</td><td class="mono">${esc(r.ann.cap || "—")}</td><td>${esc(r.ann.state || "—")}</td><td>${esc(r.ann.role || "—")}</td><td class="mono">${esc(r.ann.page || "—")}</td><td class="mono">${r.shots.length ? r.shots.map((s) => esc(basename(s))).join("<br>") : "—"}</td></tr>`;
});
htmlBody += `</tbody></table>`;

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>E2E 测试覆盖表（总分结构）</title>
<style>
  body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#0e0e11;color:#e4e1e6;margin:0;padding:24px}
  h1{font-size:22px;margin:0 0 4px} h2{font-size:17px;margin:22px 0 8px;border-left:3px solid #22c55e;padding-left:8px} h3{font-size:14px;margin:16px 0 6px}
  .sub{color:#9ca3af;font-size:13px;margin-bottom:16px}
  .cards{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px}
  .card{background:#1b1b1e;border:1px solid #2a2a2d;border-radius:12px;padding:12px 18px;min-width:90px}
  .card .n{font-size:24px;font-weight:700} .card .l{font-size:12px;color:#9ca3af}
  table{border-collapse:collapse;width:100%;font-size:13px;margin-bottom:12px}
  th,td{border:1px solid #2a2a2d;padding:6px 9px;text-align:left;vertical-align:top}
  th{background:#1f1f22;color:#bccbb9;font-weight:600}
  tr:nth-child(even) td{background:#161619}
  .note{color:#9ca3af;font-size:12px;margin:6px 0;line-height:1.6}
  .mono{font-family:Consolas,monospace;font-size:12px}
</style></head><body>
<h1>E2E 测试覆盖表（总分结构）</h1>
<div class="sub">参考人工测试脚本总分结构 · 共 ${total} 条用例 · 通过率 ${rate}%${masterDetail ? ` · 注册场景 ${scenarios.length}` : ""}</div>
<div class="cards">
  <div class="card"><div class="n">${total}</div><div class="l">用例总数</div></div>
  <div class="card"><div class="n" style="color:#22c55e">${counts.passed}</div><div class="l">通过</div></div>
  <div class="card"><div class="n" style="color:#ef4444">${counts.failed}</div><div class="l">失败</div></div>
  <div class="card"><div class="n" style="color:#9ca3af">${counts.skipped}</div><div class="l">跳过</div></div>
  <div class="card"><div class="n">${rate}%</div><div class="l">通过率</div></div>
</div>
${htmlBody}
<div class="note">数据可复跑：每次运行前 e2e/reset-db.mjs 重置隔离库（.e2e-artifacts/db），整条套件从同一份干净种子起步。<br>期望结果来自场景注册表（测试脚本），实际结果来自 Playwright 运行——期望vs实际对照。</div>
</body></html>`;

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "e2e-coverage.md"), mdText, "utf8");
writeFileSync(join(outDir, "e2e-coverage.html"), html, "utf8");
console.log(`[coverage] ${masterDetail ? "总分模式" : "平铺模式"} · ${total} 条用例 · 通过 ${counts.passed}/失败 ${counts.failed}/跳过 ${counts.skipped} · 通过率 ${rate}%`);
if (masterDetail) console.log(`[coverage] 注册场景 ${scenarios.length} · 已执行 ${scenarios.filter((s) => byScenario.has(s.id)).length} · 操作类型列 ${opTypes.length}`);
console.log(`[coverage] Markdown：${join(outDir, "e2e-coverage.md")}`);
console.log(`[coverage] HTML：${join(outDir, "e2e-coverage.html")}`);
