# Project Handoff

项目根目录：`D:\AI\WorkSpace\20-dsh-chatgpt插件`

当前阶段已交付 Windows Desktop 的可安装插件。隔离 profile 已通过真实账户的主对话与 Codex 子任务验收，额度判断和证据范围已写入实测记录。

当前安装包版本为 `v0.2.1`，不限制 DSH 版本。当前验收环境为官方 Windows Desktop `0.4.0-rc.1`，首次 Git 基线为 `85a3530`。

## 已完成

- 已分配永久项目编号 `20`，建立唯一 canonical root。
- 已创建 README、Project Brief、官方集成基线、HANDOFF、`.gitignore` 和 `.env.example`。
- 已确认 Sign in with ChatGPT 是计划额度集成的官方目标路线，普通 API key 计费不是同一机制。
- 已确认主模型可使用官方 Responses 路径，独立 Agent 可使用 Codex app-server 路径。
- 已明确禁止 Cookie/令牌提取、账户共享、隐性付费 fallback 和未经批准的远程托管。
- 已登记到工作区 `PROJECTS.json` 与 `PROJECTS.md`。
- 已完成首次 Git 基线。证据：提交 `85a3530`（`chore: establish project baseline`）。
- 固定首个目标为官方 Windows Desktop `0.2.2-rc.3`。已核对 MIT 许可证、Cordis Bundle、LLM 流、外部子 Agent、配置目录和生命周期。见 [DSH 插件契约](docs/DSH_PLUGIN_CONTRACT.md)。
- 已实现共享 SIWC OAuth、Windows DPAPI 存储、Responses 流适配器、模型设置卡和独立 Codex app-server 后端。
- 9 项本地测试通过。官方 Windows Desktop `0.2.2-rc.3` 解包运行，在独立 `desktop` profile 中使用官方捆绑 CLI 安装，实测 `DESKTOP_ACCOUNT_OK`、`DESKTOP_STREAM_OK` 与 `DESKTOP_DELEGATION_OK`。真实 Codex `0.142.3` 的 stdio 初始化也已验证。

- v0.1.1 提供可配置的本地 HTTP 代理，覆盖模型目录、Responses、授权刷新和 Codex，并给上游 5xx 保留可供诊断的请求 ID。
- v0.1.1 在官方 Windows Desktop 0.2.2-rc.3 中对当前 profile 的已知 MemSearch 0.1.8/0.1.9 运行文件自动应用后台静默修复，保留捕获和索引。验收细节见 [Desktop 记录](docs/DESKTOP_VALIDATION.md#v011-windows-兼容性回归)。

## 真实验收

- 已验证真实 workspace 授权、模型列表、主对话流式返回，以及 Codex 子任务完成回传。用户确认测试期间应用的 ChatGPT 套餐权限始终开启，Credits 回退始终关闭。两次成功请求均使用订阅内额度，均未使用 Credits。逐笔扣减量无法核对。

## 已知风险

- DSH 的产品形态或许可证可能不符合计划使用资格。
  保护措施：在编码前核实 DSH 来源和分发方式；需要审批时先完成申请。
- OAuth 凭据若通过日志、配置或子进程参数泄露，会造成账户风险。
  保护措施：使用受保护存储，access token 只通过子进程环境传递，所有认证字段从日志中排除。
- 主模型与 Agent 的接口需求可能不同。
  保护措施：先实现两个具体适配入口，不提前抽象成通用多 Provider 框架。
- 模型与工具能力随账户、workspace 和预览状态变化。
  保护措施：运行时发现、按实际 scopes 和请求结果判断，不写死权限。

## 下一项任务

修复正式 Desktop 的 MemSearch headless CLI 配置，再用一条合成对话验证正文摘要与语义召回。当前捕获记录因 CLI 缺失只写入了会话锚点和摘要不可用提示。

## 最小启动与验证

```powershell
Set-Location 'D:\AI\WorkSpace\20-dsh-chatgpt插件'
npm ci --omit=peer
npm test
npm pack
```

打包产物可使用官方 Desktop 插件管理命令安装。详情见 [README](README.md#安装和使用)。

立项验证证据：工作区登记可解析，永久编号 `20` 唯一；项目分支为 `main`；首次基线包含 6 个受版本控制的文件。

## 关键决定

- 2026-11-14：项目只采用 OpenAI 官方 Sign in with ChatGPT 计划授权，不接受 Cookie、内部令牌或其他客户端凭据复用。
- 2026-11-14：主模型走直接 Responses 路径；独立 Agent 走 Codex app-server 路径。
- 2026-11-14：第一实现任务必须先核实 DSH 插件契约，不依据名称猜测技术栈。
- 2026-11-14：真实 OAuth 和额度消耗必须在 fake adapter 契约验证后进行。

## v0.2.0 适配结果

- 已将 DSH 兼容声明及 peer dependencies 更新至官方 Windows Desktop 0.4.0-rc.1，并采用新版 Cordis 关联服务分隔符。
- 16 项本地测试通过。独立新版 Desktop 通过 `DESKTOP_ACCOUNT_OK`、`DESKTOP_STREAM_OK`、`DESKTOP_DELEGATION_OK`。
- 现有正式 profile 已升级至 0.2.0，真实 Luna 回复正常。授权和代理继续可用，MemSearch 自动捕获已确认。
- 正式 Codex 子 Agent 已完成回传，原默认模型与代理设置保留。MemSearch 当前缺少 dsh CLI，正文摘要与语义召回尚待复验。详见验收文档。

## v0.2.1 适配结果

- 取消 DSH 版本限制，三个宿主 peer 改为 `*`。账户卡同时支持新旧 Cordis 的关联服务名称。未添加版本豁免。
- 17 项本地测试通过。Windows Desktop `0.2.2-rc.3` 和 `0.4.0-rc.1` 均通过隔离账户、流式对话和 Codex 委派测试。
- 正式 Desktop `0.4.0-rc.1` 沿用既有授权和代理，实测 Luna 返回 7 个文本增量，独立 Codex 子会话完成并向父会话交付结果。MemSearch 仍缺少 CLI。详见 [Desktop 验收记录](docs/DESKTOP_VALIDATION.md)。
