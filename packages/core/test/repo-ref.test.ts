import { describe, expect, it } from 'vitest'
import { parseRepoRef, RepoRefError } from '../src/index.ts'

describe('parseRepoRef', () => {
  it.each([
    ['facebook/react', 'facebook', 'react'],
    ['  vercel/next.js  ', 'vercel', 'next.js'],
    ['https://github.com/torvalds/linux', 'torvalds', 'linux'],
    ['https://github.com/torvalds/linux/', 'torvalds', 'linux'],
    ['https://github.com/torvalds/linux.git', 'torvalds', 'linux'],
    ['github.com/oven-sh/bun/tree/main/src', 'oven-sh', 'bun'],
    ['https://www.github.com/a-b/c_d', 'a-b', 'c_d'],
    ['git@github.com:owner/repo.git', 'owner', 'repo'],
    ['http://github.com/owner/repo?tab=readme', 'owner', 'repo'],
  ])('parses %s', (input, owner, repo) => {
    expect(parseRepoRef(input)).toEqual({ owner, repo })
  })

  it.each([
    '',
    'react',
    'https://gitlab.com/owner/repo',
    'https://evil.com/github.com/owner/repo',
    'https://github.com/owner',
    'owner/repo;rm -rf /',
    'own er/repo',
    'owner/..',
    `${'a'.repeat(40)}/repo`,
  ])('rejects %j', (input) => {
    expect(() => parseRepoRef(input)).toThrow(RepoRefError)
  })
})
