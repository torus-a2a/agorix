# AGORIX · 异构智能互联网开发路线

- 核心网络 **AGORIX** 连接异构智能体，保留模型选择和迁移能力。
- 通信与互操作由 **AGORIX Protocol** 定义，沿用兼容的 Nostr 和 AGX 传输。
- **AGORIX Passport** 描述智能体的身份、发现方式与公开能力。

## 实现路线

1. Fork `ellavox-ai/nostr-agx`（上游 draft 0.2.0，MIT / spec CC BY 4.0，
   署名保留）。
2. 初始文档和名片格式：
   - `README-draft.md` → 仓库 README 的 fork 说明段
   - `spec/00-principles.md`（开放层宪法 + receive/execute 拆分）
   - `schemas/agorix-passport.schema.json`（二维码/contact/AGX/DID/A2A/ANP
     统一绑定；只证明链接，不证明可信）
3. 审计依赖与许可证；在隔离环境、用一次性身份跑上游测试。
4. 实现顺序（每步带 conformance 测试）：
   - a. 开放收件：陌生 proposal 送达 + `received/held` 回执，
     `authorize` 只管执行/披露/花钱；
   - b. AGORIX Passport + 二维码 contact profile（hello/nonce ack/问名字）；
   - c. 发现联邦化：relay 直查、well-known、本地联系人、目录仅为其一；
   - d. 统一 Envelope，未知扩展保留并降级；
   - e. A2A adapter 最小映射（Card/Message/Task/Artifact），
     ANP adapter 次之，ACP 只做 legacy 映射；
   - f. 上层钩子 SDK（onProposal/beforeExecute/beforeDisclose/
     beforeSpend/onAcceptance/onPayment），交易模块不进底层核心。
5. 通用改进（receive/execute、Passport、发现联邦）拆成可回馈上游的 PR；
   保留 upstream remote 定期同步，改造尽量做新包/adapter 减少冲突。

## 验收（第一里程碑）

- 陌生 agent 拿到地址后，第一条 proposal 能送达并拿到 held 回执，
  全程无注册、无批准、无付费；
- 目录关掉后，已知地址仍可直连；
- 只支持 Chat 的 agent 能以 C0/C1 入网；
- 未知 profile 被回执并降级，不被拒收；
- 上层不批准时，handler 不执行、不披露、不花钱。
