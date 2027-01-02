#!/usr/bin/env node
/**
 * qoder-cn-agents — 把 qoder/fde-team/roles/*.md 安装为 QoderCN 自定义 Agent。
 * QoderCN 会周期扫描 <配置根>/agents/*.md 并自动发现，无需在界面重复配置。
 *
 * 用法：
 *   node scripts/qoder-cn-agents.mjs            安装/刷新三个 Agent（幂等）
 *   node scripts/qoder-cn-agents.mjs --check    只读核验；有缺失/冲突退出非 0
 *   node scripts/qoder-cn-agents.mjs --remove   只删本脚本生成的文件，不碰其他 Agent
 *   node scripts/qoder-cn-agents.mjs --dry-run  只打印将执行的动作
 *
 * 选项：--home DIR   指定 QoderCN 配置根（默认 QODER_HOME / QODER_CONFIG_DIR / ~/.qoder-cn）
 * 退出码：0 通过；1 失败或存在冲突；2 参数错误。
 */
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qoderHome } from './lib/host.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rolesRoot = join(repoRoot, 'qoder', 'fde-team', 'roles');
const argv = process.argv.slice(2);
const has = (name) => argv.includes(name);
const valueOf = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};

if (has('--help') || has('-h')) {
  console.log('用法：node scripts/qoder-cn-agents.mjs [--check | --remove] [--dry-run] [--home DIR]');
  process.exit(0);
}

const checkOnly = has('--check');
const remove = has('--remove');
const dryRun = has('--dry-run');
const home = resolve(valueOf('--home') || qoderHome());
const targetRoot = join(home, 'agents');
const MARKER = '<!-- managed-by: all-in-fde scripts/qoder-cn-agents.mjs -->';

const ROLES = [
  {
    file: 'fde-lead.md',
    name: 'FDE 主控',
    skills: ['all-in-fde', 'token-budget', 'kf-research-router'],
  },
  {
    file: 'fde-worker.md',
    name: 'FDE 逐单',
    skills: ['ponytail', 'token-budget'],
  },
  {
    file: 'fde-qa.md',
    name: 'FDE 验收',
    skills: ['token-budget'],
  },
];

function parseRole(file) {
  const raw = readFileSync(join(rolesRoot, file), 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`角色文件缺少 frontmatter：${file}`);
  const description = match[1].match(/^description:\s*(.+)$/m)?.[1]?.trim();
  if (!description) throw new Error(`角色文件缺少 description：${file}`);
  return { description, body: match[2].trim() };
}

function render(role) {
  const { description, body } = parseRole(role.file);
  const skills = role.skills.map((s) => `  - ${s}`).join('\n');
  return `---\nname: ${role.name}\ndescription: ${description}\nskills:\n${skills}\n---\n\n${body}\n\n${MARKER}\n`;
}

function isManaged(path) {
  return existsSync(path) && readFileSync(path, 'utf8').includes(MARKER);
}

function main() {
  if (!existsSync(rolesRoot)) {
    console.error(`未找到角色目录：${rolesRoot}（请在 all-in-fde 仓库根运行）`);
    process.exit(1);
  }
  console.log(`仓库：${repoRoot}`);
  console.log(`QoderCN Agent 目录：${targetRoot}`);

  if (remove) {
    let removed = 0;
    for (const role of ROLES) {
      const dest = join(targetRoot, role.file);
      if (!isManaged(dest)) continue;
      if (dryRun) console.log(`[dry-run] 移除 ${dest}`);
      else {
        unlinkSync(dest);
        console.log(`已移除 ${dest}`);
      }
      removed += 1;
    }
    console.log(`共移除 ${removed} 个 Agent 定义（未触碰其他 Agent）。`);
    return;
  }

  const problems = [];
  let ok = 0;
  let changed = 0;

  for (const role of ROLES) {
    const dest = join(targetRoot, role.file);
    const content = render(role);
    if (existsSync(dest)) {
      const current = readFileSync(dest, 'utf8').replace(/\r\n/g, '\n');
      if (current === content) {
        ok += 1;
        continue;
      }
      if (!current.includes(MARKER)) {
        problems.push(`冲突：${dest} 已存在且不是本脚本生成的文件，不覆盖`);
        continue;
      }
      if (checkOnly) {
        problems.push(`过期：${dest} 与仓库角色正文不一致`);
        continue;
      }
      if (!dryRun) writeFileSync(dest, content, 'utf8');
      console.log(`${dryRun ? '[dry-run] ' : ''}刷新 Agent：${dest}`);
      changed += 1;
      continue;
    }
    if (checkOnly) {
      problems.push(`缺失：${dest} 未安装`);
      continue;
    }
    if (!dryRun) {
      mkdirSync(targetRoot, { recursive: true });
      writeFileSync(dest, content, 'utf8');
    }
    console.log(`${dryRun ? '[dry-run] ' : ''}安装 Agent：${dest}`);
    changed += 1;
  }

  if (problems.length) {
    console.error(`\n发现 ${problems.length} 个问题：`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  if (checkOnly) {
    console.log(`通过：${ok}/${ROLES.length} 个 FDE Agent 定义正确。`);
  } else {
    console.log(`完成：正确 ${ok} 个，新建/刷新 ${changed} 个，共 ${ROLES.length} 个 Agent。`);
    console.log('QoderCN 会自动扫描该目录（约 1 分钟内生效），在「设置 > Agent」中可见。');
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
