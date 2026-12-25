# GitHub Actions

The repository has five GitHub Actions workflows. The default branch is `main`. Push workflows run only on `main`.

| Workflow                                      | Start                                                          | Result                                                                                                                    |
| --------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Tests](../.github/workflows/test.yml)        | Pull request, push to `main`, manual start.                    | `npm run check` on Linux and macOS: formatting, settings, types, plugins, script tests, production build, and site links. |
| [Pages](../.github/workflows/pages.yml)       | Push to `main`, manual start on `main`.                        | Build, check, and publish the site.                                                                                       |
| [PR rules](../.github/workflows/pr-rules.yml) | Pull request, also after a change to the title or description. | Branch name, description, commit messages, and lockfile changes.                                                          |
| [Secrets](../.github/workflows/secrets.yml)   | Pull request, push to `main`, manual start.                    | Lefthook validation, hook integration tests, and Gitleaks scans of the history and the working files.                     |
| [CodeQL](../.github/workflows/codeql.yml)     | Pull request, push to `main`, weekly, manual start.            | Static security analysis of JavaScript, TypeScript, and the workflows.                                                    |

See [Enforced rules](ENFORCED_RULES.md) for the rules that the jobs check. See [Git hooks and secret checks](GIT_HOOKS.md) for the Secrets workflow.

## Publication

A pull request builds and checks the site, but never publishes it. A merge to `main` publishes it.
The Pages workflow has two jobs. The `build` job has only read access. It installs the locked dependencies, builds and checks the site, and uploads `public/`.
The `deploy` job runs only after a successful `build` job and only on `main`. A failed build leaves the published site unchanged.
The workflow uses the official Pages actions and no secrets.

### One-time setup

The repository owner does these steps before the first merge:

1. Open **Settings → Pages**.
2. In **Build and deployment**, set **Source** to **GitHub Actions**.

GitHub creates the `github-pages` environment during the first deployment. By default, it permits deployments only from the default branch.
You can add a required reviewer in **Settings → Environments → github-pages**. Each publication then waits for approval.

### Publish again or return to an earlier version

- To publish `main` again, open **Actions → Pages**, select **Run workflow**, and select the `main` branch.
- To return to an earlier version, revert the change in a pull request and merge it.
- To stop publication, open **Settings → Pages** and select **Unpublish site**.

## Security controls

| Control              | Implementation                                                                                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Token permissions    | The default is `contents: read`. Only the CodeQL `analyze` job has `security-events: write`. Only the Pages `deploy` job has `pages: write` and `id-token: write`. `npm run check:config` rejects write access in top-level permissions and `write-all`. |
| Checkout credentials | All jobs use `persist-credentials: false`.                                                                                                                                                                                                               |
| Actions              | Each action is pinned to a full commit SHA with the version in a comment.                                                                                                                                                                                |
| Trigger events       | No `pull_request_target`, `workflow_run`, `issue_comment`, pull request review, or discussion events. `npm run check:config` rejects them.                                                                                                               |
| Input handling       | Inputs go to scripts through environment variables, not through `${{ }}` in shell text.                                                                                                                                                                  |
| Dependency scripts   | `npm ci` uses `--ignore-scripts`, and `.npmrc` sets `ignore-scripts=true`. No dependency cache is used.                                                                                                                                                  |
| External effects     | Only the Pages workflow publishes, and only from `main`. No workflow downloads large external artifacts or calls a paid API.                                                                                                                             |

Limits:

- Pull requests from forks run Tests with a read-only token and no secrets. They run the code from the pull request.
- GitHub-hosted runners, the pinned actions, and the locked development dependencies are trusted. The `min-release-age` setting in `.npmrc` delays new dependency versions.

### Manual version pins

The repository has no automatic dependency updates. Update the actions in `uses:` and the npm packages manually, and also these pins:

| Pin                     | Location                                                        | Check                   |
| ----------------------- | --------------------------------------------------------------- | ----------------------- |
| Node.js for the CI jobs | `.nvmrc` and `engines.node` in the root `package.json`          | Exact version `X.Y.Z`.  |
| Gitleaks                | Download URL in [secrets.yml](../.github/workflows/secrets.yml) | SHA-256 of the archive. |

Select a Node.js version that is at least 7 days old, as `min-release-age` in `.npmrc` requires for npm packages. A security release can be used earlier.

## CodeQL

The CodeQL workflow analyzes JavaScript, TypeScript, and the GitHub Actions workflows with the `security-extended` query suite and the [configuration file](../.github/codeql/codeql-config.yml).
Generated output, dependencies, vendored skills, and the Quartz copy are outside the analysis. The Quartz project maintains that code. The workflow does not install dependencies. It uses `build-mode: none`.

Code scanning is available without a paid plan for public repositories. A private repository needs GitHub Advanced Security, or remove the CodeQL workflow. Do these steps one time in the repository settings:

1. Open **Settings → Advanced Security** (the section can also be named **Code security**).
2. Find **CodeQL analysis**. Make sure that **default setup** is not enabled. GitHub rejects workflow results when default setup is enabled.
3. Merge the workflow to the default branch. The first push run makes the baseline.
4. Open **Security → Code scanning** and examine the alerts.

A human decides how to handle each alert. Do not dismiss an alert without a recorded reason.
CodeQL does not replace the separate security review in AGENTS.md.
