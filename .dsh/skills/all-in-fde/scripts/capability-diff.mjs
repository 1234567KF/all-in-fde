#!/usr/bin/env node
/**
 * capability-diff.mjs — E2.6 能力矩阵双向差集（复盘③ R21 / 复盘④ R29）。
 *
 * 用法：
 *   node scripts/capability-diff.mjs --matrix .fde/spec/capability-<module>.md \
 *     --module <module> --by <确认人> [--out .fde/evidence] [--inventory <盘点文件>]
 *
 * 判什么：
 *   E2.6-1 清单完整可追溯：六要素齐全、来源能指到 PRD/指南/S16；反向操作有覆盖或显式不适用声明。
 *   E2.6-2 双向差集空：正向=每行「已实现」的实现锚点真实存在（文件/测试名/路由可 grep 到）；
 *          反向=第 3 节「实现盘点核对」有差集结论与核对人（实现有清单无 → 补清单或删功能）。
 *   E2.6-3 关系矩阵落地：第 2 节每行实现载体非空且核对=已核对（或声明「本模块无跨实体关系」）。
 *
 * 证据：evidence/E2.6-capability-<module>.json（gate=E2.6, target=<module>）。
 *   PASS 必须带 --by（人确认清单完整性——清单本身是自证闭环的突破口，必须人审）。
 *   脚本只核对机械可判部分；「清单是否穷尽了业务常识」由人签负责。
 *
 * 退出码：0=PASS；1=FAIL（差集非空/锚点不存在/缺人签）；2=参数错误。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const matrixPath = arg('matrix');
const module = arg('module');
const by = arg('by');
const outDir = resolve(arg('out', join(process.cwd(), '.fde', 'evidence')));
const inventory = arg('inventory');

if (!matrixPath || !module) {
  console.error('用法：node scripts/capability-diff.mjs --matrix <能力矩阵.md> --module <module> --by <确认人> [--out 目录] [--inventory 盘点文件]');
  process.exit(2);
}
if (!existsSync(matrixPath)) { console.error(`矩阵文件不存在：${matrixPath}`); process.exit(2); }

const text = readFileSync(matrixPath, 'utf8');
const lines = text.split('\n');

/** 取某一节下的表格行（| 开头，跳过分隔行与表头） */
function tableRows(sectionRe) {
  const rows = [];
  let inSec = false, headerSeen = false;
  for (const l of lines) {
    if (/^##\s/.test(l)) { inSec = sectionRe.test(l); headerSeen = false; continue; }
    if (!inSec || !l.trim().startsWith('|')) continue;
    const cells = l.split('|').slice(1, -1).map((c) => c.trim());
    if (/^[-\s:]+$/.test(cells.join(''))) continue;
    if (!headerSeen) { headerSeen = true; continue; } // 第一行是表头
    rows.push(cells);
  }
  return rows;
}

const capRows = tableRows(/能力清单/);
const relRows = tableRows(/关系矩阵/);
const errors = [];
const notes = [];

// ── E2.6-1 清单完整可追溯 ─────────────────────────────────────
if (capRows.length === 0) errors.push('能力清单为空：没有清单就没有参照系');
const REVERSE = /拒绝|驳回|撤回|停用|启用|改密|重置|沿用|扩项|撤销|终止/;
let reverseCount = 0;
for (const r of capRows) {
  const [id, role, page, op, pre, post, source] = r;
  if (!id || !role || !page || !op || !pre || !post) errors.push(`行 ${id || '(无ID)'}：六要素不全（角色/页面/操作/前置/结果）`);
  if (!source || !/PRD|指南|S16|S0/i.test(source)) errors.push(`行 ${id || '?'}：来源缺失或指不到 PRD/指南/S16——写不出来源=发明需求`);
  if (op && REVERSE.test(op)) reverseCount++;
}
const hasNaDecl = /不适用/.test(text) && /S16/.test(text);
if (reverseCount === 0 && !hasNaDecl) {
  errors.push('清单没有任何反向操作（拒绝/驳回/停用/改密/重置/沿用…），也没有 S16 不适用声明——主路径之外的反向路径是漏项重灾区');
}

// ── E2.6-2 正向差集：已实现行的锚点必须真实存在 ────────────────
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.fde-tmp', '.e2e-artifacts', 'coverage', '.next', 'build']);
const matrixAbs = resolve(matrixPath);
const codeFiles = [];
(function walk(dir, depth) {
  if (depth > 6 || codeFiles.length > 6000) return;
  let es; try { es = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of es) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(join(dir, e.name), depth + 1); }
    // 只搜代码文件：锚点是测试名/路由/动作，住在代码里。
    // 不搜 .md——矩阵自身就写着锚点文本，搜 md 会让任何锚点都「存在」（假绿）。
    else if (/\.(ts|tsx|js|jsx|mjs|py|sql)$/.test(e.name)) {
      const full = join(dir, e.name);
      if (resolve(full) !== matrixAbs) codeFiles.push(full);
    }
  }
})(process.cwd(), 0);

let anchorCache = null;
function anchorExists(anchor) {
  if (!anchor) return false;
  const a = anchor.replace(/^(test|测试|route|路由|file|文件)[:：]\s*/i, '').trim();
  // 文件路径（可带 #锚点）
  const filePath = a.split('#')[0];
  if (existsSync(resolve(process.cwd(), filePath)) && /\.[a-z]+$/i.test(filePath)) return true;
  // 测试名 / 路由 / 动作名：全文 grep（惰性建缓存）
  if (!anchorCache) {
    anchorCache = [];
    for (const f of codeFiles) {
      try { if (statSync(f).size < 512 * 1024) anchorCache.push(readFileSync(f, 'utf8')); } catch {}
    }
  }
  const needle = a.replace(/^`|`$/g, '');
  return anchorCache.some((t) => t.includes(needle));
}

let pending = 0, unverified = 0, implemented = 0;
for (const r of capRows) {
  const [id, , , , , , , anchor, verdict] = r;
  const v = (verdict || '').trim();
  if (/待实现/.test(v)) { pending++; errors.push(`行 ${id}：结论=待实现（清单有、实现无 = 漏项）`); continue; }
  if (/豁免/.test(v)) {
    if (!/理由|原因/.test(v) && !/[\u4e00-\u9fa5]{4,}/.test(v.replace('豁免', ''))) errors.push(`行 ${id}：豁免必须带理由`);
    notes.push(`行 ${id} 豁免：${v}`);
    continue;
  }
  if (/已实现/.test(v)) {
    implemented++;
    if (!anchorExists(anchor)) { unverified++; errors.push(`行 ${id}：结论=已实现但锚点「${anchor || '(空)'}」在代码里找不到`); }
  } else {
    errors.push(`行 ${id}：结论非法（${v || '空'}），应为 待实现/已实现/豁免(理由)`);
  }
}

// 反向差集：第 3 节人工核对结论
const sec3 = (text.split(/^##\s.*实现盘点/m)[1] || '').split(/^##\s/m)[0];
const hasDiffVerdict = /差集结论[：:]\s*\S/.test(sec3) && !/差集结论[：:]\s*（空/.test(sec3.replace(/（空\s*\/[^）]*）/, ''));
const hasReviewer = /核对人[^\n]{0,8}[：:]\s*\S/.test(sec3);
if (!hasReviewer) errors.push('第 3 节缺核对人：反向差集（实现有、清单无）必须有人盘点并署名');
if (!/差集结论/.test(sec3)) errors.push('第 3 节缺差集结论：实现盘点与清单的反向差集未核对');
if (inventory && !existsSync(inventory)) errors.push(`--inventory 指定的盘点文件不存在：${inventory}`);

// ── E2.6-3 关系矩阵落地 ───────────────────────────────────────
const noRelDecl = /无跨实体关系|本模块无.*关系/.test(text);
if (relRows.length === 0 && !noRelDecl) {
  errors.push('关系矩阵为空且无「本模块无跨实体关系」声明——每个实体必须回答和谁有关系、几对几');
}
for (const r of relRows) {
  const [a, b, rel, carrier, check] = r;
  if (!carrier) errors.push(`关系 ${a}↔${b}：实现载体为空（两个实体各存各的 = 模型缺失）`);
  if (!/已核对/.test(check || '')) errors.push(`关系 ${a}↔${b}：核对=${check || '空'}，须为「已核对」`);
}

// ── 人签 ─────────────────────────────────────────────────────
if (!by) errors.push('缺 --by 确认人：清单完整性必须人审（自证闭环的突破口），脚本不许自封');

const mode = errors.length === 0 ? 'PASS' : 'FAIL';
const now = new Date().toISOString();
const cmd = `node scripts/capability-diff.mjs --matrix ${matrixPath} --module ${module}${by ? ` --by ${by}` : ''}`;
const evidence = {
  schema: 'fde.evidence/v1',
  gate: 'E2.6',
  target: module,
  revision: 1,
  supersedes: null,
  mode,
  by: { kind: 'script', id: 'capability-diff.mjs' },
  started_at: now,
  finished_at: now,
  cmd,
  exit: mode === 'PASS' ? 0 : 1,
  artifact: [matrixPath, ...(inventory ? [inventory] : [])],
  summary: `能力 ${capRows.length} 条（已实现 ${implemented} / 待实现 ${pending} / 锚点缺失 ${unverified}），关系 ${relRows.length} 行；${mode === 'PASS' ? '双向差集空' : errors.length + ' 处问题'}`,
  items: [
    { id: 'E2.6-1', mode: errors.some((e) => /六要素|来源|反向操作|清单为空/.test(e)) ? 'FAIL' : 'PASS', observed: `清单 ${capRows.length} 行，反向操作 ${reverseCount} 行${hasNaDecl ? '，含 S16 不适用声明' : ''}`, evidence: [matrixPath] },
    { id: 'E2.6-2', mode: errors.some((e) => /待实现|锚点|结论非法|豁免|核对人|差集结论|盘点文件/.test(e)) ? 'FAIL' : 'PASS', observed: `正向：已实现 ${implemented} 行锚点核对；反向：第 3 节盘点结论${hasReviewer ? '有核对人' : '缺核对人'}`, evidence: [matrixPath, ...(inventory ? [inventory] : [])] },
    { id: 'E2.6-3', mode: errors.some((e) => /关系|载体/.test(e)) ? 'FAIL' : 'PASS', observed: noRelDecl ? '声明本模块无跨实体关系' : `关系 ${relRows.length} 行逐行核对实现载体`, evidence: [matrixPath] },
  ],
  signature: by ? { by, choice: mode === 'PASS' ? '确认清单完整、差集为空' : '差集非空，退回', at: now } : null,
};

mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, `E2.6-capability-${module}.json`);
writeFileSync(outFile, JSON.stringify(evidence, null, 2), 'utf8');

for (const e of errors) console.error(`FAIL  ${e}`);
for (const n of notes) console.log(`NOTE  ${n}`);
console.log(`${mode}：${evidence.summary}`);
console.log(`证据：${outFile}`);
process.exit(mode === 'PASS' ? 0 : 1);
