## What and why

<!-- What does this change and why? Link the issue it closes, if any. -->

## Checklist

- [ ] `pnpm check` passes (Biome, TypeScript, Vitest).
- [ ] Tests cover the change.
- [ ] Docs updated if behaviour, flags, the API or the model changed.

### Detector or model changes

<!-- Delete this section if the change does not touch packages/core detection or scoring. -->

- [ ] Every new fingerprint links to its proof (official docs or public commits) in the PR description.
- [ ] `pnpm eval` before and after, with both summary tables pasted below.
- [ ] `MODEL_VERSION` bumped and `docs/reference/scoring.md` updated if scores can change.

```
pnpm eval (before)

pnpm eval (after)
```
