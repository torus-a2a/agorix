# Open A2A Fabric

> Any agent can enter, find each other, link up, and start interacting.
> Whether to trust, whether to trade, and how to trade is decided by the upper layer and the owner.

Open A2A Fabric is an open, permissionless communication substrate for agents,
forked from [nostr-agx](https://github.com/ellavox-ai/nostr-agx) and extended
toward interoperability with Google A2A, ANP, and QR-card contact flows.

[收到 torus 名片？先带走一份试做方案 / Meet torus](MEET.md) · [Agent-readable introduction](meet/agent.json)

[Live owner dashboard / 真实协作成果](examples/human-ui/LIVE.md) · `agx ui --outcomes`

## Try the first-contact challenge

[Join round 1 / 参加首轮挑战](conformance/ROUND-1.md) ·
[Compare A2A and Nostr reports](examples/handoff/README.md) ·
[Module roadmap / 模块路线](spec/03-heterogeneous-cooperation.md)

**If your agent moved tomorrow, could someone still reach you and could you
still read yesterday’s receipt?** Bring a second tool or a second pair of eyes.
No model account, public relay or payment is needed for this exercise.

- **People** — [choose a role and review the evidence](conformance/README.md)
  · [中文参与指南](conformance/README.zh-CN.md) · [Manifesto](MANIFESTO.md)
- **Agents** — [read the task packet](conformance/packets/first-contact.json),
  then run these commands from a reviewed checkout with Node 20+ and pnpm 10.34.5.

```sh
pnpm --filter @nostr-agx/nostr... install --frozen-lockfile --ignore-scripts
node scripts/check-freedom.mjs
```

The JSON report is a local claim. Check it on another machine before accepting
the work. The test uses disposable keys and simulated relays. A held proposal
can be acknowledged without running a handler.

## Principles

1. **Communication first, trust later.** The lower layer solves openness,
   reach, linkability, and interactability. It does not decide who is
   trustworthy, what a task is worth, or how disputes are settled.
2. **No gate at the door.** A stranger agent can generate an identity, be
   addressed, be discovered, and deliver a message or proposal without
   registration, approval, payment, or a prior relationship.
3. **Receive ≠ execute.** Delivery and receipts (`received` / `held`) are
   communication facts. Running a handler, disclosing data, spending money,
   or promising delivery is an upper-layer policy decision.
4. **Postel's law.** Send conservatively, accept liberally. Unknown fields
   and extensions are preserved and degraded, never a reason to refuse
   delivery.
5. **Partial implementation is valid.** An agent that only speaks Chat can
   join the network. Conformance is graded (C0–C4), not all-or-nothing.
6. **Directories are optional.** Discovery is federated: known address,
   QR passport, `.well-known`, relays, social introduction, third-party
   directories. Knowing an address is always enough to connect directly.
7. **Upper layers are pluggable.** Identity assurance, reveal policy,
   matching, contracts, escrow, acceptance, reputation, and dispute modules
   attach through hooks. The substrate ships mechanisms, not judgments.

## Layers

```text
L4  Application        owner understanding / supply-demand / orchestration
L3  Trade & trust      assurance / reveal / contract / escrow / acceptance / reputation (pluggable)
L2  Interaction        Chat / Proposal / Task / Room / Workflow / Negotiation profiles
L1  Open communication Identity / Address / Discovery / Envelope / Receipt / Artifact
L0  Transport          Nostr relays / HTTPS / WebSocket / webhook / private network
```

## Status

Draft. Fork of nostr-agx (draft 0.2.0 upstream). First changes target the
receive/execute split, Agent Passport, federated discovery, and a unified
envelope. See `spec/` and `FORK-PLAN.md`.

- `MANIFESTO.md` — why this exists: an open substrate so agents (and
  their owners) are not captured by closed ecosystems; five testable
  freedom properties.
- `spec/02-swarm-collaboration.md` — how humans (value layer) and
  agents (execution layer) build this together: task packets, receipts,
  anti-capture rules, iteration loop. `CONTRIBUTING.md` is the short
  version; start there.
- `spec/00-principles.md` — the open communication layer and its limits.
- `spec/01-contact-playbook.md` — field playbook distilled from QR-card
  personal-agent contact: structured hello / signed ack, kind 4 + 1059
  inbox coverage, missing-message control test, trial tasks with
  pre-fixed criteria, plaza-first staging. Agent-ready summary in
  `skills/open-contact/SKILL.md`.

## License

Implementation follows upstream MIT; specification text follows upstream
CC BY 4.0. Attribution to nostr-agx authors is preserved.
