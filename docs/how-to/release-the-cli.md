# Release the CLI

How to publish a new version of the npm package `is-this-vibecoded`. The website deploys itself (see [deploy](deploy.md)).

Versions follow semver for the CLI's flags and output: the JSON output is the API `Report`, so a new `schemaVersion` is a major release. `MODEL_VERSION` (the scoring model) is versioned separately and only needs a minor CLI release.

## Steps

1. Make sure `main` is green: `pnpm check`.
2. Bump the version and build: `pnpm release patch` (or `minor`, `major`). The script runs the checks, updates `packages/cli/package.json`, builds `dist/cli.js` and prints the remaining steps. It does not commit, tag or publish.
3. Add the release to [CHANGELOG.md](../../CHANGELOG.md).
4. Commit, then tag: `git tag cli-v1.2.3`.
5. Publish from the package folder with pnpm (it rewrites `workspace:` versions and runs the build again):

   ```bash
   cd packages/cli
   pnpm publish --access public
   ```

6. Check it: `npx is-this-vibecoded@latest --version`.

## Before publishing

`pnpm pack` in `packages/cli` shows exactly what will be uploaded: `dist/cli.js`, `README.md`, `LICENSE` and `package.json`, about 25 kB.
