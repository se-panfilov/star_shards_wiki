import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  adapterProblems,
  configProblems,
  enginesProblems,
  frontmatter,
  installHookProblems,
  languageProblems,
  nvmrcProblems,
  obsidianSettings,
  skillProblems,
  structureProblems,
  workflowRuleProblems
} from '../../scripts/ci/config.mjs';

function temporary(t, prefix) {
  const directory = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

// Build Cyrillic text at run time, so that this source file stays in English.
const cyrillicWord = String.fromCodePoint(0x0442, 0x0435, 0x043a, 0x0441, 0x0442);

test('the current repository passes the configuration check', () => {
  assert.deepEqual(configProblems(), []);
});

test('installation hooks are rejected', () => {
  assert.deepEqual(installHookProblems({ scripts: { build: 'quartz build' } }), []);
  assert.equal(installHookProblems({ scripts: { postinstall: 'node x.js', prepare: 'node y.js' } }).length, 2);
});

test('generated output, personal Obsidian files, and private notes are rejected', () => {
  assert.deepEqual(structureProblems([...obsidianSettings, 'content/index.md', 'quartz.lock.json']), []);
  const files = [
    'public/index.html',
    '.quartz/plugins/x.js',
    'content/.obsidian/workspace.json',
    'content/.trash/a.md',
    'content/private/plot.md',
    'content/characters/Private/a.md',
    'content/media/a.mp3'
  ];
  assert.equal(structureProblems(files).length, files.length);
});

test('repository structure rejects lowercase rule files, dist, extra lockfiles, shell scripts, and binary assets', () => {
  assert.deepEqual(
    structureProblems([
      'AGENTS.md',
      'package-lock.json',
      'packages/demo/src/cli.ts',
      '.agents/skills/vendor/run.sh',
      '.agents/skills/vendor/CLAUDE.md',
      '.agents/skills/vendor/assets/mark.png',
      'docs/mark.svg'
    ]),
    []
  );
  const problems = structureProblems([
    'agents.md',
    'docs/AGENTS.md',
    'packages/demo/dist/src/cli.js',
    'packages/demo/package-lock.json',
    'packages/demo/yarn.lock',
    'scripts/run.sh',
    'packages/demo/Skill.md',
    'characters/demo/parts/head.png',
    'characters/demo/demo.psd',
    'models/base.safetensors'
  ]);
  assert.equal(problems.length, 10);
});

test('repository structure rejects agent host settings and override instruction files', () => {
  assert.deepEqual(structureProblems(['.claude/agents/security-reviewer.md', '.claude/skills/demo/SKILL.md', '.github/copilot-instructions.md']), []);
  const files = [
    '.claude/settings.json',
    '.claude/settings.local.json',
    '.mcp.json',
    '.gemini/settings.json',
    '.codex/config.toml',
    '.cursor/rules/demo.mdc',
    '.vscode/tasks.json',
    '.idea/watcherTasks.xml',
    'AGENTS.override.md',
    'packages/demo/AGENTS.override.md',
    'CLAUDE.local.md',
    '.cursorrules'
  ];
  const problems = structureProblems(files);
  for (const file of files)
    assert.ok(
      problems.some((problem) => problem.startsWith(`${file}: agent host settings`)),
      file
    );
});

test('tracked technical text is in English, wiki content is exempt', () => {
  const files = {
    'docs/A.md': `Text ${cyrillicWord}.`,
    'src/a.ts': 'English only.',
    '.agents/skills/vendor/SKILL.md': cyrillicWord,
    'docs/skill-patches/x.patch': cyrillicWord,
    'content/index.md': cyrillicWord,
    'quartz.config.yaml': cyrillicWord,
    'quartz/i18n/locales/ru-RU.ts': cyrillicWord,
    'image.bin': cyrillicWord
  };
  const problems = languageProblems(Object.keys(files), (path) => files[path]);
  assert.deepEqual(problems, ['docs/A.md: contains Cyrillic text. Repository text must be in English.']);
  assert.ok(!problems.join('').includes(cyrillicWord));
});

test('a skill adapter keeps the shared name and description', (t) => {
  const base = temporary(t, 'aigg-config-skills-');
  const write = (path, text) => {
    mkdirSync(join(base, path, '..'), { recursive: true });
    writeFileSync(join(base, path), text);
  };
  write('.agents/skills/demo/SKILL.md', '---\nname: demo\ndescription: Shared text.\n---\nBody\n');
  write('.claude/skills/demo/SKILL.md', '---\nname: demo\ndescription: Shared text.\n---\nAdapter\n');
  assert.deepEqual(adapterProblems(base), []);
  write('.claude/skills/demo/SKILL.md', '---\nname: demo\ndescription: Other text.\n---\nAdapter\n');
  write('.codex/skills/missing/SKILL.md', '---\nname: missing\ndescription: Text.\n---\n');
  assert.equal(adapterProblems(base).length, 2);
  assert.deepEqual(frontmatter('---\nname: x\ndescription: y: z\n---\n'), { name: 'x', description: 'y: z' });
});

const sha = 'a'.repeat(40);
const goodWorkflow = `name: Demo
on:
  pull_request:
permissions:
  contents: read
jobs:
  demo:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@${sha} # v7.0.1
        with:
          persist-credentials: false
      - name: Setup
        uses: actions/setup-node@${sha} # v7.1.0
      - uses: ./.github/workflows/local.yml
      - name: Run
        env:
          PACKAGE: \${{ inputs.package }}
        run: |
          echo "$PACKAGE"
      - run: npm test
`;

test('workflows pin actions, drop checkout credentials, and keep expressions out of run', () => {
  assert.deepEqual(workflowRuleProblems('demo.yml', goodWorkflow), []);
  const bad = goodWorkflow
    .replace('permissions:\n  contents: read\n', '')
    .replace('  pull_request:\n', '  pull_request_target:\n')
    .replace(`actions/setup-node@${sha} # v7.1.0`, 'actions/setup-node@v7')
    .replace('          persist-credentials: false\n', '          fetch-depth: 0\n')
    .replace('echo "$PACKAGE"', 'echo "${{ inputs.package }}"')
    .replace('- run: npm test', '- run: echo ${{ github.event.pull_request.title }}');
  const problems = workflowRuleProblems('demo.yml', bad).join('\n');
  for (const pattern of [/permissions/, /pull_request_target/, /full commit SHA/, /persist-credentials/, /run/]) assert.match(problems, pattern);
  assert.equal(workflowRuleProblems('demo.yml', bad).filter((problem) => problem.includes('in run.')).length, 2);
  assert.match(workflowRuleProblems('demo.yml', goodWorkflow.replace(' # v7.1.0', '')).join(''), /version comment/);
});

test('workflows reject events that run with secrets for pull request or comment text', () => {
  for (const event of ['workflow_run', 'issue_comment', 'pull_request_review', 'pull_request_review_comment']) {
    assert.match(workflowRuleProblems('demo.yml', goodWorkflow.replace('  pull_request:\n', `  ${event}:\n`)).join('\n'), new RegExp(`the ${event} event is not permitted`));
  }
  assert.match(workflowRuleProblems('demo.yml', goodWorkflow.replace(/^on:\n/m, 'on: [push, workflow_run]\n')).join('\n'), /the workflow_run event is not permitted/);
  // Other YAML forms of the same event: block list, quoted key, quoted `on`, and a flow list on two lines.
  const forms = [
    ['on:\n  - push\n  - pull_request_target\n', 'pull_request_target'],
    ["on:\n  'workflow_run':\n    workflows: [Tests]\n", 'workflow_run'],
    ['"on": [push, issue_comment]\n', 'issue_comment'],
    ['on: [push,\n  discussion_comment]\n', 'discussion_comment']
  ];
  for (const [on, event] of forms) {
    const text = goodWorkflow.replace(/^on:\n(\s+.*\n)+/m, on);
    assert.match(workflowRuleProblems('demo.yml', text).join('\n'), new RegExp(`the ${event} event is not permitted`), on);
  }
});

test('top-level workflow permissions are read-only', () => {
  for (const permissions of ['permissions: write-all\n', 'permissions:\n  contents: write\n', 'permissions: { contents: write }\n']) {
    const text = goodWorkflow.replace('permissions:\n  contents: read\n', permissions);
    assert.match(workflowRuleProblems('demo.yml', text).join('\n'), /top-level permissions must be read-only/, permissions);
  }
  assert.deepEqual(workflowRuleProblems('demo.yml', goodWorkflow.replace('permissions:\n  contents: read\n', 'permissions: read-all\n')), []);
  const jobWrite = goodWorkflow.replace(/(\n {4}runs-on: [^\n]+\n)/, '$1    permissions:\n      security-events: write\n');
  assert.notEqual(jobWrite, goodWorkflow);
  assert.deepEqual(workflowRuleProblems('demo.yml', jobWrite), []);
  assert.match(workflowRuleProblems('demo.yml', goodWorkflow.replace(/(\n {4}runs-on: [^\n]+\n)/, '$1    permissions: write-all\n')).join('\n'), /write-all is not permitted/);
});

test('a third-party skill must match the provenance manifest and the tool allowlist', (t) => {
  const base = temporary(t, 'aigg-config-provenance-');
  const write = (path, text) => {
    mkdirSync(join(base, path, '..'), { recursive: true });
    writeFileSync(join(base, path), text);
  };
  const hash = (text) => createHash('sha256').update(text).digest('hex');
  const skill = '---\nname: vendor\ndescription: Text.\nallowed-tools: Read Grep Glob\n---\nBody\n';
  write('.agents/skills/vendor/SKILL.md', skill);
  write('.agents/skills/local/SKILL.md', '---\nname: local\ndescription: Text.\n---\n');
  write('docs/skill-provenance.json', JSON.stringify({ skills: { vendor: { files: [{ path: 'SKILL.md', sha256: hash(skill) }] } } }));
  mkdirSync(join(base, '.claude', 'skills'), { recursive: true });
  symlinkSync('../../.agents/skills/vendor', join(base, '.claude', 'skills', 'vendor'));
  assert.deepEqual(skillProblems(base), ['.agents/skills/local: the skill is not in docs/skill-provenance.json.']);

  const changed = skill.replace('Read Grep Glob', 'Read Grep Glob Bash').replace('Body', 'Body !`id`');
  write('.agents/skills/vendor/SKILL.md', changed.replace('---\nBody', 'hooks:\n---\nBody'));
  write('.agents/skills/vendor/run.py', 'print(1)\n');
  symlinkSync('../../../outside', join(base, '.claude', 'skills', 'other'));
  const problems = skillProblems(base).join('\n');
  for (const pattern of [/hooks/, /allowed-tools.*Bash/, /!`/, /SHA-256/, /run\.py: the file is not/, /\.claude\/skills\/other/]) assert.match(problems, pattern);
});

test('.nvmrc must contain an exact Node.js version and agree with engines', () => {
  assert.deepEqual(nvmrcProblems('26.12.1\n'), []);
  for (const text of ['26\n', '26.12\n', 'lts/*\n', 'v26.12.1\n', undefined]) assert.equal(nvmrcProblems(text).length, 1);
  assert.deepEqual(enginesProblems({ engines: { node: '>=26.12.1' } }, '26.12.1\n'), []);
  assert.equal(enginesProblems({ engines: { node: '>=24.12.0' } }, '26.12.1\n').length, 1);
  assert.equal(enginesProblems({}, '26.12.1\n').length, 1);
});
