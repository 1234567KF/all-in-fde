/**
 * E2E 覆盖表格生成器（用户要求「方便人工查看测试覆盖程度」）。
 *
 * 读 Playwright JSON 报告（.e2e-artifacts/results.json），渲染人工可读的覆盖表：
 *   用例 · 文件 · 模式(无头/有头) · 状态 · 耗时 · 能力矩阵行 · 四态 · 证据(截图)
 * 输出 Markdown + 自包含 HTML 到 .e2e-artifacts/，并打印汇总。
 *
 * 用法：
 *   bun run e2e:coverage            # 跑完 test:e2e / test:e2e:headed 后生成
 *   node e2e/coverage.mjs --results <results.json> --out <目录>
 *
 * 能力矩阵行/四态来自用例注解（test.info().annotations）：
 *   { type: 'cap',   description: 'CAP-E-01' }
 *   { type: 'state', description: '空|中间|完整|异常' }
 *   { type: 'role',  description: '管理员' }
 *   { type: 'page',  description: 'A-LIST' }
 * 业务场景应声明这些注解，覆盖表才能 join 到能力矩阵（E2.6）；冒烟用例无注解显示「—」。
 *
 * 这是报告不是门禁：退出码恒 0。门禁是测试运行本身（E6-11 串跑全绿）。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve, basename } from "node:path";

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const resultsPath = resolve(arg("results", join(process.cwd(), ".e2e-artifacts", "results.json")));
// 输出到 outputDir 之外：Playwright 每次运行会清空 .e2e-artifacts，覆盖表放那里会被下次运行删掉。
const outDir = resolve(arg("out", join(process.cwd(), "e2e-report")));

if (!existsSync(resultsPath)) {
  console.error(`[coverage] 找不到 JSON 报告：${resultsPath}\n先跑 bun run test:e2e 或 test:e2e:headed（config 已内置 json reporter）。`);
  process.exit(2);
}

const report = JSON.parse(readFileSync(resultsPath, "utf8"));

/** 递归收集所有 spec（describe 可嵌套） */
const rows = [];
function walk(suite, trail) {
  const title = suite.title || "";
  const nextTrail = title ? [...trail, title] : trail;
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const ann = {};
      for (const a of t.annotations || []) if (a.type) ann[a.type] = a.description || "";
      const last = (t.results || [])[t.results.length - 1] || {};
      const shots = (last.attachments || [])
        .filter((a) => a.contentType && a.contentType.startsWith("image/"))
        .map((a) => a.path || a.name);
      rows.push({
        name: [...nextTrail, spec.title].filter(Boolean).join(" › "),
        file: suite.file || spec.file || "",
        project: t.projectName || "",
        status: last.status || "unknown",
        duration: last.duration ?? 0,
        cap: ann.cap || "",
        state: ann.state || "",
        role: ann.role || "",
        page: ann.page || "",
        shots,
      });
    }
  }
  for (const child of suite.suites || []) walk(child, nextTrail);
}
for (const s of report.suites || []) walk(s, []);

const STATUS = {
  passed: "✅ 通过", failed: "❌ 失败", timedOut: "⏱️ 超时",
  skipped: "⏭️ 跳过", interrupted: "⛔ 中断", unknown: "❓ 未知",
};
const mode = (p) => (/headed/.test(p) ? "有头" : "无头");
const counts = { passed: 0, failed: 0, skipped: 0, other: 0 };
for (const r of rows) {
  if (r.status === "passed") counts.passed++;
  else if (r.status === "failed" || r.status === "timedOut") counts.failed++;
  else if (r.status === "skipped") counts.skipped++;
  else counts.other++;
}
const total = rows.length;
const rate = total ? Math.round((counts.passed / total) * 100) : 0;

// 四态覆盖汇总（仅统计声明了 state 注解的行）
const states = ["空", "中间", "完整", "异常"];
const stateCover = Object.fromEntries(states.map((s) => [s, rows.filter((r) => r.state.includes(s)).length]));
const hasStateAnn = rows.some((r) => r.state);
const hasCapAnn = rows.some((r) => r.cap);

// ── Markdown ──────────────────────────────────────────────
const md = [];
md.push("# E2E 测试覆盖表");
md.push("");
md.push(`> 生成自 Playwright JSON 报告 · 共 ${total} 条用例 · 通过 ${counts.passed} / 失败 ${counts.failed} / 跳过 ${counts.skipped} · 通过率 ${rate}%`);
md.push("");
md.push("| # | 用例 | 文件 | 模式 | 状态 | 耗时(ms) | 能力矩阵行 | 四态 | 角色 | 页面 | 证据 |");
md.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
rows.forEach((r, i) => {
  md.push(`| ${i + 1} | ${r.name} | ${basename(r.file)} | ${mode(r.project)} | ${STATUS[r.status] || r.status} | ${r.duration} | ${r.cap || "—"} | ${r.state || "—"} | ${r.role || "—"} | ${r.page || "—"} | ${r.shots.length ? r.shots.map((s) => basename(s)).join(", ") : "—"} |`);
});
md.push("");
md.push("## 汇总");
md.push("");
md.push(`- 用例总数：${total}（通过 ${counts.passed} / 失败 ${counts.failed} / 跳过 ${counts.skipped} / 其他 ${counts.other}）`);
md.push(`- 通过率：${rate}%`);
if (hasStateAnn) {
  md.push(`- 四态覆盖：空 ${stateCover["空"]} · 中间 ${stateCover["中间"]} · 完整 ${stateCover["完整"]} · 异常 ${stateCover["异常"]}`);
} else {
  md.push("- 四态覆盖：用例未声明 state 注解，无法统计（业务场景应加 `{ type: 'state', description: '空|中间|完整|异常' }`）");
}
if (!hasCapAnn) {
  md.push("- 能力矩阵关联：用例未声明 cap 注解，无法 join 到 E2.6 能力矩阵（业务场景应加 `{ type: 'cap', description: 'CAP-X-01' }`）");
}
md.push("");
md.push("> 数据可复跑：每次运行前 `e2e/reset-db.mjs` 重置隔离库（.e2e-artifacts/db），整条套件从同一份干净种子起步。");
const mdText = md.join("\n");

// ── HTML（自包含）──────────────────────────────────────────
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const badge = (st) => {
  const color = st === "passed" ? "#22c55e" : st === "failed" || st === "timedOut" ? "#ef4444" : st === "skipped" ? "#9ca3af" : "#f59e0b";
  return `<span style="color:${color};font-weight:600">${esc(STATUS[st] || st)}</span>`;
};
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>E2E 测试覆盖表</title>
<style>
  body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#0e0e11;color:#e4e1e6;margin:0;padding:24px}
  h1{font-size:22px;margin:0 0 4px} .sub{color:#9ca3af;font-size:13px;margin-bottom:16px}
  .cards{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px}
  .card{background:#1b1b1e;border:1px solid #2a2a2d;border-radius:12px;padding:12px 18px;min-width:90px}
  .card .n{font-size:24px;font-weight:700} .card .l{font-size:12px;color:#9ca3af}
  table{border-collapse:collapse;width:100%;font-size:13px}
  th,td{border:1px solid #2a2a2d;padding:7px 9px;text-align:left;vertical-align:top}
  th{background:#1f1f22;color:#bccbb9;font-weight:600;position:sticky;top:0}
  tr:nth-child(even) td{background:#161619}
  .note{color:#9ca3af;font-size:12px;margin-top:14px;line-height:1.6}
  .mono{font-family:Consolas,monospace;font-size:12px}
</style></head><body>
<h1>E2E 测试覆盖表</h1>
<div class="sub">生成自 Playwright JSON 报告 · 共 ${total} 条用例 · 通过率 ${rate}%</div>
<div class="cards">
  <div class="card"><div class="n">${total}</div><div class="l">用例总数</div></div>
  <div class="card"><div class="n" style="color:#22c55e">${counts.passed}</div><div class="l">通过</div></div>
  <div class="card"><div class="n" style="color:#ef4444">${counts.failed}</div><div class="l">失败</div></div>
  <div class="card"><div class="n" style="color:#9ca3af">${counts.skipped}</div><div class="l">跳过</div></div>
  <div class="card"><div class="n">${rate}%</div><div class="l">通过率</div></div>
</div>
<table><thead><tr>
<th>#</th><th>用例</th><th>文件</th><th>模式</th><th>状态</th><th>耗时(ms)</th><th>能力矩阵行</th><th>四态</th><th>角色</th><th>页面</th><th>证据</th>
</tr></thead><tbody>
${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td class="mono">${esc(basename(r.file))}</td><td>${mode(r.project)}</td><td>${badge(r.status)}</td><td>${r.duration}</td><td class="mono">${esc(r.cap || "—")}</td><td>${esc(r.state || "—")}</td><td>${esc(r.role || "—")}</td><td class="mono">${esc(r.page || "—")}</td><td class="mono">${r.shots.length ? r.shots.map((s) => esc(basename(s))).join("<br>") : "—"}</td></tr>`).join("\n")}
</tbody></table>
<div class="note">
${hasStateAnn ? `四态覆盖：空 ${stateCover["空"]} · 中间 ${stateCover["中间"]} · 完整 ${stateCover["完整"]} · 异常 ${stateCover["异常"]}<br>` : "四态覆盖：用例未声明 state 注解，业务场景应加注解后统计。<br>"}
${hasCapAnn ? "" : "能力矩阵关联：用例未声明 cap 注解，无法 join 到 E2.6 能力矩阵。<br>"}
数据可复跑：每次运行前 e2e/reset-db.mjs 重置隔离库（.e2e-artifacts/db），整条套件从同一份干净种子起步。
</div>
</body></html>`;

mkdirSync(outDir, { recursive: true });
const mdOut = join(outDir, "e2e-coverage.md");
const htmlOut = join(outDir, "e2e-coverage.html");
writeFileSync(mdOut, mdText, "utf8");
writeFileSync(htmlOut, html, "utf8");

console.log(`[coverage] ${total} 条用例 · 通过 ${counts.passed} / 失败 ${counts.failed} / 跳过 ${counts.skipped} · 通过率 ${rate}%`);
if (hasStateAnn) console.log(`[coverage] 四态：空 ${stateCover["空"]} / 中间 ${stateCover["中间"]} / 完整 ${stateCover["完整"]} / 异常 ${stateCover["异常"]}`);
console.log(`[coverage] Markdown：${mdOut}`);
console.log(`[coverage] HTML：${htmlOut}`);
