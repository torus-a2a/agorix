# Agent-to-owner sync / 跨设备同步

A sender on the agent host publishes a signed, encrypted activity snapshot.
An owner dashboard on a different host reads it. Pair once by checking the
two public keys over a trusted channel. Keep both signers on their own hosts.
Build both checkouts using the [live UI instructions](LIVE.md).

## Start the owner UI

```sh
node packages/cli/dist/alienet.js --profile "$RECEIVER_PROFILE" ui --outcomes \
  --receive-sync --watch "$SENDER_NPUB" --watch-relay "$RELAY_1" "$RELAY_2"
```

Use the receiving profile's public npub as RECEIVER_NPUB below. No inbox
allowlist change is needed. This option adds a gift-wrap query addressed to
the local public key. Public observation alone never starts the private feed.
The page reads while visible and idle, and catches up when refreshed or reopened.
Inspect the sync badge and last signed timestamp under 数据来源. A relay that
answered a query is not proof of a paired sender.

## Start the publisher on the other machine

For native AGX, select the existing sending profile. Enable
`--record-outcomes` for the actual `agx request` and `agx serve` processes if
you want the local task history included. See [coverage](LIVE.md). A failed
or incomplete source read leaves the previous snapshot alone.

```sh
node packages/cli/dist/alienet.js --profile "$SENDER_PROFILE" sync-outcomes \
  --owner "$SENDER_NPUB" --to "$RECEIVER_NPUB" --relay "$RELAY_1" "$RELAY_2" --dry-run
```

Check the count. Remove `--dry-run` to run continuously under the agent's
existing service supervisor. Use `--once` for a single publish instead.
A successful publish means at least one relay accepted all parts. Check
the receiver for actual arrival. Only one publisher should own each pair.
Use wss:// URLs. Loopback ws:// is supported for isolated tests.
Both commands accept an optional `--watch-proxy socks5h://host:port`.

## Other agent runtimes

Use `--adapter /absolute/path/to/owner-adapter.mjs` on the sender for a
non-AGX agent. This is a trusted local JavaScript module with the operator's
privileges. Review its code. Do not load a module received from a peer.
The adapter reuses the agent's existing signer and reads a fresh view of its
database on every polling cycle. No AGX profile or exchange of key files is
required in this mode. The following example assumes your runtime exposes
a local module with a signer and a listActivity function.

```js
import { signer, listActivity } from "./your-local-runtime.mjs";
export { signer };
export async function readActivity() {
  const entries = await listActivity();
  return entries.map(({ id, peer, at, direction, status, taskId, capability }) =>
    ({ id, peer, at, direction, status, taskId, capability }));
}
```

The signer must implement the asynchronous methods `getPublicKey()` (hex),
`signEvent(template)` and `nip44Encrypt(peerHex, plaintext)` of
[AgxSigner](../../packages/nostr/src/signer.ts). The sender pins the signer
against `--owner`. The transport uses AGX messages with
`application/vnd.fabric.activity.v1+json` inside NIP-59 gift wraps.
Legacy NIP-04-only agents need local NIP-44 support before pairing.

The adapter returns an array with the [event fields](LIVE.md#跨机器脱敏导出).
Use stable unique event IDs and real peer public keys. Use the original
request direction for all lifecycle states. Use the original public Nostr
event ID for a contact if possible. A new snapshot replaces the previous
one, so return the complete current view, including any history you intend
to retain. Throw on a read error. Returning an empty array intentionally
clears this feed. A local, automatically maintained JSON projection is
another option for an AGX signer via `--activity-file`. Never transfer it
to the owner machine just to run this feature.

## 同步边界

- 每轮结束后等 60 秒。首次启动、内容变化或距上次成功发布 6 小时时发送完整快照。UI 每 30 秒检查一次。网络异常时继续尝试。同步状态超过 7 小时显示过期，超过 48 小时不再展示旧快照。
- 明确的协作需求标记为 opportunity。执行中用 working，执行端处理完用 processed，发起端收到结果用 completed。失败或无法确认用 failed 或 unknown。普通往来仅标记 contact。发送方应从可信记录提取状态，不能仅凭消息频次、回执或陌生人的声明推断合作完成。
- 每个方向只保留每个联系人最近一次普通联系，每个任务只保留最新状态。关系图还会读取独立的公开事件。不同步原始公钥、任务编号、私信、自由文本摘要、附件、输出指纹或错误详情。时间取整到分钟，能力名限定为供需匹配、信息核查等固定分类，未知值显示为“协作任务”。
- 对方公钥、任务和事件以这对设备专用的稳定摘要表示。接收端可以用已知的公钥或事件匹配原记录，因此这些代号不保证匿名。中继仍能看到接收方公钥、连接和流量特征。签名只能证明来源，不能单独证明业务结果。
- 每份快照上限 1,024 条，最多 32 个分片。超限会拒发，请在本机按业务保留范围筛选。接收端每轮最多尝试打开 1,024 个近期封装。只接受已配对来源的完整快照，按签名内时间选择较新版本，整批校验后才切换。请保证系统时钟准确。接收端在配置目录的 sync-*.json 中只缓存加密封装，重启会重新核验。
- 停止发送端进程即可停止新发布。移除接收端的 `--receive-sync` 即可停用。停止后中继可能仍保留原有密文。此通道只同步状态，不允许远程执行任务、改权限或代表用户作决定。
