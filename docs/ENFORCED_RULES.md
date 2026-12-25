# Enforced rules

Tools check part of the rules in [AGENTS.md](../AGENTS.md) and the documents in `docs/`.
The checks are the same for each person and each AI agent, because they use only repository files, Git, and GitHub Actions.
They do not use vendor-specific agent hooks.

Cloud agents work in a new clone. Local Git hooks are not installed there, because `npm ci --ignore-scripts` does not install them.
For this reason, CI repeats each hook check. Branch protection on GitHub is the last control.

## Configuration check

`npm run check:config` runs [scripts/ci/config.mjs](../scripts/ci/config.mjs). The Tests workflow runs it too.

| Area             | Check                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package metadata | No installation hooks in the root `package.json`.                                                                                                                                                                                                                                                                                                                                                                               |
| Structure        | Uppercase rule file names, rule files only in the root, no tracked `dist/` or Quartz output, no personal Obsidian files, no `private/` directory, one lockfile, no shell scripts outside `shellScriptAllowlist`, equal skill adapter descriptions, no tracked images, media, archives, or model weights outside `binaryAssetAllowlist`, and no agent host settings or override instruction files outside `hostConfigAllowlist`. |
| Language         | Tracked text files have no Cyrillic text. `content/`, `quartz.config.yaml`, and the Quartz copy are exceptions. Vendored skills, skill patches, provenance data, and lockfiles are not checked.                                                                                                                                                                                                                                 |
| Workflows        | Read-only top-level `permissions`, no `write-all`, actions pinned to full SHAs with a version comment, `persist-credentials: false` for checkout, no `${{ }}` in `run`, and no `pull_request_target`, `workflow_run`, `issue_comment`, `pull_request_review`, `pull_request_review_comment`, `discussion`, or `discussion_comment` event, in key, list, or flow form.                                                           |
| Skills           | Each third-party skill file in `.agents/skills` has the SHA-256 value from `docs/skill-provenance.json`. `allowed-tools` contains only tools from `skillToolAllowlist`. SKILL.md has no `hooks` field and no pre-prompt command. Links in `.claude/skills` point to `.agents/skills`.                                                                                                                                           |
| Node.js version  | `.nvmrc` contains an exact version `X.Y.Z`. The root `engines.node` is `>=` the same version.                                                                                                                                                                                                                                                                                                                                   |

The workflow check reads the line structure of the workflow files. It is not a complete YAML parser.
Agent host settings and override instruction files are `.claude/settings.json`, `.claude/settings.local.json`, `.mcp.json`, `.gemini/settings.json`, `.codex/config.toml`, `.cursor/`, `.vscode/tasks.json`, `.vscode/settings.json`, `.vscode/mcp.json`, `.idea/watcherTasks.xml` (WebStorm File Watchers), `.junie/mcp/` (Junie MCP servers), `AGENTS.override.md`, `CLAUDE.local.md`, `GEMINI.local.md`, `.cursorrules`, `.windsurfrules`, and `.clinerules` (a file or a directory). The check ignores letter case, because the macOS file system is case-insensitive.
These files can run commands, grant tool permissions, start MCP servers, or replace the rules in AGENTS.md. A pull request can add them, and an agent can load them before a human reads them.
The structure and language checks read the files that Git tracks. Stage new files before you run the check.

## Site check

`npm run check:site` runs [scripts/check-site.mjs](../scripts/check-site.mjs) after `npm run build`. The Tests and Pages workflows run it too.

| Area          | Check                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Article files | Unique file names, except `index.md`. Names in Unicode NFC form. Each article has a `title` and a `description`.                                      |
| Links         | Each internal link, image, sound, script, and style in the HTML has a target below the public address. Each heading link has a heading.               |
| Metadata      | Each page has a title and a canonical address. Each article has a description. No page has `noindex`. The sitemap has only existing public addresses. |
| Private files | The build has no hidden files, Obsidian files, `private/` directory, or Markdown source. No page contains a local address.                            |

The check does not run JavaScript. It does not examine external links, facts, or the rights of media.

## Git hooks

Install the hooks with `npm run hooks:install`. See [Git hooks and secret checks](GIT_HOOKS.md).

| Hook       | Check                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| pre-commit | No commit on `master` or `main`. Staged files are formatted. No secrets in the staged changes.        |
| commit-msg | No link to an AI agent thread, chat, session, or task. No session trailer, such as `Claude-Session:`. |
| pre-push   | No push to `master` or `main`.                                                                        |

[scripts/ci/rules.mjs](../scripts/ci/rules.mjs) contains the shared list of host names and path prefixes. The list covers known services. It cannot find every possible link.

## Pull request rules

The `pr-rules` job in the [PR rules workflow](../.github/workflows/pr-rules.yml) runs [scripts/ci/pr-rules.mjs](../scripts/ci/pr-rules.mjs) on each pull request.
It runs again when the title or description changes. Tests do not run again for that change.

1. The branch name is `<type>/<short_description>`. The type is `feature`, `bugfix`, `docs`, `refactor`, `test`, or `chore`. The description has lowercase letters and digits, with `_` between words.
2. The description starts with `## tl;dr`. HTML comments and one italic attribution line can come before it. The `## Changes` and `## Verification` sections are present.
3. The title, the description, and each commit message have no AI agent session links or session trailers.
4. New or changed packages in `package-lock.json` come from `https://registry.npmjs.org/` with a `sha512` integrity value. A new install script requires a human review. The job lists the changed packages and runs `npm audit --package-lock-only --audit-level=high`.

## Limits

These checks do not replace a review. They find known patterns and structure problems.
They cannot find unpublished lore, wrong facts, or media without rights. Those rules need a human review.
A person or an agent can bypass local hooks. Required status checks and branch rules on GitHub prevent a merge without the CI checks. The repository owner configures them.
