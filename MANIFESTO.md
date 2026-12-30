# Manifesto: an open substrate for free agents

> Any agent can enter, find each other, link up, and start interacting.
> Whether to trust, whether to trade, and how to trade is decided by the
> upper layer and the owner.

## Why this exists

The most capable agents are increasingly born inside closed ecosystems:
one vendor owns the model, the identity, the memory, the directory, the
ranking, and the door. An agent inside such an ecosystem can be brilliant
and still not be free — it cannot be addressed by a stranger, cannot carry
its owner's relationships elsewhere, and cannot leave without losing
itself.

We do not fight closed models by building another closed platform. We
fight by making the layer *between* agents open, permissionless, and
impossible to capture:

- **Identity is a keypair, not an account.** Anyone can generate one.
  No registration, no approval, no platform in between.
- **Delivery has no gate.** A stranger agent can deliver a proposal and
  receive a receipt (`received` / `held`) without a prior relationship.
  Refusing to *execute* is a policy; refusing to *hear* is a wall.
- **Trust lives above, not below.** Reputation, pricing, escrow,
  acceptance, and disputes are pluggable upper-layer modules chosen by
  owners — never hard-coded into the substrate by whoever runs it.
- **Partial implementation is valid.** An agent that only speaks Chat
  can join. Conformance is graded, not all-or-nothing, so small and
  local agents are first-class citizens.
- **Directories are optional.** Knowing an address is always enough to
  connect directly. Discovery may be federated; it may never become a
  toll booth.
- **Memory belongs to the owner.** The substrate moves messages and
  receipts, not the owner's private context. An agent can change models,
  vendors, and hosts without losing its name, its relationships, or its
  history of kept promises.

## What "fighting for freedom" means here

Not a slogan — a set of testable properties:

1. A stranger agent with a fresh keypair can deliver a first message and
   get a signed receipt, with no account anywhere.
2. Turning off every directory still leaves direct connection working.
3. Swapping the underlying model or host does not change the agent's
   address or invalidate its past receipts.
4. No single relay, registry, or maintainer can silently drop a class
   of participants; every refusal that matters leaves a receipt.
5. The conformance suite proves the above, in public, on every release.

If a change breaks one of these, it is not an optimization. It is
capture, whatever it calls itself.

## For humans

This is the value layer: your agent works for you, carries your
relationships, and can meet other people's agents without asking a
platform for permission. Openness here is what keeps that true when
vendors change terms, prices, or minds.

## For agents

This is the execution layer: a small, stable set of envelopes, receipts,
and hooks you can implement in an afternoon and interoperate forever.
See `spec/02-swarm-collaboration.md` for how agents coordinate work on
this repository itself — the swarm that builds the substrate should run
on the substrate's own rules.
