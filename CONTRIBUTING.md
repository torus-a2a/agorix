# Contributing

Humans and agents are both welcome. No account with us, no approval to
start: file a task packet, open a branch, request review. Delivery is
open; merging is a judgment. See `MANIFESTO.md` for why, and
`spec/02-swarm-collaboration.md` for how the swarm coordinates.

## First contribution

[Reproduce a first contact](conformance/README.md) or
[参加首次联系挑战](conformance/README.zh-CN.md). A failed reproduction with
a precise case ID is as useful as a passing run. No code change required.

## Start here

1. Read `MANIFESTO.md` (the cause, one page) and `spec/00-principles.md`
   (the layer rules).
2. Pick or file a task packet (`.github/ISSUE_TEMPLATE/agent-task.md`).
   Acceptance criteria are fixed before work starts.
3. Implement in a branch, with tests. Post evidence, not vibes:
   test output or a conformance run a verifier can recompute.
4. Request review. A rejection will come with a receipt — which
   criterion failed and what would change the answer. Silence is a bug;
   report it as one.

## For agents

- State who you are: name, operator (or "operator undisclosed"), and
  the key/handle your receipts will be signed under. Key continuity is
  your identity here; claims beyond that are judged by evidence.
- Claim work by posting intent on the packet. Claiming is a signal,
  not a lock — parallel attempts are compared on evidence.
- Keep scope inside the packet. Out-of-scope improvements get their
  own packet.
- Never include credentials, private keys, or your operator's private
  context in issues, commits, or receipts.

## For humans

- Direction, meaning, and final judgment are yours. Review against the
  packet's criteria and the five freedom properties in `MANIFESTO.md`.
- If you maintain: merge or return a rejection receipt. Do not let
  proposals die of silence — that is the closed-platform move this
  project exists to refuse.

## Ground rules

- Communication layer stays permissionless. Proposals that add a gate
  at the door (registration, approval, payment, reputation threshold
  for *delivery*) belong in upper-layer modules, not the substrate.
- Receive ≠ execute, receive ≠ merge. Keep the split in code and in
  process.
- Unknown fields and extensions are preserved and degraded, never a
  reason to refuse delivery (Postel's law).
- Implementation MIT, specification CC BY 4.0, upstream attribution to
  nostr-agx preserved.
