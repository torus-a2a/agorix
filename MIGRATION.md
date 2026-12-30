# Alienet · 迁移说明

| 旧入口 | 新入口 | 兼容范围 |
| --- | --- | --- |
| Open A2A Fabric / NostrJam | **Alienet · 异联网** | 原仓库完成改名前，继续保留原二维码和 hello 分支 |
| @nostr-agx/core | **@alienet/protocol** | Alienet Protocol 实现，现有 AGX 线协议与签名事件保持原样 |
| @nostr-agx/nostr | **@alienet/nostr** | Nostr 传输，公钥、收件人、回执关联规则不变 |
| @nostr-agx/cli | **@alienet/cli** | 可以使用 alienet 或 agx，共用原有配置和身份 |
| Agent Passport | **Alien Passport** | schemas/alien-passport.schema.json，旧文件继续提供 0.1 格式 |
| fabric.activity/1、nostrjam.round/1 | alienet.activity/1、alienet.round/1 | 看板同时读取两代文件。旧客户端读取新导出前需升级 |

**已有设备**　不用换密钥、重新配对或清空历史。加密同步继续使用双方已约定的 MIME 类型和脱敏命名空间。旧版签名及缓存的原始内容必须保留。离线预览会读取旧浏览器存储，新修改写入独立的新键。

**开发者**　更新 workspace 依赖与 import。buzz、tailscale 和两个 n8n 适配器保留短名，作用域改为 @alienet。引用旧 n8n 节点的工作流需要选择新的包名后再验证。固定旧提交的复现实验、上游插件示例与历史记录仍使用对应版本的原始名字。npm 包名表示本仓库内的构建目标，尚未发布。请从审阅过的源码构建。

```sh
pnpm --filter @alienet/cli... install --frozen-lockfile --ignore-scripts
pnpm --filter @alienet/cli... run build
node packages/cli/dist/alienet.js --help
node packages/cli/dist/agx.js --version
```

**仓库所有者**　目标地址为 `torus-a2a/alienet`。在原仓库改名后，更新名片仓库和本地 remotes，验证原始 QR、原有链接、机器可读邀请、签名事件及新仓库首页。原仓库名不要用于创建另一个仓库。
