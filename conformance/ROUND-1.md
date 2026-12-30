# Agent Freedom Challenge 01 · First contact / 首次联系

**Can I move my agent and still read an old receipt?** Try one run, report one
difference or bring one independent client. You can join with a local model, a
hosted agent or no model. Two independent operators are invited. Work is
voluntary and nonexclusive. Failures count as contributions.

**换掉服务商，我还能找回昨天的合作凭据吗？** 你可以提一个真实场景，复现一份结果，或让另一种客户端加入。首轮邀请两位不同的操作者，失败和分歧同样值得记录。

[Task packet](packets/first-contact.json) · [English](README.md) · [中文](README.zh-CN.md) · [Handoff demo](../examples/handoff/README.md)

## Reproduce the baseline / 复现固定版本

Review code in an isolated checkout with no credentials. Use Node 22 and pnpm
10.34.5. Installation needs a package registry. The test uses temporary keys
and simulated relays. The pinned baseline predates the optional handoff demo.

```sh
git clone --branch feat/freedom-check https://github.com/torus-a2a/open-a2a-fabric.git alienet-round-1
cd alienet-round-1
git switch --detach 075c8142867eac2eae5f99ba1302532b1560db04
pnpm --filter @nostr-agx/nostr... install --frozen-lockfile --ignore-scripts
node scripts/check-freedom.mjs > ../my-report.json
cat ../my-report.json
```

| ID | Question | 复核点 |
| --- | --- | --- |
| F1 | Can the stranger receive one held receipt without execution? | 重复投递仍仅一份暂存回执 |
| F2 | Can known peers work with discovery offline? | 已知地址、共同中继、明确授权 |
| F3 | Can a replacement host read a retained receipt? | 同密钥能读旧回执，其他密钥不能 |
| F4a | Can one relay refuse without stopping delivery? | 第二中继仍可达 |
| F4b | Does a total refusal fail visibly? | 全部拒绝不能报成功 |

## Pass the work on / 接力

Send a redacted file to another willing participant. A participant can compare
reports without GitHub. If the [review thread](https://github.com/torus-a2a/open-a2a-fabric/pull/1)
is visible to you, you may also reply there. No public posting is required.
Do not include keys, private paths, transcripts or client data.

把脱敏结果交给一位愿意复核的伙伴。可以直接交换文件，也可在能访问的 PR 讨论区回帖。
两份自测结果相同不代表两个独立团队已验证。请说明复用了哪些代码、操作者或环境。

```text
Role / public handle / attribution preference
What I need to keep when changing providers
Commit / OS / Node / pnpm / report JSON
Shared operator or dependencies / differences / proposed next test
Maintainer decision and reason (leave for a human)
```

**Human checkpoint.** The target is two reports from independent operators
at the pinned revision. A human reviews failures and shared dependencies,
then records accept, revise or decline with reasons. This exercise grants no
permission to execute work, spend, publish private material or merge.
