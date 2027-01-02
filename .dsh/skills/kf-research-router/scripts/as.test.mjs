#!/usr/bin/env node
// 离线回归：node scripts/as.test.mjs
// 真实检索（可选，消耗少量 AnySearch 配额）：设置 ANYSEARCH_LIVE=1 后同命令运行。
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const AS = path.join(HERE, 'as.mjs');
const VENDOR = path.join(SKILL_DIR, 'vendor', 'anysearch');
const failures = [];
let passed = 0;

function check(name, condition, detail = '') {
  if (condition) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failures.push(name); console.log(`  FAIL  ${name}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); }
}

function run(args, extraEnv = {}, timeout = 70000) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'as-test-'));
  const outFile = path.join(dir, 'out.txt');
  const errFile = path.join(dir, 'err.txt');
  const outFd = fs.openSync(outFile, 'w');
  const errFd = fs.openSync(errFile, 'w');
  const env = { ...process.env, ...extraEnv };
  return new Promise((resolve) => {
    let timedOut = false;
    const child = spawn(process.execPath, [AS, ...args], { cwd: SKILL_DIR, env, stdio: ['ignore', outFd, errFd], windowsHide: true });
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, timeout);
    child.on('error', (error) => {
      clearTimeout(timer);
      fs.closeSync(outFd); fs.closeSync(errFd);
      const result = { code: -1, out: '', err: String(error), timedOut };
      fs.rmSync(dir, { recursive: true, force: true });
      resolve(result);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      fs.closeSync(outFd); fs.closeSync(errFd);
      const out = fs.readFileSync(outFile, 'utf8');
      const err = fs.readFileSync(errFile, 'utf8');
      fs.rmSync(dir, { recursive: true, force: true });
      resolve({ code, out, err, timedOut });
    });
  });
}

const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

console.log('== 随技能客户端与离线命令 ==');
const vendor = JSON.parse(fs.readFileSync(path.join(VENDOR, 'VENDOR.json'), 'utf8'));
check('VENDOR.json 版本 4.0.0', vendor.version === '4.0.0');
check('CLI SHA-256 与 VENDOR.json 一致', sha256(path.join(VENDOR, 'scripts', 'anysearch_cli.js')) === vendor.cliSha256);
const sums = fs.readFileSync(path.join(VENDOR, 'SHA256SUMS.txt'), 'utf8');
check('CLI SHA-256 与上游 SHA256SUMS 一致', sums.toLowerCase().includes(vendor.cliSha256));
check('vendor 内含 Apache-2.0 LICENSE 与 NOTICE', fs.existsSync(path.join(VENDOR, 'LICENSE')) && fs.existsSync(path.join(VENDOR, 'NOTICE')));

const doc = await run(['doc']);
check('doc 离线运行退出 0', doc.code === 0, doc.err);
check('doc 暴露 v4 新选项', ['--tag', '--params', '--zone', '--language', 'batch_search'].every((s) => doc.out.includes(s)));

const blocked = await run(['update', '--check']);
check('update 被拦截（退出 2）', blocked.code === 2, `code=${blocked.code} ${blocked.err}`);
check('update 被拦截时说明原因且不联网', /禁用/.test(blocked.err) && blocked.out.trim() === '', blocked.err + blocked.out);

console.log('\n== 入口与密钥（不打印密钥） ==');
const envSecret = 'as-env-secret-9f3a7c1b';
const whichEnv = await run(['--which'], { ANYSEARCH_API_KEY: envSecret, ANYSEARCH_ENV_FILE: '' });
check('--which 退出 0 且显示版本', whichEnv.code === 0 && /v4\.0\.0/.test(whichEnv.out), whichEnv.err);
check('--which 识别环境变量密钥', /已配置/.test(whichEnv.out) && /环境变量/.test(whichEnv.out), whichEnv.out);
check('--which 不回显环境变量密钥', !whichEnv.out.includes(envSecret) && !whichEnv.err.includes(envSecret));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'as-env-'));
const fakeKeyFile = path.join(tmp, 'anysearch.env');
const fileSecret = 'as-file-secret-5d2b8e4a';
fs.writeFileSync(fakeKeyFile, `# comment\nexport ANYSEARCH_API_KEY="${fileSecret}"\nOTHER_THING=not-used\n`, 'utf8');
const whichFile = await run(['--which'], { ANYSEARCH_API_KEY: '', ANYSEARCH_ENV_FILE: fakeKeyFile });
check('密钥文件支持 export 与引号', /已配置/.test(whichFile.out) && whichFile.out.includes(fakeKeyFile), whichFile.out + whichFile.err);
check('--which 不回显文件密钥', !whichFile.out.includes(fileSecret) && !whichFile.err.includes(fileSecret));
const emptyFile = path.join(tmp, 'empty.env');
fs.writeFileSync(emptyFile, '# 没有密钥\n', 'utf8');
const whichAnon = await run(['--which'], { ANYSEARCH_API_KEY: '', ANYSEARCH_ENV_FILE: emptyFile });
check('无密钥时声明匿名访问', /未配置/.test(whichAnon.out) && /匿名/.test(whichAnon.out), whichAnon.out + whichAnon.err);
fs.rmSync(tmp, { recursive: true, force: true });

if (process.env.ANYSEARCH_LIVE === '1') {
  console.log('\n== 真实检索（ANYSEARCH_LIVE=1，消耗少量配额） ==');
  const caps = await run(['get_sub_domains', '--domains', 'academic,ip']);
  check('get_sub_domains 返回 academic/ip 能力', caps.code === 0 && caps.out.includes('academic.paper') && caps.out.includes('ip.patent'), caps.out.slice(0, 500) + caps.err);
  const search = await run(['search', 'DeepSeek Harness', '--tag', 'general.general', '--zone', 'cn', '--language', 'zh-CN', '--max_results', '2']);
  check('search 带 tag/zone/language 运行', search.code === 0 && /## Search Results|No relevant results/.test(search.out), search.out.slice(0, 500) + search.err);
  const batchQueries = JSON.stringify([
    { query: 'DeepSeek Harness', tag: 'general.general', zone: 'cn', language: 'zh-CN', max_results: 1 },
    { query: 'OpenAI', tag: 'general.general', zone: 'intl', language: 'en', max_results: 1 },
  ]);
  const batch = await run(['batch_search', '--queries', batchQueries]);
  check('batch_search 两条混用 zone/language', batch.code === 0 && batch.out.includes('## Query 1:') && batch.out.includes('## Query 2:') && (batch.out.match(/## Search Results|No relevant results/g) || []).length >= 2, batch.out.slice(0, 700) + batch.err);
  const extracted = await run(['extract', 'https://example.com/']);
  check('extract 抽取公共网页', extracted.code === 0 && /Example Domain|example\.com/i.test(extracted.out), extracted.out.slice(0, 500) + extracted.err);
}

console.log(`\n${passed} 通过，${failures.length} 失败`);
if (failures.length) { console.log('失败项：' + failures.join('；')); process.exit(1); }
if (process.env.ANYSEARCH_LIVE !== '1') console.log('（未运行真实检索；设置 ANYSEARCH_LIVE=1 可跑 live 用例）');
