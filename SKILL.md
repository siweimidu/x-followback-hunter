---
name: x-followback-hunter
description: 只给一个 X 账号（如 @LogicalMatrix）和一个数量（默认 2000；500 / 1000 / 3000 任意），自动筛出「蓝V · 我没有关注过 · 粉丝数≈关注数 / 简介或帖子里写过互关交友」的回关型中文账号，输出一张 Claude 亮色可视化 HTML 看板 + CSV 表格。纯本地 Python 脚本，不消耗大模型 token。当用户说「找蓝V互关账号」「找回关我的账号」「互关名单」「粉丝和关注差不多的人」「批量关注名单」「刷蓝V互关」时使用。
---

# x-followback-hunter

把「谁可能会回关我」变成一份可点、可筛、可排序的名单：**一张 Claude 亮色可视化 HTML 看板 + 一份 CSV 表格**。

- **纯本地脚本，不消耗 token**；不需要 API key、不需要登录、不读 cookie、不用浏览器。
- 数据源：**FxTwitter 公开 JSON 接口** `https://api.fxtwitter.com`（v2）。
- 最终交付只要两样：`out/followback_<N>.html` 与 `out/followback_<N>.csv`。

## 最短路径（给 Agent 和人都一样）

使用者只需要给一个账号 + 想要的数量，例如 `@LogicalMatrix`、要 500 条：

```bash
python fbh.py LogicalMatrix          # 不写数量 → 默认 2000
python fbh.py LogicalMatrix 500      # 500 条
python fbh.py LogicalMatrix 1000     # 1000 条
python fbh.py LogicalMatrix 3000     # 3000 条
```

- **数量就是 handle 后面的数字**，写多少给多少（默认 2000）；也可以 `--count 500` / `--target 3000` / 改 `config.json` 的 `target_n`。输出为 `out/followback_<N>.html` 和 `out/followback_<N>.csv`（N = 你要的数量）。
- 也接受 `@LogicalMatrix`、`x.com/LogicalMatrix`、纯数字 ID。
- PowerShell 里 `@` 开头加引号：`python fbh.py '@LogicalMatrix' 500`；或直接省略 `@`。
- Windows 双击 `fbh.cmd`：依次问「X 账号」和「How many accounts? [2000]」，回车用默认 2000，输入 500 / 1000 / 3000 按该数量跑，跑完自动打开看板。
- macOS / Linux：`./fbh LogicalMatrix 500`。
- `pip install -e .` 后可以直接 `fbh LogicalMatrix 3000`。

会自动依次完成：`step_init → doctor → step1_me → step2_hubs → step3_hubs → step4_build → step5_html → verify`，并打印两个交付物的绝对路径。

可选参数：

```bash
python fbh.py LogicalMatrix --target 2000 --proxy http://127.0.0.1:7897
python fbh.py LogicalMatrix --steps 4,5,7     # 复用已有 raw，只重算名单 + 重出看板
python fbh.py LogicalMatrix --skip-doctor --no-open
```

## 在线网页版（GitHub Pages）

https://siweimidu.github.io/x-followback-hunter/

浏览器打开即用：输入 X 账号（placeholder 灰字是 `@LogicalMatrix`）→ 数量默认 **100**、可改任意值 → 点「开始生成」。全部在浏览器本地请求 FxTwitter 公开接口，结束后**自动下载** HTML 看板 + CSV 到下载目录。右上角可切换 简中 / 繁體中文 / English / 日本語 / 한국어 / Tiếng Việt（默认跟随系统语言），右上角同时显示全球累计生成次数。适用于不想装 Python 的用户；本地脚本版仍是功能最完整的版本。

## 开始前向使用者要什么

| 要什么 | 示例 | 缺失时默认 |
|---|---|---|
| **X 账号**（必填） | `@LogicalMatrix` | 交互式 `step_init.py` 会问 |
| 交付条数 | `2000`（默认），可写 `500` / `1000` / `3000` | 2000 |
| 代理（可选） | `http://127.0.0.1:7897` | 直连 |

`step_init.py` 会现场用公开接口验号并打印「已确认：N 粉丝 / N 关注 / N 帖，id=…」，写进 `config.json`。

## 输出（`out/`，默认只有两个交付物）

### ① `out/followback_<N>.html` — Claude 亮色可视化看板（主交付）

双击用 Chrome / Edge 打开；自包含（4–5 MB），无需服务器，可离线。**列表只显示昵称文字，不显示任何候选账号头像**；左上角是 X 官方 Logo，你的头像用于左侧资料卡与右下角悬浮关注卡。
**单击任意一行里的 `@Handle`、主页 URL、「打开 ↗」按钮或整行空白处 → 新标签页直接打开 `https://x.com/<handle>`。**
每行 3 个真 `<a target="_blank">` 链接，N 行共 3N 个，全部静态写在 HTML 里。

看板内容：

| 区块 | 内容 |
|---|---|
| 顶部刊头 | 左上：X 官方 Logo（内联 SVG）+ Follow-back Hunter；右上：数据快照 pill |
| 左侧账号资料卡 | 位于标题左侧：顶部「点击关注作者」链接 → 头像、昵称（`me_name`）、@Handle、Source / Snapshot / Screened / Sort；窄屏时排在标题下方 |
| 右侧标题区 | 大标题「回关型蓝V账号名单.」+ 说明 + 条件标签（中文区 / 蓝V / 未关注 / 粉丝≈关注 / 互关·交友） |
| 悬浮关注小卡片 | 固定在右下角、始终可见（每一页 / 滚动时都在）：头像 + `@你的Handle` + X 图标「关注」按钮 → 点击打开 `https://x.com/<handle>` |
| 6 张统计卡 | 最终名单 · 简介明示互关词 · 交友/扩列 · 已关注我 · 粉丝≈关注 · 粉丝中位数（+ 高信号数） |
| 分布条 | 回关信号分：80+ / 70–79 / 60–69 / <60 四段，带人数 |
| 颜色图例 | 蓝V、互关词、交友扩列、已关注你、粉丝≈关注、信号分高/中/一般、比例条三色、已关注我 |
| 粘性工具栏 | 悬浮白色卡片：搜索（昵称/Handle/简介/地区，`/` 聚焦）、6 个分段筛选胶囊（全部 / 互关词 / 交友扩列 / 已关注我 / 高信号≥60 / 比 0.8–1.25，各带数量）、7 种排序、每页 50/100/200/500/2000、「打开前 10 个」「打开本页全部」「复制 Handle」 |
| 18 列数据表 | # · 昵称（纯文字，不显示头像）· Handle · 主页 · 蓝V · 粉丝数 · 关注数 · 粉丝/关注比（进度条+色带）· 发帖数 · 获赞数 · 媒体数 · 加入时间 · 地区 · 简介 · 回关信号（彩色标签）· 信号分（色块）· 已关注我 · 操作（打开 ↗） |
| 分页 | 首页/上一页/页码/下一页/末页 + 跳到第 N 页 |
| 响应式 | ≥1528 全 18 列；≤1527 隐藏 获赞/媒体/加入时间/地区；≤1303 再隐藏 主页/发帖数；≤1127 再隐藏 简介；≤900 再隐藏 蓝V/关注数/已关注我 —— 1366 / 1024 / 768 宽度下文档宽度 = 视口宽度，无横向溢出 |

颜色语义：

| 元素 | 颜色 | 含义 |
|---|---|---|
| `✓ 蓝V` | 陶土橙 tint | X 认证（`verification.verified = true`） |
| 蓝/橙标签 | brand-100 | 简介明示互关 / 回关 / 必回 / 互fo / Followback |
| 紫标签 | lavender | 简介含交友 / 扩列 / 找朋友 |
| 绿标签 | olive tint | 对方已关注你（回关即互关） |
| 青标标签 | 描边 | 近期帖正文命中互关词（开启 `check_recent_posts` 时） |
| 灰标签 | neutral | 粉丝/关注比在区间内（≈ 1） |
| 信号分 绿/橙/灰 | olive / brand / bg | ≥70 高 / 55–69 中 / <55 一般 |
| 比例条 绿/橙/灰 | olive / brand / text-300 | 0.8–1.25 / 0.65–1.55 / 区间外（靠互关词放宽入选） |
| `已关注我` | 陶土橙 `是` | 在你的 followers 里，回关即互关 |

设计规范（Claude light tokens）见 `docs/DESIGN.md`：
纸感背景 `#faf9f5`、暖墨 `#3d3929`、陶土橙 `#c96442`、橄榄绿 `#788c5d`、lavender `#9c87f5`；
Newsreader / Lora / Poppins / Geist Mono，16–24px 圆角，轻纸感阴影。

### ② `out/followback_<N>.csv` — CSV 表格

UTF-8 BOM，Excel 直接打开。15 列：序号、昵称、Handle、主页、蓝V、粉丝数、关注数、粉丝/关注比、发帖数、加入时间、地区、简介、回关信号、回关信号分、已关注我。按回关信号分降序。

### 内部工作数据（非交付物）

`out/_data/final_<N>.json`（全字段快照，含头像/获赞/媒体数/认证类型）与 `out/_data/manifest.json`（本轮证据回执：时间、账号、池子大小、排除数、合格数、入选数、参数、统计）。
可选输出（默认关闭）：`outputs.xlsx / docx / handles / reserve`。

## 筛选判据

全部满足才进候选：

| 条件 | 判定 |
|---|---|
| 蓝V | `verification.verified == true` |
| 中文区 | 昵称/简介中文占主导；含韩文剔除；假名仅当地区为中国大陆/港澳台/新马且汉字远多于假名时保留；日本/韩国地区剔除 |
| 未关注 | id 不在 following 表 **且** handle 不在 following 表；同时排除你自己 |
| 回关型（满足其一） | ① 粉丝/关注比在 `ratio_core` `[0.65, 1.55]`；② 昵称/简介含互关、回关、必回、有关必回、互fo、浇友、follow back、f4f 等（比例放宽到 `ratio_kw` `[0.4, 2.5]`）；③ 含交友 / 扩列 / 找朋友；④ 开启 `check_recent_posts` 后近期帖命中同类词 |
| 账号可用 | `protected == false`、发帖数 ≥ `min_statuses`(5)、粉丝 ≥ `min_followers`(50) |

回关信号分（0–100）：互关词 45（或交友词 25） + 比值贴近 1 得 25 + 近帖命中 20 + 已关注我 15 + 活跃度 10 + 粉丝量 5。

## 原理

互关型账号是被「互关 hub 的关注列表」串起来的稠密子图：

```
你的 following / followers → 排除表 + 「已关注我」标记
你关注的人里筛 hub（蓝V + 中文 + 简介写互关 + 关注 ≥ 500）
        └─ /2/profile/{id}/following  每个 hub 7–8k 人
              └─ 去重候选池 4–5 万 → 蓝V/中文/未关注/回关型过滤 → 打分 → 前 N（默认 2000）
```

- hub 是「回关意愿」的密度峰值；从 hub 的 following 抽样命中率远高于随机（实测合格率 ≈ 池子的 25%）。
- 粉丝≈关注 是「谁会回关」的可计算代理量。
- 关键词是显式声明；没有关键词就用比值兜底；再不够就开近帖扫描。

实测一轮：20 hub → 原始 15 万行 → 去重 4.8 万 → 蓝V+中文 1.2 万 → 合格 1.25 万 → 取前 2000。

## 数据来源与接口

| 用途 | 接口 |
|---|---|
| 查账号（id / 粉丝 / 关注 / 蓝V / 简介） | `GET /2/profile/{handle}`，404 时 `GET /2/profile/id:{数字id}` |
| 关注 / 粉丝列表 | `GET /2/profile/{id}/following`、`/followers`，每页 47–50 人，翻页 token `cursor.bottom` |
| 最近发帖 | `GET /2/profile/{id}/statuses` |

硬约束：自定义 User-Agent（浏览器 UA 会被拒）；每 IP 约 1000 次/分钟，403/429/451/5xx 换代理重试。

## 分步（需要排查时）

```bash
python scripts/doctor.py    --config config.json   # 七项自检
python scripts/step_init.py --config config.json   # 问账号/代理/目标人数，验号，写 config
python scripts/step1_me.py  --config config.json   # 抓你的 following / followers
python scripts/step2_hubs.py --config config.json  # 找互关 hub
python scripts/step3_hubs.py --config config.json  # 抓 hub following 建池
python scripts/step4_build.py --config config.json # 过滤 + 打分 + CSV + manifest
python scripts/step5_html.py --config config.json  # Claude 亮色看板
python scripts/verify.py     --config config.json  # 交付前自检
python scripts/run_all.py    --config config.json  # 全流程串联
```

关注列表读不到（私密账号 / 404）时，用你自己的 X 数据导出，仍不需要登录/cookie：

```bash
python scripts/step0_import.py --config config.json --kind following data/following.js
python scripts/step0_import.py --config config.json --kind followers data/follower.js
```

也接受一行一个 handle 的 txt / CSV。排除按 id 和 handle 双匹配。

## 参数（config.json）

| 键 | 默认 | 说明 |
|---|---|---|
| `me_handle` / `me_id` | — | `step_init` 自动写入 |
| `me_name` / `me_avatar` | `""` / `""` | 看板左侧资料卡与右下角关注卡的头像 / 昵称；`step_init` 自动从公开资料读取；也可 `step5_html.py --me-name "Logical Matrix" --me-avatar path/or/url`（本地图片转 base64 内嵌，离线可用） |
| `proxy` / `proxies` | `""` / `[]` | 代理；额外代理在失败时轮换 |
| `rate_per_second` / `rate_per_minute` | `10` / `900` | 限速 |
| `concurrency` | `6` | 并发 hub 数 |
| `target_n` | `2000` | 交付条数：`fbh handle 500` 会把它设成 500，要多少给多少 |
| `hub_limit` / `hub_max_pages` | `20` / `160` | hub 数量 / 每个抓几页 |
| `hub_min_following` | `500` | hub 至少关注多少人 |
| `me_max_pages` | `250` | 抓自己关注/粉丝的页数上限 |
| `filters.ratio_core` / `ratio_kw` | `[0.65,1.55]` / `[0.4,2.5]` | 比例区间 |
| `filters.min_statuses` / `min_followers` / `min_following` | `5` / `50` / `50` | 门槛 |
| `filters.check_recent_posts` / `posts_check_top` | `false` / `500` | 近帖扫描 |
| `outputs` | `csv:true, html:true`，其余 `false` | 只出两个交付物 |

不够 2000 时按顺序调：`hub_limit ↑` → `hub_max_pages ↑` → `ratio_core` 放宽到 `[0.55, 1.8]` → 打开 `check_recent_posts`。

## 常见问题

**Q：这是脚本还是 skill？要 token 吗？**
`SKILL.md` 给 Agent 读；`fbh.py` 是纯本地执行脚本。**跑脚本不调用大模型，不消耗 token。**

**Q：我用 Chrome/Edge 登录着 X，要复制 cookie 吗？**
不用。所有请求只发往 `api.fxtwitter.com` 公开接口；没登录的机器也能跑。

**Q：为什么会 404？**
接口对部分用户名查不到，`/2/profile/id:数字id` 稳定。抓取一律用数字 id；`me_id` 是兜底。

**Q：抓一半断了？**
重跑同一命令，`.state.json` 记 cursor，从断点续跑。

**Q：数字会过时吗？**
是快照，重跑即刷新。

## 自检（verify.py）

handle 唯一 / 全部蓝V / URL 与 handle 一致 / ratio>0 / 按 id 未混入已关注 / 按 handle 未混入已关注 / CSV 行数 / HTML 存在 / CSV 存在 / HTML 行数 / 每行 3 个外链 / 域名全部 x.com / 模板占位替换完毕；可选 docx 与 handles 文件存在时一并检查。

## 边界

- **对你的 X 账号绝对安全**：全程不登录 X、不读取 Cookie、不接触密码，不执行任何关注 / 点赞 / 发帖操作 —— 只读 FxTwitter 的公开只读接口。
- 公开账号名单；是否关注、关注多少由你决定。X 对批量关注有频率限制，建议每天 100–200 个、分 5–10 批。
- `raw/`、`out/`、`config.json` 属个人数据，`.gitignore` 已排除，别提交到仓库。
