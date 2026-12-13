# Add a detector

How to teach the analyzer a new AI tool, or a new fingerprint of a tool it already knows. A detector is data: one entry in `packages/core/src/tools.ts` plus tests. No scoring code changes.

## 1. Confirm the fingerprint

Only fingerprints that anyone can check are accepted. Before writing code, collect at least one of:

- the tool's official documentation describing the trailer, bot account, branch name or file, or
- public commits or repositories that show it, preferably in the tool's own repository (vendors use their own agents).

GitHub's commit search is the quickest way to find real examples:

```bash
gh search commits '"Co-authored-by: Example Agent"' --limit 5 --json repository,sha,commit
gh api repos/OWNER/REPO/commits/SHA --jq .commit.message
```

Check what else the pattern would match. A trailer that names a person-like word (`Co-authored-by: Devin`) must be tied to the vendor's e-mail or bot account, or it will credit humans called Devin. Release and changelog bots that belong to an AI company are not AI-written code.

## 2. Add the entry

Open `packages/core/src/tools.ts` and add an object to `TOOLS` (or extend an existing one). Every field is optional except `id`, `name`, `kind` and `url`; matching is case-insensitive.

```ts
{
  id: 'example',                    // stable, lowercase; appears in the API
  name: 'Example Agent',
  kind: 'agent',                    // agent | assistant | platform | workflow | config
  url: 'https://example.dev',
  // Commit messages: trailers and footers.
  message: [/^co-authored-by:[^\n]*<agent@example\.dev>/im],
  // Named group `model` when the signature names the model.
  models: [/^co-authored-by:\s*example \((?<model>[^)\n]+)\)/im],
  // "name <email> login" of the commit author and committer.
  identity: [/\bexample-agent\[bot\]/i],
  // Source branch of merged pull requests ("Merge pull request #1 from owner/example/fix").
  branches: [/^example\//],
  // Tracked files. `strong` only for files that prove generated code (an agent's chat log).
  files: [{ pattern: /^\.example\//, strength: 'moderate' }],
  // package.json dependencies that only the tool adds.
  dependencies: ['example-tagger'],
  // README text left by an app builder's template.
  readme: [/built with example builder/i],
}
```

What each field feeds:

| Field                    | Evidence signal                                                    |
| ------------------------ | ------------------------------------------------------------------ |
| `message`, `identity`    | `evidence.agent-commits` (share of commits the tool signed)        |
| `models`                 | the tool's `models` in the report (no extra points)                |
| `branches`               | `evidence.agent-branches` (merges dated 2025 or later only)        |
| `files`                  | `evidence.agent-config`, or `evidence.app-builder` for `platform`s |
| `dependencies`, `readme` | `evidence.app-builder` for `platform`s, a hint otherwise           |

Add a comment above the entry with the source you confirmed in step 1. Keep the patterns anchored (`^co-authored-by:`, `^\.example\/`) so they cannot match in the middle of unrelated text.

## 3. Test it

In `packages/core/test/evidence.test.ts`, add a case to the table at the top of `describe('commit attribution')` for commit fingerprints, or to `describe('files and README')` for files. Use the exact text you found in step 1. If the entry extracts a model, add it to the model extraction test:

```ts
['Example trailer', { message: 'Fix\n\nCo-authored-by: example (gpt-9) <agent@example.dev>' }, 'example'],
```

Add a negative case too when the pattern is close to something a human could write.

## 4. Document it

Add a row to [reference/detectors.md](../reference/detectors.md) with the fingerprint and its source. `pnpm test` fails if a tool in `TOOLS` is missing from that page. If the tool is popular, add it to the table in the README. The website's methodology page lists the tools by itself.

## 5. Check the model

```bash
pnpm check
pnpm eval
```

A new fingerprint can only raise scores, so check that `human` and `established` false positives did not move (see [evaluate a model change](evaluate-a-model-change.md)). Bump the patch version of `MODEL_VERSION` in `packages/core/src/version.ts`, and paste the before and after `pnpm eval` tables in the pull request.
