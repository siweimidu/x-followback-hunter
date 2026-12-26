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
    lede: '输入你的 X 账号，自动筛出你还没关注、粉丝≈关注、简介明示互关的蓝V。默认 100 个，也可以要 500 / 1000 / 3000 —— 一键生成 HTML 看板 + CSV。',
    handleLabel: '你的 X 账号', countLabel: '生成数量', run: '开始生成', running: '正在生成…', cancel: '取消', quickPresets: '快捷数量',
    trust1: '无需登录', trust2: '不读取 Cookie', trust3: '只读 FxTwitter 公开接口',
    capacityNote: '小字说明：单次可筛出的数量，取决于你关注列表里的互关 hub 规模（通常是几千到一万个左右）。填写的数量超过实际符合条件的账号数时，会把找到的全部给你，并在结果里提示。',
    progressTitle: '正在为你筛选', doneEyebrow: '已完成',
    p1: '读取账号资料', p2: '读取你的关注 / 粉丝', p3: '从互关 hub 采样候选', p4: '筛选与打分', p5: '生成 HTML 看板与 CSV',
    s1: '正在确认 @{h} 的资料 …',
    s2: '已读关注 {pf} 页 · 粉丝 {pv} 页 · 关注 {f} 人 · 粉丝 {g} 人',
    s3: '{hubs} 个互关 hub · 已读 {pages}/{total} 页 · 已收 {raw} 行',
    s4: '候选池 {pool} → 符合 {ok} 条 → 取前 {n} 条',
    s5: '正在写入 HTML 与 CSV …',
    resultTitle: '<b>{n}</b> 个回关型蓝V，已筛好。',
    resultSub: 'HTML 看板 + CSV 已自动下载到浏览器下载目录；如果被浏览器拦截，点下面的按钮即可。打开下载的看板，点击任意 @Handle 可直达 X 主页。',
    dlHtml: '下载 HTML 看板', dlCsv: '下载 CSV 表格', openPreview: '在新标签页预览',
    previewTitle: '排名预览', previewNote: '按回关信号分排序 · 前 {n} 名',
    statTotal: '入选账号', statKw: '明示互关词', statFriend: '交友 / 扩列', statMyf: '已关注我', statNear: '粉丝≈关注', statMed: '粉丝中位数',
    howEyebrow: 'How it works', howTitle: '它怎么找到这些人', howLead: '三步，全部在你自己的浏览器里完成，不经过任何中间服务器。',
    how1T: '读出你的关注关系', how1D: '先读你的 following 与 followers，排除已关注的人，并标记「已关注我」的账号。',
    how2T: '从互关 hub 采样', how2D: '在你关注的人里找到「蓝V + 中文 + 简介写互关」的 hub，抓取他们的关注列表 —— 那里聚集着同样想互关的账号。',
    how3T: '打分排序，取前 N', how3D: '蓝V、中文区、粉丝/关注比 0.65–1.55 或简介明示互关，再按信号分、比值贴近度与活跃度排序。',
    secEyebrow: 'Security', secTitle: '对你的 X 账号绝对安全',
    secLead: '不登录、不读取 Cookie、不接触密码，不执行任何关注或发帖 —— 只调用 FxTwitter 的公开只读接口。',
    sec1: '零登录 · 零 Cookie · 零 API Key', sec2: '只读公开数据，不写 X：不关注、不点赞、不发帖',
    sec3: '纯浏览器本地运行，不调用大模型，零 token', sec4: '生成的文件只下载到你自己的电脑',
    footB: '数据来自 FxTwitter 公开接口 · 不登录 · 不读取 Cookie · 0 token', footC: '查看 GitHub 源码',
    errorEmpty: '先输入一个 X 账号，比如 @LogicalMatrix。',
    errorBadHandle: '账号格式看起来不对，请检查一下（例如 @LogicalMatrix 或 x.com/LogicalMatrix）。',
    errorCount: '数量需要是 1–20000 之间的整数（默认 100）。',
    errorProfile: '查不到 @{h}。请检查拼写，或稍后再试一次 —— FxTwitter 偶尔会临时返回 404。',
    errorNetwork: '网络请求失败了，请检查网络后重试。',
    errorRate: '请求被限流了，稍等一会儿再试，或把数量改小。',
    errorGeneric: '生成时出错了：{msg}',
    errorNoHubs: '你关注的人里暂时没有找到「互关 hub」（蓝V + 简介写互关 + 关注 ≥ 500）。可以先关注几个互关账号再试，或换一个账号。',
    warnShort: '候选池里符合条件的只有 {got} 个，少于你要求的 {want} 个 —— 已全部给你。可以把数量改小，或稍后再试。',
    warnPartial: '有 {n} 个请求没有成功，结果可能不完整。',
    cancelled: '已取消本次生成。', toastDownloaded: '已自动下载 HTML 看板 + CSV 表格'
  },
  'zh-TW': {
    langName: '繁體中文', langAria: '切換語言',
    title: 'Follow-back Hunter — 找到會回關你的藍V',
    metaDesc: '輸入你的 X 帳號，自動篩出你還沒追蹤、粉絲≈追蹤、簡介明示互關的藍V。預設 100 個，可改任意數量，一鍵產生 HTML 看板 + CSV。不登入、不讀取 Cookie。',
    used: '累計生成', times: '次', eyebrow: 'X · Follow-back Index',
    h1: '找到會回關你的<span class="hl">藍V</span><span class="dot">.</span>',
    lede: '輸入你的 X 帳號，自動篩出你還沒追蹤、粉絲≈追蹤、簡介明示互關的藍V。預設 100 個，也可以要 500 / 1000 / 3000 —— 一鍵產生 HTML 看板 + CSV。',
    handleLabel: '你的 X 帳號', countLabel: '生成數量', run: '開始生成', running: '正在生成…', cancel: '取消', quickPresets: '快捷數量',
    trust1: '無需登入', trust2: '不讀取 Cookie', trust3: '唯讀 FxTwitter 公開 API',
    capacityNote: '小字說明：單次可篩出的數量，取決於你追蹤清單裡的互關 hub 規模（通常是幾千到一萬個左右）。填寫的數量超過實際符合條件的帳號數時，會把找到的全部給你，並在結果裡提示。',
    progressTitle: '正在為你篩選', doneEyebrow: '已完成',
    p1: '讀取帳號資料', p2: '讀取你的追蹤 / 粉絲', p3: '從互關 hub 取樣候選', p4: '篩選與評分', p5: '產生 HTML 看板與 CSV',
    s1: '正在確認 @{h} 的資料 …',
    s2: '已讀追蹤 {pf} 頁 · 粉絲 {pv} 頁 · 追蹤 {f} 人 · 粉絲 {g} 人',
    s3: '{hubs} 個互關 hub · 已讀 {pages}/{total} 頁 · 已收 {raw} 行',
    s4: '候選池 {pool} → 符合 {ok} 條 → 取前 {n} 條',
    s5: '正在寫入 HTML 與 CSV …',
    resultTitle: '<b>{n}</b> 個回關型藍V，已篩好。',
    resultSub: 'HTML 看板 + CSV 已自動下載到瀏覽器下載目錄；若被瀏覽器攔截，點下方按鈕即可。開啟下載的看板，點擊任意 @Handle 可直達 X 主頁。',
    dlHtml: '下載 HTML 看板', dlCsv: '下載 CSV 表格', openPreview: '在新分頁預覽',
    previewTitle: '排名預覽', previewNote: '依回關訊號分排序 · 前 {n} 名',
    statTotal: '入選帳號', statKw: '明示互關詞', statFriend: '交友 / 擴列', statMyf: '已追蹤我', statNear: '粉絲≈追蹤', statMed: '粉絲中位數',
    howEyebrow: 'How it works', howTitle: '它怎麼找到這些人', howLead: '三步，全部在你自己的瀏覽器裡完成，不經過任何中間伺服器。',
    how1T: '讀出你的追蹤關係', how1D: '先讀你的 following 與 followers，排除已追蹤的人，並標記「已追蹤我」的帳號。',
    how2T: '從互關 hub 取樣', how2D: '在你追蹤的人裡找到「藍V + 中文 + 簡介寫互關」的 hub，抓取他們的追蹤清單 —— 那裡聚集著同樣想互關的帳號。',
    how3T: '打分排序，取前 N', how3D: '藍V、中文區、粉絲/追蹤比 0.65–1.55 或簡介明示互關，再按訊號分、比值貼近度與活躍度排序。',
    secEyebrow: 'Security', secTitle: '對你的 X 帳號絕對安全',
    secLead: '不登入、不讀取 Cookie、不接觸密碼，不執行任何追蹤或發文 —— 只呼叫 FxTwitter 的公開唯讀 API。',
    sec1: '零登入 · 零 Cookie · 零 API Key', sec2: '唯讀公開資料，不寫 X：不追蹤、不按讚、不發文',
    sec3: '純瀏覽器本機執行，不呼叫大模型，零 token', sec4: '產生的檔案只下載到你自己的電腦',
    footB: '資料來自 FxTwitter 公開 API · 不登入 · 不讀取 Cookie · 0 token', footC: '查看 GitHub 原始碼',
    errorEmpty: '先輸入一個 X 帳號，例如 @LogicalMatrix。',
    errorBadHandle: '帳號格式看起來不對，請檢查一下（例如 @LogicalMatrix 或 x.com/LogicalMatrix）。',
    errorCount: '數量需要是 1–20000 之間的整數（預設 100）。',
    errorProfile: '查不到 @{h}。請檢查拼寫，或稍後再試一次 —— FxTwitter 偶爾會暫時回傳 404。',
    errorNetwork: '網路請求失敗了，請檢查網路後重試。',
    errorRate: '請求被限流了，稍等一會兒再試，或把數量改小。',
    errorGeneric: '產生時出錯了：{msg}',
    errorNoHubs: '你追蹤的人裡暫時沒有找到「互關 hub」（藍V + 簡介寫互關 + 追蹤 ≥ 500）。可以先追蹤幾個互關帳號再試，或換一個帳號。',
    warnShort: '候選池裡符合條件的只有 {got} 個，少於你要求的 {want} 個 —— 已全部給你。可以把數量改小，或稍後再試。',
    warnPartial: '有 {n} 個請求沒有成功，結果可能不完整。',
    cancelled: '已取消本次生成。', toastDownloaded: '已自動下載 HTML 看板 + CSV 表格'
  },
  en: {
    langName: 'English', langAria: 'Switch language',
    title: 'Follow-back Hunter — find blue-checks who follow back',
    metaDesc: 'Type your X handle and find verified Chinese accounts you do not follow yet — follower count ≈ following count, with mutual-follow bios. Default 100, any amount. One click → HTML dashboard + CSV. No login, no cookies.',
    used: 'Total runs', times: '', eyebrow: 'X · Follow-back Index',
    h1: 'Find the blue-checks who\'ll <span class="hl">follow back</span><span class="dot">.</span>',
    lede: 'Type your X handle. We\'ll find verified Chinese accounts you don\'t follow yet — follower count ≈ following count, with mutual-follow or friend-seeking bios. 100 by default; ask for 500 / 1000 / 3000. One click → HTML dashboard + CSV.',
    handleLabel: 'Your X handle', countLabel: 'How many', run: 'Generate list', running: 'Generating…', cancel: 'Cancel', quickPresets: 'Quick amounts',
    trust1: 'No login', trust2: 'No cookies', trust3: 'Read-only FxTwitter public API',
    capacityNote: 'Good to know: the maximum per run depends on the mutual-follow hubs inside your following list — usually a few thousand to around 10,000 accounts. If you ask for more than the number of qualified accounts found, you will receive all of them with a note in the result.',
    progressTitle: 'Finding your follow-backs', doneEyebrow: 'Done',
    p1: 'Reading your profile', p2: 'Reading following / followers', p3: 'Sampling mutual-follow hubs', p4: 'Filtering & scoring', p5: 'Building HTML & CSV',
    s1: 'Checking @{h} …',
    s2: 'Following pages {pf} · Followers pages {pv} · {f} following · {g} followers',
    s3: '{hubs} mutual-follow hubs · {pages}/{total} pages · {raw} rows collected',
    s4: 'Pool {pool} → qualified {ok} → top {n}',
    s5: 'Writing the HTML dashboard & CSV …',
    resultTitle: '<b>{n}</b> follow-back blue-checks, ready.',
    resultSub: 'The HTML dashboard and CSV were auto-downloaded to your Downloads folder. If your browser blocked them, use the buttons below. Tap any @Handle in the dashboard to open that X profile.',
    dlHtml: 'Download HTML dashboard', dlCsv: 'Download CSV', openPreview: 'Preview in new tab',
    previewTitle: 'Top of the list', previewNote: 'Sorted by follow-back score · top {n}',
    statTotal: 'Accounts', statKw: 'Mutual keywords', statFriend: 'Friend-seeking', statMyf: 'Follows me', statNear: 'Fans ≈ following', statMed: 'Median followers',
    howEyebrow: 'How it works', howTitle: 'How it finds them', howLead: 'Three steps, all inside your own browser — no middle server.',
    how1T: 'Read your following graph', how1D: 'Fetch your following and followers. People you already follow are excluded; accounts that follow you are flagged.',
    how2T: 'Sample mutual-follow hubs', how2D: 'Among the people you follow, find hubs — verified, Chinese, bio mentions mutual-follow — and read their following lists, where like-minded accounts cluster.',
    how3T: 'Score and take the top N', how3D: 'Verified + Chinese + follower/following ratio 0.65–1.55 or mutual keywords in the bio; ranked by signal score, ratio closeness and activity.',
    secEyebrow: 'Security', secTitle: 'Absolutely safe for your X account',
    secLead: 'No login, no cookies, no passwords, no follow or post actions — only the public read-only FxTwitter API.',
    sec1: 'Zero login · zero cookies · zero API key', sec2: 'Read-only public data: no follows, likes or posts',
    sec3: 'Runs locally in your browser; no LLM, zero tokens', sec4: 'Generated files download only to your own computer',
    footB: 'Data from the public FxTwitter API · no login · no cookies · 0 tokens', footC: 'View source on GitHub',
    errorEmpty: 'Enter an X handle first, e.g. @LogicalMatrix.',
    errorBadHandle: 'That handle looks invalid (try @LogicalMatrix or x.com/LogicalMatrix).',
    errorCount: 'Amount must be an integer between 1 and 20000 (default 100).',
    errorProfile: 'Couldn\'t find @{h}. Check the spelling or try again shortly — FxTwitter occasionally returns 404 temporarily.',
    errorNetwork: 'Network request failed. Check your connection and try again.',
    errorRate: 'Rate limited. Wait a little, then try again (or lower the amount).',
    errorGeneric: 'Something went wrong: {msg}',
    errorNoHubs: 'No mutual-follow hubs were found among the people you follow (verified + Chinese + mutual-follow bio + following ≥ 500). Follow a few mutual-follow accounts first, or try another handle.',
    warnShort: 'Only {got} qualified accounts were found — fewer than the {want} you asked for. All of them are included; try a smaller amount or retry later.',
    warnPartial: '{n} request(s) failed; the result may be incomplete.',
    cancelled: 'Generation cancelled.', toastDownloaded: 'HTML dashboard + CSV auto-downloaded'
  },
  ja: {
    langName: '日本語', langAria: '言語を切り替える',
    title: 'Follow-back Hunter — フォローバックしてくれる認証アカウントを探す',
    metaDesc: 'X のハンドルを入力すると、まだフォローしていない「フォロワー数 ≈ フォロー数」「相互フォロー記載」の認証アカウントを抽出。既定 100 件、件数自由。HTML ダッシュボード + CSV を生成。ログイン不要・Cookie 不要。',
    used: '累計生成', times: '回', eyebrow: 'X · Follow-back Index',
    h1: 'フォローバックしてくれる<span class="hl">認証アカウント</span><span class="dot">.</span>',
    lede: 'X のハンドルを入力すると、まだフォローしていない「フォロワー数 ≈ フォロー数」「相互フォロー／友達募集」を明記した認証アカウントを抽出。既定は 100 件、500 / 1000 / 3000 も指定可能。HTML ダッシュボードと CSV を一括生成。',
    handleLabel: 'あなたの X ハンドル', countLabel: '生成件数', run: 'リストを生成', running: '生成中…', cancel: 'キャンセル', quickPresets: 'かんたん指定',
    trust1: 'ログイン不要', trust2: 'Cookie 不要', trust3: 'FxTwitter 公開 API・読み取り専用',
    capacityNote: 'ご注意：1 回で抽出できる件数は、あなたのフォロー一覧にある相互フォロー hub の規模によって決まります（通常は数千〜1 万件ほど）。希望件数が実際の条件一致数を超えた場合、見つかった全件を提示し、結果にその旨を表示します。',
    progressTitle: 'フォローバック候補を選別中', doneEyebrow: '完了',
    p1: 'プロフィールを取得', p2: 'フォロー / フォロワーを取得', p3: '相互フォロー hub から候補を抽出', p4: 'フィルタとスコアリング', p5: 'HTML ダッシュボードと CSV を生成',
    s1: '@{h} のプロフィールを確認中 …',
    s2: 'フォロー {pf} ページ · フォロワー {pv} ページ · フォロー {f} 人 · フォロワー {g} 人',
    s3: '{hubs} 個の相互フォロー hub · {pages}/{total} ページ · {raw} 行取得',
    s4: '候補 {pool} → 条件一致 {ok} → 上位 {n}',
    s5: 'HTML と CSV を書き出し中 …',
    resultTitle: '<b>{n}</b> 件のフォローバック候補、できました。',
    resultSub: 'HTML ダッシュボードと CSV を自動ダウンロードしました。ブロックされた場合は下のボタンから保存してください。ダウンロードしたダッシュボードの @Handle をクリックすると X のプロフィールが開きます。',
    dlHtml: 'HTML ダッシュボードをダウンロード', dlCsv: 'CSV をダウンロード', openPreview: '新しいタブでプレビュー',
    previewTitle: '上位プレビュー', previewNote: 'フォローバックシグナル順 · 上位 {n} 件',
    statTotal: '採用アカウント', statKw: '相互フォロー明記', statFriend: '友達募集', statMyf: '自分をフォロー済み', statNear: 'フォロワー≈フォロー', statMed: 'フォロワー中央値',
    howEyebrow: 'How it works', howTitle: '仕組み', howLead: '3 ステップ、すべてあなたのブラウザ内で完結。中継サーバーはありません。',
    how1T: 'フォロー関係を読み取る', how1D: 'まず following と followers を取得し、すでにフォローしている人を除外。「自分をフォロー済み」のアカウントにも印を付けます。',
    how2T: '相互フォロー hub をサンプリング', how2D: 'フォロー中から「認証 + 中国語 + 相互フォロー記載」の hub を見つけ、そのフォローリストを読み取ります。同じ目的のアカウントが集まっています。',
    how3T: 'スコア順に上位 N 件', how3D: '認証・中国語・フォロワー/フォロー比 0.65–1.55 または相互フォロー記載で絞り、シグナルスコア・比率の近さ・活動度で並べます。',
    secEyebrow: 'Security', secTitle: 'あなたの X アカウントにとって絶対安全',
    secLead: 'ログインなし・Cookie なし・パスワード不要。フォローや投稿も行わず、FxTwitter の公開読み取り専用 API のみを使います。',
    sec1: 'ログイン 0 · Cookie 0 · API キー 0', sec2: '公開データの読み取りのみ：フォロー・いいね・投稿なし',
    sec3: 'ブラウザ内で完結、LLM 不使用・トークン 0', sec4: '生成ファイルはあなたの PC にだけダウンロード',
    footB: 'データ元：FxTwitter 公開 API · ログイン不要 · Cookie 不要 · 0 トークン', footC: 'GitHub のソースを見る',
    errorEmpty: 'まず X のハンドルを入力してください（例：@LogicalMatrix）。',
    errorBadHandle: 'ハンドルの形式が正しくないようです（例：@LogicalMatrix または x.com/LogicalMatrix）。',
    errorCount: '件数は 1–20000 の整数で入力してください（既定 100）。',
    errorProfile: '@{h} が見つかりません。綴りを確認するか、少し待って再試行してください（FxTwitter は一時的に 404 を返すことがあります）。',
    errorNetwork: 'ネットワークエラーです。接続を確認して再試行してください。',
    errorRate: 'レート制限に達しました。少し待つか、件数を減らして再試行してください。',
    errorGeneric: 'エラーが発生しました：{msg}',
    errorNoHubs: 'フォロー中に「相互フォロー hub」（認証 + 中国語 + 相互フォロー記載 + フォロー ≥ 500）が見つかりませんでした。相互フォロー系のアカウントを少しフォローしてから再試行するか、別のアカウントで試してください。',
    warnShort: '条件に合うアカウントは {got} 件で、指定の {want} 件より少なめです。見つかった分をすべて入れました。件数を減らすか後で再試行してください。',
    warnPartial: '{n} 件のリクエストが失敗しました。結果が不完全な可能性があります。',
    cancelled: '生成をキャンセルしました。', toastDownloaded: 'HTML ダッシュボード + CSV を自動ダウンロードしました'
  },
  ko: {
    langName: '한국어', langAria: '언어 변경',
    title: 'Follow-back Hunter — 맞팔 해줄 블루 배지 계정 찾기',
    metaDesc: 'X 핸들을 입력하면 아직 팔로우하지 않은, 팔로워≈팔로잉이고 바이오에 맞팔/친구 찾기를 명시한 인증 계정을 자동으로 추려 드립니다. 기본 100개, 개수 자유. HTML 대시보드 + CSV 생성. 로그인·쿠키 불필요.',
    used: '누적 생성', times: '회', eyebrow: 'X · Follow-back Index',
    h1: '맞팔 해줄 <span class="hl">블루 배지</span> 계정 찾기<span class="dot">.</span>',
    lede: 'X 핸들을 입력하면 아직 팔로우하지 않은, 팔로워≈팔로잉이고 바이오에 맞팔/친구 찾기를 명시한 인증 계정을 자동으로 골라 드립니다. 기본 100개, 500 / 1000 / 3000도 가능. 한 번에 HTML 대시보드 + CSV 생성.',
    handleLabel: '내 X 핸들', countLabel: '생성 개수', run: '목록 생성', running: '생성 중…', cancel: '취소', quickPresets: '빠른 선택',
    trust1: '로그인 불필요', trust2: '쿠키 없음', trust3: 'FxTwitter 공개 API · 읽기 전용',
    capacityNote: '참고: 한 번에 찾을 수 있는 최대 개수는 팔로우 목록 안의 맞팔 허브 규모에 따라 달라집니다(보통 수천~1만 개 정도). 요청한 개수가 실제 조건 충족 계정 수보다 많으면 찾은 계정을 모두 제공하고 결과에 안내를 표시합니다.',
    progressTitle: '맞팔 후보를 찾는 중', doneEyebrow: '완료',
    p1: '프로필 읽는 중', p2: '팔로잉 / 팔로워 읽는 중', p3: '맞팔 허브에서 후보 샘플링', p4: '필터링 및 점수 계산', p5: 'HTML 대시보드 & CSV 생성',
    s1: '@{h} 프로필을 확인하는 중 …',
    s2: '팔로잉 {pf}페이지 · 팔로워 {pv}페이지 · 팔로잉 {f}명 · 팔로워 {g}명',
    s3: '맞팔 허브 {hubs}개 · {pages}/{total}페이지 · 수집 {raw}행',
    s4: '후보 {pool} → 조건 충족 {ok} → 상위 {n}',
    s5: 'HTML과 CSV를 작성하는 중 …',
    resultTitle: '<b>{n}</b>개의 맞팔 후보가 준비됐어요.',
    resultSub: 'HTML 대시보드와 CSV가 자동으로 다운로드되었습니다. 브라우저가 차단했다면 아래 버튼을 눌러 주세요. 대시보드에서 @Handle을 누르면 X 프로필로 이동합니다.',
    dlHtml: 'HTML 대시보드 다운로드', dlCsv: 'CSV 다운로드', openPreview: '새 탭에서 미리보기',
    previewTitle: '상위 미리보기', previewNote: '맞팔 신호 점수순 · 상위 {n}개',
    statTotal: '선정 계정', statKw: '맞팔 키워드', statFriend: '친구 찾기', statMyf: '나를 팔로우', statNear: '팔로워≈팔로잉', statMed: '팔로워 중앙값',
    howEyebrow: 'How it works', howTitle: '이렇게 찾습니다', howLead: '세 단계 모두 내 브라우저 안에서 끝납니다. 중간 서버는 없습니다.',
    how1T: '팔로우 관계를 읽기', how1D: '먼저 following과 followers를 읽어서 이미 팔로우한 계정을 제외하고, 나를 팔로우한 계정에 표시를 붙입니다.',
    how2T: '맞팔 허브 샘플링', how2D: '팔로우 중에서 "인증 + 중국어 + 바이오에 맞팔" 허브를 찾아 그들의 팔로잉 목록을 읽습니다. 같은 목적의 계정들이 모여 있습니다.',
    how3T: '점수 정렬 후 상위 N개', how3D: '인증·중국어·팔로워/팔로잉 비율 0.65–1.55 또는 맞팔 키워드로 거른 뒤, 신호 점수·비율 근접도·활동도로 정렬합니다.',
    secEyebrow: 'Security', secTitle: '당신의 X 계정에 절대적으로 안전',
    secLead: '로그인·쿠키·비밀번호를 쓰지 않고, 팔로우나 게시도 하지 않습니다. FxTwitter의 공개 읽기 전용 API만 호출합니다.',
    sec1: '로그인 0 · 쿠키 0 · API 키 0', sec2: '공개 데이터 읽기 전용: 팔로우·좋아요·게시 없음',
    sec3: '브라우저에서 로컬 실행, LLM 없음, 토큰 0', sec4: '생성 파일은 내 컴퓨터에만 다운로드',
    footB: '데이터 출처: FxTwitter 공개 API · 로그인 없음 · 쿠키 없음 · 0 토큰', footC: 'GitHub 소스 보기',
    errorEmpty: '먼저 X 핸들을 입력해 주세요 (예: @LogicalMatrix).',
    errorBadHandle: '핸들 형식이 올바르지 않은 것 같습니다 (@LogicalMatrix 또는 x.com/LogicalMatrix).',
    errorCount: '개수는 1–20000 사이의 정수여야 합니다 (기본 100).',
    errorProfile: '@{h}를 찾을 수 없습니다. 철자를 확인하거나 잠시 후 다시 시도해 주세요 — FxTwitter가 일시적으로 404를 반환할 수 있습니다.',
    errorNetwork: '네트워크 요청이 실패했습니다. 연결을 확인하고 다시 시도해 주세요.',
    errorRate: '요청이 제한되었습니다. 잠시 후 다시 시도하거나 개수를 줄여 주세요.',
    errorGeneric: '생성 중 오류가 발생했습니다: {msg}',
    errorNoHubs: '팔로우 중에 "맞팔 허브"(인증 + 중국어 + 맞팔 바이오 + 팔로잉 ≥ 500)를 찾지 못했습니다. 맞팔 계정을 몇 개 팔로우한 뒤 다시 시도하거나 다른 계정으로 시도해 주세요.',
    warnShort: '조건에 맞는 계정이 {got}개로 요청하신 {want}개보다 적습니다. 찾은 계정을 모두 넣었습니다. 개수를 줄이거나 나중에 다시 시도해 주세요.',
    warnPartial: '요청 {n}건이 실패했습니다. 결과가 불완전할 수 있습니다.',
    cancelled: '생성을 취소했습니다.', toastDownloaded: 'HTML 대시보드 + CSV를 자동 다운로드했습니다'
  },
  vi: {
    langName: 'Tiếng Việt', langAria: 'Đổi ngôn ngữ',
    title: 'Follow-back Hunter — tìm tích xanh sẽ theo dõi lại bạn',
    metaDesc: 'Nhập handle X của bạn để lọc các tài khoản tích xanh chưa theo dõi, có follow ≈ followers và ghi rõ "follow lại / kết bạn" trong bio. Mặc định 100, đổi tùy ý. Tạo bảng HTML + CSV. Không đăng nhập, không đọc cookie.',
    used: 'Lượt tạo', times: 'lần', eyebrow: 'X · Follow-back Index',
    h1: 'Tìm <span class="hl">tích xanh</span> sẽ theo dõi lại bạn<span class="dot">.</span>',
    lede: 'Nhập handle X của bạn. Công cụ tự lọc các tài khoản tích xanh Trung Quốc bạn chưa theo dõi — follow ≈ followers, bio ghi rõ "follow lại" hoặc "kết bạn". Mặc định 100; có thể chọn 500 / 1000 / 3000. Một cú nhấp → bảng HTML + CSV.',
    handleLabel: 'Handle X của bạn', countLabel: 'Số lượng', run: 'Tạo danh sách', running: 'Đang tạo…', cancel: 'Hủy', quickPresets: 'Số nhanh',
    trust1: 'Không cần đăng nhập', trust2: 'Không đọc cookie', trust3: 'API công khai FxTwitter · chỉ đọc',
    capacityNote: 'Lưu ý: số lượng tối đa mỗi lần phụ thuộc vào quy mô các hub follow-back trong danh sách following của bạn — thường vài nghìn đến khoảng 10.000 tài khoản. Nếu số bạn nhập vượt quá số tài khoản đủ điều kiện, công cụ sẽ trả toàn bộ số tìm được kèm ghi chú trong kết quả.',
    progressTitle: 'Đang lọc cho bạn', doneEyebrow: 'Hoàn tất',
    p1: 'Đọc hồ sơ', p2: 'Đọc following / followers', p3: 'Lấy mẫu từ các hub follow-back', p4: 'Lọc & chấm điểm', p5: 'Tạo bảng HTML & CSV',
    s1: 'Đang kiểm tra hồ sơ @{h} …',
    s2: 'Following {pf} trang · Followers {pv} trang · {f} following · {g} followers',
    s3: '{hubs} hub follow-back · {pages}/{total} trang · đã thu {raw} dòng',
    s4: 'Kho {pool} → đạt điều kiện {ok} → lấy top {n}',
    s5: 'Đang ghi bảng HTML & CSV …',
    resultTitle: '<b>{n}</b> tài khoản tích xanh sẽ follow lại — đã sẵn sàng.',
    resultSub: 'Bảng HTML và CSV đã tự động tải xuống thư mục Downloads. Nếu trình duyệt chặn, hãy bấm nút bên dưới. Trong bảng, bấm @Handle để mở thẳng trang X.',
    dlHtml: 'Tải bảng HTML', dlCsv: 'Tải CSV', openPreview: 'Xem trước trong tab mới',
    previewTitle: 'Xem trước xếp hạng', previewNote: 'Theo điểm tín hiệu follow-back · top {n}',
    statTotal: 'Tài khoản', statKw: 'Từ khóa follow lại', statFriend: 'Tìm bạn', statMyf: 'Đã follow tôi', statNear: 'Follow ≈ follower', statMed: 'Trung vị followers',
    howEyebrow: 'How it works', howTitle: 'Cách hoạt động', howLead: 'Ba bước, tất cả chạy ngay trong trình duyệt của bạn — không qua máy chủ trung gian.',
    how1T: 'Đọc mối quan hệ follow', how1D: 'Đọc following và followers của bạn, loại những người bạn đã theo dõi và đánh dấu các tài khoản "đã follow tôi".',
    how2T: 'Lấy mẫu từ hub follow-back', how2D: 'Trong những người bạn theo dõi, tìm các hub "tích xanh + tiếng Trung + bio ghi follow lại" và đọc danh sách following của họ — nơi các tài khoản cùng mục đích tụ tập.',
    how3T: 'Chấm điểm & lấy top N', how3D: 'Tích xanh + tiếng Trung + tỷ lệ follower/following 0.65–1.55 hoặc từ khóa follow lại; xếp theo điểm tín hiệu, độ gần tỷ lệ và mức hoạt động.',
    secEyebrow: 'Security', secTitle: 'An toàn tuyệt đối cho tài khoản X của bạn',
    secLead: 'Không đăng nhập, không đọc cookie, không chạm mật khẩu, không follow hay đăng bài — chỉ gọi API công khai chỉ đọc của FxTwitter.',
    sec1: '0 đăng nhập · 0 cookie · 0 API key', sec2: 'Chỉ đọc dữ liệu công khai: không follow, thích, đăng bài',
    sec3: 'Chạy cục bộ trong trình duyệt; không dùng LLM, 0 token', sec4: 'Tệp tạo ra chỉ tải về máy của bạn',
    footB: 'Dữ liệu từ API công khai FxTwitter · không đăng nhập · không đọc cookie · 0 token', footC: 'Xem mã nguồn trên GitHub',
    errorEmpty: 'Hãy nhập handle X trước, ví dụ @LogicalMatrix.',
    errorBadHandle: 'Handle có vẻ không hợp lệ (thử @LogicalMatrix hoặc x.com/LogicalMatrix).',
    errorCount: 'Số lượng phải là số nguyên từ 1 đến 20000 (mặc định 100).',
    errorProfile: 'Không tìm thấy @{h}. Kiểm tra chính tả hoặc thử lại sau — FxTwitter đôi khi tạm trả 404.',
    errorNetwork: 'Yêu cầu mạng thất bại. Kiểm tra kết nối rồi thử lại.',
    errorRate: 'Đã bị giới hạn tần suất. Đợi một chút rồi thử lại (hoặc giảm số lượng).',
    errorGeneric: 'Đã xảy ra lỗi: {msg}',
    errorNoHubs: 'Không tìm thấy "hub follow-back" nào trong số bạn đang theo dõi (tích xanh + tiếng Trung + bio follow lại + following ≥ 500). Hãy theo dõi vài tài khoản follow-back trước rồi thử lại, hoặc thử tài khoản khác.',
    warnShort: 'Chỉ tìm được {got} tài khoản đủ điều kiện, ít hơn {want} bạn yêu cầu — đã đưa toàn bộ vào. Hãy giảm số lượng hoặc thử lại sau.',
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
const RATE = { next: 0, recent: [], interval: 100, perMinute: 800 };
const STATS = { requests: 0, retries: 0 };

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

async function apiGet(path, { params = null, signal = null, retries = 4, timeout = 25000 } = {}) {
  const url = new URL(API_BASE + path);
  if (params) for (const k of Object.keys(params)) {
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') url.searchParams.set(k, params[k]);
  }
  let lastErr = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    if (signal && signal.aborted) throw new CancelledError();
    await gate(signal);
    STATS.requests++;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    const onOuterAbort = () => ctrl.abort();
    if (signal) signal.addEventListener('abort', onOuterAbort, { once: true });
    let resp;
    try {
      resp = await fetch(url.toString(), { signal: ctrl.signal, headers: { Accept: 'application/json' }, cache: 'no-store' });
    } catch (err) {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onOuterAbort);
      if (signal && signal.aborted) throw new CancelledError();
      lastErr = new ApiError('network: ' + (err && err.message ? err.message : err), 0, 'network');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(Math.min(6000, 500 * Math.pow(1.8, attempt)) + Math.random() * 250, signal);
      }
      continue;
    }
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onOuterAbort);

    if (resp.status === 200) {
      try { return await resp.json(); }
      catch (e) {
        lastErr = new ApiError('bad json', 200, 'json');
        if (attempt < retries - 1) { STATS.retries++; await abortableSleep(350, signal); continue; }
        throw lastErr;
      }
    }
    if (resp.status === 404) {
      lastErr = new ApiError('not found', 404, 'notfound');
      // FxTwitter occasionally 404s transiently (even on valid ids/cursors) — retry a couple of times
      if (attempt < Math.min(2, retries - 1)) {
        STATS.retries++;
        await abortableSleep(450 + Math.random() * 300 + attempt * 300, signal);
        continue;
      }
      throw lastErr;
    }
    if (resp.status === 429 || resp.status === 403 || resp.status === 451) {
      lastErr = new ApiError('rate limited (' + resp.status + ')', resp.status, 'ratelimit');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(Math.min(12000, 1800 * Math.pow(1.8, attempt)) + Math.random() * 500, signal);
        continue;
      }
      throw lastErr;
    }
    if (resp.status >= 500) {
      lastErr = new ApiError('server ' + resp.status, resp.status, 'server');
      if (attempt < retries - 1) {
        STATS.retries++;
        await abortableSleep(Math.min(9000, 900 * Math.pow(1.8, attempt)) + Math.random() * 300, signal);
        continue;
      }
      throw lastErr;
    }
    lastErr = new ApiError('HTTP ' + resp.status, resp.status, 'http');
    if (attempt < retries - 1) {
      STATS.retries++;
      await abortableSleep(700, signal);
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

async function resolveProfile(handle, signal) {
  if (/^\d+$/.test(handle)) {
    const d = await apiGet('/2/profile/id:' + handle, { signal, retries: 4 });
    if (d && d.user) return d.user;
    throw new ApiError('not found', 404, 'notfound');
  }
  const variants = [handle, handle.toLowerCase()];
  if (handle.toUpperCase() !== handle && !variants.includes(handle.toUpperCase())) variants.push(handle.toUpperCase());
  let lastErr = null;
  for (let round = 0; round < 2; round++) {
    for (const h of variants) {
      try {
        const d = await apiGet('/2/profile/' + encodeURIComponent(h), { signal, retries: 2 });
        if (d && d.user) return d.user;
      } catch (e) {
        if (e instanceof CancelledError) throw e;
        lastErr = e;
        if (e.kind !== 'notfound' && e.kind !== 'http') throw e;
      }
    }
    if (round === 0) await abortableSleep(650, signal);
  }
  throw lastErr || new ApiError('not found', 404, 'notfound');
}

async function fetchList(profileId, kind, { maxPages = 250, signal = null, onPage = null } = {}) {
  let cursor = null;
  let pages = 0;
  const users = [];
  let partial = 0;
  let finished = false;
  for (let i = 0; i < maxPages; i++) {
    const params = { count: 50 };
    if (cursor) params.cursor = cursor;
    let d;
    try {
      d = await apiGet('/2/profile/id:' + profileId + '/' + kind, { params, signal, retries: 4 });
    } catch (e) {
      if (e instanceof CancelledError) throw e;
      if (pages === 0) throw e;
      partial++;
      break;
    }
    const res = Array.isArray(d.results) ? d.results : [];
    users.push(...res);
    pages++;
    cursor = d.cursor ? d.cursor.bottom : null;
    if (onPage) onPage(pages, users.length, res.length);
    if (!res.length || !cursor) { finished = true; break; }
  }
  if (!finished && pages >= maxPages) {
    // intentional sampling cap (e.g. pagesPerHub) — not a failed request
  }
  return { users, pages, partial };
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
  if (t.includes('已关注你')) return 'tg tg-green';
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
  if (c.already_follows_me) tags.push('已关注你');
  if (c.ratio >= 0.8 && c.ratio <= 1.25) tags.push('粉丝≈关注');
  else if (c.ratio >= 0.65 && c.ratio <= 1.55) tags.push('粉丝≈关注(边缘)');
  if (!tags.length) tags.push('粉丝≈关注');
  return tags.join('；');
}

function scoreOf(c) {
  const s_kw = c.kw_mutual ? 45 : (c.kw_friend ? 25 : 0);
  const closeness = Math.max(0, 1 - Math.min(1, Math.abs(Math.log(c.ratio)) / Math.log(1.6)));
  const s_close = 25 * closeness;
  const s_myf = c.already_follows_me ? 15 : 0;
  const s_act = 10 * Math.min(1, Math.log10(c.statuses + 1) / 3.5);
  const s_fol = 5 * Math.min(1, Math.log10(c.followers + 1) / 5);
  return Math.round(Math.min(100, s_kw + s_close + s_myf + s_act + s_fol) * 10) / 10;
}

function buildCandidate(u, followerIds, followerHandles) {
  if (!u || !u.id) return null;
  if (u.protected) return null;
  if (!(u.verification && u.verification.verified)) return null;
  if (!zhOk(u)) return null;
  const f = u.followers || 0, g = u.following || 0;
  if (g <= 0 || f < 50) return null;
  const r = f / g;
  const name = u.name || '';
  const desc = String(u.description || '').replace(/\r/g, '');
  const blob = name + ' ' + desc;
  const km = blob.match(RE.MUTUAL_KW);
  const kw_mutual = km ? km[0] : '';
  const kw_friend = RE.FRIEND_KW.test(blob);
  const core = r >= 0.65 && r <= 1.55 && f >= 50 && g >= 50;
  const kwBand = (kw_mutual || kw_friend) && r >= 0.4 && r <= 2.5 && f >= 50;
  if (!(core || kwBand)) return null;
  if ((u.statuses || 0) < 5) return null;
  const sn = u.screen_name || '';
  const c = {
    id: String(u.id), screen_name: sn, name,
    url: 'https://x.com/' + sn,
    followers: f, following: g, ratio: Math.round(r * 1000) / 1000,
    statuses: u.statuses || 0, likes: u.likes || 0, media_count: u.media_count || 0,
    joined: parseJoined(u.joined), location: u.location || '',
    description: desc.replace(/\s+/g, ' ').trim(),
    kw_mutual, kw_friend, post_kw: '',
    already_follows_me: followerIds.has(String(u.id)) || followerHandles.has(sn.toLowerCase()),
    verified: true, verified_type: (u.verification && u.verification.type) || ''
  };
  c.tag_text = tagText(c);
  c.score = scoreOf(c);
  return c;
}

/* =====================================================================
 * 5. dashboard HTML + CSV builders (same Claude-light design as step5)
 * ===================================================================== */
const X_LOGO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
const X_FAVICON = '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Crect width=\'24\' height=\'24\' rx=\'5\' fill=\'%230f1419\'/%3E%3Cpath fill=\'%23fff\' d=\'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z\'/%3E%3C/svg%3E">';

function initialOf(name, handle) { const s = String(name || handle || '?').trim(); return s ? s[0].toUpperCase() : '?'; }

function rowHtml(i, c) {
  const sn = c.screen_name;
  const url = c.url || ('https://x.com/' + sn);
  const name = c.name || sn;
  const f = c.followers || 0, g = c.following || 0, r = c.ratio || 0, score = c.score || 0;
  const scls = scoreCls(score), rcls = ratioCls(r);
  const barW = Math.min(100, Math.max(6, r / 2 * 100));
  const blob = [name, sn, c.description || '', c.location || '', c.tag_text || '', c.joined || ''].join(' ').toLowerCase();
  const myf = !!c.already_follows_me;
  const vt = c.verified_type || '';
  const vtText = { individual: '个人', business: '企业', government: '政府' }[vt] || vt || '未标注';
  const nametip = name + (c.description ? '｜' + c.description.slice(0, 80) : '');
  return '<tr class="row" data-i="' + i + '" data-s="' + esc(blob) + '" data-sn="' + esc(sn) + '" data-url="' + esc(url) + '" ' +
    'data-f="' + f + '" data-g="' + g + '" data-r="' + r.toFixed(3) + '" data-st="' + (c.statuses || 0) + '" data-sc="' + score + '" data-lk="' + (c.likes || 0) + '" ' +
    'data-myf="' + (myf ? 1 : 0) + '" data-kw="' + (c.kw_mutual ? 1 : 0) + '" data-fr="' + (c.kw_friend ? 1 : 0) + '" data-j="' + esc(c.joined || '') + '">' +
    '<td class="c-no">' + i + '</td>' +
    '<td class="c-name"><span class="nm" title="' + esc(nametip) + '">' + esc(name) + '</span></td>' +
    '<td class="c-h"><a class="hl" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="点击打开 @' + esc(sn) + ' 的 X 主页">@' + esc(sn) + '</a></td>' +
    '<td class="c-url"><a class="ul" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(url) + '">' + esc(url) + '</a></td>' +
    '<td class="ctr"><span class="vbadge" title="X 蓝V认证 · ' + esc(vtText) + '">✓ 蓝V</span></td>' +
    '<td class="num">' + fmt(f) + '</td><td class="num">' + fmt(g) + '</td>' +
    '<td><span class="ratio ' + rcls + '" title="粉丝 ÷ 关注 = ' + r.toFixed(3) + '（越接近 1 越像互关号）"><span class="rbar"><span style="width:' + barW.toFixed(0) + '%"></span></span><span class="rnum">' + r.toFixed(3) + '</span></span></td>' +
    '<td class="num">' + (c.statuses || 0) + '</td><td class="num">' + (c.likes || 0) + '</td><td class="num">' + (c.media_count || 0) + '</td>' +
    '<td class="c-j">' + esc(c.joined || '') + '</td><td class="c-loc" title="' + esc(c.location || '') + '">' + esc(c.location || '') + '</td>' +
    '<td class="c-desc" title="' + esc(c.description || '') + '">' + esc(c.description || '') + '</td>' +
    '<td class="c-tags">' + tagsHtml(c.tag_text || '') + '</td>' +
    '<td class="num"><span class="score ' + scls + '" title="回关信号分 ' + score + '">' + score + '</span></td>' +
    '<td class="ctr">' + (myf ? '<span class="myf-yes">是</span>' : '<span class="myf-no">否</span>') + '</td>' +
    '<td class="c-open"><a class="openbtn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">打开 ↗</a></td></tr>';
}

function buildDashboardHTML(sel, meta, tpl) {
  const n = sel.length;
  const kw = sel.filter((c) => c.kw_mutual).length;
  const fr = sel.filter((c) => c.kw_friend).length;
  const myf = sel.filter((c) => c.already_follows_me).length;
  const near = sel.filter((c) => c.ratio >= 0.8 && c.ratio <= 1.25).length;
  const high = sel.filter((c) => c.score >= 60).length;
  const med = median(sel.map((c) => c.followers || 0));
  const me = meta.meHandle, nameClean = meta.meName || me, url = 'https://x.com/' + me;
  const av = meta.meAvatar || '';
  const brandMark = '<span class="mark logo">' + X_LOGO_SVG + '</span>';
  const avatarBig = av ? '<img src="' + esc(av) + '" alt="">' : esc(initialOf(nameClean, me));
  const avatarSmall = avatarBig;
  const snap = meta.snapshot || '-';
  const poolNote = (meta.poolSize && meta.eligible) ? (fmt(meta.poolSize) + ' → ' + fmt(meta.eligible) + ' → ' + fmt(n)) : (fmt(n) + ' 位入选');

  const cards = [
    { hero: true, k: 'Total', v: fmt(n), l: '最终名单', h: '蓝V · 未关注 · 中文区' },
    { dot: '#b05730', k: 'Mutual keywords', v: fmt(kw), l: '简介明示互关词', h: '互关 / 回关 / 必回 / 互fo' },
    { dot: '#9c87f5', k: 'Friend seeking', v: fmt(fr), l: '交友 / 扩列', h: '简介含交友类表述' },
    { dot: '#788c5d', k: 'Follows me', v: fmt(myf), l: '已关注我', h: '回关即互关' },
    { dot: '#c96442', k: 'Near 1 : 1', v: fmt(near), l: '粉丝≈关注', h: '粉丝/关注比 0.8–1.25' },
    { dot: '#6e6d68', k: 'Median followers', v: fmt(med), l: '粉丝数中位数', h: '高信号(≥60) ' + fmt(high) + ' 个' }
  ];
  const cardsHtml = cards.map((c) => c.hero
    ? '<article class="stat stat-hero"><p class="stat-k">' + c.k + '</p><p class="stat-v">' + c.v + '</p><p class="stat-l">' + c.l + '</p><p class="stat-h">' + c.h + '</p></article>'
    : '<article class="stat"><p class="stat-k"><i style="background:' + c.dot + '"></i>' + c.k + '</p><p class="stat-v">' + c.v + '</p><p class="stat-l">' + c.l + '</p><p class="stat-h">' + c.h + '</p></article>'
  ).join('');

  const bins = [['80+', '#934828', 80, 1e9], ['70–79', '#c96442', 70, 80], ['60–69', '#d6866a', 60, 70], ['<60', '#e0dacf', -10, 60]];
  let dist = '', dLegend = '';
  for (const [label, color, lo, hi] of bins) {
    const cnt = sel.filter((c) => (c.score || 0) >= lo && (c.score || 0) < hi).length;
    const pct = n ? (100 * cnt / n) : 0;
    dist += '<span style="width:' + pct.toFixed(2) + '%;background:' + color + '" title="' + label + ' 分：' + cnt + ' 个（' + pct.toFixed(1) + '%）"></span>';
    dLegend += '<span><i style="background:' + color + '"></i>' + label + ' 分 <b>' + fmt(cnt) + '</b></span>';
  }

  const title = 'X 回关型蓝V名单 · ' + fmt(n) + ' · @' + me;
  const foot = '蓝V（verification.verified=true）· 中文区（中文主导，剔除日文 / 韩文主导）· 未关注（不在 @' + esc(me) + ' 的 following 列表内，按 id 与 handle 双匹配）· ' +
    '回关型（粉丝/关注比 0.65–1.55，或简介含互关/回关/必回/互fo/follow back，或交友/扩列）· 非受保护 · 发帖 ≥ 5。数据源：api.fxtwitter.com 公开接口。';
  const rows = sel.map((c, i) => rowHtml(i + 1, c)).join('\n');

  let html = tpl.shell;
  const rep = {
    '__TITLE__': esc(title), '__FAVICON__': X_FAVICON, '__SNAPSHOT__': esc(snap),
    '__BRAND_MARK__': brandMark, '__AVATAR_BIG__': avatarBig, '__AVATAR_SMALL__': avatarSmall,
    '__ME_URL__': esc(url), '__ME_NAME__': esc(nameClean), '__ME__': esc(me),
    '__POOL_NOTE__': esc(poolNote), '__CARDS__': cardsHtml, '__DIST__': dist, '__DIST_LEGEND__': dLegend,
    '__N_KW__': fmt(kw), '__N_FR__': fmt(fr), '__N_MYF__': fmt(myf), '__N_HIGH__': fmt(high), '__N_NEAR__': fmt(near),
    '__N__': fmt(n), '___N___': String(n), '__FOOT__': foot, '__ROWS__': rows,
    '__CSS__': tpl.css, '__JS__': tpl.runtime
  };
  // replace longer tokens first (e.g. ___N___ before __N__)
  const order = Object.keys(rep).sort((a, b) => b.length - a.length);
  for (const k of order) html = html.split(k).join(rep[k]);
  return html;
}

function buildCSV(sel) {
  const head = ['序号', '昵称', 'Handle', '主页', '蓝V', '粉丝数', '关注数', '粉丝/关注比', '发帖数', '加入时间', '地区', '简介', '回关信号', '回关信号分', '已关注我'];
  const q = (v) => { const s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [head.map(q).join(',')];
  sel.forEach((c, i) => {
    lines.push([i + 1, c.name, '@' + c.screen_name, c.url, '是', c.followers, c.following, c.ratio.toFixed(3),
      c.statuses, c.joined, c.location, c.description, c.tag_text, c.score, c.already_follows_me ? '是' : '否'].map(q).join(','));
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

let templatesPromise = null;
function loadTemplates() {
  if (templatesPromise) return templatesPromise;
  templatesPromise = Promise.all([
    fetch('assets/dashboard-shell.html').then((r) => { if (!r.ok) throw new Error('shell'); return r.text(); }),
    fetch('assets/dashboard.css').then((r) => { if (!r.ok) throw new Error('css'); return r.text(); }),
    fetch('assets/dashboard-runtime.js').then((r) => { if (!r.ok) throw new Error('runtime'); return r.text(); })
  ]).then(([shell, css, runtime]) => ({ shell, css, runtime }));
  return templatesPromise;
}

/* =====================================================================
 * 6. pipeline
 * ===================================================================== */
function planFor(target, hubAvailable) {
  let hubCount = Math.min(hubAvailable, Math.max(2, Math.ceil(target / 300) + 1));
  if (target > 3000) hubCount = Math.min(hubAvailable, Math.max(hubCount, Math.min(12, Math.ceil(target / 1000) + 2)));
  hubCount = Math.min(hubAvailable, Math.max(1, Math.min(12, hubCount)));
  let pagesPerHub = Math.min(160, Math.max(8, Math.ceil(target * 2.5 / (hubCount * 12))));
  return { hubCount, pagesPerHub };
}

async function runPipeline({ handle, target, signal, onUpdate }) {
  STATS.requests = 0; STATS.retries = 0;
  const emit = (phase, pct, statusKey, vars) => { if (onUpdate) onUpdate({ phase, pct, statusKey, vars: vars || {} }); };
  let partialErrors = 0;

  // ---- phase 1: profile
  emit(1, 3, 's1', { h: handle });
  const profile = await resolveProfile(handle, signal);
  const myId = String(profile.id);
  const myHandle = String(profile.screen_name || handle);
  emit(1, 8, 's1', { h: myHandle });

  // inner abort controller so a fatal error in one branch stops the other
  const inner = new AbortController();
  const onOuter = () => inner.abort();
  if (signal) {
    if (signal.aborted) inner.abort();
    else signal.addEventListener('abort', onOuter, { once: true });
  }
  const sig = inner.signal;

  // ---- phase 2: my following + followers (in parallel)
  let pf = 0, pv = 0, fCount = 0, gCount = 0;
  const p2 = () => emit(2, 10 + Math.min(40, (pf + pv) * 0.35), 's2', { pf, pv, f: fCount, g: gCount });
  emit(2, 11, 's2', { pf: 0, pv: 0, f: 0, g: 0 });
  const followingP = fetchList(myId, 'following', { maxPages: 250, signal: sig, onPage: (p, n) => { pf = p; fCount = n; p2(); } });
  const followersP = fetchList(myId, 'followers', { maxPages: 250, signal: sig, onPage: (p, n) => { pv = p; gCount = n; p2(); } });
  const settled = await Promise.allSettled([followingP, followersP]);
  if (signal && signal.aborted) throw new CancelledError();
  if (settled[0].status === 'rejected') {
    const e = settled[0].reason;
    inner.abort();
    if (e instanceof CancelledError) throw e;
    throw e;
  }
  const followingRes = settled[0].value;
  let followersRes;
  if (settled[1].status === 'fulfilled') {
    followersRes = settled[1].value;
    if (followersRes.partial) partialErrors += followersRes.partial;
  } else {
    if (settled[1].reason instanceof CancelledError) throw settled[1].reason;
    partialErrors++;
    followersRes = { users: [], pages: 0, partial: 1 };
  }
  if (followingRes.partial) partialErrors += followingRes.partial;
  pf = followingRes.pages; fCount = followingRes.users.length;
  pv = followersRes.pages; gCount = followersRes.users.length;
  emit(2, 50, 's2', { pf, pv, f: fCount, g: gCount });

  // excluded sets
  const excludedIds = new Set(followingRes.users.map((u) => String(u.id)));
  const excludedHandles = new Set(followingRes.users.map((u) => String(u.screen_name || '').toLowerCase()).filter(Boolean));
  excludedIds.add(myId); excludedHandles.add(myHandle.toLowerCase());
  const followerIds = new Set(followersRes.users.map((u) => String(u.id)));
  const followerHandles = new Set(followersRes.users.map((u) => String(u.screen_name || '').toLowerCase()).filter(Boolean));

  // ---- hubs
  const hubs = followingRes.users.filter((u) => u && u.id &&
    u.verification && u.verification.verified && !u.protected &&
    zhOk(u) &&
    RE.MUTUAL_KW.test((u.name || '') + ' ' + (u.description || '')) &&
    (u.following || 0) >= 500
  ).sort((a, b) => (b.following || 0) - (a.following || 0));
  if (!hubs.length) {
    inner.abort();
    throw Object.assign(new Error('no hubs'), { kind: 'nohubs' });
  }
  const plan = planFor(target, hubs.length);
  const chosenHubs = hubs.slice(0, plan.hubCount);
  const totalPages = chosenHubs.length * plan.pagesPerHub;
  let pagesDone = 0, rawCollected = 0;

  // ---- phase 3: hub followings
  emit(3, 53, 's3', { hubs: chosenHubs.length, pages: 0, total: totalPages, raw: 0 });
  const hubSettled = await Promise.allSettled(chosenHubs.map((h) => fetchList(String(h.id), 'following', {
    maxPages: plan.pagesPerHub, signal: sig,
    onPage: (p, n, add) => {
      pagesDone++; rawCollected += add || 0;
      emit(3, 53 + Math.min(29, totalPages ? (pagesDone / totalPages) * 29 : 0), 's3',
        { hubs: chosenHubs.length, pages: pagesDone, total: totalPages, raw: rawCollected });
    }
  })));
  if (signal && signal.aborted) throw new CancelledError();
  const pool = new Map();
  hubSettled.forEach((s, idx) => {
    if (s.status === 'fulfilled') {
      if (s.value.partial) partialErrors += s.value.partial;
      for (const u of s.value.users) if (u && u.id) pool.set(String(u.id), u);
    } else {
      if (s.reason instanceof CancelledError) return;
      partialErrors++;
    }
  });
  // followers (already follow me) are prime follow-back candidates
  for (const u of followersRes.users) if (u && u.id && !pool.has(String(u.id))) pool.set(String(u.id), u);
  if (!pool.size) {
    inner.abort();
    throw Object.assign(new Error('no pool'), { kind: 'network' });
  }

  // ---- phase 4: filter + score
  emit(4, 84, 's4', { pool: pool.size, ok: 0, n: target });
  await sleep(30);
  const cands = [];
  for (const u of pool.values()) {
    if (excludedIds.has(String(u.id))) continue;
    if (excludedHandles.has(String(u.screen_name || '').toLowerCase())) continue;
    const c = buildCandidate(u, followerIds, followerHandles);
    if (c) cands.push(c);
  }
  cands.sort((a, b) => (b.score - a.score) || (b.followers - a.followers));
  const seen = new Set();
  const sel = [];
  for (const c of cands) {
    const k = c.screen_name.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    sel.push(c);
    if (sel.length >= target) break;
  }
  emit(4, 92, 's4', { pool: pool.size, ok: cands.length, n: sel.length });
  await sleep(30);

  // ---- phase 5: HTML + CSV
  emit(5, 96, 's5', {});
  const tpl = await loadTemplates();
  const snapshot = new Date().toISOString().slice(0, 10);
  const meta = { meHandle: myHandle, meName: profile.name || myHandle, meAvatar: profile.avatar_url || '', snapshot, poolSize: pool.size, eligible: cands.length };
  const html = buildDashboardHTML(sel, meta, tpl);
  const csv = buildCSV(sel);
  emit(5, 100, 's5', {});
  if (signal) signal.removeEventListener('abort', onOuter);

  return {
    profile, sel, html, csv, meta,
    stats: { kw: sel.filter((c) => c.kw_mutual).length, fr: sel.filter((c) => c.kw_friend).length, myf: sel.filter((c) => c.already_follows_me).length },
    poolSize: pool.size, eligible: cands.length, partialErrors, target, requestedHandle: handle
  };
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
  urls: [],
  usage: 0,
  localUsage: 0
};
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
  const langLabel = $('#langLabel'); if (langLabel) langLabel.textContent = T.langName;
  const langBtn = $('#langBtn'); if (langBtn) langBtn.setAttribute('aria-label', T.langAria);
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
  if (app.result) refreshResultTexts();
}

function setUsage(n) {
  app.usage = Number(n) || 0;
  const el = $('#useCount'); if (el) el.textContent = fmt(app.usage);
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
  if (err.kind === 'notfound' || err.status === 404) return T.errorProfile.replace('{h}', handle);
  if (err.kind === 'ratelimit' || err.status === 429) return T.errorRate;
  if (err.kind === 'network') return T.errorNetwork;
  return T.errorGeneric.replace('{msg}', err.message || String(err));
}

function renderMetricNumbers(res) {
  const sel = res.sel;
  const vals = [
    sel.length,
    sel.filter((c) => c.kw_mutual).length,
    sel.filter((c) => c.kw_friend).length,
    sel.filter((c) => c.already_follows_me).length,
    sel.filter((c) => c.ratio >= 0.8 && c.ratio <= 1.25).length,
    median(sel.map((c) => c.followers || 0))
  ];
  const ids = ['#mTotal', '#mKw', '#mFriend', '#mMyf', '#mNear', '#mMed'];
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
    const tags = (c.tag_text || '').split('；').filter(Boolean).slice(0, 2).map((t) => '<span class="' + tagCls(t) + '">' + esc(t) + '</span>').join('');
    return '<li class="pv-row" style="--i:' + idx + '">' +
      '<span class="pv-rank">' + String(idx + 1).padStart(2, '0') + '</span>' +
      '<span class="pv-name" title="' + esc(c.name) + '">' + esc(c.name) + '</span>' +
      '<span class="pv-handle"><a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">@' + esc(c.screen_name) + '</a></span>' +
      '<span class="pv-ratio">' + c.ratio.toFixed(3) + '</span>' +
      '<span class="pv-score ' + scoreCls(c.score) + '">' + c.score + '</span>' +
      '<span class="pv-tags">' + tags + '</span></li>';
  }).join('');
}

function refreshResultTexts() {
  const res = app.result; if (!res) return;
  const n = res.sel.length;
  const titleEl = $('#resTitle'); if (titleEl) titleEl.innerHTML = T.resultTitle.replace('{n}', '<b>' + fmt(n) + '</b>');
  const subEl = $('#resSub'); if (subEl) subEl.textContent = T.resultSub;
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
  app.result = null;
  const rc = $('#resultCard'); if (rc) rc.hidden = true;
  const pv = $('#pvList'); if (pv) pv.innerHTML = '';
  const warn = $('#resWarn'); if (warn) { warn.hidden = true; warn.textContent = ''; }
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

async function startRun() {
  if (app.running) return;
  const raw = $('#handleInput').value.trim();
  const handle = parseHandle(raw);
  const target = parseInt($('#countInput').value, 10);
  if (!raw) { showFormError(T.errorEmpty); shakeFinder(); return; }
  if (!handle) { showFormError(T.errorBadHandle); shakeFinder(); return; }
  if (!Number.isInteger(target) || target < 1 || target > 20000) { showFormError(T.errorCount); shakeFinder(); return; }
  hideFormError();

  app.running = true;
  app.controller = new AbortController();
  app.lastStatus = null;
  clearResultUI();
  const runBtn = $('#runBtn'); const ctaTxt = $('.cta-txt', runBtn);
  runBtn.disabled = true; runBtn.classList.add('busy'); ctaTxt.textContent = T.running;
  const pc = $('#progressCard'); pc.hidden = false; pc.style.animation = 'none'; void pc.offsetWidth; pc.style.animation = '';
  $$('#phases .phase').forEach((el) => { el.classList.remove('done', 'active'); const d = el.querySelector('.ph-dot'); if (d) d.textContent = d.dataset.num || el.dataset.phase; });
  applyProgress({ phase: 1, pct: 2, statusKey: 's1', vars: { h: handle } });
  scrollIntoViewSoft(pc);

  try {
    const res = await runPipeline({
      handle, target, signal: app.controller.signal,
      onUpdate: (u) => {
        applyProgress(u);
      }
    });
    applyProgress({ phase: 6, pct: 100, statusKey: 's5', vars: {} });
    renderResult(res);
  } catch (err) {
    if (err instanceof CancelledError) {
      hideProgress();
      showToast(T.cancelled);
    } else {
      hideProgress();
      showFormError(errorText(err, handle));
      scrollIntoViewSoft($('#formError'));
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
    v = Math.max(1, Math.min(20000, Math.round(Number(v) || 100)));
    countInput.value = String(v);
    if (v !== prev) {
      countInput.classList.remove('pop'); void countInput.offsetWidth; countInput.classList.add('pop');
      setTimeout(() => countInput.classList.remove('pop'), 340);
    }
    syncPresets();
  }
  syncPresets();
  countInput.addEventListener('input', syncPresets);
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

/* live handle preview: as soon as the user types a handle, swap the X tile for their avatar */
function initAvatarPreview() {
  const input = $('#handleInput'), ico = $('#handleIco'), img = $('#handleAvatar');
  if (!input || !ico || !img) return;
  const cache = new Map();
  let timer = null, seq = 0;

  async function lookup(handle) {
    const tries = [handle];
    if (handle.toLowerCase() !== handle) tries.push(handle.toLowerCase());
    for (const h of tries) {
      try {
        const d = await apiGet('/2/profile/' + encodeURIComponent(h), { retries: 2, timeout: 10000 });
        if (d && d.user) return d.user;
      } catch (e) { /* try next variant */ }
    }
    return null;
  }
  function resetIcon() {
    ico.classList.remove('loading', 'has-avatar');
    img.hidden = true; img.removeAttribute('src');
  }
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const raw = input.value.trim();
    const handle = parseHandle(raw);
    const my = ++seq;
    if (!handle) { resetIcon(); return; }
    ico.classList.add('loading');
    ico.classList.remove('has-avatar');
    img.hidden = true;
    timer = setTimeout(() => {
      if (my !== seq) return;
      const failFinal = () => { if (my === seq) { ico.classList.remove('loading', 'has-avatar'); img.hidden = true; } };
      const fallbackFx = () => {
        if (my !== seq) return;
        const cached = cache.get(handle.toLowerCase());
        if (cached === null) { failFinal(); return; }
        const loadFx = (u) => {
          if (my !== seq) return;
          if (u && u.avatar_url) {
            img.onload = () => { if (my === seq) { img.hidden = false; ico.classList.add('has-avatar'); ico.classList.remove('loading'); } };
            img.onerror = failFinal;
            img.src = String(u.avatar_url).replace('_normal.', '_200x200.');
          } else failFinal();
        };
        if (cached && cached.avatar_url) { loadFx(cached); return; }
        lookup(handle).then((u) => { cache.set(handle.toLowerCase(), u || null); loadFx(u); });
      };
      // primary: unavatar (fast, cached by its CDN) — fallback: FxTwitter public profile avatar
      img.onload = () => { if (my === seq) { img.hidden = false; ico.classList.add('has-avatar'); ico.classList.remove('loading'); } };
      img.onerror = fallbackFx;
      img.src = 'https://unavatar.io/x/' + encodeURIComponent(handle) + '?fallback=false';
    }, 360);
  });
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
  const els = $$('.how-head, .how-row, .trust-card');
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
initAvatarPreview();
initPointerFeel();
initScrollReveal();
initScrollBar();
loadUsage();
})();
