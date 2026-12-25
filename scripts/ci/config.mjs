// Check repository settings that the documentation requires: the Node.js version, installation hooks,
// repository structure, English text, skills, and GitHub Actions workflows.
// Usage: node scripts/ci/config.mjs
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { readRegularFile } from './files.mjs';
import { main, readJson, root, safe } from './lib.mjs';

const installHooks = ['preinstall', 'install', 'postinstall', 'prepare', 'preprepare', 'postprepare'];
const ruleFileNames = new Set(['agents.md', 'skill.md', 'claude.md', 'gemini.md']);
const lockfiles = new Set(['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', 'bun.lock']);
const vendoredSkills = /^\.(agents|claude|codex|gemini)\/skills\//;
// Unmodified Quartz source. See docs/QUARTZ.md.
const vendoredQuartz = /^quartz\//;
const generatedOutput = /^(public|\.quartz|\.quartz-cache)\//;
// Shared Obsidian settings of the content vault. Other Obsidian files are personal.
const obsidianState = /(^|\/)(\.obsidian|\.trash)\//;
export const obsidianSettings = ['content/.obsidian/app.json'];
const privateContent = /(^|\/)private\//i;
const fullSha = /^[^\s@]+@[0-9a-f]{40}$/;
// Images, media, archives, and model weights stay out of Git until a human decides how to store them (AGENTS.md, Project rules).
const binaryAsset = /\.(png|jpe?g|webp|avif|gif|bmp|ico|tiff?|mp3|m4a|ogg|opus|flac|wav|mp4|webm|mov|mkv|avi|pdf|psd|psb|ora|kra|exr|safetensors|ckpt|pt|pth|bin|onnx|gguf|zip|tgz|gz|7z)$/i;
// Technical text is in English. Wiki articles and the site configuration contain Russian interface text.
// The other files are vendored or record upstream bytes.
const languageExempt = [
  /^content\//,
  /^quartz\.config\.yaml$/,
  vendoredQuartz,
  vendoredSkills,
  /^docs\/skill-patches\//,
  /^docs\/skill-provenance\.json$/,
  /^skills-lock\.json$/,
  /^package-lock\.json$/
];
const textFile = /\.(md|mjs|cjs|js|ts|json|ya?ml|toml|txt)$|(^|\/)\.[a-z]+(rc|ignore|attributes|config)$|(^|\/)(LICENSE|CODEOWNERS)$/;
const cyrillic = /[\u0400-\u04FF]/;
// Events that run with write access or secrets for code or text from pull requests and comments.
export const forbiddenWorkflowEvents = ['pull_request_target', 'workflow_run', 'issue_comment', 'pull_request_review', 'pull_request_review_comment', 'discussion', 'discussion_comment'];
// Shell scripts that are permitted. Use Node.js unless a documented reason requires Bash.
export const shellScriptAllowlist = [];
// Binary files that a human approved for Git. Add an entry only after the storage decision.
export const binaryAssetAllowlist = [
  'content/media/elmaren-landscape.webp',
  'content/media/elmaren-map.webp',
  'content/media/firefly.webp',
  'content/media/firefly-chime.mp3',
  // Part of the Quartz copy.
  'quartz/static/icon.png',
  'quartz/static/og-image.png'
];
// Tools that a skill can use without a permission prompt in Claude Code. Bash, Write, Edit, and network tools follow the host permission rules.
export const skillToolAllowlist = ['Read', 'Grep', 'Glob', 'LSP', 'Task', 'AskUserQuestion', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet'];
// Skills that this repository maintains. All other skills in .agents/skills must be in docs/skill-provenance.json.
export const localSkills = ['project-workflow'];
// Agent host files that can run commands, grant tool permissions, start MCP servers, or replace AGENTS.md.
// A pull request can add them without a review of the instruction files. Add an entry only after a human decision.
export const hostConfigAllowlist = [];
// Paths are case-insensitive, because the macOS file system is case-insensitive.
export const hostConfigPatterns = [
  /^\.claude\/settings(\.local)?\.json$/i,
  /^\.mcp\.json$/i,
  /^\.gemini\/settings\.json$/i,
  /^\.codex\/config\.toml$/i,
  /^\.cursor\//i,
  /^\.vscode\/(tasks|settings|mcp)\.json$/i,
  /^\.idea\/watcherTasks\.xml$/i,
  /^\.junie\/mcp\//i,
  /(^|\/)AGENTS\.override\.md$/i,
  /(^|\/)(CLAUDE|GEMINI)\.local\.md$/i,
  /(^|\/)\.(cursorrules|windsurfrules)$/i,
  /(^|\/)\.clinerules(\/|$)/i
];
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
// .nvmrc selects the Node.js and npm versions of the CI jobs. An exact version prevents an unreviewed change of the tools.
export function nvmrcProblems(text) {
  if (text === undefined) return ['.nvmrc: file not found.'];
  return /^\d+\.\d+\.\d+\r?\n?$/.test(text) ? [] : ['.nvmrc: give an exact Node.js version X.Y.Z.'];
}

// The root engines field must allow the .nvmrc version and nothing older.
export function enginesProblems(rootManifest, nvmrc) {
  const expected = `>=${(nvmrc ?? '').trim()}`;
  return rootManifest?.engines?.node === expected ? [] : [`package.json: engines.node must be "${safe(expected)}", the same version as .nvmrc.`];
}

// npm must not run repository code during installation.
export function installHookProblems(manifest) {
  const scripts = isObject(manifest?.scripts) ? manifest.scripts : {};
  return installHooks.filter((name) => name in scripts).map((name) => `package.json: the ${name} script is not permitted. Do not use installation hooks.`);
}

// Repository structure: rule file names, generated output, lockfiles, shell scripts, and binary assets. `files` are tracked paths.
export function structureProblems(files) {
  const problems = [];
  for (const path of files) {
    const parts = path.split('/');
    const name = parts.at(-1) ?? '';
    if (ruleFileNames.has(name.toLowerCase()) && name !== name.toUpperCase().replace(/\.MD$/, '.md')) problems.push(`${safe(path)}: use the name ${safe(name.toUpperCase().replace(/\.MD$/, '.md'))}.`);
    if (['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'].includes(name) && parts.length > 1 && !vendoredSkills.test(path))
      problems.push(`${safe(path)}: an agent rule file is permitted only in the repository root.`);
    if (parts.includes('dist')) problems.push(`${safe(path)}: generated dist/ output is not kept in Git.`);
    if (generatedOutput.test(path)) problems.push(`${safe(path)}: generated Quartz output is not kept in Git.`);
    if (obsidianState.test(path) && !obsidianSettings.includes(path)) problems.push(`${safe(path)}: personal Obsidian files are not kept in Git.`);
    if (privateContent.test(path)) problems.push(`${safe(path)}: private notes are not kept in this public repository.`);
    if (lockfiles.has(name) && path !== 'package-lock.json') problems.push(`${safe(path)}: use only the root package-lock.json.`);
    if (/\.(sh|bash|zsh)$/.test(name) && !vendoredSkills.test(path) && !shellScriptAllowlist.includes(path)) {
      problems.push(`${safe(path)}: the Bash script is not in the permitted list. Use Node.js or document the exception.`);
    }
    if (hostConfigPatterns.some((pattern) => pattern.test(path)) && !hostConfigAllowlist.includes(path)) {
      problems.push(`${safe(path)}: agent host settings and override instructions can run commands or change permissions. Add the file only after a human decision.`);
    }
    if (binaryAsset.test(name) && !vendoredSkills.test(path) && !binaryAssetAllowlist.includes(path)) {
      problems.push(`${safe(path)}: images, media, archives, and model weights need a human storage decision. Add the path to binaryAssetAllowlist after it, or make test data at run time.`);
    }
  }
  return problems;
}

// Repository text is in English (AGENTS.md, Documentation). Report tracked text files with Cyrillic characters. The text itself is not repeated.
export function languageProblems(files, read) {
  const problems = [];
  for (const path of files) {
    if (!textFile.test(path) || languageExempt.some((pattern) => pattern.test(path))) continue;
    let text;
    try {
      text = read(path);
    } catch {
      continue;
    }
    if (typeof text === 'string' && cyrillic.test(text)) problems.push(`${safe(path)}: contains Cyrillic text. Repository text must be in English.`);
  }
  return problems;
}

// Frontmatter value of a SKILL.md file. Only simple one-line values are read.
export function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  const result = {};
  for (const line of (match?.[1] ?? '').split(/\r?\n/)) {
    const field = /^([a-z-]+):\s*(.*)$/.exec(line);
    if (field?.[1] && field[2] !== undefined) result[field[1]] = field[2].trim();
  }
  return result;
}

// A vendor skill adapter must keep the name and description of the shared skill in .agents/skills.
export function adapterProblems(base = root) {
  const problems = [];
  for (const vendor of ['.claude', '.codex', '.gemini']) {
    const directory = join(base, vendor, 'skills');
    if (!existsSync(directory)) continue;
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      const adapter = join(directory, entry.name, 'SKILL.md');
      const shared = join(base, '.agents', 'skills', entry.name, 'SKILL.md');
      const adapterText = readRegularFile(adapter);
      if (adapterText === undefined) continue;
      const sharedText = readRegularFile(shared);
      if (sharedText === undefined) {
        problems.push(`${vendor}/skills/${safe(entry.name)}: the shared skill .agents/skills/${safe(entry.name)}/SKILL.md is missing.`);
        continue;
      }
      const left = frontmatter(adapterText);
      const right = frontmatter(sharedText);
      if (left.name !== right.name || left.description !== right.description) {
        problems.push(`${vendor}/skills/${safe(entry.name)}/SKILL.md: name and description must be the same as in .agents/skills/${safe(entry.name)}/SKILL.md.`);
      }
    }
  }
  return problems;
}

function listFiles(directory, prefix = '') {
  const result = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) result.push(...listFiles(join(directory, entry.name), path));
    else result.push(path);
  }
  return result;
}

// Skill files must agree with the reviewed state in docs/skill-provenance.json. Skill frontmatter must not grant
// tools outside skillToolAllowlist or add hooks, and SKILL.md must not contain a pre-prompt command.
export function skillProblems(base = root) {
  const problems = [];
  const directory = join(base, '.agents', 'skills');
  if (!existsSync(directory)) return problems;
  const manifestText = readRegularFile(join(base, 'docs', 'skill-provenance.json'));
  const manifest = manifestText === undefined ? undefined : JSON.parse(manifestText);
  const reviewed = isObject(manifest?.skills) ? manifest.skills : {};
  if (manifestText === undefined) problems.push('docs/skill-provenance.json: file not found.');
  const names = readdirSync(directory, { withFileTypes: true }).filter((entry) => !entry.name.startsWith('.'));
  for (const entry of names) {
    const name = entry.name;
    const label = `.agents/skills/${safe(name)}`;
    if (!entry.isDirectory()) {
      problems.push(`${label}: expected a skill directory.`);
      continue;
    }
    const skillText = readRegularFile(join(directory, name, 'SKILL.md'));
    if (skillText === undefined) {
      problems.push(`${label}: SKILL.md is missing.`);
      continue;
    }
    const fields = frontmatter(skillText);
    if ('hooks' in fields) problems.push(`${label}/SKILL.md: hooks are not permitted in a skill.`);
    if ('allowed-tools' in fields) {
      const tools = fields['allowed-tools'].split(/[\s,]+/).filter(Boolean);
      const extra = tools.filter((tool) => !skillToolAllowlist.includes(tool));
      if (tools.length === 0 || extra.length > 0) problems.push(`${label}/SKILL.md: allowed-tools contains tools that are not permitted: ${safe(extra.join(' ') || '(empty)')}.`);
    }
    if (skillText.includes('!`')) problems.push(`${label}/SKILL.md: a !\`...\` command runs when the skill loads and is not permitted.`);
    if (localSkills.includes(name)) continue;
    const record = reviewed[name];
    if (!isObject(record) || !Array.isArray(record.files)) {
      problems.push(`${label}: the skill is not in docs/skill-provenance.json.`);
      continue;
    }
    const expected = new Map(record.files.map((file) => [file?.path, file?.sha256]));
    const actual = listFiles(join(directory, name));
    for (const path of actual) {
      const full = join(directory, name, path);
      if (!expected.has(path)) {
        problems.push(`${label}/${safe(path)}: the file is not in docs/skill-provenance.json.`);
        continue;
      }
      // One descriptor opened without following links prevents a change between the check and the read.
      let bytes;
      try {
        bytes = readRegularFile(full, undefined, null);
      } catch {
        problems.push(`${label}/${safe(path)}: expected a regular file, not a link.`);
        continue;
      }
      const hash = createHash('sha256').update(bytes).digest('hex');
      if (hash !== expected.get(path)) problems.push(`${label}/${safe(path)}: SHA-256 does not agree with docs/skill-provenance.json.`);
    }
    for (const path of expected.keys()) if (!actual.includes(path)) problems.push(`${label}/${safe(String(path))}: the file from docs/skill-provenance.json is missing.`);
  }
  for (const name of Object.keys(reviewed)) if (!names.some((entry) => entry.name === name)) problems.push(`docs/skill-provenance.json: the skill ${safe(name)} is missing.`);
  // Claude Code reads third-party skills through relative links. A link must stay inside .agents/skills.
  const claude = join(base, '.claude', 'skills');
  if (existsSync(claude)) {
    for (const entry of readdirSync(claude, { withFileTypes: true })) {
      if (!entry.isSymbolicLink()) continue;
      const target = readlinkSync(join(claude, entry.name));
      if (target !== `../../.agents/skills/${entry.name}`) problems.push(`.claude/skills/${safe(entry.name)}: the link must point to ../../.agents/skills/${safe(entry.name)}.`);
    }
  }
  return problems;
}

const indentOf = (line) => line.length - line.trimStart().length;
const isComment = (line) => /^\s*#/.test(line);
// Remove a trailing comment. A `#` after a space starts a YAML comment outside quotes. Values in this check do not quote `#`.
const withoutComment = (line) => line.replace(/(^|\s)#.*$/, '');
const permissionsKey = /^(\s*)['"]?permissions['"]?\s*:(.*)$/;

// YAML forms of an event name: a key, a block list item, a flow list on the `on` line, or a flow list continuation. Quotes are optional.
function eventPatterns(event) {
  const name = `['"]?${event}['"]?`;
  return [new RegExp(`^\\s*${name}\\s*:`), new RegExp(`^\\s*-\\s*${name}\\s*(#.*)?$`), new RegExp(`^\\s*['"]?on['"]?\\s*:.*[\\s\\[{,'"]${event}\\b`), new RegExp(`^\\s*${name}\\s*[,\\]}]`)];
}

// GitHub Actions rules from AGENTS.md. The parser reads the line structure of the workflow files in this repository.
// It is not a full YAML parser: anchors, aliases, multi-line keys, and other unusual forms can bypass it.
export function workflowRuleProblems(file, text) {
  const lines = text.split(/\r?\n/);
  const code = lines.filter((line) => !isComment(line));
  const problems = [];
  const top = lines.findIndex((line) => permissionsKey.exec(line)?.[1] === '');
  if (top < 0) problems.push(`${file}: top-level permissions are missing.`);
  else {
    // Top-level permissions are read-only. A job that needs write access sets it in its own permissions block.
    const inline = withoutComment(permissionsKey.exec(lines[top] ?? '')?.[2] ?? '').trim();
    const end = lines.findIndex((line, position) => position > top && line.trim() !== '' && !isComment(line) && indentOf(line) === 0);
    const block = inline === '' ? lines.slice(top + 1, end < 0 ? lines.length : end).filter((line) => !isComment(line)) : [];
    if ([inline, ...block].some((part) => /\bwrite\b/.test(withoutComment(part))))
      problems.push(`${file}:${top + 1}: top-level permissions must be read-only. Give write access only to the job that needs it.`);
  }
  // write-all is rejected at each level, also with a quoted key.
  lines.forEach((line, index) => {
    const match = permissionsKey.exec(line);
    if (match && /^['"]?write-all\b/.test(withoutComment(match[2] ?? '').trim())) problems.push(`${file}:${index + 1}: permissions: write-all is not permitted.`);
  });
  for (const event of forbiddenWorkflowEvents) {
    const patterns = eventPatterns(event);
    if (code.some((line) => patterns.some((pattern) => pattern.test(line)))) problems.push(`${file}: the ${event} event is not permitted.`);
  }
  lines.forEach((line, index) => {
    const number = index + 1;
    const uses = /^(\s*)(- )?uses:\s*(\S+)(\s+#\s*(\S+))?\s*$/.exec(line);
    if (uses) {
      const [, spaces = '', dash, target = '', , comment] = uses;
      if (!target.startsWith('./')) {
        if (!fullSha.test(target)) problems.push(`${file}:${number}: pin the action to a full commit SHA.`);
        else if (!comment || !/^v\d/.test(comment)) problems.push(`${file}:${number}: add a version comment after the SHA, for example # v1.2.3.`);
      }
      if (/^actions\/checkout@/.test(target)) {
        const stepIndent = dash ? spaces.length : findStepIndent(lines, index, spaces.length);
        const end = lines.findIndex((next, position) => position > index && next.trim() !== '' && indentOf(next) <= stepIndent);
        const step = lines.slice(index + 1, end < 0 ? lines.length : end);
        if (!step.some((next) => /^\s*persist-credentials:\s*false\s*$/.test(next))) problems.push(`${file}:${number}: checkout must have persist-credentials: false.`);
      }
    }
    const run = /^(\s*)(- )?run:\s*(.*)$/.exec(line);
    if (run) {
      const [, spaces = '', dash, value = ''] = run;
      const keyIndent = spaces.length + (dash ? 2 : 0);
      let body = [value];
      if (/^[|>]/.test(value)) {
        const end = lines.findIndex((next, position) => position > index && next.trim() !== '' && indentOf(next) <= keyIndent);
        body = lines.slice(index + 1, end < 0 ? lines.length : end);
      }
      if (body.some((part) => part.includes('${{'))) problems.push(`${file}:${number}: do not put \${{ }} expressions in run. Give the value through env.`);
    }
  });
  return problems;
}

function findStepIndent(lines, index, keyIndent) {
  for (let position = index - 1; position >= 0; position--) {
    const line = lines[position] ?? '';
    if (line.trim() === '') continue;
    const step = /^(\s*)- /.exec(line);
    if (step?.[1] !== undefined && step[1].length < keyIndent) return step[1].length;
  }
  return keyIndent;
}

function trackedFiles(base) {
  // Inherited GIT_* variables could select another repository or index.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')));
  const result = spawnSync('git', ['--no-pager', '-c', 'core.fsmonitor=false', '-c', 'core.quotePath=false', 'ls-files', '-z'], {
    cwd: base,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60000
  });
  if (result.error || result.status !== 0) throw new Error('Cannot get the file list from git ls-files.');
  return result.stdout.split('\0').filter(Boolean);
}

export function configProblems(base = root, files = trackedFiles(base)) {
  const problems = [];
  const rootManifest = readJson(join(base, 'package.json'));
  const nvmrc = readRegularFile(join(base, '.nvmrc'));
  problems.push(...nvmrcProblems(nvmrc));
  problems.push(...enginesProblems(rootManifest, nvmrc));
  problems.push(...installHookProblems(rootManifest));
  problems.push(...structureProblems(files));
  problems.push(...languageProblems(files, (path) => readRegularFile(join(base, path))));
  problems.push(...adapterProblems(base));
  problems.push(...skillProblems(base));
  const workflowDirectory = join(base, '.github', 'workflows');
  if (existsSync(workflowDirectory)) {
    for (const name of readdirSync(workflowDirectory)
      .filter((item) => /\.ya?ml$/.test(item))
      .sort()) {
      problems.push(...workflowRuleProblems(`.github/workflows/${name}`, readFileSync(join(workflowDirectory, name), 'utf8')));
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main(() => {
    const problems = configProblems();
    if (problems.length) throw new Error(`The repository settings do not agree with the documentation:\n${problems.join('\n')}`);
    console.log('The Node.js, structure, language, skill, and GitHub Actions settings agree with the documentation.');
  });
}
