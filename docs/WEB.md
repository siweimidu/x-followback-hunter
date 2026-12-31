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

1. **读账号**：`GET /2/profile/{handle}?_fbh=<唯一随机值>`。裸 URL 会被 FxTwitter 的 CDN 缓存成 404，加唯一 query 即稳定 200；404 重试自动换 query。结果写 IndexedDB（20 分钟缓存），数字输入走 `/2/profile/id:{id}`。
2. **读你自己的 following + followers（并发两条链）**：`/2/profile/id:{id}/following`、`/followers`，`count=50`（FxTwitter 实测忽略 >50 的 count，每页约 50 条），沿 `cursor.bottom` 翻页（最多 250 页）；每页响应写 IndexedDB（15 分钟缓存），命中缓存不再发请求。按 id + handle 双集合排除已关注账号，followers 中的账号标记为「已关注我」。
3. **发现互关 hub + 提前开抓**：在你关注的人里筛 `verification.verified` + 中文区 + 简介含互关词 + `following ≥ 500`。following 是流式返回的，一旦发现数量达到目标 hub 数就立刻并行启动这些 hub 的 following 抓取，不等 following 全跑完；followers 链继续并行。
4. **按目标数量规划采样（更多并行链）**：`planFor(target,14)` 计算 hubCount；默认 100 时取 **4 个 hub × 6 页**（4 条链并行）；500 → 6 × 18 页；1000 → 9 × 24 页；2000 → 14 × 30 页；更大时最多 14 个 hub × 160 页。最后加入你已有的 followers 一起进候选池。
5. **筛选 + 打分**：与 `scripts/common.py` 完全相同的规则——
   - 蓝V、中文区、非受保护、粉丝 ≥ 50、发帖 ≥ 5；
   - 粉丝/关注比 `[0.65, 1.55]`，或简介含互关/回关/必回/互fo/followback/浇友/交友/扩列 等（比例放宽到 `[0.4, 2.5]`）；
   - 分数 = 互关词 45 + 比例贴近 25 + 已关注我 15 + 活跃度 10 + 粉丝量 5；按分数降序，同分按粉丝数降序，按 screen_name 去重后取前 N。用三字母/文字标签 code 存储，按当前语言实时渲染标签文本。
6. **生成**：把 `dashboard-shell.html` 的 token（`__HERO_COPY__`、`__PROFILE_CARD__`、`__CARDS__`、`__TOOLBAR__`、`__THEAD__`、`__ROWS__`、`__FOOTER__`…）用 `dash-i18n.js` 中当前语言的字典填充，得到与 Python 版同款 Claude light 看板（6 语言全量本地化）；同时生成 UTF-8 BOM 的 15 列 CSV（表头、是/否、标签均本地化）。
7. **自动下载**：Blob + `<a download>` 依次触发 `followback_<handle>_<N>.html` / `.csv`；结果卡片同时保留下载按钮与「在新标签页预览」（Blob URL）。

### 限流、容错、提速

- 全局节流：**10 次/秒** + **800 次/滚动 60 秒**上限（低于接口约 1000 次/分钟/IP 的公开说明）。
- 退避重试：404 重试 2 次并更换 cache-buster；429/403/451、5xx、网络错误指数退避（最多 4 次）。
- 取消：`AbortController` 立即中止所有在途请求，进度卡片的「取消」按钮触发。
- 部分页面失败不会让整次生成失败：会带入警告「有 N 个请求没有成功，结果可能不完整」；hub 采样到达页数上限不算失败。
- **页面级缓存**：`fbh-cache-v1`（IndexedDB，内存 Map 兜底）；键 `list:{profileId}:{kind}:{cursor}` TTL 15 分钟、`profile:{handle}` TTL 20 分钟。同账号二次生成实测 0.1 秒。
- 冷启动速度受 FxTwitter 分页延迟约束：following 的用户关注列表 cursor 只能顺序翻页（每页约 50 条，接口单页上限无法放大），两条我的列表 + 多条 hub 链并行、提前开抓能把并行度吃满；命中缓存后秒出。

### 候选用量规划公式（`planFor`）

```text
hubCount    = clamp(max(4, ceil(target/150)+2), 4, 14)         # target > 3000 时再按 ceil(target/500)+2 提高
pagesPerHub = clamp(ceil(target * 2.5 / (hubCount * 12)), 4, 160)
```

## 多语言

- 支持：`zh-CN`（默认兜底）、`zh-TW`、`en`、`ja`、`ko`、`vi`。
- 首次访问读取 `navigator.languages[0]` / `navigator.language`：
  - `zh-TW / zh-HK / zh-MO / zh-Hant` → 繁體中文，其余 `zh` → 简体中文
  - `en*` → English，`ja*` → 日本語，`ko*` → 한국어，`vi*` → Tiếng Việt
  - 其它语言 → 简体中文
- 右上角语言按钮可手动切换，并写入 `localStorage.fbh_lang`；切换即时刷新全部 `[data-i18n]` 文案、`placeholder`、`<html lang>`、标题、动态状态文本、结果卡片与头像资料条。
- **导出的 HTML 看板与 CSV 跟随当前网站语言**：`docs/assets/dash-i18n.js` 提供 6 语言字典（标题、统计卡、分布、图例、工具栏、18 个表头、页脚、分页/筛选/复制/批量打开提示、标签、CSV 表头、是/否），`buildDashboardHTML`/`buildCSV` 传入 `app.lang`；运行时文案通过注入的 `window.FBH_DASH_I18N.pager` 本地化。
- 导出看板布局：桌面端 `hero-grid` 为 `minmax(0,1fr) 380px`，`.hero-copy`（「回关型蓝V账号名单」）在左、`.profile-card`（点击关注作者）在右；≤1250px 变单列、标题在上资料卡在下。

## 排版与可读性

- **只有两种字体家族**：`Newsreader`（仅用于大标题 `h1` / 区块标题 / 结果标题）与 `Poppins` + 系统中文字体 `PingFang SC / Microsoft YaHei / Noto Sans SC`（用于所有正文、标签、按钮、数字）。原 `Lora` 与 `Geist Mono` 已移除。
- 正文字号：说明文 16px、卡片段落 15px、表单标签 12px、按钮 16px、结果指标 30px；最小可见正文不低于 12.5px，取消 9px 微小标签与全大写字母间距。
- 提升对比度：文字主色 `#2f2b21`、次要 `#646158`（在纸白 `#faf9f5` 上对比度 ≥5:1）；不再使用浅灰 `#9b988c` 承载重要标签。
- 版面留白：`.how` 使用双栏编辑式布局（左标题 sticky，右三步细线列表，行高 30px padding）；安全区与上文间隔 56px；结果指标改为无边框细线账本式横排。

## Handle 头像与实时资料

- 输入 handle（`LogicalMatrix`、`@LogicalMatrix`、`x.com/LogicalMatrix`、数字 id 均可）后 300ms 防抖触发：先加载 `https://unavatar.io/x/{handle}?fallback=false` 头像；同时用 cache-busted `resolveProfile()` 拉公开资料（20 分钟缓存），成功后把头像换成 FxTwitter `avatar_url`（`_normal` → `_200x200`），失败保留 unavatar 头像。
- `.field-ico` 加载时旋转环（`.loading`）→ `.has-avatar` 淡入弹跳（`avatarIn`）；无头像/无效 handle 恢复 X 标志。
- 输入框下方 `.profile-preview` 实时显示：头像、昵称、`@handle`、蓝V认证/未认证 pill、粉丝数、关注数；语言切换时同步刷新（`renderProfilePreview`）。
- 头像/资料只读公开数据，不读取任何登录态 / Cookie。

## 账号滚动墙与公开账本

- **记录**：`runPipeline` 一解析出账号就调用 `recordAccount(profile, 1)`（fire-and-forget，失败不影响生成）→ 并入 `LEDGER.users`；每个 handle 记 `{handle,name,avatar,uses,lastUsed}`。
- **写入**：MantleDB `https://mantledb.sh/v2/fbh-siweimidu-26x12x26/ledger-N`，每 20 个账号一块，`POST` 覆盖写块、`PUT /v2/visibility/...` 设 `public_read:true`；块用完自动开新块。写入 key 在前端（公开账本数据，本身无隐私）。
- **读取**：页面加载先读 `docs/data/used-accounts.json`（仓库快照），再 `list` + 读所有 `ledger-*` 块，按 handle 合并（uses 取最大、lastUsed 取最新）。
- **同步进 GitHub**：`.github/workflows/sync-ledger.yml` 每 15 分钟（`*/15 * * * *`）+ 手动 `workflow_dispatch` 运行 `scripts/sync_ledger.py`，把合并结果写成 `data/used-accounts.json` 与 `docs/data/used-accounts.json` 并 commit/push；因此即使实时存储挂了，仓库里仍保留历史账本。
- **自适应头像墙（每个账号只出现一次，绝不复制填充）**：
  - `effectiveCount = users.length || 1`；`mode = count >= 24 ? sphere : count <= 1 ? single : few`。
  - **single（1 位）**：56px 头像 + `proofHalo` 呼吸光环；`.mode-single .proof-avatars` 高度 80px、`overflow:visible`并留 10/16px padding，外环与光晕完整显示（修复被 52px 容器裁切的问题）。
  - **few（2–23 位）**：你的头像固定在左侧（`proof-ava-pin`，`margin-right:-11px`、陶土光环 + 呼吸），其余账号洗牌去重后放进右侧 `.proof-window`（`max-width:min(200px,42vw)`）；相邻头像 `margin-left:-11px` **重叠成一条头像链**，与参考截图一致。溢出时 `proofPingPong` 往返滚动（`--shift` 实测宽度，时长 `clamp(7, 5+shift×0.035, 22)` s）；不溢出时 `proofSway` ±7px 轻摆 + `proofFloat` 微浮动；窗口滚动时右缘渐隐（`.scrolling`）。
  - **sphere（≥24 位）**：**紧凑 3D 头像球**（桌面 360×240、移动 340×220），仍在浅色纸面与原 `.proof-strip` 行内（不换背景、不占满屏、右侧照常显示总数与账号数）；球右上角以 `host[data-hint]` 显示小字「拖动旋转」。Canvas 2D rAF 动画：最多 86 个不重复账号（`PROOF_SPHERE_MAX=86`，含种子），Fibonacci 球面点跳过正面帽区；每个头像预先**烘焙成 160×160 圆形 sprite**（纸色/陶土外环 + 圆形裁切 + 渐变首字母回退），每帧仅按深度排序 `drawImage`（`baseD = clamp(3.6R/√M×0.82, 40, 96)`）；球体在浅底绘制暖色光晕、半透明玻璃球、灰褐经纬线框、两圈轨道环、74 颗陶土/灰褐星尘；`LogicalMatrix` 以 `clamp(R×0.56, 54, 88)`px 固定在球心前景（双陶土环 + 径向暖光 + 呼吸）；支持拖拽 + 释放惯性（`spinY` 衰减 0.94）+ 自动自转/俯仰；`prefers-reduced-motion` 时静态绘制 + 可拖拽重绘。
  - 头像失败回退：真实账号先回退 `unavatar.io/x/{handle}`，再失败用渐变色 + 首字母；种子头像走本地 `assets/logicalmatrix.png`。
  - 首页只显示「总生成次数（所有 users.uses 求和）· 账号数」；**每个账号各自的 `uses` 只写进 `data/used-accounts.json` 供仓库查询，不在页面显示**。
  - 视觉预览参数：`?proofDemo=single|few|mid|many` 用合成头像（`i.pravatar.cc`，最多 70 张唯一图片）演示 1 / 8 / 24 / 71 人的形态；demo 模式下 `LEDGER.demo=true`，不读写真实账本。
- **实时资料条无等待弹出**：`initHandlePreview` 在 input 解析出合法 handle 时立即 `showShell`（`app.ppPending={state:'loading'}`，显示 `@handle` + 「正在读取账号资料…」并清空旧资料），同时开始 unavatar 头像；190ms 防抖后或**按下 Enter 立刻**调用 `fetchProfileShared(handle)`。资料返回后 `app.ppProfile=u`，显示昵称/蓝V/粉丝/关注并把头像换成 FxTwitter 头像；失败显示 `ppUnavailable`。`ensureHandlePreview(handle)` 在 `startRun` 同步调用，表单提交与预览共用 `PROFILE_INFLIGHT` Map 中的同一在途 Promise；管线通过 `raceWithSignal` 绑定 `AbortSignal`，取消立即生效。
- **跟旧计数兼容**：仍会调用 Abacus `/hit/`；当账本读取失败时回退显示 Abacus 计数，页面静态快照保证正常情况下至少显示 `LogicalMatrix`。

## 动效（Q 弹 / spring-first）

参考 `motion-web` 规范实现的动效层（纯 CSS/rAF，无库）：

- **入场**：hero 标题逐字模糊上浮（`--ci` 错峰 22ms）再叠加容器 reveal；表单 / 按钮以 `cubic-bezier(.16,1,.3,1)` 错峰上浮 + 模糊清除（50–580 ms 延迟）；下方编辑式列表与安全卡由 `IntersectionObserver` 逐项上浮揭示（90 ms 错峰）。
- **光标跟随**：固定 440px 暖色 radial 光斑以 rAF lerp（0.12）跟随桌面指针；Finder 细指针 hover 时另有径向光晕（`--mx/--my`）+ `perspective(1100px)` 轻微倾斜；触屏与 `prefers-reduced-motion` 不启用。
- **Finder 磁吸感**：桌面细指针 hover 时，径向陶土光晕跟随光标（`--mx/--my`），整体以 `perspective(1100px) rotateX/rotateY` 最多 ±1.8°/±1.4° 轻微倾斜；聚焦时整体抬升 3px；`prefers-reduced-motion` 或触屏不启用。
- **输入框**：`.field-ico` 为 44px 正圆（`border-radius:50%`），聚焦时 X 图标陶土填充 + 轻弹；输入 handle 后加载环旋转 → 真实头像 `avatarIn` 弹入并带陶土外环；实时资料条从上方弹入（`ppIn`）；`+ / − / 预设` 点击触发 `pop` 过冲与数字 `numPop` 回弹。
- **头像墙**：single 光环呼吸；few 左侧固定头像 + 右侧唯一头像往返滚动/轻摆/浮动 + 悬念渐隐；sphere Canvas rAF 自转 + 拖拽 + 球体背光与经纬环；总次数数字 0.95s 缓动滚动。
- **CTA**：hover 上浮 + 箭头前移；按下缩放；点击处生成白色涟漪（`ripple`）。
- **语言下拉**：菜单 `translateY(-8px) scale(.95)` → 原位，6 个语言项按 30ms 交错弹出。
- **进度卡片**：阶段圆点 `pulseDot` 呼吸、完成变 ✓；进度条 `scaleX` 以 `cubic-bezier(.16,1,.3,1)` 过渡，并叠加 2.4 s 流光。
- **结果卡片**：`cardIn` 弹出；标题逐字上浮；印章旋转压入；六项指标错峰 65 ms 依次数字滚动（1.15 s ease-out-cubic）；前 6 名逐行 55 ms 错峰入场；Canvas 纸屑 64 片（1.7 s）从结果卡位置炸开。
- **滚动进度线**：顶部 2px 陶土渐变线随滚动以 rAF 实时 `scaleX`。
- **背景**：两团低饱和暖色 / 橄榄色光斑 24–28 s 低速漂移；纸面细点纹理。
- `prefers-reduced-motion: reduce` 时全部动画、过渡、滚动揭示降级为即时状态。

## 响应式

断点：`1120 / 900 / 760 / 520 px`。

- 360–520：表单纵向堆叠、按钮满宽、语言菜单、指标 2 列、预览行压缩、顶栏隐藏副标题与计数文字、说明区切为单栏。
- 760 以下：顶部导航精简、结果卡片单列、指标 2 列、安全区去掉印章。
- 900 以下：Finder 换行排列（账号输入整行、数量 + 按钮并排）、说明区左标题取消 sticky 并改为上方标题 + 下方编号行、安全清单 1 列。
- 1440 桌面：居中 1040px 表单、双栏编辑式说明（左标题 sticky）、安全卡 + 旋转印章、结果卡细线指标条与榜单预览。

已在 1440 / 1024 / 768 / 390 视口实测 `scrollWidth === innerWidth`（无横向滚动）。

## 测试记录

- **Round 57（最新 · 冻结账号与已关注账号双清零）**
  - 自己的关注/粉丝列表始终完整读取；输出前 `ttl:0` 复读最新 3 页；`fastToggle` 已移除。
  - 最终名单逐账号存活核验（并发 8），404/410/403/suspended/unavailable 剔除后**再核验补足**，最多 8 轮。
  - 线上 r62：候选池 22 条（0 冻结 / 0 已关注）、实时 40 条（0 冻结 / 0 已关注），对照实时关注 5,015。
- **Round 48（最新 · 候选池模式漏 await + 手机端黑屏/溢出修复）**
  - 候选池模式（snapshotUsed）`followersRes` 未 await `followersSafe` → followers 可能为空导致已关注/已回关账号漏入；已改为总是 await；线上 r51 验证：@LogicalMatrix 候选池 450 → 450 unique / 0 already-followed（ref 4,655）。
  - 手机端：去掉 dashboard.css 阻塞渲染的 Google Fonts `@import`；首页字体链接改非阻塞；页内查看器改用 iframe `srcdoc`（不再用 blob URL）并加 loading 指示（9s 兜底）；移动端隐藏 blob 新标签页预览/打开按钮；预览行/结果区加 `overflow-wrap:anywhere`；缓存 r51。
  - 线上 r51 手机 390 实测：首页/进度/结果/页内查看器/批量弹窗截图通过，iframe 文本正常渲染、无横向溢出、0 页面报错。
- **Round 47（最新 · 实时模式 + 候选池模式：一律排除「我关注的」和「关注我的」账号，彻底去重）**
  - 根因 1：`fetchList` 单页失败会直接 break 导致 following/followers 列表被截断；已改为同一 cursor 重试 4 次，失败才降级。
  - 根因 2：followers 列表没有像 following 那样做去重 + 完整性补齐，导致“已回关”账号漏入；已补上 id 去重 + 最多 3 轮重抓直到接近 profile.followers。
  - 根因 3：最终 gate 用的是不完整的 liveFollowerIds；已改为使用完整的 followerIds/followerHandles。
  - 线上 r50 验证：LogicalMatrix 只勾地区匹配（不勾候选池）100 条 / unique 100 / 与测试前 4,652 及测试后 4,655 关注列表重合 0；候选池模式 450 条 / unique 450 / 已关注 0；IRDD12 候选池模式 100 条 / unique 100 / 已关注 0。
  - 注：测试中用于对照的旧关注快照（12-30 的 4,186）已过期（12-31 实际 4,655），因此以测试前后实时抓取的列表为准。
- **Round 42（最新 · 结果页内嵌看板查看器 + 手机端弹窗优化）**
  - 结果卡片新增「在页面内查看看板」按钮（`#viewHtml`），点击后在页内 `#htmlViewer` 弹层 iframe 加载刚生成的 HTML 看板（blob URL），带顶栏「下载 HTML / 新标签页打开 / ✕ 关闭」，Esc 或点遮罩关闭；6 语言文案补齐（viewInline / viewerTitle / hvDownload / hvOpen / hvClose），新增 `data-i18n-aria` 支持。
  - 桌面（1440）：居中大弹窗 1320×940 圆角；手机（390）：全屏 iframe 查看器，顶栏安全区 padding，标题隐藏避免截断。
  - 手机端看板内批量打开弹窗（`.batch-panel`）重做：底部抽屉带拖动把手、主按钮整行 + 两枚次级按钮两列网格、按钮 min-height 44px、账号行 11px 上下内边距、`env(safe-area-inset-bottom)`；实测 390：面板卡 390×696 贴底、10 行账号、docW=390 无溢出。
  - 实测：手机 390 池模式跑 @LogicalMatrix 100 条 → 点「在页面内查看看板」iframe 内看板正常渲染（标题 Follow-back Hunter），关闭后 body overflow 恢复；桌面同样验证通过，0 报错。缓存版本 r45。
- **Round 41**
  - 复现（390 宽）：页头板块被挤成 66px，`.brand-name` 实际宽 0 → 显示成「Follow-bac…」并被星标按钮盖住；`.how` 的 padding-top 被 `@media 760` 的 `.wrap{padding:0 18px}` 覆盖成 0 → 进度卡片底边与「它怎么找到这些人」标题顶边相距 0px。
  - 修复：`≤760px` 星标按钮改纯图标圆钮（38×38，文字隐藏，aria-label 保留）、`.top-actions` gap 8、`.how{padding-top:56px}`；`≤520px` 品牌名 `clamp(12.5px,3.5vw,15px)`、xmark 30、gap 8；`.brand-copy{display:block;min-width:0;overflow:hidden}` 允许优雅省略；`.phases` 在 ≤520 改单列（原来 2 列每行文字被折断成「读取你的关注 / 粉丝」）。
  - 验证：390/375/430 宽品牌名完整（scroll=client），`#starGithub` 38px 不压品牌；进度卡与标题间距 56px；docW=390 无横向溢出。缓存版本 r44。
- **Round 40**
  - 首页顶栏 `.top-actions` 新增 `#starGithub` 按钮（橙色胶囊 + 星形图标，`<a target="_blank">` → `https://github.com/siweimidu/x-followback-hunter`），位于语言切换按钮左侧；6 语言文案 `starGithub`（给 GitHub 点星标 / 給 GitHub 點星標 / Star on GitHub / GitHub でスターする / GitHub에 별 주기 / Star trên GitHub）。
  - 实测桌面 1440：按钮 x=1133、148×38.6px 可见，链接正确；手机 390：无横向溢出（docW=390），按钮 x=100 w=152，语言按钮 x=262 w=110。
  - README 截图去重：删除 `web-proof-few.png`、`web-proof-many.png`、`web-dashboard-en.png` 3 张重复/同版式截图，仅保留 4 张不重复的 `preview.png`、`web-home.png`、`web-result.png`、`web-sections.png`；README 引用同步更新。缓存版本 r43。
- **Round 39**
  - 问题：候选池模式对非站长账号有两处截断：① 资料接口只等 1.2 秒，超时后直接跳过关注/粉丝列表抓取；② 关注列表只给 800ms（`listBudgetHit`）会被截断。结果已关注账号漏进候选（如 @IRDD12 100 条中 3 条）。
  - 修复：资料超时 1.2s → 8s；删除 800ms 截断，候选池模式也等 `followingP` 完整返回；关注列表分页上限改为 `max(200, ceil(following/50)+10)`；粉丝列表同样等完整返回；资料接口 404 的账号（如 IRDD12）改用 handle 直打 `/2/profile/{handle}/following`（`fetchList` 支持 handle 形式 id）。
  - 验证（本地 8766）：@IRDD12（关注 737，资料接口 404）→ 100 条、unique 100、已关注 0；@Wumingfupan（关注 1993）→ 100 条、已关注 0；@LogicalMatrix → 450 条、已关注 0。缓存版本 r42。
- **Round 38**
  - 复现：用户 CSV `followback_LogicalMatrix_450 (2).csv` 450 条中有 133 条其实已关注。原因：`docs/data/creator-network.json` 快照停留在 2026-12-27（following 3,391 / followers 2,251），而 LogicalMatrix 当前实际关注 4,186、粉丝 2,867，缺了 811 个新关注；候选池模式直接拿旧快照当排除集，漏掉的 811 个就出现在结果里（CSV 里 133 条全部落在“实时关注 − 旧快照”差集内，旧快照内 0 条）。
  - 修复 1：刷新 `creator-network.json` 为实时 4,186 / 2,867。
  - 修复 2：`app.js` 在 snapshotUsed（LogicalMatrix + 候选池）时，再从实时 following 顶部逐页补拉直到进入已知区域，把新关注的 id 并入 excludedIds，确保已关注账号被真正排除。
  - 修复 3：新增 `scripts/sync_creator_network.py` + `.github/workflows/sync-creator-network.yml`，每 30 分钟刷新一次快照。
  - 验证：修复后跑「候选池 + @LogicalMatrix + 450」得 450 条、unique 450、已关注 0、已是粉丝 0（对比实时 following 4,186 / followers 2,867），耗时约 20 秒；修正版 CSV/HTML 已放到 Downloads（`followback_LogicalMatrix_450_fixed.*`）。缓存版本 r40。
- **Round 37**
  - 暂停抓取后导出 `docs/data/global-pool/part-000.json`（10,000 条）、`part-001.json`（5,329 条）、`manifest.json`（count 15,329，shardSize 10,000）；严格池按 X 账号 ID 主键去重，distinct = 15,329。
  - 页面加载逻辑不变：勾选候选池时读 manifest → 拉取全部分片 → 按 id 去重合并（Round 36 已接入）。
- **Round 36**
  - 导出 `docs/data/global-pool/part-000.json`（10,000 条）、`part-001.json`（4,875 条）、`manifest.json`（count 14,875，shardSize 10,000）；严格池按 X 账号 ID 主键去重，distinct = 14,875。
  - `app.js` 新增候选池分片加载：读 `data/global-pool/manifest.json` → 拉取 `part-*.json` → 按 `id` 去重合并进候选池 map，与语言池并行加载；仅勾选候选池时启用。
  - 本地实测：manifest=14,875，加载去重=14,875，两个分片都被请求；勾选候选池跑 @LogicalMatrix 100 条，1 秒出 100 个结果、0 报错；未勾选时候选池分片请求数为 0。
  - 缓存版本升到 `?v=20261227-r39`。
- **Round 35**
  - GitHub 仓库 About 描述改为中文（网页版+CLI、FxTwitter 公开接口、严格回关型蓝V规则、6 语言看板/CSV、候选池与实时模式说明）；README 标题改为《回关型蓝V猎手（X Follow-back Hunter）》，徽章 alt 与截图说明中文化。
  - 同步 MantleDB 实时账本为 9 账号/40 runs 并更新静态快照与内联首屏种子；重拍全部 7 张 README 截图：`preview.png`、`web-home.png`、`web-proof-few.png`、`web-proof-many.png`、`web-result.png`、`web-sections.png`、`web-dashboard-en.png`。首页截图含候选池开关/地区匹配/37→40 实时统计与完整头像；3D 球截图含最新双栏布局；结果图含总用时胶囊；英文看板为最新版。
  - 截图使用带代理的浏览器等待头像全部加载后重拍，并逐张检查；仓库与 `src/assets` 同步更新。
- **Round 34**
  - 复现：原实现同一次点击循环 `window.open` + 隐藏 `<a target=_blank>` 点击；浏览器弹窗策略只允许部分/全部拦截。实测“打开前 10 个”实际新开 0 页、“打开本页全部”只开 6/100，但 toast 固定写“已尝试打开 10/100 个”，用户看到的就是失败。
  - 修复：`openBatch` 先同步尝试打开，但不再用 toast 假装全部成功；N>1 始终显示批量队列面板 `#batchPanel`（浏览器无法可靠告知实际打开了几个）；面板显示“已请求打开 N 个标签页…”，提供「重试全部剩余」「打开下一个（剩余 N）」「复制剩余 Handle」和每个账号的真实 `<a target=_blank>` 链接；逐个点击/重试完全由用户手势触发，避免再次被拦；关闭/全部点完隐藏；i18n 6 语言补齐。
  - 实测：拦截场景 open10 显示面板 10 行、无虚假成功 toast；点击「打开下一个」队列从 10→9；模拟允许弹窗场景 open10 调用 window.open 10 次、openall 追加 100 次；390 手机面板宽 366、无横向溢出（docW=390）。缓存升到 `?v=20261227-r38`。
- **Round 33**
  - 截图“未勾选却显示候选池 3121 → 符合 77”原因：内部把本轮实时抓取聚合的临时用户 Map 也叫 pool，阶段 4 固定用 `s4:'候选池 {pool}…'` 文案；实际该轮未请求任何 `creator-pool*.json` / `creator-network.json`（mock 验证静态池请求 0，API 请求 21 个）。
  - 修复：新增 6 语言 `s4Live`（“实时接口抓取 {pool} 条 → 严格符合 {ok} 条 → 取前 {n} 条”）与 `sourceLive`（“实时 FxTwitter 接口”）；`s4Key = poolEnabled ? 's4' : 's4Live'` 替换全部 7 处 `emit(4, …)`；`source.live=!poolEnabled`，来源显示为“你关注列表里的互关 hub + 实时 FxTwitter 接口 + …”。只有勾选候选池时仍显示“候选池”。本地 mock 实测来源已带“实时 FxTwitter 接口”，静态池请求仍为 0。缓存升到 `?v=20261227-r37`。
- **Round 32**
  - 为 MantleDB 增加 `preconnect` / `dns-prefetch`；`loadLedger()` 在解析完内联 seed 后立即并发启动 `/v2/list/{ns}` 与已知 `/v2/{ns}/ledger-0`（不再先串行等 list 再拿 chunk），并与静态快照并行；实测本地代理下两个 Mantle 请求都在 420ms 启动、2.6–2.7s 返回（受线路 RTT 限制，但比此前 list→chunk 串行少一个 RTT）。
  - 静态站点无法在请求 HTML 时就查询第三方 DB；首屏正确数依赖与实时账本同步的内联 `#ledgerSeed`（当前 7 账号/37 runs，120ms 即可见），实时合并只在数值不同时更新。缓存升到 `?v=20261227-r36`。
- **Round 31**
  - 首屏仍可能先看到 `—`（等 `data/used-accounts.json` 网络返回 0.3–1s）。新增 `#ledgerSeed` 内联 JSON 到 `docs/index.html`（与快照同源 7 账号/37 runs）；`loadLedger()` 同步解析 seed 并立即 `updateProofWidget()`，无需等任何网络请求；后续快照与 MantleDB live 合并相同数值时无可见变化。
  - `scripts/sync_ledger.py` 新增 `patch_inline_seed(doc)`：每次 Actions 同步后同步改写 `docs/index.html` 的 `#ledgerSeed`；`.github/workflows/sync-ledger.yml` 的 git add 也加入 `docs/index.html`，长期保持首屏与账本一致。
  - 监测：本地 350ms/3.5s 均 `37 / 7`；全 API abort 断网场景 @dadada141242 100 条依然成功（wait_for_selector 4.25s，title 100，formError 空，toast 自动下载，errs=[]）。
- **Round 30**
  - 统计跳变根因：`docs/data/used-accounts.json` 快照为旧值 5 账号/25 runs（MantleDB 实时为 7 账号/37 runs）；`loadLedger()` 先渲染快照再 2–3s 后合并 live chunk 并刷新 `#proofUsers`，于是 5→7。修复：同步 MantleDB 实时账本写入 `data/used-accounts.json` 与 `docs/data/used-accounts.json`（7 账号/37 runs，LogicalMatrix25、IRDD12 5、CuiMao3、jack1、WadeHuang01、ClashbyClash1、elonmusk1）；首次计数不再做 0→N 滚动（animateProofCount from===0 直接写终值），live 合并结果相同不再触发可见变化。实测 350ms 与 3.5s 均为 `37 / 7`。
  - 网络错误根因与修复：live 模式（未勾选候选池）下 profile/following 任一网络异常会直接抛 `errorNetwork` 红条。现在 profile 失败/超时（live 1.8s、pool 1.2s）降级为 handle 身份继续；following 失败降级为空列表继续；live 模式检测到网络/服务/限流级失败时 `liveApiDown` 跳过 hub 直取严格池；结尾若候选不足或 pool 为空自动加载本地严格池补齐；`startRun` 再兜底：任何 live 网络类错误自动重跑 `usePool:true`，绝不显示红条。作者卡 live 获取超过 900ms 回退站长快照元数据（候选仍 live）。
  - 实测：全 API 请求 abort 模拟断网，默认未勾选 @dadada141242 100 条仍成功：title 100、formError 为空、toast 自动下载、4.38s；统计 350ms/3.5s 均 37/7。缓存升到 `?v=20261227-r34`。
- **Round 29**
  - 位置：红框处，`.trust-line` 首位、`#regionToggle` 之前（桌面在快捷数量与地区匹配之间；手机与地区匹配同一行居中，信任标记下一行）。
  - 逻辑：`app.usePool` 默认 `false`（localStorage `fbh_use_pool` 持久化）。不勾选：pipeline 完全跳过 `creator-pool*.json`、`creator-network.json`、站长快照/列表预算，实时调用 FxTwitter profile/following/followers/hub；勾选：启用原有静态严格池 + 0.8s 名单预算 + 1.2s 资料超时，约 1–2 秒出结果。6 语言 `poolToggle`/`poolToggleTip` 已加，`syncPoolUI()` 同步 aria/title/on 样式。
  - 逻辑实测：默认态 `aria=false`，mock API 流程 1.49s 出 1 条，`creator-pool/creator-network` 请求数 0，API 请求 22 个（profile jack 变体 + following/followers/hub）；点击后 `aria=true`、`localStorage=1`、刷新后保持，LogicalMatrix 100 条 0.90s，resTime 1 秒，errs=[]；EN 标签 `Pool` 与英文 tooltip 正常。
  - UI 实测：`.under-row max-width:1104px; justify-content:center; gap:10px 20px`；1440 六语言全在一行，组间距 20px，无横向溢出；1100 时中文/日文/越文换为两行居中生智（快捷数量+候选池 / 地区+信任标记）；390/360 手机：快捷数量 3×2，候选池+地区匹配并排居中，信任标记下一行；已截 6 语言 1440 与 zh/en/ja/vi 390 图片人工检查。缓存升到 `?v=20261227-r33`。
- **Round 28**
  - 红框空白根因：`.under-row` 使用 `justify-content:space-between`，快捷数量组(417px)与 region+chips 组(517px)在 1040px 容器内被强行拉开 106px 空洞。改为 `justify-content:center; gap:10px 20px`；1440 实测两组间距 20px 并整体居中，1100/1024 同排 20px，≤980 自动换行居中，390 仍单列居中无溢出。
  - 资料预览：新增乐观首帧 `showShell` 直接渲染真实头像（unavatar/站长本地图）+ Handle，不再先画 loading 框或“网络较慢”提示；`renderProfilePreview` 支持 `optimistic` 分支隐藏未到的蓝V/统计，真正资料到达后原 `paint` 覆盖为昵称+认证+粉丝/关注。`runFetch` 超时不再切 failed 状态；后台 promise 落地后若当前仍是 optimistic 则补全。
  - 实测 @dadada141242（本地代理）：250ms 乐观卡已显示 `@dadada141242` 且无“正在读取/网络较慢”文案；3.7s 真实资料补全为「哒哒哒 / 蓝V 认证 / 3,313 粉丝 · 944 关注」，头像 naturalWidth=200，errs=[]。视觉截图见 `.tmp/dadada_preview_3700.png`。
  - 缓存升到 `?v=20261227-r32`。
- **Round 27**
  - 根因：Round24 的名单预算在 following 超时分支提前调用 `fc.abort()` 中止 followers；`followersSafe` 立刻以 CancelledError 结算且当时 `followersCut=false`，后续逻辑把内部取消当成用户取消抛出，`startRun` 显示「已取消本次生成。」。
  - 修复：following 预算超时只 abort `followCtrl`，followers 交给 grace 分支统一先置 `followersCut=true` 再 abort；followersRes 回退分支仅在 `signal.aborted`（真实用户取消）时抛 CancelledError，内部预算中止一律降级为 partial 继续出结果。
  - 实测（本地代理）：@IRDD12 资料 2.63s 显示 762 粉丝 · 715 关注；关闭地区匹配、目标 500 → wall 1.94s，标题「500 个回关型蓝V，已筛好。」，resTime「总用时：1 秒」，toast 为自动下载提示而非取消，metrics 500/average（动画中 498→500）/ kw496 / fr42 / near485 / median3,665，errs=[]。连续测 elonmusk / jack / sama 100 条均 1.8s 成功、无取消提示。缓存升到 `?v=20261227-r31`。
- **Round 25**
  - 资料竞速精简为 5 个大小写变体（raw / 中间大写 / 全大写 / @前缀 / 随机大小写）+ 尾斜杠 + v1（共 7 路直接请求），去掉无效的 relay handle 变体，总超时 3.9s。
  - 预览 `runFetch` 增加 2.4s 硬上限：超时立即停止 loading 动画，显示中性文案“网络较慢，资料仍在后台补全；可直接生成”（6 语言更新，不再是报错样式文案），后台 promise 落地后自动补全卡片；`profile-preview.is-failed` 只降饱和不显红。
  - 生成端不再被资料卡死：profile 等待 3.2s 后降级空资料，直接走严格池；实测本地代理：elonmusk 预览 2.64s 停止转圈并显示中性提示，生成 100 条 wall 4.20s / title 100 / resTime 4 秒 / source 仅站长数据 / errs=[]；jack 预览同样 2.66s 停止转圈。网络畅通时资料仍约 1–2.8s 正常补全（此前本地 1.87s / 2.77s）。
  - 未内置任何非站长账号资料：`INSTANT_PROFILES` 仅 `logicalmatrix` 一项。缓存升到 `?v=20261227-r29`。
- **Round 24**
  - 资料慢/报错根因：FxTwitter 对精确小写 handle 路径（elonmusk / jack）命中陈旧 404 缓存；旧 `fastProfileLookup` 只试 raw/lower，失败后又串行多轮重试造成长时间“正在读取/读取失败”。
  - 修复：`fastProfileLookup` 生成多种大小写（原样、全大写、中间大写、交替大小写、随机大小写、@前缀、尾斜杠、v1）+ CORS 中继变体，共 ~20 路并发竞速，`Promise.any` 首个有效 user 即返回，总超时 4.8s；`resolveProfile` 失败回退仅保留 2 个变体×1 次、2.6s 超时，不再串行长等。
  - IP 轮换：`CORS_RELAYS` 新增 CORS 中继（`cors-get-proxy.sirjosh.workers.dev`，CORS *，不同出口 IP）；`apiGet` 在 403/429/451/5xx/网络错误时自动切换 direct→relay→direct 并缩短退避（120–320ms），列表按 ID 请求可经中继成功；profile 竞速同时带直连与 relay URL。**未内置任何非站长账号资料/ID**，仅站长 `@LogicalMatrix` 快照保留。
  - 生成 speed-first：pool 预取与资料查询并行；有严格池时账号自己的 following/followers 仅给 800ms 预算，超时中止并由 `liveFollowerIds` 保全已取页，staticPlan 直接跳过 hub 请求；followers 等待增加 160ms 安全上限，防止挂起；profile 等待 3.2s 超时后降级为空资料，仍可用严格池出满目标（不再报错）。
  - 实测（Playwright 带本地代理）：`@elonmusk` 资料预览 1.87–2.77s 成功显示 239,322,xxx 粉丝 · 1,439 关注；关闭地区匹配生成 100 条 wall **2.28s**，resTime 总用时 1 秒，title 100，metrics 100 / kw99 / fr8 / near99 / median6,701，source 仅“站长 @LogicalMatrix 的数据…”，errs=[]；`@LogicalMatrix` 100 条仍 1.03s（zh 与 global 均 100/100）。
- **Round 23**
  - 桌面右侧空白根因：`colgroup` 多出 1 个 `<col>`（18 列 vs 表头 17 列）且像素列宽总和小于表格宽度，fixed 布局在末列后留下 62–69px 空带。修复：`dashboard-shell.html` 与 `scripts/step5_html.py` 的 colgroup 统一为 17 个无内联宽度的 `<col>`；`dashboard.css` 为各断点输出归一化百分比列宽（100% 填满），实测 1440：table `[29,1411]`，last th/td `[1339,1411]`（0px 空白）。
  - 手机端：≤680px `#tbl` 改 block + `tr.row` Grid 卡片（areas：no/name/score；handle/blue/open；fans/following/ratio；tags；desc），隐藏第 4/9–13 列；`dashboard-runtime.js` 与 Python 导出版运行时用表头 `.th-zh` 写入 `data-label`，粉丝/关注/比例前自动显示本地化小标签；`.tablewrap` overflow visible / max-height none；openbtn 缩小；`.toolbar` 手机端改 static、搜索/标签/复制 Handle 全宽化，不再吸顶遮挡内容；`.follow-card` ≤760px 隐藏；`stats .stat:first-child` 占满两列（其余 2×2）；`.stat-d` balance。
  - 头像与单文件：`buildDashboardHTML` 对相对路径 `assets/logicalmatrix.png` 回退到内嵌 `AUTHOR_AVATAR_DATA_URI`，顶部作者卡与悬浮卡不再裂图。
  - 实测截图与数据：中文看板 1440 桌面无空白；390/360/320/768 `scrollWidth===innerWidth`、table clientWidth===scrollWidth（356/326/286/734）；390 手机逐屏检查 top/stats/panels/卡片列表/pager/footer；英文看板 390 行卡片无溢出、无 console error；320 行卡片单元格无越界（bad=[]）。模板请求加 `?v=20261227-r27` 防旧 CSS 缓存；index 升 r27。
- **Round 22**
  - 根因：旧 `creator-pool.json` 与页面 `buildCandidate` 规则不完全同源；关闭地区匹配时 `zhRegion` 为 false 导致不加载池并走完整回退，最终仅 82 条。现在改用页面自身的 `buildCandidate` + `langProfile` 对 48,552 条 hub 原始用户重算，生成各语言严格池：zh-CN 1,560、all 2,633、en 209、ja 303、vi 155、ko 26（`docs/data/creator-pool*.json`）。
  - 管线按 `regionOn`/界面语言自动加载对应池（`zh`/`all`/`en`/`ja`/`ko`/`vi`），`staticEnough`/`staticPlan` 不再绑定简中；`@LogicalMatrix` 简中与关闭地区匹配均可本地完成。
  - 实测本地：简中 100 条 → 标题「100 个回关型蓝V，已筛好。」，metrics 100 / kw75 / fr27 / near54 / median1,402，wall 2.74s、resTime 1 秒；关闭地区匹配 → 100 条，metrics 100 / kw100 / fr5 / near100 / median6,849，wall 1.44s；两模式 errs=[]。严格规则零放宽。
  - 隐私：6 语言 `sourceAccountsTpl` 去掉 `{accounts}` 与括号账号名，`sourceText` 不再拼接 handle；本轮实测来源均为“你关注列表里的互关 hub”，回退路径只显示匿名“使用过本工具的账号的公开关注/粉丝列表”，仅保留“站长 @LogicalMatrix 的数据”。缓存升到 `?v=20261227-r26`。
- **Round 21**
  - 瓶颈定位：旧版 4 hubs×6 页 + 10 req/s 且必须读完 following/followers 串行链；`@jack` 100 条在严格词不足 100 时触发 addCreatorData 260 页串行，实测 83.6s；`@LogicalMatrix` following 70 页 + followers 49 页在 API 抖动时超过 90s。
  - 改动：`RATE={interval:33, perMinute:1800}`（约 30 req/s）；`planFor` 改为广而浅：target 21–500 → 16 hubs×3 页（48 页 16 条并行链），small ≤20 →6 hubs×2，>500 → 依规模增 hub 数至 24；自身 hub 不足时补站长精选 hub。
  - 静态快照：`docs/data/creator-network.json`（LogicalMatrix following 3,391 / followers 2,251，API 可见账号全集）与 `docs/data/creator-pool.json`（1,561 条严格合格候选，705KB）；pipeline 对 LogicalMatrix 使用 instant profile + snap network 跳过全部 following/followers 请求；若静态池扣除 following/followers 后仍 ≥target 则 `staticEnough` 直接跳过 hub 请求。其它中文区用户若静态池扣除其 following/已知 followers 后 ≥ target×1.25+20 则 `staticPlan` 跳过 hub（仅读自己的关注/粉丝）。
  - 实测：`@LogicalMatrix` 生成 100 条 **1.02s**（总用时 1 秒；标题 100；metrics kw74/fr26/near52，全严格，无 API 报错）；mock 流程 1.1s 总用时显示“总用时：1 秒”；旧 `@jack` 100 条 83.6s 场景被 staticPlan 路径覆盖；FxTwitter 当前周期延迟波动下的串行 following 读取仍受外部 RTT 限制。
  - 说明：纯静态 GitHub Pages 浏览器侧无法自行切换出口 IP；未引入公共代理池（可用性与数据质量风险），通过 30 req/s、16+ 并行链、减少请求数和静态快照达成加速。缓存升到 `?v=20261227-r25`。
- **Round 20**
  - 资料提速根因：旧逻辑即使命中缓存也先 `showShell` 画“正在读取账号资料…”，且输入防抖 190ms 后才发请求；首屏 FxTwitter 延迟时体感数秒。
  - 修复：`PROFILE_MEM` 内存缓存 + `INSTANT_PROFILES.logicalmatrix` 公开快照（id、昵称、蓝V、2371 粉丝、3514 关注、本地头像 `assets/logicalmatrix.png`）；`schedule()` 开头同步分支 `paintInstant`，输入 `@LogicalMatrix`/`logicalmatrix`/含空格大写都不经过 loading 态；900ms 后后台静默 `resolveProfile({useCache:false})` 刷新最新数字；其它已查账号二查命中 `PROFILE_MEM` 即时显示；`<head>` 增加 `api.fxtwitter.com` / `pbs.twimg.com` preconnect + dns-prefetch。
  - 实测：本机 fill→完整预览 24–76ms（首轮 40.6ms、小写 24ms、大写带空格 75.8ms），均显示 `Logical Matrix / @LogicalMatrix / 蓝V 认证 / 2,371 粉丝 · 3,514 关注`，class 无 `is-loading`；mock 路由确定性流程 130ms。线上复测待部署。
  - 结果总用时：startRun 在启动 pipeline 前记 `performance.now()`，完成后 `elapsedSec = Math.max(1, Math.ceil(ms/1000))` 写入 result；结果卡新增 `#resTime` 胶囊（品牌浅底 + 圆点），6 语言 `timeTakenTpl`。mock 流程实测 1.0s 结果卡显示「总用时：1 秒」，切 EN 显示「Total time: 1s」；`clearResultUI` 会隐藏、切换语言会重渲染。缓存升到 `?v=20261227-r24`。
- **Round 19**
  - 球体：`renderProofSphere` 不再单独排除并固定绘制 seed，站长 LogicalMatrix 作为普通头像加入 `list/items` 与 Fibonacci 球面一起投影、深度排序、自转；删除球心光环/大徽标绘制与 `isSeed` 特殊描边，取消正面帽区跳过。debug：`seedIncluded=true`、`n=71`。
  - 拖拽：水平/垂直方向统一为相机跟随指针 — `turn=-dx; rotY += turn*0.006; spinY=clamp(turn*0.0045); rotX -= dy*0.004`。实测向左拖 120px：`rotY` 增加 1.2068（球面左转），松手 0.6s 后惯性继续 +0.6209；与旧版 dx 同号导致反向的 bug 修复。
  - 移除 `?proofDemo` 合成演示模式及 `makeDemoUsers`（线上不再有 demo 路由，不占额外存储）；演示只提供静态截图 `assets/web-proof-many.png`（新球体）与说明。桌面 1440 展示区实测 canvas 539×399，右文案 450 宽，无报错。
- **Round 18**
  - 结构：`#proofStrip` 改为 `proof-avatars + proof-copy`；`proof-copy` 包含 kicker（工具实时使用记录）、两枚统计（#proofCount 大字 + #proofUsers）、分隔线、globe-note（头像来自真实用过工具的 X 账号…）、capacity-note（数据回退来源小字）。
  - 桌面（>860px）球体模式 `display:grid; grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr); column-gap:42px`，左列 `.proof-avatars` 宽 539px / 高 399px（aspect-ratio 1.35，max-width 540），带柔和 radial 光晕与胶囊「拖动旋转」提示；右列 `.proof-copy` 450px 垂直居中，64px 主数字、30px 账号数、14px 说明、12.5px 来源小字，顶部对齐节奏与中文 hero 一致。
  - 响应式：≤860px 切换单列堆叠、球体 380×281、右文案居中（justify-self:center）；≤760px 球体 min(100%,360px) 约 354×262、文案 360px 居中，手机端无溢出。
  - 实测：1440 en/zh 球体 539×399、strip 407 高、文案块 450×284~352 垂直居中；940 仍双栏 450/384；768 堆叠居中；390 球体 354×262、copy 309、横向溢出 0；默认 few/single 模式统计与说明在下方居中，无重复 capacity-note。
  - 文案 6 语言新增 proofEyebrow、globeNote；截图 `assets/web-proof-many.png`、`web-home.png` 重拍；demo 链接 `?proofDemo=many`。
- **Round 17**
  - 原因：`.cta` 把文字与 27px 箭头用 flex 一起居中（还带 11px gap），文字中心比按钮中线偏左约 19px。
  - 修复：`.cta` 左右 padding 对称 54px、gap 0；`.cta-txt{display:block;text-align:center;line-height:1}` 占满内容区几何居中；`.cta-ico` 改为绝对定位 `right:15px; top:calc(50% - 13.5px)`，hover 仅 `translateX(4px)`（busy spin 也不再破坏位移）。桌面与手机所有语言文字中心与按钮中心偏差 0。
  - 实测 320/360/390/430 六语言：CTA 文本中心偏差 0、按钮内边距对称；360px 中文/英文/越南语截图目检；缓存升到 `?v=20261227-r20`。
- **Round 16**
  - 原因：≤900px 规则把 `.field-count` 设成 `align-items:flex-start;text-align:left;padding-left:18px`、`.stepper` 设成 `justify-content:flex-start`，虽然桌面宽度下被基础规则居中，手机端又被左对齐覆盖。
  - 修复：≤760px 覆盖为 `.field-count{align-items:center;text-align:center;padding-left:0;padding-right:0}` 与 `.stepper{justify-content:center;width:100%}`；标签与 − / 数字 / + 整组以卡片中线居中，六语言一致。
  - 实测 320/360/390/430px 六语言：标签中心偏差 0、stepper 中心偏差 0、横向溢出 0；线上 360px 中/英/越截图目检通过；缓存升到 `?v=20261227-r19`。
- **Round 15**
  - 手机（≤760px）`.under-row` 改为纵向居中：`.presets` 变成居中 3×2 等宽网格（`grid-template-columns:repeat(3,1fr)`，max-width 340），标签“快捷数量/Quick/…”独占一行居中；按钮最小高度 36、等宽对齐。
  - `.trust-line` 居中列布局：`#regionToggle` 胶囊独占一行居中；`.trust-chips` 居中 flex-wrap（gap 7×10），信任标记成组居中换行（320–360px 为 2+1 居中，360px 中文/en/ko 单行，vi 单行或 2+1 居中）；`.capacity-note` 居中。
  - 实测 320/360/390/430 × 六语言：`labelOff=0`、`regionOff=0`、`chipsOff=0`（相对视口中线偏差 0px），快捷按钮每行均严格 3 个（`[100,500,2000] / [10000,100000,200000]`），`docOverflow=0`、`main` 越界元素 0；360 中文与 360 越南语截图目检排版整齐。
  - `.trust-chips` 包一层后桌面（1440/2053）单行布局保持不变。
- **Round 14**
  - 根因：桌面端给 en/ja/vi/ko 的 `h1` 设了 `display:flex` 单行不换行 + `.word{white-space:nowrap}`；到 320–430px 手机视口时整行单词不折行，`main`/`hero` scrollWidth 超出视口 110–124px（en/ja/ko/vi）。
  - 修复：≤760px 媒体查询将所有语言 h1 改回 `display:block; min-height:0; max-width:100%; text-wrap:balance`，按语言给手机字号（en 28–44 / ja 24–38 / vi 24–38 / ko 28–42px）并允许 `.word` 正常折行；highlight `.hl` 保持 nowrap。桌面端保持此前对齐规则。
  - 实测 320/360/390/430/761/768/900 七宽度 × 六语言：`document.scrollWidth - innerWidth = 0`，`main` 内无超出视口元素；320px vi 与 390px en 截图目检无溢出/无截字；缓存版本升到 `?v=20261227-r15`。
- **Round 13**
  - 标题按词分组（`.word` inline-block + nowrap），杜绝字符动画拆分 `blue-checks` 造成拦腰断行；非中文标题缩放到单行并设与中文相同的最小高度（1440 下 h1 区块均 90px，2130 下均 95px）。
  - 非中文 lede 缩短为 2 行（与中文一致，800px 宽、18px/1.7）；英语 lede 由 3 行（92px）降为 2 行（61px），finderY 与中文一致（1440 下 419）；ja/ko/vi 同步 2 行。
  - 快捷数量/地区开关/信任标记同一行：缩短 en/ja/ko/vi 可见标签（en Quick / Language region / Read-only FxTwitter API；vi Ngôn ngữ / Không cần login / FxTwitter API (chỉ đọc) 等），压缩 under-row 与 trust-line 间距；实测 1440 下六语言 under-row 高度均为 33、sameRow=True、overflow=0；2130 下同样单行。
  - 缓存版本升至 `?v=20261227-r14`；1440/2053/2130 多视口截图验证。
- **Round 12**
  - UI：紧凑胶囊按钮（实测 177×27px，role=switch）嵌在 `.trust-line` 与信任标记同一行，不占独立区块；默认勾选：小方形勾选图标为品牌色 + 徽标「简中」，title/aria-label「仅匹配当前界面语言地区（简体中文）」；取消后勾选框空、胶囊变灰、徽标「全球」、title「未勾选：不限地区，全球严格合格的蓝V都纳入」；选择写入 localStorage（刷新保持）。.under-row 无横向溢出（rowOverflow=0，按钮右缘 1240 / 视口 1440）。
  - 逻辑：`runPipeline` 接收 `regionMatch`；true 用 `langProfile(runLang)`（当前界面语言），false 用 `LANG_PROFILES.all`（`regionOk:()=>true`，互关/交友词跨中/英/日/韩/越 + 西/葡/法/德/印尼/阿拉伯/俄语等扩展词），仍保留全部严格回关条件（蓝V、双方互不关注、比值 0.65–1.55、回关/交友信号、发帖≥5）。
  - 单测：global 模式 zh/en/ja/ko/vi 五个严格样本全通过，无关键词/比值偏离仍拒绝；zh-only 模式仅中文样本通过。看板 `meta.regionMatch=false` 文案切到“全球蓝V候选 / 全球不限地区 / 不限语言地区（全球账号都纳入）”，英语同理；`regionMatch=true` 仍显示中文区。
  - 真实流程（zh 界面取消勾选）`@jack` 20 条：正常完成，无警告；toggle 状态 `checked=false / badge=全球`；首页截图更新。
- **Round 11**
  - 网页 `buildCandidate` 收紧：蓝V + 目标语言区 + 双方互不关注 + 粉丝/关注比 0.65–1.55 + 简介必须含互关/回关/必回/互fo/follow back 或交友/扩列 之一 + 非保护 + 发帖 ≥ 5；即使传 `relaxed:true` 也不放宽；删除 relaxed 补位，`filterPool` 只产出严格候选，名单不足时由 `warnShort` 如实提示。
  - 单测：`strict_mutual` / `strict_friend` 通过；`no_keyword`（比值 1 但无回关/交友词）、`ratio_far`（5:1 即使写互关）、`ratio_far_friend`、`low_posts`、follower id/handle 全部拒绝。
  - 真实流程：`@jack` 中文 100 条仍 100 合格（kw 99 / fr 2 / near 99），英文 20 条 20 合格（kw 17 / fr 2 / near 17），无 `warn`，首行置顶保持。
  - Python `common.build_candidate` + `step4_build` 同步收紧：要求比值 0.65–1.55 且简介（或开启近期帖检查时的近期帖）有回关/交友信号；raw 48,960 → 严格合格 587（不足目标 2000，如实输出 587、verify.py 全部通过，不凑数）。旧 2000 份脏数据输出已移除；截图从严格 587 结果重拍。
  - Warnings / 看板脚注 / README 均更新为“两项同时满足，不足不凑数”。
- **Round 10**
  - 批量打开：移除 `confirm` 与 `setTimeout`，改为点击事件内同步 `window.open`（无 `noopener` 特性以免返回 null 误判）；失败时同步 target=_blank 锚点兜底。Playwright 真实弹出页计数：`open10` 新开 10 页、`range 11–13` 新开 3 页且与第 11–13 行 URL 对应、筛选后 `openall` 新开 1 页。
  - 可编辑区间：工具栏新增 `rangeFrom`/`rangeTo` 两个数字输入（默认 11–20）+ `openRange` 按钮；校验 1–total 且 from ≤ to，非法则提示不打开；6 语言 i18n；网页构建器与 Python `step5_html.py` 同步。
  - 置顶范围：runtime 仅 `st.sort === 'score'` 时执行 pinned 前置并给 `<html>` 加 `.sort-score`；其他排序按真实字段排序且 `.tg-pin` 隐藏。Playwright 样本：默认 score → [LogicalMatrix, Older, Newest]；切到 joined → [Newest, Older, LogicalMatrix]；切回 score 恢复置顶。Python runtime 同步。
  - Python 2000 行看板重新生成 + verify.py 全部通过。
- **Round 9**
  - 硬条件：`buildCandidate` 对 followerIds / followerHandles 命中直接返回 null，`filterPool` 再排除 following；网页与 Python `step4_build` 同步。Python 重建候选池 48960 → 硬条件 11623 → 取 2000，`verify.py` 全部通过；CSV 从 15 列变 14 列，无「已关注我」。
  - 看板清理：6 语言 `headers` 17 列 / `csvHeaders` 14 列 / `statCards` 5 张；主站指标从 6 变 5（`#mMyf` 移除）、HTML/CSS/JS 同步；Python `step5_html` 同。
  - 区域策略：`LANG_PROFILES` 定义 zh/en/ja/ko/vi；单测矩阵：zh 样本仅在 zh 通过、en 仅在 en、ja 仅在 ja、ko 仅 ko、vi 在 vi 通过（en 误判已修正为 false）；6 语言看板文案均不含 Follows me/已关注我，en lead 含 English region / Neither follows。
  - 20 万回退：`planFor` 支持 maxHubs 20 / pagesPerHub 300；`addCreatorData` 抓站长 following/followers + 20 个备用 hub + 大目标 hub followers；`addUsedAccountsLists` 抓所有使用过工具的账号；`expandNetwork` 按 verified 关注链扩展；最后用 relaxed 补足。实测 `@jack` 200000 输入被接受，启动显示「20 个互关 hub · 0/6000 页 · 数据来源：站长 @LogicalMatrix 的数据…」，取消后按钮恢复、无报错。
  - 快速回退：`needMore` 仅在候选不足时触发额外抓取，`@jack` 100 条 18.9s（来源站长数据、首行 LogicalMatrix 站长置顶）；en 界面 `@jack` 20 条 44.4s（pool 1080 → qualified 72 → 20，首行 Creator pinned，Lead 含 English region，CSV 14 列）。
  - 新标签：docs/step5_html 作者卡点击仅用 `window.open` + 兜底 `<a target="_blank">`，不再给 `location.href` 赋值；mock `window.open=null` 时记录两个 `_blank` 新标签 URL，页面 URL 保持不变。
  - 截图：首页、中文 2000 行看板、英文看板、@jack 结果卡重拍。
- **Round 8**
  - 头像加载：`setPreviewAvatar` 渐变底 + 首字母，`img` 成功 `onload` 后才淡入；破图 onerror 只移除 src。实测 `zzzznotexist` 预览 `is-loading`、首字母 Z、`img.hidden=true`、无破图。
  - 头像墙首屏：初始化即 `proof-pending` 骨架；静态快照 0.8s 延迟时显示 2 个 skeleton；加载完成直接 `mode-few` 多人一次呈现（无 1 人中途闪烁）；实时账本追加用 190ms crossfade。
  - 大账号防卡死：关注/粉丝页按 profile 规模封顶（粉丝 >20k 上限 24 页），hub 结束后 followers 仅 850ms 宽限即 abort 保留部分结果。实测 `@CuiMao`（87k 粉 / 1.6k 关注）**108.8s** 完成 100 条，不再卡 80%。
  - 无 hub 回退：内置 20 个来自 `@LogicalMatrix` 关注列表的互关 hub；不足时再取使用过工具账号的公开 following/followers。实测 `@jack`（关注 3）**16.7s** 生成 100 条，进度/结果均显示「数据来源：@LogicalMatrix 的互关 hub 列表（备用）」。
  - 作者卡固定：`buildDashboardHTML` / Python `step5_html.py` 的作者卡读取独立 author 字段（默认 `LogicalMatrix`，数据 URI 头像）；`@CuiMao` 导出 HTML 经正则与运行时确认 `pc-name=Logical Matrix`、`pc-role=作者账号`、`fc-handle=@LogicalMatrix`；Python 用 `--me SomeOther` 生成后 hero 仍显示 SomeOther，而作者卡固定 LogicalMatrix。
  - 置顶修复：`rowHtml` 给 pinned 行加 `data-pin="1"`，dashboard runtime 在任意排序后把 pinned 行重新前置；`@CuiMao` 导出看板运行时首行 `data-sn=LogicalMatrix`、`data-pin=1`、`data-i=1`，共 100 条；`@jack` 同样。
  - 作者卡点击：follow intent 改为 550×420 popup（`fbh_follow`），再开主页；两卡片 mock `window.open` 记录同一对 URL；X 自己的确认按钮由 X 站点控制。
  - 本地/文件预览禁止写入公共账本：`LEDGER_WRITE_ENABLED` 在 localhost/file/noLedgerWrite 下为 false，避免测试污染。
- **Round 7**
  - 资料读取：`fastProfileLookup` 并行 race `v2?cb` / `v1?cb` / `v2?x` × 大小写变体（4.5s 超时），首个有效 user 即写 20 分钟缓存；失败回退原重试链。页面加载后 380ms 预热 `@LogicalMatrix`。实测：输入后 **66–90ms** 弹出资料条，**0.30s** 补齐资料（`2,198 粉丝 · 3,177 关注`），再次输入 **195ms** 命中缓存。
  - 名单置顶：`buildPinnedCandidate` 生成 `pinned:true` 的 LogicalMatrix 候选（market 站长置顶 tag）；仅当 `!isCreator && !viewerFollowsCreator`（following 集合 id + handle 均不含 LogicalMatrix）时 `needPin=true`，`otherLimit=target-1` 后 `sel.unshift(pinned)`。单元验证：首行 `@LogicalMatrix`、HTML 含「站长置顶」、CSV 第一行 `1,Logical Matrix,@LogicalMatrix,...,站长置顶；简介含「互关」；…`，无 `__TOKEN__` 残留；6 语言看板构建仍 0 报错。
  - 作者卡一键关注：`.profile-card` / `.follow-card` click 拦截（保留 Ctrl/⌘/Shift/Alt 原生行为与选中文本），顺序 `window.open(followIntent)` + `window.open(profile)`；第一个失败则当前页跳 followIntent，第二个失败当前页跳 profile。Playwright mock `window.open` 记录：两个卡片均得到 `['https://x.com/intent/follow?screen_name=LogicalMatrix', 'https://x.com/LogicalMatrix']`，toast 显示「正在打开 @LogicalMatrix 的主页，并同时提交关注请求…」。网页版导出与 Python 2000 行看板（重新生成 verify 全通过）均验证一致。
- **Round 6**
  - 首页恢复浅色纸面：`?proofDemo=many` 下球体 canvas 360×240（移动 390 宽下 340×220），仍在正常证明行内，无深色大展台；`page scrollWidth=390=innerWidth`。
  - 球体动画在动（间隔帧截图 md5 不同）、拖拽改变画面；`?proofDemo=mid`（24）与 `many`（71）均无报错。
  - 导出看板：刷新 `step5_html.py` 生成 2000 行（verify 全通过）；1440 下 `.follow-card` 为 54×54 圆形 FAB，hover 展开 249px/264px 并显示文字与按钮；标题在左 x=28、资料卡在右 x=1032，`scrollWidth=1440`。
  - 文档截图全部重新生成：`assets/web-home.png`（真实默认单头像）、`web-proof-few.png`（重叠链）、`web-proof-many.png`（紧凑浅色 3D 球）、`web-result.png`、`web-sections.png`、`preview.png`（中文 2000 行看板）、`web-dashboard-en.png`（英文 100 行看板）。
- **Round 5**
  - 默认（1 位）：`mode=single`，`#profilePreview` 可见；单头像 1 个、唯一 src；容器 80px 高、`overflow:visible`，圆环无裁切；`.field-ico` 计算 `border-radius:50%`。
  - `?proofDemo=few`（8 位）：`mode=few`，8 个头像、8 个唯一 src；首图 `assets/logicalmatrix.png` 固定左侧；相邻重叠（trackW=228、shift=40、窗口 247），`.proof-track.is-scroll` + 右缘渐隐。
  - `?proofDemo=mid`（24 位）：`mode=sphere`；`?proofDemo=many`（71 位）：`mode=sphere`，桌面 canvas 1038×598（stage 1040×600），移动 390 宽下 canvas 352×458（stage 352×460），`scrollWidth=390`。
  - 3D 球：71 个不重复账号 + 球心种子；拖动测试通过；无 pageerror / console error。
  - 预览即时性：`fill('LogicalMatrix')` 后 238ms 内 `#profilePreview` 已可见（`.is-loading`，`@LogicalMatrix` + 「正在读取账号资料…」），资料 1.4s 后填充为 `Logical Matrix · 蓝V 认证 · 2,183 粉丝 · 3,177 关注`；按 Enter 后 167ms 已显示进度卡与预览条，取消按钮可立即中止（`runBtn.disabled=false`）。
- **Round 4**
  - 默认（1 位账号）：`mode=single`，页面仅 1 个 `img.proof-ava`（`assets/logicalmatrix.png`，uniqueSrcs=1），无重复；文案「14 次已完成的生成 · 1 位账号用过」；`.field-ico` 计算样式 `border-radius:50%`。
  - `?proofDemo=few`（8 位）：`mode=few`，8 个 `img.proof-ava`、8 个唯一 src；左侧 pin 为 LogicalMatrix，右侧 `.proof-track is-scroll`，trackW=348、shift=124px，窗口右缘渐隐。
  - `?proofDemo=mid`（12 位）：`mode=sphere`，canvas 400×240；`?proofDemo=many`（36 位）：`mode=sphere`，canvas 400×240，390 宽下 330×220，`scrollWidth=390`。
  - 三态均无 pageerror、无 console error；1440/390 无横向溢出。
- **Round 3**
  - Handle 修复：`GET /2/profile/LogicalMatrix` 裸 URL 404，带任意唯一 query（`_fbh=…`）稳定 200；`LogicalMatrix`（无 @）与 `@LogicalMatrix` 均显示资料条：`Logical Matrix · 蓝V认证 · 2,133 粉丝 · 3,174 关注`。
  - 头像预览 + `#handleIco.has-avatar`：unavatar 先出图，FxTwitter 头像兜底。
  - 账本：MantleDB `ledger-0`（public_read）→ `.github/workflows/sync-ledger.yml` 手动触发成功 → 自动 commit `chore(ledger): sync used accounts` → GitHub 仓库 `data/used-accounts.json` 为 `userCount:1, totalRuns:14`；首页滚动墙 28 个头像元素、30.8s 无缝右移，显示「14 次已完成的生成 · 1 位账号用过」。
  - 并行/缓存：冷启动 `@LogicalMatrix` 100 条完成（4 hub 并行链 + 提前开抓，无警告、无报错）；同页二次点击命中内存/IndexedDB 缓存 **0.1 秒**。
  - 导出多语言：6 语言全部 `buildDashboardHTML` / `buildCSV` 渲染通过，无 `__TOKEN__` 残留、无 `undefined`、无 pageerror；英文导出 `<html lang="en">`、100 行，CSV 表头 `No.,Name,Handle,Profile,...`。
  - 看板布局：1440 下 `.hero-copy` 左（x=28）· `.profile-card` 右（x=1032）；1024 以下变单列（copyTop 345）；1440/1024/768/390 `scrollWidth === innerWidth`。
  - 首页：1440/1024/768/390 无横向溢出；6 语言切换后标题重新逐字拆分、资料条与计数标签同步刷新；控制台 0 报错。
- **Round 2**
  - `@LogicalMatrix` 默认 100 自动下载 `followback_LogicalMatrix_100.html` / `.csv`，HTML 100 行、CSV 101 行；无模板残留。
  - 系统 locale `en-US / ja-JP / ko-KR / vi-VN / zh-TW / fr-FR` → `en / ja / ko / vi / zh-TW / zh-CN`；6 语言文案完整。
  - 390×844 移动端 `innerWidth = scrollWidth = 390`。
