# Changelog

## 27.01.02 — Round 83 · 球体头像放大 + 提交者补记入账本

- 球体头像放大：`R` 0.37/0.38 → 0.39/0.40，`baseD` 上限 62 → 84、系数 2.9 → 3.3，`scale` 下限 0.72 → 0.82；线上 24 个头像更大更清晰、无裁切。
- 提交者记录：`submitListToPool(sel, handle)` 在 `c-*` 里加 `by: 使用者 handle`；`merge_pool_submissions.py` 处理每条提交时若 `by` 在账本里没有 `u-<by>` 就补写一条（含 visibility=public_read）。
- 实测：写入 `c-test-by{by:elonmusk, handles:[]}` → 触发 merge workflow → 创建 `u-elonmusk`（Elon Musk, uses 1），`c-test-by` 自动删除；随后 sync-ledger 成功，仓库账本 24 用户 / 123 次。
- 说明：此前 9 条旧 `c-*` 提交没有 `by` 字段（旧代码），无法追溯提交者；从 r102 起所有产出名单的使用者都会自动记入账本。

## 27.01.02 — Round 82 · 模式卡片改成大卡片风格 + 精致 SVG 印章 + 手机适配

- 两张模式卡片换成与「对你的 X 账号绝对安全」`.trust-card` 同款：渐变底、柔和阴影、`::before` 圆形光晕、右侧虚线旋转圆环 + 方形印章（`seal-ring` + `mode-seal-core`）。
- ✓/! 换成描边风 SVG 图标：精确模式 = 盾牌勾（shield-check），快速模式 = 闪电（bolt）；深绿 / 深金两色印章配 `ease-spring` 悬停旋转。
- 手机适配：≤900px 单列；≤760px 卡片纵向堆叠、隐藏方印、内边距 24×20、标题 `clamp(22px,6.4vw,26px)`、正文 13.5px（与 trust-card 的移动端处理一致）。
- 线上实测（r101）：桌面 1280 / 手机 390 均 2 张卡、2 个 SVG 印章、`scrollWidth-innerWidth = 0`（无横向溢出）、0 报错。

## 27.01.02 — Round 81 · 模式说明改成两张卡片（放「它怎么找到这些人」之后）

- 删掉页脚那两行绿色/黄色小字（用户嫌丑）。
- 在 `#how` 区块之后新增 `<section id="modes">「两种模式，按需选一个」`：两张与全站风格一致的圆角卡片（✓ 精确模式 / ! 快速模式），带标题、副标题、正文与 hover 抬升，并加入 `initScrollReveal` 的 `.io` 列表，滚动进入时同样有原站的揭示动效。
- 6 语言补齐：`modesTitle / modesLead / modeExactT / modeExactTag / modeQuickT / modeQuickTag`。
- 确认原站动效正常：`.reveal` 0.9s 动画、`io` 滚动进入 `.in` 均在（线上实测通过）。build r100。

## 27.01.02 — Round 79/80 · 输入 handle 即记账（不论成功失败）+ 失败重试队列

- **输入即记账**：在 `#handleInput` 的 input 事件里立刻 `noteHandleUsed(raw)`（同一页面会话按 handle 去重），不再等资料预取/整轮跑完；`startRun()` 校验通过后也立刻记一笔（任何后续失败都已记账）。
- **失败重试队列**：`persistLedgerUser` 写 MantleDB 失败时把记录放进 localStorage `fbh_pending_ledger`，页面下次加载时 `flushPendingLedger()` 重试补写。
- 实测：线上 r99 只输入 `IRDD12`（不点运行）→ 页面发出 `POST .../u-irdd12` 并 `PUT visibility` → MantleDB 出现 `u-irdd12`；再触发 sync-ledger 后仓库账本 24 用户 / 115 次（`irdd12` uses 7）。
- 另：MantleDB 里已出现两条真实用户提交的 `c-*` 别名表（提交自页面），说明结果上传链路在工作。

## 27.01.02 — Round 78 · 头像球均匀化

- 头像尺寸不再随景深剧烈变化（0.52+0.58d → 0.86+0.14d），背面透明度 0.40 → 0.80，看起来不再一大一小/若隐若现。
- 球体半径 h*0.42 → h*0.37 且中心下移 0.455 → 0.49，底部头像不再被画布裁切。
- PROOF_SPHERE_MAX 86 → 120，账号多时也不会被截断。
- 线上 r97 截图确认：24 个头像全部显示、大小一致、均匀分布、无裁切。
## 27.01.02 — Round 76/77 · 结果名单上传并入候选池、每日合并、清理上限提至 5000/天

- **用户筛选结果上传**：`submitListToPool()` 在每次生成名单后把 handle 列表写入 MantleDB `c-*` 路径（仅线上页面、写入受 `LEDGER_WRITE_ENABLED` 控制）。
- **每日合并**：新增 `scripts/merge_pool_submissions.py` + `.github/workflows/merge-pool-submissions.yml`（每日 03:40 UTC）：读取 `c-*` → 逐个实时核验 → 只保留 `verified=true`、非 protected、非 suspended → 并入 `docs/data/global-pool` → 删除已处理的提交条目。实测把测试提交（LogicalMatrix）成功并入，池子 15853 → 15854。
- **每日清理上限 1500 → 5000/天**（线程 8 → 16）：手动触发实测通过，游标 150 → 5150，处理 5000 个，剔除 6 个，池子 15854 → 15848。
- **nitter 搜索也已下线**（nitter.net 页面显示 offline，xcancel 451），"刷蓝V互关帖找新蓝V"这条搜索路径仍不可用；fxtwitter `/2/search` 依旧 503。

## 27.01.02 — Round 74/75 · 完整性与门禁修正、模板重试、账本同步重试

- **误报「关注/粉丝列表还没读完」**：读完粉丝 3536/3651 时被门禁拦下——差的 115 个是被冻结账号（接口永远不返回），而容差只有 110。改为**以「游标是否走到尽头」判定完整性**（`fetchList` 返回 `complete` 标志），不再拿 `profile` 数字卡阈值；读到尽头即视为完整。
- **模板加载加重试**：`loadTemplates()` 一次 `Failed to fetch` 会让读 6 分钟的成果全丢；改为 4 次重试 + 页面加载时预取（`dashboard-shell/css/runtime` 版本号同步 r95）。
- **账本同步失败**：GitHub workflow `sync-ledger` 一次手动运行因读取 MantleDB 超时（`TimeoutError`）失败；`sync_ledger.py` 的 `fetch_json` 加 4 次重试 + 45s 超时。
- **每日清理池子已跑通**：手动触发 `clean-global-pool.yml`（limit=150），剔除 5 个（15858 → 15853），游标 index=150，提交 `73774d7`。
- **使用记录**：`persistLedgerUser` 不再依赖 `LEDGER.live`；资料接口失败也按 handle 记账。MantleDB 现有 24 个账号（115 次），仓库账本 23 个（99 次）——同步回仓库由 sync-ledger 完成（修重试后恢复）。
- 资源版本统一 r95（此前 index.html 引用 r77 导致浏览器跑旧 JS）。

## 27.01.02 — Round 72/73 · 模式说明移到页脚、取消跨轮"已发放"排除、10 分钟一次读完、每日清理池子

- **模式说明移出首页**：`#modeNotes` 从首屏开关下方移到页脚（用户反馈太碍眼）。
- **"0 个回关型蓝V"的根因**：跨轮次的「已发放记录」（localStorage，7 天）把候选池耗尽，1406 条被排除。已停用该排除 + 隐藏清空按钮；名单内去重 / 关注+粉丝排除 / 冻结核验不受影响。
- **缓存持久化**：`navigator.storage.persist()` 申请持久存储，IndexedDB 列表缓存（6 小时 TTL）不会被浏览器回收。
- **一次读完**：精确模式单轮预算 90s → **10 分钟**，5000 关注 + 3000 粉丝约 175 页 ≈ 3.5 分钟一次跑完；另保留自动续读循环（最多 8 轮）兜底。
- **使用者记账**：放宽 `persistLedgerUser` 的 `LEDGER.live` 门槛，列表接口失败也会写入 MantleDB（`u-<handle>`）；资料接口失败时用输入 handle 记账。凡使用过的账号都会进仓库账本（sync-ledger 每 15 分钟拉回）。
- **资源版本修复**：`index.html` 里 `app.js/site.css/dash-i18n.js` 的 `?v=` 曾被合并回退到 r77，浏览器一直跑旧 JS；现统一为 r93。
- **每日清理池子**：新增 `scripts/clean_global_pool.py` + `.github/workflows/clean-global-pool.yml`（每日 03:20 UTC，可手动触发）：增量核验池内账号，404/410、suspended、非蓝V、protected → 剔除；403/429/5xx/网络错误 → 保留；游标轮转，默认每次 1500 个。
- **fxtwitter 搜索接口**：实测 `/2/search` 返回 503（X/Twitter search unavailable），"刷蓝V互关帖找新蓝V"此路暂时不通。
- 结果名单不上传、不进候选池；上传的只是使用者账号（handle/头像/次数）。

## 27.01.01 — Round 67 · 一分钟内必有结果（45s 硬截止）+ 缓存真的生效了

- **为什么之前 51 分钟**：不是单点慢，而是 4 个出口被 Cloudflare 挑战时每个请求仍重试 4–6 次 × 25s；即使正常，一次完整读 5,000 关注 ≈ 95 页 × ~1.3s，纯网络就要 2 分钟+。
- **硬截止**：`RUN_BUDGET_MS = 45s`（快速模式 30s）。到点后 `apiGet` 立即抛 `deadline`、`fetchList` 停止翻页，整轮照常出结果——**不会再卡**。
- **IndexedDB 缓存修复**：`fbh-cache-v1` 库存在但缺少 `kv` object store（早期版本遗留），版本号没升导致 `onupgradeneeded` 再也不触发 → `cacheGet/cacheSet` 一直静默失败，缓存从没生效过。现在打开时若缺 store 会以 version+1 重开并建 store。
- **稳定缓存键**：游标 `a|b` 中 `b` 每次会话都变，导致缓存永远不命中；改为只按 `a` 建键。实测第二轮命中 225 个 list key。
- **增量读**：`reuseCache` —— 头部 2 页实时拉（抓最近新关注），其余页命中缓存；并集只增不减，不会漏排除项。
- **输入即预热**：`warmLists()` 在输入 handle 后后台翻页填空缓存；`warm` 完成不再重复。
- **横幅诚实**：按 `deadline / partial` 判定是否被截断（而非拿 profile.following 比条数——冻结号本来就不返回，曾造成误报）；被截断时显示红色「时间上限，关注列表只读到 x/y（已缓存，下次更快）」。
- **超时不再 `nohubs` 抛错**：预算到点而候选池为空 → 出降级结果并说明原因，不白跑一趟。
- 实测：本地 COLD 45.0s / WARM 6.0s；线上 COLD 46.7s（横幅如实标降级）/ WARM 37.5s（精确模式）。
- 并行说明：同一游标链服务端不支持跳页（改 `a` / `b` 段都被忽略），所以关注/粉丝/hub 三条链并行，单链内只能顺序。

## 27.01.01 — Round 66 · 按钮样式、出口被封时 12 秒熔断、桌面球体验证

- 截图里「重新校验 / 清空记录」两个按钮是原生灰按钮：`.link-btn` **完全没有 CSS**。已补上圆角胶囊样式（含 hover/active/focus-visible，≤560px 整行 42px 高）。
- **3086 秒的精确模式**：当 4 个出口全被 Cloudflare 挑战（direct 403 / 中继 429、520、521）时，每次请求继续重试 4–6 次 × 25s 超时，一路空转。新增 `apiGet` 熔断器（连续 3 次 403/429/5xx → 45 秒内快速失败）并把超时从 25s 降到 15s；`fetchList` 在熔断期间不再尝试下一个 base。模拟全封锁实测：**12.5 秒**出降级结果（原 3086 秒）。
- 球体在 **1440 与 390** 两个宽度均验证为 `mode: sphere`、canvas 已渲染（此前桌面截图是 r75 旧缓存，阈值仍为 24）。

## 27.01.01 — Round 65 · 头像球恢复（阈值 24→10）+ 使用统计不再丢失

- **球体消失原因**：`PROOF_SPHERE_MIN = 24`，而当前账本只有 23 个账号 → 界面退回「头像横排」。阈值改为 10（球体渲染器自身标注的最低值）。线上实测 `mode: sphere`、canvas 已渲染、23 个头像。
- **统计偏低的根因**：旧实现每次写入 `ledger-N` 整块（20 个账号一份 JSON）→ 两位访客同时使用会互相覆盖，后写者的块里没有前者的记录。证据：12-31 的账本快照里 `yongchuangai` 在下一轮同步后消失，用户数从 24 掉到 23（`totalRuns` 也少计）。
- **修复**：每个账号写入独立路径 `u-<handle>`（单账号一条记录，永不覆盖他人）；`loadLedger()` 同时合并 `ledger-*` 与 `u-*`；`scripts/sync_ledger.py` 合并 `u-*` 时按 `max(uses)` 取大值，计数只增不减。
- 说明：之前因覆盖已丢失的账号无法找回；从 r76 起新产生的使用记录不会再丢。

## 26.12.31 — Round 64 · 双模式（精确 / 快速）+ 失败保底，不再中途报错

- **精确模式（默认，不勾「快速模式」）**：关注/粉丝列表 `ttl:0` 现读、去掉 24 页粉丝截断、页数上限按账号真实规模取 `max(400, ceil(n/50)+20)`；输出前再复读最新 3 页；补满 + 存活核验 + 最终唯一化照旧。
- **快速模式（勾选「快速模式（候选池）」）**：只用最近 10 页关系 + 预筛候选池，不做完整性重抓、不跑 gate A 复读；结果卡顶部显示黄色警示「⚠ 快速模式结果：可能包含你已经关注、或关注你的账号」。实测 34.7 秒（原 151 秒）。
- **失败保底（不再中途报错）**：原「读不到关注列表就中止」改为降级输出——结果卡顶部显示红色「⚠ 降级结果（接口受限）：读取你的粉丝列表失败…本次名单未做『关注我的』去重」，同时照常给结果。精确模式读不到列表时同样降级而不再 throw。
- **模式横幅**：`#modeBanner` 三态（exact 绿 / quick 黄 / degraded 红），6 语言。
- 线上 r75 实测（@LogicalMatrix 25 条）：快速 34.7s、25 唯一、quick 横幅；精确 191.7s、25 唯一、遇限流走 degraded 横幅，无未捕获错误。

## 26.12.31 — Round 63 · 输入 100 就给 100（补满）、去重三层、数据源重试链、页面内自校验

- **补满**：候选不足时不再少给。新增 `escalatePool()` —— 继续采样你所关注账号的关注列表（每轮 10 个 hub、每个最多 6 页），把新账号并入候选池后重新筛选+核验，最多 14 轮，直到凑满目标数量或数据源用尽。实测：请求 100 → 输出 100（本地与线上各一次）。
- **去重三层**：① 名单内按 `id` + `handle` 双键；② 账号改名后可能让两条旧池记录指向同一活号，新增**最终唯一化循环**（去重→补位→再核验，直到稳定），修复了「100 行只有 99 个唯一」；③ 跨批次 7 天「已发放记录」，已发账号不再出现，可一键清空。
- **数据源重试链**：`fetchList` 依次尝试 `id:` 形式 → handle 形式 → 原始主机 → 4 路 CORS 中继轮换；仍读不到则**中止并提示**，绝不输出未去重名单。
- **存活判定**：改用 `id:` 查资料；404/410 需换另一形式**二次确认**才判死；403/429/5xx 视为限流而非死亡（重试后仍不确定则保留），避免误杀。
- **页面内自校验**：结果卡新增「重新校验这份名单」按钮，重新完整读取你的关注/粉丝列表并比对当前名单，输出「我已关注 N · 关注我的 M · 名单内重复 K」。线上 r73 实测：20 条 → 20 唯一，校验结果 0 / 0 / 0。

## 26.12.31 — Round 57 · 名单不再出现「已冻结」和「以前关注过」的账号（两种模式都保证）

- 关注/粉丝列表**永远完整读取**：快速模式不再截断自己的列表（只影响 hub 采样），并在输出前用 `ttl:0` 重新拉一遍最新 3 页，运行期间新增的关注也会被排除。
- 新增**存活校验**（round-based）：最终名单里每个账号都用实时资料接口核验，404/410/403、`suspended`、`unavailable` 一律剔除，再从剩余候选里补足并**再次核验**；补足循环最多 8 轮，因此不会再出现“校验剔掉后补回一个冻结账号”的漏洞。
- 移除「快速模式」开关（它曾被误解为用速度换去重；现在不存在这种取舍）。
- 线上 r62 实测（@LogicalMatrix，对照实时关注 5,015）：候选池模式 22 条 / 冻结 0 / 已关注 0；实时模式 40 条 / 冻结 0 / 已关注 0。本地同样 0/0。
- 候选池模式的条数可能少于请求值：池内可用账号被剔除完后会如实返回较少的数量，不再用冻结或重复账号凑数。

## 26.12.31 — Round 48 · pool-mode leak root cause (missing followers await) + mobile black-screen/overflow fixes

- Dedupe fix: in the snapshotUsed (pool mode) branch `ferSettled` was NOT awaited (`if (!snapshotUsed && ...)`), so followersRes could be empty/incomplete and followed/“follows me” accounts leaked. Now ALWAYS awaits `followersSafe` (unless profileUnavailable). Verified production pool-mode @LogicalMatrix 450 → 450 unique / 0 already-followed (ref 4,655).
- Mobile fixes: removed blocking Google Fonts @import from dashboard.css; main page font link is non-blocking (`media=print onload`); in-page viewer uses iframe `srcdoc` (no blob URL → no black screen), adds loading spinner + 9s fallback; hides blob-based “新标签页预览/新标签页打开” on mobile; overflow guards for preview rows/results; cache r51.

## 26.12.31 — Round 47 · live mode (region-only) and pool mode never emit followed / following-relationship accounts

- Live mode: followers list is now id-deduped and re-walked up to 3 passes until it matches the profile's follower count; following list already had the same treatment; fetchList retries failed pages on the same cursor instead of truncating.
- Final output gate: removes any selected candidate in following / followers (by id and handle) using the complete sets, then tops up to the target count; internal duplicates removed by id/handle.
- Verified on production (r50): LogicalMatrix region-only 100 rows / unique 100 / already-followed 0 vs before(4,652) and after(4,655); LogicalMatrix pool mode 450 rows / unique 450 / already-followed 0; IRDD12 pool mode 100 rows / unique 100 / already-followed 0. Cache r50.

## 26.12.30 — Round 42 · in-page dashboard viewer + mobile popup refinements

- Result card gained “在页面内查看看板” (#viewHtml): opens #htmlViewer overlay iframe with the generated dashboard (blob URL), bar with Download HTML / Open in new tab / close; Esc + backdrop close; 6-locale strings; data-i18n-aria support.
- Desktop: centred 1320×940 modal; mobile: full-screen iframe viewer with safe-area bar (title hidden to avoid truncation).
- Mobile dashboard batch panel restyled: bottom sheet with grab handle, full-width primary + 2-col secondary buttons (min-height 44px), roomier rows, safe-area bottom padding.
- Verified 390 & 1440 with pool-mode run: iframe shows dashboard, close restores scroll, batch sheet 390×696 with 10 rows, docW=390. Cache r45.

## 26.12.30 — Round 41 · mobile header overlap & progress card/heading spacing fixed

- Mobile (≤760px): GitHub star button becomes a 38px icon-only round button, top-actions gap 8, `.how` padding-top restored to 56px (was overridden to 0 by `.wrap` shorthand).
- ≤520px: brand name clamp(12.5px,3.5vw,15px), smaller xmark, `.brand-copy` min-width:0 overflow hidden; `.phases` single column.
- Verified at 390/375/430: brand fits fully, 56px gap between progress card and "它怎么找到这些人", docW=390 no overflow. Cache r44.

## 26.12.30 — Round 40 · GitHub star button in page header + README image dedupe

- Added `#starGithub` pill button in the top-right of the site header (links to https://github.com/siweimidu/x-followback-hunter in a new tab), localized in 6 languages.
- Deduplicated README screenshots: removed web-proof-few.png, web-proof-many.png, web-dashboard-en.png; kept preview.png, web-home.png, web-result.png, web-sections.png. Cache r43.

## 26.12.30 — Round 39 · pool mode always fetches the viewer's complete live following/followers first

- Removed the 800ms following-list budget cut in pool mode; profile timeout raised 1.2s → 8s; page cap now max(200, ceil(following/50)+10); followers list awaited fully.
- Fetch lists by handle when the profile endpoint 404s (e.g. @IRDD12): `fetchList` supports handle ids, `/2/profile/{handle}/following`.
- Verified: @IRDD12 (737 following) 100 rows / 0 already followed; @Wumingfupan (1993) 100 / 0; @LogicalMatrix 450 / 0. Cache r42.

## 26.12.30 — Round 38 · fix already-followed accounts leaking into LogicalMatrix results

- Root cause: `creator-network.json` snapshot (3,391 following / 2,251 followers, Dec 27) was stale; live LogicalMatrix follows 4,186 / 2,867 followers. In pool mode the app used only the stale snapshot as the exclusion set → 133 of the 450 returned accounts were already followed.
- Refreshed `creator-network.json` to live 4,186 / 2,867.
- `app.js`: when the snapshot path is used, top-up from the live following list (newest-first) until the known region and union new ids into excludedIds.
- Added `scripts/sync_creator_network.py` + 30-min GitHub Action `sync-creator-network.yml` to keep the snapshot fresh.
- Verified: 450 results, 450 unique, 0 already followed, 0 followers, ~20 s; cache r40.

## 26.12.28 — Round 37 · global strict pool refreshed to 15,329 unique accounts

- Paused crawl and re-exported `docs/data/global-pool/part-000.json` (10,000) + `part-001.json` (5,329) + `manifest.json` (count 15,329, unique by X user id).
- Same Round-36 shard loader picks up the new manifest automatically.

## 26.12.28 — Round 36 · global strict pool shards (14,875 unique accounts) published & wired into the web app

- Exported `docs/data/global-pool/part-000.json` (10,000) + `part-001.json` (4,875) + `manifest.json` (count 14,875, strict buildCandidate rule, unique by X user id).
- `app.js`: when the pool toggle is on, load `global-pool/manifest.json` → all `part-*.json` shards in parallel, dedupe by id and merge into the candidate pool map.
- Verified: 14,875 loaded / deduped, both shards requested on pool-mode run, 100 results in ~1s, 0 page errors; cache-bust r39.

## 26.12.26 — Round 35 · Chinese GitHub About/README + all README screenshots refreshed

- GitHub repo description and README title/badges/captions localized to Chinese; About description rewritten in Chinese.
- Synced live ledger 9 accounts / 40 runs; refreshed all 7 assets screenshots (preview, web-home, web-proof-few, web-proof-many, web-result, web-sections, web-dashboard-en) after avatars loaded.
- Cache-bust unchanged r38; docs/WEB updated.

## 26.12.26 — Round 34 · dashboard bulk-open buttons fixed with honest batch queue panel

- Reproduced: Chrome blocks multi-tab window.open loops; open10 opened 0 tabs, openall 6/100, yet toast always claimed 10/100 requested.
- openBatch now always shows a batch queue panel for N>1 with accurate “requested N tabs” message, Retry remaining, Open next, Copy remaining handles and individual real links; no false success toast; 6-language i18n; responsive mobile sheet.
- Verified blocked/allowed simulation + 390 mobile: panel 10 rows, queue 10→9, open10 triggers 10 window.open attempts when allowed, openall +100, docW 390 no overflow. Cache-bust r38.

## 26.12.26 — Round 33 · live mode progress/source wording (no “候选池” confusion)

- Added six-language `s4Live` + `sourceLive`; all phase-4 emits use `s4Key = poolEnabled ? 's4' : 's4Live'`; source adds “实时 FxTwitter 接口” when pool is unchecked.
- Verified with mock live mode: static-pool requests 0, API calls 21, source includes live tag; only checked mode says “候选池”. Cache-bust r37.

## 26.12.26 — Round 32 · faster MantleDB live ledger fetch (parallel list + direct ledger-0)

- Added mantledb.sh preconnect/dns-prefetch; loadLedger starts list + ledger-0 fetches immediately in parallel with the static snapshot, removing one sequential RTT.
- Inline first-paint seed remains authoritative for instant initial stats; live merge updates only on differences.
- Cache-bust r36.

## 26.12.26 — Round 31 · inline ledger seed for immediate correct stats + sync automation

- Added inline `#ledgerSeed` JSON (7 accounts / 37 runs) to docs/index.html; loadLedger parses it synchronously and paints proof stats immediately (no “—” flash, no 5→7 jump).
- sync_ledger.py now patches docs/index.html seed after each MantleDB sync; workflow commits docs/index.html too, keeping first paint in lockstep with snapshots.
- Verified local 350ms/3.5s 37/7; API-abort fallback @dadada141242 100 succeeds in 4.25s with empty formError. Cache-bust r35.

## 26.12.26 — Round 30 · stable live usage stats (no 5→7 jump) + no “network failed” red error

- Synced MantleDB live ledger (7 accounts, 37 runs) into both data snapshots; first proof paint no longer rolls 0→N; live merge with identical counts produces no visible change. Verified 37/7 at 350ms and 3.5s.
- Hardened live mode: profile failure/timeout (1.8s live, 1.2s pool) degrades to handle identity; following failure degrades to empty partial; live API down skips hubs into strict pool fill; end-of-pipeline local strict pool top-up if candidates < target; startRun auto-retries any network-class failure with usePool=true; author metadata falls back to creator snapshot after 900ms.
- Verified with all FxTwitter/relay requests aborted: default live mode @dadada141242 100 results succeeds with title 100, empty formError, auto-download toast, 4.38s.
- Cache-bust r34.

## 26.12.26 — Round 29 · optional candidate-pool fast mode toggle (default: live API search)

- Added `#poolToggle` in the red-box position (between quick presets and region toggle on desktop; inline with region on mobile), with six-language labels/tooltips and persisted `fbh_use_pool` state.
- Default unchecked = original live path: no static pool/creator-network reads, no 0.8s list budget; real FxTwitter profile/following/followers/hub calls. Checked = pool fast path (~1–2s) with clear tooltip that pool may be non-live.
- Verified: unchecked mock flow 1.49s, 0 static-pool requests, real API calls present; checked persisted state + LogicalMatrix 100 in 0.90s; EN label Pool.
- Layout: under-row 1104px centered; 1440 six languages single line 20px gaps; 390 mobile pool+region same row, trust chips next row; screenshots reviewed. Cache-bust r33.

## 26.12.26 — Round 28 · optimistic profile first paint (no slow notice) + centered trust line (no red-box gap)

- `.under-row` changed from `space-between` to `center` with 20px gap: removes the 106px hole between quick presets and region/trust controls; wraps centered below 980px.
- Profile preview now paints optimistic avatar+handle immediately via `showShell`; no loading box, no “网络较慢” failed state, stats/badge hidden until real profile lands; late arrival fills real nickname/verified/followers/following and avatar.
- Verified @dadada141242: optimistic card at 250ms without slow text; real profile “哒哒哒 · 蓝V · 3,313 粉丝 · 944 关注” by 3.7s with loaded avatar; trust-line 20px gap at 1440/1100/1024 and no overflow at 390.
- Cache-bust r32.

## 26.12.26 — Round 27 · fix false “Generation cancelled” from internal follower budget abort

- Following-budget timeout no longer aborts the followers controller early; followers are cancelled only in the grace path after `followersCut=true`.
- Internal abort/CancelledError from followers degrades to partial results unless the user actually pressed cancel (`signal.aborted`). Fixes the “已取消本次生成。” toast appearing during normal generation.
- Verified @IRDD12 500 results global: wall 1.94s, title 500, resTime 1s, toast auto-download, strict metrics, no errors; elonmusk/jack/sama 100 all ~1.8s with no cancel toast. Cache-bust r31.

## 26.12.26 — Round 25 · profile preview 2.4s cap + background fill; fewer parallel probes

- Reduced profile probes to 7 direct cache-key variants (raw / mid-caps / upper / @prefix / random case / trailing slash / v1); dropped ineffective relay handle variants.
- Preview hard cap 2.4s: spinner stops, neutral six-language hint “Slow network — details are still loading; you can generate now”; late profile resolution fills the card automatically. Generation profile cap reduced to 1.2s so pool results still land fast.
- INSTANT_PROFILES contains only the creator logicalmatrix. Cache-bust bumped to r30 (generation profile cap 1.2s).

## 26.12.26 — Round 24 · fast arbitrary-handle profile + egress rotation + pool-first 0.8s list budget

- Profile lookup: `fastProfileLookup` now races ~20 cache-key variants per handle (mixed/upper/random case, @prefix, trailing slash, v1) to bypass FxTwitter's stale lowercase 404; fallback serial retries reduced to 2 variants × 1 try (2.6s timeout).
- Egress rotation: added CORS relay pool; `apiGet` rotates direct→relay on 403/429/451/5xx/network errors with short backoff; profile race includes relay variants. No non-creator accounts/IDs embedded.
- Generation speed: pool fetch starts in parallel with profile; when a strict pool exists, viewer's own following/followers get an 800ms budget then partial live follower sets are used for staticPlan (skip hubs), followers wait safety cap 160ms, profile wait capped 3.2s with graceful empty-profile fallback (no hard error).
- Measured with proxy: elonmusk preview 1.87–2.77s; elonmusk 100 results global wall 2.28s / resTime 1s / 100 strict; LogicalMatrix 100 still 1.03s.
- Cache-bust bumped to r28.

## 26.12.26 — Round 23 · dashboard: fill table width (no right blank); full mobile card-list redesign

- Fixed desktop “完整名单” right blank: removed mismatched extra `<col>` (18→17) in dashboard shell + Python exporter; replaced pixel col widths with breakpoint-normalized percentage widths so cells fill 100% at every width (1440: last th/td right = table right 1411).
- Mobile ≤680px: table converts to vertical card list (grid areas for rank/name/score, handle/verify/open, fans/following/ratio, tags, 2-line bio); runtime sets data-label from localized headers for stats; no horizontal scroll; toolbar static (no sticky overlay), full-width copy button; floating follow card hidden ≤760px; first stat spans full row + remaining 2×2; embedded author avatar data URI fixes broken export images.
- Verified zh/en dashboards at 390/360/320/768 and desktop 1440; cache-bust r27 on index and dashboard template fetches.

## 26.12.26 — Round 22 · exact requested count (100/100) across region modes; per-language strict pools; anonymous source

- Rebuilt strict pools using the page's own JS buildCandidate/langProfile on 48,552 hub users: zh-CN 1,560, all 2,633, en 209, ja 303, vi 155, ko 26; added creator-pool-{all,en,ja,ko,vi}.json. Earlier pool/JS mismatch and regionOff skipping caused the 82/100 shortfall.
- runPipeline now selects pool per region/language and staticEnough/staticPlan work for all region modes (off → all pool). Verified local: zh 100/100 in 2.74s wall with resTime 1s; region-off 100/100 in 1.44s; strict rules unchanged.
- Privacy: removed used-account handles from all six sourceAccountsTpl strings and stopped interpolating source.accounts in sourceText; source only names creator @LogicalMatrix or anonymous “accounts that used this tool”.
- Cache-bust bumped to r26.

## 26.12.26 — Round 21 · speed: ~1s for 100 results (30 req/s, 16 hubs×3 pages, strict static pool + creator network snapshot)

- Rate gate raised to ~30 req/s (interval 33ms, 1800/min); planFor switched to wide-and-shallow: 16 hubs × 3 pages for targets 21–500 (up to 24 hubs for large targets), supplementing curator hubs when own hubs are few.
- Added compact public snapshots: `creator-network.json` (LogicalMatrix following 3,391 / followers 2,251) and `creator-pool.json` (1,561 strict-qualified candidates, 705KB). LogicalMatrix generation now uses instant profile + snapshot exclusions and a local strict pool, skipping all following/followers/hub network calls; other zh-region users skip hubs when the static pool (after exclusions) covers target with margin.
- Measured: LogicalMatrix 100 results in 1.02s (resTime “总用时：1 秒”, title 100, strict metrics kw74/fr26/near52, no errors). Mock flow 1.1s. Pure static browser can’t rotate egress IP; no public proxy pool used (quality risk).
- Cache-bust bumped to r25.

## 26.12.26 — Round 20 · sub-500ms profile preview + total elapsed seconds in result card

- **Instant profile**: added `PROFILE_MEM` synchronous cache plus an embedded public snapshot for `LogicalMatrix` (id, name, blue-check, 2,371 followers, 3,514 following, local avatar). `schedule()` paints the full preview immediately without any “Loading profile…” state; a silent background refresh updates numbers after 900ms. Other handles previously fetched also hit memory instantly. Added preconnect/dns-prefetch hints for api.fxtwitter.com & pbs.twimg.com.
- Measured local fill→complete preview 24–76ms (variants with/without @, lowercase, spaces); no loading class.
- **Total time**: startRun records performance.now() before the pipeline; result.elapsedSec = ceil(seconds) (minimum 1). Result card shows a brand pill `#resTime` (“总用时：{s} 秒” / “Total time: {s}s” etc in 6 languages), updates on language switch and clears with result reset. Deterministic mocked flow verified 1.0s → “总用时：1 秒”, EN → “Total time: 1s”. Cache-bust bumped to r24.

## 26.12.26 — Round 19 · globe: no fixed center avatar; natural drag direction; remove public demo parameter

- Sphere now includes the creator LogicalMatrix as an ordinary rotating avatar on the full Fibonacci sphere; removed the fixed front-center anchor, glow ring and isSeed styling.
- Fixed drag direction: dragging left now rotates the sphere left (rotY increases with -dx), vertical drag follows pointer too (rotX -= dy*0.004); inertia continues in the same direction. Measured left drag 120px → rotY +1.2068 and +0.6209 further in 0.6s.
- Removed `?proofDemo` synthetic demo mode and `makeDemoUsers` from production JS; no demo route or separate demo site; showcase previews are static screenshots only. Cache-bust bumped to r22.

## 26.12.26 — Round 18 · proof showcase redesign: large globe left, editorial usage copy right

- Restructured the proof area: `#proofStrip` now contains `.proof-avatars` + `.proof-copy`; the copy holds a localized kicker, two stats (big completed-runs number + accounts-used count), a divider, a globe description and the capacity/data-source note.
- Desktop (>860px) sphere mode uses a balanced two-column grid: left globe up to 540px wide (539×399 at 1440, soft radial halo, pill “Drag to rotate” hint); right copy max 450px vertically centered with 46–64px display numerals, 30px secondary count, editorial body and muted small-print source note.
- ≤860px stacks into one column centered (380×281 globe); ≤760px uses min(100%,360px) globe (~354×262) with centered copy, stats, notes; no horizontal overflow. Single/few modes now show avatars above centered stats + capacity note cleanly.
- Added localized `proofEyebrow` + `globeNote` (6 languages); retook `web-proof-many.png` and `web-home.png`; demo at `?proofDemo=many`; cache-bust bumped to r21.

## 26.12.26 — Round 17 · center the CTA text geometrically

- `.cta` now uses symmetric 54px horizontal padding with gap 0; `.cta-txt` is block-centered on the button's true centerline, while the arrow circle is absolutely positioned at right:15px (vertically centered via top calc). Hover only translates the arrow; busy spin no longer breaks its position.
- Verified at 320/360/390/430px × six languages: CTA text center offset = 0px; screenshots inspected; desktop layout intact. Cache-bust bumped to `?v=20261227-r20`.

## 26.12.26 — Round 16 · center the mobile “生成数量” field

- Fixed mobile count field: `.field-count` now centers its label and stepper (`align-items:center; text-align:center; padding-left/right:0`), `.stepper` is full-width centered, so − / number / + sits on the card centerline in all six languages.
- Verified at 320/360/390/430px × six languages: label center offset 0px, stepper center offset 0px, horizontal overflow 0; live 360px screenshots inspected. Cache-bust bumped to `?v=20261227-r19`.

## 26.12.26 — Round 15 · mobile control area redesign: centered 3×2 quick grid, centered region pill & trust chips

- On ≤760px screens the under-row controls are now intentionally centered in every language: quick-amount presets become a centered 3×2 equal-width grid (label on its own centered line, 6 buttons in [100,500,2000]/[10000,100000,200000] rows), the region-match pill gets its own centered row, and the three trust chips are grouped in a centered wrapping trust-chips cluster; the capacity note is centered too.
- Verified across 320/360/390/430px × zh-CN/zh-TW/en/ja/ko/vi: label/region/chips center offsets = 0px, 3 buttons per preset row, doc overflow 0, no main elements beyond viewport; 360px zh and vi screenshots inspected. Desktop 1440/2053 single-row alignment unchanged.

## 26.12.26 — Round 14 · fix mobile text overflow in all languages

- Root cause: desktop-only language rules forced en/ja/vi/ko `h1` into a non-wrapping single-line flex row; at 320–430px widths words could not wrap and `main`/`hero` overflowed the viewport by up to 124px.
- Fix: at ≤760px all language headlines switch back to block flow (no flex lock, no min-height), get mobile font scales (en 28–44 / ja 24–38 / vi 24–38 / ko 28–42px), balanced wrapping, and `.word` is allowed to wrap; `.hl` stays unbreakable.
- Mobile topbar brand now ellipsizes cleanly under 360px instead of being cut by the language button.
- Verified at 320/360/390/430/761/768/900 widths × zh-CN/zh-TW/en/ja/ko/vi: document scrollWidth equals innerWidth, no main elements beyond viewport; 320px vi and 390px en screenshots inspected. Cache-bust bumped to `?v=20261227-r15`.

## 26.12.26 — Round 13 · align en/ja/ko/vi homepage layout with the Chinese version

- Headline character animation now groups letters by word (`.word` nowrap), so “blue-checks” never breaks mid-word; Latin/Japanese/Vietnamese headline sizes are tuned to one line inside the same 90–95px hero block as Chinese.
- en/ja/ko/vi lede copy shortened to two lines (same finder offset as Chinese at 1440 & 2130 viewports).
- Shortened visible en/ja/ko/vi labels (Quick, Language region, Read-only FxTwitter API, 地域一致, 지역 일치, Ngôn ngữ, …) and tightened under-row gaps so quick amounts + region pill + trust chips stay on ONE row in all six languages (1440 measured: row height 33, sameRow true, overflow 0).
- Cache-bust bumped to `?v=20261227-r14`; refreshed screenshots/docs.

## 26.12.26 — Round 12 · “目标语言地区匹配” toggle (on = current UI language region, off = global strict)

- Added a **compact inline pill switch** (177×27px) in the same row as quick presets / trust chips — check-square + “目标语言地区匹配” + region badge (简中/全球), tooltip/aria-label for full explanation; no independent card block. Default ON: only the current UI language region (zh-CN → Chinese region etc.); unchecked: no region restriction — strict-qualified blue checks worldwide (mutual/friend keywords matched across all supported languages plus extra ES/PT/FR/DE/ID/AR/RU follow-back/friend terms). Still enforces every strict rule; preference persisted in localStorage.
- `runPipeline({regionMatch})` uses `LANG_PROFILES.all` when unchecked; exported dashboard switches to all-region lead/tag/footnote copy (bilingual 6 languages).
- Verified: toggle UI states & persistence; candidate matrix all-region accepts strict zh/en/ja/ko/vi samples and rejects dirty/far-ratio; zh-only accepts only zh; unchecked @jack zh flow returns 20 results; refreshed home screenshot.

## 26.12.26 — Round 11 · strict follow-back criteria only, no unrelated padding

- **Removed relaxed padding**: web `buildCandidate` now requires ALL of: verified blue check · target-language region · neither follows the other · followers/following ratio 0.65–1.55 · bio (or Python recent-post check) must contain mutual/follow-back OR friend-seeking signal · not protected · posts ≥ 5. The `relaxed` option no longer relaxes anything; selection never fills from unqualified accounts.
- **Shortfall is honest**: if strict qualified candidates are fewer than the requested count, only qualified accounts are returned and the result warning explains strict rules were used and no unrelated accounts were added.
- **Python pipeline synced**: `common.build_candidate` enforces ratio band + keyword signal; raw sample pool 48,960 → 587 strict qualified (target 2000 shortfall reported), verify.py passes; stale 2000-row output removed, screenshots regenerated from the strict 587 result.
- Unit tests reject no-keyword (even at ratio 1), ratio-far (even with “互关” in bio), low-post, and follower accounts; real @jack flows still deliver 100 (zh) / 20 (en) fully qualified accounts with no warning.

## 26.12.26 — Round 10 · working batch-open, editable range-open button, pinned only under default score sort

- **Batch open fixed**: `打开前 10 个` / `打开本页全部` now call `window.open` synchronously inside the click handler (removed popup-blocking `setTimeout` and blocking `confirm`), fallback to target=_blank anchors, and set opener=null. Verified real popups: 10 tabs, range 3 tabs, filtered open-all 1 tab.
- **Editable range button**: new toolbar inputs `第 [X] – [Y] 个` + `打开区间` button (defaults 11–20, Enter submits, validates 1–total and from ≤ to; applies to current filter/sort positions); localized in 6 languages; web export and Python dashboard both updated.
- **Pinned only in default score sort**: @LogicalMatrix stays row #1 (tag 站长置顶 visible) only when sort = 回关信号分; switching to 加入时间 / 粉丝数 / 比值 / 发帖数 / 获赞数 / 原序号 sorts that row by its true value and hides the pinned tag; returning to score restores pin. Web & Python runtime identical.
- Regenerated 2000-row Python dashboard + verify.py pass; refreshed screenshots/docs/README.

## 26.12.26 — Round 9 · neither-follows only, remove “Follows me”, six-language regional strategies, 200k fallback pool, always new-tab links

- **Only accounts where neither follows the other**: web pipeline & Python step4 exclude both the viewer's following and followers (id + handle). Removed the “已关注我 / Follows me” column, metric card, legend entry, filter chip and CSV field across web and Python dashboards (17 table columns / 14 CSV columns / 5 stat cards).
- **Regional strategy follows UI language**: zh-CN/zh-TW → Chinese region; English → English region; 日本語 → Japanese region; 한국어 → Korean region; Tiếng Việt → Vietnamese region. Region detection, mutual/friend keywords and dashboard copy switch together; same fallback + pinned @LogicalMatrix rule.
- **Up to 200,000 requested accounts**: input max/presets (10000 / 100000 / 200000); fallback order: own network → @LogicalMatrix + 20 curated hubs (plus hub followers for huge targets) → public following/followers of every account that used the tool → graph expansion over verified accounts → relaxed verified-region fill; source line updates at each stage.
- **Author cards always open in new tabs**: both author profile card and follow card never navigate the dashboard tab; popup-block fallback uses target="_blank" anchor only.
- Regenerated Python 2000-row dashboard: candidate pool 48,960 → 11,623 eligible → 2,000 selected; verify.py all pass. Refreshed screenshots / README / docs / About.

## 26.12.26 — Round 8 · smooth loading, no-hub fallback with source credit, big-account guard, fixed author cards & pinned #1

- **加载头像**：资料条加载态不再显示可能 404 的头像图，换成渐变底 + 首字母；真实头像加载成功后才淡入；输入框图标破图也清除并回退 X 标志。
- **头像墙平滑出现**：首屏骨架 → 静态账本快照一次性铺多头像 → 实时账本增量 190ms 淡入淡出；不再先弹单头像再跳成多人。
- **无互关 hub 回退 + 数据来源**：使用 `@LogicalMatrix` 互关 hub 清单（20 个，备用）；不足时再补充使用过工具账号的公开关注/粉丝列表。进度卡与结果卡显示「数据来源：…」。`@jack` 实测 16.7s 产出 100 条。
- **大粉丝账号防卡死**：关注/粉丝分页按规模封顶，hub 结束后 followers 宽限 850ms 即截断带部分结果继续；`@CuiMao`（87k 粉）109s 完成，不再卡 80%。
- **作者卡固定 @LogicalMatrix**：网页导出与 Python `step5_html.py` 的两张作者卡无论谁生成都显示 Logical Matrix / @LogicalMatrix；角色标签改为作者账号。
- **置顶行排序修复**：pinned 行加 `data-pin="1"`，看板运行时任意排序都保持第一行；`@CuiMao` 实测首行 LogicalMatrix（站长置顶）共 100 条。
- 关注请求窗口改为 X 官方推荐的 550×420 popup，并附上官方嵌入式 Follow Button 同款 `original_referer` / `ref_src` 参数；README / docs / 截图 / GitHub About 同步更新。

## 26.12.26 — Round 7 · instant profile stats, one-click profile+follow on both author cards, pinned @LogicalMatrix #1 for non-followers

- **资料读取大提速**：新增 `fastProfileLookup` —— 并行 race FxTwitter v1/v2 多个公开入口（带随机 query 防缓存 404、4.5s 超时），首个有效 user 立刻写入 20 分钟 IndexedDB 缓存；失败才回退原重试链；页面加载 380ms 后预热 `@LogicalMatrix`。实测输入后 66–90ms 弹出资料条、0.30s 补齐资料、重复输入 0.2s。
- **导出的名单强制置顶规则**：网页版生成时若使用者尚未关注 `@LogicalMatrix`（按其 following 的 id + handle 双重判断），`@LogicalMatrix` 必为名单第 1 位（带「站长置顶」标签，计入 N 个总数，去重）；已关注则完全不插队。
- **作者卡一键跳转 + 关注请求**：导出看板的左侧资料卡与右下角关注卡，点击任意位置同时打开 `https://x.com/LogicalMatrix` 与 `https://x.com/intent/follow?screen_name=LogicalMatrix`（带弹窗拦截回退与 6 语言提示）；网页版导出与 Python 2000 行看板均生效。
- 文档、README、`docs/WEB.md`、Python `step5_html.py` 同步更新。

## 26.12.26 — Round 6 · compact light-background 3D globe, refreshed README/screenshots/About, unobtrusive dashboard follow FAB

- **3D 头像球回到浅色纸面并缩小**：移除 1040×600 深色大展台，改回普通 `.proof-strip` 行内的 360×240 紧凑球（移动 340×220）；不换背景、不占大屏，右侧总数/账号数与下方说明照常显示；球体仍保留最多 86 个不重复头像、烘焙 sprite、玻璃球/经纬线/轨道环/星尘、拖拽惯性、自转与球心 `LogicalMatrix` 光环。
- **导出看板右下关注卡**：默认 54px 圆形头像 FAB，悬停/聚焦展开显示「关注作者 / @handle / 关注」完整按钮，不再遮挡颜色说明与表格内容；Python `step5_html.py` 与网页端 `dashboard.css` 同步。
- **全部截图 & Git
[fovea: 1411 chars of old text omitted]
n` 仍保留历史记录）。
- 文档 `docs/WEB.md` 更新 Round 6 记录。

## 26.12.26 — Round 5 · overlapping avatar chain, large dark 3D sphere stage, instant profile preview on Enter

- **少人模式改为重叠头像链**：你的头像 `LogicalMatrix` 固定在左（陶土光环），其余账号不重复、以 `-11px` 间距重叠成一条链并左右往返滚动 / 轻摆；未溢出时柔和浮动；右缘渐隐。
- **单人模式修复圆环被裁切**：`.mode-single .proof-avatars` 高度提升到 80px、padding 10/16px、`overflow:visible`，56px 头像与呼吸光环/阴影完整显示。
- **3D 头像球升级为大幅深色展台**（≥24 位触发，最高 86 人不重复）：桌面 1040×600、移动 352×460 深色玻璃舞台；烘焙圆形头像 sprite、Fibonacci 球面、深度排序缩放透明度；玻璃球体 + 经纬线框 + 轨道环 + 星尘；球心 `LogicalMatrix` 大光环；支持拖拽惯性旋转与自动自转/俯仰。`?proofDemo=mid`（24）/`?proofDemo=many`（71）可预览。
- **实时资料条按输入/回车立即弹出**：输入解析成功立刻显示带头像的壳（加载态），190ms 后或按 Enter 立即拉取并补全；预览/管线共享同一在途请求；取消即时生效。修复网络慢时资料条久等才出现的问题。
- 文档与截图同步（`docs/WEB.md`、README、CHANGELOG）。

## 26.12.26 — Round 4 · unique avatar wall modes (single / few / 3D sphere), circular field avatar, per-account usage kept private from the page

- **一个账号的头像只显示一次**：移除旧的重复补位序列；头像墙按人数自动切换三种形态
  - 1 位账号 → `single`：单头像 + 呼吸光环
  - 2–11 位 → `few`：你的头像（`LogicalMatrix`）固定在左，其余账号随机排序且每个只出现一次；放不下时左右往返滚动，放得下时轻摆 + 微浮动；右缘渐隐
  - ≥12 位 → `sphere`：Canvas 2D 自绘 **3D 头像球**（Fibonacci 球面分布、深度排序/缩放/透明度、球体背光与经纬环），你的头像固定在球心前景，支持拖拽旋转 + 自动自转；最多 27 个不重复账号
  - 预览参数：`?proofDemo=single|few|mid|many`（不写账本，合成头像）
- **每个账号用过多少次仍记录在 GitHub 仓库**（`data/used-accounts.json` 的 `uses` / `lastUsed`，Actions 15 分钟同步），首页只展示总次数与账号数，不展示个人次数；头像无 per-user 计数 tooltip
- **输入框头像改成正圆**（`border-radius:50%`，焦点陶土光环）；实时资料条/头像弹入保持不变
- 文档：`docs/WEB.md`、README、头图全部同步

## 26.12.26 — Round 3 · reliable handle lookup, live profile line, account ledger, localized dashboard, faster parallel runs

- **修复 handle 查询 404**：FxTwitter 对 `/2/profile/{handle}` 的裸 URL 会缓存 404；请求统一带唯一 query 串（`_fbh=…`），404 重试也会 cache-bust，`LogicalMatrix` / `@LogicalMatrix` 加不加 `@` 都稳定成功
- **输入框下方实时资料**：输入 handle 解析成功后显示头像 + 昵称 + `@handle` + 蓝V认证/未认证 + 粉丝数 + 关注数（`resolveProfile` 20 分钟缓存；unavatar 头像 300ms 防抖）
- **账号滚动墙 + 累计次数**：替换右上角小计数。首页显示重叠头像无缝从左到右滚动条（首头像固定 `LogicalMatrix`，其余每页随机抽取已用账号）+「N 次已完成的生成 · M 位账号用过」
- **公开账本**：每个用过的账号写入 MantleDB（namespace `fbh-siweimidu-26x12x26`，每块 20 人，`public_read`），`.github/workflows/sync-ledger.yml` 每 15 分钟把汇总写入 `data/used-accounts.json` 与 `docs/data/used-accounts.json`（新增 `scripts/sync_ledger.py`）；页面加载静态快照 + 实时分块
- **并行 & 缓存提速**：hub 采样改成更多并行链（默认 100 条 = 4 hub × 6 页；大目标最多 14 hub 并行）；following 流中一凑够 hub 就提前开抓；followers 与 hub 抓取重叠；IndexedDB 页面级缓存（列表 15 分钟 / 资料 20 分钟）—— 同账号二次生成实测 **0.1 秒**
- **HTML 看板与 CSV 跟随网站语言**：新增 `docs/assets/dash-i18n.js`（6 语言完整字典）；`dashboard-shell.html` token 化、`dashboard-runtime.js` 注入分页/筛选/复制等文案；CSV 表头、标签、是否值全部本地化；6 语言无残留 token、无报错
- **看板布局**：桌面端「回关型蓝V账号名单」在左、作者资料卡在右（CSS grid 顺序调整，Python 版同步）；≤1250px 自动标题在上资料卡在下；1440/1024/768/390 无横向溢出
- **动效再升级**：标题逐字模糊上浮、鼠标跟随柔光、语言菜单逐项弹出、滚动头像墙、顶部滚动进度线等；全部支持 `prefers-reduced-motion`

## 26.12.26 — UI polish · readability, editorial layout, live avatar, richer motion

- 首页输入框下方新增**数量上限小字说明**（6 语言）：单次可筛出数量取决于关注列表里的互关 hub 规模（常见几千到一万个左右），超出实际符合数时给出全部并提示
- 字体与可读性全面升级：全站仅保留 `Newsreader`（大标题）+ `Poppins` / 系统中文黑体；移除 Lora、Geist Mono；正文 15–18px、标签 12.5px 起、提升文字对比度、去掉 9px 小字与全大写间距
- 版面去 AI 味：三步说明改为「左标题 sticky + 右细线编号行」编辑式双栏；安全卡单独成区并留 56px 间距；结果指标改为细线账本式横排；预览榜单单行细线；背景光斑减到两团低饱和
- 输入 handle 后**自动显示头像**：`.field-ico` 加载态旋转环 → 真实头像弹入（unavatar 优先、FxTwitter 头像回退）；无头像/无效 handle 保持 X 标志
- 动效升级：Finder 磁吸 3D 倾斜 + 跟随光晕、CTA 点击涟漪、数字步进回弹、全部 6 项指标错峰滚动、顶部滚动进度线、进度条流光、滚动揭示（IntersectionObserver）、按钮/语言菜单 spring
- 新截图：`assets/web-home.png`、`assets/web-result.png`、`assets/web-sections.png`；`docs/WEB.md` 同步更新

## 26.12.26 — GitHub Pages website + absolute-safety for your X account

- **在线网页版（GitHub Pages）**：https://siweimidu.github.io/x-followback-hunter/
  - 输入 X 账号（placeholder `@LogicalMatrix`）+ 数量（默认 100，可任意修改）→ 浏览器内直接调用 FxTwitter 公开接口完成抓取、筛选、打分、生成
  - 自动下载 **HTML 看板 + CSV**；被拦截时提供按钮与新标签页预览
  - Claude 亮色 UI + Q 弹微动效（入场、聚焦、数字滚动、进度阶段、彩屑），响应式适配手机 / 平板 / 桌面
  - 右上角语言切换：简中 / 繁體 / English / 日本語 / 한국어 / Tiếng Việt，默认按系统语言
  - 右上角全球累计生成次数（Abacus 公开计数器 + 本地回退）
  - 网页版与看板均支持多端响应式；看板表格 1366 / 1024 / 768 无横向溢出
- **README / SECURITY 更新为「对你的 X 账号绝对安全」**（不登录、不读 Cookie、不接触密码、无写操作，只读 FxTwitter 公开接口）
- 版本号改为 `26.12.26`，release 附件同步更新
- 修复输入框双 `@`：改为 X 图标 + 单一 `@LogicalMatrix` 输入样式

## v2.3.0 — GitHub release: usage + security statement

- README 顶部加入「安全声明（Security）」「使用方法（3 步）」两节，并新增 `SECURITY.md`；
  明确标注：**FxTwitter 公开只读接口、零登录、零 Cookie、零 API Key、纯本机运行**。
- 新增 Security badge；版本号 2.3.0。

## v2.2.0 — X logo, left author card, floating follow card, responsive table

- 左上角品牌标记换成真正的 **X Logo**（内联 SVG + 白色字标在黑色圆角方块里），favicon 同步为 X 标记。
- 主视觉改为：**左侧**原账号资料卡（顶部新增「点击关注作者 ↗」链接；头像、昵称、@Handle、Source/Snapshot/Screened/Sort），右侧标题与说明。
- 新增**悬浮关注小卡片**（右下角固定）：你的头像 + `@你的Handle` + X 图标「关注」按钮 → 点击打开你的 X 主页；滚动与翻页时每页都在。
- **修复表格溢出**：按 1527 / 1303 / 1127 / 900 断点渐进隐藏次要列并降低 `min-width`（1248 → 1072 → 864 → 690），1366 / 1024 / 768 宽度下文档宽度 = 视口宽度、无横向溢出（Playwright 实测）。
- 工具栏微调间距，1366 宽度下可一行放下全部控件。

## v2.1.0 — custom list size + no candidate avatars

- **任意数量**：`python fbh.py LogicalMatrix 500`（或 `1000` / `3000`，默认 `2000`）；别名 `--count` / `--target`；`config.json` 的 `target_n`。输出文件名随数量变化：`out/followback_<N>.html` / `.csv`。`step3_hubs.py` 会在目标较大时自动增加 `hub_limit`。
- **看板列表不再显示候选账号头像**：昵称列改为纯文字，页面不再向 `pbs.twimg.com` 请求任何头像；页头 Logo / 资料卡头像仍使用你自己的 `me_avatar`。
- `step_init` 自动保存 `me_name` / `me_avatar`（公开资料）；新增 `step5_html.py --me-name "..." --me-avatar path/or/url`。
- 新 UI：左上角头像 Logo、右上角账号资料卡、悬浮白色圆角磨砂工具栏；`verify.py` 与多数量选择逻辑改为取最新 `final_*.json` / 输出。

## v2.0.0 — Claude-light editorial dashboard + one-word entry

- **Entry point**: `python fbh.py LogicalMatrix` / `./fbh LogicalMatrix` / double-click `fbh.cmd`; `pip install -e .` gives the `fbh` command. Only the handle is needed.
- **Deliverables reduced to two**: `out/followback_<N>.html` (Claude light visual dashboard) and `out/followback_<N>.csv`. Internal working data moved to `out/_data/`; xlsx / docx / handles / reserve are optional and off by default.
- **New dashboard UI** built with the Claude Design System light tokens: paper `#faf9f5`, ink `#3d3929`, terracotta `#c96442`, olive `#788c5d`, lavender `#9c87f5`; Newsreader + Lora + Poppins + Geist Mono; 16–24 px radii and quiet shadows. 18 columns including avatar, blue-check badge, ratio bar, likes, media count, joined, location, colour-coded signals, score pill, follows-me and open button.
- **Richer data**: profile `avatar_url`, `media_count`, `website`, `verified_type` are now carried through to the dashboard.
- **Filtering**: following + followers are both excluded (by id and handle); refreshed crawl logic still resumes from `.state.json`.
- `verify.py` checks both deliverables exist, each row has 3 x.com links, 2000 rows, no template placeholders left.
- `pyproject.toml` added (console script `fbh`), requirements reduced to `requests`.
- Docs: `docs/DESIGN.md` with the Claude light tokens; README rewritten; `assets/preview.png`.

## v1.3.0
- `--handle` one-command run, 18-column blue dashboard, avatar / media / verified type fields, on-screen guide.

## v1.2.0
- `step_init.py` onboarding, `doctor.py`, proxy rotation + per-minute budget, `manifest.json`.

## v1.1.0
- `step0_import.py` (X data export / txt / csv import), handle-based exclusion, no-cookie FAQ.

## v1.0.0
- Initial pipeline: step1–step6, verify, hubs strategy, scoring, HTML / docx / xlsx outputs.
