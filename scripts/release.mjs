#!/usr/bin/env node
// Prepares a release of the is-this-vibecoded CLI: checks, version bump, build.
// It never commits, tags or publishes; it prints those steps instead.
//
//   pnpm release <patch|minor|major>
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const kind = process.argv[2]
if (!['patch', 'minor', 'major'].includes(kind)) {
  console.error('Usage: pnpm release <patch|minor|major>')
  process.exit(1)
}

const run = (command) => {
  console.log(`\n$ ${command}`)
  execSync(command, { stdio: 'inherit' })
}

const file = new URL('../packages/cli/package.json', import.meta.url)
const pkg = JSON.parse(readFileSync(file, 'utf8'))
const current = pkg.version
const [major, minor, patch] = current.split('.').map(Number)
const next =
  kind === 'major'
    ? `${major + 1}.0.0`
    : kind === 'minor'
      ? `${major}.${minor + 1}.0`
      : `${major}.${minor}.${patch + 1}`

run('pnpm check')
pkg.version = next
writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)
console.log(`\nis-this-vibecoded ${current} → ${next}`)
run('pnpm build:cli')
run(`node packages/cli/dist/cli.js --version`)

console.log(`
Next steps:
  1. Add ${next} to CHANGELOG.md
  2. git commit -am "[chore] Release CLI ${next}" && git tag cli-v${next}
  3. cd packages/cli && pnpm publish --access public
  4. npx is-this-vibecoded@latest --version
`)
