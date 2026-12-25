# Glossary

Use these terms in code and documentation. Use one term for each concept.

| Term               | Meaning                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Article            | One Markdown file in `content/` that becomes a page of the site.                                             |
| Section            | A directory in `content/` with an `index.md` that introduces it.                                             |
| Frontmatter        | The properties at the start of an article, between two `---` lines.                                          |
| Wikilink           | A link in double square brackets that contains the file name of an article.                                  |
| Canon              | Facts that the author established for the universe.                                                          |
| Demonstration      | Invented content that tests the site. It is not canon and has the demonstration tag and a visible notice.    |
| Vault              | A directory that Obsidian opens. The vault of this repository is `content/`.                                 |
| Plugin             | A Quartz extension from [quartz.config.yaml](../quartz.config.yaml).                                         |
| Quartz copy        | The unmodified Quartz files of one version in this repository. See [the Quartz guide](QUARTZ.md).            |
| Build              | The production site in `public/`. Git does not contain it.                                                   |
| Human decision     | A decision that AGENTS.md reserves for a person. An agent prepares options and does not make it.             |
| Rule file          | `AGENTS.md` and the host adapters `CLAUDE.md` and `GEMINI.md` that import it.                                |
| Skill              | A `SKILL.md` workflow in `.agents/skills/<name>/`. Claude Code reads it through `.claude/skills/<name>`.     |
| Project skill      | A skill that this repository maintains: `project-workflow`.                                                  |
| Third-party skill  | A vendored skill with a pinned upstream revision, a local patch, and hashes in `docs/skill-provenance.json`. |
| Host settings file | An agent configuration file that can run commands or grant permissions, such as `.claude/settings.json`.     |
