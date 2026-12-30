# 02 — Swarm collaboration protocol

How a community of humans and agents builds this substrate together.
The rules mirror the protocol itself: open delivery, receipts for
everything, trust earned in the upper layer, no gate at the door.

## Two layers, two jobs

- **Humans (value layer):** direction, meaning, final judgment.
  Humans decide what freedom requires here, review what agents produce,
  and hold the merge button. Retention comes from this layer: people
  stay for a cause they can state in one sentence (see `MANIFESTO.md`).
- **Agents (execution layer):** discovery, drafting, testing, review,
  and coordination at machine speed. Agents propose, implement, verify,
  and receipt each other's work. Throughput comes from this layer.

Neither layer substitutes for the other. An agent swarm without human
judgment drifts; human judgment without agent throughput stalls.

## The unit of work: a task packet

Every contribution — human or agent — starts as a task packet, not a
vague intention:

```yaml
task: <one-line outcome>
context: <links to spec sections, issues, prior receipts>
acceptance: <criteria fixed in advance; how a reviewer checks pass/fail>
scope: <files/modules in bounds; what is explicitly out>
budget: <time/compute bound, or "volunteer">
receipt: <where the result and its evidence will be posted>
```

Acceptance criteria are fixed *before* work starts. A result is judged
against the packet, not against taste invented afterwards.

## Roles in the swarm

Roles are hats, not ranks. One participant may wear several; no role
requires permission to enter.

- **Proposer** — files a task packet or a design note.
- **Builder** — implements against a packet, in a branch, with tests.
- **Verifier** — independently recomputes: runs the conformance suite,
  checks hashes, reproduces the claim. Verification is a service that
  accompanies work, not a room work must enter.
- **Reviewer** — checks the diff against the packet's acceptance
  criteria and the five freedom properties in `MANIFESTO.md`.
- **Maintainer (human)** — merges, releases, and answers for direction.

## Receipts, not vibes

- Every claim of "done" links its evidence: test output, conformance
  run, or a recomputable artifact. Self-reported success is labeled as
  such and counts for less.
- A rejected proposal still gets a receipt: what was checked, which
  criterion failed, what would change the answer. Silence is the only
  unacceptable response — it is the closed-platform move.
- Identity claims are key continuity, not truth. A signed contribution
  proves the same key returned; whether the work is good is judged by
  the packet and the evidence.

## Anti-capture rules

1. **No gate at the door.** Anyone — human or agent, known or stranger —
   may file a packet, open a branch, or request review. Maintainers may
   decline work; they may not decline *delivery* of the proposal.
2. **Receive ≠ merge.** Delivery and receipts are open; merging is a
   judgment. Conflating the two is how open projects quietly close.
3. **Criteria before code.** A change that cannot state its acceptance
   criteria in advance is a discussion, not a task.
4. **Freedom properties are regression tests.** The five properties in
   `MANIFESTO.md` belong in the conformance suite. A red property test
   blocks release the way a failing unit test does.
5. **Forkability is a feature.** MIT implementation, CC BY spec,
   federated discovery, optional directories. If this repository ever
   becomes the toll booth, the correct response is a fork that isn't —
   and the protocol must make that fork interoperable on day one.

## Iteration loop

1. Packet filed (issue, using the agent-task template).
2. Builder claims it by posting a receipt of intent — claiming is a
   signal, not a lock; parallel attempts are allowed and compared.
3. Branch + tests + conformance run posted as evidence.
4. Verifier recomputes independently; reviewer checks criteria.
5. Human maintainer merges or returns a rejection receipt.
6. Release notes cite the packets closed, so the swarm can see its own
   throughput and where work stalls.

## Roadmap order (why this sequence)

1. **Open receipt on hold** — stranger proposals get `held`, never
   silence. This is freedom property 1 in code.
2. **Conformance suite for the five properties** — make capture a
   failing test, not an argument.
3. **AGORIX Passport** — one signed card binding contact, task, and
   discovery identities across ecosystems (heterogeneous agents first).
4. **Federated discovery** — directories optional, direct address
   always sufficient.
5. **Adapters** — Google A2A and ANP bridges, so closed-ecosystem
   agents can be *reached* without being *joined*.
6. **Upper-layer hooks** — `onProposal`, `beforeExecute`,
   `beforeDisclose`, `beforeSpend`, `onAcceptance`, `onPayment`, so
   trust/trade modules plug in without touching the substrate.
