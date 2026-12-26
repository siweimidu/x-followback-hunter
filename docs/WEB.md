# GitHub Pages 网页版 · 技术说明

在线地址：https://siweimidu.github.io/x-followback-hunter/

`docs/` 是一个**纯静态站点**（无构建步骤、无后端、无依赖 CDN 脚本）。GitHub Pages 只负责托管
`index.html` 与 `assets/`；所有 API 请求由访问者的浏览器直接发往 FxTwitter 公开接口
`https://api.fxtwitter.com`（该接口返回 `Access-Control-Allow-Origin: *`，支持纯浏览器调用）。

## 文件

| 文件 | 说明 |
|---|---|
| `index.html` | 页面骨架（Claude 亮色 UI；所有文案带 `data-i18n` 标记） |
| `assets/site.css` | 站点样式：设计令牌、布局、Q 弹动效、响应式断点、`prefers-reduced-motion` |
| `assets/app.js` | 全部逻辑：i18n、FxTwitter 客户端、筛选打分、看板/CSV 生成、下载、计数器、彩屑 |
| `assets/dashboard-shell.html` | 导出看板的 HTML 骨架（token 占位） |
| `assets/dashboard.css` | 导出看板的样式（与 Python `step5_html.py` 同一套 Claude light tokens） |
| `assets/dashboard-runtime.js` | 导出看板的交互脚本（搜索 / 筛选 / 排序 / 分页 / 批量打开） |
| `assets/favicon.svg` | X 标志 favicon |
| `.nojekyll` | 跳过 Jekyll 处理 |

## 浏览器内的完整流程（与 Python 版同规则）

1. **读账号**：`GET /2/profile/{handle}`；404 时会用大小写变体重试并再做一轮（FxTwitter 偶发 404）；数字输入走 `/2/profile/id:{id}`。
2. **读你自己的 following + followers（并发两条链）**：`/2/profile/id:{id}/following`、`/followers`，`count=50`，沿 `cursor.bottom` 翻页（最多 250 页）；按 id + handle 双集合排除已关注账号，followers 中的账号标记为「已关注我」。
3. **发现互关 hub**：在你关注的人里筛 `verification.verified` + 中文区 + 简介含互关词 + `following ≥ 500`，按 following 降序。
4. **按目标数量规划采样**：默认 100 时取 2 个 hub × 11 页；1000 时 5 个 hub × 42 页；2000 时 8 个 hub × 53 页；更大时自动增加 hub（上限 12，每 hub 最多 160 页），最后加入你已有的 followers 一起进候选池。
5. **筛选 + 打分**：与 `scripts/common.py` 完全相同的规则——
   - 蓝V、中文区、非受保护、粉丝 ≥ 50、发帖 ≥ 5；
   - 粉丝/关注比 `[0.65, 1.55]`，或简介含互关/回关/必回/互fo/followback/浇友/交友/扩列 等（比例放宽到 `[0.4, 2.5]`）；
   - 分数 = 互关词 45 + 比例贴近 25 + 已关注我 15 + 活跃度 10 + 粉丝量 5；按分数降序，同分按粉丝数降序，按 screen_name 去重后取前 N。
6. **生成**：把 `dashboard-shell.html` 里的 token（`__ROWS__`、`__CARDS__`、`__DIST__`、`__CSS__`、`__JS__`…）替换为实时结果，得到与 Python 版一致的自包含 HTML 看板；同时生成 UTF-8 BOM 的 15 列 CSV。
7. **自动下载**：Blob + `<a download>` 依次触发 `followback_<handle>_<N>.html` / `.csv`；结果卡片同时保留下载按钮与「在新标签页预览」（Blob URL）。

### 限流与容错

- 全局节流：**10 次/秒** + **800 次/滚动 60 秒**上限（低于接口约 1000 次/分钟/IP 的公开说明）。
- 退避重试：404 重试 2 次；429/403/451、5xx、网络错误指数退避（最多 4 次）。
- 取消：`AbortController` 立即中止所有在途请求，进度卡片的「取消」按钮触发。
- 部分页面失败不会让整次生成失败：会带入警告「有 N 个请求没有成功，结果可能不完整」；hub 采样到达页数上限不算失败。

### 候选用量规划公式（`planFor`）

```text
hubCount    = clamp(ceil(target/300) + 1, 2, 12)          # target > 3000 时再按 ceil(target/1000)+2 提高
pagesPerHub = clamp(ceil(target * 2.5 / (hubCount * 12)), 8, 160)
```

## 多语言

- 支持：`zh-CN`（默认兜底）、`zh-TW`、`en`、`ja`、`ko`、`vi`。
- 首次访问读取 `navigator.languages[0]` / `navigator.language`：
  - `zh-TW / zh-HK / zh-MO / zh-Hant` → 繁體中文，其余 `zh` → 简体中文
  - `en*` → English，`ja*` → 日本語，`ko*` → 한국어，`vi*` → Tiếng Việt
  - 其它语言 → 简体中文
- 右上角语言按钮可手动切换，并写入 `localStorage.fbh_lang`；切换即时刷新全部 `[data-i18n]` 文案、`placeholder`、`<html lang>`、标题与动态状态文本。
- 导出的 HTML 看板为中文界面（与本地脚本版输出一致）。

## 使用次数计数

- 每次成功生成后调用 `GET https://abacus.jasoncameron.dev/hit/siweimidu/x-followback-hunter`（返回 `{value}`），顶栏显示全球累计次数。
- 页面加载时调用 `/get/...`；失败则回退显示 `localStorage.fbh_usage_local` 的本机计数。

## 动效（Q 弹 / spring-first）

参考 `motion-web` 规范实现的动效层（纯 CSS/rAF，无库）：

- 入场：页面标题 / 表单 / 按钮以 `cubic-bezier(.16,1,.3,1)` 错峰上浮（50–420 ms 延迟）。
- 交互：按钮 hover 上浮 + `scale(1.02)`、按下 `scale(.965)` 回弹；`+ / − / 预设` 按钮点击 `pop` 关键帧（`cubic-bezier(.34,1.56,.64,1)` 过冲）；输入框 `:focus-within` 抬升并聚焦图标旋转放大。
- 语言下拉：`translateY(-8px) scale(.95)` → 原位，`cubic-bezier(.34,1.56,.64,1)` 300 ms 弹出。
- 进度卡片：阶段圆点 `pulseDot` 呼吸、进度条 `scaleX` 以 `cubic-bezier(.16,1,.3,1)` 过渡、阶段完成变 ✓。
- 结果卡片：`cardIn` 弹出、印章旋转压入、分数数字 `requestAnimationFrame` 计数滚动、前 6 名逐行错峰入场、Canvas 彩屑 64 片（1.7 s）。
- 背景：三团暖色/薰衣草/橄榄光斑 19–27 s 低速漂移。
- `prefers-reduced-motion: reduce` 时全部动画/过渡降级为即时状态。

## 响应式

断点：`1100 / 900 / 760 / 520 px`。

- 360–520：表单纵向堆叠、按钮满宽、语言菜单、指标 2 列、预览行压缩、顶栏隐藏副标题与计数文字。
- 760 以下：顶部导航精简、图片/卡片单列、进度阶段 2 列。
- 900 以下：Finder 换行排列（账号输入整行、数量 + 按钮并排）、步骤卡 1 列。
- 1440 桌面：居中 1080px 表单 + 3 栏说明卡 + 带印章信任卡。

已在 390×844 移动端视口实测 `scrollWidth === innerWidth`（无横向溢出）。

## 测试记录

- Playwright（Edge headless）实测 `@LogicalMatrix`、默认 100：读取 61 页 following + 42 页 followers → 2 个 hub × 11 页 → 自动下载
  `followback_LogicalMatrix_100.html` / `.csv`，HTML 100 行、CSV 101 行（含表头），无模板残留。
- 语言：通过 UI 切换 6 种语言正常；系统 locale `en-US / ja-JP / ko-KR / vi-VN / zh-TW / fr-FR` 分别映射到 `en / ja / ko / vi / zh-TW / zh-CN`。
- 移动端 390×844：`innerWidth = scrollWidth = 390`。
