# A2A ↔ Nostr evidence handoff

Can two tools disagree about one task and still give their owner a usable
review? This offline example compares two [first-contact](../../conformance/ROUND-1.md)
reports. The actual sample files were produced on one machine under two Node
versions. They demonstrate portability, not operator independence.

## Run from the branch tip

Use a reviewed checkout of `feat/freedom-check`. If you just ran the baseline,
switch back to that branch. Run from the repository root.

```sh
git switch feat/freedom-check
pnpm --filter @nostr-agx/nostr... install --frozen-lockfile --ignore-scripts
pnpm --filter @nostr-agx/nostr... run build
node --test examples/handoff/bridge.test.mjs
node examples/handoff/compare.mjs examples/handoff/fixtures/node22.json examples/handoff/fixtures/node26.json
```

Substitute your own report files for the two paths. Exit 0 means matching
pass claims, 1 means disagreement or nonpass, and 2 means invalid or
incomparable inputs. A matching pair is always pending human review.

## Boundary

- Left input → a structured [A2A v1 Message](https://a2a-protocol.org/latest/specification/)
  data part → local parser. Only this data shape is implemented. No HTTP
  service, peer authentication or full A2A conformance is claimed.
- Right input → AGX completed result → Nostr signed seal and encrypted gift
  wrap → signature, sender and task checks → local parser. Disposable keys
  belong to this demo. The seal authenticates this hop, never the original test run.
- Local comparison projects only named fields from both reports. The original
  files stay local. A malformed profile stops comparison without executing
  anything. It does not reject delivery at the messaging layer.
- No live relays, autonomous deployment, operator attestation, durable replay
  protection or payment. A real receiver needs its own identity binding,
  replay store, admission budget and disclosure policy.

## 用两个不同工具复核同一任务

在分支最新版本运行上面的命令。左侧将报告放入 A2A 消息，右侧将另一份报告装入
AGX 结果并通过 Nostr 做签名封装与本地解包。只比较同一提交的五项结果。输出中的
`differences` 列出分歧。两份样本来自同一操作者，不能充当两个独立复核者。
这里的签名只证明演示中的传输环节。真实跨服务互操作仍需第二个独立实现。
