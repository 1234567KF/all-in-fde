#!/usr/bin/env node
/**
 * dev-health — 运行态与代码一致性检查（v0.8.0，来自真实项目复盘 R6）。
 *
 * 事故背景：后端进程跑的是旧代码，新菜单全部 404，客户以为功能没做。
 * 判据：监听端口的进程启动时间 ≥ 最近一次提交时间；不满足 = STALE，必须重启并记录。
 *
 * 用法：node scripts/dev-health.mjs --port <p> [--repo <dir>] [--json]
 * 退出码：0=FRESH（进程比代码新），1=STALE（进程跑旧代码），2=NOT_RUNNING 或无法判定。
 * 每票收尾与 E6 前各跑一次；输出写进证据 artifact。
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const argv = process.argv.slice(2);
const val = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const port = Number(val('--port'));
const repo = resolve(val('--repo') || process.cwd());
const jsonOnly = argv.includes('--json');

if (!Number.isInteger(port) || port <= 0) {
  console.error('用法：node scripts/dev-health.mjs --port <p> [--repo <dir>] [--json]');
  process.exit(2);
}

function ps(script) {
  const r = spawnSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return null;
  return (r.stdout || '').trim();
}

function listenerPid() {
  if (process.platform === 'win32') {
    const out = ps(`(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess`);
    const pid = Number(out);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  }
  try {
    const out = execFileSync('lsof', ['-ti', `:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8', timeout: 10000 }).trim();
    const pid = Number(out.split('\n')[0]);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

function processStart(pid) {
  if (process.platform === 'win32') {
    const out = ps(`(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).StartTime.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')`);
    return out ? Date.parse(out) : null;
  }
  try {
    const out = execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', timeout: 10000 }).trim();
    return out ? Date.parse(out) : null;
  } catch {
    return null;
  }
}

function lastCommitAt() {
  if (!existsSync(resolve(repo, '.git'))) return null;
  try {
    const out = execFileSync('git', ['-C', repo, 'log', '-1', '--format=%ct'], { encoding: 'utf8', timeout: 10000 }).trim();
    const s = Number(out);
    return Number.isFinite(s) ? s * 1000 : null;
  } catch {
    return null;
  }
}

const pid = listenerPid();
const report = { port, repo, pid, processStartedAt: null, lastCommitAt: null, verdict: 'UNKNOWN' };

if (!pid) {
  report.verdict = 'NOT_RUNNING';
} else {
  const start = processStart(pid);
  const commit = lastCommitAt();
  report.processStartedAt = start ? new Date(start).toISOString() : null;
  report.lastCommitAt = commit ? new Date(commit).toISOString() : null;
  if (start === null || commit === null) {
    report.verdict = 'UNKNOWN';
    report.note = '进程启动时间或提交时间取不到，需人工核对';
  } else if (start >= commit) {
    report.verdict = 'FRESH';
  } else {
    report.verdict = 'STALE';
    report.note = `进程比最近提交早 ${Math.round((commit - start) / 60000)} 分钟——跑的是旧代码，重启服务并记录`;
  }
}

if (jsonOnly) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`${report.verdict}  port=${port} pid=${pid ?? '无'}`);
  if (report.processStartedAt) console.log(`  进程启动：${report.processStartedAt}`);
  if (report.lastCommitAt) console.log(`  最近提交：${report.lastCommitAt}`);
  if (report.note) console.log(`  ${report.note}`);
}
process.exit(report.verdict === 'FRESH' ? 0 : report.verdict === 'STALE' ? 1 : 2);
