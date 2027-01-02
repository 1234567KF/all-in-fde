#!/usr/bin/env node
/**
 * all-in-fde 安装器：检查前置、安装脚手架依赖与 dsh-cost、跑仓库自检。
 *
 * 用法：
 *   node scripts/install.mjs                 安装/更新（幂等；宿主自动判定）
 *   node scripts/install.mjs --check         只检查，不修改文件
 *   node scripts/install.mjs --force         强制重装脚手架依赖
 *   node scripts/install.mjs --no-dsh-cost   跳过全局 dsh-cost 安装
 *   node scripts/install.mjs --host dsh|qoder-cn|auto  指定宿主（默认 auto）
 *   node scripts/install.mjs --help          显示帮助
 *
 * 退出码：0 就绪；1 安装或自检失败；2 缺前置（Node/Bun/Python）或参数错误。
 */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hostHomes, hostName } from './lib/host.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const help = argv.includes('--help') || argv.includes('-h');
const checkOnly = argv.includes('--check');
const force = argv.includes('--force');
const noDshCost = argv.includes('--no-dsh-cost');
const hostIndex = argv.indexOf('--host');
const hostFlag = hostIndex >= 0 ? argv[hostIndex + 1] || '' : 'auto';
if (!['auto', 'dsh', 'qoder-cn'].includes(hostFlag)) {
  console.error(`--host 只能是 auto|dsh|qoder-cn，收到：${hostFlag || '(空)'}`);
  process.exit(2);
}
const host = hostFlag === 'auto' ? hostName() : hostFlag;

const MIN_NODE_MAJOR = 20;
const MIN_PYTHON = [3, 10];

function printHelp() {
  console.log(`all-in-fde 安装器

用法：
  node scripts/install.mjs                 安装/更新（幂等；宿主自动判定）
  node scripts/install.mjs --check         只检查，不修改文件
  node scripts/install.mjs --force         强制重装脚手架依赖
  node scripts/install.mjs --no-dsh-cost   跳过全局 dsh-cost 安装
  node scripts/install.mjs --host auto|dsh|qoder-cn  指定宿主（默认 auto）
  node scripts/install.mjs --help          显示帮助

前置：Node.js >= ${MIN_NODE_MAJOR}、Bun、Python >= ${MIN_PYTHON.join('.')}、Git（克隆/更新用）。
安装器负责仓库内依赖与自检；缺系统工具时，由 AI 按 INSTALL.md 先安装再重跑。
DSH 预设包注册需要 AI 用 plugin_manager 完成，见 INSTALL.md 的 DSH 分支；QoderCN 宿主安装器会自动建全局技能链接并安装三个 FDE 自定义 Agent。`);
}

function skillCount() {
  const root = join(repoRoot, '.dsh', 'skills');
  if (!existsSync(root)) return 0;
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'SKILL.md')))
    .length;
}

function runStep(label, cmd, args) {
  console.log(`\n== ${label} ==`);
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const result = spawnSync(cmd, args, { cwd: repoRoot, stdio: 'inherit' });
  if (result.error) {
    console.error(`失败：${label}（${result.error.message}）`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`失败：${label}（退出码 ${result.status ?? 1}）`);
    process.exit(1);
  }
}

function resolveBun() {
  const exe = process.platform === 'win32' ? 'bun.exe' : 'bun';
  const candidates = [
    process.env.BUN_INSTALL ? join(process.env.BUN_INSTALL, 'bin', exe) : null,
    join(homedir(), '.bun', 'bin', exe),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return 'bun';
}

function findPython() {
  const candidates = [];
  if (process.env.PYTHON) candidates.push([process.env.PYTHON, []]);
  if (process.platform === 'win32') {
    candidates.push(['py', ['-3']], ['python', []], ['python3', []]);
  } else {
    candidates.push(['python3', []], ['python', []]);
  }
  for (const [cmd, prefix] of candidates) {
    const result = spawnSync(cmd, [...prefix, '--version'], { encoding: 'utf8' });
    if (result.status !== 0) continue;
    const text = `${result.stdout || ''} ${result.stderr || ''}`;
    const match = text.match(/Python\s+(\d+)\.(\d+)(?:\.(\d+))?/i);
    if (!match) continue;
    const major = Number(match[1]);
    const minor = Number(match[2]);
    if (major > MIN_PYTHON[0] || (major === MIN_PYTHON[0] && minor >= MIN_PYTHON[1])) {
      return { cmd, prefix, version: `${major}.${minor}.${match[3] || 0}` };
    }
  }
  return null;
}

function findGit() {
  const result = spawnSync('git', ['--version'], { encoding: 'utf8' });
  if (result.status !== 0) return null;
  return String(result.stdout || '').trim();
}

function hasPythonModules(python, modules) {
  const result = spawnSync(python.cmd, [...python.prefix, '-c', `import ${modules.join(', ')}`], {
    encoding: 'utf8',
  });
  return result.status === 0;
}

function findMineru() {
  const exe = process.platform === 'win32' ? 'mineru-kit.exe' : 'mineru-kit';
  const candidates = [
    process.env.MINERU_KIT,
    join(homedir(), '.local', 'bin', exe),
    'mineru-kit',
  ].filter(Boolean);
  for (const candidate of candidates) {
    const result = spawnSync(candidate, ['version', '--json'], { encoding: 'utf8' });
    if (result.status === 0) return candidate;
  }
  return null;
}

function findAnySearch() {
  const wrapper = join(repoRoot, '.dsh', 'skills', 'kf-research-router', 'scripts', 'as.mjs');
  if (!existsSync(wrapper)) return null;
  const result = spawnSync(process.execPath, [wrapper, '--which'], { encoding: 'utf8' });
  if (result.status !== 0) return null;
  const match = String(result.stdout || '').match(/AnySearch client:\s*(v[^\s（(]+)/);
  return match ? match[1] : 'vendored';
}

function resolveCostHome() {
  if (process.env.DSH_COST_HOME) return process.env.DSH_COST_HOME;
  for (const root of hostHomes()) {
    const dir = join(root, 'dsh-cost');
    if (existsSync(dir)) return dir;
  }
  return join(hostHomes()[0], 'dsh-cost');
}

function printOptionalCapabilities(python) {
  console.log('\n== 可选能力（不影响核心安装） ==');
  const docxDeps = hasPythonModules(python, ['docx', 'pypandoc', 'requests', 'openpyxl', 'markdown', 'pymdownx']);
  console.log(`- Word/PDF 导出依赖（python-docx/pypandoc/...）：${docxDeps ? '已装' : '未装（首次用 kf-markdown-to-docx 时安装）'}`);
  const mineru = findMineru();
  console.log(`- PDF 解析（mineru-kit）：${mineru ? `已装（${mineru}）` : '未装（首次用 kf-pdf-reader 时安装）'}`);
  const anysearch = findAnySearch();
  console.log(`- 调研检索（AnySearch）：${anysearch ? `已内置 ${anysearch}，随 kf-research-router 分发（Node 零依赖，匿名可用）` : '缺失（技能包不完整，重新克隆或复制 .dsh/skills/kf-research-router）'}`);
  const uv = spawnSync('uv', ['--version'], { encoding: 'utf8' });
  console.log(`- uv：${uv.status === 0 ? String(uv.stdout || '').trim() : '未装（可选）'}`);
  const costHome = resolveCostHome();
  const costReady = existsSync(join(costHome, 'bin', 'dsh-cost.mjs'));
  console.log(`- dsh-cost 全局安装：${costReady ? costHome : '未装（核心可用 vendor；跨项目 watch 可运行 token-budget/scripts/install.mjs）'}`);
  console.log('- PPTX 生成（pptxgenjs）：按项目安装（可选）');
}

function main() {
  if (help) {
    printHelp();
    return;
  }

  console.log('all-in-fde 安装器');
  console.log(`仓库：${repoRoot}`);
  console.log(`宿主：${host}${hostFlag === 'auto' ? '（自动判定）' : ''}`);
  console.log(`模式：${checkOnly ? '只检查（不修改）' : '安装/更新'}`);

  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < MIN_NODE_MAJOR) {
    console.error(`需要 Node.js >= ${MIN_NODE_MAJOR}，当前 ${process.version}。先升级 Node.js，再重跑。`);
    process.exit(2);
  }
  console.log(`Node.js ${process.version} ✓`);

  const required = [
    '.dsh/skills/all-in-fde/SKILL.md',
    '.dsh/bundles/fde-presets/package.json',
    '.dsh/starter/liquid-glass-starter/package.json',
    'scripts/bootstrap.mjs',
    '.dsh/skills/token-budget/scripts/doctor.mjs',
    '.dsh/skills/token-budget/scripts/install.mjs',
    '.dsh/skills/kf-research-router/scripts/as.mjs',
    '.dsh/skills/kf-research-router/vendor/anysearch/scripts/anysearch_cli.js',
    'scripts/sync-index.mjs',
    'scripts/check-skills.mjs',
    'scripts/check-links.mjs',
    'scripts/check-context-budget.mjs',
    'scripts/qoder-cn-link.mjs',
    'scripts/qoder-cn-agents.mjs',
    'scripts/lib/host.mjs',
    'qoder/fde-team/roles/fde-lead.md',
  ];
  const missing = required.filter((file) => !existsSync(join(repoRoot, file)));
  if (missing.length) {
    console.error('仓库不完整，缺少：');
    for (const file of missing) console.error(`  - ${file}`);
    console.error('请确认在 all-in-fde 仓库根目录运行，或重新克隆仓库。');
    process.exit(1);
  }

  const bun = resolveBun();
  const bunCheck = spawnSync(bun, ['--version'], { encoding: 'utf8' });
  if (bunCheck.status !== 0) {
    console.error('缺少 Bun。先安装，再重跑本脚本：');
    console.error('  Windows: powershell -c "irm bun.sh/install.ps1 | iex"');
    console.error('  macOS/Linux: curl -fsSL https://bun.sh/install | bash');
    console.error('装完新开一个终端刷新 PATH；Windows 若 bun.ps1 被拦截，安装器会优先使用 ~/.bun/bin/bun.exe。');
    process.exit(2);
  }
  console.log(`Bun ${String(bunCheck.stdout || '').trim()} ✓`);

  const python = findPython();
  if (!python) {
    console.error(`缺少 Python >= ${MIN_PYTHON.join('.')}。先安装 Python，再重跑本脚本：`);
    console.error('  Windows: winget install -e --id Python.Python.3.12');
    console.error('  macOS: brew install python@3.12');
    console.error('  Linux: 用系统包管理器安装 python3（>= 3.10）');
    process.exit(2);
  }
  console.log(`Python ${python.version} ✓`);

  const git = findGit();
  if (git) console.log(`${git} ✓`);
  else console.warn('Git 未找到：安装可继续，但克隆/更新仓库需要 Git。');

  if (checkOnly) {
    runStep('脚手架自检', process.execPath, ['scripts/bootstrap.mjs', '--check-only']);
  } else {
    const bootstrapArgs = ['scripts/bootstrap.mjs'];
    if (force) bootstrapArgs.push('--force');
    runStep('脚手架依赖与自检', process.execPath, bootstrapArgs);
    if (!noDshCost) {
      runStep('安装 dsh-cost', process.execPath, ['.dsh/skills/token-budget/scripts/install.mjs']);
    }
  }

  runStep('token-budget 依赖检查', process.execPath, ['.dsh/skills/token-budget/scripts/doctor.mjs']);
  runStep('技能元数据', process.execPath, ['scripts/check-skills.mjs']);
  runStep('Markdown 链接', process.execPath, [
    'scripts/check-links.mjs',
    'INSTALL.md',
    'README.md',
    'AGENTS.md',
    'docs',
    '.dsh/skills/all-in-fde',
  ]);
  runStep('上下文预算', process.execPath, ['scripts/check-context-budget.mjs']);

  const skills = skillCount();
  if (host === 'qoder-cn') {
    runStep('QoderCN 全局技能链接', process.execPath, [
      'scripts/qoder-cn-link.mjs',
      ...(checkOnly ? ['--check'] : []),
    ]);
    runStep('QoderCN FDE 自定义 Agent', process.execPath, [
      'scripts/qoder-cn-agents.mjs',
      ...(checkOnly ? ['--check'] : []),
    ]);
  }

  printOptionalCapabilities(python);

  console.log('\n== 完成 ==');
  console.log(checkOnly ? '检查通过；未修改任何文件。' : '核心安装完成。');
  console.log('下一步：');
  if (host === 'qoder-cn') {
    console.log(`  1. 新开 QoderCN 会话，确认全局技能列表中已出现 ${skills} 个技能。`);
    console.log('  2. 约 1 分钟后在「设置 > Agent」确认「FDE 主控 / 逐单 / 验收」三个自定义 Agent 已就绪。');
  } else {
    const bundlePath = join(repoRoot, '.dsh', 'bundles', 'fde-presets');
    console.log(`  1. 用 plugin_manager 注册预设包（目标：${bundlePath}；见 INSTALL.md 的 DSH 分支）。`);
    console.log(`  2. 新开会话，确认预设下拉出现「FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算」，起项目选「FDE 主控」。`);
  }
  console.log(`  3. 本仓库共 ${skills} 个技能；QoderCN 与 DSH 全局链接可用 node scripts/qoder-cn-link.mjs --host both --check 核验。`);
  const costHome = resolveCostHome();
  const costBin = join(costHome, 'bin', 'dsh-cost.mjs');
  if (existsSync(costBin)) {
    console.log(`  4. 可选：启动计费同步：node "${costBin}" watch`);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
