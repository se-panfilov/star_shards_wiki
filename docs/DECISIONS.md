# Decision log

Only the owner closes an entry. An agent can add options and a recommendation, but it cannot change the status to **Accepted**.

## Known owner requirements

| Requirement                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------- |
| The site is a static Quartz 5 site with the Obsidian template. GitHub Pages serves it at no cost.                   |
| The site language is Russian. Code, technical documentation, commits, and pull requests are in English.             |
| The author can edit `content/` in Obsidian on macOS. The main vault of the author is not linked to this repository. |
| An agent does not change canonical facts and does not add lore without permission from the author.                  |
| Test content is marked as demonstration and non-canonical.                                                          |
| Standard Quartz features and an almost standard design come before custom code.                                     |
| The timeline, interactive map, spoiler filter, family trees, authentication, and public editing are out of scope.   |
| No paid services, and no license purchase or paid API call without approval from the owner.                         |

## Open decisions

| Id  | Decision                       | Options                                                                    | Recommendation                          | Status |
| --- | ------------------------------ | -------------------------------------------------------------------------- | --------------------------------------- | ------ |
| D1  | Final name of the encyclopedia | Working name `Star Shards` / a different name                              | Keep the working name until the launch  | Open   |
| D2  | Approval of media files        | By file name / all files in `content/media/` below a size limit            | A size limit when the author adds media | Open   |
| D3  | Content license                | All rights reserved / a Creative Commons license for a part of the content | Keep all rights reserved                | Open   |

## Accepted decisions

| Id  | Decision                                                                       | Reason                                                                                  |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| A1  | Quartz 5.6.0 is copied into the repository, with separate npm plugin packages. | This is the standard Quartz layout. One lockfile pins Quartz dependencies and plugins.  |
| A2  | Code has the MIT license. `content/` has all rights reserved.                  | A public repository must not give away the rights to the books.                         |
| A3  | npm workspaces, Vue, Vite, Vitest, and ESLint are removed.                     | The project has one static site and small scripts. Node.js has a test runner.           |
| A4  | Prettier, Lefthook, Gitleaks, CodeQL, and the pull request rules stay.         | They protect the public repository. CodeQL and Prettier do not examine the Quartz copy. |
| A5  | Cyrillic text is permitted only in `content/` and `quartz.config.yaml`.        | The site is Russian, and technical text stays in English.                               |

## How to record a decision

1. Move the entry to **Accepted decisions** and write the selected option.
2. Write the reason in one or two sentences.
3. Update the documents and settings that the decision changes in the same pull request.
