#!/usr/bin/env node
/**
 * harness-check.mjs 的最小回归测试（只用 Node 标准库）。
 * 运行：node tests/harness-check.test.mjs
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const script = resolve(here, '..', 'scripts', 'harness-check.mjs');
const base = mkdtempSync(join(tmpdir(), 'fde-harness-check-'));
const project = join(base, 'demo');
const harness = join(project, 'harness');
mkdirSync(join(project, '.fde', 'spec'), { recursive: true });
mkdirSync(join(project, 'e2e'), { recursive: true });
mkdirSync(harness, { recursive: true });

let failures = 0;
function check(name, cond, detail = '') {
  if (cond) console.log('  PASS  ' + name);
  else { failures++; console.log('  FAIL  ' + name + (detail ? ' — ' + String(detail).slice(0, 400) : '')); }
}
function run(args) {
  return spawnSync(process.execPath, [script, '--harness', harness, '--project', project, ...args], {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
}
function writeManifest(m) { writeFileSync(join(harness, 'manifest.json'), JSON.stringify(m, null, 2) + '\n', 'utf8'); }
function readManifest() { return JSON.parse(readFileSync(join(harness, 'manifest.json'), 'utf8')); }

try {
  writeFileSync(join(project, '.fde', 'spec', 'capability-auth.md'),
    '# 能力矩阵\n\n| 能力编号 | 能力 |\n| --- | --- |\n| CAP-AUTH-01 | 未登录访问工作台被拦截 |\n', 'utf8');
  const testFile = join(project, 'e2e', 'harness-login-required.spec.ts');
  writeFileSync(testFile, "test('未登录访问工作台被拦截', async () => {\n  expect(pageUrl).toBe('/login');\n});\n", 'utf8');
  const lane = {
    id: 'auth-login-required', name: '不登录进不了工作台', capability_ref: 'CAP-AUTH-01',
    spec_ref: 'spec/auth.md#登录', test: 'e2e/harness-login-required.spec.ts', case: '未登录访问工作台被拦截',
    expected: ['未登录访问 /workspace 跳转 /login', '不渲染工作台菜单'], owner: '项目负责人',
    run: 'bun run test:e2e -- harness-login-required', status: 'active', baseline: null,
  };
  const manifest = { schema: 'fde.harness/v1', project: 'demo', run: 'bun run test:e2e', lanes: [lane], changes: [] };
  writeManifest(manifest);

  let r = run(['--json', join(harness, 'check.json'), '--report', join(harness, 'check.md')]);
  check('未封装 → 退出码 1', r.status === 1, r.stderr || r.stdout);
  check('未封装提示需人批准后 --seal', (r.stdout || '').includes('尚未封装'), r.stdout);

  r = run(['--seal', 'auth-login-required', '--by', '张三']);
  check('首次 --seal 成功（退出码 0）', r.status === 0, r.stderr || r.stdout);
  let m = readManifest();
  check('baseline 写入 version=1、批准人、64位 sha256',
    m.lanes[0].baseline.version === 1 && m.lanes[0].baseline.approved_by === '张三' && /^[a-f0-9]{64}$/.test(m.lanes[0].baseline.sha256),
    m.lanes[0].baseline);
  const v1hash = m.lanes[0].baseline.sha256;

  r = run(['--json', join(harness, 'check.json'), '--report', join(harness, 'check.md')]);
  check('封装后 check 退出码 0', r.status === 0, r.stdout);
  let report = readFileSync(join(harness, 'check.md'), 'utf8');
  let jr = JSON.parse(readFileSync(join(harness, 'check.json'), 'utf8'));
  check('报告与 JSON 显示 PASS/通过 1', report.includes('PASS') && jr.status === 'PASS' && jr.summary.passed === 1, jr.summary);

  // 改坏旧测试（模拟 AI 改松断言）
  writeFileSync(testFile, readFileSync(testFile, 'utf8') + '\n// AI 偷偷改松断言\n', 'utf8');
  r = run([]);
  check('改旧测试文件 → 基线哈希不符 退出码 1', r.status === 1 && (r.stdout || '').includes('基线哈希不符'), r.stdout);
  r = run(['--seal', 'auth-login-required', '--by', '张三']);
  check('无 --reason 重封旧 lane 被拒', r.status === 1, r.stdout);

  const shaBefore = m.lanes[0].baseline.sha256;
  r = run(['--seal', 'auth-login-required', '--by', '张三', '--reason', '经批准：调整测试注释，行为不变']);
  m = readManifest();
  check('带理由重封成功 → v2，changes 留痕旧/新哈希',
    r.status === 0 && m.lanes[0].baseline.version === 2 && m.changes.length === 1 &&
    m.changes[0].old_sha256 === shaBefore && m.changes[0].new_sha256 === m.lanes[0].baseline.sha256,
    { status: r.status, changes: m.changes });
  r = run([]);
  check('重封后 check 恢复通过', r.status === 0, r.stdout);

  // 改 expected（manifest 期望）也要变红
  m.lanes[0].expected = ['未登录访问 /workspace 直接进入']; // AI 想放松旧期望
  writeManifest(m);
  r = run([]);
  check('改旧 expected → 基线哈希不符', r.status === 1 && (r.stdout || '').includes('基线哈希不符'), r.stdout);

  // 缺 expected
  const mMissing = readManifest(); delete mMissing.lanes[0].expected; writeManifest(mMissing);
  r = run([]);
  check('缺 expected → 退出码 1 并提示', r.status === 1 && (r.stdout || '').includes('缺少 expected'), r.stdout);

  // 未知能力编号
  const mBadCap = JSON.parse(JSON.stringify(manifest));
  mBadCap.lanes[0].baseline = readManifest().lanes[0].baseline || mBadCap.lanes[0].baseline;
  mBadCap.lanes[0].capability_ref = 'CAP-NOPE-99';
  writeManifest(mBadCap);
  r = run([]);
  check('capability_ref 不在矩阵 → 退出码 1', r.status === 1 && (r.stdout || '').includes('不在能力矩阵'), r.stdout);

  // 恢复一份合法封装状态再测：无矩阵目录时仅警告仍可过
  const mGood = JSON.parse(JSON.stringify(manifest));
  mGood.lanes[0].baseline = { version: 1, approved_by: '张三', frozen_at: '2026-12-26', sha256: v1hash };
  mGood.lanes[0].expected = lane.expected;
  // 此时测试文件已改动，哈希不是 v1hash，因此重建临时项目更简单：只验证 warn 行为用新目录
  const project2 = join(base, 'nom-atrix'); mkdirSync(join(project2, 'e2e'), { recursive: true }); mkdirSync(join(project2, 'harness'), { recursive: true });
  writeFileSync(join(project2, 'e2e', 'a.spec.ts'), "test('ok',()=>{});\n", 'utf8');
  writeFileSync(join(project2, 'harness', 'manifest.json'), JSON.stringify({ schema: 'fde.harness/v1', lanes: [{ ...lane, test: 'e2e/a.spec.ts', baseline: null }] }), 'utf8');
  const s2 = spawnSync(process.execPath, [script, '--project', project2], { encoding: 'utf8' });
  check('无能力矩阵时给出警告（非参数错误）', s2.stdout.includes('未找到能力矩阵') && s2.status === 1, s2.stdout || s2.stderr);
} finally {
  try { rmSync(base, { recursive: true, force: true }); } catch { /* ignore */ }
}

if (failures) { console.log(`失败 ${failures} 项`); process.exit(1); }
console.log('通过：harness-check 全部回归测试通过');
