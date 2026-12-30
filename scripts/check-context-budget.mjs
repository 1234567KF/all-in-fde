#!/usr/bin/env node
/** 仓库级入口：运行 token-budget 的上下文盘点与预算检查。 */
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(repoRoot, '.dsh', 'skills', 'token-budget', 'scripts', 'context-audit.mjs');
const result = spawnSync(process.execPath, [script, '--root', repoRoot, '--check', ...process.argv.slice(2)], { stdio: 'inherit' });
if (result.error) {
  console.error(result.error.message);
  process.exit(2);
}
process.exit(result.status ?? 1);
