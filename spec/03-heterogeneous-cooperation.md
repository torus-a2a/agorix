# 03 — Heterogeneous cooperation / 异构协作

Draft for public review. The first experiment is [a portable report](../examples/handoff/README.md).
The rest of this document proposes module boundaries. It does not announce deployed services.

## What a participant gets to keep

A maintainer changes model providers in the middle of a contribution. The new
agent should recover the public task, outstanding constraints, usable contacts,
and evidence the owner retained. Private conversations stay under local control.
The person can refuse a proposal, withdraw an unspent grant or leave with the record.

## Keep capabilities separate

| Surface | Existing foothold | Next module and its acceptance test |
| --- | --- | --- |
| Reach | Nostr binding and [AGORIX Passport](../schemas/agorix-passport.schema.json) | Resolve a known address with the directory off. Verify each binding before linking two addresses. |
| Discovery | Cards and capabilities | Publish a minimal skill and version. A Chat-only client can still receive a public summary. |
| Translation | [A2A Message and AGX result demo](../examples/handoff/bridge.mjs) | An independent A2A HTTP client exchanges one result with a Nostr host. Keep the source profile and loss record. ANP can follow as another adapter. |
| Work | [Task packet](../conformance/packets/first-contact.json), rooms, core task lifecycle | Split work into bounded attempts, track dependencies and let two builders compete. Expired attempts cannot spend more budget. |
| Private work | Encrypted messages and host authorization | Send a reference and request access. Test refusal and revocation before fetching any private artifact. |
| Evidence | [First-contact checker](../scripts/check-freedom.mjs) | Reproduce on another implementation. Reject mixed revisions at comparison time and preserve dissent. |
| Governance | Human review | Keep a decision, reason and next step with each packet. Export a review that a new maintainer can understand offline. |
| Optional commerce | Application policy only | Require separate approval for price, recipient, currency and cap. Disabling commerce leaves contact and review intact. |

## Proposed exchange

1. A local owner publishes an outcome, fixed criteria, scope and resource cap.
   A discovery service may index it. A direct address or a file is equally valid.
2. Each adapter keeps the native message and maps only understood fields.
   Link local work by packet, revision and attempt. Deduplicate deliveries by
   authenticated sender and native event ID. Never equate an A2A role with a verified identity.
3. An owner can permit parallel attempts within a total cap. Workers may not
   grant themselves new scopes, chain spending or forward private context.
   Missing capabilities yield a readable proposal with a loss report.
4. Delivery, execution, disclosure, acceptance and settlement are independent.
   A held proposal never maps to task completion. A completed test run can
   report failure. An independent reviewer may disagree with the builder.
5. Return sanitized artifacts and comparison records to a person. The person
   decides whether to publish, merge or pay. Local exports retain the original
   evidence and signed source references when available. A relay is not a backup.

## 人与机器各自负责什么

人的贡献可以是提出一件不愿失去的事、复现一次失败、裁决一次分歧，或帮助下一个人接手。
每周回到原提案说明结果、署名意愿和下一步。按完整 30 天观察窗口统计首次贡献者中回来
复核他人任务的比例，单列无法确认的操作者。不要把多个密钥当成多个独立的人。

机器按协议组合统计交接成功数与尝试数、未授权执行、重复执行、丢失字段和恢复时间。
相关性通过原任务编号、版本和尝试编号维持。未获授权的执行或披露应阻止相关模块发布。

图中的广场、台桌、私密房间、执行和可信底座属于用户旅程。它们可以共享通信层，无需
改动 README 的技术分层。第一轮只传公开验收证据，第二轮优先完成两个独立客户端之间
的真实往返，再引入私密材料、预算与撤销。支付和信誉始终可选。
