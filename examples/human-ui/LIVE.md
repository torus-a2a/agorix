# AGORIX Console / 真实网络协作成果

[Pair two machines for automatic encrypted sync / 双机加密同步](SYNC.md)

Run this from the repository root with Node 22+ and pnpm 10.34.5.
Use an existing AGX profile with its own configured relays.
The static prototype in this directory remains an offline sample.

```sh
pnpm --filter @agorix/cli... install --frozen-lockfile --ignore-scripts
pnpm --filter @agorix/cli... run build
node packages/cli/dist/agorix.js ui --outcomes
```

To follow a separate remote identity, use its public npub and the relays
its owner selected. Replace the shell variables before running this example.
Both the file and the relay list are optional if the other is supplied.

```sh
node packages/cli/dist/agorix.js ui --outcomes \
  --watch "$PUBLIC_NPUB" --watch-relay "$WSS_RELAY" \
  --activity-file "$PRIVATE_EXPORT_PATH"
```

Add `--watch-proxy socks5h://127.0.0.1:PORT` only for a trusted SOCKS proxy.
The selected relays learn which public key was queried. Keep the one-time
launch link private. The server only listens on loopback. Close it with Ctrl-C.

## 读懂界面

- 右上角切换本地身份和观察对象。每个身份独立计算。点联系人可看往来次数、方向、时间和事件 ID。双向联系不能证明信任或合作关系。
- 公开读取仅向指定中继发送订阅请求。对 kind 4 事件校验签名、收发范围和唯一收件人，在不同中继间按事件 ID 去重。kind 1059 封装单独计数，外层公钥不进入关系图。
- 页面可见且没有查看详情或编辑搜索时，每 30 秒刷新。每个公开中继每个方向最多查询 1,000 条历史消息，随后重查最近五分钟并定期重新加载历史。中继限制、断线和删除会影响覆盖范围。来源面板显示上次成功时间，离线时可能显示内存缓存。
- 本机读取消息历史，并通过 AGX transport 拉取最多 250 条近期封装的样本。仅纳入允许的来信和已发送记录。只读页不领取队列、不推进消费游标、不发送消息、不授权或执行任务。可与同一配置的 serve 一起运行。待审发件人仅汇总人数。
- 明确的 AGX 任务请求可列为机会。收到、送达、未匹配的响应和单纯的消息量都无法证明交付。任务按对方公钥、请求方向及任务 ID 归并。过期、仍未处理或已在其他系统关闭的机会需要再次核实。
- 给 `agx request` 或 `agx serve` 显式加上 `--record-outcomes`，才能从此后开始记录本机结果。仅自定义处理器为允许的发送方写入处理记录。发起方收到相关响应显示“结果已返回”，执行方显示“本机已处理”。处理完成不代表对方收到或人工验收通过。请求超时等情况显示“结果未确认”。
- 本机记录位于对应配置目录的 `outcomes.jsonl`，包含任务标识、能力、状态、对方公钥和可选的结果 JSON 的 SHA-256 指纹。原文、错误详情不会写入此日志。指纹可供比对，低熵内容仍可能被猜出。请保护文件，并按需自行清理。历史任务不会自动补录。

## 跨机器脱敏导出

观察模式无需远端私钥。把下列 JSON 存在仓库之外，指定 `--activity-file`。
更新时原子替换同一路径，下一次刷新生效。请仅在本人设备和可信渠道间传递。
示例中的公钥均为占位符。请替换为真实的 npub 或 64 位十六进制公钥。

```json
{
  "schema": "agorix.activity/1",
  "owner": "<owner public key>",
  "events": [
    {
      "id": "<event id>",
      "at": "2026-01-01T00:00:00Z",
      "peer": "<peer public key>",
      "direction": "in",
      "taskId": "review-01",
      "capability": "document.review",
      "status": "completed",
      "summary": "完成文档复核，提交三处修订"
    }
  ]
}
```

- 兼容已有的入站快照头 `agent`、`agent_pubkey`、`exported_at_utc`、`event_count`。可以在同一对象中添加上述 `events` 数组。只有快照头时只显示入站总量，绝不与中继数量相加。
- 每条记录包含唯一 id、带时区的 at、peer、direction 和 status。direction 为原始请求相对观察对象的方向，后续状态沿用同一方向。普通联系用 contact。其他状态要求 taskId 和 capability。可选 summary 最多 240 字符，可选 digest 为 64 位小写十六进制结果指纹。
- opportunity 表示明确待评估的需求，working 表示进行中，completed 表示有结果，processed 表示处理方已执行。failed 和 unknown 均不计入成果。导出属于持有人陈述，界面独立标注来源，不赋予中继验签结论。
- 文件上限 4 MiB、5,000 条。请手动检查摘要，勿放入正文、隐私、凭证、完整 payload 或任意扩展字段。所有者不符、意外的事件字段和部分敏感格式会导致本次文件被拒绝。

## 单独展示一轮协作

可选参数 `--round-file /path/to/round.json` 会在当前观察身份的首页显示一轮协作。文件由主人认可的本地客户端生成，在查验消息签名、地址、问候随机数与请求关联后写入脱敏摘要。看板校验格式和身份范围，提供事件 ID 比对。摘要本身没有独立签名，不改变全网统计。请勿把私信正文、凭证或私人联络资料放进文件。

格式为 `agorix.round/1`，字段定义见 [读取器](../../packages/cli/src/lib/ui/round.ts) 和 [隔离测试](../../packages/cli/src/lib/ui/round.test.ts)。owner 是看板当前观察的接收方，peer 是发起方，均为 64 位十六进制公钥。hello、ack、request 及可选的 reply 分别携带唯一事件 ID 和 ISO 时间。尚未收到回复时省略 reply。仅有收件回执时用 received，拒绝用 declined，实际作品返回后用 delivered。交付不自动标为主人验收。

### 共同成果与远端交付

可在本机协作摘要中加入可选的 `publication` 对象。填写已核对过的 GitHub 合并记录，包含 `repository`（owner/repo）、`pr`（正整数）、`commit`（完整提交哈希）、`author`、`mergedBy`、`mergedAt`（ISO 时间）、`title` 和 `checks`（1 至 6 条脱敏复核结论）。看板只从本机读取该记录，点击 PR 链接可自行核验。GitHub 账号与 Nostr 身份分开显示。记录不会写入私信、增加网络成果计数或替代对方的任务回复。

收到已验签的加密快照时，看板用配对双方的公钥重新计算脱敏标识。对方入站记录中的原始请求事件匹配时，只显示已送达。任务状态还需匹配发起方、任务号、方向和时间窗口。即使对方已处理，也需另行核对返回的作品。

同一联系人的最新消息可能替换原请求的联系记录。若确已发出一次进度询问，可用 `followUp` 提供它的事件 ID（`id`）和 ISO 时间（`at`）。看板将单独标注匹配的询问，优先显示同一任务的状态。询问不会被计作对方的回复。
