#!/usr/bin/env node
/**
 * lint_kb — 对 kb/wiki 执行可机械判定的 9 项 lint（Node 标准库）。
 *
 * 用法：node scripts/lint_kb.mjs --root <项目或kb目录> [--now YYYY-MM-DD] [--json] [--out file] [--strict]
 * 默认：/kb 存在则用它，否则当前目录（需含 wiki/）。
 * 退出码：0 无 error（strict 下另要求无 warning）；1 有 error 或 strict 有 warning；2 参数/路径错误。
 *
 * 机械项：1 死链、2 孤立页、5 缺失来源、6 缺失概念、8 index 同步、9 格式。
 * 提醒项（人工复核）：3 待审核冲突、4 过期断言、7 置信度低。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECK_DEFS = [
  { id: 1, name: '死链', severity: 'error' },
  { id: 2, name: '孤立页', severity: 'error' },
  { id: 3, name: '待审核冲突', severity: 'warning' },
  { id: 4, name: '过期断言', severity: 'warning' },
  { id: 5, name: '缺失来源', severity: 'error' },
  { id: 6, name: '缺失概念', severity: 'info' },
  { id: 7, name: '置信度衰退', severity: 'warning' },
  { id: 8, name: 'index.md 同步', severity: 'error' },
  { id: 9, name: '格式合规', severity: 'error' },
];
const REQUIRED_FIELDS = ['title', 'type', 'sources', 'related', 'created', 'updated', 'confidence'];

function parseCli(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') { opts._.push(...argv.slice(i + 1)); break; }
    if (!arg.startsWith('--')) { opts._.push(arg); continue; }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) opts[key] = true;
    else { opts[key] = next; i += 1; }
  }
  return opts;
}

function writeText(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, 'utf8');
}

function toPosix(file) {
  return file.split(sep).join('/');
}

function rel(root, file) {
  return toPosix(relative(root, file));
}

function walkMarkdown(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.git', '.venv', 'venv', '__pycache__'].includes(entry.name)) walkMarkdown(full, acc);
    } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
      acc.push(full);
    }
  }
  return acc;
}

function cleanValue(value) {
  const v = String(value || '').trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

function parseInlineList(value) {
  const inner = value.trim().replace(/^\[/, '').replace(/\]$/, '');
  if (!inner.trim()) return [];
  return inner.split(',').map((item) => cleanValue(item)).filter(Boolean);
}

export function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { hasFrontmatter: false, fields: {}, body: text };
  const fields = {};
  let current = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\s+-\s*/.test(line) && current) {
      if (!Array.isArray(fields[current])) fields[current] = [];
      fields[current].push(cleanValue(line.replace(/^\s+-\s*/, '')));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, rawValue] = kv;
    current = key;
    if (!rawValue.trim()) {
      fields[key] = Array.isArray(fields[key]) ? fields[key] : [];
    } else if (['sources', 'related'].includes(key) && rawValue.trim().startsWith('[')) {
      fields[key] = parseInlineList(rawValue);
    } else {
      fields[key] = cleanValue(rawValue);
    }
  }
  return { hasFrontmatter: true, fields, body: text.slice(match[0].length) };
}

function extractWikiLinks(text) {
  const out = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1].split('|')[0].split('#')[0].trim();
    if (raw) out.push(raw.replace(/\.md$/i, ''));
  }
  return out;
}

function extractMarkdownLinks(text) {
  const out = [];
  const re = /\[[^\]]*\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    let href = m[1].trim().replace(/^<|>$/g, '').split('#')[0];
    if (!href || /^[a-z]+:\/\//i.test(href) || !/\.md$/i.test(href)) continue;
    try { href = decodeURIComponent(href); } catch { /* keep raw */ }
    out.push(href.replace(/^\.\//, '').replace(/\.md$/i, ''));
  }
  return out;
}

function pageKey(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\.md$/i, '').replace(/^wiki\/+/i, '').replace(/^\/+/, '').toLowerCase();
}

function daysBetween(dateText, nowText) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateText || ''))) return null;
  const a = Date.parse(`${dateText}T00:00:00Z`);
  const b = Date.parse(`${nowText}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.floor((b - a) / 86400000);
}

export function resolveKbRoot(input, cwd = process.cwd()) {
  const candidate = resolve(cwd, input || '.');
  if (!existsSync(candidate)) throw new Error(`路径不存在：${candidate}`);
  if (existsSync(join(candidate, 'wiki'))) return candidate;
  if (basename(candidate) === 'kb' && existsSync(join(candidate, 'raw'))) return candidate;
  const kb = join(candidate, 'kb');
  if (existsSync(join(kb, 'wiki'))) return kb;
  throw new Error(`找不到 wiki/：${candidate}（可用 --root 指向项目或 kb 目录）`);
}

export function lintKnowledgeBase({ root, now = new Date().toISOString().slice(0, 10), strict = false }) {
  const kbRoot = resolveKbRoot(root);
  const wikiDir = join(kbRoot, 'wiki');
  const metaDir = join(wikiDir, 'meta');
  const allPages = walkMarkdown(wikiDir).filter((file) => !rel(wikiDir, file).startsWith('meta/'));
  allPages.sort((a, b) => rel(wikiDir, a).localeCompare(rel(wikiDir, b)));
  const pages = allPages.map((file) => {
    const parsed = parseFrontmatter(readFileSync(file, 'utf8'));
    const relPath = rel(wikiDir, file);
    const relNoExt = relPath.replace(/\.md$/i, '');
    return { file, relPath, relNoExt, stem: basename(relPath, '.md'), text: readFileSync(file, 'utf8'), ...parsed };
  });
  const byTarget = new Map();
  for (const page of pages) {
    for (const key of new Set([pageKey(page.relNoExt), pageKey(page.stem), pageKey(page.relPath)])) byTarget.set(key, page);
  }
  const findings = [];
  const add = (checkId, severity, page, message) => findings.push({ checkId, severity, path: page ? page.relPath : '', message });

  // 1 死链 + 6 缺失概念
  const unresolved = new Map();
  for (const page of pages) {
    for (const target of extractWikiLinks(page.body)) {
      if (!byTarget.has(pageKey(target))) {
        add(1, 'error', page, `死链 [[${target}]]：目标页面不存在`);
        if (!unresolved.has(pageKey(target))) unresolved.set(pageKey(target), { target, page });
      }
    }
  }
  for (const { target, page } of unresolved.values()) {
    add(6, 'info', page, `缺失概念：[[${target}]] 尚未创建`);
  }

  // 2 孤立页（内容页之间互相引用；meta/index 不算）
  if (pages.length > 1) {
    const inbound = new Map(pages.map((page) => [page.relNoExt, 0]));
    for (const page of pages) {
      for (const target of extractWikiLinks(page.body)) {
        const targetPage = byTarget.get(pageKey(target));
        if (targetPage && targetPage.relNoExt !== page.relNoExt) inbound.set(targetPage.relNoExt, (inbound.get(targetPage.relNoExt) || 0) + 1);
      }
    }
    for (const page of pages) {
      if ((inbound.get(page.relNoExt) || 0) === 0) add(2, 'error', page, '孤立页：没有其他内容页通过 [[wiki-link]] 引用它');
    }
  }

  // 3 待审核冲突 / 4 过期 / 5 缺失来源 / 7 低置信度 / 9 格式
  for (const page of pages) {
    const { fields, body } = page;
    if (body.includes('[待人工审核]')) add(3, 'warning', page, '含 [待人工审核] 标记，需人工确认');
    if (!page.hasFrontmatter) {
      add(9, 'error', page, '缺少 YAML frontmatter');
      continue;
    }
    for (const key of REQUIRED_FIELDS) {
      if (!Object.hasOwn(fields, key)) add(9, 'error', page, `frontmatter 缺少字段：${key}`);
    }
    if (Object.hasOwn(fields, 'sources') && !Array.isArray(fields.sources)) add(9, 'error', page, 'frontmatter.sources 应为列表');
    if (Array.isArray(fields.sources) && fields.sources.length === 0) add(9, 'error', page, 'frontmatter.sources 为空');
    if (!/来源[:：]/.test(body)) add(9, 'error', page, '正文缺少「来源:」标注');
    const age = daysBetween(fields.updated, now);
    if (age === null) {
      if (Object.hasOwn(fields, 'updated')) add(9, 'error', page, `updated 不是 YYYY-MM-DD：${fields.updated}`);
    } else if (age > 30) {
      add(4, 'warning', page, `updated 已超过 30 天（${age} 天），可能过期`);
    }
    if (fields.confidence === 'low') add(7, 'warning', page, 'confidence: low，需人工检查是否更新');
    if (Array.isArray(fields.sources)) {
      for (const source of fields.sources) {
        const sourcePath = resolve(kbRoot, String(source).replace(/\\/g, '/').replace(/^\/+/, ''));
        if (!existsSync(sourcePath)) add(5, 'error', page, `来源不存在：${source}`);
      }
    }
  }
  const conflicts = join(metaDir, 'conflicts.md');
  if (existsSync(conflicts)) {
    const conflictText = readFileSync(conflicts, 'utf8');
    if (conflictText.includes('[待人工审核]') || /状态[:：]\s*待人工审核/.test(conflictText)) {
      add(3, 'warning', null, 'wiki/meta/conflicts.md 仍有待人工审核条目');
    }
  }

  // 8 index.md 同步
  const indexPath = join(metaDir, 'index.md');
  if (!existsSync(indexPath)) {
    add(8, 'error', null, '缺少 wiki/meta/index.md');
  } else {
    const indexText = readFileSync(indexPath, 'utf8');
    for (const target of extractWikiLinks(indexText)) {
      if (!byTarget.has(pageKey(target))) add(1, 'error', null, `index.md 死链 [[${target}]]：目标页面不存在`);
    }
    const indexTargets = new Set([
      ...extractWikiLinks(indexText).map((target) => {
        const targetPage = byTarget.get(pageKey(target));
        return targetPage ? pageKey(targetPage.relNoExt) : pageKey(target);
      }),
      ...extractMarkdownLinks(indexText).map((target) => pageKey(target)),
    ]);
    for (const page of pages) {
      if (!indexTargets.has(pageKey(page.relNoExt)) && !indexTargets.has(pageKey(page.stem))) {
        add(8, 'error', page, '未出现在 wiki/meta/index.md');
      }
    }
  }

  const checks = CHECK_DEFS.map((def) => {
    const items = findings.filter((item) => item.checkId === def.id);
    const errors = items.filter((item) => item.severity === 'error').length;
    const warnings = items.filter((item) => item.severity === 'warning').length;
    const infos = items.filter((item) => item.severity === 'info').length;
    return { ...def, findings: items, errors, warnings, infos, status: errors ? 'ERROR' : warnings ? 'WARN' : infos ? 'INFO' : 'PASS' };
  });
  const errorCount = findings.filter((item) => item.severity === 'error').length;
  const warningCount = findings.filter((item) => item.severity === 'warning').length;
  const infoCount = findings.filter((item) => item.severity === 'info').length;
  return {
    ok: errorCount === 0 && (!strict || warningCount === 0),
    cache: { kbRoot, wikiDir, contentPages: pages.length, scannedAt: new Date().toISOString(), now, strict },
    counts: { errors: errorCount, warnings: warningCount, infos: infoCount },
    checks,
    findings,
  };
}

export function formatReport(report) {
  const lines = [];
  lines.push('# 知识库 Lint 报告（机械项）');
  lines.push(`KB：${report.cache.kbRoot}`);
  lines.push(`内容页：${report.cache.contentPages} | 基准日：${report.cache.now} | strict=${report.cache.strict}`);
  lines.push(`结论：${report.ok ? 'PASS' : 'FAIL'}（ERROR ${report.counts.errors} / WARN ${report.counts.warnings} / INFO ${report.counts.infos}）`);
  lines.push('说明：1 死链、2 孤立页、5 缺失来源、6 缺失概念、8 index 同步、9 格式为机械项；3 待审核冲突、4 过期、7 低置信度只作人工复核提醒。');
  for (const check of report.checks) {
    lines.push('', `## ${check.id}. ${check.name} [${check.status}]（错误 ${check.errors} / 提醒 ${check.warnings} / 信息 ${check.infos}）`);
    for (const item of check.findings) {
      lines.push(`- [${item.severity}] ${item.path ? `${item.path}: ` : ''}${item.message}`);
    }
  }
  return lines.join('\n');
}

function main(argv = process.argv.slice(2)) {
  const cli = parseCli(argv);
  const root = typeof cli.root === 'string' ? cli.root : '.';
  const now = typeof cli.now === 'string' ? cli.now : new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(now)) throw new Error('--now 需要 YYYY-MM-DD');
  const report = lintKnowledgeBase({ root, now, strict: Boolean(cli.strict) });
  const output = cli.json ? JSON.stringify(report, null, 2) : formatReport(report);
  if (cli.out) {
    if (typeof cli.out !== 'string') throw new Error('--out 需要文件路径');
    writeText(cli.out, `${output}\n`);
  } else {
    process.stdout.write(`${output}\n`);
  }
  if (!report.ok) process.exitCode = 1;
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
