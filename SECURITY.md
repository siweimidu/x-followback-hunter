# Security

## 安全基线

**账号凭据零接触 + 只读公开数据 + 纯本地执行。**

| 项目 | 情况 |
|---|---|
| 登录 X | 不需要，代码中没有任何登录流程 |
| Cookie / 浏览器数据 | 不读取、不需要、不保存 |
| 密码 / 2FA / API Key | 不索取、不接触、不存储 |
| 网络请求 | 仅 `GET https://api.fxtwitter.com/2/...`（公开只读 JSON） |
| 写入 X | 无：不关注、不点赞、不发帖、不改资料 |
| 大模型 / token | 不调用，零 token |
| 本地写入 | `raw/`、`out/`、`config.json`（都在 `.gitignore` 中） |

## 数据来源

**FxTwitter 公开接口（v2）**：`api.fxtwitter.com`。本工具直接请求 JSON，不抓取 x.com 网页 HTML，不使用 Playwright / Selenium，不注入浏览器。

调用的端点只有：

- `GET /2/profile/{handle}`、`GET /2/profile/id:{id}`
- `GET /2/profile/{id}/following`
- `GET /2/profile/{id}/followers`
- `GET /2/profile/{id}/statuses`（仅开启 `check_recent_posts` 时）

## 明确说明

- **在「账号凭据安全」的维度上，本工具是零风险的**：它拿不到你的 X 身份，没有 Cookie 可泄露，也没有任何账号操作能触发 X 对账号的风控。
- 任何依赖第三方公开接口的软件都没有法律或技术意义上的「绝对零风险」：FxTwitter 可能限流、接口变动或停服；抓取到的公开资料（昵称、简介、关注关系）属于个人数据，是否可以存储、公开或再分发取决于你的用途与当地法规。
- 本工具不执行任何关注动作；名单生成后的关注频率、节奏由使用者自行决定（建议每天 100–200 个、分 5–10 批）。

## 隐私提醒

- 不要把 `raw/`、`out/`、`config.json` 提交到公开仓库（`.gitignore` 已默认排除）。
- 不要把 X 的 Cookie / Token 交给任何第三方工具或脚本。

## 依赖

- Python 3.9+，唯一必需依赖：`requests`。
- 可选：`openpyxl`、`python-docx`（仅开启可选的 Excel / Word 输出时使用）。

## 报告

发现安全问题请在 GitHub 开 issue（公开仓库 `siweimidu/x-followback-hunter`）。
