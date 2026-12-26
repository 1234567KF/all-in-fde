#!/usr/bin/env node
/**
 * harness-check.mjs — 独立验收 harness 清单校验与基线封装（P0）
 *
 * 用法：
 *   node scripts/harness-check.mjs [--harness harness] [--project 项目根]
 *        [--matrix 能力矩阵文件或目录] [--report 报告.md] [--json 报告.json]
 *   node scripts/harness-check.mjs --harness harness --seal <lane-id> --by "<批准人>" --reason "<为什么改>"
 *
 * 做什么：
 *   - 校验 harness/manifest.json 的必填字段、唯一 id、能力矩阵 CAP-ID、测试文件存在；
 *   - 校验 active lane 已封装（baseline.sha256）且基线哈希匹配（防旧测试/期望被静默修改）；
 *   - --seal 由人批准后写入/更新 baseline；已有基线且哈希变化时必须给 --reason，旧值归档到 changes[]。
 *
 * 不做什么：不执行测试、不判断测试是否真的通过。P0 只做静态清单与哈希；实际运行按 manifest.run / E2E 命令。
 *
 * 退出码：0 = 校验通过（或 seal 成功）；1 = 有失败（字段缺失、未封装、哈希不符、能力引用找不到等）；
 *         2 = 参数/文件错误。
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync, realpathSync } from 'node:fs';
import { resolve, join, dirname, isAbsolute, relative } from 'node:path';
import { createHash } from 'node:crypto';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const has = (k) => argv.includes(`--${k}`);
const today = () => new Date().toISOString().slice(0, 10);
const nowIso = () => new Date().toISOString();

if (has('help') || argv.length === 0) {
  console.log([
    '用法：node scripts/harness-check.mjs [--harness harness] [--project 项目根]',
    '       [--matrix 能力矩阵文件或目录] [--report 报告.md] [--json 报告.json]',
    '       node scripts/harness-check.mjs --harness harness --seal <lane-id> --by "<批准人>" --reason "<为什么改>"',
    '',
    '退出码：0 校验通过/封装成功；1 有失败；2 参数或文件错误。',
  ].join('\n'));
  process.exit(argv.length === 0 ? 2 : 0);
}

const _cwd = process.cwd();
const _projectArg = arg('project');
const _harnessArg = arg('harness');
const harnessDir = resolve(_harnessArg ?? (_projectArg ? join(resolve(_projectArg), 'harness') : join(_cwd, 'harness')));
const projectRoot = resolve(_projectArg ?? dirname(harnessDir));
const manifestPath = join(harnessDir, 'manifest.json');
const sealId = arg('seal');
const by = arg('by');
const reason = arg('reason');
const reportPath = arg('report');
const jsonPath = arg('json');

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

if (!existsSync(manifestPath)) fail(`找不到 harness 清单：${manifestPath}（先用 --harness 指向 harness 目录，或建 manifest.json）`, 2);
let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch (e) {
  fail(`manifest.json 不是合法 JSON：${e.message}`, 1);
}

// ---------- canonical hash ----------
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const norm = (s) => String(s ?? '').replace(/\r\n/g, '\n');
const stable = (v) => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
};
const normExpected = (e) => Array.isArray(e) ? e.map((x) => String(x).trim()) : [String(e ?? '').trim()];
function laneLock(lane) {
  return {
    id: lane.id, name: lane.name, capability_ref: lane.capability_ref,
    spec_ref: lane.spec_ref ?? null, test: lane.test, case: lane.case ?? null,
    expected: normExpected(lane.expected), run: lane.run ?? null,
  };
}
function testFilePath(lane) {
  const p = resolve(projectRoot, String(lane.test));
  const rel = relative(projectRoot, p);
  return { rel, inside: !rel.startsWith('..') && !isAbsolute(rel) };
}
function laneHash(lane) {
  const tp = testFilePath(lane);
  let fileHash = null;
  if (tp.inside && existsSync(resolve(projectRoot, lane.test))) {
    fileHash = sha256(norm(readFileSync(resolve(projectRoot, lane.test), 'utf8')));
  }
  return sha256(stable({ lock: laneLock(lane), test_file_sha256: fileHash }));
}

// ---------- required fields ----------
function basicLaneErrors(lane, idx) {
  const errs = [];
  const where = lane && lane.id ? lane.id : `lanes[${idx}]`;
  if (!lane || typeof lane !== 'object') return [`${where} 不是对象`];
  for (const f of ['id', 'name', 'capability_ref', 'test', 'owner']) {
    if (typeof lane[f] !== 'string' || !lane[f].trim()) errs.push(`${where} 缺少必填字段 ${f}`);
  }
  if (!lane.expected || (Array.isArray(lane.expected) && lane.expected.filter((x) => String(x).trim()).length === 0)) {
    errs.push(`${where} 缺少 expected（必须写清楚这条流要求成立的可观察结果）`);
  }
  if (lane.test) {
    if (isAbsolute(lane.test) || lane.test.split(/[\\/]/).includes('..')) errs.push(`${where} test 必须是项目根内的相对路径：${lane.test}`);
    else if (!existsSync(resolve(projectRoot, lane.test))) errs.push(`${where} 测试文件不存在：${lane.test}`);
  }
  if (lane.status !== undefined && !['active', 'retired'].includes(lane.status)) errs.push(`${where} status 只能是 active 或 retired`);
  if (lane.id && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lane.id)) errs.push(`${where} id 建议小写 kebab-case（当前：${lane.id}）`);
  return errs;
}

// ---------- capability matrix ----------
function capabilityIds() {
  const mArg = arg('matrix');
  let files = [];
  if (mArg) {
    const p = resolve(mArg);
    if (!existsSync(p)) { console.error(`--matrix 路径不存在：${p}`); process.exit(2); }
    if (statSync(p).isDirectory()) {
      files = readdirSync(p).filter((f) => /^capability-.*\.md$/i.test(f)).map((f) => join(p, f));
    } else files = [p];
  } else {
    const dir = join(projectRoot, '.fde', 'spec');
    if (existsSync(dir) && statSync(dir).isDirectory()) {
      files = readdirSync(dir).filter((f) => /^capability-.*\.md$/i.test(f)).map((f) => join(dir, f));
    }
  }
  const ids = new Set();
  for (const f of files) {
    try {
      for (const m of readFileSync(f, 'utf8').matchAll(/\bCAP-[A-Za-z0-9][A-Za-z0-9_-]*\b/g)) ids.add(m[0]);
    } catch { /* ignore unreadable */ }
  }
  return { files, ids };
}

// ---------- seal ----------
if (sealId) {
  if (!by || !by.trim()) fail('--seal 必须带 --by "<批准人>"（由人批准，不允许匿名或 AI 自动改基线）', 2);
  if (!manifest || !Array.isArray(manifest.lanes)) fail('manifest.lanes 缺失', 1);
  const idx = manifest.lanes.findIndex((l) => l && l.id === sealId);
  if (idx < 0) fail(`找不到 lane：${sealId}`, 1);
  const lane = manifest.lanes[idx];
  const errs = basicLaneErrors(lane, idx);
  if (errs.length) fail('无法封装，先修正：\n- ' + errs.join('\n- '), 1);
  const newHash = laneHash(lane);
  const old = lane.baseline && lane.baseline.sha256 ? lane.baseline : null;
  const oldVersion = old && Number.isInteger(old.version) ? old.version : 0;
  if (old && old.sha256 === newHash) {
    console.log(`lane ${sealId} 的基线已是最新（v${old.version}），无需重封。`);
    process.exit(0);
  }
  if (old && !reason) fail(`lane ${sealId} 已有冻结基线且内容发生变化；重新封装必须由人批准并提供 --reason "<为什么改>"。不允许模型自行改绿。`, 1);
  const version = oldVersion + 1;
  lane.baseline = { version, approved_by: by.trim(), frozen_at: today(), sha256: newHash };
  if (old) {
    manifest.changes = Array.isArray(manifest.changes) ? manifest.changes : [];
    manifest.changes.push({
      id: `CH-${String(manifest.changes.length + 1).padStart(3, '0')}`,
      lane: sealId, action: 'researl', from_version: oldVersion, to_version: version,
      old_sha256: old.sha256, new_sha256: newHash,
      reason: reason.trim(), approved_by: by.trim(), approved_at: nowIso(),
    });
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`已${old ? '更新' : '封装'} lane ${sealId} 基线 v${version}（批准人：${by}${old ? '；变更理由：' + reason.trim() : ''}）`);
  console.log(`sha256=${newHash}`);
  process.exit(0);
}

// ---------- check ----------
const errors = [];
const warnings = [];
const rows = [];
if (!manifest || typeof manifest !== 'object') fail('manifest 根必须是对象', 1);
if (manifest.schema !== 'fde.harness/v1') errors.push(`schema 必须是 fde.harness/v1（当前：${manifest.schema ?? '缺失'}）`);
if (!Array.isArray(manifest.lanes) || manifest.lanes.length === 0) errors.push('lanes 必须是非空数组');
const lanes = Array.isArray(manifest.lanes) ? manifest.lanes : [];
const ids = new Map();
lanes.forEach((l, i) => {
  if (!l || typeof l !== 'object') return;
  if (l.id) {
    if (ids.has(l.id)) errors.push(`lane id 重复：${l.id}`);
    ids.set(l.id, true);
  }
  for (const e of basicLaneErrors(l, i)) errors.push(e);
});
const { files: matrixFiles, ids: capIds } = capabilityIds();
if (matrixFiles.length === 0) warnings.push('未找到能力矩阵文件（.fde/spec/capability-*.md 或 --matrix）；跳过 capability_ref 交叉核对');
else if (capIds.size === 0) warnings.push('能力矩阵文件里没有找到 CAP-… 编号；跳过 capability_ref 交叉核对');

for (let i = 0; i < lanes.length; i++) {
  const lane = lanes[i];
  if (!lane || typeof lane !== 'object') continue;
  const id = lane.id || `lanes[${i}]`;
  const status = lane.status || 'active';
  const row = { id, name: lane.name || '', capability_ref: lane.capability_ref || '', status, ok: true, messages: [] };
  const baseErrs = basicLaneErrors(lane, i);
  if (baseErrs.length) { row.ok = false; row.messages.push(...baseErrs); }
  if (capIds.size > 0 && lane.capability_ref && !capIds.has(lane.capability_ref)) {
    row.ok = false; row.messages.push(`capability_ref 不在能力矩阵中：${lane.capability_ref}`);
    errors.push(`${id} capability_ref 不在能力矩阵中：${lane.capability_ref}`);
  }
  if (status === 'active') {
    const b = lane.baseline;
    if (!b || !b.sha256 || !b.approved_by || !Number.isInteger(b.version) || b.version < 1) {
      row.ok = false; row.messages.push('尚未封装基线：需人批准后运行 --seal');
      errors.push(`${id} 尚未封装：需人批准后运行 node scripts/harness-check.mjs --harness ${relative(process.cwd(), harnessDir) || 'harness'} --seal ${id} --by "<批准人>"`);
    } else if (baseErrs.length === 0) {
      const h = laneHash(lane);
      if (h !== b.sha256) {
        row.ok = false; row.messages.push(`基线哈希不符：已被修改但未重新封装（v${b.version}）`);
        errors.push(`${id} 基线哈希不符：lane 定义、测试文件或期望被改动。如为有意变更，需人批准后运行 --seal ${id} --by "<批准人>" --reason "<为什么改>"；否则恢复原样。`);
      }
    }
  } else if (status === 'retired') {
    warnings.push(`${id} 状态 retired，不计入 active 通过统计；请确认 changes[] 有退役记录`);
  }
  rows.push(row);
}
const active = rows.filter((r) => r.status === 'active');
const passed = active.filter((r) => r.ok).length;
const ok = errors.length === 0;
const summary = { total: rows.length, active: active.length, passed, failed: active.length - passed, retired: rows.filter((r) => r.status === 'retired').length, errors: errors.length, warnings: warnings.length };

const lines = [];
lines.push('# 独立验收 harness 清单检查报告（P0 静态）');
lines.push('');
lines.push(`- 生成时间：${nowIso()}`);
lines.push(`- 项目：${manifest.project || '(未写 project)'}`);
lines.push(`- harness：${relative(process.cwd(), harnessDir) || '.'}`);
lines.push(`- 结论：**${ok ? 'PASS' : 'FAIL'}** · active lane ${summary.active} 条，通过 ${passed}，失败 ${summary.failed}，退役 ${summary.retired}`);
lines.push('');
lines.push('| 状态 | lane | 名称 | 能力 | 基线 | 说明 |');
lines.push('| --- | --- | --- | --- | --- | --- |');
for (const r of rows) {
  const b = lanes.find((l) => l && l.id === r.id)?.baseline;
  lines.push(`| ${r.ok ? (r.status === 'retired' ? 'RETIRED' : '🟢') : '🔴'} | ${r.id} | ${r.name} | ${r.capability_ref} | ${b && b.sha256 ? 'v' + b.version + ' / ' + String(b.approved_by || '') : '未封装'} | ${r.ok ? '清单与基线合法' : r.messages.join('；').replace(/\|/g, '\\|')} |`);
}
if (errors.length) {
  lines.push('');
  lines.push('## 失败详情');
  for (const e of errors) lines.push(`- ${e}`);
}
if (warnings.length) {
  lines.push('');
  lines.push('## 提醒');
  for (const w of warnings) lines.push(`- ${w}`);
}
lines.push('');
lines.push('> P0 静态检查只核对清单、能力引用与冻结哈希，**不执行测试**。真实通过仍需按 `' + (manifest.run || '项目 E2E 命令') + '` 运行测试并保存报告；红灯时先判回归/回滚，不得由模型改旧 lane 变绿。');
const text = lines.join('\n') + '\n';

if (reportPath) {
  mkdirSync(dirname(resolve(reportPath)), { recursive: true });
  writeFileSync(resolve(reportPath), text, 'utf8');
}
if (jsonPath) {
  mkdirSync(dirname(resolve(jsonPath)), { recursive: true });
  writeFileSync(resolve(jsonPath), JSON.stringify({
    schema: 'fde.harness-check/v1', generated_at: nowIso(), project: manifest.project || null,
    harness_dir: relative(process.cwd(), harnessDir) || '.', status: ok ? 'PASS' : 'FAIL', summary,
    lanes: rows, errors, warnings,
  }, null, 2) + '\n', 'utf8');
}
console.log(text);
process.exit(ok ? 0 : 1);
