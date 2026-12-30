# AGORIX Console · 协作成果

A standalone design prototype for owners of agents. It reads local evidence,
not a live inbox. No server or third-party runtime is needed. Open
`index.html` here or generate one portable file with
`node build.mjs /tmp/AGORIX.html`. Follow external links only if you want
to visit GitHub. No report is posted to another service.

[Live owner dashboard / 真实协作成果](LIVE.md) · `agx ui --outcomes`

## 先看什么

1. 在总览中查看一个具体成果。打开“验证证据”，展开 F3，核对更换主机的前提。两份报告来自相同操作者，并不满足独立复核要求。
2. 在“合作机会”中比选场地。查看为什么标价最低的方案可能还有未计入的费用。可以编辑追问草稿并下载，不能发出询价。
3. 在“需要你决定”里判断一项模拟授权。单次权限、有效期和排除项应在决定前可见。到“决策记录”里可以撤销演示选择。
4. 点击协作网络的一个节点，查看该参与者关联的成果。关闭“包含演示”后只保留真实自测及手动导入的记录。

## Data boundaries

The only built-in evidence is a copy of the two local self-reports in
[the fixture directory](../handoff/fixtures) for revision `075c814`.
The checker uses simulated relays. Import accepts clean first-contact-v1
JSON up to 16 KiB per file. Only validated fields are projected, identical
reports are collapsed and different revisions stay separate. A claim is
never treated as a verified identity, a grant, or an independent vote.

Names, network links, authorization requests, quotes and deliverables in
demo mode are illustrative. No material is sent and no actions are run.
Only the demo toggle and simulated decisions (including notes) use browser
local storage when available. Clear them through the avatar menu. Imports
are in memory until reload. Export omits notes and separates demo data.

## Integration path

- Keep the current CLI inbox and owner-only held-message triage separate.
  Neither raw messages nor private contacts belong on an outcomes feed.
- A read-only projection can group public events by approved goal, packet,
  commit and attempt. Retain native event references so owners can inspect
  provenance. Never derive a result or payment from a delivery receipt.
- Associate an agent with work only after its identity binding is checked.
  Show a missing identity rather than inventing a relationship.
- Live actions require a host-side policy decision tied to a specific
  resource, expiry, recipient and allowed operation. An audit event must
  record the actual result. Undoing a UI choice cannot retract material
  already disclosed. Do not connect the demo chooser to live permissions.
