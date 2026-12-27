# 回关型蓝V猎手（X Follow-back Hunter）

**版本：`26.12.26`**

> 找到会回关你的蓝V —— 输入你自己的 X 账号，自动筛出「蓝V · 我还没关注 · 粉丝≈关注 / 明示互关」的候选名单，
> 输出一张 **Claude 亮色可视化 HTML 看板** + 一份 **CSV 表格**。
> 有 **网页版（GitHub Pages）** 与 **本地 Python 脚本** 两种用法 —— 全部 **不登录、不读 Cookie、不要 API Key、零 token**。

<p>
  <img alt="Python 3.9 及以上" src="https://img.shields.io/badge/python-3.9%2B-c96442?style=flat-square&labelColor=3d3929">
  <img alt="大模型 Token：0" src="https://img.shields.io/badge/LLM_tokens-0-788c5d?style=flat-square&labelColor=3d3929">
  <img alt="接口：FxTwitter 公开 v2" src="https://img.shields.io/badge/API-FxTwitter_public_v2-b0562f?style=flat-square&labelColor=3d3929">
  <img alt="安全：不登录 · 不读 Cookie · 只读" src="https://img.shields.io/badge/security-no_login_%C2%B7_no_cookie_%C2%B7_read--only-788c5d?style=flat-square&labelColor=3d3929">
  <img alt="开源许可：MIT" src="https://img.shields.io/badge/license-MIT-6e6d68?style=flat-square&labelColor=3d3929">
</p>

![看板预览](assets/preview.png)

---

## 🌐 在线网页版（GitHub Pages）

**打开即用：https://siweimidu.github.io/x-followback-hunter/**

1. 输入你的 X 账号 —— **加不加 `@` 都可以**（`LogicalMatrix` / `@LogicalMatrix` / `x.com/LogicalMatrix`）；输入框默认灰色 placeholder 是 `@LogicalMatrix`。输入后左侧变正圆头像、输入框下方**立即弹出**实时资料条（先显示 `@handle` + 「正在读取账号资料…」，随后补全**昵称 / 粉丝数 / 关注数 / 是否蓝V**）；按回车会立刻用同一请求补全并开始生成，不用等防抖。资料 20 分钟缓存，预览与生成管线共享同一个在途请求。**并行赛跑** FxTwitter v2 / v1 多个公开资料入口（首个成功即用）+ 页面加载后预热 `@LogicalMatrix` 缓存：实测资料补齐约 **0.3s**、重复输入约 **0.2s**、加载态弹出约 **66ms**；`@LogicalMatrix` 直接使用内置公开快照（蓝V、2,371 粉丝、3,514 关注、本地头像），输入瞬间就完整显示（实测 24–76ms，不再出现「正在读取账号资料…」），900ms 后静默刷新最新数字。其他已查询账号由 `PROFILE_MEM` 内存缓存即时命中。任意 handle 资料查询：对大小写路径/前缀/尾斜杠等 ~20 个缓存键并发竞速，绕开 FxTwitter 对精确小写路径的陈旧 404；直连 403/429/5xx/网络失败时 `apiGet` 自动切换 CORS 中继出口重试（IP 轮换）；**不内置任何非站长账号资料**。有严格候选池时账号自身关注/粉丝只等 0.8s，超时后用已取到的部分排除项直接池选满目标；资料等待 1.2s 超时即降级用严格池出结果、不报错。
2. 数量默认 **100**，可改任意正整数，**单次最高 200000**（输入框 / ± 按钮 / 快捷 `100 · 500 · 2000 · 10000 · 100000 · 200000`）。先读你的关注/粉丝与互关 hub；不足时自动回退到站长数据、使用过本工具的账号数据并扩展公开关注链；进度与结果均标明数据来源。
3. 点 **开始生成** —— 全程在你的浏览器里通过 FxTwitter 公开接口完成，结束后**自动下载**
   `followback_<handle>_<N>.html`（Claude 亮色看板）与 `followback_<handle>_<N>.csv` 到浏览器下载目录；
   如果浏览器拦截了自动下载，结果卡片里有「下载 HTML 看板」「下载 CSV 表格」「在新标签页预览」按钮；结果卡同时显示**总用时**（精确到秒的胶囊，如「总用时：12 秒」，6 语言本地化，切换语言同步更新）
   —— **导出的 HTML 看板与 CSV 会跟随网站当前语言**（6 种语言全量翻译，含表头、标签、筛选器、分页、文件名说明等）
   - 看板「完整名单」表格列宽在各断点均为 100% 归一化百分比，**右侧不再留白**；≤680px 时整表自动切换为**卡片列表**（无横向滚动）：序号 + 昵称 + 信号分、Handle + 蓝V + 打开、粉丝数/关注数/比例、标签、两行简介；工具栏不再吸顶遮挡首行，顶部作者卡与列表头像均内嵌 data URI（单文件离线可看）；手机端隐藏悬浮作者卡、首张总览统计卡占满整行，其余 2×2；已逐屏实拍检查 390 / 360 / 320 / 768px 无横向溢出。

其他特性：

- **右上角语言切换**：简体中文 / 繁體中文 / English / 日本語 / 한국어 / Tiếng Việt；默认跟随系统语言，兜底简体中文。
- **自适应头像墙 + 累计生成次数**（每个账号的头像只出现一次，绝不复制填充）：
  - **1 位账号**：单头像 + 呼吸光环（外框留足空间，圆环完整显示不被裁切）。
  - **2–23 位**：你的头像 `LogicalMatrix` 固定在最左，其余账号随机排序、**互相重叠 11px 连成一条头像链**；放不下时在窗口里左右往返滚动，放得下时轻柔摆动 + 每个头像微浮动；窗口右缘渐隐。
  - **≥24 位**：切换成**大幅 3D 头像球展示区**——桌面双栏：左侧大球最大 540px 宽（1440 实测 539×399，柔和暖色光晕 + 胶囊「拖动旋转」提示），右侧文字介绍含“工具实时使用记录”、大字已完成生成次数、账号使用数、头像球说明与数据回退小字；≤860px 自动堆叠居中，手机球体约 354×262、文字居中。Canvas 2D 自绘最多 86 个不重复账号（完整 Fibonacci 球面、按深度缩放/透明度/排序），带玻璃球体、经纬线框、轨道环、暖色星尘、烘焙圆形头像精灵；**站长头像也作为普通球面头像一起旋转，不再固定在球心**；支持**自然方向拖拽**（左拖球面向左转、下拖球面向下转）并带惯性。
  - 展示文案为「N 次已完成的生成 · M 位账号用过」；**每个账号各自用过多少次记录在 `data/used-accounts.json` 的 `uses` 字段里供仓库查询，不在首页显示**。
  - **每个用过的账号都会写入公开账本**（MantleDB 分块存储），并由 GitHub Actions 每 15 分钟同步进仓库的 `data/used-accounts.json` 与 `docs/data/used-accounts.json`，可在 GitHub 直接统计有多少账号用过。
  - 线上不提供合成 demo 路由/单独演示站；球体展示效果见 README / `assets/web-proof-many.png` 的截图演示。
- **更快的并行抓取与结果缓存**：
  - **并行极限抓取**：全局限速提升到 **30 req/s（每分钟 1800）**；默认 100 条时采用 **16 个互关 hub 并行 × 3 页**（广而浅，最多 20~24 链并行），目标越大自动扩展；following 流里凑够 hub 就提前开抓；
  - **静态严格候选池 + 站长网络快照**：`data/creator-pool.json` 内置 1,560 条经页面同款 JS 严格规则预筛的简中候选；另有 `creator-pool-all.json`（2,633）、`-en`（209）、`-ja`（303）、`-vi`（155）、`-ko`（26）；`data/creator-network.json` 内置 `@LogicalMatrix` 完整公开 following / followers 快照。生成 `@LogicalMatrix` 的 100 条直接本地排除与选取，**0 次 hub 网络请求**，实测严格返回 **100/100**（简中与关闭地区匹配均 100），总用时约 1 秒；其它同区账号若候选池扣除其 following/已取 followers 后仍足够，也直接跳过 hub 请求；
  - **数据来源匿名化**：结果卡 `#resSource` 只说明“使用过本工具的账号的公开关注/粉丝列表”，**不列出任何使用过工具的账号 handle**；仅保留站长 `@LogicalMatrix` 的数据说明；
  - 关注 / 粉丝列表共用 30 req/s 限速并发，hub 抓取与粉丝抓取重叠；
  - IndexedDB 缓存：列表 15 分钟、资料 20 分钟；同账号重复生成实测 **0.1 秒完成**（命中内存缓存），冷启动耗时取决于 FxTwitter 分页延迟（每页约 50 条，cursor 顺序翻页）。
  - 个人资料读取并行赛跑多个公开入口并预热缓存：资料条从弹出到补齐实测 **0.3 秒**（重复输入 0.2 秒）；加载态用**渐变底 + 首字母**替代可能 404 的头像图，真实头像加载成功后才淡入，不会再出现破图图标。
  - 大账号保护：关注/粉丝分页按账号规模自适应封顶（粉丝 >2 万时最多 24 页），hub 采样结束后粉丝列表最多再等 850ms 就带着已有数据继续，不会卡在 80%。实测 87k 粉的 `@CuiMao` 约 109 秒完成 100 条。
- **名单置顶规则（仅网页版生成）**：如果生成者**还没有关注 `@LogicalMatrix`**，名单第 1 行会被强制置顶为 `@LogicalMatrix`（带「站长置顶」标签，顶替原第 N 位候选，最终总数仍为 N、不重复）；如果生成者**已经关注了他**，则完全按正常筛选与分数排序，不做任何插队。导出看板运行时无论切换哪种排序，`data-pin` 置顶行始终排在第 1 行。
- **数据源回退与标注（严格回关条件，支持 200000 级目标）**：先读你的 following / followers 与互关 hub；候选不足时依次回退到**站长 @LogicalMatrix 的数据**（互关 hub 清单 + 公开关注/粉丝）、**使用过本工具的账号**的公开关注/粉丝列表、再按公开关注链扩展候选池。所有来源都只保留**严格合格**的账号：蓝V、目标语言区、双方互不关注、粉丝≈关注（比值 0.65–1.55）且简介或帖子有互关/交友信号、发帖 ≥ 5。**绝不用不相干账号凑数**；合格数量不足时如实少给并在结果里提示。来源会显示「数据来源：…」；实测 `@jack`（仅关注 3 人）100 条约 19 秒，来源标为「站长 @LogicalMatrix 的数据（互关 hub 列表 + 公开关注/粉丝）」。
- **严格回关型硬条件（网页 + Python 一致）**：蓝V（verification.verified=true）· 双方互不关注（排除你的 following + followers）· 粉丝/关注比 0.65–1.55 · 简介（或 Python 开启近期帖检查时近期帖）含互关/回关/必回/互fo/follow back 或交友/扩列词 · 非受保护 · 发帖 ≥ 5。没有互关/交友信号、比值偏离或有任一不满足的账号一律不进入名单（包括高目标场景，也不再有任何 relaxed 放宽分支）。
- **双方互不关注（硬条件）**：名单只保留“你没关注他、他也没关注你”的账号；按 id + handle 双重排除 following 与 followers。网页版与 Python `step4_build.py` 同步执行；看板与 CSV 已移除「已关注我」列、统计卡、图例与筛选项。
- **按界面语言切换地区策略 + 可勾选“目标语言地区匹配”**：默认勾选——简体/繁体中文 → 中文区；English → 英语区；日本語 → 日语区；한국어 → 韩语区；Tiếng Việt → 越南语区。**取消勾选后不限语言地区**，全球严格合格的蓝V都纳入；地区判定、互关词/交友词（此时匹配任一支持语言，含西/葡/法/德/印尼等扩展回关词）与看板文案一起切换；回退链路与「未关注站长时首行固定 @LogicalMatrix」规则完全一致。控件为**紧凑胶囊按钮**（约 177×27px，与快捷数量、信任标记同一行，不占独立区块）：小方形勾选框 + “目标语言地区匹配” + 地区徽标（简中 / 全球）；悬停与 aria-label 显示完整说明，选择记住在 localStorage。
- **看板的两个作者卡永远新标签打开**：点击右侧作者资料卡或右下角关注卡，始终在新窗口/新标签打开主页与关注请求，**不会把当前看板页面跳走**；弹窗被拦截时也只用 `target="_blank"` 兜底，不导航当前页。
- **批量打开与区间打开**：工具栏的「打开前 10 个」按当前筛选/排序结果取前 10 个；「打开本页全部」打开当前页；新增可编辑的「打开区间」——`第 [X] – [Y] 个` 两个数字框 + 按钮，按当前筛选/排序结果的位置打开（1 起始，回车也可触发，范围非法会提示）。所有批量打开都在点击事件内同步调用 `window.open`（不再用会被拦截的 `setTimeout`，也不再弹 confirm），每个新标签设置 `opener=null`，被拦截时用 `target="_blank"` 锚点兜底。网页导出与 Python 看板均已同步。
- **置顶只在默认回关信号排序生效**：默认打开看板（回关信号分排序）时 `@LogicalMatrix` 固定第 1 行并显示「站长置顶」标签；切换到加入时间 / 粉丝数 / 比值 / 发帖数 / 获赞数 / 原序号等其它排序时，该行按真实数据参与排序（位置与其它账号一样真实），且不再显示置顶标签；切回回关信号排序恢复置顶。Python 与网页看板一致。
- **看板版面**：导出看板的「回关型蓝V账号名单」标题区域在**左**、「点击关注作者」资料卡在**右**（1024px 以下自动改为标题在上、资料卡在下）；右下角关注卡默认是 54px 圆形小头像，悬停/聚焦时展开成完整关注按钮，不再遮挡图例/表格文字；桌面 / 平板 / 手机全响应式。
- **作者卡固定为 @LogicalMatrix**：无论谁生成名单（包括 `@CuiMao`、`@jack`），左侧作者资料卡与右下角关注卡永远显示 `Logical Matrix / @LogicalMatrix`；网页版与 Python `step5_html.py` 导出的看板都已固定。
- **一键跳转 + 关注请求**：点击任一作者卡 → 同时打开官方关注意图小窗（`550×420`，URL 带嵌入式 Follow Button 的 `original_referer` / `ref_src=twsrc^tfw|twcamp^buttonembed...` 参数）和 `https://x.com/LogicalMatrix` 主页；X 登录态下由 X 的 Follow Web Intent 提交关注/显示确认。网页版与 Python 看板均生效，6 语言 toast 提示。
- **头像墙平滑加载**：首屏先显示骨架闪动；仓库快照先绘制一次（不再先单头像再弹多人），MantleDB 实时账本追加新账号时用淡入淡出切换。
- **高可读性排版**：全站只用两种字体（Newsreader 衬线用于大标题，其余全部 Poppins / 系统中文黑体）；正文 15–18px、标签 12.5px 起、提高对比度，去掉低可读性的细衬线与 9px 小字。
- **编辑式版面**：三步说明为「左侧粘性标题 + 右侧细线编号行」，去掉挤压的卡片网格；安全声明区单独成页、留出 56px 呼吸间距。
- **Q 弹微动效**：标题逐字模糊上浮、跟随鼠标的柔和光斑、输入框磁吸 3D 倾斜与跟随光晕、头像弹入、CTA 点击涟漪、数字步进回弹、顶部滚动进度线、六项指标错峰数字滚动、进度条流光、阶段脉冲、滚动揭示、语言菜单逐项弹出、成功纸屑、滚动头像墙；支持「减少动态效果」系统偏好；响应式适配桌面 / 平板 / 手机。
- **纯静态站点**：GitHub Pages 只托管 `docs/` 里的 HTML/CSS/JS。所有 API 请求从你的浏览器直接发往 `api.fxtwitter.com`，不经过任何中转服务器。
- 实现细节、采样公式、限流、i18n、动效与测试记录：[`docs/WEB.md`](docs/WEB.md)

![当前网页版首页（快捷数量 · 候选池开关 · 地区匹配 · 真实使用统计）](assets/web-home.png)
![2–23 位 · 你的头像与使用过工具的账号组成重叠头像链](assets/web-proof-few.png)
![≥24 位 · 左大 3D 头像球 + 右使用记录介绍（可拖拽惯性旋转）](assets/web-proof-many.png)
![网页版生成结果（总用时胶囊 + 排名预览）](assets/web-result.png)
![编辑式说明与安全区](assets/web-sections.png)
![英文导出的看板（最新版：移动端卡片列表与批量打开面板）](assets/web-dashboard-en.png)

---

## 🔒 安全声明：对你的 X 账号绝对安全

- **对你的 X 账号绝对安全**：全程**不登录 X、不读取 Cookie、不接触密码、不索取 API Key**；不关注、不点赞、不发帖、不改资料。工具从始至终拿不到你的 X 身份，你的账号不会有被风控或凭据泄露的路径。
- **只读公开接口**：数据来自 **FxTwitter 的公开只读 JSON 接口** `https://api.fxtwitter.com`（v2），直接请求 JSON，不抓取 x.com 网页。
- **纯本地运行**：网页版在你的浏览器里完成；脚本版在你自己的电脑上完成；不调用任何大模型，不消耗 token，零服务器中转。
- **只下载到你的电脑**：生成的文件只落到浏览器默认下载目录（本地脚本版落到 `out/`）。

---

## 使用方法（本地脚本 · 3 步）

1. 安装 Python 3.9+，然后 `pip install -r requirements.txt`（只有一个依赖：`requests`）。
2. 运行（账号写你自己的，不带 `@` 也行；数量可省略，默认 2000）：

   ```bash
   python fbh.py LogicalMatrix            # 默认 2000 条
   python fbh.py LogicalMatrix 500        # 500 条
   python fbh.py LogicalMatrix 1000       # 1000 条
   python fbh.py LogicalMatrix 3000       # 3000 条
   ```

   **Windows**：双击 `fbh.cmd` → 输入你的 X 账号 → 输入数量（直接回车 = 2000），跑完自动用浏览器打开看板。
3. 打开 `out/followback_<N>.html`（Chrome / Edge 双击）：**单击任意一行的 `@Handle`、主页 URL、「打开 ↗」或整行空白处，直接跳转到对应的 X 主页**；`out/followback_<N>.csv` 是同一份名单的 CSV 表格。

---

## 更多运行方式：一条命令，只敲 handle + 数量

```bash
python fbh.py LogicalMatrix            # 默认 2000 条
python fbh.py LogicalMatrix 500        # 要 500 条
python fbh.py LogicalMatrix 1000       # 要 1000 条
python fbh.py LogicalMatrix 3000       # 要 3000 条
```

**数量随便改**：在 handle 后面加一个数字就是交付条数；不写默认 **2000**。也可以写 `--count 500` / `--target 3000`，或 `config.json` 里的 `target_n`。输出文件名随数量变化：`followback_500.html`、`followback_500.csv`。

（账号也可以写 `@LogicalMatrix`、`x.com/LogicalMatrix`、纯数字 ID；PowerShell 里 `@` 开头请加引号：`python fbh.py '@LogicalMatrix' 500`。）

```powershell
# Windows 双击 fbh.cmd 也行：先问「你的 X 账号」，再问「How many accounts? [2000]」，
# 直接回车就是 2000；输入 500 / 1000 / 3000 就按这个数量跑，全程自动并自动打开看板。
```

```bash
./fbh LogicalMatrix 500      # macOS / Linux
```

或者安装成命令（可选）：

```bash
pip install -e .
fbh LogicalMatrix 3000       # 装完之后真的只敲这一行
```

> 需要 Python 3.9+ 和 `pip install -r requirements.txt`（只有一个依赖：`requests`）。

---

## 你会得到什么

跑完后 `out/` 里只有 **两个交付物**：

| 交付物 | 文件 | 说明 |
|---|---|---|
| ① HTML 可视化看板 | `out/followback_2000.html` | 双击用 Chrome / Edge 打开；自包含、可离线；**单击任意一行的 `@Handle`、主页 URL、「打开 ↗」或整行空白处 → 新标签页直接打开对应的 X 主页** |
| ② CSV 表格 | `out/followback_2000.csv` | UTF-8 BOM，Excel 直接打开；15 列主表 + 完整简介；按回关信号分降序 |

> 内部工作数据（`out/_data/final_*.json`、`manifest.json`）仅用于生成与自检，不属于交付物；`out/` 已在 `.gitignore` 中排除。

### 看板长什么样（Claude 亮色主题）

- 米白纸感背景 `#faf9f5` + 暖墨色正文 `#3d3929` + 陶土橙主色 `#c96442` + 橄榄绿 `#788c5d`；
- 标题新闻衬线体（Newsreader / 宋体回退），正文 Lora，数据 Poppins + Geist Mono；
- 顶部：左上角是 **X 官方 Logo**（内联 SVG）+ Follow-back Hunter 刊头；下面一行 **左侧是账号资料卡**（顶部「点击关注作者」、头像、昵称、@Handle、Source / Snapshot / Screened / Sort），右侧是大标题 + 说明 + 条件标签；
- 右下角常驻一个悬浮的**关注小卡片**（头像 + `@你的Handle` + X 图标「关注」按钮，点击直达你的 X 主页）—— 滚动、翻页（1/20 → 20/20）、任何一页都在；
- 5 张统计卡：最终名单 · 互关词 · 交友扩列 · 粉丝≈关注 · 粉丝中位数；
- 回关信号分分布条 + 颜色图例（标签/得分/比例条的每种颜色都有说明）；
- 粘性悬浮工具栏（白色圆角卡片）：搜索（昵称/Handle/简介/地区，`/` 聚焦）、分段式 6 个筛选胶囊、7 种排序、每页 50/100/200/500/2000 条、「打开前 10 个」「打开本页全部」「复制 Handle」；
- **响应式表格**：宽屏（≥1528）展示全部 17 列；1527 以下逐级隐藏次要列（获赞数 / 媒体数 / 加入时间 / 地区 → 主页 / 发帖数 → 简介 → 蓝V / 关注数），1366、1024、768 宽度下都不横向溢出、不裁切右侧列；
- 头像 / Logo：左上角固定为 X 官方 Logo；你的头像通过 `me_avatar` 用于资料卡与右下角关注卡。`step_init` 会从公开资料读取 `me_name` / `me_avatar` 写进 `config.json`；也可手动指定 `--me-name "Logical Matrix" --me-avatar path/to/logo.png`（本地图片会转 base64 内嵌，离线可用）。
- **18 列完整信息**：

| # | 列 | 含义 / 颜色 |
|---|---|---|
| 1 | `#` | 按回关信号分排序后的序号 |
| 2 | 昵称 | 纯文字昵称（**不显示候选账号头像**；页头 Logo 用你自己的 `me_avatar`） |
| 3 | Handle | 蓝色下划线 `@xxx`，**点击直达** `https://x.com/xxx` |
| 4 | 主页 | `https://x.com/xxx` 可点击 |
| 5 | 蓝V | Terracotta 徽章 `✓ 蓝V`（`verification.verified = true`） |
| 6 | 粉丝数 | `followers` |
| 7 | 关注数 | `following` |
| 8 | 粉丝/关注比 | 进度条 + 数值；绿 `0.8–1.25`，橙 `0.65–1.55`，灰 = 靠互关词放宽入选 |
| 9 | 发帖数 | `statuses` |
| 10 | 获赞数 | `likes` |
| 11 | 媒体数 | `media_count` |
| 12 | 加入时间 | `joined` → `YYYY-MM` |
| 13 | 地区 | `location` |
| 14 | 简介 | 原文（回车压成空格），3 行截断、悬停看全文 |
| 15 | 回关信号 | 彩色标签：蓝=互关词；紫=交友/扩列；青=站长置顶；灰=粉丝≈关注 |
| 16 | 信号分 | 0–100 色块：橄榄绿 `≥70` 高 / 陶土橙 `55–69` 中 / 暖灰 `<55` 一般 |
| 17 | 已关注我 | Terracotta `是`（对方已在你的 followers 里 → 回关即互关）/ 否 |
| 18 | 操作 | 「打开 ↗」按钮 |

### 三条筛选条件 → 实现

| 你的要求 | 实现 |
|---|---|
| (a) 我没关注过的蓝V | 抓你自己的 `following` 全量做排除表（按 **id + handle 双匹配**）；硬过滤 `verification.verified = true` |
| (b) 关注数≈粉丝数 | `filters.ratio_core = [0.65, 1.55]`；打分里 25 分给「比值贴近 1」 |
| (c) 发过交友贴/互关贴 | 简介关键词命中（互关 / 回关 / 必回 / 互fo / follow back / f4f / 浇友 / 交友 / 扩列…）直接入选；可开启 `check_recent_posts` 扫最近帖正文二次判定 |

此外还要求：中文区（中文主导，剔除日文/韩文主导与日本/韩国地区）、非受保护账号、发帖 ≥ 5、粉丝 ≥ 50。

### 回关信号分（0–100）

| 分项 | 分值 |
|---|---|
| 简介明示互关词 | 45（只有交友/扩列词时 25） |
| 粉丝/关注比贴近 1 | 25 × (1 − min(1, \|ln r\| / ln 1.6)) |
| 近期帖含互关词（`check_recent_posts`，Python 版） | 20 |
| 活跃度（发帖数对数） | 10 |
| 粉丝量级 | 5 |

网页版与 Python 版都只保留**双方互不关注**的账号（你关注的人与关注你的人两边都排除）。

---

## 它是怎么找到这些人的

```
你的 following ──┐
                 ├─→ 排除表（未关注判定）+「已关注我」标记
你的 followers ──┘

你关注的人里筛出 hub（蓝V + 中文 + 简介写互关 + 关注 ≥ 500）
        │
        ├─ /2/profile/{id}/following   每个 hub 抓 7–8k 人
        │
        └─→ 去重候选池（4–5 万人）
                  │
                  ├─ 蓝V？   ├─ 中文区？   ├─ 未关注？   ├─ 粉丝≈关注 / 明示互关？
                  │
                  └─→ 回关信号分排序 ─→ 前 N（默认 2000）─→ HTML 看板 + CSV
```

1. **hub 是「回关意愿」的密度峰值**：简介写「蓝V回关 / 互fo / follow back」的人本身就在做互关，他们关注列表里的账号绝大多数也是来找互关的 —— 所以从 hub 的 following 抽样，命中率远高于全站随机抽样（实测合格率 ≈ 池子的 25%）。
2. **粉丝≈关注 是「谁在回关」的可计算代理量**：500 粉 / 505 关注的号几乎必然手动回关；5 万粉 / 300 关注的号不会。
3. **关键词是显式声明**：写了互关的人等于承诺回关；没写的用比值兜底；再不够就开启近帖扫描。

实测一轮：20 个 hub（每个 7–8k 关注）→ 原始约 15 万行 → 去重 **4.8 万** → 蓝V+中文 ~1.9 万 → **严格回关条件 + 双方互不关注**后合格 **587**（不足 2000 时如实提示，不拿不相干账号凑数）。

数据源是 **FxTwitter 的公开 JSON 接口**（`https://api.fxtwitter.com` v2）：
`/2/profile/{handle}` 或 `/2/profile/id:{数字id}`、`/2/profile/{id}/following|followers`、`/2/profile/{id}/statuses`。
不需要登录，不读浏览器，不碰 cookie。

---

## 流程与参数

`fbh` 会自动跑：`step_init → doctor → step1_me → step2_hubs → step3_hubs → step4_build → step5_html → verify`（可选 `step6_docx`）。

| 步骤 | 做什么 | 产出 |
|---|---|---|
| `step_init` | 问账号/代理/目标人数，现场验号，写 `config.json` | `config.json` |
| `doctor` | 七项自检：Python / requests / 可选包 / config / 网络 / 目录 | 终端报告 |
| `step1_me` | 抓你的 following / followers | `raw/<你>_following.jsonl`、`raw/<你>_followers.jsonl` |
| `step2_hubs` | 从你关注的人里找互关 hub | `hubs.json` |
| `step3_hubs` | 并发抓 hub 的 following，建候选池 | `raw/hub_*.jsonl` |
| `step4_build` | 过滤 + 打分 + 取前 N + 出 CSV + manifest | `out/followback_<N>.csv` |
| `step5_html` | 渲染 Claude 亮色看板 | `out/followback_<N>.html` |
| `verify` | 交付前自检 13 项 | 终端报告 |

常用参数（全部可选）：

```bash
python fbh.py LogicalMatrix --target 2000 --proxy http://127.0.0.1:7897
python fbh.py LogicalMatrix --steps 4,5,7        # 只重算名单 + 重出看板（复用已有 raw）
python fbh.py LogicalMatrix --skip-doctor --no-open
```

配置（`config.json`，通常不用手改）：

| 键 | 默认 | 说明 |
|---|---|---|
| `me_handle` / `me_id` | — | `step_init` 自动写入 |
| `me_name` / `me_avatar` | `""` / `""` | 看板左侧资料卡与右下角关注卡（头像 / 昵称）；step_init 自动从公开资料填，可手改/传 `--me-name`、`--me-avatar` |
| `proxy` / `proxies` | `""` / `[]` | 代理；额外代理在 403/429/451/5xx 时轮换 |
| `rate_per_second` / `rate_per_minute` | `10` / `900` | 全局闸门（接口约 1000 次/分钟/IP） |
| `concurrency` | `6` | 并发 hub 数 |
| `target_n` | `2000` | 交付条数（`fbh handle 500` 会自动写入 500） |
| `hub_limit` / `hub_max_pages` | `20` / `160` | hub 数量 / 每个 hub 抓几页（160×50 ≈ 8000 人） |
| `filters.ratio_core` | `[0.65, 1.55]` | 「粉丝≈关注」区间 |
| `filters.ratio_kw` | `[0.4, 2.5]` | 简介明示互关时放宽的区间 |
| `filters.min_statuses` / `min_followers` | `5` / `50` | 最低门槛 |
| `filters.check_recent_posts` / `posts_check_top` | `false` / `500` | 是否扫近帖找互关词、扫多少个 |
| `outputs` | `csv:true, html:true` 其余 `false` | 只出两个交付物；xlsx / docx / handles / reserve 可选开启 |

**数量不够时**（候选池人数少于你指定的条数）按顺序调：`hub_limit ↑` → `hub_max_pages ↑` → `ratio_core` 放宽到 `[0.55, 1.8]` → 打开 `check_recent_posts`；`step3_hubs.py` 会在目标较大时自动提高 `hub_limit`。

---

## 常见问题

**Q：这到底是脚本还是 Skill？要消耗 token 吗？**
两者都是：`SKILL.md` 是给 AI Agent 读的技能说明，`fbh.py` 是纯本地执行脚本。**跑脚本不需要任何大模型、不消耗 token** —— `python fbh.py LogicalMatrix` 直接本地跑完。

**Q：我平时用 Chrome / Edge 登录着 X，要复制 cookie 吗？**
不用，也不该给。全流程只请求 `api.fxtwitter.com` 的公开 JSON；你可以在一台完全没登录 X 的机器上跑。

**Q：关注列表读不到（私密账号 / 接口 404）怎么办？**
用你自己的 X 数据导出：

```bash
python scripts/step0_import.py --config config.json --kind following data/following.js
python scripts/step0_import.py --config config.json --kind followers data/follower.js
```

也接受一行一个 handle 的 txt / CSV。排除同时按 id 和 handle 匹配，没有 id 也能正常工作。

**Q：为什么有的 `/2/profile/用户名` 返回 404？**
接口对部分用户名查不到，但 `/2/profile/id:数字id` 稳定返回 200。所以抓取一律用 hub 的数字 id；`me_id` 就是兜底。

**Q：抓一半断了？**
重跑同一命令即可：每个列表旁有 `.state.json` 记 cursor，从断点继续，不重复抓。

**Q：数据会不会过期？**
是抓取时刻的快照。重新跑一次 `fbh` 就刷新；数字会变，属正常。

**Q：需要安装浏览器自动化吗？**
不需要。没有 Playwright / Selenium / CDP 依赖。依赖只有 `requests`（`openpyxl`、`python-docx` 仅在做可选 Word/Excel 时才用）。

---

## 仓库结构

```
fbh.py / fbh.cmd / fbh          一键入口（只敲 handle + 数量）
pyproject.toml                  pip install -e . → 命令 `fbh`
config.example.json             配置模板
requirements.txt                requests（仅此一个必需依赖）
SKILL.md                        给 AI Agent 的完整技能说明
SECURITY.md                     安全声明（对你的 X 账号绝对安全）
CHANGELOG.md                    版本记录（当前 26.12.26）
.github/workflows/sync-ledger.yml  每 15 分钟把公开账本同步进仓库
assets/preview.png              看板预览截图
data/used-accounts.json         公开账本（每个用过的 handle / 昵称 / 头像 / 次数）
docs/                           GitHub Pages 站点（纯静态）
  index.html                    网页版首页：输入 handle + 数量 → 自动下载 HTML + CSV
  .nojekyll                     禁用 Jekyll 处理
  DESIGN.md                     看板视觉规范（Claude light tokens）
  WEB.md                        网页版技术说明（采样、并行、缓存、账本、动效、测试）
  data/used-accounts.json       账本的 GitHub Pages 静态副本（页面加载即读）
  assets/site.css               Claude 亮色 UI + Q 弹动效 + 响应式
  assets/app.js                 浏览器端全流程：FxTwitter API、并行抓取、缓存、筛选、i18n、看板生成
  assets/dash-i18n.js           看板 6 语言字典（导出 HTML / CSV 跟随网站语言）
  assets/dashboard-shell.html   导出看板的 HTML 骨架（token 化）
  assets/dashboard.css          导出看板的 Claude 亮色样式（标题左 / 作者卡右）
  assets/dashboard-runtime.js   导出看板的筛选 / 排序 / 分页脚本（i18n）
  assets/logicalmatrix.png      滚动头像墙的固定首位头像
  assets/favicon.svg            X 标志 favicon
scripts/
  sync_ledger.py                从 MantleDB 汇总账本 → 写入 data/ 与 docs/data/
  fx.py                         FxTwitter v2 客户端：限速/预算/代理轮换/id 兜底
  crawl.py                      分页抓取 + cursor 断点续跑
  common.py                     配置、语言判定、筛选、打分
  doctor.py                     七项环境自检
  step_init.py                  引导：账号 → config.json，现场验号
  step0_import.py               从数据导出/文本/CSV 导入关注清单
  step1_me.py                   抓自己 following / followers
  step2_hubs.py                 找互关 hub
  step3_hubs.py                 抓 hub following 建池
  step4_build.py                过滤 + 打分 + CSV + manifest
  step5_html.py                 Claude 亮色看板（主交付）
  step6_docx.py                 可选的 Word 版
  verify.py                     交付前自检
  run_all.py                    全流程串联（--handle）
examples/sample_candidates.csv  输出格式示例（虚构数据）
```

---

## 隐私与边界

- **只读公开数据**：不登录、不写 X、不碰密码与 cookie。
- `raw/` 里是你自己的关注关系和公开账号快照，属于你的个人数据；`.gitignore` 已排除 `raw/`、`out/`、`config.json`、`_data/` —— **提交到 GitHub 前请确认不要把这些目录带上去**。
- 公开账本 `data/used-accounts.json` / `docs/data/used-accounts.json` 只记录使用过网页版的**公开账号信息**（handle、昵称、公开头像 URL、使用次数、最近使用时间），用于滚动头像墙与「多少人用过」统计；这是网页版的公开统计功能，写入 GitHub 仓库后任何人都能查看。
- 名单里的都是公开账号；是否关注、关注多少由你决定。X 对批量关注有频率限制，建议每天 100–200 个、分 5–10 批，被限流就停当天。
- 本项目与 X Corp.、FxTwitter 无关联；接口为第三方公开服务，可能随时变化。

## License

[MIT](LICENSE)
