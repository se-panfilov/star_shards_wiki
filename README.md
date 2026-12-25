# Star Shards wiki

The public encyclopedia of the Star Shards literary universe, in Russian. It is a static site that [Quartz](https://quartz.jzhao.xyz/) 5 builds from Markdown files.

Site address after publication: <https://se-panfilov.github.io/star_shards_wiki/>

**Status: demonstration.** Articles with the demonstration notice are invented test content. They are not canon.

## Start

Install the Node.js version from [.nvmrc](.nvmrc). With nvm, run `nvm install`. Then run these commands from the repository root:

```sh
npm ci --ignore-scripts
npm run plugins:install
npm run dev
```

Open the address that the command shows. The site updates when you save a file. Stop the server with Ctrl+C.

| Command                   | Result                                                            |
| ------------------------- | ----------------------------------------------------------------- |
| `npm run dev`             | Serve the site locally with live reload.                          |
| `npm run build`           | Build the production site in `public/`.                           |
| `npm run check`           | Run all checks, also the production build and its links.          |
| `npm run format`          | Format scripts, settings, and documentation. Articles stay as is. |
| `npm run plugins:install` | Restore the Quartz plugins that are not npm packages.             |

The build needs a network connection, because it downloads the fonts that the site then serves.

## Write articles

Articles are in `content/`. Open that directory as an Obsidian vault, or edit the files in a different editor.
See [the content guide](docs/CONTENT.md) for new articles, links, images, tags, publication, and private notes.

**CAUTION: Everything in this repository is public, also drafts, comments, deleted files, and Git history. Keep private notes in a different vault.**

## Settings

The site name, colors, fonts, and plugins are in [quartz.config.yaml](quartz.config.yaml). Custom styles are in [custom.scss](quartz/styles/custom.scss).
See [the Quartz guide](docs/QUARTZ.md) for the settings, the version, and the upgrade procedure.

## Documents

| Document                                     | Content                                                           |
| -------------------------------------------- | ----------------------------------------------------------------- |
| [Content guide](docs/CONTENT.md)             | Articles, Obsidian, links, images, tags, and publication.         |
| [Quartz guide](docs/QUARTZ.md)               | Settings, styles, version, plugins, and upgrade.                  |
| [Media list](docs/MEDIA.md)                  | Source and rights of each image and sound.                        |
| [Decision log](docs/DECISIONS.md)            | Owner requirements, and accepted and open decisions.              |
| [GitHub Actions](docs/GITHUB_ACTIONS.md)     | Checks, publication, and the one-time GitHub Pages setup.         |
| [Enforced rules](docs/ENFORCED_RULES.md)     | Automatic checks of the repository and the site.                  |
| [Git hooks](docs/GIT_HOOKS.md)               | Optional local hooks and Gitleaks secret checks.                  |
| [Writing rules](docs/WRITING.md)             | English documentation rules based on ASD-STE100.                  |
| [Glossary](docs/GLOSSARY.md)                 | Terms of the documentation.                                       |
| [Agent setup](docs/AI_AGENTS.md)             | Adapters and skills for AI agents. Rules: [AGENTS.md](AGENTS.md). |
| [Installed skills](docs/INSTALLED_SKILLS.md) | Third-party skills, their sources, and local changes.             |

## Licenses

| Material                                                                                            | License                                                                            |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Articles, images, sound, and other files in `content/`, and the universe, names, and characters     | All rights reserved. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md).                 |
| Scripts, settings, and documentation of this repository                                             | [MIT](LICENSE)                                                                     |
| `quartz/`, `quartz.ts`, `globals.d.ts`, `index.d.ts`, `tsconfig.json`, `quartz.config.default.yaml` | MIT, copyright of the Quartz author. See [LICENSE-QUARTZ.txt](LICENSE-QUARTZ.txt). |
| Third-party skills in `.agents/skills/`                                                             | Their own licenses. See [Installed skills](docs/INSTALLED_SKILLS.md).              |
| Fonts on the published site: Source Sans 3 and IBM Plex Mono                                        | SIL Open Font License 1.1                                                          |
