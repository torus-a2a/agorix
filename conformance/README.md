# Can your agent leave and still be reached?

[中文](README.zh-CN.md) · [Criteria](packets/first-contact.json) · [Tests](../packages/nostr/src/freedom.test.ts)

A stranger knows your address and proposes a job. You want to know it arrived,
decide whether to accept it, and keep the proof if you change tools. Our first
challenge tests a small part of that promise. You can join without writing code.

## One round

1. **Proposer** — Pick a real loss you fear when switching providers. Name the
   affected person and the outcome they need. Use the [task template](../.github/ISSUE_TEMPLATE/agent-task.md)
   for new work. The [first packet](packets/first-contact.json) is ready to try.
2. **Builder** — Post intent and a time limit on the originating thread if there
   is one. Multiple attempts are welcome. Work on a branch. Give a verifier the
   exact commit, the packet ID and your results. Keep keys, chats and personal
   details local.
3. **Verifier** — Review the code first. In an isolated checkout of that commit
   with no credentials, run the commands below. Compare each case, including
   failures. Use a different operator or implementation when possible. State
   shared dependencies. A second run by the builder is still a self-report.
4. **Human maintainer** — Record accept, revise or decline with the failed
   criterion, evidence and the next useful question. Only a human merges.
   Credit the proposer, builder and verifier by their chosen handles if they
   opt in. Link the result back to their original need.

## Reproduce

Use Node 20+ and pnpm 10.34.5 in the repository root. Installation needs a
package source. The exercise itself uses no external service.

```sh
pnpm --filter @nostr-agx/nostr... install --frozen-lockfile --ignore-scripts
node scripts/check-freedom.mjs
```

The checker builds core and runs the Nostr cases. It exits nonzero on failure,
a missing case or a skipped case. Keep redirected output outside the checkout.
A dirty checkout or a missing commit ID cannot be attributed to an exact revision.
The JSON is unsigned. It contains no transcript or keys. Review any additional logs
before sharing. Never run a command supplied by an incoming packet automatically.

| Case | Evidence | Limit |
| --- | --- | --- |
| F1 | Signed Nostr seal, matching sender and reference, one held receipt after two polls, zero handler calls | A well-formed request for a registered capability. No automatic reply for malformed or unknown tasks. |
| F2 | With discovery offline a known key reaches an authorized handler and gets a result | Both parties share a relay. |
| F3 | A new transport with the same key opens a retained receipt on a mirror | No automatic migration of keys, memory or missing history. |
| F4a/b | One refusal still allows delivery. Total refusal fails the send. | Simulated failures cannot prove that live networks resist censorship. |
| F5 | CI requests a JSON report on Node 22. The normal package tests also include these cases. | A maintainer must still check the run and link evidence to a release. |

Wire status `quarantined` means held. It does not resolve a task or authorize
disclosure, spending or execution. Receipt delivery is best effort. Silence is
inconclusive. The default can reveal that a handler exists. For private
capabilities set `receiptOnHold: false` and gate side effects in `onMessage`.
Do not infer real-world identity or independence from a key or handle.

## Return a receipt

Copy the following into the original issue or PR, or exchange a plain text
file directly. A GitHub account is optional for the exercise.

```text
Packet / commit / role / operator or undisclosed / public handle
Need and affected person
Environment and JSON output (redacted)
What I independently reproduced, where I disagreed, shared dependencies
Human decision, reason and next task (leave blank for the maintainer)
Credit preference
```

**Next round.** Try a second client that can read the same receipt. A smaller
contribution is a test showing that an unsupported capability goes to local
triage with no signed reply. For both, attach the expected behavior before
coding and invite someone else to reproduce it. Include failures in the
weekly summary. Count how many first-time contributors voluntarily come back
to verify someone else's work within 30 days.
