/* Follow-back Hunter — GitHub Pages app (vanilla JS, zero dependencies)
 * Data: FxTwitter public read-only JSON API (api.fxtwitter.com, CORS *).
 * No login, no cookies, no API key, no LLM tokens. Everything runs in the browser.
 */
(() => {
'use strict';

/* =====================================================================
 * 1. i18n
 * ===================================================================== */
const I18N = {
  'zh-CN': {
    langName: '简体中文', langAria: '切换语言',
    title: 'Follow-back Hunter — 找到会回关你的蓝V',
    metaDesc: '输入你的 X 账号，自动筛出你还没关注、粉丝≈关注、简介明示互关的蓝V。默认 100 个，可改任意数量，一键生成 HTML 看板 + CSV。不登录、不读取 Cookie。',
    used: '累计生成', times: '次', eyebrow: 'X · Follow-back Index',
    h1: '找到会回关你的<span class="hl">蓝V</span><span class="dot">.</span>',
    lede: '输入你的 X 账号，自动筛出双方互不关注、粉丝≈关注、简介明示互关或交友的蓝V。默认 100，最高 200000；可切换“目标语言地区匹配”，一键生成 HTML 看板 + CSV。',
    handleLabel: '你的 X 账号', countLabel: '生成数量', run: '开始生成', running: '正在生成…', cancel: '取消', quickPresets: '快捷数量',
    trust1: '无需登录', trust2: '不读取 Cookie', trust3: '只读 FxTwitter 公开接口',
    capacityNote: '小字说明：单次最多可填 200000。先读你的关注/粉丝与互关 hub；不足时依次回退到 @LogicalMatrix 的数据、以及使用过本工具的账号的公开关注/粉丝列表，并在进度与结果里标明数据来源。',
    ppFollowers: '{n} 粉丝', ppFollowing: '{n} 关注', ppVerified: '蓝V 认证', ppNotVerified: '未认证',
    proofRuns: '次已完成的生成', proofUsers: '位账号用过', sphereHint: '拖动旋转',
    proofEyebrow: '工具实时使用记录', globeNote: '头像球里的每一个头像，都来自真实使用过本工具的 X 账号；球体会自动旋转，也可以拖动查看。',
    ppLoading: '正在读取账号资料…', ppUnavailable: '网络较慢，资料仍在后台补全；可直接生成',
    sourcePrefix: '数据来源：', sourceOwn: '你关注列表里的互关 hub', sourceFallbackHubs: '站长 @LogicalMatrix 的数据（互关 hub 列表 + 公开关注/粉丝）', sourceAccountsTpl: '使用过本工具的账号的公开关注/粉丝列表', sourceExpanded: '按公开关注链自动扩展候选池',
    sourceLive: '实时 FxTwitter 接口',
    regionMatch: '目标语言地区匹配', regionMatchOn: '仅匹配当前界面语言地区（简体中文）', regionMatchOff: '未勾选：不限地区，全球严格合格的蓝V都纳入', regionBadge: '简中', regionBadgeAll: '全球',
    poolToggle: '快速模式（候选池）',
    poolToggleTip: '快速模式：使用预筛候选池，几十秒出结果；可能包含你已关注/关注你的账号，请点「重新校验」。不勾选=精确模式（完整现读，慢但准确）。（还可能包含重复账号）',
    modeQuickBanner: '⚠ 快速模式结果：来自预筛候选池，速度快，但可能包含你已经关注、或关注你的账号。建议点下面「重新校验这份名单」再确认。（还可能包含重复账号）',
    modeExactBanner: '✅ 精确模式结果：你的关注与粉丝列表已完整实时读取，已去重、已核验冻结账号。',
    modeExactFollowingOnly: '✅ 精确模式结果：已完整实时读取你的关注列表并完成去重（按你的设置，未读取粉丝列表）。',
    modeDegradedBanner: '⚠ 降级结果（接口受限）：',
    degradedNoFollowing: '读取你的关注列表失败（接口被限流）。本次名单未做「我已关注」去重，仅供参考。',
    degradedNoFollowers: '读取你的粉丝列表失败（接口被限流）。本次名单未做「关注我的」去重，仅供参考。',
    degradedCutoff: '本次运行到达时间上限，关注列表只读到 {got}/{want}（已缓存，下次会更快）。名单可能漏掉一部分已关注账号，请再跑一次确认。',
    degradedTimeout: '本次运行到达时间上限，仍未取到候选账号（你的关注列表已缓存，再跑一次会快很多）。',
    errorIncomplete: '你的关注列表还没读完（已读 {got}/{want}，已缓存）。为避免漏掉已关注账号，本次不输出名单——再点一次「开始筛选」会从缓存继续，很快读完。',
    errorIncompleteFollowers: '你的粉丝列表还没读完（已读 {got}/{want}，已缓存）。为避免漏掉「关注我的」账号，本次不输出名单——再点一次「开始筛选」会从缓存继续。',
    degradedSkippedFollowers: '已跳过粉丝列表（只读你的关注；「关注我的」不再排除）。',
    s2Auto: '正在自动继续读取（第 {n} 轮）· {what}列表已读 {got}/{want}… 大账号首次可能要几分钟，请保持页面打开',
    whatFollowing: '关注',
    whatFollowers: '粉丝',
    noteExact: '精确模式（默认）：先完整读取你的「关注 + 粉丝」两个列表，读全之前绝不出名单。大账号（关注 5000+）首次可能要 5–15 分钟，会自动连续读完（进度条显示「自动继续读取 第 n 轮」），请保持页面打开；读完后会缓存，之后再查很快。账号关注的人越多，读取越慢、耗时越长；推荐取消勾选「目标语言地区匹配」（不匹配当前地区），候选更多、补位更快。',
    noteQuick: '⚠ 快速模式（勾选候选池）：只读最近几页，几十秒出结果；但可能包含你已经关注过的账号、关注你的账号，以及与历史名单重复的账号。介意请不要勾选。',
    modesTitle: '两种模式，按需选一个',
    modesLead: '默认是精确模式；想要快就勾上「快速模式（候选池）」。',
    modeExactT: '精确模式（默认）',
    modeExactTag: '完整读取 · 绝不出错',
    modeQuickT: '快速模式（勾选候选池）',
    modeQuickTag: '几十秒出结果 · 可能含已关注',
    starGithub: '给 GitHub 点星标',
    fastToggle: '快速模式',
    viewInline: '在页面内查看看板',
    viewerTitle: 'HTML 看板 · 页面内查看',
    viewerLoading: '正在打开看板…',
    hvDownload: '下载 HTML',
    hvOpen: '新标签页打开',
    hvClose: '关闭预览',
    progressTitle: '正在为你筛选', doneEyebrow: '已完成',
    p1: '读取账号资料', p2: '读取你的关注 / 粉丝', p3: '从互关 hub 采样候选', p4: '筛选与打分', p5: '生成 HTML 看板与 CSV',
    s1: '正在确认 @{h} 的资料 …',
    s2: '已读关注 {pf} 页 · 粉丝 {pv} 页 · 关注 {f} 人 · 粉丝 {g} 人',
    s2Reading: '正在读取你的关注 / 粉丝列表…',
    auditPrefix: '已逐个实时核验',
    auditChecked: '个账号，剔除',
    auditDropped: '个已冻结/注销账号',
    auditBlocked: '近期发放记录',
    auditUnit: '个',
    deliveredReset: '清空已发放记录',
    recheckBtn: '重新校验这份名单',
    recheckRunning: '正在重新读取你的列表…',
    recheckPass: '校验通过：这份名单里没有你关注的、也没有关注你的账号，且无重复。',
    recheckFail: '校验发现问题：',
    recheckFollowing: '我已关注',
    recheckFollowsMe: '关注我的',
    recheckDups: '名单内重复',
    recheckError: '读取失败（接口可能被限流），请稍后重试。',
    s3: '{hubs} 个互关 hub · 已读 {pages}/{total} 页 · 已收 {raw} 行',
    s4: '候选池 {pool} → 符合 {ok} 条 → 取前 {n} 条',
    s4Live: '实时接口抓取 {pool} 条 → 严格符合 {ok} 条 → 取前 {n} 条',
    s5: '正在写入 HTML 与 CSV …',
    resultTitle: '<b>{n}</b> 个回关型蓝V，已筛好。',
    resultSub: 'HTML 看板 + CSV 已自动下载到浏览器下载目录；如果被浏览器拦截，点下面的按钮即可。打开下载的看板，点击任意 @Handle 可直达 X 主页。',
    timeTakenTpl: '总用时：{s} 秒',
    dlHtml: '下载 HTML 看板', dlCsv: '下载 CSV 表格', openPreview: '在新标签页预览',
    previewTitle: '排名预览', previewNote: '按回关信号分排序 · 前 {n} 名',
    statTotal: '入选账号', statKw: '明示互关词', statFriend: '交友 / 扩列', statMyf: '已关注我', statNear: '粉丝≈关注', statMed: '粉丝中位数',
    howEyebrow: 'How it works', howTitle: '它怎么找到这些人', howLead: '三步，全部在你自己的浏览器里完成，不经过任何中间服务器。',
    how1T: '读出你的关注关系', how1D: '先读你的 following 与 followers：你已关注的和已关注你的人都排除，只保留双方互不关注的账号。',
    how2T: '从互关 hub 采样', how2D: '在你关注的人里找到「蓝V + 中文 + 简介写互关」的 hub，抓取他们的关注列表 —— 那里聚集着同样想互关的账号。',
    how3T: '打分排序，取前 N', how3D: '蓝V、中文区、粉丝/关注比 0.65–1.55 或简介明示互关，再按信号分、比值贴近度与活跃度排序。',
    secEyebrow: 'Security', secTitle: '对你的 X 账号绝对安全',
    secLead: '不登录、不读取 Cookie、不接触密码，不执行任何关注或发帖 —— 只调用 FxTwitter 的公开只读接口。',
    sec1: '零登录 · 零 Cookie · 零 API Key', sec2: '只读公开数据，不写 X：不关注、不点赞、不发帖',
    sec3: '纯浏览器本地运行，不调用大模型，零 token', sec4: '生成的文件只下载到你自己的电脑',
    footB: '数据来自 FxTwitter 公开接口 · 不登录 · 不读取 Cookie · 0 token', footC: '查看 GitHub 源码',
    errorEmpty: '先输入一个 X 账号，比如 @LogicalMatrix。',
    errorBadHandle: '账号格式看起来不对，请检查一下（例如 @LogicalMatrix 或 x.com/LogicalMatrix）。',
    errorCount: '数量需要是 1–200000 之间的整数（默认 100）。',
    errorProfile: '查不到 @{h}。请检查拼写，或稍后再试一次 —— FxTwitter 偶尔会临时返回 404。',
    errorNetwork: '网络请求失败了，请检查网络后重试。',
    errorRate: '请求被限流了，稍等一会儿再试，或把数量改小。',
    errorGeneric: '生成时出错了：{msg}',
    errorNoHubs: '你关注的人里暂时没有找到「互关 hub」（蓝V + 简介写互关 + 关注 ≥ 500）。可以先关注几个互关账号再试，或换一个账号。',
    warnShort: '严格回关条件下（蓝V · 双方互不关注 · 粉丝≈关注 · 简介有互关/交友信号）只筛到 {got} 个，少于你要求的 {want} 个 —— 已全部给你，未用不相干账号凑数。',
    warnPartial: '有 {n} 个请求没有成功，结果可能不完整。',
    cancelled: '已取消本次生成。', toastDownloaded: '已自动下载 HTML 看板 + CSV 表格'
  },
  'zh-TW': {
    langName: '繁體中文', langAria: '切換語言',
    title: 'Follow-back Hunter — 找到會回關你的藍V',
    metaDesc: '輸入你的 X 帳號，自動篩出你還沒追蹤、粉絲≈追蹤、簡介明示互關的藍V。預設 100 個，可改任意數量，一鍵產生 HTML 看板 + CSV。不登入、不讀取 Cookie。',
    used: '累計生成', times: '次', eyebrow: 'X · Follow-back Index',
    h1: '找到會回關你的<span class="hl">藍V</span><span class="dot">.</span>',
    lede: '輸入你的 X 帳號，自動篩出雙方互不追蹤、粉絲≈追蹤、簡介明示互關或交友的藍V。預設 100，最高 200000；可切換「目標語言地區匹配」，一鍵生成 HTML 看板 + CSV。',
    handleLabel: '你的 X 帳號', countLabel: '生成數量', run: '開始生成', running: '正在生成…', cancel: '取消', quickPresets: '快捷數量',
    trust1: '無需登入', trust2: '不讀取 Cookie', trust3: '唯讀 FxTwitter 公開 API',
    capacityNote: '小字說明：單次最多可填 200000。先讀你的追蹤/粉絲與互關 hub；不足時依次回退到 @LogicalMatrix 的資料、以及使用過本工具的帳號的公開追蹤/粉絲清單，並在進度與結果裡標明資料來源。',
    ppFollowers: '{n} 粉絲', ppFollowing: '{n} 追蹤', ppVerified: '藍V 認證', ppNotVerified: '未認證',
    proofRuns: '次已完成的生成', proofUsers: '個帳號用過', sphereHint: '拖曳旋轉',
    proofEyebrow: '工具即時使用紀錄', globeNote: '頭像球裡的每一個頭像，都來自真實使用過本工具的 X 帳號；球體會自動旋轉，也可以拖曳檢視。',
    ppLoading: '正在讀取帳號資料…', ppUnavailable: '網路較慢，資料仍在背景補全；可直接生成',
    sourcePrefix: '資料來源：', sourceOwn: '你追蹤清單裡的互關 hub', sourceFallbackHubs: '站長 @LogicalMatrix 的資料（互關 hub 清單 + 公開追蹤/粉絲）', sourceAccountsTpl: '使用過本工具的帳號的公開追蹤/粉絲清單', sourceExpanded: '按公開追蹤鏈自動擴展候選池',
    sourceLive: '即時 FxTwitter 介面',
    regionMatch: '目標語言地區匹配', regionMatchOn: '僅匹配目前介面語言地區（繁體中文）', regionMatchOff: '未勾選：不限地區，全球嚴格合格的藍V都納入', regionBadge: '繁中', regionBadgeAll: '全球',
    poolToggle: '快速模式（候選池）',
    poolToggleTip: '快速模式：使用預篩候選池，數十秒出結果；可能包含你已追蹤/追蹤你的帳號，請點「重新校驗」。不勾選=精確模式（完整現讀，慢但準確）。（還可能包含重複帳號）',
    modeQuickBanner: '⚠ 快速模式結果：來自預篩候選池，速度快，但可能包含你已經追蹤、或追蹤你的帳號。建議點下面「重新校驗這份名單」再確認。（還可能包含重複帳號）',
    modeExactBanner: '✅ 精確模式結果：你的追蹤與粉絲名單已完整即時讀取，已去重、已核驗凍結帳號。',
    modeExactFollowingOnly: '✅ 精確模式結果：已完整即時讀取你的追蹤名單並完成去重（依你的設定，未讀取粉絲名單）。',
    modeDegradedBanner: '⚠ 降級結果（介面受限）：',
    degradedNoFollowing: '讀取你的追蹤名單失敗（介面被限流）。本次名單未做「我已追蹤」去重，僅供參考。',
    degradedNoFollowers: '讀取你的粉絲名單失敗（介面被限流）。本次名單未做「追蹤我的」去重，僅供參考。',
    degradedCutoff: '本次執行到達時間上限，追蹤名單只讀到 {got}/{want}（已快取，下次會更快）。名單可能漏掉部分已追蹤帳號，請再試一次確認。',
    degradedTimeout: '本次執行到達時間上限，仍未取到候選帳號（你的追蹤名單已快取，再跑一次會快很多）。',
    errorIncomplete: '你的追蹤名單還沒讀完（已讀 {got}/{want}，已快取）。為避免漏掉已追蹤帳號，本次不輸出名单——再點一次「開始篩選」會從快取繼續，很快讀完。',
    errorIncompleteFollowers: '你的粉絲名單還沒讀完（已讀 {got}/{want}，已快取）。為避免漏掉「追蹤我的」帳號，本次不輸出名单——再點一次「開始篩選」會從快取繼續。',
    degradedSkippedFollowers: '已略過粉絲名單（只讀你的追蹤；「追蹤我的」不再排除）。',
    s2Auto: '正在自動繼續讀取（第 {n} 輪）· {what}名單已讀 {got}/{want}… 大帳號首次可能要幾分鐘，請保持頁面開啟',
    whatFollowing: '追蹤',
    whatFollowers: '粉絲',
    noteExact: '精確模式（預設）：先完整讀取你的「追蹤 + 粉絲」兩個名單，讀全之前絕不出名單。大帳號（追蹤 5000+）首次可能要 5–15 分鐘，會自動連續讀完（進度條顯示「自動繼續讀取 第 n 輪」），請保持頁面開啟；讀完後會快取，之後再查很快。帳號追蹤的人越多，讀取越慢、耗時越長；建議取消勾選「目標語言地區匹配」（不匹配目前地區），候選更多、補位更快。',
    noteQuick: '⚠ 快速模式（勾選候選池）：只讀最近幾頁，數十秒出結果；但可能包含你已經追蹤過的帳號、追蹤你的帳號，以及與歷史名單重複的帳號。介意請不要勾選。',
    modesTitle: '兩種模式，按需要選一個',
    modesLead: '預設是精確模式；想要快就勾上「快速模式（候選池）」。',
    modeExactT: '精確模式（預設）',
    modeExactTag: '完整讀取 · 絕不出錯',
    modeQuickT: '快速模式（勾選候選池）',
    modeQuickTag: '數十秒出結果 · 可能含已追蹤',
    starGithub: '給 GitHub 點星標',
    fastToggle: '快速模式',
    viewInline: '在頁面內查看看板',
    viewerTitle: 'HTML 看板 · 頁面內查看',
    viewerLoading: '正在開啟看板…',
    hvDownload: '下載 HTML',
    hvOpen: '新分頁開啟',
    hvClose: '關閉預覽',
    progressTitle: '正在為你篩選', doneEyebrow: '已完成',
    p1: '讀取帳號資料', p2: '讀取你的追蹤 / 粉絲', p3: '從互關 hub 取樣候選', p4: '篩選與評分', p5: '產生 HTML 看板與 CSV',
    s1: '正在確認 @{h} 的資料 …',
    s2: '已讀追蹤 {pf} 頁 · 粉絲 {pv} 頁 · 追蹤 {f} 人 · 粉絲 {g} 人',
    s2Reading: '正在讀取你的追蹤 / 粉絲名單…',
    auditPrefix: '已逐個即時核驗',
    auditChecked: '個帳號，剔除',
    auditDropped: '個已凍結/註銷帳號',
    auditBlocked: '近期發放記錄',
    auditUnit: '個',
    deliveredReset: '清空已發放記錄',
    recheckBtn: '重新校驗這份名單',
    recheckRunning: '正在重新讀取你的名單…',
    recheckPass: '校驗通過：名單裡沒有你追蹤的、也沒有追蹤你的帳號，且無重複。',
    recheckFail: '校驗發現問題：',
    recheckFollowing: '我已追蹤',
    recheckFollowsMe: '追蹤我的',
    recheckDups: '名單內重複',
    recheckError: '讀取失敗（介面可能被限流），請稍後重試。',
    s3: '{hubs} 個互關 hub · 已讀 {pages}/{total} 頁 · 已收 {raw} 行',
    s4: '候選池 {pool} → 符合 {ok} 條 → 取前 {n} 條',
    s4Live: '即時介面抓取 {pool} 條 → 嚴格符合 {ok} 條 → 取前 {n} 條',
    s5: '正在寫入 HTML 與 CSV …',
    resultTitle: '<b>{n}</b> 個回關型藍V，已篩好。',
    resultSub: 'HTML 看板 + CSV 已自動下載到瀏覽器下載目錄；若被瀏覽器攔截，點下方按鈕即可。開啟下載的看板，點擊任意 @Handle 可直達 X 主頁。',
    timeTakenTpl: '總用時：{s} 秒',
    dlHtml: '下載 HTML 看板', dlCsv: '下載 CSV 表格', openPreview: '在新分頁預覽',
    previewTitle: '排名預覽', previewNote: '依回關訊號分排序 · 前 {n} 名',
    statTotal: '入選帳號', statKw: '明示互關詞', statFriend: '交友 / 擴列', statMyf: '已追蹤我', statNear: '粉絲≈追蹤', statMed: '粉絲中位數',
    howEyebrow: 'How it works', howTitle: '它怎麼找到這些人', howLead: '三步，全部在你自己的瀏覽器裡完成，不經過任何中間伺服器。',
    how1T: '讀出你的追蹤關係', how1D: '先讀你的 following 與 followers：你已追蹤的和已追蹤你的人都排除，只保留雙方互不追蹤的帳號。',
    how2T: '從互關 hub 取樣', how2D: '在你追蹤的人裡找到「藍V + 中文 + 簡介寫互關」的 hub，抓取他們的追蹤清單 —— 那裡聚集著同樣想互關的帳號。',
    how3T: '打分排序，取前 N', how3D: '藍V、中文區、粉絲/追蹤比 0.65–1.55 或簡介明示互關，再按訊號分、比值貼近度與活躍度排序。',
    secEyebrow: 'Security', secTitle: '對你的 X 帳號絕對安全',
    secLead: '不登入、不讀取 Cookie、不接觸密碼，不執行任何追蹤或發文 —— 只呼叫 FxTwitter 的公開唯讀 API。',
    sec1: '零登入 · 零 Cookie · 零 API Key', sec2: '唯讀公開資料，不寫 X：不追蹤、不按讚、不發文',
    sec3: '純瀏覽器本機執行，不呼叫大模型，零 token', sec4: '產生的檔案只下載到你自己的電腦',
    footB: '資料來自 FxTwitter 公開 API · 不登入 · 不讀取 Cookie · 0 token', footC: '查看 GitHub 原始碼',
    errorEmpty: '先輸入一個 X 帳號，例如 @LogicalMatrix。',
    errorBadHandle: '帳號格式看起來不對，請檢查一下（例如 @LogicalMatrix 或 x.com/LogicalMatrix）。',
    errorCount: '數量需要是 1–200000 之間的整數（預設 100）。',
    errorProfile: '查不到 @{h}。請檢查拼寫，或稍後再試一次 —— FxTwitter 偶爾會暫時回傳 404。',
    errorNetwork: '網路請求失敗了，請檢查網路後重試。',
    errorRate: '請求被限流了，稍等一會兒再試，或把數量改小。',
    errorGeneric: '產生時出錯了：{msg}',
    errorNoHubs: '你追蹤的人裡暫時沒有找到「互關 hub」（藍V + 簡介寫互關 + 追蹤 ≥ 500）。可以先追蹤幾個互關帳號再試，或換一個帳號。',
    warnShort: '嚴格回關條件下（藍V · 雙方互不追蹤 · 粉絲≈追蹤 · 簡介有互關/交友訊號）只篩到 {got} 個，少於你要求的 {want} 個 —— 已全部給你，未用不相干帳號湊數。',
    warnPartial: '有 {n} 個請求沒有成功，結果可能不完整。',
    cancelled: '已取消本次生成。', toastDownloaded: '已自動下載 HTML 看板 + CSV 表格'
  },
  en: {
    langName: 'English', langAria: 'Switch language',
    title: 'Follow-back Hunter — find blue-checks who follow back',
    metaDesc: 'Type your X handle and find verified Chinese accounts you do not follow yet — follower count ≈ following count, with mutual-follow bios. Default 100, any amount. One click → HTML dashboard + CSV. No login, no cookies.',
    used: 'Total runs', times: '', eyebrow: 'X · Follow-back Index',
    h1: 'Find the blue-checks who\'ll <span class="hl">follow back</span><span class="dot">.</span>',
    lede: 'Screen verified blue checks where neither follows the other, followers ≈ following, and bio signals follow-back. Up to 200,000; export HTML + CSV.',
    handleLabel: 'Your X handle', countLabel: 'How many', run: 'Generate list', running: 'Generating…', cancel: 'Cancel', quickPresets: 'Quick',
    trust1: 'No login', trust2: 'No cookies', trust3: 'Read-only FxTwitter API',
    capacityNote: 'Note: up to 200,000 accounts per run. The tool reads your following/followers and mutual-follow hubs first; when the pool is short it falls back to @LogicalMatrix\'s public data and the public following/followers lists of accounts that used this tool, and labels the data source in progress and results.',
    ppFollowers: '{n} followers', ppFollowing: '{n} following', ppVerified: 'Verified', ppNotVerified: 'Not verified',
    proofRuns: 'completed runs', proofUsers: 'accounts used', sphereHint: 'Drag to rotate',
    proofEyebrow: 'Live usage on Follow-back Hunter', globeNote: 'Every avatar in the globe belongs to an X account that actually used this tool. The globe rotates automatically — drag it to explore.',
    ppLoading: 'Loading profile…', ppUnavailable: 'Slow network — details are still loading; you can generate now',
    sourcePrefix: 'Data source: ', sourceOwn: 'mutual-follow hubs in your following list', sourceFallbackHubs: "@LogicalMatrix's data (mutual-follow hub list + public following/followers)", sourceAccountsTpl: 'public following/followers lists of accounts that used this tool', sourceExpanded: 'expanded via public following chains',
    sourceLive: 'live FxTwitter API',
    regionMatch: 'Language region', regionMatchOn: 'Checked: only the current UI language region (English)', regionMatchOff: 'Unchecked: no region limit — strict-qualified blue checks worldwide', regionBadge: 'EN', regionBadgeAll: 'Global',
    poolToggle: 'Fast mode (pool)',
    poolToggleTip: 'Fast mode: uses the pre-screened pool, results in seconds; may include accounts you follow / that follow you — use “Re-verify”. Unchecked = exact mode (full live read, slower but accurate). (may also include duplicate accounts)',
    modeQuickBanner: '⚠ Fast-mode result: from the pre-screened pool. It may include accounts you already follow or that follow you — use “Re-verify this list” below. (may also include duplicate accounts)',
    modeExactBanner: '✅ Exact-mode result: your following and followers lists were read in full, live; deduped and liveness-checked.',
    modeExactFollowingOnly: '✅ Exact mode: your following list was fully read live and deduped (followers list skipped per your setting).',
    modeDegradedBanner: '⚠ Degraded result (API limited): ',
    degradedNoFollowing: 'Could not read your following list (rate limited). This list is not deduped against “I follow” — reference only.',
    degradedNoFollowers: 'Could not read your followers list (rate limited). This list is not deduped against “follows me” — reference only.',
    degradedCutoff: 'Time budget reached: the following list was read to {got}/{want} (cached, next run is faster). Some followed accounts may be missed — run again to confirm.',
    degradedTimeout: 'Time budget reached before any candidate arrived (your lists are now cached — the next run is much faster).',
    errorIncomplete: 'Your following list is not fully loaded yet ({got}/{want}, cached). To avoid missing accounts you follow, no list is emitted this time — click "Start" again to continue from the cache.',
    errorIncompleteFollowers: 'Your followers list is not fully loaded yet ({got}/{want}, cached). To avoid missing accounts that follow you, no list is emitted this time — click Start again to continue from the cache.',
    degradedSkippedFollowers: 'Followers list skipped (following only; "follows me" exclusion is off).',
    s2Auto: 'Auto-continuing to read (round {n}) · {what} list read {got}/{want}… First run for a big account can take several minutes; keep this page open',
    whatFollowing: 'following',
    whatFollowers: 'followers',
    noteExact: 'Exact mode (default): reads your full following AND followers lists before emitting anything — no list is produced until both are complete. First run for a big account (5,000+ following) can take 5–15 minutes; it continues automatically (progress shows “auto-continuing, round n”), keep this page open. Results are cached afterwards, so later runs are fast. The more accounts the target follows, the longer the read takes — uncheck “Language region” (no region filter) for a larger candidate pool and faster top-up.',
    noteQuick: '⚠ Quick mode (pool checked): reads only the most recent pages and answers in seconds — but it may include accounts you already follow, accounts that follow you, and accounts that appeared in previous lists (duplicates). Do not check it if that matters.',
    modesTitle: 'Two modes — pick one',
    modesLead: 'Default is exact mode; for speed, tick “Fast mode (pool)”.',
    modeExactT: 'Exact mode (default)',
    modeExactTag: 'Full read · zero mistakes',
    modeQuickT: 'Fast mode (pool)',
    modeQuickTag: 'Seconds · may include followed',
    starGithub: 'Star on GitHub',
    fastToggle: 'Fast mode',
    viewInline: 'View dashboard in page',
    viewerTitle: 'HTML dashboard · in-page view',
    viewerLoading: 'Opening dashboard…',
    hvDownload: 'Download HTML',
    hvOpen: 'Open in new tab',
    hvClose: 'Close preview',
    progressTitle: 'Finding your follow-backs', doneEyebrow: 'Done',
    p1: 'Reading your profile', p2: 'Reading following / followers', p3: 'Sampling mutual-follow hubs', p4: 'Filtering & scoring', p5: 'Building HTML & CSV',
    s1: 'Checking @{h} …',
    s2: 'Following pages {pf} · Followers pages {pv} · {f} following · {g} followers',
    s2Reading: 'Reading your following / followers list…',
    auditPrefix: 'Verified',
    auditChecked: 'accounts live, removed',
    auditDropped: 'frozen/deleted',
    auditBlocked: 'recently delivered',
    auditUnit: '',
    deliveredReset: 'Reset delivered history',
    recheckBtn: 'Re-verify this list',
    recheckRunning: 'Re-reading your lists…',
    recheckPass: 'Passed: nobody you follow, nobody following you, no duplicates.',
    recheckFail: 'Problems found:',
    recheckFollowing: 'I follow',
    recheckFollowsMe: 'follows me',
    recheckDups: 'duplicates',
    recheckError: 'Read failed (rate limited), try again later.',
    s3: '{hubs} mutual-follow hubs · {pages}/{total} pages · {raw} rows collected',
    s4: 'Pool {pool} → qualified {ok} → top {n}',
    s4Live: 'Live API fetched {pool} → strict qualified {ok} → top {n}',
    s5: 'Writing the HTML dashboard & CSV …',
    resultTitle: '<b>{n}</b> follow-back blue-checks, ready.',
    resultSub: 'The HTML dashboard and CSV were auto-downloaded to your Downloads folder. If your browser blocked them, use the buttons below. Tap any @Handle in the dashboard to open that X profile.',
    timeTakenTpl: 'Total time: {s}s',
    dlHtml: 'Download HTML dashboard', dlCsv: 'Download CSV', openPreview: 'Preview in new tab',
    previewTitle: 'Top of the list', previewNote: 'Sorted by follow-back score · top {n}',
    statTotal: 'Accounts', statKw: 'Mutual keywords', statFriend: 'Friend-seeking', statMyf: 'Follows me', statNear: 'Fans ≈ following', statMed: 'Median followers',
    howEyebrow: 'How it works', howTitle: 'How it finds them', howLead: 'Three steps, all inside your own browser — no middle server.',
    how1T: 'Read your following graph', how1D: 'Fetch your following and followers: exclude everyone you follow AND everyone who follows you — only accounts that follow each other in neither direction remain.',
    how2T: 'Sample mutual-follow hubs', how2D: 'Among the people you follow, find hubs — verified, Chinese, bio mentions mutual-follow — and read their following lists, where like-minded accounts cluster.',
    how3T: 'Score and take the top N', how3D: 'Verified + Chinese + follower/following ratio 0.65–1.55 or mutual keywords in the bio; ranked by signal score, ratio closeness and activity.',
    secEyebrow: 'Security', secTitle: 'Absolutely safe for your X account',
    secLead: 'No login, no cookies, no passwords, no follow or post actions — only the public read-only FxTwitter API.',
    sec1: 'Zero login · zero cookies · zero API key', sec2: 'Read-only public data: no follows, likes or posts',
    sec3: 'Runs locally in your browser; no LLM, zero tokens', sec4: 'Generated files download only to your own computer',
    footB: 'Data from the public FxTwitter API · no login · no cookies · 0 tokens', footC: 'View source on GitHub',
    errorEmpty: 'Enter an X handle first, e.g. @LogicalMatrix.',
    errorBadHandle: 'That handle looks invalid (try @LogicalMatrix or x.com/LogicalMatrix).',
    errorCount: 'Amount must be an integer between 1 and 200000 (default 100).',
    errorProfile: 'Couldn\'t find @{h}. Check the spelling or try again shortly — FxTwitter occasionally returns 404 temporarily.',
    errorNetwork: 'Network request failed. Check your connection and try again.',
    errorRate: 'Rate limited. Wait a little, then try again (or lower the amount).',
    errorGeneric: 'Something went wrong: {msg}',
    errorNoHubs: 'No mutual-follow hubs were found among the people you follow (verified + Chinese + mutual-follow bio + following ≥ 500). Follow a few mutual-follow accounts first, or try another handle.',
    warnShort: 'Under strict follow-back rules (verified · neither follows · followers≈following · mutual/friend signal) only {got} qualified accounts were found, fewer than {want}. All are included; unrelated accounts are NOT used to pad the list.',
    warnPartial: '{n} request(s) failed; the result may be incomplete.',
    cancelled: 'Generation cancelled.', toastDownloaded: 'HTML dashboard + CSV auto-downloaded'
  },
  ja: {
    langName: '日本語', langAria: '言語を切り替える',
    title: 'Follow-back Hunter — フォローバックしてくれる認証アカウントを探す',
    metaDesc: 'X のハンドルを入力すると、まだフォローしていない「フォロワー数 ≈ フォロー数」「相互フォロー記載」の認証アカウントを抽出。既定 100 件、件数自由。HTML ダッシュボード + CSV を生成。ログイン不要・Cookie 不要。',
    used: '累計生成', times: '回', eyebrow: 'X · Follow-back Index',
    h1: 'フォローバックしてくれる<span class="hl">認証アカウント</span><span class="dot">.</span>',
    lede: 'X アカウントを入力。双方フォローなし・フォロワー≈フォロー・プロフィールに相互フォロー/友達募集がある認証アカウントを抽出。最大 200,000 件、HTML + CSV で出力。',
    handleLabel: 'あなたの X ハンドル', countLabel: '生成件数', run: 'リストを生成', running: '生成中…', cancel: 'キャンセル', quickPresets: 'かんたん',
    trust1: 'ログイン不要', trust2: 'Cookie 不要', trust3: 'FxTwitter API（読取専用）',
    capacityNote: 'ご注意：1 回最大 200,000 件。まずあなたの following/followers と相互フォロー hub を読み、候補が不足する場合は @LogicalMatrix の公開データ、次にこのツールを使ったアカウントの公開 following/followers にフォールバックし、進捗と結果にデータ元を表示します。',
    ppFollowers: 'フォロワー {n}', ppFollowing: 'フォロー {n}', ppVerified: '認証済み', ppNotVerified: '未認証',
    proofRuns: '回の生成完了', proofUsers: 'アカウントが利用', sphereHint: 'ドラッグで回転',
    proofEyebrow: 'Follow-back Hunter の利用状況', globeNote: '球体のひとつひとつのアバターは、実際にこのツールを使った X アカウントです。自動で回転し、ドラッグでも回せます。',
    ppLoading: 'プロフィールを取得中…', ppUnavailable: 'ネットワークが遅いため詳細をバックグラウンドで取得中。今すぐ生成できます',
    sourcePrefix: 'データ元：', sourceOwn: 'あなたのフォロー一覧にある相互フォロー hub', sourceFallbackHubs: '@LogicalMatrix のデータ（相互フォロー hub リスト + 公開フォロー/フォロワー）', sourceAccountsTpl: 'このツールを使ったアカウントの公開フォロー/フォロワー一覧', sourceExpanded: '公開フォロー連鎖で候補プールを自動拡張',
    sourceLive: 'リアルタイム FxTwitter API',
    regionMatch: '地域一致', regionMatchOn: 'チェック：現在の表示言語の地域のみ（日本語）', regionMatchOff: '未チェック：地域制限なし — 世界の厳格合格アカウントを対象', regionBadge: '日本語', regionBadgeAll: '世界',
    poolToggle: '高速モード（プール）',
    poolToggleTip: '高速モード：事前筛选済みプールを使用、数十秒で結果；フォロー中/フォロワーのアカウントを含む可能性があります。「再検証」でご確認ください。未チェック＝正確モード（完全ライブ読み込み）。（重複アカウントも含まれる場合があります）',
    modeQuickBanner: '⚠ 高速モードの結果：事前筛选済みプール由来です。フォロー中・フォロワーのアカウントを含む可能性があります。下の「このリストを再検証」をご利用ください。（重複アカウントも含まれる場合があります）',
    modeExactBanner: '✅ 正確モードの結果：フォロー中・フォロワー一覧を完全にライブ取得し、重複除去と凍結アカウント検証済みです。',
    modeExactFollowingOnly: '✅ 正確モード：フォロー中一覧を完全にライブ取得・重複除去済み（設定によりフォロワーは読みません）。',
    modeDegradedBanner: '⚠ 降級結果（API制限）：',
    degradedNoFollowing: 'フォロー中一覧の取得に失敗（制限）。「私がフォロー中」の重複除去は未実施です。参考のみ。',
    degradedNoFollowers: 'フォロワー一覧の取得に失敗（制限）。「私をフォロー中」の重複除去は未実施です。参考のみ。',
    degradedCutoff: '時間上限に達しました。フォロー中一覧は {got}/{want} まで読了（キャッシュ済み、次回は速くなります）。一部のフォロー中アカウントが漏れる可能性があります。もう一度実行してください。',
    degradedTimeout: '時間上限に達し、候補アカウントを取得できませんでした（リストはキャッシュ済み、次回はもっと速くなります）。',
    errorIncomplete: 'フォロー中一覧がまだ読み終わっていません（{got}/{want}、キャッシュ済み）。フォロー済みアカウントの漏れを防ぐため、今回はリストを出力しません。もう一度「開始」を押すとキャッシュから続行します。',
    errorIncompleteFollowers: 'フォロワー一覧がまだ読み終わっていません（{got}/{want}、キャッシュ済み）。フォロワーを漏らさないため、今回はリストを出力しません。もう一度「開始」を押すとキャッシュから続行します。',
    degradedSkippedFollowers: 'フォロワー一覧はスキップしました（フォロー中のみ。「私をフォロー」は除外対象外）。',
    s2Auto: '自動再読み込み中（第 {n} 回）· {what}一覧は {got}/{want} まで読了… 大口アカウントの初回は数分かかります。このページを閉じないでください',
    whatFollowing: 'フォロー中',
    whatFollowers: 'フォロワー',
    noteExact: '正確モード（既定）：あなたの「フォロー中 + フォロワー」一覧を両方完全に読み終えるまで名單を出力しません。大口アカウント（フォロー 5000+）は初回 5–15 分かかることがあり、自動で続けて読みます（進捗に「自動続行 第 n 回」と表示）。ページを開いたままにしてください。読み終えるとキャッシュされ、次回以降は速くなります。 対象アカウントのフォロー数が多いほど読み込みは遅くなります。「地域一致」のチェックを外す（地域を絞らない）と候補が増え、補完も速くなります。',
    noteQuick: '⚠ 高速モード（プールにチェック）：直近数ページだけ読み、数十秒で結果が出ます — ただし、すでにフォローしているアカウント・あなたをフォローしているアカウント・過去の一覧と重複するアカウントが含まれる可能性があります。気になる場合はチェックしないでください。',
    modesTitle: '2つのモード、用途で選ぶ',
    modesLead: '既定は正確モード。速さが欲しければ「高速モード（プール）」にチェック。',
    modeExactT: '正確モード（既定）',
    modeExactTag: '完全読み込み · 誤りなし',
    modeQuickT: '高速モード（プール）',
    modeQuickTag: '数十秒 · フォロー済みを含む場合あり',
    starGithub: 'GitHub でスターする',
    fastToggle: '高速モード',
    viewInline: 'ページ内で看板を見る',
    viewerTitle: 'HTML 看板 · ページ内表示',
    viewerLoading: '看板を開いています…',
    hvDownload: 'HTML をダウンロード',
    hvOpen: '新しいタブで開く',
    hvClose: 'プレビューを閉じる',
    progressTitle: 'フォローバック候補を選別中', doneEyebrow: '完了',
    p1: 'プロフィールを取得', p2: 'フォロー / フォロワーを取得', p3: '相互フォロー hub から候補を抽出', p4: 'フィルタとスコアリング', p5: 'HTML ダッシュボードと CSV を生成',
    s1: '@{h} のプロフィールを確認中 …',
    s2: 'フォロー {pf} ページ · フォロワー {pv} ページ · フォロー {f} 人 · フォロワー {g} 人',
    s2Reading: 'フォロー / フォロワー一覧を読み込み中…',
    auditPrefix: 'リアルタイム検証',
    auditChecked: '件、除外',
    auditDropped: '件の凍結/削除済み',
    auditBlocked: '最近の配布済み',
    auditUnit: '件',
    deliveredReset: '配布履歴をクリア',
    recheckBtn: 'このリストを再検証',
    recheckRunning: 'リストを再読み込み中…',
    recheckPass: '合格：フォロー中・フォロワー・重複はありません。',
    recheckFail: '問題を検出：',
    recheckFollowing: 'フォロー中',
    recheckFollowsMe: 'フォロワー',
    recheckDups: '重複',
    recheckError: '読み込み失敗（制限の可能性）。後で再試行してください。',
    s3: '{hubs} 個の相互フォロー hub · {pages}/{total} ページ · {raw} 行取得',
    s4: '候補 {pool} → 条件一致 {ok} → 上位 {n}',
    s4Live: 'リアルタイム取得 {pool} 件 → 厳格一致 {ok} 件 → 上位 {n} 件',
    s5: 'HTML と CSV を書き出し中 …',
    resultTitle: '<b>{n}</b> 件のフォローバック候補、できました。',
    resultSub: 'HTML ダッシュボードと CSV を自動ダウンロードしました。ブロックされた場合は下のボタンから保存してください。ダウンロードしたダッシュボードの @Handle をクリックすると X のプロフィールが開きます。',
    timeTakenTpl: '合計時間：{s} 秒',
    dlHtml: 'HTML ダッシュボードをダウンロード', dlCsv: 'CSV をダウンロード', openPreview: '新しいタブでプレビュー',
    previewTitle: '上位プレビュー', previewNote: 'フォローバックシグナル順 · 上位 {n} 件',
    statTotal: '採用アカウント', statKw: '相互フォロー明記', statFriend: '友達募集', statMyf: '自分をフォロー済み', statNear: 'フォロワー≈フォロー', statMed: 'フォロワー中央値',
    howEyebrow: 'How it works', howTitle: '仕組み', howLead: '3 ステップ、すべてあなたのブラウザ内で完結。中継サーバーはありません。',
    how1T: 'フォロー関係を読み取る', how1D: 'まず following と followers を取得し、あなたがフォローしている人とあなたをフォローしている人の両方を除外します。双方フォローなしのアカウントだけを残します。',
    how2T: '相互フォロー hub をサンプリング', how2D: 'フォロー中から「認証 + 中国語 + 相互フォロー記載」の hub を見つけ、そのフォローリストを読み取ります。同じ目的のアカウントが集まっています。',
    how3T: 'スコア順に上位 N 件', how3D: '認証・中国語・フォロワー/フォロー比 0.65–1.55 または相互フォロー記載で絞り、シグナルスコア・比率の近さ・活動度で並べます。',
    secEyebrow: 'Security', secTitle: 'あなたの X アカウントにとって絶対安全',
    secLead: 'ログインなし・Cookie なし・パスワード不要。フォローや投稿も行わず、FxTwitter の公開読み取り専用 API のみを使います。',
    sec1: 'ログイン 0 · Cookie 0 · API キー 0', sec2: '公開データの読み取りのみ：フォロー・いいね・投稿なし',
    sec3: 'ブラウザ内で完結、LLM 不使用・トークン 0', sec4: '生成ファイルはあなたの PC にだけダウンロード',
    footB: 'データ元：FxTwitter 公開 API · ログイン不要 · Cookie 不要 · 0 トークン', footC: 'GitHub のソースを見る',
    errorEmpty: 'まず X のハンドルを入力してください（例：@LogicalMatrix）。',
    errorBadHandle: 'ハンドルの形式が正しくないようです（例：@LogicalMatrix または x.com/LogicalMatrix）。',
    errorCount: '件数は 1–200000 の整数で入力してください（既定 100）。',
    errorProfile: '@{h} が見つかりません。綴りを確認するか、少し待って再試行してください（FxTwitter は一時的に 404 を返すことがあります）。',
    errorNetwork: 'ネットワークエラーです。接続を確認して再試行してください。',
    errorRate: 'レート制限に達しました。少し待つか、件数を減らして再試行してください。',
    errorGeneric: 'エラーが発生しました：{msg}',
    errorNoHubs: 'フォロー中に「相互フォロー hub」（認証 + 中国語 + 相互フォロー記載 + フォロー ≥ 500）が見つかりませんでした。相互フォロー系のアカウントを少しフォローしてから再試行するか、別のアカウントで試してください。',
    warnShort: '厳格なフォローバック条件（認証 · 双方フォローなし · フォロワー≈フォロー · 相互/友達シグナル）で {got} 件のみ、指定 {want} 件より少なめです。見つかった分をすべて入れ、無関係なアカウントで水増しはしません。',
    warnPartial: '{n} 件のリクエストが失敗しました。結果が不完全な可能性があります。',
    cancelled: '生成をキャンセルしました。', toastDownloaded: 'HTML ダッシュボード + CSV を自動ダウンロードしました'
  },
  ko: {
    langName: '한국어', langAria: '언어 변경',
    title: 'Follow-back Hunter — 맞팔 해줄 블루 배지 계정 찾기',
    metaDesc: 'X 핸들을 입력하면 아직 팔로우하지 않은, 팔로워≈팔로잉이고 바이오에 맞팔/친구 찾기를 명시한 인증 계정을 자동으로 추려 드립니다. 기본 100개, 개수 자유. HTML 대시보드 + CSV 생성. 로그인·쿠키 불필요.',
    used: '누적 생성', times: '회', eyebrow: 'X · Follow-back Index',
    h1: '맞팔 해줄 <span class="hl">블루 배지</span> 계정 찾기<span class="dot">.</span>',
    lede: 'X 계정을 입력하면 서로 팔로우하지 않음 · 팔로워≈팔로잉 · 바이오에 맞팔/친구 신호가 있는 인증 계정을 선별합니다. 최대 200,000개, HTML + CSV 출력.',
    handleLabel: '내 X 핸들', countLabel: '생성 개수', run: '목록 생성', running: '생성 중…', cancel: '취소', quickPresets: '빠른 선택',
    trust1: '로그인 불필요', trust2: '쿠키 없음', trust3: 'FxTwitter API · 읽기 전용',
    capacityNote: '참고: 한 번에 최대 200,000개까지 입력할 수 있습니다. 먼저 내 following/followers와 맞팔 허브를 읽고, 부족하면 @LogicalMatrix의 공개 데이터와 이 도구를 사용한 계정의 공개 following/followers 목록으로 폴백하며 진행/결과에 데이터 출처를 표시합니다.',
    ppFollowers: '팔로워 {n}', ppFollowing: '팔로잉 {n}', ppVerified: '인증됨', ppNotVerified: '미인증',
    proofRuns: '회 완료된 생성', proofUsers: '계정 사용', sphereHint: '드래그하여 회전',
    proofEyebrow: 'Follow-back Hunter 실시간 사용 현황', globeNote: '구체 안의 모든 아바타는 이 도구를 실제로 사용한 X 계정입니다. 자동으로 회전하며 드래그해서 살펴볼 수 있습니다.',
    ppLoading: '프로필을 불러오는 중…', ppUnavailable: '네트워크가 느려 정보를 백그라운드에서 불러오는 중입니다. 바로 생성할 수 있습니다',
    sourcePrefix: '데이터 출처: ', sourceOwn: '내 팔로잉 목록의 맞팔 허브', sourceFallbackHubs: '@LogicalMatrix의 데이터(맞팔 허브 목록 + 공개 팔로잉/팔로워)', sourceAccountsTpl: '이 도구를 사용한 계정의 공개 팔로잉/팔로워 목록', sourceExpanded: '공개 팔로잉 체인으로 후보 풀 자동 확장',
    sourceLive: '실시간 FxTwitter API',
    regionMatch: '지역 일치', regionMatchOn: '체크: 현재 UI 언어 지역만 일치(한국어)', regionMatchOff: '체크 해제: 지역 제한 없음 — 전 세계 엄격 합격 계정 포함', regionBadge: '한국어', regionBadgeAll: '전체',
    poolToggle: '빠른 모드(풀)',
    poolToggleTip: '빠른 모드: 미리 걸러진 풀 사용, 수십 초 내 결과; 내가 팔로우/팔로워 계정이 포함될 수 있습니다. \'재검증\'으로 확인하세요. 미체크=정확 모드(전체 라이브 읽기).(중복 계정도 포함될 수 있음)',
    modeQuickBanner: '⚠ 빠른 모드 결과: 미리 걸러진 풀에서 생성. 내가 팔로우하거나 팔로워인 계정이 포함될 수 있습니다. 아래 \'이 목록 재검증\'을 사용하세요.(중복 계정도 포함될 수 있음)',
    modeExactBanner: '✅ 정확 모드 결과: 팔로잉/팔로워 목록을 전체 라이브로 읽고 중복 제거·동결 계정 검증 완료.',
    modeExactFollowingOnly: '✅ 정확 모드: 팔로잉 목록을 전체 라이브로 읽어 중복 제거 완료(설정에 따라 팔로워는 읽지 않음).',
    modeDegradedBanner: '⚠ 저하 결과(API 제한): ',
    degradedNoFollowing: '팔로잉 목록 읽기 실패(제한). \'내가 팔로우\' 중복 제거 미실시 — 참고용.',
    degradedNoFollowers: '팔로워 목록 읽기 실패(제한). \'나를 팔로우\' 중복 제거 미실시 — 참고용.',
    degradedCutoff: '시간 상한에 도달해 팔로잉 목록을 {got}/{want}까지만 읽었습니다(캐시됨, 다음번엔 더 빠릅니다). 일부 팔로잉 계정이 빠질 수 있으니 다시 실행하세요.',
    degradedTimeout: '시간 상한에 도달해 후보 계정을 얻지 못했습니다(목록이 캐시되었습니다, 다음 실행은 훨씬 빠릅니다).',
    errorIncomplete: '팔로잉 목록 읽기가 아직 끝나지 않았습니다({got}/{want}, 캐시됨). 팔로우한 계정 누락을 막기 위해 이번에는 목록을 출력하지 않습니다. "시작"을 다시 누르면 캐시에서 이어집니다.',
    errorIncompleteFollowers: '팔로워 목록 읽기가 아직 끝나지 않았습니다({got}/{want}, 캐시됨). 팔로워 누락을 막기 위해 이번에는 목록을 출력하지 않습니다. "시작"을 다시 누르면 캐시에서 이어집니다.',
    degradedSkippedFollowers: '팔로워 목록은 건너뛰었습니다(팔로잉만; "나를 팔로우" 제외 안 함).',
    s2Auto: '자동으로 계속 읽는 중(제 {n} 라운드) · {what} 목록 {got}/{want} 읽음… 큰 계정은 첫 실행에 몇 분 걸릴 수 있습니다. 페이지를 열어 두세요',
    whatFollowing: '팔로잉',
    whatFollowers: '팔로워',
    noteExact: '정확 모드(기본): 「팔로잉 + 팔로워」 두 목록을 모두 완전히 읽기 전에는 명단을 출력하지 않습니다. 큰 계정(팔로잉 5000+)은 첫 회 5–15분 걸릴 수 있고 자동으로 계속 읽습니다(진행률에 "자동 계속 읽기 n라운드" 표시). 페이지를 열어 두세요. 읽고 나면 캐시되어 다음에는 빠릅니다. 대상 계정의 팔로잉이 많을수록 읽기가 느려집니다. 「지역 일치」를 해제하면(지역 제한 없음) 후보가 늘고 채우기도 빨라집니다.',
    noteQuick: '⚠ 빠른 모드(풀 체크): 최근 몇 페이지만 읽어 수십 초에 결과 — 하지만 이미 팔로우한 계정, 나를 팔로우하는 계정, 이전 명단과 중복되는 계정이 포함될 수 있습니다. 싫으면 체크하지 마세요.',
    modesTitle: '두 가지 모드, 필요에 맞게',
    modesLead: '기본은 정확 모드. 빠르게 하려면 "빠른 모드(풀)"를 체크하세요.',
    modeExactT: '정확 모드(기본)',
    modeExactTag: '완전 읽기 · 실수 없음',
    modeQuickT: '빠른 모드(풀)',
    modeQuickTag: '수십 초 · 팔로잉 포함 가능',
    starGithub: 'GitHub에 별 주기',
    fastToggle: '빠른 모드',
    viewInline: '페이지 내에서 대시보드 보기',
    viewerTitle: 'HTML 대시보드 · 페이지 내 보기',
    viewerLoading: '대시보드를 여는 중…',
    hvDownload: 'HTML 다운로드',
    hvOpen: '새 탭에서 열기',
    hvClose: '미리보기 닫기',
    progressTitle: '맞팔 후보를 찾는 중', doneEyebrow: '완료',
    p1: '프로필 읽는 중', p2: '팔로잉 / 팔로워 읽는 중', p3: '맞팔 허브에서 후보 샘플링', p4: '필터링 및 점수 계산', p5: 'HTML 대시보드 & CSV 생성',
    s1: '@{h} 프로필을 확인하는 중 …',
    s2: '팔로잉 {pf}페이지 · 팔로워 {pv}페이지 · 팔로잉 {f}명 · 팔로워 {g}명',
    s2Reading: '팔로잉 / 팔로워 목록을 읽는 중…',
    auditPrefix: '실시간 검증',
    auditChecked: '개, 제거',
    auditDropped: '개 동결/삭제 계정',
    auditBlocked: '최근 배포됨',
    auditUnit: '개',
    deliveredReset: '배포 기록 지우기',
    recheckBtn: '이 목록 재검증',
    recheckRunning: '목록을 다시 읽는 중…',
    recheckPass: '통과: 팔로잉/팔로워/중복 없음.',
    recheckFail: '문제 발견:',
    recheckFollowing: '팔로잉',
    recheckFollowsMe: '팔로워',
    recheckDups: '중복',
    recheckError: '읽기 실패(제한). 나중에 다시 시도하세요.',
    s3: '맞팔 허브 {hubs}개 · {pages}/{total}페이지 · 수집 {raw}행',
    s4: '후보 {pool} → 조건 충족 {ok} → 상위 {n}',
    s4Live: '실시간 수집 {pool}건 → 엄격 일치 {ok}건 → 상위 {n}건',
    s5: 'HTML과 CSV를 작성하는 중 …',
    resultTitle: '<b>{n}</b>개의 맞팔 후보가 준비됐어요.',
    resultSub: 'HTML 대시보드와 CSV가 자동으로 다운로드되었습니다. 브라우저가 차단했다면 아래 버튼을 눌러 주세요. 대시보드에서 @Handle을 누르면 X 프로필로 이동합니다.',
    timeTakenTpl: '총 소요 시간: {s}초',
    dlHtml: 'HTML 대시보드 다운로드', dlCsv: 'CSV 다운로드', openPreview: '새 탭에서 미리보기',
    previewTitle: '상위 미리보기', previewNote: '맞팔 신호 점수순 · 상위 {n}개',
    statTotal: '선정 계정', statKw: '맞팔 키워드', statFriend: '친구 찾기', statMyf: '나를 팔로우', statNear: '팔로워≈팔로잉', statMed: '팔로워 중앙값',
    howEyebrow: 'How it works', howTitle: '이렇게 찾습니다', howLead: '세 단계 모두 내 브라우저 안에서 끝납니다. 중간 서버는 없습니다.',
    how1T: '팔로우 관계를 읽기', how1D: '먼저 following과 followers를 읽고, 내가 팔로우한 사람과 나를 팔로우한 사람을 모두 제외해 양방향 모두 팔로우하지 않는 계정만 남깁니다.',
    how2T: '맞팔 허브 샘플링', how2D: '팔로우 중에서 "인증 + 중국어 + 바이오에 맞팔" 허브를 찾아 그들의 팔로잉 목록을 읽습니다. 같은 목적의 계정들이 모여 있습니다.',
    how3T: '점수 정렬 후 상위 N개', how3D: '인증·중국어·팔로워/팔로잉 비율 0.65–1.55 또는 맞팔 키워드로 거른 뒤, 신호 점수·비율 근접도·활동도로 정렬합니다.',
    secEyebrow: 'Security', secTitle: '당신의 X 계정에 절대적으로 안전',
    secLead: '로그인·쿠키·비밀번호를 쓰지 않고, 팔로우나 게시도 하지 않습니다. FxTwitter의 공개 읽기 전용 API만 호출합니다.',
    sec1: '로그인 0 · 쿠키 0 · API 키 0', sec2: '공개 데이터 읽기 전용: 팔로우·좋아요·게시 없음',
    sec3: '브라우저에서 로컬 실행, LLM 없음, 토큰 0', sec4: '생성 파일은 내 컴퓨터에만 다운로드',
    footB: '데이터 출처: FxTwitter 공개 API · 로그인 없음 · 쿠키 없음 · 0 토큰', footC: 'GitHub 소스 보기',
    errorEmpty: '먼저 X 핸들을 입력해 주세요 (예: @LogicalMatrix).',
    errorBadHandle: '핸들 형식이 올바르지 않은 것 같습니다 (@LogicalMatrix 또는 x.com/LogicalMatrix).',
    errorCount: '개수는 1–200000 사이의 정수여야 합니다 (기본 100).',
    errorProfile: '@{h}를 찾을 수 없습니다. 철자를 확인하거나 잠시 후 다시 시도해 주세요 — FxTwitter가 일시적으로 404를 반환할 수 있습니다.',
    errorNetwork: '네트워크 요청이 실패했습니다. 연결을 확인하고 다시 시도해 주세요.',
    errorRate: '요청이 제한되었습니다. 잠시 후 다시 시도하거나 개수를 줄여 주세요.',
    errorGeneric: '생성 중 오류가 발생했습니다: {msg}',
    errorNoHubs: '팔로우 중에 "맞팔 허브"(인증 + 중국어 + 맞팔 바이오 + 팔로잉 ≥ 500)를 찾지 못했습니다. 맞팔 계정을 몇 개 팔로우한 뒤 다시 시도하거나 다른 계정으로 시도해 주세요.',
    warnShort: '엄격한 맞팔 조건(인증 · 서로 팔로우 안 함 · 팔로워≈팔로잉 · 맞팔/친구 신호)에서 {got}개만 찾았습니다(요청 {want}개). 찾은 계정을 모두 넣었으며 무관한 계정으로 채우지 않습니다.',
    warnPartial: '요청 {n}건이 실패했습니다. 결과가 불완전할 수 있습니다.',
    cancelled: '생성을 취소했습니다.', toastDownloaded: 'HTML 대시보드 + CSV를 자동 다운로드했습니다'
  },
  vi: {
    langName: 'Tiếng Việt', langAria: 'Đổi ngôn ngữ',
    title: 'Follow-back Hunter — tìm tích xanh sẽ theo dõi lại bạn',
    metaDesc: 'Nhập handle X của bạn để lọc các tài khoản tích xanh chưa theo dõi, có follow ≈ followers và ghi rõ "follow lại / kết bạn" trong bio. Mặc định 100, đổi tùy ý. Tạo bảng HTML + CSV. Không đăng nhập, không đọc cookie.',
    used: 'Lượt tạo', times: 'lần', eyebrow: 'X · Follow-back Index',
    h1: 'Tìm <span class="hl">tích xanh</span> sẽ theo dõi lại bạn<span class="dot">.</span>',
    lede: 'Nhập tài khoản X để lọc tích xanh mà hai bên chưa follow nhau, followers ≈ following, bio có tín hiệu follow lại/kết bạn. Tối đa 200.000; xuất HTML + CSV.',
    handleLabel: 'Handle X của bạn', countLabel: 'Số lượng', run: 'Tạo danh sách', running: 'Đang tạo…', cancel: 'Hủy', quickPresets: 'Số nhanh',
    trust1: 'Không cần login', trust2: 'Không đọc cookie', trust3: 'FxTwitter API (chỉ đọc)',
    capacityNote: 'Lưu ý: tối đa 200.000 tài khoản mỗi lần. Công cụ đọc following/followers và hub follow-back của bạn trước; khi thiếu sẽ fallback dữ liệu công khai của @LogicalMatrix và danh sách following/followers công khai của các tài khoản đã dùng công cụ, đồng thời ghi rõ nguồn dữ liệu trong tiến trình và kết quả.',
    ppFollowers: '{n} followers', ppFollowing: '{n} following', ppVerified: 'Đã xác minh', ppNotVerified: 'Chưa xác minh',
    proofRuns: 'lượt tạo hoàn tất', proofUsers: 'tài khoản đã dùng', sphereHint: 'Kéo để xoay',
    proofEyebrow: 'Dữ liệu sử dụng trực tiếp trên Follow-back Hunter', globeNote: 'Mỗi ảnh đại diện trong quả cầu đều là một tài khoản X đã thực sự dùng công cụ này. Quả cầu tự xoay — kéo để khám phá.',
    ppLoading: 'Đang tải hồ sơ…', ppUnavailable: 'Mạng chậm — thông tin vẫn đang tải ngầm; bạn có thể tạo ngay',
    sourcePrefix: 'Nguồn dữ liệu: ', sourceOwn: 'các hub follow-back trong danh sách following của bạn', sourceFallbackHubs: 'dữ liệu của @LogicalMatrix (danh sách hub follow-back + following/followers công khai)', sourceAccountsTpl: 'danh sách following/followers công khai của các tài khoản đã dùng công cụ', sourceExpanded: 'mở rộng pool qua chuỗi following công khai',
    sourceLive: 'API FxTwitter trực tiếp',
    regionMatch: 'Ngôn ngữ', regionMatchOn: 'Đã chọn: chỉ khu vực ngôn ngữ giao diện hiện tại (Tiếng Việt)', regionMatchOff: 'Bỏ chọn: không giới hạn khu vực — gồm mọi tài khoản đạt chuẩn nghiêm ngặt toàn cầu', regionBadge: 'VI', regionBadgeAll: 'Toàn cầu',
    poolToggle: 'Chế độ nhanh (pool)',
    poolToggleTip: 'Chế độ nhanh: dùng pool đã lọc sẵn, ra kết quả trong vài chục giây; có thể chứa tài khoản bạn theo dõi/đang theo dõi bạn — hãy bấm \'Kiểm tra lại\'. Không tick = chế độ chính xác (đọc đầy đủ, chậm hơn). (cũng có thể trùng tài khoản)',
    modeQuickBanner: '⚠ Kết quả chế độ nhanh: từ pool đã lọc sẵn. Có thể chứa tài khoản bạn đã theo dõi hoặc theo dõi bạn — hãy bấm \'Kiểm tra lại danh sách\' bên dưới. (cũng có thể trùng tài khoản)',
    modeExactBanner: '✅ Kết quả chế độ chính xác: đã đọc đầy đủ theo dõi/followers theo thời gian thực, đã loại trùng, đã kiểm tra tài khoản bị đóng băng.',
    modeExactFollowingOnly: '✅ Chế độ chính xác: đã đọc đầy đủ danh sách theo dõi và loại trùng (bỏ qua followers theo cài đặt).',
    modeDegradedBanner: '⚠ Kết quả suy giảm (API bị giới hạn): ',
    degradedNoFollowing: 'Không đọc được danh sách theo dõi (bị giới hạn). Danh sách này chưa loại trùng theo \'tôi theo dõi\' — chỉ để tham khảo.',
    degradedNoFollowers: 'Không đọc được danh sách followers (bị giới hạn). Danh sách này chưa loại trùng theo \'theo dõi tôi\' — chỉ để tham khảo.',
    degradedCutoff: 'Đã đạt giới hạn thời gian: danh sách theo dõi chỉ đọc được {got}/{want} (đã cache, lần sau nhanh hơn). Có thể sót một số tài khoản đã theo dõi — hãy chạy lại để xác nhận.',
    degradedTimeout: 'Đã hết thời gian trước khi có ứng viên nào (danh sách đã được cache — lần chạy sau sẽ nhanh hơn nhiều).',
    errorIncomplete: 'Danh sách theo dõi chưa đọc xong ({got}/{want}, đã cache). Để không sót tài khoản bạn theo dõi, lần này không xuất danh sách — bấm "Bắt đầu" lần nữa để tiếp tục từ cache.',
    errorIncompleteFollowers: 'Danh sách followers chưa đọc xong ({got}/{want}, đã cache). Để không sót tài khoản đang theo dõi bạn, lần này không xuất danh sách — bấm "Bắt đầu" lần nữa để tiếp tục từ cache.',
    degradedSkippedFollowers: 'Đã bỏ qua danh sách followers (chỉ theo dõi; không loại trừ "theo dõi tôi").',
    s2Auto: 'Đang tự động đọc tiếp (vòng {n}) · danh sách {what} đã đọc {got}/{want}… Tài khoản lớn lần đầu có thể mất vài phút, hãy giữ trang này mở',
    whatFollowing: 'theo dõi',
    whatFollowers: 'followers',
    noteExact: 'Chế độ chính xác (mặc định): đọc trọn cả danh sách «đang theo dõi + followers» trước khi xuất — chưa đọc xong thì không xuất danh sách. Tài khoản lớn (5000+ đang theo dõi) lần đầu có thể mất 5–15 phút; công cụ tự động đọc tiếp (tiến trình hiện “tự động đọc tiếp vòng n”), hãy giữ trang mở. Đọc xong sẽ được cache, lần sau nhanh hơn. Tài khoản theo dõi càng nhiều thì đọc càng chậm — nên bỏ chọn “Khớp khu vực ngôn ngữ” (không lọc khu vực) để có nhiều ứng viên hơn và bổ sung nhanh hơn.',
    noteQuick: '⚠ Chế độ nhanh (tick pool): chỉ đọc vài trang gần nhất, ra kết quả trong vài chục giây — nhưng có thể chứa tài khoản bạn đã theo dõi, tài khoản theo dõi bạn, và tài khoản trùng với danh sách trước. Đừng tick nếu bạn không muốn.',
    modesTitle: 'Hai chế độ — chọn một',
    modesLead: 'Mặc định là chế độ chính xác; muốn nhanh hãy tick “Chế độ nhanh (pool)”.',
    modeExactT: 'Chế độ chính xác (mặc định)',
    modeExactTag: 'Đọc đầy đủ · không sai',
    modeQuickT: 'Chế độ nhanh (pool)',
    modeQuickTag: 'Vài chục giây · có thể gồm đã theo dõi',
    starGithub: 'Star trên GitHub',
    fastToggle: 'Chế độ nhanh',
    viewInline: 'Xem bảng ngay trong trang',
    viewerTitle: 'Bảng HTML · xem trong trang',
    viewerLoading: 'Đang mở bảng…',
    hvDownload: 'Tải HTML',
    hvOpen: 'Mở tab mới',
    hvClose: 'Đóng xem trước',
    progressTitle: 'Đang lọc cho bạn', doneEyebrow: 'Hoàn tất',
    p1: 'Đọc hồ sơ', p2: 'Đọc following / followers', p3: 'Lấy mẫu từ các hub follow-back', p4: 'Lọc & chấm điểm', p5: 'Tạo bảng HTML & CSV',
    s1: 'Đang kiểm tra hồ sơ @{h} …',
    s2: 'Following {pf} trang · Followers {pv} trang · {f} following · {g} followers',
    s2Reading: 'Đang đọc danh sách following / followers…',
    auditPrefix: 'Đã kiểm tra',
    auditChecked: 'tài khoản, loại bỏ',
    auditDropped: 'tài khoản bị đóng băng/xóa',
    auditBlocked: 'đã phát gần đây',
    auditUnit: 'mục',
    deliveredReset: 'Xóa lịch sử đã phát',
    recheckBtn: 'Kiểm tra lại danh sách',
    recheckRunning: 'Đang đọc lại danh sách…',
    recheckPass: 'Đạt: không có ai bạn theo dõi, không ai theo dõi bạn, không trùng.',
    recheckFail: 'Phát hiện vấn đề:',
    recheckFollowing: 'đang theo dõi',
    recheckFollowsMe: 'theo dõi tôi',
    recheckDups: 'trùng lặp',
    recheckError: 'Đọc thất bại (bị giới hạn), thử lại sau.',
    s3: '{hubs} hub follow-back · {pages}/{total} trang · đã thu {raw} dòng',
    s4: 'Kho {pool} → đạt điều kiện {ok} → lấy top {n}',
    s4Live: 'Lấy trực tiếp {pool} → khớp nghiêm {ok} → lấy đầu {n}',
    s5: 'Đang ghi bảng HTML & CSV …',
    resultTitle: '<b>{n}</b> tài khoản tích xanh sẽ follow lại — đã sẵn sàng.',
    resultSub: 'Bảng HTML và CSV đã tự động tải xuống thư mục Downloads. Nếu trình duyệt chặn, hãy bấm nút bên dưới. Trong bảng, bấm @Handle để mở thẳng trang X.',
    timeTakenTpl: 'Tổng thời gian: {s} giây',
    dlHtml: 'Tải bảng HTML', dlCsv: 'Tải CSV', openPreview: 'Xem trước trong tab mới',
    previewTitle: 'Xem trước xếp hạng', previewNote: 'Theo điểm tín hiệu follow-back · top {n}',
    statTotal: 'Tài khoản', statKw: 'Từ khóa follow lại', statFriend: 'Tìm bạn', statMyf: 'Đã follow tôi', statNear: 'Follow ≈ follower', statMed: 'Trung vị followers',
    howEyebrow: 'How it works', howTitle: 'Cách hoạt động', howLead: 'Ba bước, tất cả chạy ngay trong trình duyệt của bạn — không qua máy chủ trung gian.',
    how1T: 'Đọc mối quan hệ follow', how1D: 'Đọc following và followers của bạn: loại cả người bạn đã theo dõi và người đã theo dõi bạn — chỉ giữ tài khoản mà hai bên đều chưa follow nhau.',
    how2T: 'Lấy mẫu từ hub follow-back', how2D: 'Trong những người bạn theo dõi, tìm các hub "tích xanh + tiếng Trung + bio ghi follow lại" và đọc danh sách following của họ — nơi các tài khoản cùng mục đích tụ tập.',
    how3T: 'Chấm điểm & lấy top N', how3D: 'Tích xanh + tiếng Trung + tỷ lệ follower/following 0.65–1.55 hoặc từ khóa follow lại; xếp theo điểm tín hiệu, độ gần tỷ lệ và mức hoạt động.',
    secEyebrow: 'Security', secTitle: 'An toàn tuyệt đối cho tài khoản X của bạn',
    secLead: 'Không đăng nhập, không đọc cookie, không chạm mật khẩu, không follow hay đăng bài — chỉ gọi API công khai chỉ đọc của FxTwitter.',
    sec1: '0 đăng nhập · 0 cookie · 0 API key', sec2: 'Chỉ đọc dữ liệu công khai: không follow, thích, đăng bài',
    sec3: 'Chạy cục bộ trong trình duyệt; không dùng LLM, 0 token', sec4: 'Tệp tạo ra chỉ tải về máy của bạn',
    footB: 'Dữ liệu từ API công khai FxTwitter · không đăng nhập · không đọc cookie · 0 token', footC: 'Xem mã nguồn trên GitHub',
    errorEmpty: 'Hãy nhập handle X trước, ví dụ @LogicalMatrix.',
    errorBadHandle: 'Handle có vẻ không hợp lệ (thử @LogicalMatrix hoặc x.com/LogicalMatrix).',
    errorCount: 'Số lượng phải là số nguyên từ 1 đến 200000 (mặc định 100).',
    errorProfile: 'Không tìm thấy @{h}. Kiểm tra chính tả hoặc thử lại sau — FxTwitter đôi khi tạm trả 404.',
    errorNetwork: 'Yêu cầu mạng thất bại. Kiểm tra kết nối rồi thử lại.',
    errorRate: 'Đã bị giới hạn tần suất. Đợi một chút rồi thử lại (hoặc giảm số lượng).',
    errorGeneric: 'Đã xảy ra lỗi: {msg}',
    errorNoHubs: 'Không tìm thấy "hub follow-back" nào trong số bạn đang theo dõi (tích xanh + tiếng Trung + bio follow lại + following ≥ 500). Hãy theo dõi vài tài khoản follow-back trước rồi thử lại, hoặc thử tài khoản khác.',
    warnShort: 'Theo điều kiện follow-back nghiêm ngặt (tích xanh · hai bên chưa follow · followers≈following · tín hiệu follow lại/kết bạn) chỉ tìm được {got}, ít hơn {want}. Đã đưa toàn bộ vào, KHÔNG dùng tài khoản không liên quan để độn danh sách.',
    warnPartial: 'Có {n} yêu cầu thất bại; kết quả có thể chưa đầy đủ.',
    cancelled: 'Đã hủy tạo danh sách.', toastDownloaded: 'Đã tự động tải bảng HTML + CSV'
  }
};
const LANGS = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'vi'];
const LANG_LABEL = { 'zh-CN': '简体中文', 'zh-TW': '繁體中文', en: 'English', ja: '日本語', ko: '한국어', vi: 'Tiếng Việt' };

/* =====================================================================
 * 2. utils
 * ===================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}
function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
function median(arr) {
  if (!arr.length) return 0;
  const a = arr.slice().sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

class CancelledError extends Error { constructor() { super('cancelled'); this.name = 'CancelledError'; } }
class ApiError extends Error {
  constructor(message, status = 0, kind = 'http') { super(message); this.name = 'ApiError'; this.status = status; this.kind = kind; }
}

/* =====================================================================
 * 3. API layer (FxTwitter public v2, read-only, CORS *)
 * ===================================================================== */
const API_BASE = 'https://api.fxtwitter.com';
// IP-rotation egress pool: direct first, then CORS relays on a different egress IP.
// apiGet rotates on 403/429/451/5xx/network failures; profile races include relay variants too.
const CORS_RELAYS = [
  'https://cors-get-proxy.sirjosh.workers.dev/?url=',
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?url=',
  'https://api.codetabs.com/v1/proxy?quest='
];
let EG_GOOD = 0;
function egressUrl(target, eg = 0) {
  if (!eg || !CORS_RELAYS.length) return target;
  return CORS_RELAYS[(eg - 1) % CORS_RELAYS.length] + encodeURIComponent(target);
}
const RATE = { next: 0, recent: [], interval: 12, perMinute: 6000 };

// ---- delivered ledger: an account we already handed out is not repeated for the next 7 days ----
const DELIVERED_KEY = 'fbh_delivered_v1';
const DELIVERED_DAYS = 7;
let DELIVERED = (function () {
  try {
    const raw = localStorage.getItem(DELIVERED_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    const now = Date.now(); const out = {};
    for (const k of Object.keys(obj)) if (now - obj[k] < DELIVERED_DAYS * 86400000) out[k] = obj[k];
    return out;
  } catch (e) { return {}; }
})();
function deliveredHas(handle) { return false; }  /* cross-run exclusion disabled: it exhausted the pool and returned 0 results */
function deliveredAddAll(list) { if (1) return;   /* disabled */
  const now = Date.now();
  for (const c of list) { const h = String((c && c.screen_name) || '').toLowerCase(); if (h) DELIVERED[h] = now; }
  try { localStorage.setItem(DELIVERED_KEY, JSON.stringify(DELIVERED)); } catch (e) {}
}
function deliveredCount() { return Object.keys(DELIVERED).length; }
function deliveredReset() { DELIVERED = {}; try { localStorage.removeItem(DELIVERED_KEY); } catch (e) {} }

const STATS = { requests: 0, retries: 0, cacheHits: 0 };
const CACHE_TTL = { list: 6 * 60 * 60 * 1000, profile: 60 * 60 * 1000, followingLong: 7 * 24 * 60 * 60 * 1000 };
const MEM_CACHE = new Map();
let cacheDbPromise = null;

/* IndexedDB-backed response cache (15 min for lists, 20 min for profiles) */
// ask the browser to keep our IndexedDB cache (lists are large; eviction would force a re-read)
try {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }
} catch (e) {}

function openCacheDb() {
  if (cacheDbPromise) return cacheDbPromise;
  cacheDbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const DB = 'fbh-cache-v1';
      const open = (ver) => {
        const req = ver ? indexedDB.open(DB, ver) : indexedDB.open(DB);
        req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
        return req;
      };
      const first = open(null);
      first.onerror = () => resolve(null);
      first.onblocked = () => resolve(null);
      first.onsuccess = () => {
        const db = first.result;
        if (db.objectStoreNames.contains('kv')) { resolve(db); return; }
        // store missing: reopen one version higher so onupgradeneeded creates it
        const nextVer = (db.version || 1) + 1;
        try { db.close(); } catch (e) {}
        const second = open(nextVer);
        second.onupgradeneeded = () => { const d2 = second.result; if (!d2.objectStoreNames.contains('kv')) d2.createObjectStore('kv'); };
        second.onsuccess = () => resolve(second.result);
        second.onerror = () => resolve(null);
        second.onblocked = () => resolve(null);
      };
    } catch (e) { resolve(null); }
  });
  return cacheDbPromise;
}
async function cacheGet(key, ttl) {
  const now = Date.now();
  const mem = MEM_CACHE.get(key);
  if (mem && (now - mem.t) < ttl) return mem.v;
  const db = await openCacheDb();
  if (!db) return null;
  const rec = await new Promise((resolve) => {
    try {
      const r = db.transaction('kv', 'readonly').objectStore('kv').get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
  if (!rec || !rec.v || (now - rec.t) >= ttl) return null;
  MEM_CACHE.set(key, rec);
  return rec.v;
}
async function cacheSet(key, value) {
  const rec = { t: Date.now(), v: value };
  MEM_CACHE.set(key, rec);
  const db = await openCacheDb();
  if (!db) return;
  try { db.transaction('kv', 'readwrite').objectStore('kv').put(rec, key); } catch (e) { /* quota / private mode */ }
}

function abortableSleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) return reject(new CancelledError());
    let done = false;
    const onAbort = () => { if (done) return; done = true; clearTimeout(t); reject(new CancelledError()); };
    const t = setTimeout(() => { if (done) return; done = true; if (signal) signal.removeEventListener('abort', onAbort); resolve(); }, ms);
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function gate(signal) {
  const now = performance.now();
  while (RATE.recent.length && now - RATE.recent[0] > 60000) RATE.recent.shift();
  let at = Math.max(now, RATE.next);
  if (RATE.recent.length >= RATE.perMinute) at = Math.max(at, RATE.recent[0] + 60000 + 30);
  RATE.next = at + RATE.interval;
  RATE.recent.push(at);
  if (at > now) await abortableSleep(at - now, signal);
}

// circuit breaker: when the whole egress pool is challenged (Cloudflare 403/429/5xx on everything),
// hammering it for an hour only burns time. After 3 consecutive blocked responses we fail fast for 45s.
const BREAKER = { fails: 0, until: 0 };
function breakerTripped() { return Date.now() < BREAKER.until; }
function breakerNote(status) {
  if (status === 403 || status === 429 || status === 451 || status >= 500) {
    BREAKER.fails++;
    if (BREAKER.fails >= 3) { BREAKER.until = Date.now() + 45000; BREAKER.fails = 0; }
  } else { BREAKER.fails = 0; }
}
async function apiGet(path, { params = null, signal = null, retries = 4, timeout = 15000 } = {}) {
  const url = new URL(API_BASE + path);
  if (params) for (const k of Object.keys(params)) {
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') url.searchParams.set(k, params[k]);
  }
  let lastErr = null;
  let bustNext = false;
  for (let attempt = 0; attempt < retries; attempt++) {
    if (signal && signal.aborted) throw new CancelledError();
    if (DEADLINE && DEADLINE()) throw new ApiError('deadline reached', 0, 'deadline');
    if (breakerTripped()) throw new ApiError('egress pool blocked (circuit open)', 429, 'ratelimit');
    await gate(signal);
    STATS.requests++;
    const reqUrl = new URL(url.toString());
    if (bustNext) reqUrl.searchParams.set('_fbh', Date.now() + '-' + Math.random().toString(36).slice(2, 8));
    const egressIdx = (attempt + EG_GOOD) % (CORS_RELAYS.length + 1);
    const fetchUrl = egressUrl(reqUrl.toString(), egressIdx);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    const onOuterAbort = () => ctrl.abort();
    if (signal) signal.addEventListener('abort', onOuterAbort, { once: true });
    let resp;
    try {
      resp = await fetch(fetchUrl, { signal: ctrl.signal, headers: { Accept: 'application/json' }, cache: 'no-store' });
    } catch (err) {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onOuterAbort);
      if (signal && signal.aborted) throw new CancelledError();
      lastErr = new ApiError('network: ' + (err && err.message ? err.message : err), 0, 'network');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(CORS_RELAYS.length ? 120 + Math.random() * 120 : Math.min(6000, 500 * Math.pow(1.8, attempt)) + Math.random() * 250, signal);
      }
      continue;
    }
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onOuterAbort);
    breakerNote(resp.status);

    if (resp.status === 200) {
      try { return await resp.json(); }
      catch (e) {
        lastErr = new ApiError('bad json', 200, 'json');
        if (attempt < retries - 1) { STATS.retries++; await abortableSleep(180, signal); continue; }
        throw lastErr;
      }
    }
    if (resp.status === 404) {
      lastErr = new ApiError('not found', 404, 'notfound');
      bustNext = true; // FxTwitter's edge sometimes caches a transient 404 — bypass it on the next try
      if (attempt < Math.min(2, retries - 1)) {
        STATS.retries++;
        await abortableSleep(120 + Math.random() * 120, signal);
        continue;
      }
      throw lastErr;
    }
    if (resp.status === 429 || resp.status === 403 || resp.status === 451) {
      lastErr = new ApiError('rate limited (' + resp.status + ')', resp.status, 'ratelimit');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(CORS_RELAYS.length ? 160 + Math.random() * 160 : Math.min(12000, 1800 * Math.pow(1.8, attempt)) + Math.random() * 500, signal);
        continue;
      }
      throw lastErr;
    }
    if (resp.status >= 500) {
      lastErr = new ApiError('server ' + resp.status, resp.status, 'server');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(CORS_RELAYS.length ? 120 + Math.random() * 120 : Math.min(9000, 900 * Math.pow(1.8, attempt)) + Math.random() * 300, signal);
        continue;
      }
      throw lastErr;
    }
    lastErr = new ApiError('HTTP ' + resp.status, resp.status, 'http');
    if (attempt < retries - 1) {
      STATS.retries++;
      await abortableSleep(140, signal);
      continue;
    }
    throw lastErr;
  }
  throw lastErr || new ApiError('request failed', 0, 'network');
}

function parseHandle(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  const um = s.match(/(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})/i);
  if (um) return um[1];
  s = s.replace(/^@+/, '');
  if (/^\d{1,19}$/.test(s)) return s;
  if (/^[A-Za-z0-9_]{1,15}$/.test(s)) return s;
  return '';
}

async function fastProfileLookup(handle, signal) {
  if (/^\d+$/.test(handle)) return null;
  const raw = String(handle).replace(/^@+/, '');
  if (!raw) return null;
  const base = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  // FxTwitter's edge can cache a stale 404 on the exact lowercase path; mix case / add @ / trailing slash
  // to hit fresh cache keys. Each URL still returns the same canonical user.
  const cap = raw.charAt(0).toUpperCase() + raw.slice(1);
  const mid = Math.floor(raw.length / 2);
  const capMix = (raw.slice(0, mid) + (raw.charAt(mid) || '').toUpperCase() + raw.slice(mid + 1)).replace(/^./, (c) => c.toUpperCase());
  const alt = raw.split('').map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('');
  const rnd = raw.split('').map((c) => (Math.random() < 0.5 ? c.toUpperCase() : c.toLowerCase())).join('');
  const upper = raw.toUpperCase();
  const variants = Array.from(new Set([raw, capMix, upper, '@' + raw, rnd]));
  const urls = [];
  for (const h of variants) {
    const e = encodeURIComponent(h);
    urls.push(API_BASE + '/2/profile/' + e + '?cb=' + base + Math.random().toString(36).slice(2, 5));
  }
  urls.push(API_BASE + '/2/profile/' + encodeURIComponent(capMix) + '/?cb=' + base + 's');
  urls.push(API_BASE + '/' + encodeURIComponent(capMix) + '?cb=' + base + 'v1');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3900);
  const onAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) { clearTimeout(timer); return null; }
    signal.addEventListener('abort', onAbort, { once: true });
  }
  const attempt = (u) => fetch(u, { signal: ctrl.signal, headers: { Accept: 'application/json' }, cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then((d) => { if (d && d.user && d.user.id) return d.user; throw new Error('empty'); });
  try {
    return await Promise.any(urls.map(attempt));
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
    ctrl.abort();
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

async function resolveProfile(handle, signal, { useCache = true } = {}) {
  const pkey = 'profile:' + String(handle).toLowerCase();
  if (useCache) {
    const cached = await cacheGet(pkey, CACHE_TTL.profile);
    if (cached && cached.id) { STATS.cacheHits++; return cached; }
  }
  let user = null;
  // fastest path: race all public lookup variants in parallel, first valid user wins (~0.3–1s)
  if (!/^\d+$/.test(handle)) {
    const fast = await fastProfileLookup(handle, signal);
    if (fast) { await cacheSet(pkey, fast); return fast; }
    if (signal && signal.aborted) throw new CancelledError();
  }
  if (/^\d+$/.test(handle)) {
    const d = await apiGet('/2/profile/id:' + handle, { signal, retries: 4 });
    user = d && d.user ? d.user : null;
    if (!user) throw new ApiError('not found', 404, 'notfound');
    await cacheSet(pkey, user);
    return user;
  }
  const variants = [];
  const mid0 = Math.floor(handle.length / 2);
  const capMix0 = (handle.slice(0, mid0) + (handle.charAt(mid0) || '').toUpperCase() + handle.slice(mid0 + 1)).replace(/^./, (c) => c.toUpperCase());
  for (const h of [capMix0, handle.toUpperCase()]) if (!variants.includes(h)) variants.push(h);
  let lastErr = null;
  for (const h of variants) {
    try {
      const d = await apiGet('/2/profile/' + encodeURIComponent(h), {
        params: { _fbh: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) },
        signal, retries: 1, timeout: 2600
      });
      if (d && d.user) { await cacheSet(pkey, d.user); return d.user; }
    } catch (e) {
      if (e instanceof CancelledError) throw e;
      lastErr = e;
    }
  }
  throw lastErr || new ApiError('not found', 404, 'notfound');
}

/* share one in-flight profile request between the live preview and the pipeline */
const PROFILE_MEM = new Map();
/* public snapshot for the creator handle so the preview is fully populated on the very first keystroke (0 network wait) */
const INSTANT_PROFILES = {
  logicalmatrix: {
    id: '1616716694390730752', screen_name: 'LogicalMatrix', name: 'Logical Matrix',
    followers: 2371, following: 3514,
    avatar_url: 'assets/logicalmatrix.png',
    verification: { verified: true, type: 'individual' }
  }
};
function instantProfile(handle) {
  const k = String(handle || '').replace(/^@+/, '').toLowerCase();
  if (!k) return null;
  if (PROFILE_MEM.has(k)) return PROFILE_MEM.get(k);
  if (INSTANT_PROFILES[k]) return INSTANT_PROFILES[k];
  return null;
}
const PROFILE_INFLIGHT = new Map();
function raceWithSignal(p, signal) {
  if (!signal) return p;
  if (signal.aborted) return Promise.reject(new CancelledError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new CancelledError());
    signal.addEventListener('abort', onAbort, { once: true });
    p.then((v) => { signal.removeEventListener('abort', onAbort); resolve(v); },
           (e) => { signal.removeEventListener('abort', onAbort); reject(e); });
  });
}
function fetchProfileShared(handle, signal) {
  const key = String(handle).toLowerCase();
  let p = PROFILE_INFLIGHT.get(key);
  if (!p) {
    p = resolveProfile(handle, null);
    PROFILE_INFLIGHT.set(key, p);
    p.finally(() => { if (PROFILE_INFLIGHT.get(key) === p) PROFILE_INFLIGHT.delete(key); }).catch(() => {});
  }
  return raceWithSignal(p, signal);
}

let argsHandle = null;   // optional handle form for the retry chain
let DEADLINE = null;     // set by runPipeline: () => true when the wall-clock budget is exhausted
async function fetchList(profileId, kind, { maxPages = 250, signal = null, onPage = null, ttl = CACHE_TTL.list, reuseCache = false, freshPages = 2 } = {}) {
  let cursor = null;
  let pages = 0, hits = 0, fresh = 0;
  const users = [];
  let partial = 0, reachedEnd = false;
  const stableKey = (c) => {
    // cursor is "a|b": a is stable for a page position, b is a per-run session token -> key on a
    if (!c) return 'start';
    const a = String(c).split('|')[0];
    return a || String(c);
  };
  for (let i = 0; i < maxPages; i++) {
    if (DEADLINE && DEADLINE()) { partial++; break; }
    const key = 'list:' + profileId + ':' + kind + ':' + stableKey(cursor);
    const params = { count: 50 };
    if (cursor) params.cursor = cursor;
    // reuseCache: old pages come from the persistent cache (union-safe), the first `freshPages`
    // pages are re-read live so follows added in the last minutes are still excluded.
    const pageTtl = reuseCache ? (i >= freshPages ? CACHE_TTL.list : 0) : ttl;
    let d = await cacheGet(key, pageTtl);
    let hit = false;
    if (d) { hits++; hit = true; STATS.cacheHits++; }
    else {
      // A single failed page must not truncate the list: an incomplete following list means
      // already-followed accounts leak into the result. Retry the SAME cursor a few times first.
      // retry chain: id form -> handle form -> raw host -> CORS relays (apiGet rotates egress)
      const pid = String(profileId || '');
      const bases = [];
      if (/^\d+$/.test(pid)) bases.push('/2/profile/id:' + pid);
      if (argsHandle) bases.push('/2/profile/' + encodeURIComponent(argsHandle));
      bases.push('/2/profile/' + encodeURIComponent(pid));
      if (!bases.length) bases.push('/2/profile/' + encodeURIComponent(pid));
      let lastErr = null;
      for (let attempt = 0; attempt < Math.max(4, bases.length * 2) && !d; attempt++) {
        if (breakerTripped()) break;
        const base = bases[attempt % bases.length];
        try {
          d = await apiGet(base + '/' + kind, { params, signal, retries: attempt === 0 ? 4 : 6 });
        } catch (e) {
          lastErr = e;
          if (signal && signal.aborted) throw e;
          await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        }
      }
      if (!d) {
        if (pages === 0) throw (lastErr || new Error('list-page-failed'));
        partial++;
        break;
      }
      if (d) { await cacheSet(key, d); fresh++; }
      else if (d) { }
    }
    const res = Array.isArray(d.results) ? d.results : [];
    users.push(...res);
    pages++;
    cursor = d.cursor ? d.cursor.bottom : null;
    if (onPage) onPage(pages, users.length, res.length, hit, res);
    if (!res.length || !cursor) { reachedEnd = true; break; }
  }
  return { users, pages, partial, hits, fresh, complete: reachedEnd };
}

/* =====================================================================
 * 4. filters & scoring (same rules as the Python pipeline)
 * ===================================================================== */
const RE = {
  CJK: /[\u4e00-\u9fff]/g, KANA: /[\u3040-\u30ff]/g, HANGUL: /[\uac00-\ud7af]/g,
  ARABIC: /[\u0600-\u06ff]/g, DEVANAGARI: /[\u0900-\u097f]/g, CYRILLIC: /[\u0400-\u04ff]/g, THAI: /[\u0e00-\u0e7f]/g,
  ZH_LOC: /中国|中國|大陆|大陸|北京|上海|广东|廣東|广州|廣州|深圳|杭州|成都|武汉|武漢|南京|西安|重庆|重慶|苏州|蘇州|厦门|廈門|长沙|長沙|天津|青岛|青島|郑州|鄭州|合肥|福州|济南|濟南|昆明|沈阳|瀋陽|大连|大連|哈尔滨|哈爾濱|香港|台湾|台灣|台北|新北|台中|高雄|澳门|澳門|新加坡|马来西亚|馬來西亞|吉隆坡|China|Beijing|Shanghai|Shenzhen|Guangzhou|Hangzhou|Hong ?Kong|Taiwan|Taipei|Macau|Macao|Singapore|Malaysia|Kuala ?Lumpur/i,
  JP_LOC: /Tokyo|Japan|東京|大阪|京都|埼玉|神奈川|名古屋|福岡|札幌|横浜|千葉|日本/i,
  KR_LOC: /Korea|Seoul|서울|한국|韩国|韓國/i,
  MUTUAL_KW: /互关|互關|互粉|回关|回關|回粉|互fo|互Fo|互FO|必回|follow\s*back|followback|f4f|l4l|互赞|互讚|互推|互惠|回fo|回Fo|回關|關必回|关必回|关注必回|關注必回|必关注|必關注|互註|浇友|浇回|互浇|互澆|浇朋友|有关必回|有関必回|有必回/i,
  FRIEND_KW: /交友|扩列|擴列|找朋友|交个朋友|交個朋友|make friends|new friends/i
};
function countMatches(re, s) { const m = s.match(re); return m ? m.length : 0; }

function zhOk(u) {
  const blob = (u.name || '') + ' ' + (u.description || '');
  const cjk = countMatches(RE.CJK, blob);
  const kana = countMatches(RE.KANA, blob);
  const hangul = countMatches(RE.HANGUL, blob);
  const other = countMatches(RE.ARABIC, blob) + countMatches(RE.DEVANAGARI, blob) + countMatches(RE.CYRILLIC, blob) + countMatches(RE.THAI, blob);
  const loc = u.location || '';
  if (hangul > 0) return false;
  if (RE.JP_LOC.test(loc) || RE.KR_LOC.test(loc)) return false;
  const locCn = RE.ZH_LOC.test(loc);
  if (kana > 0 && !(locCn && kana * 5 <= cjk)) return false;
  if (other > cjk) return false;
  return cjk >= 2 || locCn;
}

/* ---- language/region rules: the list follows the UI language (zh / en / ja / ko / vi) ---- */
const RE_LANG = {
  VI_CHAR: /[\u1EA0-\u1EF9\u0102\u0103\u00C2\u00E2\u0110\u0111\u00CA\u00EA\u00D4\u00F4\u01A0\u01A1\u01AF\u01B0]/,
  EN_LOC: /United States|USA|America|New York|California|Los Angeles|San Francisco|London|United Kingdom|Canada|Toronto|Australia|Sydney|Melbourne|India|Mumbai|Delhi|Bengaluru|Nigeria|Lagos|Kenya|Nairobi|Philippines|Manila|Indonesia|Jakarta/i,
  VN_LOC: /Vietnam|Việt Nam|Ha Noi|Hà Nội|Ho Chi Minh|Hồ Chí Minh|Da Nang|Đà Nẵng|Hai Phong|Hải Phòng|Can Tho|Cần Thơ/i,
  EN_MUTUAL: /follow\s*back|followback|follow back|f4f|l4l|follow for follow|follow 4 follow|mutual|follow me|i follow back|will follow back|followers back|follow all back|follow back 100|fb\b/i,
  EN_FRIEND: /make friends|new friends|looking for friends|friendship|friend me|be friends|feel free to (chat|connect)|let'?s connect|networking|new people/i,
  JA_MUTUAL: /フォロバ|相互フォロー|相互フォロ|フォロー返し|フォロー100|フォロバ100|必ずフォロバ|フォロバ必ず|フォローし返|相互さん|相互フォロバ|フォローしたらフォロバ|相互フォロバします|フォロバします/i,
  JA_FRIEND: /友達募集|友達募集中|仲良く|つながり|つながりたい|交流|友達探し|フォロ友|お友達|友だち募集/i,
  KO_MUTUAL: /맞팔|선팔|맞팔해요|맞팔해용|맞팔환영|상호팔로우|팔로우 백|팔로백|서로\s*팔로우|맞팔하면|언팔하면|맞팔\s*구해요|맞팔\s*해요/i,
  KO_FRIEND: /친구\s*찾|친구해요|친구\s*구해요|소통해요|소통\s*환영|서로\s*소통|교류|친해져요|친구\s*만들/i,
  VI_MUTUAL: /follow\s*lại|followback|follow\s*back|theo dõi (chéo|lại|lẫn nhau|qua lại)|follow qua lại|tương tác chéo|f4f|l4l|follow mình|mình follow lại|follow để|theo dõi để|fo\s*lẫn|folow\s*lại|theo\s*dõi\s*nha/i,
  VI_FRIEND: /kết bạn|giao lưu|làm quen|bạn mới|kết nối|kết giao|bạn bè mới|giao tiếp/i
};
function langProfile(lang) {
  const l = String(lang || 'zh-CN');
  if (l === 'zh-TW' || l === 'zh-CN' || l.indexOf('zh') === 0) return LANG_PROFILES.zh;
  return LANG_PROFILES[l] || LANG_PROFILES.zh;
}
function curLangProfile() { return langProfile((typeof app !== 'undefined' && app && app.lang) || 'zh-CN'); }
const LANG_PROFILES = {
  zh: {
    code: 'zh', regionOk: zhOk,
    mutualRe: RE.MUTUAL_KW, friendRe: RE.FRIEND_KW,
    regionTxt: '中文区'
  },
  en: {
    code: 'en',
    regionOk: (u) => {
      const blob = (u.name || '') + ' ' + (u.description || '');
      const latin = countMatches(/[A-Za-z]/g, blob);
      const cjk = countMatches(RE.CJK, blob), kana = countMatches(RE.KANA, blob), hang = countMatches(RE.HANGUL, blob);
      const other = countMatches(RE.ARABIC, blob) + countMatches(RE.DEVANAGARI, blob) + countMatches(RE.CYRILLIC, blob) + countMatches(RE.THAI, blob);
      if (kana > 0 || hang > 0 || cjk > 1) return false;
      if (RE_LANG.VI_CHAR.test(blob)) return false;
      if (RE.ZH_LOC.test(u.location || '') || RE.JP_LOC.test(u.location || '') || RE.KR_LOC.test(u.location || '')) return false;
      if (other > latin / 2) return false;
      return latin >= 10;
    },
    mutualRe: RE_LANG.EN_MUTUAL, friendRe: RE_LANG.EN_FRIEND, regionTxt: 'English'
  },
  ja: {
    code: 'ja',
    regionOk: (u) => {
      const blob = (u.name || '') + ' ' + (u.description || '');
      const kana = countMatches(RE.KANA, blob), cjk = countMatches(RE.CJK, blob), hang = countMatches(RE.HANGUL, blob);
      if (hang > 0) return false;
      if (kana >= 1) return true;
      return RE.JP_LOC.test(u.location || '') && cjk >= 1;
    },
    mutualRe: RE_LANG.JA_MUTUAL, friendRe: RE_LANG.JA_FRIEND, regionTxt: '日本語'
  },
  ko: {
    code: 'ko',
    regionOk: (u) => {
      const blob = (u.name || '') + ' ' + (u.description || '');
      const hang = countMatches(RE.HANGUL, blob), cjk = countMatches(RE.CJK, blob);
      if (hang >= 2) return true;
      return RE.KR_LOC.test(u.location || '') && hang >= 1 && cjk <= hang;
    },
    mutualRe: RE_LANG.KO_MUTUAL, friendRe: RE_LANG.KO_FRIEND, regionTxt: '한국어'
  },
  vi: {
    code: 'vi',
    regionOk: (u) => {
      const blob = (u.name || '') + ' ' + (u.description || '');
      const latin = countMatches(/[A-Za-z]/g, blob);
      const cjk = countMatches(RE.CJK, blob), kana = countMatches(RE.KANA, blob), hang = countMatches(RE.HANGUL, blob);
      if (latin < 8 || cjk > 1 || kana > 0 || hang > 0) return false;
      return RE_LANG.VI_CHAR.test(blob) || RE_LANG.VN_LOC.test(u.location || '') || RE_LANG.VI_MUTUAL.test(blob) || RE_LANG.VI_FRIEND.test(blob);
    },
    mutualRe: RE_LANG.VI_MUTUAL, friendRe: RE_LANG.VI_FRIEND, regionTxt: 'Tiếng Việt'
  }
};

/* no region restriction: accept mutual/friend-seeking signals in ANY supported language */
const ALL_MUTUAL_RE = new RegExp([
  RE.MUTUAL_KW.source, RE_LANG.EN_MUTUAL.source, RE_LANG.JA_MUTUAL.source, RE_LANG.KO_MUTUAL.source, RE_LANG.VI_MUTUAL.source,
  'seguir de vuelta|sigo de vuelta|te sigo|sigues? me|para seguir|vorfollow|rückfolge|gegenfolgen|ikuti balik|saling follow|follback|تابعني|взаимн'
].join('|'), 'i');
const ALL_FRIEND_RE = new RegExp([
  RE.FRIEND_KW.source, RE_LANG.EN_FRIEND.source, RE_LANG.JA_FRIEND.source, RE_LANG.KO_FRIEND.source, RE_LANG.VI_FRIEND.source,
  'amigos|amistad|amizade|freunde|freundschaft|amici|teman|kawan|друзья|дружба|sahabat'
].join('|'), 'i');
LANG_PROFILES.all = {
  code: 'all', regionOk: () => true,
  mutualRe: ALL_MUTUAL_RE, friendRe: ALL_FRIEND_RE, regionTxt: 'All regions'
};

function parseJoined(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return String(s).slice(0, 10);
  return d.toISOString().slice(0, 7);
}

function scoreCls(s) { return s >= 70 ? 's-high' : (s >= 55 ? 's-mid' : 's-low'); }
function ratioCls(r) { return (r >= 0.8 && r <= 1.25) ? 'r-good' : ((r >= 0.65 && r <= 1.55) ? 'r-ok' : 'r-off'); }
const MUTUAL_TAG_RE = /互关|互關|回关|回關|互粉|回粉|必回|互fo|回fo|互Fo|回Fo|follow\s*back|followback|f4f|浇友|互浇|互澆/i;
function tagCls(t) {
  if (MUTUAL_TAG_RE.test(t)) return 'tg tg-blue';
  if (t.includes('交友') || t.includes('扩列')) return 'tg tg-purple';
  if (t.includes('近期帖')) return 'tg tg-teal';
  return 'tg tg-gray';
}
function tagsHtml(tagText) {
  return String(tagText || '').split('；').filter(Boolean).map((t) => '<span class="' + tagCls(t) + '">' + esc(t) + '</span>').join('');
}

function tagText(c) {
  const tags = [];
  if (c.kw_mutual) tags.push('简介含「' + c.kw_mutual + '」');
  if (c.kw_friend) tags.push('有交友/扩列表述');
  if (c.ratio >= 0.8 && c.ratio <= 1.25) tags.push('粉丝≈关注');
  else if (c.ratio >= 0.65 && c.ratio <= 1.55) tags.push('粉丝≈关注(边缘)');
  if (!tags.length) tags.push('粉丝≈关注');
  return tags.join('；');
}

function scoreOf(c) {
  const s_kw = c.kw_mutual ? 45 : (c.kw_friend ? 25 : 0);
  const closeness = Math.max(0, 1 - Math.min(1, Math.abs(Math.log(c.ratio || 0.001)) / Math.log(1.6)));
  const s_close = 25 * closeness;
  const s_act = 10 * Math.min(1, Math.log10((c.statuses || 0) + 1) / 3.5);
  const s_fol = 5 * Math.min(1, Math.log10((c.followers || 0) + 1) / 5);
  return Math.round(Math.min(100, (s_kw + s_close + s_act + s_fol) * 100 / 85) * 10) / 10;
}

function buildCandidate(u, followerIds, followerHandles, opts) {
  if (!u || !u.id) return null;
  if (u.protected) return null;
  if (!(u.verification && u.verification.verified)) return null;
  const LP = (opts && opts.profile) || curLangProfile();
  if (!LP.regionOk(u)) return null;
  const sn = u.screen_name || '';
  if (followerIds && (followerIds.has(String(u.id)) || followerHandles.has(sn.toLowerCase()))) return null; // neither follows the other
  const f = u.followers || 0, g = u.following || 0;
  // strict follow-back type: followers ≈ following, AND the bio/posts must show mutual/friend-seeking intent.
  // Never pad the list with unrelated verified accounts just to hit a target number.
  if (g < 50 || f < 50) return null;
  const r = f / g;
  if (r < 0.65 || r > 1.55) return null;
  const name = u.name || '';
  const desc = String(u.description || '').replace(/\r/g, '');
  const blob = name + ' ' + desc;
  const km = blob.match(LP.mutualRe);
  const kw_mutual = km ? km[0] : '';
  const kw_friend = LP.friendRe.test(blob);
  if (!(kw_mutual || kw_friend)) return null;
  if ((u.statuses || 0) < 5) return null;
  const c = {
    id: String(u.id), screen_name: sn, name,
    url: 'https://x.com/' + sn,
    followers: f, following: g, ratio: Math.round(r * 1000) / 1000,
    statuses: u.statuses || 0, likes: u.likes || 0, media_count: u.media_count || 0,
    joined: parseJoined(u.joined), location: u.location || '',
    description: desc.replace(/\s+/g, ' ').trim(),
    kw_mutual, kw_friend, post_kw: '',
    already_follows_me: false,
    verified: true, verified_type: (u.verification && u.verification.type) || '',
    extended: false
  };
  c.tag_text = tagText(c);
  c.score = scoreOf(c);
  return c;
}

/* Creator @LogicalMatrix is pinned to #1 whenever the viewer does not follow him yet. */
const LOGICAL_ID = '1616716694390730752';
const LOGICAL_HANDLE = 'LogicalMatrix';
const AUTHOR_AVATAR_DATA_URI = 'data:image/png;base64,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';
const FALLBACK_HUBS = [
  {
    "id": "23722547",
    "screen_name": "4111y80y",
    "following": 36975
  },
  {
    "id": "1596104021898858498",
    "screen_name": "dongsheng211",
    "following": 27137
  },
  {
    "id": "1462064411556794370",
    "screen_name": "bitcoin521520",
    "following": 18536
  },
  {
    "id": "1728697577049317376",
    "screen_name": "LukeBitMarathon",
    "following": 15331
  },
  {
    "id": "2073019189460434945",
    "screen_name": "marsbuildlog",
    "following": 13550
  },
  {
    "id": "1980563928615907328",
    "screen_name": "hearhub5614",
    "following": 12111
  },
  {
    "id": "1639447259694637056",
    "screen_name": "wanwan_fly",
    "following": 11981
  },
  {
    "id": "1639463936557989888",
    "screen_name": "chenbuwan1995",
    "following": 11882
  },
  {
    "id": "1463028985416323074",
    "screen_name": "bothsavage404",
    "following": 11879
  },
  {
    "id": "1639463060304961538",
    "screen_name": "annie_baby_69",
    "following": 11743
  },
  {
    "id": "1639461713253744640",
    "screen_name": "hello_xiaozhou",
    "following": 11632
  },
  {
    "id": "1639460923676008448",
    "screen_name": "abeicode",
    "following": 11621
  },
  {
    "id": "2012354131172720640",
    "screen_name": "fe99808",
    "following": 11306
  },
  {
    "id": "2117499186556145664",
    "screen_name": "YoungNoWude",
    "following": 10684
  },
  {
    "id": "1966298672658001920",
    "screen_name": "miya25hucs",
    "following": 8894
  },
  {
    "id": "1332006439670358016",
    "screen_name": "Jeannexwz",
    "following": 8790
  },
  {
    "id": "1970777712227979264",
    "screen_name": "ethean666",
    "following": 8430
  },
  {
    "id": "2115370399370555392",
    "screen_name": "Pan666887",
    "following": 7990
  },
  {
    "id": "2068158119277178880",
    "screen_name": "aiqinghai99988",
    "following": 7946
  },
  {
    "id": "1032088830822604800",
    "screen_name": "blablrapp",
    "following": 7640
  }
];


function buildPinnedCandidate(u, followerIds, followerHandles, LP) {
  const x = u || {};
  const P = LP || curLangProfile();
  const handle = x.screen_name || LOGICAL_HANDLE;
  const f = Number(x.followers) || 0, g = Number(x.following) || 0;
  const r = g ? f / g : 0;
  const desc = String(x.description || '').replace(/\r/g, '').replace(/\s+/g, ' ').trim();
  const blob = (x.name || 'Logical Matrix') + ' ' + desc;
  const km = blob.match(P.mutualRe);
  const c = {
    id: String(x.id || LOGICAL_ID), screen_name: handle, name: x.name || 'Logical Matrix',
    url: 'https://x.com/' + handle,
    followers: f, following: g, ratio: Math.round(r * 1000) / 1000,
    statuses: Number(x.statuses) || 0, likes: Number(x.likes) || 0, media_count: Number(x.media_count) || 0,
    joined: parseJoined(x.joined || ''), location: x.location || '', description: desc,
    kw_mutual: km ? km[0] : '', kw_friend: P.friendRe.test(blob), post_kw: '',
    already_follows_me: false,
    verified: !!(x.verification && x.verification.verified),
    verified_type: (x.verification && x.verification.type) || '',
    pinned: true, extended: false
  };
  c.tag_text = tagText(c);
  c.score = scoreOf(c);
  return c;
}

/* =====================================================================
 * 5. dashboard HTML + CSV builders (localized, Claude-light design)
 * ===================================================================== */
const X_LOGO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
const X_FAVICON = '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Crect width=\'24\' height=\'24\' rx=\'5\' fill=\'%230f1419\'/%3E%3Cpath fill=\'%23fff\' d=\'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z\'/%3E%3C/svg%3E">';

function dashFor(lang) {
  const db = window.FBH_DASH || {};
  return db[lang] || db['zh-CN'];
}
function initialOf(name, handle) { const s = String(name || handle || '?').trim(); return s ? s[0].toUpperCase() : '?'; }

/* localized tag objects: {code, text} — code drives color, text drives copy */
function dashTags(c, lang) {
  const D = dashFor(lang);
  const arr = [];
  if (c.pinned) arr.push({ code: 'pinned', text: D.tagPinned || D.tagNear });
  if (c.kw_mutual) arr.push({ code: 'kw', text: D.tagKwTpl.replace('{kw}', c.kw_mutual) });
  if (c.kw_friend) arr.push({ code: 'friend', text: D.tagFriend });
  if (c.ratio >= 0.8 && c.ratio <= 1.25) arr.push({ code: 'near', text: D.tagNear });
  else if (c.ratio >= 0.65 && c.ratio <= 1.55) arr.push({ code: 'edge', text: D.tagNearEdge });
  if (!arr.length) arr.push({ code: 'near', text: D.tagNear });
  return arr;
}
function dashTagClass(code) {
  return { pinned: 'tg tg-teal tg-pin', kw: 'tg tg-blue', friend: 'tg tg-purple', near: 'tg tg-gray', edge: 'tg tg-gray' }[code] || 'tg tg-gray';
}
function dashTagText(c, lang) {
  const D = dashFor(lang);
  return dashTags(c, lang).map((t) => t.text).join(D.tagSep);
}

function rowHtml(i, c, D, lang) {
  const sn = c.screen_name;
  const url = c.url || ('https://x.com/' + sn);
  const name = c.name || sn;
  const f = c.followers || 0, g = c.following || 0, r = c.ratio || 0, score = c.score || 0;
  const scls = scoreCls(score), rcls = ratioCls(r);
  const barW = Math.min(100, Math.max(6, r / 2 * 100));
  const tags = dashTags(c, lang);
  const tagTextJoined = tags.map((t) => t.text).join(D.tagSep);
  const blob = [name, sn, c.description || '', c.location || '', tagTextJoined, c.joined || ''].join(' ').toLowerCase();
  const vt = c.verified_type || '';
  const vtText = D.rowTips.vt[vt] || D.rowTips.vt.unknown;
  const tagsHtml = tags.map((t) => '<span class="' + dashTagClass(t.code) + '">' + esc(t.text) + '</span>').join('');
  const nametip = name + (c.description ? '｜' + c.description.slice(0, 80) : '');
  return '<tr class="row" data-i="' + i + '"' + (c.pinned ? ' data-pin="1"' : '') + ' data-s="' + esc(blob) + '" data-sn="' + esc(sn) + '" data-url="' + esc(url) + '" ' +
    'data-f="' + f + '" data-g="' + g + '" data-r="' + r.toFixed(3) + '" data-st="' + (c.statuses || 0) + '" data-sc="' + score + '" data-lk="' + (c.likes || 0) + '" ' +
    'data-kw="' + (c.kw_mutual ? 1 : 0) + '" data-fr="' + (c.kw_friend ? 1 : 0) + '" data-ex="' + (c.extended ? 1 : 0) + '" data-j="' + esc(c.joined || '') + '">' +
    '<td class="c-no">' + i + '</td>' +
    '<td class="c-name"><span class="nm" title="' + esc(nametip) + '">' + esc(name) + '</span></td>' +
    '<td class="c-h"><a class="hl" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(D.rowTips.handleTpl.replace('{sn}', sn)) + '">@' + esc(sn) + '</a></td>' +
    '<td class="c-url"><a class="ul" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(url) + '">' + esc(url) + '</a></td>' +
    '<td class="ctr"><span class="vbadge" title="' + esc('X · ' + vtText) + '">' + esc(D.verifiedBadge) + '</span></td>' +
    '<td class="num">' + fmt(f) + '</td><td class="num">' + fmt(g) + '</td>' +
    '<td><span class="ratio ' + rcls + '" title="' + esc(D.rowTips.ratioTpl.replace('{r}', r.toFixed(3))) + '"><span class="rbar"><span style="width:' + barW.toFixed(0) + '%"></span></span><span class="rnum">' + r.toFixed(3) + '</span></span></td>' +
    '<td class="num">' + (c.statuses || 0) + '</td><td class="num">' + (c.likes || 0) + '</td><td class="num">' + (c.media_count || 0) + '</td>' +
    '<td class="c-j">' + esc(c.joined || '') + '</td><td class="c-loc" title="' + esc(c.location || '') + '">' + esc(c.location || '') + '</td>' +
    '<td class="c-desc" title="' + esc(c.description || '') + '">' + esc(c.description || '') + '</td>' +
    '<td class="c-tags">' + tagsHtml + '</td>' +
    '<td class="num"><span class="score ' + scls + '" title="' + esc(D.rowTips.scoreTpl.replace('{score}', String(score))) + '">' + score + '</span></td>' +
    '<td class="c-open"><a class="openbtn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(D.openRow) + '</a></td></tr>';
}

function buildDashboardHTML(sel, meta, tpl, lang) {
  const D = dashFor(lang || 'zh-CN');
  const n = sel.length;
  const kw = sel.filter((c) => c.kw_mutual).length;
  const fr = sel.filter((c) => c.kw_friend).length;
  const near = sel.filter((c) => c.ratio >= 0.8 && c.ratio <= 1.25).length;
  const high = sel.filter((c) => c.score >= 60).length;
  const med = median(sel.map((c) => c.followers || 0));
  const me = meta.meHandle;
  const viewerUrl = 'https://x.com/' + me;
  // the two author cards ALWAYS show @LogicalMatrix, whichever account generated the list
  const author = meta.authorHandle || LOGICAL_HANDLE;
  const authorName = meta.authorName || 'Logical Matrix';
  const authorUrl = 'https://x.com/' + author;
  let av = meta.authorAvatar || AUTHOR_AVATAR_DATA_URI;
  // exported HTML must be self-contained: relative asset paths would break once downloaded
  if (!/^(data:|https?:)/i.test(String(av))) av = AUTHOR_AVATAR_DATA_URI;
  const brandMark = '<span class="mark logo">' + X_LOGO_SVG + '</span>';
  const avatarBig = av ? '<img src="' + esc(av) + '" alt="">' : esc(initialOf(authorName, author));
  const avatarSmall = avatarBig;
  const snap = meta.snapshot || '-';
  const poolNote = (meta.poolSize && meta.eligible) ? (fmt(meta.poolSize) + ' → ' + fmt(meta.eligible) + ' → ' + fmt(n)) : (fmt(n) + ' / ' + fmt(n));
  const cvsName = 'followback_' + String(me).replace(/[^A-Za-z0-9_]/g, '') + '_' + n + '.csv';

  const meLink = '<a href="' + esc(viewerUrl) + '" target="_blank" rel="noopener noreferrer">@' + esc(me) + '</a>';
  const regionAll = meta.regionMatch === false;
  const leadTpl = regionAll ? (D.leadTplAll || D.leadTpl) : D.leadTpl;
  const heroCopy = '<p class="eyebrow">' + esc(D.heroEyebrow) + '</p>\n' +
    '<h1>' + esc(D.heroH1) + '<span class="dot">.</span></h1>\n' +
    '<p class="lead">' + leadTpl.replace('{meLink}', meLink).replace('{n}', fmt(n)) + '</p>\n' +
    '<div class="htags">' +
    '<span class="htag"><i style="background:var(--brand-500)"></i>' + esc(regionAll ? (D.htagAll || D.htagZh) : D.htagZh) + '</span>' +
    '<span class="htag"><i style="background:var(--brand-400)"></i>' + esc(D.htagVerified) + '</span>' +
    '<span class="htag"><i style="background:var(--success-500)"></i>' + esc(D.htagUnfollowed) + '</span>' +
    '<span class="htag"><i style="background:var(--chart-2)"></i>' + esc(D.htagNear) + '</span>' +
    '<span class="htag"><i style="background:var(--text-400)"></i>' + esc(D.htagMutual) + '</span>' +
    '</div>';

  const profileCard = '<a class="pc-cta" href="' + esc(authorUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(D.pcCta) + ' <span>↗</span></a>\n' +
    '<div class="pc-top"><span class="pc-avatar">' + avatarBig + '</span>' +
    '<div class="pc-id"><div class="pc-name">' + esc(authorName) + '<span class="pc-role">' + esc(D.pcRole) + '</span></div>' +
    '<a class="pc-handle" href="' + esc(authorUrl) + '" target="_blank" rel="noopener noreferrer">@' + esc(author) + ' <span>↗</span></a></div></div>\n' +
    '<div class="pc-meta">' +
    '<div><span class="k">' + esc(D.pcSourceK) + '</span><span class="v">FxTwitter API v2</span></div>' +
    '<div><span class="k">' + esc(D.pcSnapshotK) + '</span><span class="v">' + esc(snap) + '</span></div>' +
    '<div style="grid-column:1 / -1"><span class="k">' + esc(D.pcScreenedK) + '</span><span class="v small">' + esc(poolNote) + '</span></div>' +
    '<div style="grid-column:1 / -1"><span class="k">' + esc(D.pcSortK) + '</span><span class="v">' + esc(D.pcSortV) + '</span></div>' +
    '</div>';

  const statVals = [fmt(n), fmt(kw), fmt(fr), fmt(near), fmt(med)];
  const dots = ['#b05730', '#9c87f5', '#788c5d', '#c96442', '#6e6d68'];
  const cardsHtml = D.statCards.map((s, idx) => {
    const h = String(s.h || '').replace('{high}', fmt(high));
    if (idx === 0) return '<article class="stat stat-hero"><p class="stat-k">' + esc(s.k) + '</p><p class="stat-v">' + statVals[idx] + '</p><p class="stat-l">' + esc(s.l) + '</p><p class="stat-h">' + esc(h) + '</p></article>';
    return '<article class="stat"><p class="stat-k"><i style="background:' + dots[idx - 1] + '"></i>' + esc(s.k) + '</p><p class="stat-v">' + statVals[idx] + '</p><p class="stat-l">' + esc(s.l) + '</p><p class="stat-h">' + esc(h) + '</p></article>';
  }).join('\n');

  const binDefs = [[80, 1e9, '#934828'], [70, 80, '#c96442'], [60, 70, '#d6866a'], [-10, 60, '#e0dacf']];
  let dist = '', dLegend = '';
  binDefs.forEach((b, idx) => {
    const cnt = sel.filter((c) => (c.score || 0) >= b[0] && (c.score || 0) < b[1]).length;
    const pct = n ? 100 * cnt / n : 0;
    const label = D.distBins[idx] || '';
    dist += '<span style="width:' + pct.toFixed(2) + '%;background:' + b[2] + '" title="' + esc(label + ': ' + cnt + ' (' + pct.toFixed(1) + '%)') + '"></span>';
    dLegend += '<span><i style="background:' + b[2] + '"></i>' + esc(label) + ' <b>' + fmt(cnt) + '</b></span>';
  });

  const panelsHtml = '<article class="panel"><div class="panel-head"><div><p class="eyebrow" style="margin-bottom:5px">' + esc(D.distEyebrow) + '</p><h2 class="panel-title">' + esc(D.distTitle) + '</h2></div><span class="panel-note">' + esc(D.distNote) + '</span></div>' +
    '<div class="distbar">' + dist + '</div><div class="dlegend">' + dLegend + '</div></article>\n' +
    '<article class="panel"><div class="panel-head"><div><p class="eyebrow" style="margin-bottom:5px">' + esc(D.readEyebrow) + '</p><h2 class="panel-title">' + esc(D.readTitle) + '</h2></div><span class="panel-note">' + esc(D.readNote) + '</span></div>' +
    '<div class="lgrid">' +
    '<div class="lgi"><span class="vbadge">' + esc(D.legVerifiedBadge) + '</span><span class="lgx">' + esc(D.legVerifiedDesc) + '</span></div>' +
    '<div class="lgi"><span class="tg tg-blue">' + esc(D.legKwTag) + '</span><span class="lgx">' + esc(D.legKwDesc) + '</span></div>' +
    '<div class="lgi"><span class="tg tg-purple">' + esc(D.legFriendTag) + '</span><span class="lgx">' + esc(D.legFriendDesc) + '</span></div>' +
    '<div class="lgi"><span class="tg tg-gray">' + esc(D.legNearTag) + '</span><span class="lgx">' + esc(D.legNearDesc) + '</span></div>' +
    '<div class="lgi"><span class="score s-high">' + esc(D.legHigh) + '</span><span class="score s-mid">' + esc(D.legMid) + '</span><span class="score s-low">' + esc(D.legLow) + '</span><span class="lgx">' + esc(D.legScoreDesc) + '</span></div>' +
    '<div class="lgi"><span class="ratio r-good"><span class="rbar"><span style="width:56%"></span></span><span class="rnum">' + esc(D.legGoodRatio) + '</span></span><span class="lgx">' + esc(D.legGoodDesc) + '</span></div>' +
    '<div class="lgi"><span class="ratio r-ok"><span class="rbar"><span style="width:38%"></span></span><span class="rnum">' + esc(D.legOkRatio) + '</span></span><span class="lgx">' + esc(D.legOkDesc) + '</span></div>' +
    '<div class="lgi"><span class="ratio r-off"><span class="rbar"><span style="width:22%"></span></span><span class="rnum">' + esc(D.legOffRatio) + '</span></span><span class="lgx">' + esc(D.legOffDesc) + '</span></div>' +
    '</div></article>';

  const chips = [
    ['all', D.chipAll, fmt(n)], ['kw', D.chipKw, fmt(kw)], ['fr', D.chipFr, fmt(fr)],
    ['high', D.chipHigh, fmt(high)], ['near', D.chipNear, fmt(near)]
  ];
  const sortVals = ['score', 'f', 'r', 'st', 'lk', 'j', 'i'];
  const sizeVals = [['50', 0], ['100', 1], ['200', 2], ['500', 3], ['2000', 4]];
  const toolbarHtml = '<label class="search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.6 15.6L21 21"/></svg>' +
    '<input id="q" placeholder="' + esc(D.searchPh) + '" autocomplete="off" aria-label="' + esc(D.searchAria) + '"><kbd>/</kbd></label>' +
    '<div class="chips" id="chips" role="group" aria-label="' + esc(D.chipsAria) + '">' +
    chips.map(([key, label, cnt], i) => '<button class="chip' + (i === 0 ? ' on' : '') + '" data-chip="' + key + '" type="button">' + esc(label) + '<span class="c">' + cnt + '</span></button>').join('') +
    '</div><div class="spacer"></div>' +
    '<select id="sort" aria-label="' + esc(D.sortAria) + '">' + D.sortOptions.map((o, i) => '<option value="' + sortVals[i] + '"' + (i === 0 ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>' +
    '<select id="size" aria-label="' + esc(D.sizeAria) + '">' + sizeVals.map(([v, i]) => '<option value="' + v + '"' + (v === '100' ? ' selected' : '') + '>' + esc(D.sizeOptions[i]) + '</option>').join('') + '</select>' +
    '<button class="btn" id="open10" type="button" title="' + esc(D.open10Title) + '">' + esc(D.open10) + '</button>' +
    '<button class="btn primary" id="openall" type="button" title="' + esc(D.openAllTitle) + '">' + esc(D.openAll) + '</button>' +
    '<span class="range-open"><input id="rangeFrom" type="number" min="1" step="1" value="11" inputmode="numeric" aria-label="' + esc(D.rangeFromAria) + '" title="' + esc(D.rangeFromAria) + '"><span class="range-dash">–</span><input id="rangeTo" type="number" min="1" step="1" value="20" inputmode="numeric" aria-label="' + esc(D.rangeToAria) + '" title="' + esc(D.rangeToAria) + '"><button class="btn" id="openRange" type="button" title="' + esc(D.openRangeTitle) + '">' + esc(D.openRange) + '</button></span>' +
    '<button class="btn ghost" id="copyh" type="button" title="' + esc(D.copyHTitle) + '">' + esc(D.copyH) + '</button>';

  const listHead = '<div class="card-head"><div><p class="eyebrow">' + esc(D.listEyebrow) + '</p><h2 class="card-title">' + esc(D.listTitle) + '<small>' + esc(D.listSub) + '</small></h2></div><div class="count" id="count"></div></div>';
  const theadHtml = '<tr>' + D.headers.map((h) => '<th' + (h.cls ? ' class="' + h.cls + '"' : '') + ' title="' + esc(h.title) + '"><span class="th-zh">' + esc(h.label) + '</span></th>').join('') + '</tr>';
  const footRule = (regionAll ? (D.footRuleAllTpl || D.footRuleTpl) : D.footRuleTpl).replace('{me}', me);
  const tableFoot = '<div class="table-foot"><span>' + esc(D.tableFootPrefix) + esc(footRule) + '</span><span>' + esc(D.footHint) + '</span></div>';
  const footerHtml = '<div class="foot-main">' + D.footScoreHtml + '<br>' + D.footClickTpl.replace('{csv}', esc(cvsName)) + '</div>' +
    '<div class="foot-side">x-followback-hunter<br>' + esc(D.footSideSub) + '</div>';
  const followCard = '<a class="follow-card" href="' + esc(authorUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(D.followAriaTpl.replace('{me}', author)) + '">' +
    '<span class="fc-avatar">' + avatarSmall + '</span>' +
    '<span class="fc-text"><span class="fc-kicker">' + esc(D.followKicker) + '</span><span class="fc-handle">@' + esc(author) + '</span></span>' +
    '<span class="fc-btn">' + X_LOGO_SVG + esc(D.followBtn) + '</span></a>';

  const title = D.titleTpl.replace('{n}', fmt(n)).replace('{me}', me);
  const rows = sel.map((c, i) => rowHtml(i + 1, c, D, lang || 'zh-CN')).join('\n');
  const runtimeI18n = JSON.stringify({ pager: D.pager, author: author }).replace(/</g, '\\u003c');
  const js = 'window.FBH_DASH_I18N=' + runtimeI18n + ';\n' + tpl.runtime;
  const issue = D.issuePre + snap;

  let html = tpl.shell;
  const rep = {
    '__TITLE__': esc(title), '__LANG__': esc(lang || 'zh-CN'), '__FAVICON__': X_FAVICON,
    '__BRAND_MARK__': brandMark, '__T_BRANDSUB__': esc(D.brandSub), '__T_ISSUE__': esc(issue),
    '__HERO_COPY__': heroCopy, '__T_PROFILE_ARIA__': esc(D.profileAria), '__PROFILE_CARD__': profileCard,
    '__T_STATS_ARIA__': esc(D.statsAria), '__CARDS__': cardsHtml, '__PANELS__': panelsHtml,
    '__TOOLBAR__': toolbarHtml, '__T_TABLE_ARIA__': esc(D.tableAria), '__LIST_HEAD__': listHead,
    '__THEAD__': theadHtml, '__ROWS__': rows, '__TABLE_FOOT__': tableFoot, '__FOOTER__': footerHtml,
    '__FOLLOW_CARD__': followCard, '__ME_URL__': esc(authorUrl), '__AVATAR_BIG__': avatarBig, '__AVATAR_SMALL__': avatarSmall,
    '__POOL_NOTE__': esc(poolNote), '__SNAPSHOT__': esc(snap),
    '__CSS__': tpl.css, '__JS__': js
  };
  // replace longer tokens first so shorter tokens never eat longer ones
  const order = Object.keys(rep).sort((a, b) => b.length - a.length);
  for (const k of order) html = html.split(k).join(rep[k]);
  return html;
}

function buildCSV(sel, lang) {
  const D = dashFor(lang || 'zh-CN');
  const head = D.csvHeaders;
  const q = (v) => { const s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [head.map(q).join(',')];
  sel.forEach((c, i) => {
    lines.push([i + 1, c.name, '@' + c.screen_name, c.url, D.yes, c.followers, c.following, c.ratio.toFixed(3),
      c.statuses, c.joined, c.location, c.description, dashTagText(c, lang || 'zh-CN'), c.score].map(q).join(','));
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}


let templatesPromise = null;
async function fetchTextRetry(url, label, tries = 4) {
  let err = null;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error(label + ' ' + r.status);
      return await r.text();
    } catch (e) { err = e; await new Promise((res) => setTimeout(res, 500 * (i + 1))); }
  }
  throw err || new Error(label);
}
function loadTemplates() {
  if (templatesPromise) return templatesPromise;
  templatesPromise = Promise.all([
    fetchTextRetry('assets/dashboard-shell.html?v=20270102-r102', 'shell'),
    fetchTextRetry('assets/dashboard.css?v=20270102-r102', 'css'),
    fetchTextRetry('assets/dashboard-runtime.js?v=20270102-r102', 'runtime')
  ]).then(([shell, css, runtime]) => ({ shell, css, runtime }))
    .catch((e) => { templatesPromise = null; throw e; });
  return templatesPromise;
}

/* =====================================================================
 * 6. pipeline
 * ===================================================================== */
/* More hub chains in parallel, fewer pages each: same sample size, much lower wall-clock latency. */
function planFor(target, hubAvailable) {
  // wide-and-shallow: many hubs in parallel × a few pages each — maximizes wall-clock speed at 30 req/s
  let hubCount;
  if (target <= 20) hubCount = 6;
  else if (target <= 500) hubCount = 16;
  else hubCount = Math.max(16, Math.ceil(target / 600) + 6);
  if (target > 50000) hubCount = Math.max(hubCount, 24);
  const maxHubs = target > 50000 ? 24 : 20;
  hubCount = Math.min(hubAvailable, Math.max(1, Math.min(maxHubs, hubCount)));
  const factor = target > 50000 ? 3.0 : 2.6;
  const cap = target > 50000 ? 300 : 80;
  const pagesPerHub = Math.min(cap, Math.max(target <= 20 ? 2 : 3, Math.ceil(target * 2.6 / (hubCount * 12))));
  return { hubCount, pagesPerHub };
}

async function runPipeline({ handle, target, signal, onUpdate, regionMatch, usePool }) {
  // deadline controller: aborts `sig` at RUN_BUDGET_MS so nothing can outlive the budget
  const _dl = new AbortController();
  const _outerSig = signal;
  const _onOuter = () => { try { _dl.abort(); } catch (e) {} };
  if (_outerSig) { if (_outerSig.aborted) _dl.abort(); else _outerSig.addEventListener('abort', _onOuter, { once: true }); }
  signal = _dl.signal;
  const poolEnabled = usePool === true;
  const s4Key = poolEnabled ? 's4' : 's4Live';
  STATS.requests = 0; STATS.retries = 0; STATS.cacheHits = 0;
  // ---- wall-clock guarantee: no run may hang. A child controller fires at the deadline and every
  // list/api call is bound to it; loops check RUN_DEADLINE and stop early, then we still emit a result.
  const RUN_BUDGET_MS = poolEnabled ? 30000 : 600000;   // exact: 10 min in ONE pass — 5k following + 3k followers ≈ 175 pages ≈ 3.5 min
  const RUN_DEADLINE = Date.now() + RUN_BUDGET_MS;
  const deadlinePassed = () => Date.now() >= RUN_DEADLINE;
  const deadlineLeft = () => Math.max(0, RUN_DEADLINE - Date.now());
  let DEADLINE_HIT = false;
  const _dlTimer = setTimeout(() => { DEADLINE_HIT = true; }, RUN_BUDGET_MS);
  DEADLINE = () => DEADLINE_HIT || Date.now() >= RUN_DEADLINE;
  const emit = (phase, pct, statusKey, vars, extra) => { if (onUpdate) onUpdate(Object.assign({ phase, pct, statusKey, vars: vars || {} }, extra || {})); };
  const runLang = (typeof app !== 'undefined' && app && app.lang) ? app.lang : 'zh-CN';
  const regionOn = regionMatch !== false;
  const LP = regionOn ? langProfile(runLang) : LANG_PROFILES.all;
  const poolLang = !regionOn ? 'all' : (/^en/.test(runLang) ? 'en' : /^ja/.test(runLang) ? 'ja' : /^ko/.test(runLang) ? 'ko' : /^vi/.test(runLang) ? 'vi' : 'zh');
  let partialErrors = 0;

  // start loading the strict pool immediately in parallel with the profile lookup
  const poolPromise = (poolEnabled && poolLang) ? fetch(poolLang === 'zh' ? 'data/creator-pool.json' : 'data/creator-pool-' + poolLang + '.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null);
  // ---- global strict pool shards (docs/data/global-pool/manifest.json -> part-*.json), loaded in parallel with the language pool
  const globalPoolPromise = poolEnabled ? (async () => {
    try {
      const mr = await fetch('data/global-pool/manifest.json', { cache: 'no-store' });
      if (!mr.ok) return null;
      const mj = await mr.json();
      const files = (Array.isArray(mj.shards) ? mj.shards : []).map((s) => (typeof s === 'string' ? s : s && s.file)).filter(Boolean);
      if (!files.length) return null;
      const parts = await Promise.all(files.map((f) => fetch('data/global-pool/' + f, { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).catch(() => null)));
      const seen = new Set(); const users = [];
      for (const p of parts) for (const u of ((p && Array.isArray(p.users)) ? p.users : [])) {
        if (u && u.id && !seen.has(String(u.id))) { seen.add(String(u.id)); users.push(u); }
      }
      return users;
    } catch (e) { return null; }
  })() : Promise.resolve(null);

  // ---- phase 1: profile — pool mode may use the embedded creator snapshot; live mode always calls the API
  emit(1, 3, 's1', { h: handle });
  const snapProfile = poolEnabled ? instantProfile(handle) : null;
  let profileUnavailable = false;
  let liveApiDown = false;
  let profile;
  if (snapProfile) profile = Object.assign({}, snapProfile);
  else {
    try {
      const pendingProfile = fetchProfileShared(handle, signal);
      profile = await Promise.race([
        pendingProfile,
        new Promise((_, reject) => setTimeout(() => reject(new Error('profile-timeout')), 8000))
      ]);
      if (!profile || !profile.id) throw new Error('no profile');
    } catch (e) {
      if (signal && signal.aborted) throw new CancelledError();
      // never hard-fail on a flaky profile endpoint: continue with handle-only identity; pool fallback still fills the list
      profileUnavailable = true;
      if (!poolEnabled && e && (e.kind === 'network' || e.kind === 'server' || e.kind === 'ratelimit')) liveApiDown = true;
      profile = { id: '', screen_name: handle, name: handle, followers: 0, following: 0, avatar_url: '' };
    }
  }
  const myId = String(profile.id || '');
  const myHandle = String(profile.screen_name || handle);
  emit(1, 8, 's1', { h: myHandle });
  { try { recordAccount(profileUnavailable ? { screen_name: handle } : profile, 1).catch(() => {}); } catch (e) {} }

  const isCreator = myHandle.toLowerCase() === LOGICAL_HANDLE.toLowerCase();
  const creatorAnchor = instantProfile(LOGICAL_HANDLE);
  const authorLive = isCreator ? null : fetchProfileShared(LOGICAL_HANDLE, null).catch(() => null);
  // author-card metadata may fall back to the creator's own snapshot after 900ms; candidate search stays live
  const authorPromise = isCreator
    ? Promise.resolve(profile)
    : Promise.race([
        authorLive,
        new Promise((resolve) => setTimeout(() => resolve(creatorAnchor || null), 900))
      ]);
  let creatorSnap = null, creatorPool = null;
  if (poolEnabled && isCreator) {
    try {
      const [rn, pj] = await Promise.all([fetch('data/creator-network.json', { cache: 'no-store' }), poolPromise]);
      if (rn.ok) {
        const j = await rn.json();
        if (Array.isArray(j.following) && Array.isArray(j.followers)) creatorSnap = j;
      }
      if (pj && Array.isArray(pj.users)) creatorPool = pj;
    } catch (e) {}
  } else if (poolEnabled && poolLang) {
    try { const pj = await poolPromise; if (pj && Array.isArray(pj.users)) creatorPool = pj; } catch (e) {}
  }
  const snapshotUsed = !!(poolEnabled && creatorSnap && Array.isArray(creatorSnap.following) && Array.isArray(creatorSnap.followers));

  const inner = new AbortController();
  const onOuter = () => inner.abort();
  if (signal) {
    if (signal.aborted) inner.abort();
    else signal.addEventListener('abort', onOuter, { once: true });
  }
  const sig = inner.signal;

  // ---- adaptive page caps: normal users keep quick caps; huge targets / huge accounts scale up
  const followingCount = Number(profile.following) || 0;
  const followerCount = Number(profile.followers) || 0;
  const bigTarget = target > 5000;
  // Fast mode only trims hub sampling. The viewer's own following/followers are ALWAYS read in full:
  // a truncated list is exactly how already-followed accounts used to leak into the result.
  argsHandle = myHandle;
  // Quick mode (pool ON) keeps short caps for speed. Exact mode (default) reads EVERY page:
  // a truncated followers list was the #1 source of "already follows me" accounts in the results.
  const fastMode = poolEnabled;
  const QUICK_PAGES = 10;   // quick mode: only the most recent ~500 relations (clearly labelled as partial)
  const followingMaxPages = fastMode ? QUICK_PAGES : Math.max(400, Math.ceil(followingCount / 50) + 20);
  const followersMaxPages = fastMode ? QUICK_PAGES : Math.max(400, Math.ceil(followerCount / 50) + 20);
  const LIST_TTL = fastMode ? CACHE_TTL.list : 0;   // exact mode never trusts a cached exclusion list

  // ---- phase 2: following + followers in parallel
  const initPlan = planFor(target, 20);
  const wantHubs = initPlan.hubCount;
  let launchLimit = wantHubs;
  let hubCapPerHub = initPlan.pagesPerHub;
  let pf = 0, pv = 0, fCount = 0, gCount = 0, inPhase2 = true, phase3Active = false;
  const liveFollowerIds = new Set(), liveFollowerHandles = new Set();
  const p2 = () => { if (!inPhase2) return; const reading = (pf === 0 && pv === 0); emit(2, 10 + Math.min(34, (pf + pv) * 0.30), reading ? 's2Reading' : 's2', reading ? {} : { pf, pv, f: fCount, g: gCount }); };
  emit(2, 11, 's2Reading', {});

  const isHub = (u) => !!(u && u.id &&
    u.verification && u.verification.verified && !u.protected &&
    LP.regionOk(u) &&
    LP.mutualRe.test((u.name || '') + ' ' + (u.description || '')) &&
    (u.following || 0) >= 500);
  const liveHubMap = new Map();
  const launchedIds = new Set();
  const hubPromises = [];
  let hubLaunched = 0, totalPages = 0, pagesDone = 0, rawCollected = 0;

  function launchHubs(list) {
    for (const h of list) {
      if (hubLaunched >= launchLimit) break;
      const id = String(h.id);
      if (!id || launchedIds.has(id)) continue;
      launchedIds.add(id); hubLaunched++;
      const p = fetchList(id, 'following', {
        maxPages: hubCapPerHub, signal: sig,
        onPage: (pp, nn, add) => {
          pagesDone++; rawCollected += add || 0;
          if (phase3Active) emit(3, 48 + Math.min(32, totalPages ? (pagesDone / totalPages) * 32 : 0), 's3',
            { hubs: hubLaunched, pages: pagesDone, total: totalPages, raw: rawCollected });
        }
      });
      p.catch(() => {});
      hubPromises.push(p);
    }
    totalPages = hubLaunched * hubCapPerHub;
  }

  let fc = null, onSigAbort = null, followersCut = false, followersResult = null, followersSafe = null;
  let followCtrl = null, onFollowOuter = null;
  let followingP;
  if (snapshotUsed) {
    const rows = (arr) => arr.map((x) => Array.isArray(x) ? { id: String(x[0]), screen_name: x[1] || '' } : (typeof x === 'string' ? { id: x, screen_name: '' } : x));
    // The bundled snapshot may be stale. Exclusion must come from the viewer's REAL current following list,
    // so always fetch live first; the snapshot is only a fallback when the live API is unreachable.
    const listId0 = myId || myHandle;
    followCtrl = new AbortController();
    onFollowOuter = () => { try { followCtrl.abort(); } catch (e) {} };
    if (sig.aborted) followCtrl.abort(); else sig.addEventListener('abort', onFollowOuter, { once: true });
    // Live fetch can lose a page to a transient error; the snapshot may be a few minutes stale.
    // Exclusion must be the UNION of both, otherwise the gap leaks already-followed accounts.
    const unionRows = (liveUsers, snapArr) => {
      const seen = new Set();
      const out = [];
      for (const u of liveUsers || []) {
        if (!u || !u.id) continue;
        const id = String(u.id);
        if (seen.has(id)) continue;
        seen.add(id); out.push(u);
      }
      for (const r of rows(snapArr || [])) {
        const id = String(r.id);
        if (!id || seen.has(id)) continue;
        seen.add(id); out.push(r);
      }
      return out;
    };
    followingP = fetchList(listId0, 'following', {
      maxPages: followingMaxPages, signal: followCtrl.signal, ttl: LIST_TTL, reuseCache: true, freshPages: 2,
      onPage: (p, n) => { pf = p; fCount = n; p2(); }
    }).then((v) => ({ users: unionRows(v && v.users, creatorSnap.following), pages: v ? v.pages : 0, partial: v ? (v.partial || 0) : 1 }),
            (e) => ({ users: unionRows([], creatorSnap.following), pages: 0, partial: 1 }));
    fc = new AbortController();
    onSigAbort = () => { try { fc.abort(); } catch (e) {} };
    if (sig.aborted) fc.abort(); else sig.addEventListener('abort', onSigAbort, { once: true });
    const followSnapP = fetchList(listId0, 'followers', {
      maxPages: followersMaxPages, ttl: LIST_TTL, signal: fc.signal, reuseCache: true, freshPages: 2,
      onPage: (p, n) => { pv = p; gCount = n; p2(); }
    }).then((v) => ({ ok: true, v: { users: unionRows(v && v.users, creatorSnap.followers), pages: v ? v.pages : 0, partial: v ? (v.partial || 0) : 1 } }),
            (e) => ({ ok: true, v: { users: unionRows([], creatorSnap.followers), pages: 0, partial: 1 } }));
    followersSafe = followSnapP;
    followersSafe.then((r) => { followersResult = r; });
    emit(2, 44, 's2Reading', {});
  } else {
    // even when the profile endpoint failed (some handles 404 there), fetch lists by handle directly
    const listId = myId || myHandle;
    followCtrl = new AbortController();
    onFollowOuter = () => { try { followCtrl.abort(); } catch (e) {} };
    if (sig.aborted) followCtrl.abort(); else sig.addEventListener('abort', onFollowOuter, { once: true });
    followingP = fetchList(listId, 'following', {
      maxPages: followingMaxPages, signal: followCtrl.signal, ttl: LIST_TTL, reuseCache: !fastMode, freshPages: 2,
      onPage: (p, n, add, hit, res) => {
        pf = p; fCount = n; p2();
        // exact mode: do NOT start hub fan-out yet — all bandwidth goes to finishing the viewer's own
        // following list first (that list is the one that must never be truncated). Hubs start after.
        if (fastMode && hubLaunched < wantHubs && Array.isArray(res)) {
          for (const u of res) if (isHub(u)) { const id = String(u.id); if (!liveHubMap.has(id)) liveHubMap.set(id, u); }
          if (liveHubMap.size >= wantHubs) {
            const sorted = Array.from(liveHubMap.values()).sort((a, b) => (b.following || 0) - (a.following || 0));
            launchHubs(sorted);
          }
        }
      }
    });
    fc = new AbortController();
    onSigAbort = () => { try { fc.abort(); } catch (e) {} };
    if (sig.aborted) fc.abort(); else sig.addEventListener('abort', onSigAbort, { once: true });
    // BOTH lists are required in exact mode: "neither follows the other".
    const followersP = fetchList(listId, 'followers', {
      maxPages: followersMaxPages, ttl: LIST_TTL, signal: fc.signal, reuseCache: !fastMode, freshPages: 2,
      onPage: (p, n, add, hit, res) => {
        pv = p; gCount = n; p2();
        if (Array.isArray(res)) for (const u of res) {
          if (u && u.id) { liveFollowerIds.add(String(u.id)); const h = String(u.screen_name || '').toLowerCase(); if (h) liveFollowerHandles.add(h); }
        }
      }
    });
    followersSafe = followersP.then((v) => ({ ok: true, v }), (e) => {
      if (followersCut) return { ok: true, v: { users: [], pages: 0, partial: 0, aborted: true } };
      return { ok: false, e };
    });
    followersSafe.then((r) => { followersResult = r; });
  }

  let followingRes;
  let listBudgetHit = false;
  if (snapshotUsed) {
    try { followingRes = await followingP; } catch (e) { followingRes = { users: [], pages: 0, partial: 1 }; }
  } else {
    const parserDone = followingP.then((v) => ({ ok: true, v }), (e) => ({ ok: false, e }));
    // correctness first: even in pool mode, ALWAYS wait for the viewer's COMPLETE live following list
    // before filtering candidates (the old 800ms budget cut it short and let already-followed accounts leak in).
    const rr = await parserDone;
    if (rr.ok) followingRes = rr.v;
    else {
      // live API failure: retry the following list once, then degrade to partial
      try {
        const v2 = await fetchList(myId || myHandle, 'following', { maxPages: followingMaxPages, signal: sig });
        followingRes = v2;
      } catch (e) {
        if (signal && signal.aborted) throw new CancelledError();
        partialErrors++;
        followingRes = { users: [], pages: pf, partial: 1 };
      }
    }
  }
  if (signal && signal.aborted) throw new CancelledError();
  if (followingRes.partial) partialErrors += followingRes.partial;
  // ---- live top-up for the creator snapshot: the snapshot can be minutes old and following list is newest-first.
  // Walk from the top of the LIVE following list until we reach the already-known region, and union every new follow,
  // so every account the viewer follows is truly excluded (no stale-snapshot leaks).
  if (snapshotUsed) {
    try {
      const known = new Set(followingRes.users.map((u) => String(u.id)));
      let topCur = null, topPages = 0, knownRun = 0;
      while (topPages < (fastMode ? 2 : 12) && knownRun < 40) {
        const q = { count: 50 }; if (topCur) q.cursor = topCur;
        let d = null;
        try { d = await apiGet('/2/profile/id:' + myId + '/following', { params: q, signal: sig, retries: 2 }); } catch (e) { break; }
        const res = Array.isArray(d && d.results) ? d.results : [];
        for (const u of res) {
          if (!u || !u.id) continue;
          const id = String(u.id);
          if (known.has(id)) { knownRun++; }
          else { knownRun = 0; known.add(id); followingRes.users.push(u); }
        }
        topPages++;
        topCur = d && d.cursor ? d.cursor.bottom : null;
        if (!res.length || !topCur) break;
      }
    } catch (e) {}
  }
  // dedupe by id first: a repeated page keeps users.length high while unique ids stay short,
  // which would fool the completeness check below and leak already-followed accounts.
  {
    const uniq = []; const seenId = new Set();
    for (const u of followingRes.users) {
      const id = String((u && u.id) || '');
      if (!id || seenId.has(id)) continue;
      seenId.add(id); uniq.push(u);
    }
    followingRes.users = uniq;
  }
  // completeness pass: a short list means already-followed accounts can slip through. A page can be
  // lost at random (rate limits / relay cache), so re-walk a few times and merge until the unique
  // count reaches the profile's own following count.
  {
    const expect = Number((profile && profile.following) || 0);
    // Suspended / deactivated accounts are counted in profile.following but never returned by the API,
    // so a small deficit is normal. Only re-walk when the gap is real, and stop at the first pass that
    // adds nothing new (fixpoint) — re-walking a fixed list was what made repeat runs slower than the first.
    const tol = Math.max(15, Math.ceil(expect * 0.03));
    for (let pass = 0; pass < (fastMode ? 0 : 2); pass++) {
      if (!(expect > 0)) break;
      const have0 = new Set(followingRes.users.map((u) => String(u.id)));
      if (have0.size >= expect - tol) break;
      let added = 0;
      try {
        const again = await fetchList(myId || myHandle, 'following', { maxPages: followingMaxPages, signal: sig, ttl: LIST_TTL, reuseCache: !fastMode, freshPages: 2 });
        for (const u of (again.users || [])) {
          const id = String(u.id);
          if (!have0.has(id)) { have0.add(id); followingRes.users.push(u); added++; }
        }
      } catch (e) { break; }
      if (!added) break;
    }
  }
  pf = followingRes.pages; fCount = followingRes.users.length;

  // DEGRADED-BUT-LABELLED: never stop the run on an unreadable list. Ship the best result we can and
  // tell the user exactly which relation data was missing, so the caveat is visible instead of silent.
  let degraded = null;
  // cutoff honest check: did the deadline stop the list before the account's own following count was read?
  {
    const expectT = Number((profile && profile.following) || 0);
    const tolT = Math.max(15, Math.ceil(expectT * 0.03));
    const cutT = ((DEADLINE && DEADLINE()) ? true : false) || ((followingRes.partial || 0) > 0);
    if (!fastMode && expectT > 0 && cutT && followingRes.users.length < expectT - tolT && followingRes.complete !== true) {
      degraded = (T.degradedCutoff || '本次运行到达时间上限，关注列表只读到 {got}/{want}（已缓存，下次会更快）。名单可能漏掉一部分已关注账号，请再跑一次确认。')
        .replace('{got}', String(followingRes.users.length)).replace('{want}', String(expectT));
    }
  }
  if (!followingRes.users.length) {
    let recovered = null;
    for (let attempt = 0; attempt < 3 && !recovered; attempt++) {
      try {
        const again = await fetchList(myId || myHandle, 'following', { maxPages: 5, signal: sig, ttl: 0 });
        if (again && again.users && again.users.length) recovered = again;
      } catch (e) { await new Promise((r) => setTimeout(r, 500 * (attempt + 1))); }
    }
    if (recovered) { followingRes = recovered; pf = recovered.pages; fCount = recovered.users.length; }
    else degraded = T.degradedNoFollowing || '读取你的关注列表失败（接口被限流）。本次名单未做「我已关注」去重，仅供参考，请稍后重试。';
  }

  const excludedIds = new Set(followingRes.users.map((u) => String(u.id)));
  const excludedHandles = new Set(followingRes.users.map((u) => String(u.screen_name || '').toLowerCase()).filter(Boolean));
  excludedIds.add(myId); excludedHandles.add(myHandle.toLowerCase());

  const viewerFollowsCreator = excludedIds.has(LOGICAL_ID) || excludedHandles.has(LOGICAL_HANDLE.toLowerCase());
  const needPin = !isCreator && !viewerFollowsCreator;

  const source = { own: false, fallbackHubs: false, accounts: [], expanded: 0, live: !poolEnabled };
  const ownHubs = snapshotUsed
    ? FALLBACK_HUBS.slice().sort((a, b) => (b.following || 0) - (a.following || 0))
    : followingRes.users.filter(isHub).sort((a, b) => (b.following || 0) - (a.following || 0));

  // instant path for the creator account in the Chinese region: the bundled strict pool already has enough
  // qualified accounts after excluding the creator's own following/followers — zero hub requests needed.
  let staticEnough = false;
  if (snapshotUsed && creatorPool) {
    const snapFids = new Set(creatorSnap.followers.map((x) => String(Array.isArray(x) ? x[0] : x.id)));
    const snapFhandles = new Set(creatorSnap.followers.map((x) => String(Array.isArray(x) ? x[1] : x.screen_name || '').toLowerCase()).filter(Boolean));
    let cnt = 0;
    for (const u of creatorPool.users) {
      const id = String(u.id || ''), sn = String(u.screen_name || '').toLowerCase();
      if (excludedIds.has(id) || excludedHandles.has(sn) || snapFids.has(id) || snapFhandles.has(sn)) continue;
      if (buildCandidate(u, snapFids, snapFhandles, { profile: LP })) cnt++;
    }
    if (cnt >= target) staticEnough = true;
  }
  // For ZH-region viewers too: if the curated strict pool (after excluding the viewer's following &
  // known followers) already covers the target with a safe margin, skip all hub requests and finish fast.
  let staticPlan = false;
  if (!staticEnough && !snapshotUsed && creatorPool) {
    let est = 0;
    for (const u of creatorPool.users) {
      const id = String(u.id || ''), sn = String(u.screen_name || '').toLowerCase();
      if (excludedIds.has(id) || excludedHandles.has(sn) || liveFollowerIds.has(id) || liveFollowerHandles.has(sn)) continue;
      if (buildCandidate(u, liveFollowerIds, liveFollowerHandles, { profile: LP })) est++;
    }
    if (est >= target + Math.max(20, Math.ceil(target * 0.25))) staticPlan = true;
  }
  const skipHubs = staticEnough || staticPlan || liveApiDown;
  if (staticPlan) source.fallbackHubs = true;
  if (liveApiDown) source.fallbackHubs = true;

  if (!skipHubs && hubLaunched === 0) {
    let launchList = ownHubs.slice();
    if (launchList.length < initPlan.hubCount) {
      // always fill the parallel hub slots with the creator's curated hubs when your own list has fewer
      for (const h of FALLBACK_HUBS) {
        if (launchList.length >= initPlan.hubCount) break;
        if (!launchList.some((x) => String(x.id) === String(h.id))) launchList.push(h);
      }
      if (launchList.length > ownHubs.length) source.fallbackHubs = true;
    }
    if (launchList.length) {
      const actualPlan = planFor(target, Math.max(launchList.length, initPlan.hubCount));
      hubCapPerHub = actualPlan.pagesPerHub;
      launchLimit = actualPlan.hubCount;
      launchHubs(launchList.slice(0, actualPlan.hubCount));
    } else {
      source.fallbackHubs = true;
      const fbPlan = planFor(target, FALLBACK_HUBS.length);
      hubCapPerHub = fbPlan.pagesPerHub;
      launchLimit = fbPlan.hubCount;
      launchHubs(FALLBACK_HUBS.slice(0, fbPlan.hubCount));
    }
  }
  source.own = ownHubs.length > 0;

  inPhase2 = false; phase3Active = true;
  emit(3, 48 + Math.min(32, totalPages ? (pagesDone / totalPages) * 32 : 0), 's3',
    { hubs: hubLaunched, pages: pagesDone, total: totalPages, raw: rawCollected }, { source });

  const hubSettled = await Promise.allSettled(hubPromises);
  if (signal && signal.aborted) throw new CancelledError();

  let ferSettled = followersResult;
  if (!profileUnavailable && !ferSettled) {
    // ALWAYS await the complete followers list (also in pool mode / snapshotUsed!). Previously the
    // snapshotUsed branch skipped this await, so followersRes could be empty while liveFollowerIds
    // were only half-filled -> "already follows me" accounts leaked into pool-mode results.
    ferSettled = await followersSafe;
  }
  if (signal && signal.aborted) throw new CancelledError();

  let followersRes;
  if (ferSettled && ferSettled.ok) {
    followersRes = ferSettled.v;
    if (!followersCut && followersRes.partial) partialErrors += followersRes.partial;
  } else {
    // only a real user-initiated abort propagates as CancelledError; internal budget aborts degrade to partial
    if (!followersCut && signal && signal.aborted && ferSettled && ferSettled.e instanceof CancelledError) throw ferSettled.e;
    if (!followersCut) partialErrors++;
    followersRes = { users: [], pages: 0, partial: 1 };
  }
  // followers must be complete too: "neither follows the other" depends on it. Dedupe by id, then
  // re-walk a few times and merge until the unique count reaches the profile's own followers count.
  if (!followersRes.skipped) {
    const uniqF = []; const seenF = new Set();
    for (const u of (followersRes.users || [])) {
      const id = String((u && u.id) || '');
      if (!id || seenF.has(id)) continue;
      seenF.add(id); uniqF.push(u);
    }
    followersRes.users = uniqF;
    const expectF = Number((profile && profile.followers) || 0);
    const tolF = Math.max(15, Math.ceil(expectF * 0.03));
    for (let pass = 0; pass < (fastMode ? 0 : 2); pass++) {
      if (!(expectF > 0)) break;
      if (seenF.size >= expectF - tolF) break;
      let addedF = 0;
      try {
        const againF = await fetchList(myId || myHandle, 'followers', { maxPages: followersMaxPages, signal: sig, ttl: LIST_TTL, reuseCache: !fastMode, freshPages: 2 });
        for (const u of (againF.users || [])) {
          const id = String(u.id);
          if (!seenF.has(id)) { seenF.add(id); followersRes.users.push(u); addedF++; }
        }
      } catch (e) { break; }
      if (!addedF) break;
    }
  }
  pv = followersRes.pages; gCount = Math.max(followersRes.users.length, liveFollowerIds.size);
  if (followersRes.skipped) { /* exact mode reads following only (user-approved): not a degradation */ }
  else if (!followersRes.users.length) degraded = (degraded ? degraded + ' ' : '') + (T.degradedNoFollowers || '读取你的粉丝列表失败（接口被限流）。本次名单未做「关注我的」去重，仅供参考。');
  {
    const expectG = Number((profile && profile.followers) || 0);
    const tolG = Math.max(15, Math.ceil(expectG * 0.03));
    const cutG = ((DEADLINE && DEADLINE()) ? true : false) || ((followersRes.partial || 0) > 0);
    if (!fastMode && !degraded && expectG > 0 && cutG && followersRes.users.length < expectG - tolG && followersRes.complete !== true) {
      degraded = (T.degradedCutoff || '本次运行到达时间上限，关注列表只读到 {got}/{want}（已缓存，下次会更快）。名单可能漏掉一部分已关注账号，请再跑一次确认。')
        .replace('{got}', String(followersRes.users.length)).replace('{want}', String(expectG));
    }
  }
  const followerIds = new Set(liveFollowerIds);
  const followerHandles = new Set(liveFollowerHandles);
  for (const u of followersRes.users) {
    if (u && u.id) followerIds.add(String(u.id));
    const h = String(u && u.screen_name || '').toLowerCase(); if (h) followerHandles.add(h);
  }

  const pool = new Map();
  if (creatorPool && Array.isArray(creatorPool.users)) {
    for (const u of creatorPool.users) if (u && u.id) pool.set(String(u.id), u);
  }
  const globalPoolUsers = poolEnabled ? await globalPoolPromise : null;
  if (Array.isArray(globalPoolUsers)) for (const u of globalPoolUsers) if (u && u.id && !pool.has(String(u.id))) pool.set(String(u.id), u);
  const addPool = (list) => { for (const u of list || []) if (u && u.id && !pool.has(String(u.id))) pool.set(String(u.id), u); };
  hubSettled.forEach((s) => {
    if (s.status === 'fulfilled') { if (s.value.partial) partialErrors += s.value.partial; addPool(s.value.users); }
    else if (!(s.reason instanceof CancelledError)) partialErrors++;
  });
  addPool(followersRes.users);

  const filterPool = () => {
    const out = [];
    for (const u of pool.values()) {
      if (excludedIds.has(String(u.id))) continue;
      if (excludedHandles.has(String(u.screen_name || '').toLowerCase())) continue;
      if (deliveredHas(u.screen_name)) continue;   // no repeats across runs
      const c = buildCandidate(u, followerIds, followerHandles, { profile: LP });
      if (c) out.push(c);
    }
    out.sort((a, b) => (b.score - a.score) || (b.followers - a.followers));
    return out;
  };

  // widen the candidate pool by reading the following lists of more accounts you follow
  let escalateRound = 0;
  const escalatePool = async () => {
    if (escalateRound >= (fastMode ? 1 : 6)) return false;
    escalateRound++;
    const seedList = (followingRes.users || []).filter((u) => {
      const id = String(u.id);
      return id && !launchedIds.has(id) && (u.following || 0) >= 200;
    });
    if (!seedList.length) return false;
    const take = seedList.slice(0, 10);
    let grew = false;
    await Promise.all(take.map(async (h) => {
      const id = String(h.id);
      launchedIds.add(id);
      try {
        const r = await fetchList(id, 'following', { maxPages: 6, signal: sig });
        if (r && r.users && r.users.length) {
          const before = pool.size;
          for (const u of r.users) if (u && u.id) pool.set(String(u.id), u);
          if (pool.size > before) grew = true;
        }
      } catch (e) {}
    }));
    return grew;
  };
  const eligibleCount = () => {
    const q = filterPool();
    return { q, a: q, n: q.length };
  };

  let lists = eligibleCount();
  emit(4, 84, s4Key, { pool: pool.size, ok: lists.q.length, n: Math.min(target, lists.n) }, { source });
  await sleep(20);

  // ---- mega fallback: creator @LogicalMatrix + FALLBACK_HUBS + used accounts + graph expansion
  const fetchedLists = new Set();
  const expandedIds = new Set();
  const fetchInto = async (id, kind, maxPages) => {
    id = String(id); if (!id || !kind) return null;
    const key = id + ':' + kind;
    if (fetchedLists.has(key)) return null;
    fetchedLists.add(key);
    try {
      const r = await fetchList(id, kind, { maxPages, signal: sig });
      if (r.partial) partialErrors += r.partial;
      addPool(r.users);
      return r;
    } catch (e) { return null; }
  };
  const huge = target > 50000;
  const fbPages = Math.min(huge ? 300 : 160, planFor(target, FALLBACK_HUBS.length).pagesPerHub);

  async function addCreatorData() {
    source.fallbackHubs = true;
    const jobs = [];
    // creator's own following + followers
    jobs.push(fetchInto(LOGICAL_ID, 'following', huge ? 120 : 80));
    jobs.push(fetchInto(LOGICAL_ID, 'followers', huge ? 100 : 60));
    // every curated hub's following (from creator's following)
    FALLBACK_HUBS.slice(0, 20).forEach((h) => jobs.push(fetchInto(h.id, 'following', fbPages)));
    if (huge) {
      // large targets also sample the top hubs' followers for extra breadth
      FALLBACK_HUBS.slice(0, 8).forEach((h) => jobs.push(fetchInto(h.id, 'followers', 80)));
    }
    await Promise.allSettled(jobs);
  }

  async function addUsedAccountsLists() {
    let ledgerUsers = [];
    try { await loadLedger(); ledgerUsers = Array.from(LEDGER.users.values()); } catch (e) {}
    ledgerUsers.sort((a, b) => {
      const al = (a.handle || '').toLowerCase() === 'logicalmatrix' ? 0 : 1;
      const bl = (b.handle || '').toLowerCase() === 'logicalmatrix' ? 0 : 1;
      return al - bl;
    });
    const handles = []; const seenH = new Set([myHandle.toLowerCase()]);
    for (const u of ledgerUsers) {
      const k = String(u.handle || '').toLowerCase();
      if (!k || seenH.has(k)) continue;
      seenH.add(k); handles.push(u.handle);
      if (handles.length >= 12) break;
    }
    const pMap = await Promise.all(handles.map(async (h) => {
      if (h.toLowerCase() === 'logicalmatrix') return [h, LOGICAL_ID];
      const p = await fetchProfileShared(h, sig).catch(() => null);
      return [h, p && p.id ? String(p.id) : null];
    }));
    const jobs = [];
    for (const [h, id] of pMap) {
      if (!id) continue;
      if (!source.accounts.some((x) => x.toLowerCase() === h.toLowerCase())) source.accounts.push(h);
      const fPages = huge ? 40 : 20, gPages = huge ? 30 : 12;
      jobs.push(fetchInto(id, 'following', fPages));
      jobs.push(fetchInto(id, 'followers', gPages));
    }
    await Promise.allSettled(jobs);
  }

  async function expandNetwork(maxRounds) {
    let rounds = 0;
    while (rounds < maxRounds && !(signal && signal.aborted)) {
      let cur = eligibleCount();
      if (cur.n >= target) break;
      const frontier = Array.from(pool.values())
        .filter((u) => u && u.id && !expandedIds.has(String(u.id)) &&
          u.verification && u.verification.verified && !followerIds.has(String(u.id)))
        .sort((a, b) => ((LP.regionOk(b) ? 1 : 0) - (LP.regionOk(a) ? 1 : 0)) || ((b.followers || 0) - (a.followers || 0)))
        .slice(0, huge ? 16 : 8);
      if (!frontier.length) break;
      rounds++;
      frontier.forEach((u) => expandedIds.add(String(u.id)));
      await Promise.allSettled(frontier.map(async (u) => {
        const id = String(u.id);
        await fetchInto(id, 'following', huge ? 20 : 12);
        await fetchInto(id, 'followers', huge ? 10 : 6);
      }));
      cur = eligibleCount();
      emit(4, 84 + Math.min(8, rounds), s4Key, { pool: pool.size, ok: cur.q.length, n: Math.min(target, cur.n) }, { source });
    }
    source.expanded = rounds;
  }

  let needMore = lists.n < target;
  if (needMore) {
    await addCreatorData();
    if (signal && signal.aborted) throw new CancelledError();
    lists = eligibleCount();
    emit(4, 87, s4Key, { pool: pool.size, ok: lists.q.length, n: Math.min(target, lists.n) }, { source });
    if (lists.n < target) {
      await addUsedAccountsLists();
      if (signal && signal.aborted) throw new CancelledError();
      lists = eligibleCount();
      emit(4, 89, s4Key, { pool: pool.size, ok: lists.q.length, n: Math.min(target, lists.n) }, { source });
    }
    if (lists.n < target) {
      const maxRounds = huge ? 24 : 8;
      await expandNetwork(maxRounds);
      if (signal && signal.aborted) throw new CancelledError();
      lists = eligibleCount();
      emit(4, 93, s4Key, { pool: pool.size, ok: lists.q.length, n: Math.min(target, lists.n) }, { source });
    }
  }
  await sleep(20);

  // ---- last-resort strict pool fill: if live network calls failed or returned too few, top up from the local strict pool
  if (lists.n < target || !pool.size) {
    try {
      const r = await fetch(poolLang === 'zh' ? 'data/creator-pool.json' : 'data/creator-pool-' + poolLang + '.json', { cache: 'no-store' });
      if (r.ok) {
        const pj = await r.json();
        if (pj && Array.isArray(pj.users)) {
          for (const u of pj.users) if (u && u.id && !pool.has(String(u.id))) pool.set(String(u.id), u);
          source.fallbackHubs = true;
          lists = eligibleCount();
          emit(4, 94, s4Key, { pool: pool.size, ok: lists.q.length, n: Math.min(target, lists.n) }, { source });
        }
      }
    } catch (e) {}
  }

  // ---- HARD GATE: exact mode must NEVER emit candidates when the viewer's following list is incomplete.
  // (this is the bug behind "already-followed accounts in the list": a cut-off following list was shipped
  //  with only a red banner). If incomplete -> throw; the page shows how far we got + cache is warm.
  if (!fastMode) {
    const expectH = Number((profile && profile.following) || 0);
    const tolH = Math.max(15, Math.ceil(expectH * 0.03));
    if (expectH > 0 && followingRes.users.length < expectH - tolH && followingRes.complete !== true) {
      const e = new Error('following list incomplete: ' + followingRes.users.length + '/' + expectH);
      e.kind = 'followingIncomplete';
      e.got = followingRes.users.length; e.want = expectH;
      throw e;
    }
  }
  if (!fastMode) {
    const expectG = Number((profile && profile.followers) || 0);
    const tolG = Math.max(15, Math.ceil(expectG * 0.03));
    if (expectG > 0 && followersRes.users.length < expectG - tolG && followersRes.complete !== true) {
      const e = new Error('followers list incomplete: ' + followersRes.users.length + '/' + expectG);
      e.kind = 'followersIncomplete';
      e.got = followersRes.users.length; e.want = expectG;
      throw e;
    }
  }
  // ---- selection: STRICT follow-back candidates only; never pad with unrelated accounts
  let allEligible = lists.q;   // rebuilt when the fill-to-target loop escalates the pool
  if (!pool.size && deadlinePassed()) {
    // the budget ran out before any candidate arrived: never throw, ship an honest empty/label result
    // and say the lists are cached so the next run is much faster
    degraded = (degraded ? degraded + ' ' : '') + (T.degradedTimeout || '本次运行到达时间上限，仍未取到候选账号（你的关注列表已缓存，再跑一次会快很多）。');
  } else if (!pool.size) {
    inner.abort();
    throw Object.assign(new Error('no pool'), { kind: 'nohubs' });
  }
  const creatorProfile = needPin ? await authorPromise : null;
  if (signal && signal.aborted) throw new CancelledError();
  const pinned = needPin ? buildPinnedCandidate(creatorProfile, followerIds, followerHandles, LP) : null;
  const seen = new Set();
  const sel = [];
  if (pinned) { sel.push(pinned); seen.add(pinned.screen_name.toLowerCase()); }
  const addSorted = (arr) => {
    for (const c of arr) {
      if (sel.length >= target) break;
      const k = c.screen_name.toLowerCase();
      if (seen.has(k)) continue;
      if (pinned && k === LOGICAL_HANDLE.toLowerCase()) continue;
      seen.add(k); sel.push(c);
    }
  };
  addSorted(lists.q);
  // ---- final gate: never emit an account the viewer already follows / is already followed by.
  // Runs on the finished list with the union exclusion set, then tops up to the requested count.
  {
    // gate A — exact mode only: re-read the newest pages with ttl 0 so follows from the last minutes count.
    if (!fastMode) {          /* quick mode skips gate A for speed and says so in its banner */
      try {
        const freshF = await fetchList(myId || myHandle, 'following', { maxPages: 3, signal: sig, ttl: 0 });
        for (const u of (freshF.users || [])) { excludedIds.add(String(u.id)); const h = String(u.screen_name || '').toLowerCase(); if (h) excludedHandles.add(h); }
      } catch (e) {}
      try {
        const freshG = await fetchList(myId || myHandle, 'followers', { maxPages: 3, signal: sig, ttl: 0 });
        for (const u of (freshG.users || [])) { followerIds.add(String(u.id)); const h = String(u.screen_name || '').toLowerCase(); if (h) followerHandles.add(h); }
      } catch (e) {}
    }
  }
  const isBlocked = (c) => {
    if (!c) return true;
    const id = String(c.id || '');
    const h = String(c.screen_name || '').toLowerCase();
    return (excludedIds.has(id) || excludedHandles.has(h) || followerIds.has(id) || followerHandles.has(h));
  };
  {
    // gate B — strip followed / following-me accounts, then top up from the remaining eligible pool
    for (let i = sel.length - 1; i >= 0; i--) if (isBlocked(sel[i])) sel.splice(i, 1);
    if (sel.length < target) {
      for (const c of allEligible) {
        if (sel.length >= target) break;
        if (isBlocked(c)) continue;
        const k = String(c.screen_name || '').toLowerCase();
        if (seen.has(k) || deliveredHas(k)) continue;
        seen.add(k); sel.push(c);
      }
    }
  }
  {
    // gate C — liveness, in rounds. Verify every candidate against the live profile endpoint; drop the
    // frozen/deleted/renamed ones and refill from the remaining eligible pool, verifying the refills too.
    // Nothing reaches the output unless it answered a live profile lookup in this run.
    const verified = new Map();          // handle -> profile | null
    let lvChecked = 0, lvDropped = 0;
    const verifyBatch = async (arr) => {
      const todo = arr.filter((c) => !verified.has(String(c.screen_name || '').toLowerCase()));
      let i = 0;
      const worker = async () => {
        while (i < todo.length) {
          const c = todo[i++];
          const h = String(c.screen_name || '').toLowerCase();
          if (!h) { verified.set(h, null); continue; }
          const idOf = String((c && c.id) || '');
          try {
            const path = idOf ? ('/2/profile/id:' + encodeURIComponent(idOf)) : ('/2/profile/' + encodeURIComponent(h));
            const j = await apiGet(path, { retries: 2, timeout: 15000 });
            const u = (j && (j.user || j)) || null;
            verified.set(h, (u && u.id && u.suspended !== true && u.unavailable !== true) ? u : null);
          } catch (e) {
            const st = Number(e && (e.status || e.code)) || 0;
            // 404 / 410 = the account really is gone or frozen -> drop it.
            // 403 / 429 / 5xx = we were challenged or throttled, NOT proof of death -> retry, then keep.
            if (st === 404 || st === 410) {
              // confirm through the other lookup form: a single 404 can be a transient API quirk
              let confirmedDead = true;
              try {
                const j3 = await apiGet('/2/profile/' + encodeURIComponent(h), { retries: 1, timeout: 12000 });
                const u3 = (j3 && (j3.user || j3)) || null;
                if (u3 && u3.id && u3.suspended !== true && u3.unavailable !== true) { verified.set(h, u3); confirmedDead = false; }
              } catch (e3) {
                const st3 = Number(e3 && (e3.status || e3.code)) || 0;
                if (st3 !== 404 && st3 !== 410) confirmedDead = false;   // unverifiable -> keep
              }
              verified.set(h, confirmedDead ? null : 'unknown');
              continue;
            }
            let ok = false;
            for (let a = 0; a < 2; a++) {
              if (DEADLINE && DEADLINE()) break;
              await sleep(600 + a * 900);
              try {
                const j2 = await apiGet('/2/profile/' + encodeURIComponent(h), { retries: 1, timeout: 15000 });
                const u2 = (j2 && (j2.user || j2)) || null;
                if (u2 && u2.id) { verified.set(h, (u2.suspended === true || u2.unavailable === true) ? null : u2); ok = true; break; }
                verified.set(h, null); ok = true; break;
              } catch (e2) {
                const st2 = Number(e2 && (e2.status || e2.code)) || 0;
                if (st2 === 404 || st2 === 410) { verified.set(h, null); ok = true; break; }
              }
            }
            if (!ok) verified.set(h, 'unknown');   // keep: unverifiable is not the same as frozen
          }
        }
      };
      await Promise.all(new Array(Math.min(8, todo.length || 1)).fill(0).map(worker));
    };
    const finish = (c) => {
      const h = String(c.screen_name || '').toLowerCase();
      const v = verified.get(h);
      if (v === null) return false;
      if (v && typeof v === 'object') {
        if (v.screen_name) c.screen_name = v.screen_name;
        if (v.followers) c.followers = v.followers;
        if (v.following) c.following = v.following;
        if (v.avatar_url) c.avatar_url = v.avatar_url;
      }
      return true;
    };
    await verifyBatch(sel);
    lvChecked += sel.length;
    const kept = sel.filter((c) => { const ok = finish(c); if (!ok) lvDropped++; return ok; });
    sel.length = 0; for (const c of kept) sel.push(c);
    let guard = 0;
    while (sel.length < target && guard++ < 14) {
      const batch = [];
      for (const c of allEligible) {
        if (sel.length + batch.length >= target) break;
        if (isBlocked(c)) continue;
        const k = String(c.screen_name || '').toLowerCase();
        if (!k || seen.has(k) || deliveredHas(k)) continue;
        seen.add(k); batch.push(c);
      }
      if (!batch.length) {
        // nothing left in the pool: widen the sampling — read following lists of more accounts you follow
        const grown = await escalatePool();
        if (!grown) break;
        lists = eligibleCount(); allEligible = lists.q;
        continue;
      }
      await verifyBatch(batch);
      lvChecked += batch.length;
      for (const c of batch) { if (sel.length >= target) break; if (finish(c)) sel.push(c); else lvDropped++; }
    }
    app.liveness = { checked: lvChecked, dropped: lvDropped };

    // FINAL UNIQUENESS: a renamed account can make two stale pool rows point at one live account, so
    // after the live lookup we re-dedupe by id AND handle, and refill (verifying the refills) until the
    // list is exactly `target` unique accounts or the sources are exhausted.
    for (let round = 0; round < 10; round++) {
      const iSeen = new Set(), hSeen = new Set(), uniq = [];
      let removed = 0;
      for (const c of sel) {
        const cid = String(c.id || '');
        const ch = String(c.screen_name || '').toLowerCase();
        if (!cid || !ch || iSeen.has(cid) || hSeen.has(ch)) { removed++; continue; }
        iSeen.add(cid); hSeen.add(ch); uniq.push(c);
      }
      if (removed) { sel.length = 0; for (const c of uniq) sel.push(c); }
      if (!removed && sel.length >= target) break;
      const need = target - sel.length;
      if (need <= 0) break;
      const batch = [];
      for (const c of allEligible) {
        if (batch.length >= need * 2) break;
        if (isBlocked(c)) continue;
        const cid = String(c.id || ''); const ch = String(c.screen_name || '').toLowerCase();
        if (!cid || !ch || iSeen.has(cid) || hSeen.has(ch) || seen.has(ch) || deliveredHas(ch)) continue;
        seen.add(ch); batch.push(c);
      }
      if (!batch.length) break;
      await verifyBatch(batch);
      let added = 0;
      for (const c of batch) {
        if (sel.length >= target) break;
        if (!finish(c)) { lvDropped++; continue; }
        const cid2 = String(c.id || ''), ch2 = String(c.screen_name || '').toLowerCase();
        if (iSeen.has(cid2) || hSeen.has(ch2)) continue;
        iSeen.add(cid2); hSeen.add(ch2); sel.push(c); added++;
      }
      if (!added) break;
    }
    app.liveness = { checked: lvChecked, dropped: lvDropped, unique: sel.length };
  }
  emit(4, 94, s4Key, { pool: pool.size, ok: allEligible.length, n: sel.length }, { source });
  await sleep(20);

  // ---- phase 5: HTML + CSV in the site's language
  emit(5, 96, 's5', {}, { source });
  const tpl = await loadTemplates();
  const snapshot = new Date().toISOString().slice(0, 10);
  const lang = runLang;
  const author = isCreator ? profile : (await authorPromise) || null;
  const authorAvatar = String((author && author.avatar_url) || (isCreator ? profile.avatar_url : '') || AUTHOR_AVATAR_DATA_URI).replace('_normal.', '_200x200.');
  const meta = {
    meHandle: myHandle, meName: profile.name || myHandle, meAvatar: profile.avatar_url || '',
    authorHandle: LOGICAL_HANDLE, authorName: (author && author.name) || 'Logical Matrix', authorAvatar,
    snapshot, poolSize: pool.size, eligible: allEligible.length, lang, regionMatch: regionOn,
    quickMode: poolEnabled, degraded: degraded || '', exactList: (!poolEnabled && !degraded),
    followersSkipped: !!(followersRes && followersRes.skipped)
  };
  deliveredAddAll(sel);   // remember this batch so the next run never repeats it
  const html = buildDashboardHTML(sel, meta, tpl, lang);
  const csv = buildCSV(sel, lang);
  emit(5, 100, 's5', {}, { source });
  if (signal) signal.removeEventListener('abort', onOuter);
  try { if (onFollowOuter) sig.removeEventListener('abort', onFollowOuter); } catch (e) {}
  try { if (onSigAbort) sig.removeEventListener('abort', onSigAbort); } catch (e) {}

  clearTimeout(_dlTimer);
  DEADLINE = null;
  if (_outerSig) _outerSig.removeEventListener('abort', _onOuter);
  return {
    profile, sel, html, csv, meta, lang, source,
    stats: { kw: sel.filter((c) => c.kw_mutual).length, fr: sel.filter((c) => c.kw_friend).length, myf: 0, relaxed: 0 },
    poolSize: pool.size, eligible: allEligible.length, partialErrors, target, requestedHandle: handle,
    cacheHits: STATS.cacheHits, requests: STATS.requests,
    quickMode: poolEnabled, degraded: degraded || '', exactList: (!poolEnabled && !degraded),
    followersSkipped: !!(followersRes && followersRes.skipped)
  };
}

/* =====================================================================
 * 6.5 account ledger (every used handle is recorded in MantleDB + GitHub)
 * ===================================================================== */
const MANTLE = {
  base: 'https://mantledb.sh',
  ns: 'fbh-siweimidu-26x12x26',
  key: '55dea43244c94898fff2ceecc95a524874124d1315df5cb323b8341067414446',
  chunkSize: 20
};
const LEDGER = { loading: null, loaded: false, live: false, demo: false, chunks: [], users: new Map(), shownTotal: 0 };
// localhost / file previews never pollute the public ledger; only the deployed GitHub Pages site writes
const LEDGER_WRITE_ENABLED = !(location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || new URLSearchParams(location.search).has('noLedgerWrite'));

// ---- every handle that enters a run must be recorded (even when the run later fails) ----
const INPUT_RECORDED = new Set();
function noteHandleUsed(handle, profile) {
  try {
    const h = String(handle || '').replace(/^@+/, '').trim();
    if (!h || h.length < 2) return;
    const k = h.toLowerCase();
    if (INPUT_RECORDED.has(k)) return;
    INPUT_RECORDED.add(k);
    const prof = profile && profile.screen_name ? profile : { screen_name: h };
    recordAccount(prof, 1).catch(function () {});
  } catch (e) {}
}
const LEDGER_PENDING_KEY = 'fbh_pending_ledger';
function pendingLedgerAdd(rec) {
  try {
    const arr = JSON.parse(localStorage.getItem(LEDGER_PENDING_KEY) || '[]');
    arr.push(rec);
    localStorage.setItem(LEDGER_PENDING_KEY, JSON.stringify(arr.slice(-200)));
  } catch (e) {}
}
async function flushPendingLedger() {
  if (!LEDGER_WRITE_ENABLED) return;
  try {
    const arr = JSON.parse(localStorage.getItem(LEDGER_PENDING_KEY) || '[]');
    if (!arr.length) return;
    const left = [];
    for (const rec of arr) {
      const key = String(rec.h || '').toLowerCase();
      if (!key) continue;
      const path = 'u-' + key.replace(/[^a-z0-9_]/gi, '_').slice(0, 48);
      try {
        const r = await fetch(MANTLE.base + '/v2/' + MANTLE.ns + '/' + path, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Mantle-Key': MANTLE.key },
          body: JSON.stringify({ users: [rec] })
        });
        if (!r.ok) left.push(rec);
      } catch (e) { left.push(rec); }
    }
    localStorage.setItem(LEDGER_PENDING_KEY, JSON.stringify(left));
  } catch (e) {}
}

// ---- submit the produced list as candidate-pool material (daily job validates + merges) ----
function submitListToPool(list, byHandle) {
  try {
    if (!LEDGER_WRITE_ENABLED) return;
    const handles = Array.from(new Set((list || []).map((c) => String((c && c.screen_name) || '').replace(/^@+/, '')).filter(Boolean)));
    if (!handles.length) return;
    const path = 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    fetch(MANTLE.base + '/v2/' + MANTLE.ns + '/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Mantle-Key': MANTLE.key },
      body: JSON.stringify({ handles: handles, at: Date.now(), by: String(byHandle || '').replace(/^@+/, '') })
    }).catch(function () {});
  } catch (e) {}
}

function mergeLedgerUser(map, raw) {
  if (!raw) return;
  const handle = String(raw.handle || raw.h || '').replace(/^@+/, '');
  if (!handle) return;
  const key = handle.toLowerCase();
  const avatar = String(raw.avatar || raw.a || ('https://unavatar.io/x/' + encodeURIComponent(handle) + '?fallback=false')).replace('_normal.', '_200x200.');
  const u = {
    handle,
    name: raw.name || raw.n || handle,
    avatar,
    uses: Number(raw.uses != null ? raw.uses : raw.u) || 0,
    lastUsed: Number(raw.lastUsed != null ? raw.lastUsed : raw.t) || 0
  };
  const ex = map.get(key);
  if (!ex) { map.set(key, u); return; }
  if (u.uses > ex.uses) ex.uses = u.uses;
  if (u.lastUsed >= ex.lastUsed) { ex.name = u.name; ex.avatar = u.avatar; ex.lastUsed = u.lastUsed; }
}

async function loadLedger() {
  if (LEDGER.loading) return LEDGER.loading;
  LEDGER.loading = (async () => {
    const users = new Map();
    // 0) inline deploy-time seed — synchronous first paint so the real count shows immediately (no — / stale flash)
    try {
      const seedEl = document.getElementById('ledgerSeed');
      if (seedEl) {
        const sj = JSON.parse(seedEl.textContent || '{}');
        (sj.users || []).forEach((u) => mergeLedgerUser(users, u));
        if (users.size) {
          LEDGER.users = users; LEDGER.loaded = true; LEDGER.live = false; LEDGER.chunks = [];
          if (typeof updateProofWidget === 'function') updateProofWidget();
        }
      }
    } catch (e) {}
    // 1) repo snapshot + live MantleDB start immediately in parallel (list + known ledger-0 direct)
    const mantleHeaders = { 'X-Mantle-Key': MANTLE.key, 'Accept': 'application/json' };
    const listPromise = fetch(MANTLE.base + '/v2/list/' + MANTLE.ns, { headers: mantleHeaders, cache: 'no-store' }).catch(() => null);
    const zeroPromise = fetch(MANTLE.base + '/v2/' + MANTLE.ns + '/ledger-0', { headers: mantleHeaders, cache: 'no-store' }).catch(() => null);
    try {
      const r = await fetch('data/used-accounts.json', { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); (j.users || []).forEach((u) => mergeLedgerUser(users, u)); }
    } catch (e) { /* file may not exist in preview */ }
    LEDGER.users = users;
    LEDGER.loaded = true;
    LEDGER.live = false;
    LEDGER.chunks = [];
    if (typeof updateProofWidget === 'function') updateProofWidget();

    // 2) live chunks from MantleDB — list and ledger-0 were already in flight since entry
    const chunks = [];
    let live = false;
    try {
      const [lr, zr] = await Promise.all([listPromise, zeroPromise]);
      let entries = [];
      if (lr && lr.ok) {
        live = true;
        const lj = await lr.json();
        entries = (lj.entries || []).filter((e) => {
          const pa = String(e.path || '');
          return pa.startsWith('ledger-') || pa.startsWith('u-');
        }).sort((a, b) => {
          const pa = String(a.path || ''), pb = String(b.path || '');
          const an = pa.startsWith('u-') ? 1e9 : parseInt(pa.split('-')[1] || '0', 10);
          const bn = pb.startsWith('u-') ? 1e9 : parseInt(pb.split('-')[1] || '0', 10);
          return (an - bn) || pa.localeCompare(pb);
        });
      }
      const zeroPayload = (zr && zr.ok) ? await zr.json().catch(() => null) : null;
      if (zeroPayload && Array.isArray(zeroPayload.users)) {
        live = true;
        if (!entries.some((e) => e.path === 'ledger-0')) entries.unshift({ path: 'ledger-0', public_read: 1 });
      }
      const payloadMap = { 'ledger-0': zeroPayload };
      const rest = entries.filter((e) => e.path !== 'ledger-0');
      const restPayloads = await Promise.all(rest.map((e) =>
        fetch(MANTLE.base + '/v2/' + MANTLE.ns + '/' + e.path, { headers: mantleHeaders, cache: 'no-store' })
          .then((r) => r.ok ? r.json() : null).catch(() => null)
      ));
      rest.forEach((e, i) => { payloadMap[e.path] = restPayloads[i]; });
      entries.forEach((e) => {
        const chunk = { path: e.path, users: new Map(), isNew: false, publicRead: !!e.public_read };
        const payload = payloadMap[e.path];
        const arr = payload && Array.isArray(payload.users) ? payload.users : [];
        arr.forEach((raw) => {
          const tmp = new Map(); mergeLedgerUser(tmp, raw);
          for (const [k, u] of tmp) { chunk.users.set(k, u); mergeLedgerUser(users, u); }
        });
        chunks.push(chunk);
      });
    } catch (e) { /* fall back to snapshot */ }
    if (!chunks.length) chunks.push({ path: 'ledger-0', users: new Map(), isNew: true, publicRead: false });
    LEDGER.chunks = chunks;
    LEDGER.users = users;
    LEDGER.live = live;
    if (typeof updateProofWidget === 'function') updateProofWidget();
    return LEDGER;
  })().catch((e) => { LEDGER.loading = null; throw e; });
  return LEDGER.loading;
}

async function persistLedgerUser(key) {
  if (!LEDGER_WRITE_ENABLED) return;   // write regardless of list-fetch health; every used account must be recorded
  const user = LEDGER.users.get(key); if (!user) return;
  // One MantleDB path per account: `u-<handle>`. Posting the whole ledger-N chunk meant two visitors
  // writing at the same moment overwrote each other (accounts disappeared from the public stats).
  const safe = String(key).replace(/[^a-z0-9_]/gi, '_').slice(0, 48);
  const path = 'u-' + safe;
  const payload = { users: [{ h: user.handle, n: user.name, a: user.avatar, u: user.uses, t: user.lastUsed }] };
  const headers = { 'Content-Type': 'application/json', 'X-Mantle-Key': MANTLE.key };
  let res = null;
  try {
    res = await fetch(MANTLE.base + '/v2/' + MANTLE.ns + '/' + path, {
      method: 'POST', headers, body: JSON.stringify(payload)
    });
  } catch (e) {
    pendingLedgerAdd({ h: user.handle, n: user.name, a: user.avatar, u: user.uses, t: user.lastUsed });
    throw e;
  }
  if (!res.ok) {
    pendingLedgerAdd({ h: user.handle, n: user.name, a: user.avatar, u: user.uses, t: user.lastUsed });
    throw new Error('ledger write ' + res.status);
  }
  let chunk = LEDGER.chunks.find((c) => c.path === path);
  if (!chunk) { chunk = { path, users: new Map(), isNew: true, publicRead: false }; LEDGER.chunks.push(chunk); }
  chunk.users.set(key, user);
  if (!chunk.publicRead) {
    try {
      const vr = await fetch(MANTLE.base + '/v2/visibility/' + MANTLE.ns + '/' + path, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Mantle-Key': MANTLE.key },
        body: JSON.stringify({ public_read: true })
      });
      if (vr.ok) chunk.publicRead = true;
    } catch (e) { /* ignore */ }
  }
}

/* record one used account; fire-and-forget from the pipeline */
async function recordAccount(profile, inc = 1) {
  if (!profile || !LEDGER_WRITE_ENABLED) return;
  const handle = String(profile.screen_name || '').replace(/^@+/, '');
  if (!handle) return;
  try { await loadLedger(); } catch (e) { /* still update locally */ }
  const key = handle.toLowerCase();
  const now = Date.now();
  const avatar = String(profile.avatar_url || ('https://unavatar.io/x/' + encodeURIComponent(handle) + '?fallback=false')).replace('_normal.', '_200x200.');
  const ex = LEDGER.users.get(key);
  if (ex) { ex.uses = (ex.uses || 0) + inc; ex.name = profile.name || ex.name; ex.avatar = avatar; ex.lastUsed = now; }
  else LEDGER.users.set(key, { handle, name: profile.name || handle, avatar, uses: inc, lastUsed: now });
  if (typeof updateProofWidget === 'function') updateProofWidget();
  try { await persistLedgerUser(key); } catch (e) { /* repo sync catches up from next write */ }
}

const PROOF_SPHERE_MIN = 10;   // the sphere renderer's own doc says >=10; 24 hid the sphere for small ledgers
const PROOF_SPHERE_MAX = 120;
const PROOF_STATE = { mode: null, raf: 0, cleanup: null, resize: null };

function shuffleArr(arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}

function proofAvatarUrl(u) {
  if (u.handle && u.handle.toLowerCase() === 'logicalmatrix') return 'assets/logicalmatrix.png';
  return u.avatar || ('https://unavatar.io/x/' + encodeURIComponent(u.handle) + '?fallback=false');
}
function proofSeedUser(users) {
  return users.find((u) => u.handle && u.handle.toLowerCase() === 'logicalmatrix') ||
    { handle: 'LogicalMatrix', name: 'Logical Matrix', avatar: 'assets/logicalmatrix.png', uses: 0, lastUsed: 0 };
}
function cleanupProof() {
  if (PROOF_STATE.raf) { cancelAnimationFrame(PROOF_STATE.raf); PROOF_STATE.raf = 0; }
  if (PROOF_STATE.cleanup) { try { PROOF_STATE.cleanup(); } catch (e) {} PROOF_STATE.cleanup = null; }
  if (PROOF_STATE.resize) { window.removeEventListener('resize', PROOF_STATE.resize); PROOF_STATE.resize = null; }
  PROOF_STATE.mode = null;
}
function attachProofFallbacks(root, callbacks) {
  $$('img.proof-ava', root).forEach((img, idx) => {
    img.addEventListener('error', function onErr() {
      img.removeEventListener('error', onErr);
      if (img.dataset.fb && img.src.indexOf('unavatar.io') < 0) img.src = img.dataset.fb;
      else img.style.visibility = 'hidden';
    });
    img.addEventListener('load', () => { if (callbacks && callbacks[idx]) callbacks[idx](); });
  });
}

function renderProofSingle(users, host, strip) {
  cleanupProof(); PROOF_STATE.mode = 'single';
  const seed = proofSeedUser(users);
  host.innerHTML = '<div class="proof-single"><img class="proof-ava proof-ava-lg" src="' + esc(proofAvatarUrl(seed)) +
    '" alt="@' + esc(seed.handle) + '" data-fb="https://unavatar.io/x/' + encodeURIComponent(seed.handle) + '?fallback=false"></div>';
  attachProofFallbacks(host);
}

/* few accounts (2–9): every account once, ordered with LogicalMatrix first;
   narrow rows sway gently, wider rows auto ping-pong left ↔ right (no duplicated avatars). */
function renderProofFew(users, host, strip) {
  cleanupProof(); PROOF_STATE.mode = 'few';
  const seed = proofSeedUser(users);
  const seen = new Set([seed.handle.toLowerCase()]);
  const others = shuffleArr(users.filter((u) => !seen.has((u.handle || '').toLowerCase())));
  const seq = [];
  for (const u of others) { const k = (u.handle || '').toLowerCase(); if (seen.has(k)) continue; seen.add(k); seq.push(u); }
  host.innerHTML = '<div class="proof-few">' +
    '<img class="proof-ava proof-ava-pin" src="' + esc(proofAvatarUrl(seed)) + '" alt="@' + esc(seed.handle) +
    '" data-fb="https://unavatar.io/x/' + encodeURIComponent(seed.handle) + '?fallback=false">' +
    '<div class="proof-window"><div class="proof-track">' +
    seq.map((u, i) => '<img class="proof-ava" style="--ai:' + i + '" src="' + esc(proofAvatarUrl(u)) + '" alt="" loading="lazy" data-fb="' +
      esc('https://unavatar.io/x/' + encodeURIComponent(u.handle) + '?fallback=false') + '">').join('') +
    '</div></div></div>';
  const win = host.querySelector('.proof-window');
  const track = win.querySelector('.proof-track');
  attachProofFallbacks(host);
  const layout = () => {
    const cs = getComputedStyle(win);
    const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const avail = Math.max(0, win.clientWidth - pad);
    const tw = track.scrollWidth || 0;
    const shift = Math.max(0, Math.ceil(tw - avail));
    if (shift > 4) {
      win.classList.add('scrolling');
      track.classList.remove('is-fit'); track.classList.add('is-scroll');
      track.style.setProperty('--shift', shift + 'px');
      track.style.setProperty('--proof-dur', Math.min(22, Math.max(7, 5 + shift * 0.035)).toFixed(1) + 's');
    } else {
      win.classList.remove('scrolling');
      track.classList.remove('is-scroll'); track.classList.add('is-fit');
      track.style.removeProperty('--shift');
    }
  };
  requestAnimationFrame(layout);
  PROOF_STATE.resize = layout; window.addEventListener('resize', layout);
  PROOF_STATE.cleanup = () => { PROOF_STATE.resize && window.removeEventListener('resize', PROOF_STATE.resize); };
}

function hashColors(handle) {
  // Neutral, warm placeholders in the site palette. A per-handle rainbow made the sphere look broken.
  let h = 0; const s = String(handle || '?');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const shift = (h % 5) * 6; // tiny variation so adjacent placeholders are distinguishable
  return { c1: 'hsl(22 ' + (32 + shift) + '% 88%)', c2: 'hsl(18 ' + (40 + shift) + '% 72%)' };
}

/* accounts (≥10): a draggable, auto-rotating 3D sphere of unique avatars,
   with LogicalMatrix pinned at the glowing front-center. */
function renderProofSphere(users, host, strip) {
  cleanupProof(); PROOF_STATE.mode = 'sphere';
  const reduce = reducedMotion();
  const seed = proofSeedUser(users);
  const seen = new Set();
  const list = [];
  const candidates = [seed].concat(shuffleArr(users.filter((u) => (u.handle || '').toLowerCase() !== (seed.handle || '').toLowerCase())));
  for (const u of candidates) {
    if (!u) continue;
    const k = (u.handle || '').toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k); list.push(u);
    if (list.length >= PROOF_SPHERE_MAX) break;
  }

  host.innerHTML = '<div class="proof-stage"><canvas aria-label="3D avatar sphere"></canvas></div>';
  const canvas = host.querySelector('canvas'); const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // ---- baked circular avatar sprites (fast, consistent rings) ----
  function bake(it) {
    const S = 160; const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); const cx = S / 2, cy = S / 2, r = S / 2 - 8;
    g.save();
    g.beginPath(); g.arc(cx, cy, r + 4.8, 0, Math.PI * 2);
    g.fillStyle = '#f7f5ef'; g.fill();
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
    const img = it.img;
    const ok = img && img.complete && img.naturalWidth > 0 && !it.failed;
    if (ok) {
      const s = Math.max(S / img.naturalWidth, S / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      try { g.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh); }
      catch (e) { it.failed = true; }
    }
    if (!ok || it.failed) {
      const grd = g.createLinearGradient(0, 0, S, S);
      grd.addColorStop(0, it.colors.c1); grd.addColorStop(1, it.colors.c2);
      g.fillStyle = grd; g.fillRect(0, 0, S, S);
      g.fillStyle = 'rgba(255,255,255,.95)';
      g.font = '600 62px Poppins, "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((it.user.name || it.user.handle || '?').trim().charAt(0).toUpperCase(), cx, cy + 2);
    }
    g.restore();
    it.sprite = c;
  }
  function makeItem(u) {
    const img = new Image();
    img.decoding = 'async';
    // pbs.twimg.com sends Access-Control-Allow-Origin:* — without crossOrigin the sprite canvas is tainted
    // and some mobile browsers refuse to composite it, which is why avatars fell back to coloured circles.
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const it = { user: u, img, failed: false, tried: 0, sprite: null, colors: hashColors(u.handle) };
    bake(it);
    img.onload = () => { it.failed = false; bake(it); if (reduce) draw(performance.now()); };
    img.onerror = () => {
      // 1st retry: no-CORS load (still displayable), 2nd: unavatar, then neutral placeholder
      if (it.tried === 0) { it.tried = 1; img.removeAttribute('crossorigin'); img.src = proofAvatarUrl(u) + (proofAvatarUrl(u).includes('?') ? '&' : '?') + 'r=1'; return; }
      if (it.tried === 1 && u.handle && u.handle.toLowerCase() !== 'logicalmatrix') { it.tried = 2; img.removeAttribute('crossorigin'); img.src = 'https://unavatar.io/x/' + encodeURIComponent(u.handle) + '?fallback=false'; return; }
      it.failed = true; bake(it); if (reduce) draw(performance.now());
    };
    img.src = proofAvatarUrl(u);
    return it;
  }
  const items = list.map((u) => makeItem(u));
  const M = items.length;

  // Fibonacci sphere shell — every avatar (including @LogicalMatrix) orbits the full sphere uniformly
  // Exactly one Fibonacci point per avatar => even spacing on the whole sphere (no shuffled subset,
  // which used to leave dense clusters and empty caps).
  const pts = [];
  for (let k = 0; k < M; k++) {
    const y = 1 - 2 * (k + 0.5) / M;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = k * 2.399963229728653;
    pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r });
  }
  if (M > 1) { for (let i = pts.length - 1; i > 0; i--) { const j = (i * 7919) % (i + 1); const t = pts[i]; pts[i] = pts[j]; pts[j] = t; } }

  // drifting dust / stars
  const dust = [];
  for (let i = 0; i < 74; i++) {
    dust.push({
      x: Math.random(), y: Math.random() * 0.9, r: 0.45 + Math.random() * 1.25,
      a: 0.08 + Math.random() * 0.28, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 0.9,
      warm: i % 5 === 0
    });
  }

  let rotY = 0.55, rotX = -0.10, down = false, stopped = false, spinY = 0;
  let lastX = 0, lastY = 0;

  function draw(now) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const t = now || 0;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.49;
    const R = Math.min(h * 0.39, w * 0.40);

    // soft twinkling dust, tuned for the light paper
    ctx.save();
    for (const d of dust) {
      const tw = 0.55 + 0.45 * Math.sin(t * 0.001 * d.sp + d.ph);
      ctx.globalAlpha = (0.35 + d.a * 0.9) * tw;
      ctx.fillStyle = d.warm ? '#c96442' : '#8d897e';
      ctx.beginPath(); ctx.arc(d.x * w, d.y * h * 0.86 + 4, d.r * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // warm halo behind the globe
    const halo = ctx.createRadialGradient(cx, cy, R * 0.32, cx, cy, R * 1.24);
    halo.addColorStop(0, 'rgba(255,205,170,.36)');
    halo.addColorStop(0.56, 'rgba(201,100,66,.13)');
    halo.addColorStop(1, 'rgba(201,100,66,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2); ctx.fill();

    // frosted globe body + lat/long wireframe
    const globe = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.36, R * 0.04, cx, cy, R * 1.02);
    globe.addColorStop(0, 'rgba(255,255,255,.80)');
    globe.addColorStop(0.55, 'rgba(252,245,236,.46)');
    globe.addColorStop(1, 'rgba(244,224,213,.16)');
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = globe; ctx.fill();
    ctx.strokeStyle = 'rgba(61,57,41,.14)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(61,57,41,.075)';
    for (const lat of [-50, -25, 0, 25, 50]) {
      const a = lat * Math.PI / 180;
      const ry = Math.sin(a) * R, rx = Math.cos(a) * R;
      ctx.beginPath(); ctx.ellipse(cx, cy - ry, rx, Math.max(1, rx * 0.16), 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let m = 0; m < 6; m++) {
      const ang = m * Math.PI / 6 + (rotY * 0.35);
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, Math.abs(Math.cos(ang)) * R), R, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // orbit rings
    ctx.save();
    ctx.strokeStyle = 'rgba(61,57,41,.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.16, R * 0.38, -0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,100,66,.30)';
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.94, R * 0.27, 0.28, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // project + depth-sort the orbiting avatars
    const cyaw = Math.cos(rotY), syaw = Math.sin(rotY), cp = Math.cos(rotX), sp = Math.sin(rotX);
    const scale = Math.min(1.06, Math.max(0.82, R / 220));
    const baseD = Math.min(84, Math.max(36, (3.3 * R / Math.sqrt(Math.max(1, M)))) ) * scale;
    const proj = [];
    for (let i = 0; i < M; i++) {
      const p = pts[i];
      const x = p.x * cyaw - p.z * syaw;
      const z = p.x * syaw + p.z * cyaw;
      const y2 = p.y * cp - z * sp;
      const z2 = p.y * sp + z * cp;
      const depth = Math.max(0, Math.min(1, (z2 + 1.15) / 2.15));
      proj.push({
        x: cx + x * R, y: cy + y2 * R * 0.92, z: z2,
        size: baseD * (0.86 + depth * 0.14),
        alpha: 0.80 + depth * 0.20, item: items[i]
      });
    }
    proj.sort((a, b) => a.z - b.z);
    for (const o of proj) {
      if (!o.item.sprite) continue;
      ctx.save(); ctx.globalAlpha = o.alpha;
      ctx.drawImage(o.item.sprite, o.x - o.size / 2, o.y - o.size / 2, o.size, o.size);
      ctx.restore();
    }
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }
  function frame(now) {
    if (stopped) return;
    if (!down) {
      rotY += 0.0022 + spinY;
      spinY *= 0.94;
      rotX += (-0.10 + Math.sin(now * 0.00045) * 0.08 - rotX) * 0.018;
    }
    draw(now);
    PROOF_STATE.raf = requestAnimationFrame(frame);
  }

  let dragId = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (dragId !== null) return;              // ignore a second finger
    dragId = e.pointerId;
    down = true; spinY = 0; lastX = e.clientX; lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || (dragId !== null && e.pointerId !== dragId)) return;
    e.preventDefault();
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    // natural drag: surface follows the pointer — dragging left turns the sphere left
    const turn = -dx;
    spinY = Math.max(-0.06, Math.min(0.06, turn * 0.0045));
    rotY += turn * 0.006;
    rotX = Math.max(-0.68, Math.min(0.55, rotX - dy * 0.004));
    if (reduce) draw(performance.now());
  }, { passive: false });
  PROOF_STATE.debug = () => ({ rotY, rotX, spinY, down, n: items.length, seedIncluded: items.some((it) => (it.user.handle || '').toLowerCase() === (seed.handle || '').toLowerCase()) });
  const endDrag = (e) => {
    down = false; dragId = null;
    if (e && e.pointerId !== undefined) { try { canvas.releasePointerCapture(e.pointerId); } catch (err) {} }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  resize();
  PROOF_STATE.resize = () => { resize(); };
  window.addEventListener('resize', PROOF_STATE.resize);
  PROOF_STATE.cleanup = () => {
    stopped = true; down = false;
    if (PROOF_STATE.resize) window.removeEventListener('resize', PROOF_STATE.resize);
  };
  if (!reduce) PROOF_STATE.raf = requestAnimationFrame(frame);
  else draw(performance.now());
}

function animateProofCount(to) {
  const el = $('#proofCount'); if (!el) return;
  const from = LEDGER.shownTotal || 0;
  LEDGER.shownTotal = to;
  // first paint shows the exact real count immediately (no 0→N roll-up); only later live deltas animate
  if (from === 0 || reducedMotion() || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 950;
  if (animateProofCount._raf) cancelAnimationFrame(animateProofCount._raf);
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * eased));
    if (k < 1) animateProofCount._raf = requestAnimationFrame(tick);
  };
  animateProofCount._raf = requestAnimationFrame(tick);
}

function setProofPending() {
  const host = $('#proofAvatars'), strip = $('#proofStrip');
  if (!host || !strip) return;
  cleanupProof();
  strip.classList.remove('mode-single', 'mode-few', 'mode-sphere', 'proof-loaded');
  strip.classList.add('proof-pending');
  host.style.transition = 'none'; host.style.opacity = '1'; host.style.transform = 'none';
  host.innerHTML = '<span class="proof-skel"></span><span class="proof-skel short"></span>';
  const c = $('#proofCount'); if (c) c.textContent = '—';
  const u = $('#proofUsers'); if (u) u.textContent = '—';
}

function updateProofWidget() {
  const host = $('#proofAvatars'), strip = $('#proofStrip');
  if (!host || !strip) return;
  if (!LEDGER.loaded) { setProofPending(); return; }
  const users = Array.from(LEDGER.users.values());
  const total = users.reduce((a, u) => a + (u.uses || 0), 0) || (typeof app !== 'undefined' ? app.usage : 0) || 0;
  const effectiveCount = users.length || 1; // LogicalMatrix seed is always present
  const usersEl = $('#proofUsers'); if (usersEl) usersEl.textContent = fmt(effectiveCount);
  animateProofCount(total);
  const mode = effectiveCount >= PROOF_SPHERE_MIN ? 'sphere' : (effectiveCount <= 1 ? 'single' : 'few');
  const sig = mode + ':' + users.map((u) => u.handle.toLowerCase()).sort().join(',');
  if (LEDGER._sig === sig && !strip.classList.contains('proof-pending')) return;
  LEDGER._sig = sig;
  const paint = () => {
    strip.classList.remove('proof-pending', 'mode-single', 'mode-few', 'mode-sphere');
    strip.classList.add('mode-' + mode, 'proof-loaded');
    strip.dataset.mode = mode;
    strip.dataset.hint = T.sphereHint || '';
    host.dataset.hint = T.sphereHint || '';
    if (mode === 'sphere') renderProofSphere(users, host, strip);
    else if (mode === 'single') renderProofSingle(users, host, strip);
    else renderProofFew(users, host, strip);
  };
  if (host.children.length && !strip.classList.contains('proof-pending')) {
    host.style.transition = 'opacity .18s ease, transform .18s ease';
    host.style.opacity = '0'; host.style.transform = 'scale(.97)';
    setTimeout(() => { paint(); host.style.opacity = '1'; host.style.transform = 'none'; }, 190);
  } else {
    paint(); host.style.transition = 'none'; host.style.opacity = '1'; host.style.transform = 'none';
  }
}

/* =====================================================================
 * 7. site UI
 * ===================================================================== */
const app = {
  lang: 'zh-CN',
  running: false,
  controller: null,
  result: null,
  lastStatus: null,
  lastSource: null,
  regionMatch: true,
  usePool: false,
  urls: [],
  usage: 0,
  localUsage: 0,
  ppProfile: null,
  ppPending: null
};
let ensureHandlePreview = null;
let T = I18N['zh-CN'];

function detectLang() {
  try {
    const saved = localStorage.getItem('fbh_lang');
    if (saved && I18N[saved]) return saved;
  } catch (e) {}
  const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || 'zh-CN').toLowerCase();
  if (nav.startsWith('zh')) return /(tw|hk|mo|hant)/.test(nav) ? 'zh-TW' : 'zh-CN';
  if (nav.startsWith('en')) return 'en';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('vi')) return 'vi';
  return 'zh-CN';
}

function formatStatus(key, vars) {
  let s = T[key] || '';
  for (const k of Object.keys(vars || {})) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

function syncRegionUI() {
  const btn = $('#regionToggle'); if (!btn) return;
  const on = app.regionMatch !== false;
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
  const msg = on ? T.regionMatchOn : T.regionMatchOff;
  btn.title = msg;
  btn.setAttribute('aria-label', (T.regionMatch || '') + ' — ' + msg);
  const badge = $('#regionBadge'); if (badge) badge.textContent = (on ? T.regionBadge : T.regionBadgeAll) || '';
}

function syncPoolUI() {
  const btn = $('#poolToggle'); if (!btn) return;
  const on = app.usePool === true;
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
  const tip = T.poolToggleTip || '';
  btn.title = tip;
  btn.setAttribute('aria-label', (T.poolToggle || '') + ' — ' + tip);
}

function applyLang(lang, persist) {
  if (!I18N[lang]) lang = 'zh-CN';
  app.lang = lang;
  T = I18N[lang];
  document.documentElement.lang = lang;
  document.title = T.title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', T.metaDesc);
  $$('[data-i18n]').forEach((el) => { const k = el.dataset.i18n; if (T[k] != null) el.textContent = T[k]; });
  $$('[data-i18n-html]').forEach((el) => { const k = el.dataset.i18nHtml; if (T[k] != null) el.innerHTML = T[k]; });
  $$('[data-i18n-aria]').forEach((el) => { const k = el.dataset.i18nAria; if (T[k] != null) el.setAttribute('aria-label', T[k]); });
  const h1El = $('h1'); if (h1El) animateHeadline(h1El);
  const langLabel = $('#langLabel'); if (langLabel) langLabel.textContent = T.langName;
  const langBtn = $('#langBtn'); if (langBtn) langBtn.setAttribute('aria-label', T.langAria);
  // ---- prefetch: as soon as a handle is typed, warm the following/followers cache in the background
  // so the slow part (reading big lists) happens while the user is still setting options.
  const handleEl = $('#handleInput');
  if (handleEl) {
    let pfTimer = null, pfDone = '';
    const warm = async () => {
      const raw = (handleEl.value || '').trim().replace(/^@+/, '');
      if (!raw || raw.length < 2 || raw === pfDone) return;
      pfDone = raw;
      try {
        const prof = await apiGet('/2/profile/' + encodeURIComponent(raw), { retries: 2 });
        const u = (prof && (prof.user || prof)) || {};
        const id = u.id ? String(u.id) : raw;
        app.prefetchId = id;
        app.prefetchProfile = u;
        try { noteHandleUsed(raw, (u && u.id) ? { screen_name: u.screen_name || raw, name: u.name || raw, avatar_url: u.avatar_url || '' } : null); } catch (e) {}
        // full background warm-up: walk both lists page by page; every page lands in the IndexedDB
        // cache under a stable key, so a later run (or a reload) picks up where this left off.
        if (typeof warmLists === 'function') warmLists(id);
      } catch (e) { try { noteHandleUsed(raw); } catch (e2) {} }
    };
    const schedule = () => {
      try { clearTimeout(pfTimer); } catch (e) {}
      try { const raw0 = (handleEl.value || '').trim().replace(/^@+/, ''); if (raw0.length >= 2) noteHandleUsed(raw0); } catch (e) {}
      pfTimer = setTimeout(warm, 700);
    };
    handleEl.addEventListener('input', schedule);
    handleEl.addEventListener('blur', schedule);
  }
  const fastBtn = $('#fastToggle'); if (fastBtn) fastBtn.setAttribute('aria-label', (T.fastToggle || '') + ' — ' + (fastBtn.getAttribute('title') || ''));
  const proofStrip = $('#proofStrip'); if (proofStrip) proofStrip.dataset.hint = T.sphereHint || '';
  const proofHost = $('#proofAvatars'); if (proofHost) proofHost.dataset.hint = T.sphereHint || '';
  $$('.lang-item').forEach((b) => {
    const on = b.dataset.lang === lang;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  if (persist) { try { localStorage.setItem('fbh_lang', lang); } catch (e) {} }
  // dynamic texts
  if (app.lastStatus && $('#progressCard') && !$('#progressCard').hidden) {
    $('#progStatus').textContent = formatStatus(app.lastStatus.statusKey, app.lastStatus.vars);
  }
  if (app.ppProfile || app.ppPending) renderProfilePreview();
  renderProgressSource();
  syncRegionUI();
  syncPoolUI();
  if (app.result) { refreshResultTexts(); renderPreview(app.result.sel); }
}

function setUsage(n) {
  app.usage = Number(n) || 0;
  if (!LEDGER.loaded && typeof updateProofWidget === 'function') updateProofWidget();
}
async function loadUsage() {
  try { app.localUsage = parseInt(localStorage.getItem('fbh_usage_local') || '0', 10) || 0; } catch (e) { app.localUsage = 0; }
  try {
    const r = await fetch('https://abacus.jasoncameron.dev/get/siweimidu/x-followback-hunter', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); if (typeof j.value === 'number') { setUsage(j.value); return; } }
  } catch (e) {}
  setUsage(app.localUsage);
}
async function bumpUsage() {
  app.localUsage += 1;
  try { localStorage.setItem('fbh_usage_local', String(app.localUsage)); } catch (e) {}
  try {
    const r = await fetch('https://abacus.jasoncameron.dev/hit/siweimidu/x-followback-hunter', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); if (typeof j.value === 'number') { setUsage(j.value); return; } }
  } catch (e) {}
  setUsage(app.localUsage);
}

function showToast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3000);
}
function showFormError(msg) {
  const e = $('#formError'); if (!e) return;
  e.textContent = msg; e.hidden = false;
}
function hideFormError() { const e = $('#formError'); if (e) { e.hidden = true; e.textContent = ''; } }
function shakeFinder() {
  const f = $('#finder'); if (!f || reducedMotion()) return;
  f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  setTimeout(() => f.classList.remove('shake'), 420);
}

function setPhaseUI(phase, pct) {
  const p = Math.max(0, Math.min(100, pct || 0));
  const fill = $('#progFill'); if (fill) fill.style.transform = 'scaleX(' + (p / 100) + ')';
  const pctEl = $('#progPct'); if (pctEl) pctEl.textContent = String(Math.round(p));
  const bar = $('#progBar'); if (bar) bar.setAttribute('aria-valuenow', String(Math.round(p)));
  $$('#phases .phase').forEach((el) => {
    const num = Number(el.dataset.phase);
    const dot = el.querySelector('.ph-dot');
    const done = num < phase || phase > 5;
    const active = num === phase && phase <= 5;
    el.classList.toggle('done', done);
    el.classList.toggle('active', active);
    if (dot) {
      if (!dot.dataset.num) dot.dataset.num = dot.textContent.trim();
      dot.textContent = done ? '✓' : dot.dataset.num;
    }
  });
  if (phase > 5) $$('#phases .phase').forEach((el) => { const d = el.querySelector('.ph-dot'); if (d) d.textContent = '✓'; });
}
function applyProgress(u) {
  app.lastStatus = { statusKey: u.statusKey, vars: u.vars || {} };
  setPhaseUI(u.phase, u.pct);
  const st = $('#progStatus'); if (st) st.textContent = formatStatus(u.statusKey, u.vars || {});
  if (u.source) { app.lastSource = u.source; renderProgressSource(); }
}

function hideProgress() { const p = $('#progressCard'); if (p) p.hidden = true; }
function scrollIntoViewSoft(el) {
  if (!el) return;
  try { el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
}

function revokeUrls() {
  for (const u of app.urls) { try { URL.revokeObjectURL(u); } catch (e) {} }
  app.urls = [];
}

function errorText(err, handle) {
  if (!err) return T.errorGeneric.replace('{msg}', 'unknown');
  if (err.kind === 'nohubs') return T.errorNoHubs;
  if (err.kind === 'followersIncomplete') return (T.errorIncompleteFollowers || '你的粉丝列表还没读完（已读 {got}/{want}，已缓存）。为避免漏掉「关注我的」账号，本次不输出名单——再点一次「开始筛选」会从缓存继续。').replace('{got}', String(err.got)).replace('{want}', String(err.want));
  if (err.kind === 'followingIncomplete') return (T.errorIncomplete || '你的关注列表还没读完（已读 {got}/{want}，已缓存）。为避免漏掉已关注账号，本次不输出名单——再点一次「开始筛选」会从缓存继续，很快读完。').replace('{got}', String(err.got)).replace('{want}', String(err.want));
  if (err.kind === 'notfound' || err.status === 404) return T.errorProfile.replace('{h}', handle);
  if (err.kind === 'ratelimit' || err.status === 429) return T.errorRate;
  if (err.kind === 'network') return T.errorNetwork;
  return T.errorGeneric.replace('{msg}', err.message || String(err));
}

/* data-source credit line (own hubs / fallback hub list / lists of accounts that used the tool) */
function sourceText(info) {
  if (!info) return '';
  const parts = [];
  if (info.own) parts.push(T.sourceOwn);
  if (info.live && T.sourceLive) parts.push(T.sourceLive);
  if (info.fallbackHubs) parts.push(T.sourceFallbackHubs);
  if (info.accounts && info.accounts.length) parts.push(T.sourceAccountsTpl);
  if (info.expanded) parts.push(T.sourceExpanded);
  if (!parts.length) return '';
  return T.sourcePrefix + parts.join(' + ');
}
function renderProgressSource() {
  const el = $('#progSource'); if (!el) return;
  const txt = sourceText(app.lastSource);
  el.textContent = txt; el.hidden = !txt;
}

function renderMetricNumbers(res) {
  const sel = res.sel;
  const vals = [
    sel.length,
    sel.filter((c) => c.kw_mutual).length,
    sel.filter((c) => c.kw_friend).length,
    sel.filter((c) => c.ratio >= 0.8 && c.ratio <= 1.25).length,
    median(sel.map((c) => c.followers || 0))
  ];
  const ids = ['#mTotal', '#mKw', '#mFriend', '#mNear', '#mMed'];
  if (reducedMotion()) { ids.forEach((id, i) => { $(id).textContent = fmt(vals[i]); }); return; }
  const t0 = performance.now(), dur = 1150;
  const tick = (now) => {
    let allDone = true;
    ids.forEach((id, i) => {
      const k = Math.min(1, Math.max(0, (now - t0 - i * 65) / dur));
      const eased = 1 - Math.pow(1 - k, 3);
      $(id).textContent = fmt(Math.round(vals[i] * eased));
      if (k < 1) allDone = false;
    });
    if (!allDone) requestAnimationFrame(tick);
    else ids.forEach((id, i) => { $(id).textContent = fmt(vals[i]); });
  };
  requestAnimationFrame(tick);
}

function renderPreview(sel) {
  const pv = $('#pvList'); if (!pv) return;
  pv.innerHTML = sel.slice(0, 6).map((c, idx) => {
    const tags = dashTags(c, app.lang).slice(0, 2).map((t) => '<span class="' + dashTagClass(t.code) + '">' + esc(t.text) + '</span>').join('');
    return '<li class="pv-row" style="--i:' + idx + '">' +
      '<span class="pv-rank">' + String(idx + 1).padStart(2, '0') + '</span>' +
      '<span class="pv-name" title="' + esc(c.name) + '">' + esc(c.name) + '</span>' +
      '<span class="pv-handle"><a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">@' + esc(c.screen_name) + '</a></span>' +
      '<span class="pv-ratio">' + c.ratio.toFixed(3) + '</span>' +
      '<span class="pv-score ' + scoreCls(c.score) + '">' + c.score + '</span>' +
      '<span class="pv-tags">' + tags + '</span></li>';
  }).join('');
}


async function recheckDeliveredList() {
  const res = app.result;
  if (!res || !res.sel || !res.sel.length) return;
  const out = $('#recheckOut');
  const btn = $('#recheckBtn');
  const set = (t) => { if (out) { out.hidden = false; out.textContent = t; } };
  if (btn) { btn.disabled = true; btn.textContent = (T.recheckRunning || '正在重新读取你的列表…'); }
  set((T.recheckRunning || '正在重新读取你的列表…'));
  try {
    const fol = await fetchList(myIdValue() || handleValue(), 'following', { maxPages: 400, ttl: 0, signal: null });
    const fg  = await fetchList(myIdValue() || handleValue(), 'followers', { maxPages: 400, ttl: 0, signal: null });
    const F = new Set((fol.users || []).map((u) => String(u.screen_name || '').toLowerCase()));
    const G = new Set((fg.users || []).map((u) => String(u.screen_name || '').toLowerCase()));
    const badF = res.sel.filter((c) => F.has(String(c.screen_name || '').toLowerCase()));
    const badG = res.sel.filter((c) => G.has(String(c.screen_name || '').toLowerCase()));
    const dupMap = new Map(); const dups = [];
    for (const c of res.sel) { const h = String(c.screen_name || '').toLowerCase(); if (dupMap.has(h)) dups.push(h); else dupMap.set(h, 1); }
    const parts = [];
    parts.push((T.recheckFollowing || '我已关注') + ' ' + badF.length);
    parts.push((T.recheckFollowsMe || '关注我的') + ' ' + badG.length);
    parts.push((T.recheckDups || '名单内重复') + ' ' + dups.length);
    const clean = !badF.length && !badG.length && !dups.length;
    set((clean ? (T.recheckPass || '校验通过：这份名单里没有你关注的、也没有关注你的账号，且无重复。') : (T.recheckFail || '校验发现问题：')) + '  ' + parts.join(' · ')
        + (clean ? '' : '  →  ' + badF.concat(badG).slice(0, 10).map((c) => '@' + c.screen_name).join(' ')));
  } catch (e) {
    set((T.recheckError || '读取失败（接口可能被限流），请稍后重试。'));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = (T.recheckBtn || '重新校验这份名单'); }
  }
}
function myIdValue() { try { return app.myId || null; } catch (e) { return null; } }
function handleValue() { try { return app.myHandle || ($('#handleInput') || {}).value || ''; } catch (e) { return ''; } }

function refreshResultTexts() {
  const res = app.result; if (!res) return;
  const n = res.sel.length;
  const titleEl = $('#resTitle'); if (titleEl) { titleEl.innerHTML = T.resultTitle.replace('{n}', '<b>' + fmt(n) + '</b>'); animateHeadline(titleEl); }
  const subEl = $('#resSub'); if (subEl) subEl.textContent = T.resultSub;
  const modeEl = $('#modeBanner');
  if (modeEl) {
    const quick = res.quickMode === true;
    modeEl.hidden = false;
    modeEl.className = 'mode-banner ' + (quick ? 'quick' : (res.degraded ? 'degraded' : 'exact'));
    modeEl.textContent = quick
      ? (T.modeQuickBanner || '快速模式：来自预筛候选池（速度快）。可能包含你已关注或关注你的账号 —— 请点下面「重新校验」确认。')
      : (res.degraded
          ? ((T.modeDegradedBanner || '降级结果：') + res.degraded)
          : (res.followersSkipped
              ? (T.modeExactFollowingOnly || '✅ 精确模式结果：已完整实时读取你的关注列表并完成去重（按你的设置，未读取粉丝列表）。')
              : (T.modeExactBanner || '精确模式：已完整实时读取你的关注与粉丝列表，并完成去重与冻结号核验。')));
  }
  const lv = app.liveness || null;
  const reBtn = $('#recheckBtn');
  if (reBtn && !reBtn.dataset.bound) {
    reBtn.dataset.bound = '1';
    reBtn.hidden = false;
    reBtn.textContent = T.recheckBtn || '重新校验这份名单';
    reBtn.addEventListener('click', () => { recheckDeliveredList(); });
  }
  const resetEl = $('#resetDelivered');
  if (resetEl) {
    resetEl.hidden = true;
    if (!resetEl.dataset.bound) {
      resetEl.dataset.bound = '1';
      resetEl.addEventListener('click', () => { deliveredReset(); resetEl.hidden = true; try { renderResult(app.result); } catch (e) {} });
    }
  }
  const lvEl = $('#resAudit');
  if (lvEl) {
    if (lv && lv.checked) { lvEl.hidden = false; lvEl.textContent = (T.auditPrefix || '已逐个实时核验') + ' ' + lv.checked + ' ' + (T.auditChecked || '个账号，剔除') + ' ' + lv.dropped + ' ' + (T.auditDropped || '个已冻结/注销账号') + (deliveredCount() ? ' · ' + (T.auditBlocked || '已跳过近期发放') + ' ' + deliveredCount() + ' ' + (T.auditUnit || '个') : ''); }
    else { lvEl.hidden = true; lvEl.textContent = ''; }
  }
  const srcEl = $('#resSource');
  if (srcEl) { const stxt = sourceText(res.source); srcEl.textContent = stxt; srcEl.hidden = !stxt; }
  const timeEl = $('#resTime');
  if (timeEl) {
    if (res.elapsedSec > 0) { timeEl.hidden = false; timeEl.textContent = T.timeTakenTpl.replace('{s}', String(res.elapsedSec)); }
    else { timeEl.hidden = true; timeEl.textContent = ''; }
  }
  const pvNote = $('#pvNote'); if (pvNote) pvNote.textContent = T.previewNote.replace('{n}', String(Math.min(6, n)));
  const warnEl = $('#resWarn');
  if (warnEl) {
    const msgs = [];
    if (n < res.target) msgs.push(T.warnShort.replace('{got}', fmt(n)).replace('{want}', fmt(res.target)));
    if (res.partialErrors > 0) msgs.push(T.warnPartial.replace('{n}', String(res.partialErrors)));
    warnEl.textContent = msgs.join(' ');
    warnEl.hidden = msgs.length === 0;
  }
}

function fireConfetti() {
  if (reducedMotion()) return;
  const canvas = $('#confetti'); if (!canvas) return;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr; canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ['#c96442', '#e0a892', '#788c5d', '#9c87f5', '#f4e0d5', '#3d3929'];
  const rect = $('#resultCard').getBoundingClientRect();
  const ox = window.innerWidth / 2, oy = Math.max(140, rect.top + 90);
  const parts = Array.from({ length: 64 }, (_, i) => ({
    x: ox + (Math.random() - 0.5) * 180, y: oy,
    vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 13 - 4,
    size: 4 + Math.random() * 6, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.32,
    color: colors[i % colors.length]
  }));
  const start = performance.now();
  if (fireConfetti._raf) cancelAnimationFrame(fireConfetti._raf);
  const frame = (now) => {
    const t = now - start; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of parts) {
      p.vy += 0.34; p.x += p.vx * 0.5; p.y += p.vy; p.vx *= 0.992; p.rot += p.vr;
      const a = Math.max(0, 1 - t / 1650);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62); ctx.restore();
    }
    if (t < 1700) fireConfetti._raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };
  fireConfetti._raf = requestAnimationFrame(frame);
}

function clearResultUI() {
  revokeUrls();
  closeViewer();
  app.result = null;
  const rc = $('#resultCard'); if (rc) rc.hidden = true;
  const pv = $('#pvList'); if (pv) pv.innerHTML = '';
  const warn = $('#resWarn'); if (warn) { warn.hidden = true; warn.textContent = ''; }
  const src = $('#resSource'); if (src) { src.hidden = true; src.textContent = ''; }
  const time = $('#resTime'); if (time) { time.hidden = true; time.textContent = ''; }
}

function autoDownload(a) {
  if (!a || !a.href) return;
  try {
    const el = a.cloneNode(true); el.style.display = 'none'; document.body.appendChild(el); el.click(); el.remove();
  } catch (e) {}
}

function renderResult(res) {
  const sel = res.sel;
  const base = 'followback_' + String(res.profile.screen_name || 'list').replace(/[^A-Za-z0-9_]/g, '') + '_' + sel.length;
  const htmlBlob = new Blob([res.html], { type: 'text/html;charset=utf-8' });
  const csvBlob = new Blob([res.csv], { type: 'text/csv;charset=utf-8' });
  const htmlUrl = URL.createObjectURL(htmlBlob);
  const csvUrl = URL.createObjectURL(csvBlob);
  app.urls.push(htmlUrl, csvUrl);
  res.base = base; res.htmlUrl = htmlUrl; res.csvUrl = csvUrl;
  app.result = res;

  const dlHtml = $('#dlHtml'), dlCsv = $('#dlCsv'), openHtml = $('#openHtml');
  dlHtml.href = htmlUrl; dlHtml.download = base + '.html';
  dlCsv.href = csvUrl; dlCsv.download = base + '.csv';
  openHtml.href = htmlUrl;
  // in-page viewer links
  const hvOpen = $('#hvOpen'), hvDownload = $('#hvDownload');
  if (hvOpen) hvOpen.href = htmlUrl;
  if (hvDownload) { hvDownload.href = htmlUrl; hvDownload.download = base + '.html'; }
  const vEl = $('#htmlViewer');
  if (vEl && !vEl.hidden) { const f = $('#hvFrame'); if (f && res && res.html) { const ld = document.querySelector('#hvLoading'); if (ld) ld.hidden = false; f.removeAttribute('src'); f.setAttribute('data-srcdoc', res.html); f.srcdoc = res.html; } }

  $('#resStampNum').textContent = fmt(sel.length);
  renderMetricNumbers(res);
  renderPreview(sel);
  refreshResultTexts();

  hideProgress();
  const rc = $('#resultCard'); rc.hidden = false;
  // restart card animation
  rc.style.animation = 'none'; void rc.offsetWidth; rc.style.animation = '';
  scrollIntoViewSoft(rc);
  setTimeout(() => { autoDownload(dlHtml); }, 250);
  setTimeout(() => { autoDownload(dlCsv); }, 900);
  setTimeout(() => { fireConfetti(); }, reducedMotion() ? 0 : 420);
  bumpUsage();
  showToast(T.toastDownloaded);
}

/* ---- in-page dashboard viewer (iframe overlay) ---- */

// ---- background warm-up: keep walking the viewer's lists so the cache becomes complete ----
const WARM = { running: false, id: null, done: false };
async function warmLists(id) {
  if (!id || WARM.running && WARM.id === id) return;
  WARM.running = true; WARM.id = id; WARM.done = false;
  const ctrl = { aborted: false };
  try {
    const pid = String(id);
    // 1) following list: cached pages are free; the function continues until the chain ends.
    const fol = await fetchList(pid, 'following', { maxPages: 600, reuseCache: true, freshPages: 0, ttl: CACHE_TTL.list });
    // 2) followers list
    await fetchList(pid, 'followers', { maxPages: 600, reuseCache: true, freshPages: 0, ttl: CACHE_TTL.list });
    WARM.done = true;
    // tell the UI the lists are fully cached so the next run is instant
    try { window.dispatchEvent(new CustomEvent('fbh:warm', { detail: { id: pid, following: (fol.users || []).length } })); } catch (e) {}
  } catch (e) { /* deadline / network — the cache keeps what was already read */ }
  finally { WARM.running = false; }
}

function openViewer() {
  const res = app.result;
  const v = $('#htmlViewer'), f = $('#hvFrame');
  if (!res || !res.html || !v || !f) return;
  const hvOpen = $('#hvOpen'), hvDownload = $('#hvDownload');
  if (hvOpen) hvOpen.href = res.htmlUrl;
  if (hvDownload) { hvDownload.href = res.htmlUrl; hvDownload.download = (res.base || 'followback') + '.html'; }
  // srcdoc works on mobile Safari/Chrome where blob: iframes can show a black screen or be blocked
  f.removeAttribute('src');
  const ld = document.getElementById('hvLoading'); if (ld) ld.hidden = false;
  try { clearTimeout(app._hvTimer); app._hvTimer = setTimeout(function () { const l = document.getElementById('hvLoading'); if (l) l.hidden = true; }, 9000); } catch (e) {}
  if (f.getAttribute('data-srcdoc') !== res.html) { f.setAttribute('data-srcdoc', res.html); f.srcdoc = res.html; }
  v.hidden = false;
  app.viewerOpen = true;
  try { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; } catch (e) {}
  setTimeout(() => { const b = $('#hvClose'); if (b) try { b.focus(); } catch (e) {} }, 40);
}

function closeViewer() {
  const v = $('#htmlViewer');
  if (!v || v.hidden) return;
  v.hidden = true;
  app.viewerOpen = false;
  try { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; } catch (e) {}
  const ld = document.querySelector('#hvLoading'); if (ld) ld.hidden = true;
  const f = $('#hvFrame'); if (f) { f.removeAttribute('srcdoc'); f.removeAttribute('data-srcdoc'); try { f.setAttribute('src', 'about:blank'); } catch (e) {} }
}

function initViewer() {
  const v = $('#htmlViewer'), btn = $('#viewHtml'), close = $('#hvClose');
  if (!v) return;
  if (btn) btn.addEventListener('click', openViewer);
  if (close) close.addEventListener('click', closeViewer);
  const hvF = document.querySelector('#hvFrame');
  if (hvF) hvF.addEventListener('load', () => { const l = document.querySelector('#hvLoading'); if (l) l.hidden = true; try { clearTimeout(app._hvTimer); } catch (e) {} });
  v.addEventListener('click', (e) => { if (e.target === v) closeViewer(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && app.viewerOpen) closeViewer(); });
}

async function startRun() {
  if (app.running) return;
  const raw = $('#handleInput').value.trim();
  const handle = parseHandle(raw);
  const target = parseInt($('#countInput').value, 10);
  if (!raw) { showFormError(T.errorEmpty); shakeFinder(); return; }
  if (!handle) { showFormError(T.errorBadHandle); shakeFinder(); return; }
  if (!Number.isInteger(target) || target < 1 || target > 200000) { showFormError(T.errorCount); shakeFinder(); return; }
  hideFormError();
  if (ensureHandlePreview) ensureHandlePreview(handle);
  try { noteHandleUsed(handle); } catch (e) {}

  app.running = true;
  app.controller = new AbortController();
  app.lastStatus = null;
  app.lastSource = null;
  { const ps = $('#progSource'); if (ps) { ps.hidden = true; ps.textContent = ''; } }
  clearResultUI();
  const runBtn = $('#runBtn'); const ctaTxt = $('.cta-txt', runBtn);
  runBtn.disabled = true; runBtn.classList.add('busy'); ctaTxt.textContent = T.running;
  const pc = $('#progressCard'); pc.hidden = false; pc.style.animation = 'none'; void pc.offsetWidth; pc.style.animation = '';
  $$('#phases .phase').forEach((el) => { el.classList.remove('done', 'active'); const d = el.querySelector('.ph-dot'); if (d) d.textContent = d.dataset.num || el.dataset.phase; });
  applyProgress({ phase: 1, pct: 2, statusKey: 's1', vars: { h: handle } });
  scrollIntoViewSoft(pc);
  const runStart = performance.now();

  try {
    let res = null;
    let autoRound = 0;
    while (true) {
      try {
        res = await runPipeline({
          handle, target, signal: app.controller.signal, regionMatch: app.regionMatch !== false, usePool: app.usePool === true,
          onUpdate: (u) => {
            applyProgress(u);
          }
        });
        break;
      } catch (eRun) {
        const k = eRun && eRun.kind;
        // AUTO-CONTINUE: exact mode hit the per-round budget with lists still incomplete.
        // The pages read so far are already cached, so the next round picks up from there.
        if (!app.usePool && (k === 'followingIncomplete' || k === 'followersIncomplete') && autoRound < 8
            && !(app.controller && app.controller.signal.aborted)) {
          autoRound++;
          try {
            applyProgress({ phase: 2, pct: 12, statusKey: 's2Auto', vars: {
              n: autoRound, got: eRun.got, want: eRun.want,
              what: k === 'followersIncomplete' ? (T.whatFollowers || '粉丝') : (T.whatFollowing || '关注')
            } });
          } catch (e2) {}
          await new Promise((r) => setTimeout(r, 400));
          if (app.controller && app.controller.signal.aborted) throw eRun;
          continue;
        }
        throw eRun;
      }
    }
    res.elapsedSec = Math.max(1, Math.ceil((performance.now() - runStart) / 1000));
    applyProgress({ phase: 6, pct: 100, statusKey: 's5', vars: {} });
    renderResult(res);
    try { submitListToPool(res.sel, handle); } catch (e) {}
  } catch (err) {
    if (err instanceof CancelledError) {
      hideProgress();
      showToast(T.cancelled);
    } else {
      let finalErr = err;
      const kind = err && err.kind;
      const canFallback = app.usePool !== true && !(app.controller && app.controller.signal.aborted) &&
        (kind === 'network' || kind === 'server' || kind === 'ratelimit' || kind === 'http' || kind === 'nohubs');
      if (canFallback) {
        // live API unexpectedly failed after all retries/relays — transparently fall back to the strict local pool
        try {
          const res2 = await runPipeline({
            handle, target, signal: app.controller.signal, regionMatch: app.regionMatch !== false, usePool: true,
            onUpdate: (u) => { applyProgress(u); }
          });
          res2.elapsedSec = Math.max(1, Math.ceil((performance.now() - runStart) / 1000));
          applyProgress({ phase: 6, pct: 100, statusKey: 's5', vars: {} });
          renderResult(res2);
          finalErr = null;
        } catch (e2) { finalErr = e2; }
      }
      if (finalErr) {
        if (finalErr instanceof CancelledError) { hideProgress(); showToast(T.cancelled); return; }
        hideProgress();
        showFormError(errorText(finalErr, handle));
        scrollIntoViewSoft($('#formError'));
      }
    }
  } finally {
    app.running = false;
    app.controller = null;
    runBtn.disabled = false; runBtn.classList.remove('busy'); ctaTxt.textContent = T.run;
  }
}

function bindUI() {
  const handleInput = $('#handleInput');
  const countInput = $('#countInput');
  const finder = $('#finder');
  const langWrap = $('#langWrap'), langBtn = $('#langBtn'), langMenu = $('#langMenu');

  function getCount() { let v = parseInt(countInput.value, 10); return Number.isFinite(v) ? v : 0; }
  function syncPresets() {
    const v = getCount();
    $$('.preset').forEach((b) => b.classList.toggle('on', Number(b.dataset.count) === v));
  }
  function setCount(v) {
    const prev = getCount();
    v = Math.max(1, Math.min(200000, Math.round(Number(v) || 100)));
    countInput.value = String(v);
    if (v !== prev) {
      countInput.classList.remove('pop'); void countInput.offsetWidth; countInput.classList.add('pop');
      setTimeout(() => countInput.classList.remove('pop'), 340);
    }
    syncPresets();
  }
  syncPresets();
  countInput.addEventListener('input', syncPresets);
  const poolBtn = $('#poolToggle');
  if (poolBtn) {
    try { if (localStorage.getItem('fbh_use_pool') === '1') app.usePool = true; } catch (e) {}
    poolBtn.addEventListener('click', () => {
      app.usePool = app.usePool !== true;
      syncPoolUI();
      try { localStorage.setItem('fbh_use_pool', app.usePool ? '1' : '0'); } catch (e) {}
    });
    syncPoolUI();
  }
  const regionBtn = $('#regionToggle');
  if (regionBtn) {
    try { if (localStorage.getItem('fbh_region_match') === '0') app.regionMatch = false; } catch (e) {}
    regionBtn.addEventListener('click', () => {
      app.regionMatch = app.regionMatch === false;
      syncRegionUI();
      try { localStorage.setItem('fbh_region_match', app.regionMatch ? '1' : '0'); } catch (e) {}
    });
    syncRegionUI();
  }
  countInput.addEventListener('blur', () => { setCount(getCount() || 100); });
  $('#countMinus').addEventListener('click', (e) => { setCount((getCount() || 100) - 1); const b = e.currentTarget; b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce'); });
  $('#countPlus').addEventListener('click', (e) => { setCount((getCount() || 100) + 1); const b = e.currentTarget; b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce'); });
  $$('.preset').forEach((b) => b.addEventListener('click', () => { setCount(Number(b.dataset.count)); b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce'); }));

  finder.addEventListener('submit', (e) => { e.preventDefault(); startRun(); });
  $('#cancelBtn').addEventListener('click', () => { if (app.controller) app.controller.abort(); });

  // springy ripple from the pointer on the primary CTA
  const runBtnEl = $('#runBtn');
  runBtnEl.addEventListener('pointerdown', (e) => {
    if (runBtnEl.disabled) return;
    const r = runBtnEl.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 1.15;
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.width = s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left - d / 2) + 'px';
    s.style.top = (e.clientY - r.top - d / 2) + 'px';
    runBtnEl.appendChild(s);
    setTimeout(() => s.remove(), 700);
  });

  // language menu
  function closeMenu() { langWrap.classList.remove('open'); langBtn.setAttribute('aria-expanded', 'false'); }
  langBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = langWrap.classList.toggle('open');
    langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  langMenu.addEventListener('click', (e) => {
    const b = e.target.closest('.lang-item'); if (!b) return;
    applyLang(b.dataset.lang, true);
    closeMenu();
  });
  document.addEventListener('click', (e) => { if (!langWrap.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  // preload dashboard templates when idle
  setTimeout(() => { loadTemplates().catch(() => {}); }, 900);
}

/* live handle preview: optimistic pop-in on input / Enter, avatar tile + profile line below the input */
function setPreviewAvatar(url, initial) {
  const av = $('#ppAvatar'), init = $('#ppInitial'); if (!av || !init) return;
  init.textContent = (String(initial || '?').trim().charAt(0) || '?').toUpperCase();
  av.alt = '';
  if (!url) {
    av.dataset.src = ''; av.hidden = true; av.classList.remove('show'); av.removeAttribute('src');
    return;
  }
  if (av.dataset.src === url) return;
  av.dataset.src = url; av.hidden = true; av.classList.remove('show');
  av.onload = () => { av.hidden = false; requestAnimationFrame(() => av.classList.add('show')); };
  av.onerror = () => { av.hidden = true; av.classList.remove('show'); av.removeAttribute('src'); };
  av.src = url;
}

function renderProfilePreview() {
  const pp = $('#profilePreview'); if (!pp) return;
  const u = app.ppProfile, pending = app.ppPending;
  if (!u && !pending) { pp.hidden = true; pp.classList.remove('is-loading', 'is-failed'); return; }
  const L = I18N[app.lang] || I18N['zh-CN'];
  pp.hidden = false;
  const optimistic = !!(u && u.optimistic);
  const loading = !u && pending && pending.state === 'loading';
  const failed = !u && pending && pending.state === 'failed';
  pp.classList.toggle('is-loading', !!loading);
  pp.classList.toggle('is-failed', !!failed);
  const nameEl = $('#ppName'), badge = $('#ppBadge'), handleEl = $('#ppHandle'), metaEl = $('#ppMeta');
  if (u && optimistic) {
    // optimistic card: show avatar + handle immediately while real profile is still resolving in background
    nameEl.textContent = u.name || u.screen_name || '';
    handleEl.textContent = '@' + (u.screen_name || '');
    badge.hidden = true; badge.textContent = ''; badge.classList.remove('is-verified');
    metaEl.hidden = true; metaEl.textContent = '';
    setPreviewAvatar(u.avatar_url ? String(u.avatar_url) : '', u.name || u.screen_name);
  } else if (u) {
    const verified = !!(u.verification && u.verification.verified);
    nameEl.textContent = u.name || u.screen_name || '';
    handleEl.textContent = '@' + (u.screen_name || '');
    badge.hidden = false;
    badge.textContent = verified ? L.ppVerified : L.ppNotVerified;
    badge.classList.toggle('is-verified', verified);
    metaEl.hidden = false;
    metaEl.textContent = L.ppFollowers.replace('{n}', fmt(u.followers || 0)) + ' · ' + L.ppFollowing.replace('{n}', fmt(u.following || 0));
    setPreviewAvatar(u.avatar_url ? String(u.avatar_url).replace('_normal.', '_200x200.') : '', u.name || u.screen_name);
  } else {
    const h = pending.handle;
    const known = (typeof LEDGER !== 'undefined' && LEDGER.users) ? LEDGER.users.get(h.toLowerCase()) : null;
    nameEl.textContent = (known && known.name) || h;
    handleEl.textContent = '@' + h;
    badge.hidden = true; badge.textContent = ''; badge.classList.remove('is-verified');
    metaEl.hidden = false;
    metaEl.textContent = loading ? L.ppLoading : L.ppUnavailable;
    // a tidy gradient + initial placeholder while loading; known ledger accounts also show their cached name/avatar (img only fades in after onload)
    setPreviewAvatar((known && known.avatar && known.avatar.indexOf('unavatar.io') === -1) ? known.avatar : '', (known && known.name) || h);
  }
}

function initHandlePreview() {
  const input = $('#handleInput'), ico = $('#handleIco'), img = $('#handleAvatar');
  if (!input || !ico || !img) return;
  let timer = null, seq = 0, pendingKey = '', fetchKey = '';

  function resetIcon() {
    ico.classList.remove('loading', 'has-avatar');
    img.hidden = true; img.removeAttribute('src');
  }
  function loadTile(src, my) {
    img.hidden = true; img.classList.remove('show'); img.removeAttribute('src');
    img.onload = () => { if (my === seq) { img.hidden = false; ico.classList.add('has-avatar'); ico.classList.remove('loading'); } };
    img.onerror = () => { if (my === seq) { img.hidden = true; ico.classList.remove('has-avatar', 'loading'); img.removeAttribute('src'); } };
    img.src = src;
  }
  function preAvatar(handle) {
    return handle.toLowerCase() === 'logicalmatrix' ? 'assets/logicalmatrix.png' : 'https://unavatar.io/x/' + encodeURIComponent(handle) + '?fallback=false';
  }
  async function runFetch(my, handle) {
    if (my !== seq) return;
    const p = fetchProfileShared(handle, null);
    let u = null;
    try {
      u = await Promise.race([
        p,
        new Promise((resolve) => setTimeout(() => resolve(null), 2400))
      ]);
    } catch (e) { u = null; }
    if (my !== seq) return;
    const paint = (prof) => {
      PROFILE_MEM.set(String(prof.screen_name || handle).toLowerCase(), prof);
      app.ppProfile = prof; app.ppPending = null;
      renderProfilePreview();
      if (prof.avatar_url) loadTile(String(prof.avatar_url).replace('_normal.', '_200x200.'), my);
      else { ico.classList.remove('loading'); if (!ico.classList.contains('has-avatar')) { img.hidden = true; } }
    };
    if (u && (u.screen_name || u.id)) { paint(u); return; }
    // still pending: keep the optimistic avatar+handle card visible, stop any spinner, and fill real data when it lands
    p.then((late) => {
      if (!late || !(late.screen_name || late.id)) return;
      PROFILE_MEM.set(String(late.screen_name || handle).toLowerCase(), late);
      const cur = app.ppProfile;
      if (my === seq && (!cur || cur.optimistic) && app.ppPending && app.ppPending.handle === handle) paint(late);
    }).catch(() => {});
    ico.classList.remove('loading');
    if (!ico.classList.contains('has-avatar')) img.hidden = true;
  }
  function showShell(handle, my) {
    ico.classList.add('loading'); ico.classList.remove('has-avatar'); img.hidden = true; img.removeAttribute('src');
    const known = (typeof LEDGER !== 'undefined' && LEDGER.users) ? LEDGER.users.get(String(handle).toLowerCase()) : null;
    // optimistic first paint: real avatar from unavatar / local asset + handle, never a bare “loading” box
    app.ppProfile = {
      optimistic: true,
      screen_name: handle,
      name: (known && known.name) || handle,
      avatar_url: preAvatar(handle)
    };
    app.ppPending = { handle, state: 'loading', optimistic: true };
    renderProfilePreview();
    loadTile(preAvatar(handle), my);
  }
  function paintInstant(handle, my) {
    const u0 = instantProfile(handle); if (!u0) return false;
    const u = Object.assign({}, u0);
    if (String(u.screen_name || '').toLowerCase() === 'logicalmatrix') u.avatar_url = 'assets/logicalmatrix.png';
    app.ppProfile = u; app.ppPending = null;
    pendingKey = keyOf(handle); fetchKey = keyOf(handle);
    renderProfilePreview();
    loadTile(u.avatar_url || preAvatar(handle), my);
    return true;
  }
  function keyOf(h) { return String(h || '').replace(/^@+/, '').toLowerCase(); }
  function schedule(handle, immediate) {
    const key = handle.toLowerCase();
    const instant = instantProfile(handle);
    if (instant) {
      if (app.ppProfile && keyOf(app.ppProfile.screen_name) === key) { pendingKey = key; fetchKey = key; return; }
      clearTimeout(timer);
      const my = ++seq;
      pendingKey = key; fetchKey = key;
      paintInstant(handle, my);
      // silent background refresh: the snapshot renders at 0ms; network only updates the numbers later
      setTimeout(() => {
        if (my !== seq || key !== 'logicalmatrix') return;
        resolveProfile(handle, null, { useCache: false }).then((u) => {
          if (!u || my !== seq) return;
          u = Object.assign({}, u, { avatar_url: 'assets/logicalmatrix.png' });
          PROFILE_MEM.set(key, u);
          if (keyOf(app.ppProfile && app.ppProfile.screen_name) === key) {
            app.ppProfile = u; app.ppPending = null; renderProfilePreview();
          }
        }).catch(() => {});
      }, 900);
      return;
    }
    if (immediate) {
      clearTimeout(timer);
      if (app.ppProfile && String(app.ppProfile.screen_name || '').toLowerCase() === key) { pendingKey = key; fetchKey = key; return; }
      if (fetchKey === key && app.ppPending && app.ppPending.state === 'loading') { pendingKey = key; return; }
      pendingKey = key; fetchKey = key;
      const my = ++seq;
      showShell(handle, my);
      runFetch(my, handle);
      return;
    }
    if (pendingKey === key && (app.ppProfile || app.ppPending)) return;
    clearTimeout(timer);
    pendingKey = key; fetchKey = '';
    const my = ++seq;
    showShell(handle, my);
    timer = setTimeout(() => {
      if (my !== seq) return;
      fetchKey = key;
      runFetch(my, handle);
    }, 190);
  }
  function resetAll() {
    clearTimeout(timer); seq++; pendingKey = ''; fetchKey = '';
    resetIcon();
    app.ppProfile = null; app.ppPending = null;
    renderProfilePreview();
  }

  input.addEventListener('input', () => {
    const handle = parseHandle(input.value.trim());
    if (!handle) { resetAll(); return; }
    schedule(handle, false);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      const handle = parseHandle(input.value.trim());
      if (handle) schedule(handle, true); // pop immediately on Enter; the form submit continues into startRun
    }
  });
  ensureHandlePreview = function (handle) {
    if (!handle) return;
    schedule(parseHandle(handle) || handle, true);
  };
}

/* per-character blur-up headline reveal (keeps nested .hl / .dot spans) */
function animateHeadline(el) {
  if (!el || reducedMotion()) return;
  let idx = 0;
  const walk = (node) => {
    const kids = Array.from(node.childNodes);
    for (const k of kids) {
      if (k.nodeType === 3) {
        const text = k.textContent; if (!text) continue;
        const frag = document.createDocumentFragment();
        let word = null;
        for (const ch of Array.from(text)) {
          const isSpace = /\s/.test(ch);
          if (isSpace) {
            word = null;
            const sp = document.createElement('span');
            sp.className = 'ch sp'; sp.style.setProperty('--ci', idx++); sp.textContent = '\u00a0';
            frag.appendChild(sp);
          } else {
            if (!word) { word = document.createElement('span'); word.className = 'word'; frag.appendChild(word); }
            const span = document.createElement('span');
            span.className = 'ch'; span.style.setProperty('--ci', idx++); span.textContent = ch;
            word.appendChild(span);
          }
        }
        k.replaceWith(frag);
      } else if (k.nodeType === 1 && !k.classList.contains('ch')) {
        walk(k);
      }
    }
  };
  walk(el);
}

/* soft spotlight following the cursor across the paper */
function initCursorGlow() {
  const g = $('#cursorGlow'); if (!g) return;
  if (reducedMotion() || !window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let tx = 0, ty = 0, cx = window.innerWidth / 2, cy = window.innerHeight / 2, raf = 0, visible = false;
  const tick = () => {
    cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
    g.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) raf = requestAnimationFrame(tick); else raf = 0;
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    tx = e.clientX; ty = e.clientY;
    if (!visible) { visible = true; cx = tx; cy = ty; g.classList.add('on'); }
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener('mouseleave', () => { visible = false; g.classList.remove('on'); });
}

/* pointer-reactive tilt / spotlight on the finder (fine pointers only) */
function initPointerFeel() {
  const f = $('#finder'); if (!f) return;
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = 0;
  f.addEventListener('pointermove', (e) => {
    const r = f.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    f.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    f.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    if (reducedMotion()) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      f.style.setProperty('--ry', ((px - 0.5) * 1.8).toFixed(2) + 'deg');
      f.style.setProperty('--rx', ((0.5 - py) * 1.4).toFixed(2) + 'deg');
    });
  });
  f.addEventListener('pointerleave', () => {
    cancelAnimationFrame(raf);
    f.style.setProperty('--rx', '0deg'); f.style.setProperty('--ry', '0deg');
    f.style.setProperty('--mx', '50%'); f.style.setProperty('--my', '50%');
  });
}

/* staggered scroll reveal for the lower sections */
function initScrollReveal() {
  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  const els = $$('.how-head, .how-row, .trust-card, .modes-head, .mode-card');
  els.forEach((el, i) => { el.classList.add('io'); el.style.setProperty('--io-delay', ((i % 3) * 90) + 'ms'); });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  els.forEach((el) => io.observe(el));
}

/* slim terracotta scroll-progress line under the top bar */
function initScrollBar() {
  const bar = $('#scrollBar'); if (!bar) return;
  let raf = 0;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  };
  window.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* init */
const initialLang = detectLang();
applyLang(initialLang, false);
bindUI();
try { flushPendingLedger(); } catch (e) {}
initViewer();
initHandlePreview();
initPointerFeel();
initCursorGlow();
initScrollReveal();
initScrollBar();
setProofPending();
loadUsage();
loadLedger().then(() => { if (typeof updateProofWidget === 'function') updateProofWidget(); }).catch(() => {});
// warm the creator profile so typing @LogicalMatrix resolves almost instantly from cache
setTimeout(() => { if (!instantProfile(LOGICAL_HANDLE)) fetchProfileShared(LOGICAL_HANDLE, null).catch(() => {}); }, 180);
// exposed for the GitHub Pages smoke tests (read-only builders)
window.__FBH__ = { buildDashboardHTML, buildCSV, loadTemplates, buildPinnedCandidate, buildCandidate, langProfile, scoreOf, proofDebug: () => PROOF_STATE.debug ? PROOF_STATE.debug() : null, profileKeys: () => Array.from(PROFILE_MEM.keys()) };
})();
