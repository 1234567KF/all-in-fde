#!/usr/bin/env node
/**
 * qoder-cn-link — 把本仓库 .dsh/skills/* 通过链接挂到宿主全局技能目录。
 * 技能源码只有 .dsh/skills 一份，链接指向仓库，改仓库即全局同步。
 *
 * 用法：
 *   node scripts/qoder-cn-link.mjs            建/刷新链接（幂等，默认 QoderCN）
 *   node scripts/qoder-cn-link.mjs --check    只读核验；有缺失/冲突退出非 0
 *   node scripts/qoder-cn-link.mjs --remove   只删指向本仓库的链接，不碰真实目录
 *   node scripts/qoder-cn-link.mjs --dry-run  只打印将执行的动作
 *
 * 选项：
 *   --host auto|qoder-cn|dsh|both   目标宿主（默认 qoder-cn）；auto 按环境变量判定，both 同时管理两处
 *   --home DIR                 指定 QoderCN 配置根（仅 --host qoder-cn 可用）
 *                              默认 QODER_HOME / QODER_CONFIG_DIR / ~/.qoder-cn
 * 退出码：0 通过；1 失败或存在冲突；2 参数错误。
 */
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { hostName, qoderHome } from './lib/host.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillsRoot = join(repoRoot, '.dsh', 'skills');
const argv = process.argv.slice(2);
const has = (name) => argv.includes(name);
const valueOf = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};

if (has('--help') || has('-h')) {
  console.log('用法：node scripts/qoder-cn-link.mjs [--check | --remove] [--dry-run] [--host auto|qoder-cn|dsh|both] [--home DIR]');
  process.exit(0);
}

const checkOnly = has('--check');
const remove = has('--remove');
const dryRun = has('--dry-run');
const hostRaw = valueOf('--host') || 'qoder-cn';
if (!['auto', 'qoder-cn', 'dsh', 'both'].includes(hostRaw)) {
  console.error(`--host 只能是 auto|qoder-cn|dsh|both，收到：${hostRaw}`);
  process.exit(2);
}
const hostArg = hostRaw === 'auto' ? hostName() : hostRaw;
const homeArg = valueOf('--home');
if (homeArg && hostArg !== 'qoder-cn') {
  console.error('--home 仅配合 --host qoder-cn 使用；DSH 固定为 ~/.dsh/skills');
  process.exit(2);
}
const targets = [];
if (hostArg === 'qoder-cn' || hostArg === 'both') {
  const root = resolve(homeArg || qoderHome());
  targets.push({ label: 'QoderCN', targetRoot: join(root, 'skills') });
}
if (hostArg === 'dsh' || hostArg === 'both') {
  targets.push({ label: 'DSH', targetRoot: join(homedir(), '.dsh', 'skills') });
}
const linkType = process.platform === 'win32' ? 'junction' : 'dir';
const sep = process.platform === 'win32' ? '\\' : '/';

function norm(p) {
  const n = resolve(String(p).replace(/^\\\\\?\\/, ''));
  return process.platform === 'win32' ? n.toLowerCase() : n;
}

function skillNames() {
  if (!existsSync(skillsRoot)) return [];
  return readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsRoot, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

/** 链接目标文本；不是链接（不存在或真实目录/文件）返回 false。 */
function linkTarget(p) {
  let st;
  try {
    st = lstatSync(p);
  } catch {
    return false;
  }
  if (!st.isSymbolicLink()) return false;
  try {
    return String(readlinkSync(p)).replace(/^\\\\\?\\/, '');
  } catch {
    return false;
  }
}

function pointsIntoRepo(p) {
  const t = linkTarget(p);
  return t !== false && norm(t).startsWith(norm(skillsRoot) + sep);
}

function removeLink(p) {
  if (process.platform === 'win32') rmdirSync(p);
  else unlinkSync(p);
}

function runRemove(names) {
  let removed = 0;
  for (const { label, targetRoot } of targets) {
    console.log(`\n${label} 技能目录：${targetRoot}`);
    for (const name of names) {
      const dest = join(targetRoot, name);
      if (pointsIntoRepo(dest)) {
        if (dryRun) console.log(`[dry-run] 移除 ${dest}`);
        else {
          removeLink(dest);
          console.log(`已移除 ${dest}`);
        }
        removed += 1;
      }
    }
    if (existsSync(targetRoot)) {
      for (const entry of readdirSync(targetRoot)) {
        if (names.includes(entry)) continue;
        const dest = join(targetRoot, entry);
        if (pointsIntoRepo(dest)) {
          if (dryRun) console.log(`[dry-run] 移除陈旧链接 ${dest}`);
          else {
            removeLink(dest);
            console.log(`已移除陈旧链接 ${dest}`);
          }
          removed += 1;
        }
      }
    }
  }
  console.log(`\n共移除 ${removed} 条链接（未触碰真实目录与其他链接）。`);
}

function runLink(names) {
  const problems = [];
  let allOk = 0;
  let allChanged = 0;

  for (const { label, targetRoot } of targets) {
    console.log(`\n${label} 技能目录：${targetRoot}`);
    let ok = 0;
    let changed = 0;
    const targetProblems = [];

    for (const name of names) {
      const src = join(skillsRoot, name);
      const dest = join(targetRoot, name);
      const t = linkTarget(dest);
      if (t === false) {
        if (existsSync(dest) || lstatExists(dest)) {
          targetProblems.push(`冲突：${dest} 已存在且不是链接（真实目录/文件），不覆盖`);
          continue;
        }
        if (checkOnly) {
          targetProblems.push(`缺失：${dest} 未链接`);
          continue;
        }
        if (!dryRun) {
          mkdirSync(targetRoot, { recursive: true });
          symlinkSync(src, dest, linkType);
        }
        console.log(`${dryRun ? '[dry-run] ' : ''}新建链接：${dest} -> ${src}`);
        changed += 1;
        continue;
      }
      if (norm(t) === norm(src)) {
        ok += 1;
        continue;
      }
      if (pointsIntoRepo(dest)) {
        if (checkOnly) {
          targetProblems.push(`指向错误：${dest} -> ${t}`);
          continue;
        }
        if (!dryRun) {
          removeLink(dest);
          symlinkSync(src, dest, linkType);
        }
        console.log(`${dryRun ? '[dry-run] ' : ''}刷新链接：${dest} -> ${src}`);
        changed += 1;
        continue;
      }
      targetProblems.push(`冲突：${dest} 是指向其他位置的链接（-> ${t}），不覆盖`);
    }

    if (targetProblems.length) {
      console.error(`  ${label} 发现 ${targetProblems.length} 个问题：`);
      for (const p of targetProblems) console.error(`    - ${p}`);
      problems.push(...targetProblems);
    } else if (checkOnly) {
      console.log(`  ${label} 通过：${ok}/${names.length} 个技能链接正确。`);
    } else {
      console.log(`  ${label} 完成：正确 ${ok} 个，新建/刷新 ${changed} 个，共 ${names.length} 个技能。`);
    }
    allOk += ok;
    allChanged += changed;
  }

  if (problems.length) {
    console.error(`\n发现 ${problems.length} 个问题。`);
    process.exit(1);
  }
  if (checkOnly) {
    console.log(`\n总通过：${allOk}/${names.length * targets.length} 个技能链接正确（${targets.length} 个宿主目录）。`);
  } else {
    console.log(`\n总完成：正确 ${allOk} 个，新建/刷新 ${allChanged} 个，共 ${names.length * targets.length} 条（${targets.length} 个宿主目录）。`);
  }
}

function main() {
  if (!existsSync(skillsRoot)) {
    console.error(`未找到技能目录：${skillsRoot}（请在 all-in-fde 仓库根运行）`);
    process.exit(1);
  }
  const names = skillNames();
  console.log(`仓库：${repoRoot}`);
  if (remove) runRemove(names);
  else runLink(names);
}

function lstatExists(p) {
  try {
    lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
