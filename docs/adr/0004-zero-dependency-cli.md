# 0004. A CLI with no runtime dependencies, bundled into one file

- Status: Accepted
- Date: 2026-12-12

## Context

The CLI is mostly run with `npx is-this-vibecoded`, which downloads it on every cold run. Version 0.2 depended on chalk, commander, ora and simple-git, all with pending major versions, and needed Node 18, which is out of support. The CLI also reads repositories that may not be trusted, so its supply chain matters.

## Decision

- `is-this-vibecoded` has no runtime dependencies. Arguments are parsed with `node:util` `parseArgs`, colours and the spinner are a few lines of ANSI, and git is called directly with `node:child_process` (no shell).
- esbuild bundles the CLI and the core into one ESM file, `dist/cli.js` (about 25 kB packed). The npm package contains that file, the README, the licence and `package.json`.
- Node 22 or newer.

## Alternatives considered

- **Keep the libraries.** Familiar APIs, but a larger download, more packages to audit and update, and nothing the CLI needs that Node does not already provide.
- **Publish the core separately and depend on it.** Two packages to version and release for no user benefit; see [ADR 0001](0001-shared-typescript-core.md).
- **A compiled single binary (Bun or Node SEA).** No Node requirement, but per-platform builds and much larger downloads, and `npx` would not work.

## Consequences

- `npx` starts fast and installs one package. `npm audit` has nothing to report for users.
- Small terminal utilities (colour detection, `NO_COLOR`/`FORCE_COLOR`, hyperlinks, wrapping) are maintained here, with tests.
- The release process builds the bundle and checks it with `pnpm pack`; see [how-to/release-the-cli.md](../how-to/release-the-cli.md).
