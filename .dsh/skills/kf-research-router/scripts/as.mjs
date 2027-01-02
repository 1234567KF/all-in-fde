#!/usr/bin/env node
// AnySearch 随技能入口：kf-research-router 的人只记这一条命令。
// 客户端固定在 vendor/anysearch（Apache-2.0，版本见 VENDOR.json），密钥从本地文件读入环境变量，不打印。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(SKILL_DIR, '../../..');
const CLI = path.join(SKILL_DIR, 'vendor', 'anysearch', 'scripts', 'anysearch_cli.js');
const VERSION = '4.0.0';

function cleanValue(raw) {
  let value = String(raw).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  return value.trim();
}

// 只读 ANYSEARCH_API_KEY 一行，不把文件里的其它变量灌进子进程。
function readKey(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return ''; }
  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7).trim();
    const at = line.indexOf('=');
    if (at <= 0) continue;
    if (line.slice(0, at).trim() !== 'ANYSEARCH_API_KEY') continue;
    const value = cleanValue(line.slice(at + 1));
    if (value) return value;
  }
  return '';
}

function keyFileCandidates(env, home) {
  if (env.ANYSEARCH_ENV_FILE && env.ANYSEARCH_ENV_FILE.trim()) return [env.ANYSEARCH_ENV_FILE.trim()];
  return [
    path.join(REPO_ROOT, '.local', 'anysearch.env'),
    path.join(SKILL_DIR, '.env'),
    path.join(home, '.dsh', 'all-in-fde', 'anysearch.env'),
    path.join(home, '.qoder-cn', 'all-in-fde', 'anysearch.env'),
  ];
}

function resolveKey(env = process.env, home = os.homedir()) {
  if (env.ANYSEARCH_API_KEY && env.ANYSEARCH_API_KEY.trim()) {
    return { value: env.ANYSEARCH_API_KEY.trim(), source: '环境变量 ANYSEARCH_API_KEY' };
  }
  for (const file of keyFileCandidates(env, home)) {
    const value = readKey(file);
    if (value) return { value, source: `文件 ${file}` };
  }
  return { value: '', source: '' };
}

export function main(argv = process.argv.slice(2), env = process.env, home = os.homedir()) {
  if (!fs.existsSync(CLI)) {
    console.error('AnySearch 客户端缺失：技能包不完整，请重新复制 .dsh/skills/kf-research-router（含 vendor/anysearch）。');
    return 2;
  }
  if (argv[0] === '--which') {
    const key = resolveKey(env, home);
    console.log(`AnySearch client: v${VERSION}（随 kf-research-router 内置，已锁定版本）`);
    console.log(`CLI: ${CLI}`);
    console.log(`API key: ${key.value ? `已配置（来源：${key.source}；不显示密钥）` : '未配置，使用匿名访问（限额较低）'}`);
    console.log('update: 已禁用（客户端随仓库维护，不自更新）');
    return 0;
  }
  if (argv[0] === '--version') {
    console.log(`AnySearch client v${VERSION} (vendored)`);
    return 0;
  }
  if (argv[0] === 'update') {
    console.error('update 已禁用：AnySearch 客户端锁定在 kf-research-router/vendor/anysearch（随仓库更新），避免自更新覆盖技能目录。');
    return 2;
  }
  const key = resolveKey(env, home);
  const childEnv = { ...env };
  if (key.value) childEnv.ANYSEARCH_API_KEY = key.value;
  else delete childEnv.ANYSEARCH_API_KEY;
  const result = spawnSync(process.execPath, [CLI, ...argv], { stdio: 'inherit', env: childEnv, windowsHide: true });
  if (result.error) {
    console.error(`无法启动 AnySearch 客户端：${result.error.message}`);
    return 2;
  }
  return result.status ?? 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
