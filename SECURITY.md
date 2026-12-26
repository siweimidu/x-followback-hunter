# Security · 对你的 X 账号绝对安全

## 结论

**对你的 X 账号绝对安全。**

Follow-back Hunter 全程不登录 X、不读取 Cookie、不接触密码、不索取 API Key；没有任何关注、点赞、发帖或修改资料的写操作。工具从始至终拿不到你的 X 账号身份，你的账号不存在被风控或凭据泄露的路径。

## 安全基线

| 项目 | 情况 |
|---|---|
| 登录 X | 不需要，代码中没有任何登录流程 |
| Cookie / 浏览器数据 | 不读取、不需要、不保存 |
| 密码 / 2FA / API Key | 不索取、不接触、不存储 |
| 网络请求 | 仅 `GET https://api.fxtwitter.com/2/...`（FxTwitter 公开只读 JSON） |
| 写入 X | 无：不关注、不点赞、不发帖、不改资料 |
| 大模型 / token | 不调用，零 token |
| 本地写入 | 浏览器下载目录 / 本地脚本版 `raw/`、`out/`、`config.json`（均在 `.gitignore` 中） |

## 数据来源

**FxTwitter 公开接口（v2）**：`api.fxtwitter.com`。本工具直接请求 JSON，不抓取 x.com 网页 HTML，不使用 Playwright / Selenium，不注入浏览器。

调用的端点只有：

- `GET /2/profile/{handle}`、`GET /2/profile/id:{id}`
- `GET /2/profile/{id}/following`
- `GET /2/profile/{id}/followers`
- `GET /2/profile/{id}/statuses`（仅开启 `check_recent_posts` 时）

## 网页版

GitHub Pages 站点是纯静态页面（`docs/`），所有请求由你的浏览器直接发往 `api.fxtwitter.com`，不经过任何中转服务器。生成的文件只下载到你自己的电脑。

## 隐私提醒

- 不要把 `raw/`、`out/`、`config.json` 提交到公开仓库（`.gitignore` 已默认排除）。
- 不要把 X 的 Cookie / Token 交给任何第三方工具或脚本。

## 依赖

- Python 3.9+，唯一必需依赖：`requests`。
- 可选：`openpyxl`、`python-docx`（仅开启可选的 Excel / Word 输出时使用）。

## 报告

发现安全问题请在 GitHub 开 issue：https://github.com/siweimidu/x-followback-hunter/issues
