#!/usr/bin/env node
/**
 * context-audit — 盘点 Agent 可见文本并按上下文预算做确定性检查。
 *
 * 只做测量与预算告警，不决定删留。删留规则见 references/context-audit.md。
 * 用法：node scripts/context-audit.mjs --root <repo> [--check] [--json] [--out <file>]
 *       [--max-desc 400] [--max-skill 10000] [--max-agents 6000]
 * 退出码：0 无违规（或未加 --check）；1 --check 发现违规；2 参数/路径错误。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCli, writeText } from './lib/common.mjs';

export const DEFAULT_THRESHOLDS = Object.freeze({ description: 400, skill: 10000, agents: 6000 });
const SKIP_DIRS = new Set(['node_modules', '.git', '.venv', 'venv', '__pycache__', 'dist', 'output', 'uploads', '.tmp', 'research']);
const ROOT_INSTRUCTIONS = ['AGENTS.md', 'CLAUDE.md'];
const ROOT_DOCS = ['README.md', 'CHANGELOG.md', 'SKILLS.md'];

function toPosix(file) {
  return file.split(sep).join('/');
}

function countText(text) {
  return { chars: [...text].length, bytes: Buffer.byteLength(text, 'utf8') };
}

/** 读取 YAML frontmatter 的 description；支持单行、引号与 >/|- 折叠/字面块。 */
export function parseDescription(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return '';
  const lines = match[1].split(/\r?\n/);
  const index = lines.findIndex((line) => /^description:\s*/.test(line));
  if (index < 0) return '';
  let value = lines[index].replace(/^description:\s*/, '').trim();
  if (['>', '>-', '|', '|-'].includes(value)) {
    const block = [];
    for (let i = index + 1; i < lines.length; i += 1) {
      if (!/^\s/.test(lines[i])) break;
      block.push(lines[i].trim());
    }
    return block.join(value.startsWith('|') ? '\n' : ' ').replace(/\s+/g, ' ').trim();
  }
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  return value.replace(/\s+/g, ' ').trim();
}

export function walkMarkdown(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) walkMarkdown(full, acc);
    } else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
      acc.push(full);
    }
  }
  return acc;
}

function readMeta(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

/** 技能可在 META.json 用 contextBudget.skillChars 显式声明自己的 SKILL.md 预算（上游整份迁入时使用），默认取全局阈值。 */
function skillLimitFor(meta, fallback) {
  const override = Number(meta?.contextBudget?.skillChars);
  return Number.isFinite(override) && override > 0 ? Math.floor(override) : fallback;
}

function fileRecord(root, file) {
  const stat = statSync(file);
  const { chars, bytes } = countText(readFileSync(file, 'utf8'));
  return { path: toPosix(relative(root, file)), chars, bytes, modified: stat.mtime.toISOString() };
}

export function scanContext({ root = process.cwd(), thresholds = DEFAULT_THRESHOLDS } = {}) {
  const resolvedRoot = resolve(root);
  if (!existsSync(resolvedRoot) || !statSync(resolvedRoot).isDirectory()) {
    throw new Error(`根目录不存在或不是目录：${resolvedRoot}`);
  }
  const limits = { ...DEFAULT_THRESHOLDS, ...thresholds };
  const report = {
    root: resolvedRoot,
    generatedAt: new Date().toISOString(),
    thresholds: limits,
    alwaysOn: [],
    skills: [],
    docs: [],
    violations: [],
    summary: {},
  };

  for (const name of ROOT_INSTRUCTIONS) {
    const file = join(resolvedRoot, name);
    if (!existsSync(file)) continue;
    const record = fileRecord(resolvedRoot, file);
    const violation = record.chars > limits.agents;
    report.alwaysOn.push({ ...record, limit: limits.agents, over: record.chars - limits.agents, ok: !violation });
    if (violation) {
      report.violations.push({ path: name, metric: 'always-on chars', value: record.chars, limit: limits.agents });
    }
  }

  const skillsDir = join(resolvedRoot, '.dsh', 'skills');
  if (existsSync(skillsDir)) {
    for (const entry of readdirSync(skillsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory() || SKIP_DIRS.has(entry.name)) continue;
      const dir = join(skillsDir, entry.name);
      const skillFile = join(dir, 'SKILL.md');
      if (!existsSync(skillFile)) continue;
      const text = readFileSync(skillFile, 'utf8');
      const description = parseDescription(text);
      const descText = countText(description);
      const skillText = countText(text);
      const referenceFiles = walkMarkdown(join(dir, 'references'));
      const references = referenceFiles.reduce((acc, file) => {
        const size = statSync(file);
        const { chars, bytes } = countText(readFileSync(file, 'utf8'));
        return { count: acc.count + 1, chars: acc.chars + chars, bytes: acc.bytes + bytes, modified: size.mtime.toISOString() > acc.modified ? size.mtime.toISOString() : acc.modified };
      }, { count: 0, chars: 0, bytes: 0, modified: '' });
      const otherFiles = walkMarkdown(dir).filter((file) => file !== skillFile && !file.startsWith(join(dir, 'references') + sep));
      const other = otherFiles.reduce((acc, file) => {
        const { chars, bytes } = countText(readFileSync(file, 'utf8'));
        return { count: acc.count + 1, chars: acc.chars + chars, bytes: acc.bytes + bytes };
      }, { count: 0, chars: 0, bytes: 0 });
      const meta = readMeta(join(dir, 'META.json'));
      const skillLimit = skillLimitFor(meta, limits.skill);
      const descOver = descText.chars > limits.description;
      const skillOver = skillText.chars > skillLimit;
      report.skills.push({
        name: entry.name,
        version: meta.version || '',
        descriptionChars: descText.chars,
        descriptionBytes: descText.bytes,
        descriptionLimit: limits.description,
        descriptionOk: !descOver,
        skillChars: skillText.chars,
        skillBytes: skillText.bytes,
        skillLimit,
        skillOk: !skillOver,
        references: { count: references.count, chars: references.chars, bytes: references.bytes },
        otherDocs: other,
      });
      if (descOver) {
        report.violations.push({ path: `.dsh/skills/${entry.name}/SKILL.md`, metric: 'description chars', value: descText.chars, limit: limits.description });
      }
      if (skillOver) {
        report.violations.push({ path: `.dsh/skills/${entry.name}/SKILL.md`, metric: 'SKILL.md chars', value: skillText.chars, limit: skillLimit });
      }
    }
  }

  const docFiles = [];
  for (const name of ROOT_DOCS) {
    const file = join(resolvedRoot, name);
    if (existsSync(file)) docFiles.push(file);
  }
  docFiles.push(...walkMarkdown(join(resolvedRoot, 'docs')));
  for (const file of [...new Set(docFiles)].sort((a, b) => a.localeCompare(b))) {
    report.docs.push(fileRecord(resolvedRoot, file));
  }

  report.summary = {
    alwaysOnFiles: report.alwaysOn.length,
    alwaysOnChars: report.alwaysOn.reduce((sum, item) => sum + item.chars, 0),
    skills: report.skills.length,
    descriptionChars: report.skills.reduce((sum, item) => sum + item.descriptionChars, 0),
    skillChars: report.skills.reduce((sum, item) => sum + item.skillChars, 0),
    referencesFiles: report.skills.reduce((sum, item) => sum + item.references.count, 0),
    referencesChars: report.skills.reduce((sum, item) => sum + item.references.chars, 0),
    docsFiles: report.docs.length,
    docsChars: report.docs.reduce((sum, item) => sum + item.chars, 0),
    violations: report.violations.length,
  };
  return report;
}

export function formatContextAudit(report) {
  const lines = [];
  const { thresholds: limits, summary } = report;
  lines.push('# 上下文盘点（只测量，不决定删留）');
  lines.push(`根目录：${report.root}`);
  lines.push(`预算：description ≤ ${limits.description}；SKILL.md ≤ ${limits.skill}；常驻根指令 ≤ ${limits.agents}（字符）`);
  lines.push(`常驻根指令：${summary.alwaysOnFiles} 个，共 ${summary.alwaysOnChars} 字符`);
  for (const item of report.alwaysOn) {
    lines.push(`  ${item.ok ? 'OK' : 'OVER'}  ${item.path} ${item.chars}/${item.limit} 字符`);
  }
  lines.push(`技能目录：${summary.skills} 个技能；description 合计 ${summary.descriptionChars}；SKILL.md 合计 ${summary.skillChars}；按需 references ${summary.referencesFiles} 份 / ${summary.referencesChars} 字符`);
  for (const skill of report.skills) {
    lines.push(`  ${skill.descriptionOk && skill.skillOk ? 'OK' : 'OVER'}  ${skill.name} ${skill.version || '-'}: desc ${skill.descriptionChars}/${skill.descriptionLimit}, SKILL ${skill.skillChars}/${skill.skillLimit}, refs ${skill.references.count} 份/${skill.references.chars} 字符`);
  }
  lines.push(`文档（README/CHANGELOG/SKILLS.md/docs）：${summary.docsFiles} 份，共 ${summary.docsChars} 字符`);
  for (const doc of report.docs) lines.push(`  ${doc.path} ${doc.chars} 字符`);
  if (report.violations.length) {
    lines.push(`违规 ${report.violations.length} 项：`);
    for (const v of report.violations) lines.push(`  - ${v.path}: ${v.metric}=${v.value} > ${v.limit}`);
  } else {
    lines.push('违规：0');
  }
  lines.push('说明：本脚本只做盘点与预算告警；删留规则、代码化与 A/B/C 盲法消融见 references/context-audit.md。');
  return lines.join('\n');
}

function positiveNumber(value, name, fallback) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`--${name} 需要正数`);
  return Math.floor(n);
}

export function runCli(argv = process.argv.slice(2)) {
  const cli = parseCli(argv);
  const root = typeof cli.root === 'string' ? cli.root : process.cwd();
  const thresholds = {
    description: positiveNumber(cli['max-desc'], 'max-desc', DEFAULT_THRESHOLDS.description),
    skill: positiveNumber(cli['max-skill'], 'max-skill', DEFAULT_THRESHOLDS.skill),
    agents: positiveNumber(cli['max-agents'], 'max-agents', DEFAULT_THRESHOLDS.agents),
  };
  const report = scanContext({ root, thresholds });
  const output = cli.json ? JSON.stringify(report, null, 2) : formatContextAudit(report);
  if (cli.out) {
    if (typeof cli.out !== 'string') throw new Error('--out 需要文件路径');
    writeText(cli.out, `${output}\n`);
  } else {
    process.stdout.write(`${output}\n`);
  }
  if (cli.check && report.violations.length) process.exitCode = 1;
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
