#!/usr/bin/env node
/**
 * qoder-cn-link — 把本仓库 .dsh/skills/* 通过链接挂到 QoderCN 全局技能目录。
 * 技能源码只有 .dsh/skills 一份，链接指向仓库，改仓库即全局同步。
 *
 * 用法：
 *   node scripts/qoder-cn-link.mjs            建/刷新链接（幂等）
 *   node scripts/qoder-cn-link.mjs --check    只读核验；有缺失/冲突退出非 0
 *   node scripts/qoder-cn-link.mjs --remove   只删指向本仓库的链接，不碰真实目录
 *   node scripts/qoder-cn-link.mjs --dry-run  只打印将执行的动作
 *
 * 选项：--home DIR   指定 QoderCN 配置根（默认 QODER_HOME / QODER_CONFIG_DIR / ~/.qoder-cn）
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
import { fileURLToPath } from 'node:url';
import { qoderHome } from './lib/host.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillsRoot = join(repoRoot, '.dsh', 'skills');
const argv = process.argv.slice(2);
const has = (name) => argv.includes(name);
const valueOf = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};

if (has('--help') || has('-h')) {
  console.log('用法：node scripts/qoder-cn-link.mjs [--check | --remove] [--dry-run] [--home DIR]');
  process.exit(0);
}

const checkOnly = has('--check');
const remove = has('--remove');
const dryRun = has('--dry-run');
const home = resolve(valueOf('--home') || qoderHome());
const targetRoot = join(home, 'skills');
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

function main() {
  if (!existsSync(skillsRoot)) {
    console.error(`未找到技能目录：${skillsRoot}（请在 all-in-fde 仓库根运行）`);
    process.exit(1);
  }
  const names = skillNames();
  console.log(`仓库：${repoRoot}`);
  console.log(`QoderCN 技能目录：${targetRoot}`);

  if (remove) {
    let removed = 0;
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
    console.log(`共移除 ${removed} 条链接（未触碰真实目录与其他链接）。`);
    return;
  }

  const problems = [];
  let ok = 0;
  let changed = 0;

  for (const name of names) {
    const src = join(skillsRoot, name);
    const dest = join(targetRoot, name);
    const t = linkTarget(dest);
    if (t === false) {
      if (existsSync(dest) || lstatExists(dest)) {
        problems.push(`冲突：${dest} 已存在且不是链接（真实目录/文件），不覆盖`);
        continue;
      }
      if (checkOnly) {
        problems.push(`缺失：${dest} 未链接`);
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
        problems.push(`指向错误：${dest} -> ${t}`);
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
    problems.push(`冲突：${dest} 是指向其他位置的链接（-> ${t}），不覆盖`);
  }

  if (problems.length) {
    console.error(`\n发现 ${problems.length} 个问题：`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  if (checkOnly) {
    console.log(`通过：${ok}/${names.length} 个技能链接正确。`);
  } else {
    console.log(`完成：正确 ${ok} 个，新建/刷新 ${changed} 个，共 ${names.length} 个技能。`);
  }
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
