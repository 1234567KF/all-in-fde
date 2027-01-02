#!/usr/bin/env node
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseDescription, scanContext } from './context-audit.mjs';

const script = fileURLToPath(new URL('./context-audit.mjs', import.meta.url));

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'context-audit-'));
  mkdirSync(join(root, '.dsh', 'skills', 'demo', 'references'), { recursive: true });
  mkdirSync(join(root, 'docs'), { recursive: true });
  writeFileSync(join(root, 'AGENTS.md'), '# Agent\n\nkeep this short\n');
  writeFileSync(join(root, 'README.md'), '# Readme\n');
  writeFileSync(join(root, 'docs', 'guide.md'), '# Guide\n');
  writeFileSync(join(root, '.dsh', 'skills', 'demo', 'META.json'), JSON.stringify({ name: 'demo', version: '1.0.0' }));
  writeFileSync(join(root, '.dsh', 'skills', 'demo', 'references', 'a.md'), '# A\n');
  writeFileSync(join(root, '.dsh', 'skills', 'demo', 'SKILL.md'), [
    '---',
    'name: demo',
    'description: >-',
    '  Demo skill for context audit.',
    'metadata:',
    '  version: "1.0.0"',
    '---',
    '# Demo',
    'Body.',
    '',
  ].join('\n'));
  return root;
}

test('parseDescription 支持折叠块与引号', () => {
  assert.equal(parseDescription('---\ndescription: >-\n  hello\n  world\n---\n'), 'hello world');
  assert.equal(parseDescription('---\ndescription: "a: b"\n---\n'), 'a: b');
});

test('scanContext 盘点技能、description、references 与预算', () => {
  const root = fixture();
  try {
    const thresholds = { description: 40, skill: 300, agents: 30 };
    const report = scanContext({ root, thresholds });
    assert.equal(report.summary.skills, 1);
    assert.equal(report.skills[0].name, 'demo');
    assert.equal(report.skills[0].version, '1.0.0');
    assert.equal(report.skills[0].descriptionChars, [...'Demo skill for context audit.'].length);
    assert.equal(report.skills[0].references.count, 1);
    assert.equal(report.docs.length, 2);
    assert.equal(report.violations.length, 0);

    const over = scanContext({ root, thresholds: { description: 10, skill: 20, agents: 5 } });
    assert.equal(over.violations.length, 3);
    assert.ok(over.violations.some((v) => v.metric === 'description chars'));
    assert.ok(over.violations.some((v) => v.metric === 'SKILL.md chars'));
    assert.ok(over.violations.some((v) => v.metric === 'always-on chars'));

    const proc = spawnSync(process.execPath, [script, '--root', root, '--check', '--json'], { encoding: 'utf8' });
    assert.equal(proc.status, 0, proc.stderr);
    assert.equal(JSON.parse(proc.stdout).violations.length, 0);

    const bad = spawnSync(process.execPath, [script, '--root', root, '--check', '--json', '--max-desc', '10'], { encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.ok(JSON.parse(bad.stdout).violations.length > 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('scanContext 支持 META.json 的 contextBudget.skillChars 覆盖单技能预算', () => {
  const root = fixture();
  try {
    const metaFile = join(root, '.dsh', 'skills', 'demo', 'META.json');
    writeFileSync(metaFile, JSON.stringify({ name: 'demo', version: '1.0.0', contextBudget: { skillChars: 500, reason: '上游整份迁入' } }));
    const ok = scanContext({ root, thresholds: { description: 40, skill: 20, agents: 30 } });
    assert.equal(ok.skills[0].skillLimit, 500);
    assert.equal(ok.skills[0].skillOk, true);
    assert.equal(ok.violations.length, 0);

    writeFileSync(metaFile, JSON.stringify({ name: 'demo', version: '1.0.0', contextBudget: { skillChars: 10, reason: '故意收紧' } }));
    const over = scanContext({ root, thresholds: { description: 40, skill: 300, agents: 30 } });
    assert.equal(over.skills[0].skillLimit, 10);
    assert.ok(over.violations.some((v) => v.metric === 'SKILL.md chars' && v.limit === 10));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
