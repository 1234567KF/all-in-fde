#!/usr/bin/env node
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lintKnowledgeBase } from './lint_kb.mjs';

const script = fileURLToPath(new URL('./lint_kb.mjs', import.meta.url));
const NOW = '2026-12-30';

function page(fields, body) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      lines.push(`${key}:`);
      for (const item of value) lines.push(`  - ${item}`);
    } else {
      lines.push(`${key}: ${value}`);
    }
  }
  lines.push('---', body.trim(), '');
  return lines.join('\n');
}

function baseFields(overrides = {}) {
  return {
    title: 'Demo',
    type: 'concept',
    sources: ['raw/a.md'],
    related: ['"[[beta]]"'],
    created: '2026-12-01',
    updated: '2026-12-20',
    confidence: 'high',
    ...overrides,
  };
}

function fixture(kind) {
  const root = mkdtempSync(join(tmpdir(), 'kb-lint-'));
  const kb = join(root, 'kb');
  mkdirSync(join(kb, 'raw'), { recursive: true });
  mkdirSync(join(kb, 'wiki', 'concepts'), { recursive: true });
  mkdirSync(join(kb, 'wiki', 'meta'), { recursive: true });
  writeFileSync(join(kb, 'raw', 'a.md'), '# A\n');
  if (kind === 'valid') {
    writeFileSync(join(kb, 'wiki', 'concepts', 'alpha.md'), page(baseFields({ title: 'Alpha' }), 'Alpha. [[beta]]\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'beta.md'), page(baseFields({ title: 'Beta' }), 'Beta. [[alpha]]\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'meta', 'index.md'), '# Index\n- [[alpha]]\n- [[beta]]\n');
  } else {
    writeFileSync(join(kb, 'wiki', 'concepts', 'alpha.md'), page(baseFields({ title: 'Alpha' }), 'Alpha. [[beta]] [[missing-concept]] [[stale]] [[unindexed]] [[no-format]] [待人工审核]\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'beta.md'), page(baseFields({ title: 'Beta' }), 'Beta. [[alpha]]\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'orphan.md'), page(baseFields({ title: 'Orphan' }), 'Orphan.\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'stale.md'), page(baseFields({ title: 'Stale', updated: '2026-10-01', confidence: 'low', sources: ['raw/missing.md'] }), 'Stale.\n来源: raw/missing.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'unindexed.md'), page(baseFields({ title: 'Unindexed' }), 'Unindexed.\n来源: raw/a.md'));
    writeFileSync(join(kb, 'wiki', 'concepts', 'no-format.md'), 'No frontmatter.\n来源: raw/a.md\n');
    writeFileSync(join(kb, 'wiki', 'meta', 'index.md'), '# Index\n- [[alpha]]\n- [[beta]]\n- [[orphan]]\n- [[stale]]\n- [[no-format]]\n');
  }
  return { root, kb };
}

test('valid KB passes all 9 checks', () => {
  const { root } = fixture('valid');
  try {
    const report = lintKnowledgeBase({ root, now: NOW });
    assert.equal(report.ok, true);
    assert.equal(report.cache.contentPages, 2);
    assert.equal(report.counts.errors, 0);
    assert.equal(report.counts.warnings, 0);
    assert.equal(report.checks.length, 9);
    const proc = spawnSync(process.execPath, [script, '--root', root, '--now', NOW, '--json'], { encoding: 'utf8' });
    assert.equal(proc.status, 0, proc.stderr);
    assert.equal(JSON.parse(proc.stdout).ok, true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('lint catches mechanical issues and warns on human-review items', () => {
  const { root } = fixture('bad');
  try {
    const report = lintKnowledgeBase({ root, now: NOW });
    assert.equal(report.ok, false);
    const byId = Object.fromEntries(report.checks.map((check) => [check.id, check]));
    assert.ok(byId[1].errors >= 1, 'dead links');
    assert.ok(byId[2].findings.some((item) => item.path.endsWith('orphan.md')), 'orphan page');
    assert.ok(byId[3].warnings >= 1, 'pending conflict');
    assert.ok(byId[4].findings.some((item) => item.path.endsWith('stale.md')), 'stale page');
    assert.ok(byId[5].findings.some((item) => item.path.endsWith('stale.md')), 'missing source');
    assert.ok(byId[6].infos >= 1, 'missing concept');
    assert.ok(byId[7].findings.some((item) => item.path.endsWith('stale.md')), 'low confidence');
    assert.ok(byId[8].findings.some((item) => item.path.endsWith('unindexed.md')), 'index missing page');
    assert.ok(byId[9].findings.some((item) => item.path.endsWith('no-format.md') && item.message.includes('frontmatter')), 'missing frontmatter');

    const proc = spawnSync(process.execPath, [script, '--root', root, '--now', NOW, '--json', '--strict'], { encoding: 'utf8' });
    assert.equal(proc.status, 1);
    const parsed = JSON.parse(proc.stdout);
    assert.ok(parsed.counts.errors > 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
