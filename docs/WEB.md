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

## 排版与可读性

- **只有两种字体家族**：`Newsreader`（仅用于大标题 `h1` / 区块标题 / 结果标题）与 `Poppins` + 系统中文字体 `PingFang SC / Microsoft YaHei / Noto Sans SC`（用于所有正文、标签、按钮、数字）。原 `Lora` 与 `Geist Mono` 已移除。
- 正文字号：说明文 16px、卡片段落 15px、表单标签 12px、按钮 16px、结果指标 30px；最小可见正文不低于 12.5px，取消 9px 微小标签与全大写字母间距。
- 提升对比度：文字主色 `#2f2b21`、次要 `#646158`（在纸白 `#faf9f5` 上对比度 ≥5:1）；不再使用浅灰 `#9b988c` 承载重要标签。
- 版面留白：`.how` 使用双栏编辑式布局（左标题 sticky，右三步细线列表，行高 30px padding）；安全区与上文间隔 56px；结果指标改为无边框细线账本式横排。

## Handle 头像预览

- 输入框有效 handle 后 360ms 触发：先加载 `https://unavatar.io/x/{handle}?fallback=false`（公开头像 CDN）；失败则回退到 FxTwitter `profile.avatar_url`（`_normal` 替换为 `_200x200`）；仍失败保持 X 标志。
- `.field-ico` 在加载时显示旋转环（`.loading`），成功后 `.has-avatar` 淡入头像并做 `avatarIn` 弹入动画；输入为空或无效 handle 恢复 X 标志。
- 头像请求不读取任何登录态 / Cookie；unavatar 只接收公开 handle。

## 使用次数计数

- 每次成功生成后调用 `GET https://abacus.jasoncameron.dev/hit/siweimidu/x-followback-hunter`（返回 `{value}`），顶栏显示全球累计次数。
- 页面加载时调用 `/get/...`；失败则回退显示 `localStorage.fbh_usage_local` 的本机计数。

## 动效（Q 弹 / spring-first）

参考 `motion-web` 规范实现的动效层（纯 CSS/rAF，无库）：

- **入场**：hero 标题 / 表单 / 按钮以 `cubic-bezier(.16,1,.3,1)` 错峰上浮 + 模糊清除（50–460 ms 延迟）；下方编辑式列表与安全卡由 `IntersectionObserver` 逐项上浮揭示（90 ms 错峰）。
- **Finder 磁吸感**：桌面细指针 hover 时，径向陶土光晕跟随光标（`--mx/--my`），整体以 `perspective(1100px) rotateX/rotateY` 最多 ±1.8°/±1.4° 轻微倾斜；聚焦时整体抬升 3px；`prefers-reduced-motion` 或触屏不启用。
- **输入框**：聚焦时 X 图标陶土填充 + 轻弹；输入 handle 后加载环旋转 → 真实头像 `avatarIn` 弹入；`+ / − / 预设` 点击触发 `pop` 过冲与数字 `numPop` 回弹；`#countInput` 改变时高亮弹跳。
- **CTA**：hover 上浮 + 箭头前移；按下缩放；点击处生成白色涟漪（`ripple`）。
- **语言下拉**：`translateY(-8px) scale(.95)` → 原位，300 ms `cubic-bezier(.34,1.56,.64,1)`。
- **进度卡片**：阶段圆点 `pulseDot` 呼吸、完成变 ✓；进度条 `scaleX` 以 `cubic-bezier(.16,1,.3,1)` 过渡，并叠加 2.4 s 流光。
- **结果卡片**：`cardIn` 弹出；印章旋转压入；六项指标错峰 65 ms 依次数字滚动（1.15 s ease-out-cubic）；前 6 名逐行 55 ms 错峰入场；Canvas 纸屑 64 片（1.7 s）从结果卡位置炸开。
- **滚动进度线**：顶部 2px 陶土渐变线随滚动以 rAF 实时 `scaleX`。
- **背景**：两团暖色 / 橄榄色光斑 24–28 s 低速漂移；纸面细点纹理。
- `prefers-reduced-motion: reduce` 时全部动画、过渡、滚动揭示降级为即时状态。

## 响应式

断点：`1120 / 900 / 760 / 520 px`。

- 360–520：表单纵向堆叠、按钮满宽、语言菜单、指标 2 列、预览行压缩、顶栏隐藏副标题与计数文字、说明区切为单栏。
- 760 以下：顶部导航精简、结果卡片单列、指标 2 列、安全区去掉印章。
- 900 以下：Finder 换行排列（账号输入整行、数量 + 按钮并排）、说明区左标题取消 sticky 并改为上方标题 + 下方编号行、安全清单 1 列。
- 1440 桌面：居中 1040px 表单、双栏编辑式说明（左标题 sticky）、安全卡 + 旋转印章、结果卡细线指标条与榜单预览。

已在 1440 / 1024 / 768 / 390 视口实测 `scrollWidth === innerWidth`（无横向滚动）。

## 测试记录

- Playwright（Edge headless）实测 `@LogicalMatrix`、默认 100：读取 following + followers → 2 个 hub × 11 页 → 自动下载
  `followback_LogicalMatrix_100.html` / `.csv`，HTML 100 行、CSV 101 行（含表头），无模板残留；多次运行无报错、无警告。
- 头像预览：输入 `@LogicalMatrix` 后 `.field-ico` 进入 `.has-avatar`，`img.src = https://unavatar.io/x/LogicalMatrix?fallback=false`，图片加载成功。
- 小字说明：6 语言 `capacityNote` 全部渲染，首页输入框下方可见。
- 语言：通过 UI 切换 6 种语言正常；系统 locale `en-US / ja-JP / ko-KR / vi-VN / zh-TW / fr-FR` 分别映射到 `en / ja / ko / vi / zh-TW / zh-CN`。
- 尺寸：1440/1024/768/390 无横向溢出；390×844 移动端通过。
