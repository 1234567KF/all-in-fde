#!/usr/bin/env node
/**
 * E0 环境自检 + 能力探测（v0.8.0，来自真实项目复盘 R1）。
 *
 * 用法：node scripts/e0-selfcheck.mjs [--env-out <path>]
 * 默认 env.json 落 <工作区>/.fde/env.json。
 *
 * 七项：node / bun / git / 磁盘 / 脚手架可达 / 端口与写权限 / 能力探测(env.json)。
 * 能力探测记录：spawn 子进程、符号链接、headless 浏览器、防火墙入站+局域网 IP、中文路径编码。
 * 后续脚本按 env.json 选策略，不再「先跑挂再猜」。env.json 缺项 = E0-7 FAIL。
 *
 * 三态退出码：0=PASS，1=FAIL，2=SKIP（环境不具备）。
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, statfsSync, mkdirSync, writeFileSync, symlinkSync, unlinkSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, networkInterfaces, tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const envOutIdx = argv.indexOf('--env-out');
const envOut = envOutIdx >= 0 && argv[envOutIdx + 1] ? resolve(argv[envOutIdx + 1]) : join(process.cwd(), '.fde', 'env.json');

const checks = [];
const run = (name, fn) => {
  try {
    const r = fn();
    checks.push([name, 'PASS', r]);
  } catch (e) {
    checks.push([name, 'FAIL', e.message || String(e)]);
  }
};
const skip = (name, why) => checks.push([name, 'SKIP', why]);

function version(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', timeout: 10000 }).trim().split('\n')[0];
  } catch {
    return null;
  }
}

run('node', () => (version('node', ['--version']) ? `node ${version('node', ['--version'])}` : (() => { throw new Error('node 不可用'); })()));
run('bun', () => (version('bun', ['--version']) ? `bun ${version('bun', ['--version'])}` : (() => { throw new Error('bun 不可用'); })()));
run('git', () => (version('git', ['--version']) ? 'git 可用' : (() => { throw new Error('git 不可用'); })()));
if (typeof statfsSync === 'function') {
  run('磁盘', () => {
    const s = statfsSync(process.cwd());
    const freeGB = (s.bavail * s.bsize) / 1024 ** 3;
    if (freeGB < 2) throw new Error(`剩余 ${freeGB.toFixed(1)} GB，低于 2 GB`);
    return `剩余 ${freeGB.toFixed(1)} GB`;
  });
} else {
  skip('磁盘', '本平台不支持 statfs，需人工确认剩余空间');
}
// 脚手架可达：坐标缺失(3)或不可达(2)都记 SKIP，并提示 E3 要记 skipped（须人签）
try {
  execFileSync(process.execPath, [join(skillRoot, 'scripts', 'starter-info.mjs'), '--check-reach'], {
    stdio: 'ignore',
    timeout: 20000,
  });
  checks.push(['脚手架可达', 'PASS', 'starter-info --check-reach 通过']);
} catch (e) {
  if (e.status === 3) skip('脚手架可达', '未配置坐标：起架前必须先问人，E3 记 skipped（须具名签名）');
  else if (e.status === 2) skip('脚手架可达', '仓库不可达：起架将退化手写，E3 记 skipped（须具名签名）');
  else throw e;
}

// ── 能力探测（R1）──────────────────────────────────────────────────────────
function probeSpawn(cmd, args) {
  const r = spawnSync(cmd, args, { timeout: 15000, encoding: 'utf8' });
  if (r.error) return { value: false, detail: `${r.error.code || r.error.message}` };
  return { value: r.status === 0, detail: r.status === 0 ? 'ok' : `exit ${r.status}` };
}

function probeSymlink() {
  const dir = join(tmpdir(), `fde-symlink-probe-${process.pid}`);
  try {
    mkdirSync(dir, { recursive: true });
    const target = join(dir, 'target.txt');
    const link = join(dir, 'link.txt');
    writeFileSync(target, 'x');
    symlinkSync(target, link);
    const ok = readFileSync(link, 'utf8') === 'x';
    return { value: ok, detail: ok ? 'ok' : 'readback mismatch' };
  } catch (e) {
    return { value: false, detail: e.code || e.message };
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

function probeHeadlessBrowser() {
  const candidates = process.platform === 'win32'
    ? [
        join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ]
    : ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  for (const bin of candidates) {
    if (!existsSync(bin)) continue;
    const r = spawnSync(bin, ['--headless', '--disable-gpu', '--no-first-run', '--dump-dom', 'about:blank'], { timeout: 20000, encoding: 'utf8' });
    if (r.error) return { value: false, detail: `${bin}: ${r.error.code || r.error.message}`, browser: bin };
    if (r.status === 0) return { value: true, detail: 'ok', browser: bin };
    return { value: false, detail: `${bin}: exit ${r.status}（沙箱可能拒绝 crashpad）`, browser: bin };
  }
  return { value: false, detail: '未找到 chrome/edge/chromium；E6 浏览器层需先装浏览器或 Playwright' };
}

function probeNetwork() {
  let lanIp = null;
  for (const ifaces of Object.values(networkInterfaces())) {
    for (const i of ifaces || []) {
      if (i.family === 'IPv4' && !i.internal) { lanIp = i.address; break; }
    }
    if (lanIp) break;
  }
  let firewall = null;
  if (process.platform === 'win32') {
    try {
      const out = execFileSync('netsh', ['advfirewall', 'show', 'allprofiles', 'state'], { encoding: 'utf8', timeout: 10000 });
      firewall = /ON|启用/i.test(out) ? 'on' : 'off';
    } catch (e) {
      firewall = null;
    }
  }
  return {
    lanIp: { value: lanIp, detail: lanIp ? 'ok' : '无外部 IPv4（仅 loopback，无法给同事演示）' },
    firewallInbound: { value: firewall, detail: firewall === null ? (process.platform === 'win32' ? 'netsh 不可用，需人工确认' : '非 Windows，未探测') : `profiles ${firewall}` },
  };
}

function probeUnicodePath() {
  const dir = join(tmpdir(), `fde-中文路径探测-${process.pid}`);
  try {
    mkdirSync(dir, { recursive: true });
    const f = join(dir, '中文文件.txt');
    const content = '中文编码往返测试：菜单配置与日志不得被管道改写';
    writeFileSync(f, content, 'utf8');
    const ok = readFileSync(f, 'utf8') === content;
    return { value: ok, detail: ok ? 'ok' : 'readback mismatch' };
  } catch (e) {
    return { value: false, detail: e.code || e.message };
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

/**
 * E2E 执行体探测：区分「机器上有浏览器」与「项目里能做交互断言」。
 * 前者只能 --dump-dom，做不了点击/输入，不能替代 E6-10。
 */
function probePlaywright() {
  // 有头环境基线（复盘④ R33）：抗遮挡降频参数，与脚手架 playwright.config.ts 一致。
  // 记进 env.json，环境不确定时失败无法归因，产品会背锅。
  const baseline = {
    launchArgs: [
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
    ],
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    timezone: 'Asia/Shanghai',
    serial: true, // E6-11：--all 同进程连跑，不重启浏览器
    hitCheck: 'elementFromPoint', // 点击前命中自检
  };
  // 1) 项目是否装了 @playwright/test（从当前工作目录解析）
  let installed = false;
  let version = null;
  try {
    const req = createRequire(join(process.cwd(), 'package.json'));
    const pkgPath = req.resolve('@playwright/test/package.json');
    installed = true;
    try { version = JSON.parse(readFileSync(pkgPath, 'utf8')).version; } catch {}
  } catch {
    return {
      value: false,
      detail: '未安装 @playwright/test：在项目里 `bun add -d @playwright/test` 后跑 `bun run e2e:install`',
    };
  }
  // 2) 浏览器可用性：下载的 Chromium，或系统 Edge/Chrome 都算（配置会自动选通道）
  const cacheByPlatform = {
    win32: join(homedir(), 'AppData', 'Local', 'ms-playwright'),
    darwin: join(homedir(), 'Library', 'Caches', 'ms-playwright'),
    linux: join(homedir(), '.cache', 'ms-playwright'),
  };
  const cache = cacheByPlatform[process.platform];
  const hasBundled = cache && existsSync(cache)
    ? readdirSync(cache).some((n) => n.startsWith('chromium'))
    : false;
  if (hasBundled) {
    return { value: true, version, browser: 'bundled-chromium', baseline, detail: 'ok（已下载 Chromium）' };
  }
  // 没下载就看系统浏览器（playwright.config.ts 会自动选通道）
  const systemCandidates = process.platform === 'win32'
    ? [
        ['msedge', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
        ['msedge', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'],
        ['chrome', join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe')],
      ]
    : [];
  for (const [channel, exe] of systemCandidates) {
    if (existsSync(exe)) {
      return { value: true, version, browser: `system-${channel}`, baseline, detail: `ok（用系统 ${channel === 'msedge' ? 'Edge' : 'Chrome'}）` };
    }
  }
  return {
    value: false,
    version,
    detail: `@playwright/test ${version} 已装，但既没下载 Chromium 也没有系统 Edge/Chrome：跑 \`bun run e2e:install\``,
  };
}

run('能力探测', () => {
  const net = probeNetwork();
  const env = {
    schema: 'fde.env/v1',
    probedAt: new Date().toISOString(),
    platform: process.platform,
    spawnNode: probeSpawn(process.execPath, ['-e', '0']),
    spawnBun: probeSpawn('bun', ['--version']),
    symlink: probeSymlink(),
    headlessBrowser: probeHeadlessBrowser(),
    e2eRunner: probePlaywright(),
    firewallInbound: net.firewallInbound,
    lanIp: net.lanIp,
    unicodePath: probeUnicodePath(),
  };
  // e2eRunner 不进 required：缺它不拦 E0，但 E6-10 若判 PASS 必须它是 true
  const required = ['spawnNode', 'spawnBun', 'symlink', 'headlessBrowser', 'firewallInbound', 'lanIp', 'unicodePath'];
  const missing = required.filter((k) => env[k] === undefined);
  mkdirSync(dirname(envOut), { recursive: true });
  writeFileSync(envOut, JSON.stringify(env, null, 2), 'utf8');
  if (missing.length) throw new Error(`env.json 缺项：${missing.join(', ')}`);
  const caps = required.map((k) => `${k}=${env[k].value}`).join(' ');
  return `env.json 已写 ${envOut}（${caps}）`;
});

const rank = { PASS: 0, SKIP: 1, FAIL: 2 };
let worst = 0;
for (const [name, mode, msg] of checks) {
  console.log(`${mode.padEnd(4)} ${name}: ${msg}`);
  worst = Math.max(worst, rank[mode]);
}
process.exit(worst === 2 ? 1 : worst === 1 ? 2 : 0);
