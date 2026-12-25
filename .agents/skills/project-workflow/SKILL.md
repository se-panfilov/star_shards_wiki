---
name: project-workflow
description: Change and audit this Quartz wiki. Use for site configuration, plugins, tooling, workflows, articles, Quartz upgrades, and security reviews.
---

# Change and audit the wiki

Read [AGENTS.md](../../../AGENTS.md) before using this workflow.
That file contains the project requirements and authorization limits.
This skill does not grant permission to create branches, commit, push, open pull requests, download tools, call paid services, publish, or change canonical facts.

## Establish the change

1. Find the type of change: configuration, content, tooling, workflow, or Quartz upgrade.
2. For the site or a Quartz upgrade, read [the Quartz guide](../../../docs/QUARTZ.md). For articles and media, read [the content guide](../../../docs/CONTENT.md).
3. Check [the decision log](../../../docs/DECISIONS.md). Do not implement an open decision as if it were accepted.
4. Identify inputs, outputs, writes, subprocesses, and network effects.
5. Resolve material ambiguities before dependent work. Continue independent authorized work.
6. Select checks that can show both the result and the relevant safety properties.

## Implement in stages

Use the smallest standard Quartz mechanism. AGENTS.md gives the preferred order.
After each stage, examine the applicable boundaries:

| Boundary    | Questions to resolve                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Canon       | Does each fact come from the author? Is invented text marked as demonstration and non-canonical?        |
| Privacy     | Can unpublished lore, manuscript text, personal data, or a secret reach Git or `public/`?               |
| Rights      | Does each media file have a verified source and an approval?                                            |
| Links       | Do links resolve to one article, in Quartz and in Obsidian? Do published addresses stay the same?       |
| Quartz core | Is `quartz/` equal to the pinned upstream version, except `custom.scss`?                                |
| Network     | Does the published page send a request to another host?                                                 |
| Publication | Can code from a pull request publish the site or get write permissions?                                 |
| Subprocess  | Can inherited environment, configuration, or shell parsing change an external tool call?                |
| File system | Can links, existing paths, or concurrent runs overwrite user data?                                      |

For inapplicable boundaries, record why they do not apply instead of adding unnecessary mechanisms.

## Review the completed change

Perform a separate security pass after implementation.
Read the final diff, including errors and cleanup paths.
Fix confirmed defects within the task scope, and add a regression check when it is useful.
Repeat affected checks after each fix.
Report unresolved findings with impact, conditions, evidence, and a recommended action.
A human makes the final decision on each security finding that is not fixed. Do not accept or postpone a risk yourself.

## Deliver

Run `npm run check`. Fix errors before completion.
After a visible change, examine the built site in a browser.
Update the affected documents in `docs/`.
Report the result, executed checks, fixed defects, and remaining limits.
Never merge the pull request. A human reviews and merges it. A merge to `main` publishes the site.
Do not present static review as a test in Obsidian or as a formal security certificate.
