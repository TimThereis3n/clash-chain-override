# clash-chain-override

适用于 Clash Verge Rev / Mihomo（Clash Meta）内核的全局覆写脚本（JavaScript Override）。  
自动将自建 VLESS-Reality 节点注入现有机场订阅，并为每个有效机场节点批量生成链式代理（`dialer-proxy`），方便在面板中一键切换三种出站模式。

## 功能特性

- **自动过滤无效节点**：跳过机场订阅中的剩余流量、套餐到期、官网等提示类假节点。
- **自动防重复注入**：当检测到独立自建节点（`SG_MyOwn`）时自动跳过覆写。
- **批量生成链式节点**：为每个有效机场节点生成对应的 `节点名 → VPS` 链式出口。
- **无缝接管主分组**：将原订阅的主 `select` 策略组重命名为 `Switch Mode`，同步修正 `rules` 与其他策略组引用，并在其下方插入链式池与纯机场池。

## 切换模式说明

覆写完成后，在面板顶部的 **`Switch Mode`** 策略组中可自由切换三种路径：

| 模式名称 | 流量路径 | 适用场景 |
| :--- | :--- | :--- |
| `Computer→Airport→VPS→Target` | 本机 → 机场中转 → 自建 VPS → 目标网站 | 兼顾机场线路速度与自建 VPS 纯净 IP |
| `Computer→Airport→Target` | 本机 → 机场节点 → 目标网站 | 日常直连机场，不经自建 VPS 流量 |
| `Computer→VPS→Target` | 本机 → 自建 VPS → 目标网站 | 机场故障或直连 VPS 线路足够优秀时使用 |

## 使用方法

### 1. 替换占位符

打开 `override.js`，将 `myBaseNode` 中的占位符替换为你的自建节点参数：

| 占位符 | 说明 |
| :--- | :--- |
| `<YOUR_VPS_IP>` | 自建 VPS 的 IP 或域名 |
| `<YOUR_VLESS_UUID>` | VLESS 协议的 UUID |
| `<YOUR_REALITY_PUBLIC_KEY>` | Reality 公钥（`public-key`） |
| `<YOUR_REALITY_SHORT_ID>` | Reality Short ID（`short-id`） |

> 如需修改伪装域名或端口，可一并调整 `servername`、`port` 和 `client-fingerprint`。

### 2. 在客户端中启用

**Clash Verge Rev：**
1. 进入 **订阅（Profiles）** → 右键目标订阅（或设为全局扩展脚本）。
2. 选择 **编辑扩展脚本（Edit Script）**。
3. 粘贴修改好占位符的 `override.js` 内容并保存。
4. 刷新订阅或在 **代理（Proxies）** 页面检查 `Switch Mode` 分组是否生效。

**Mihomo Party：**
1. 进入 **覆写（Override）** → 新建本地 JS 覆写脚本。
2. 粘贴修改好占位符的 `override.js` 内容并保存。
3. 在对应订阅中绑定该覆写脚本即可。

## 注意事项

- 脚本依赖 Mihomo（Clash Meta）内核的 `dialer-proxy` 字段，不支持已停更的旧版 Clash 内核。
- 若在本地修改了真实节点凭据，切勿将包含真实 IP / UUID / 密钥的版本提交到公开仓库。
