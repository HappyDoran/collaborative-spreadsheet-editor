import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { codexAgentToml, createChecker, frontmatterErrors, moduleSpecifiers, parityErrors, parseFrontmatter, projectRuleErrors, specVersionErrors } from '../../scripts/check-structure.mjs';

const config = { scope: '@x', graph: { 'apps/web': ['@x/ui'], 'apps/server': [], 'packages/ui': [] }, browserOwners: ['apps/web', 'packages/ui'], serverPackages: ['fastify'] };
const { dependencyErrors, importErrors } = createChecker('/repo', config);

test('그래프 밖 내부 의존을 거부하고 허용된 의존은 통과한다', () => {
  assert.equal(dependencyErrors('apps/server', { '@x/ui': 'workspace:*' }).length, 1);
  assert.deepEqual(dependencyErrors('apps/web', { '@x/ui': 'workspace:*', react: '19' }), []);
});
test('workspace 탈출·src 직접 참조·동적 경로·브라우저의 서버 런타임을 거부한다', () => {
  for (const source of ["import a from '../../server/src/app.js'", "export * from '@x/ui/src/index'", "await import('@x/server')", "require('node:fs')", "import fs from 'fs'", "import f from 'fastify'", 'import(path)']) {
    assert.ok(importErrors('apps/web', 'apps/web/src/a.ts', source).length > 0, source);
  }
  assert.deepEqual(importErrors('apps/server', 'apps/server/src/a.ts', "import { b } from './b.js'"), []);
  assert.deepEqual(importErrors('apps/server', 'apps/server/src/a.ts', "import fs from 'node:fs'"), []);
});
test('규범 문서·skill frontmatter 누락과 이름 불일치를 잡는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'harness-'));
  try {
    writeFileSync(join(root, 'AGENTS.md'), '---\ntitle: 규범\nkind: rule\nlast_verified: 2026-01-01\n---\n# 규범\n');
    mkdirSync(join(root, 'docs'));
    writeFileSync(join(root, 'docs/a.md'), '# frontmatter 없음\n');
    writeFileSync(join(root, 'docs/b.md'), '---\ntitle: b\nkind: memo\nlast_verified: 2026-01-01\n---\n');
    mkdirSync(join(root, '.codex/skills/good'), { recursive: true });
    writeFileSync(join(root, '.codex/skills/good/SKILL.md'), '---\nname: other\ndescription: 설명\n---\n');
    const errors = frontmatterErrors(root);
    assert.equal(errors.length, 4, errors.join('\n'));
    assert.deepEqual(parseFrontmatter('---\nname: a\n---\n'), { name: 'a' });
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('버전 줄을 가진 기획 문서의 기록본 누락·불일치를 잡는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'harness-'));
  try {
    mkdirSync(join(root, 'docs/spec/history'), { recursive: true });
    const spec = '# 기획\n\n버전: 0.1.1\n\n- R1 요구\n';
    writeFileSync(join(root, 'docs/spec/기획서.md'), `---\ntitle: 기획\nkind: spec\nlast_verified: 2026-01-01\n---\n\n${spec}`);
    assert.equal(specVersionErrors(root).length, 1);
    writeFileSync(join(root, 'docs/spec/history/기획서_0.1.1.md'), `> 기록본 안내\n\n${spec.replace('R1', 'R2')}`);
    assert.equal(specVersionErrors(root).length, 1);
    writeFileSync(join(root, 'docs/spec/history/기획서_0.1.1.md'), `> 기록본 안내\n\n${spec}`);
    assert.deepEqual(specVersionErrors(root), []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('저장소 고유 규칙: 필수 문서·계층 import·내용·짝 테스트·금칙어·인라인 경로를 잡는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'harness-'));
  try {
    mkdirSync(join(root, 'core/src'), { recursive: true });
    mkdirSync(join(root, 'web/collab'), { recursive: true });
    writeFileSync(join(root, 'core/src/a.ts'), "import React from 'react';\nimport type { X } from '@/x';\nwindow.alert(1);\n");
    writeFileSync(join(root, 'core/src/index.ts'), "export * from './a';\n");
    writeFileSync(join(root, 'web/b.ts'), 'new BroadcastChannel("x");\n');
    writeFileSync(join(root, 'web/collab/c.ts'), 'new BroadcastChannel("x");\n');
    writeFileSync(join(root, 'terms'), '# 주석\nSecretName\n');
    writeFileSync(join(root, 'doc.md'), 'secretname 언급, `core/src/a.ts` 있음, `core/src/none.ts` 없음, `index.ts` 있음\n\n```\n`fenced/none.ts`\n```\n');
    const files = ['core/src/a.ts', 'core/src/index.ts', 'web/b.ts', 'web/collab/c.ts', 'doc.md'];
    const errors = projectRuleErrors(root, {
      requiredFiles: ['doc.md', 'missing.md'],
      importRules: [{ dir: 'core/src', forbid: /^react$/, message: 'ui' }, { dir: 'core/src', forbid: /^@\//, message: 'web' }],
      contentRules: [{ dir: 'core/src', pattern: /\bwindow\b/, message: 'global' }, { dir: 'web', pattern: /BroadcastChannel/, except: /^web\/collab\//, message: 'transport' }],
      pairedTests: [{ dir: 'core/src', skip: /(^|\/)index\.ts$|\.test\.ts$/ }],
      privateTermsFile: 'terms',
      inlinePaths: true,
    }, files);
    const expected = ['missing.md', 'ui (react)', 'web (@/x)', 'core/src/a.ts: global', 'web/b.ts: transport', 'a.test.ts', 'doc.md: 금칙어', 'core/src/none.ts'];
    for (const text of expected) assert.ok(errors.some(error => error.includes(text)), `${text}\n${errors.join('\n')}`);
    assert.equal(errors.length, expected.length, errors.join('\n'));
    assert.deepEqual(moduleSpecifiers('a.ts', "import a from 'x';\nexport * from 'y';\nawait import('z');\n"), ['x', 'y', 'z']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
test('이 저장소 설정: 테스트 배치·비공개 자료 금지 경로', async () => {
  const { default: repo } = await import('../../structure.config.mjs');
  const blocked = path => !repo.allowedPaths.some(p => p.test(path)) && repo.forbiddenPaths.some(p => p.test(path));
  for (const path of ['apps/web/src/a.test.ts', 'apps/web/src/b.spec.ts', 'packages/sheet-core/x.spec.ts', '.private/spec/원문.md', 'local.db', 'apps/web/.env.local']) assert.ok(blocked(path), path);
  for (const path of ['apps/web/e2e/edit.spec.ts', 'packages/sheet-core/src/address.test.ts', '.env.example']) assert.ok(!blocked(path), path);
});
test('Claude·Codex 짝: 역할 TOML 누락·불일치와 Claude 전용 skill을 잡는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'harness-'));
  try {
    const role = '---\nname: x-frontend\ndescription: 프론트\n---\n\n# 프론트\n';
    mkdirSync(join(root, '.codex/agents'), { recursive: true });
    writeFileSync(join(root, '.codex/agents/x-frontend.md'), role);
    assert.equal(parityErrors(root).length, 1, 'TOML 없음');
    writeFileSync(join(root, '.codex/agents/x-frontend.toml'), codexAgentToml(role));
    assert.deepEqual(parityErrors(root), []);
    writeFileSync(join(root, '.codex/agents/x-frontend.toml'), codexAgentToml(role.replace('프론트\n', '옛 판\n')));
    assert.equal(parityErrors(root).length, 1, 'md와 다른 TOML');
    writeFileSync(join(root, '.codex/agents/x-frontend.toml'), codexAgentToml(role));
    mkdirSync(join(root, '.claude/skills/only-claude'), { recursive: true });
    writeFileSync(join(root, '.claude/skills/only-claude/SKILL.md'), '---\nname: only-claude\n---\n');
    assert.match(parityErrors(root).join('\n'), /Claude 전용/);
    rmSync(join(root, '.claude/skills/only-claude/SKILL.md'));
    symlinkSync('../../../.codex/skills/only-claude/SKILL.md', join(root, '.claude/skills/only-claude/SKILL.md'));
    assert.deepEqual(parityErrors(root), []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
