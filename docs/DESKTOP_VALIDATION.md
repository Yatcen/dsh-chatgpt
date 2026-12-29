# Windows Desktop 验证

v0.1.x 的验证目标为官方 DeepSeek Harness Desktop `0.2.2-rc.3` x64，v0.2.0 适配 `0.4.0-rc.1` x64。从 v0.2.1 开始不限制 DSH 版本。隔离验收使用独立 `DSH_HOME` 和 Electron 用户数据目录。包由官方 Desktop 自带 CLI 安装，随后从实际 Desktop 设置页和会话界面执行测试。 [官方发行](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.3)

## 隔离测试

1. 先用 `npm ci --omit=peer`、`npm test` 和 `npm pack` 检查本地代码及安装包。使用一个新的绝对路径作为 `DSH_HOME`。启动并退出解包的 Desktop 一次，创建隔离 `desktop` profile。
2. 通过官方 Desktop CLI 对该 profile 执行 `dsh plugin --profile desktop add <tgz 文件路径>`。应用未注册 CLI 时，也可用解包的 Electron 二进制设置 `ELECTRON_RUN_AS_NODE=1` 后执行 `resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js`，参数保持一致。重新启动图形程序前清除该环境变量。
3. 在隔离 profile 的 `cordis.patch.yml` 插入测试模块，关闭隔离环境的 DeepSeek 会话上传：

   ```yaml
   - insert:
       - id: dsh-chatgpt-desktop-fixture
         name: 'C:/path/to/project/test/fixtures/desktop-fixture.mjs'
   - id: session-log-deepseek
     disabled: true
   ```

4. 用 .NET Framework 4 的 `csc.exe` 编译 `test/fixtures/codex-app-server.cs`，引用 `System.Web.Extensions.dll`。将 `DSH_CHATGPT_CODEX_EXECUTABLE` 指向生成的 exe。同一启动进程设置 `DSH_TELEMETRY_DISABLED=1`、`DEEPSEEK_API_KEY=fixture-desktop-only`，以便无 DeepSeek 账户的隔离 Desktop 可进入工作台。
5. 以独立 Electron `--user-data-dir` 和仅用于隔离测试的 `--remote-debugging-port=18743` 启动 Desktop。在一个独立测试目录安装 `playwright-core`，再执行 `node test/desktop-smoke.mjs <测试目录>`。预期输出 `DESKTOP_ACCOUNT_OK`、`DESKTOP_STREAM_OK`、`DESKTOP_DELEGATION_OK`，测试后退出该 Desktop 实例。

测试通过合成授权回调驱动实际 PKCE、签名校验和本地凭据存储。真实宿主用生产代码加载模型、解析 SSE 并执行 `subagent_dsh_chatgpt`。替身检查 Codex 的模型、同一 access token、只读沙箱和独立 thread，验证父会话最终收到子 Agent 结果。

## 真实账户验收

使用另一个新的隔离 profile 或已安装插件的正常 Desktop profile，填入官方 Codex 二进制路径。通过模型设置页打开 OpenAI 授权链接，由账号持有人登录、选择 workspace，并授权计划使用。

1. 选择一个实际列出的 GPT 模型，发送 `只回复 DSH_LIVE_MAIN_OK`，确认收到文本流并完成。
2. 在新会话中明确要求使用 `subagent_dsh_chatgpt` 委派只读文本任务 `只回复 DSH_LIVE_CODEX_OK`，确认父会话收到子 Agent 的结果。
3. 打开 ChatGPT 卡片里的 **Manage ChatGPT usage**，查看该应用的计划使用。使用的是何种额度以 OpenAI 侧显示为准。 [OpenAI 账户与用量](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)

### 2026-11-14 实测

| 项目 | 结果 |
| --- | --- |
| 授权 | 隔离 Windows Desktop `0.2.2-rc.3` 收到用户授予的 ChatGPT 计划访问权限。 |
| 主对话 | `dsh-chatgpt` 路由的 `gpt-5.6-luna` 流式返回 `DSH_LIVE_MAIN_OK`。DSH 会话记录包含 6 个文本增量、用量事件和正常终态。 |
| 独立子 Agent | `subagent_dsh_chatgpt` 启动官方 Codex app-server。父会话收到独立子任务的 `subagent-settled` 事件，终态为 `completed`，回传 `DSH_LIVE_CODEX_OK`。 |
| 额度归属 | 主对话和 Codex 子 Agent 的两次真实请求均使用 ChatGPT 订阅内额度，均未使用 Credits。两条路径均通过同一份 SIWC 计划授权成功完成。用户确认截图中的设置在整个测试期间保持一致，`dsh-chatgpt` 已启用，应用上限为 100%，达到用量上限后允许应用使用 Credits 的开关处于关闭状态。截图未提供逐笔扣减数据，无法核对每条请求的具体扣减量。 |

截图中的 100% 表示应用可用比例上限。额度判断依据是请求成功、使用 ChatGPT 计划授权和 Credits 回退关闭。 [OpenAI 应用用量设置说明](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions#tracking-usage)

真实验收沿用首次打开授权页时安装的 `0.1.0` 构建。后续交付包补充了拒绝计划权限后重新请求同意，以及缺少原始回放时保留工具命名空间的处理。这两项已随交付包通过隔离测试。发布预检还发现系统可能自动分配浏览器拦截的回调端口，现改用浏览器可访问的动态端口范围，并通过本地 OAuth 测试。

## v0.1.1 Windows 兼容性回归

- 在正式 Windows Desktop 0.2.2-rc.3 上，通过同一个本地 HTTP 代理验证了真实 Luna 流式对话和授权刷新。上游 5xx 和请求 ID 由本地回归测试覆盖。
- 将同一静默启动补丁提前应用于正式 Desktop 的 MemSearch 0.1.8 后，真实 GPT‑6.1‑Sol 回复正常流式结束。MemSearch 自动落盘，本地搜索命中新索引。150 秒监测未发现可见命令窗口。
- v0.1.1 安装包通过官方 CLI 装入独立 Windows Desktop 0.2.2-rc.3。与原版 MemSearch 0.1.9 并存时自动应用补丁。运行中恢复原厂文件后，插件再次应用补丁。隔离夹具通过授权、主对话流和 Codex 委派。补丁热重载后再发送一条夹具消息，确认自动捕获和向量索引文件均已生成，35 秒监测未发现可见命令窗口。

### 正式 Desktop 升级验收（2026-11-14）

在日常使用的官方 Windows Desktop `0.2.2-rc.3` 上，从 GitHub Release 下载 `dsh-chatgpt v0.1.1`，校验安装包的 SHA‑256，再通过 Desktop 自带 CLI 将现有 `0.1.0` 升级为 `0.1.1` 并重启。 [v0.1.1 Release](https://github.com/Yatcen/dsh-chatgpt/releases/tag/v0.1.1)

| 项目 | 结果 |
| --- | --- |
| ChatGPT 授权与代理 | 升级前后授权文件和 Desktop 配置校验一致。重启后沿用现有 ChatGPT 授权与 Clash Verge 本地 HTTP 代理 `http://127.0.0.1:7897`，全程未切换节点。 |
| Luna 流式回复 | 通过 `dsh-chatgpt` 路由发送一条真实 `gpt-5.6-luna` 消息，收到 12 个文本增量，回复正常结束。 |
| MemSearch 自动捕获与索引 | MemSearch `0.1.8` 自动保存本轮对话并生成向量索引。本地查询成功命中新捕获的记录。 |
| Windows 闪窗 | 从发消息前到索引完成后持续监测 100 秒，未检测到可见的命令窗口，也未发现新启动的 Windows Terminal 进程。 |
## v0.2.0 / Desktop 0.4.0-rc.1 升级验收

v0.2.0 更新 `engines.dsh` 与 DSH peer dependencies 至 `0.4.0-rc.1`，Schemastery peer 更新为 `~3.21.0`，账户卡改用 Cordis 新版 `remote:dshChatgpt` 关联服务。此兼容声明依据官方 Desktop 安装包中的运行文件和端到端测试。

| 项目 | 结果 |
| --- | --- |
| 本地回归 | 16 项测试通过，覆盖授权、刷新、流式取消、代理、HTTP 错误与后台修复范围。 |
| 隔离 Desktop | 使用本机官方 0.4.0-rc.1 Desktop，独立 Harness home 和用户数据目录，通过官方 CLI 安装 v0.2.0。授权卡、主对话流和 Codex 委派依次输出 `DESKTOP_ACCOUNT_OK`、`DESKTOP_STREAM_OK`、`DESKTOP_DELEGATION_OK`。 |
| 正式安装 | 现有 Desktop profile 由 0.1.1 升级为 0.2.0。热加载遇到其他旧插件的兼容性诊断，正常退出并重新打开 Desktop 后，本插件成功加载。 |
| 授权与代理 | 沿用现有 ChatGPT 账号授权和 `http://127.0.0.1:7897` 本地代理，原默认模型设置已恢复。真实推理与独立子 Agent 均成功。 |
| Luna 主对话 | `gpt-5.6-luna` 流式返回 `DSH_V040_LUNA_OK`，会话记录含 7 个文本增量和 `completed` 终态。 |
| Codex 独立子 Agent | 正式配置原先缺少可执行文件路径，补入本机已安装的官方 `codex.exe` 后，父模型实际调用 `subagent_dsh_chatgpt`，等待独立任务。父会话记录了 `subagent-settled`、`stopReason: completed`，并最终返回 `DSH_V040_CODEX_OK`。 |
| 后台静默 | 主对话测试期间监测 65 秒，未发现可见命令窗口。MemSearch 0.1.8 的既有静默补丁保持生效。 |
| MemSearch 当前限制 | 本轮自动写入了带会话锚点的记录，已有向量索引可查询。摘要记录提示 `dsh CLI not found`，正文被省略，按测试标识符查询未命中。本轮的正文摘要与语义召回仍需配置可用的 headless CLI 后复验。 |

正式 profile 中的旧版 `dsh-better-sidebar` 另有不兼容诊断。该诊断涉及其自身的 DSH peer requirements。

此前 v0.1.x 的订阅额度与 Credits 验收记录继续保留。本次升级测试验证两条路径可用，逐笔额度扣减仍缺少独立用量记录。

## v0.2.1 取消 DSH 版本限制

| 项目 | 结果 |
| --- | --- |
| 本地回归 | 17 项测试通过，新增检查覆盖 `engines.dsh`、三个宿主 peer 的通配符及锁文件一致性。 |
| 版本检查 | 用 Desktop `0.4.0-rc.1` 自带的 `evaluatePluginCompatibility` 检查包内清单。`0.2.2-rc.3`、`0.4.0-rc.1`、`0.4.0-rc.2`、`0.4.0`、`0.5.0-alpha.1`、`1.0.0` 六个输入均通过，无需豁免。此项仅验证版本声明。 |
| 两版隔离 Desktop | 在 Windows x64 `0.2.2-rc.3` 与 `0.4.0-rc.1` 各自的隔离 profile 安装同一个包。两版均使用模拟账户、流式服务和 Codex，均通过 `DESKTOP_ACCOUNT_OK`、`DESKTOP_STREAM_OK`、`DESKTOP_DELEGATION_OK`。 |
| 正式安装 | 在正式 Desktop `0.4.0-rc.1` 使用官方 CLI 从 v0.2.0 升级。安装前后授权文件、profile 配置及版本豁免记录一致。重启后沿用原 ChatGPT 授权、Clash Verge 代理和 Codex 路径，未切换节点。 |
| 主对话 | 新建会话选择 `gpt-5.6-luna`。真实请求由 `dsh-chatgpt` 处理，7 个文本增量组成 `DSH_021_LUNA_OK`，本轮 `completed`。 |
| 独立子 Agent | 父会话调用 `subagent_dsh_chatgpt`。独立子会话的 `subagent-settled` 记录包含发送方 ID、`stopReason: completed` 和 `DSH_021_CODEX_OK`。父会话返回同一标记并正常完成。 |
| MemSearch | 两轮均写入会话锚点。当前环境仍提示 `dsh CLI not found`，正文摘要与语义召回尚未通过验证。 |

此次未单独核验订阅用量或 Credits 扣减。未在上表两版以外的 Desktop 上执行端到端测试。
