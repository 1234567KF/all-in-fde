#!/usr/bin/env node
/**
 * gen-manual — 验收手册由场景生成，不手写（v0.8.0 复盘 R4；v0.9.0 复盘② R16 强化）。
 *
 * 事故背景：手册写了实际点不到的步骤（漏分派、漏注册入口），客户照着做卡住；
 * 手册与场景两处各写字段说明，必然漂移。
 * 规则：每个 UI 场景声明 humanSteps（动作/字段表/预期），字段表就是场景里的输入定义，
 * 手册由本脚本渲染；发布前跑一次 headed 录制，截图与手册同源，抽查 5 处按钮文案逐字相同。
 * 手写段落一律视为待办缺陷。
 *
 * 用法：node scripts/gen-manual.mjs --data <scenarios.json> --out <验收手册.md>
 *
 * scenarios.json 形状：
 * {
 *   "project": "项目名",
 *   "scenarios": [
 *     { "id": "S-01", "name": "运营分派评审", "role": "运营", "entry": "/login",
 *       "steps": [ { "do": "点击「分派」", "visible": "分派按钮", "input": "选择评审员（选择器）", "expect": "列表出现该评审员的待办",
 *                    "fields": [ { "name": "评审员", "example": "张三", "meaning": "从在职评审员中选择，不是手填 ID" } ] } ],
 *       "screenshots": [".fde-tmp/e2e/S-01-step3.png"] }
 *   ]
 * }
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const argv = process.argv.slice(2);
const val = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const dataPath = val('--data');
const outPath = val('--out');

if (!dataPath || !outPath) {
  console.error('用法：node scripts/gen-manual.mjs --data <scenarios.json> --out <验收手册.md>');
  process.exit(2);
}

let data;
try {
  data = JSON.parse(readFileSync(resolve(dataPath), 'utf8').replace(/^\uFEFF/, ''));
} catch (e) {
  console.error(`ERROR 无法解析 ${dataPath}：${e.message}`);
  process.exit(2);
}

const scenarios = Array.isArray(data.scenarios) ? data.scenarios : [];
if (scenarios.length === 0) {
  console.error('ERROR scenarios 为空：手册必须来自真实执行过的场景，不许手写空壳');
  process.exit(1);
}

const errors = [];
for (const s of scenarios) {
  if (!s.name || !s.role) errors.push(`场景 ${s.id || '?'} 缺 name/role`);
  if (!Array.isArray(s.steps) || s.steps.length === 0) errors.push(`场景 ${s.id || '?'} 缺 steps`);
  for (const [i, st] of (s.steps || []).entries()) {
    if (!st.do || !st.expect) errors.push(`场景 ${s.id || '?'} 第 ${i + 1} 步缺 do/expect（每步必须可执行、可判定）`);
    // R16：有输入的步骤必须带字段表（名/示例值/含义），字段定义单源在场景里
    if (st.input && (!Array.isArray(st.fields) || st.fields.length === 0)) {
      errors.push(`场景 ${s.id || '?'} 第 ${i + 1} 步有输入但缺 fields 字段表（name/example/meaning）——字段说明不许手册另写一份`);
    }
    for (const [j, fd] of (st.fields || []).entries()) {
      if (!fd.name || !fd.example || !fd.meaning) errors.push(`场景 ${s.id || '?'} 第 ${i + 1} 步字段 ${j + 1} 缺 name/example/meaning`);
    }
  }
}
if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  process.exit(1);
}

const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const lines = [];
lines.push(`# ${data.project || '项目'} 验收手册`);
lines.push('');
lines.push('> 本手册由 UI 场景的 humanSteps 渲染生成（gen-manual.mjs），与 headed 录制截图同源。');
lines.push('> 每一步都来自一次真实执行；照着点不到 = 缺陷，不是手册问题。');
lines.push('');
for (const s of scenarios) {
  lines.push(`## ${s.id ? s.id + ' · ' : ''}${s.name}`);
  lines.push('');
  lines.push(`- 角色：${s.role}`);
  if (s.entry) lines.push(`- 入口：${s.entry}`);
  lines.push('');
  lines.push('| 步 | 动作 | 可见文案/控件 | 输入 | 预期结果 |');
  lines.push('| --- | --- | --- | --- | --- |');
  s.steps.forEach((st, i) => {
    lines.push(`| ${i + 1} | ${esc(st.do)} | ${esc(st.visible)} | ${esc(st.input)} | ${esc(st.expect)} |`);
  });
  // R16：字段表紧随步骤表渲染，与场景输入定义同源
  const stepsWithFields = s.steps.map((st, i) => ({ st, i })).filter(({ st }) => Array.isArray(st.fields) && st.fields.length);
  if (stepsWithFields.length) {
    lines.push('');
    lines.push('### 字段说明（与场景输入定义同源）');
    for (const { st, i } of stepsWithFields) {
      lines.push('');
      lines.push(`第 ${i + 1} 步「${st.do}」：`);
      lines.push('');
      lines.push('| 字段 | 示例值 | 含义 |');
      lines.push('| --- | --- | --- |');
      for (const fd of st.fields) lines.push(`| ${esc(fd.name)} | ${esc(fd.example)} | ${esc(fd.meaning)} |`);
    }
  }
  if (Array.isArray(s.screenshots) && s.screenshots.length) {
    lines.push('');
    lines.push('截图（headed 录制）：');
    for (const p of s.screenshots) lines.push(`- ![${s.name}](${p})`);
  }
  lines.push('');
}
lines.push(`---`);
lines.push(`生成时间：${new Date().toLocaleString('zh-CN')} · 场景数：${scenarios.length}`);

mkdirSync(dirname(resolve(outPath)), { recursive: true });
writeFileSync(resolve(outPath), lines.join('\n') + '\n', 'utf8');
console.log(`已生成验收手册：${resolve(outPath)}（${scenarios.length} 个场景）`);
