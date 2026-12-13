# Architecture decision records

Short records of the decisions that shape this project: the context, what was decided, what else was considered and what it costs. A decision that changes gets a new record that supersedes the old one; old records are not rewritten.

| ADR                                    | Decision                                                    | Status   |
| -------------------------------------- | ----------------------------------------------------------- | -------- |
| [0001](0001-shared-typescript-core.md) | One TypeScript analysis core shared by every client         | Accepted |
| [0002](0002-evidence-first-scoring.md) | Score = direct evidence and patterns, damped by human signs | Accepted |
| [0003](0003-serverless-on-vercel.md)   | Serverless functions on Vercel behind the CDN cache         | Accepted |
| [0004](0004-zero-dependency-cli.md)    | A CLI with no runtime dependencies, bundled into one file   | Accepted |

New records: copy the headings of an existing one, take the next number and add it to this table.
