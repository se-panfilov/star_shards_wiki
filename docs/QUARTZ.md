# Quartz guide

The site uses Quartz 5.6.0 with the `obsidian` template. The [Quartz documentation](https://quartz.jzhao.xyz/) describes all settings.

## Files

| Path                                                                                 | Content                                                                         | Change it          |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------ |
| [quartz.config.yaml](../quartz.config.yaml)                                          | Site name, address, language, colors, fonts, plugins, and layout.               | Yes                |
| [custom.scss](../quartz/styles/custom.scss)                                          | Custom styles. It has one rule for the site name on phones.                     | Yes                |
| Other files in `quartz/`, `quartz.ts`, `globals.d.ts`, `index.d.ts`, `tsconfig.json` | Quartz copy, tag `v5.6.0`.                                                      | Only in an upgrade |
| `quartz.config.default.yaml`                                                         | Default settings of Quartz 5.6.0, for comparison.                               | Only in an upgrade |
| `package.json`, `package-lock.json`                                                  | Quartz dependencies, plugins, and Lefthook with exact versions in the lockfile. | With care          |

Quartz reads the `name` and `version` in `package.json` to check plugin compatibility. Keep `@jackyzha0/quartz` and the Quartz version.

## Site settings

- **Site name:** change `pageTitle` and `pageTitleSuffix` in `quartz.config.yaml`. Then change `title` in `content/index.md`.
- **Address:** change `baseUrl`. Do not write the protocol or a slash at the end. `npm run check:site` uses this value too.
- **Colors and text font:** the `@quartz-themes/core` plugin applies the default Obsidian theme, and it has priority over `theme.colors` and the body font. Text uses the system font of the reader. Change the plugin `theme` option, or override the CSS variables in `custom.scss`.
- **Site name font:** change `theme.typography.header`. Select a family with Cyrillic letters.
- **Styles:** write rules in `quartz/styles/custom.scss`. Examine both themes and a mobile width after the change.
- **Plugins:** set `enabled` for a plugin in `quartz.config.yaml`. Then run `npm run check:plugins`.

Restart `npm run dev` after you change `quartz.config.yaml`, if the page does not show the change.

### Differences from the template

| Setting                                                | Reason                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `analytics: null`                                      | The site does not track readers.                                                              |
| `fontOrigin: selfHosted`                               | Readers do not send requests to Google Fonts.                                                 |
| Excalidraw removed                                     | It is the only plugin that is not an npm package. No article uses it.                         |
| LaTeX, encrypted pages, unlisted pages, CNAME disabled | No article uses them. An encrypted or unlisted page would still be public in this repository. |
| `enableCaseRedirects: false`                           | The redirects serve addresses from Quartz 4. This site never had such addresses.              |
| `tag-list` enabled, properties panel hidden            | Readers see the tags, but not the technical properties.                                       |

## Local server

`npm run dev` loads [dev-watch.mjs](../scripts/dev-watch.mjs) before Quartz. Quartz 5.6.0 also watches the TypeScript files in `node_modules`.
On macOS, these approximately 11,000 watchers stop the server with the error `EMFILE: too many open files`. The module removes them and changes no Quartz file.
After a Quartz upgrade, look at the `globby` call in `quartz/cli/handlers.js`. If it excludes `node_modules`, delete the module and its `--import` option.

## Requests from the published site

The site has no server, database, or analytics. Articles, search, styles, and fonts come only from GitHub Pages.
The graph is an exception. It loads D3 and PixiJS from `cdn.jsdelivr.net`, with fixed versions and integrity hashes.
If this service is not available, the graph stays empty and the other functions continue. A Mermaid diagram also loads its renderer from this service.

## Plugins

All enabled plugins are npm packages, and `package-lock.json` pins them. `npm ci --ignore-scripts` restores them.
`npm run plugins:install` restores plugins from Git repositories, which Quartz pins in `quartz.lock.json`. This file does not exist while there are no such plugins.
CI runs the command, so a future plugin of this type needs no workflow change. Commit `quartz.lock.json` when Quartz creates it.

Installation scripts are disabled in `.npmrc`. The build does not need them.
Reviewed packages with such scripts are `@parcel/watcher`, `esbuild`, `fsevents`, and `lefthook`.

## Upgrade Quartz

The repository contains a copy of Quartz without its Git history. For this reason, `npx quartz upgrade` cannot be used.

**CAUTION: Do not run `npx quartz sync`. It commits all files and force-pushes the branch.**

1. Read the [release notes](https://github.com/jackyzha0/quartz/releases) for each version after the current version.
2. Make sure that the release and its new dependencies are at least 7 days old. `.npmrc` requires this delay.
3. Create a task branch from `main`.
4. Clone Quartz to a directory outside this repository: `git clone https://github.com/jackyzha0/quartz.git ../quartz-upstream`.
5. Make a patch between the two tags, for example from `v5.6.0` to `v5.7.0`:

   ```sh
   git -C ../quartz-upstream diff --binary v5.6.0 v5.7.0 -- quartz quartz.ts globals.d.ts index.d.ts tsconfig.json quartz.config.default.yaml > ../quartz.patch
   git apply --check ../quartz.patch
   git apply ../quartz.patch
   ```

6. If `git apply --check` fails, stop. Find the local change in the Quartz copy before you continue.
7. Copy the new `version`, `dependencies`, and `devDependencies` from the upstream `package.json`. Keep `lefthook` and the local `scripts`. Do not add the Changesets packages.
8. Run `npm install --package-lock-only`, and then `npm ci --ignore-scripts`.
9. Compare `quartz.config.default.yaml` with `quartz.config.yaml`. Add new settings that the site needs.
10. Change the version in this guide.
11. Run `npm run check`. Then run `npm run dev` and examine search, the graph, popovers, both themes, and a mobile width.

If the upgrade fails, discard the task branch. The published site does not change before a merge to `main`.

### Verify the Quartz copy

This command compares the copy with the upstream tag. The only permitted differences are your styles in `custom.scss`:

```sh
git --git-dir=../quartz-upstream/.git --work-tree=. diff --stat v5.6.0 -- quartz quartz.ts globals.d.ts index.d.ts tsconfig.json quartz.config.default.yaml
```
