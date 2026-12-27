(function () {
  var I = window.FBH_DASH_I18N || {};
  var P = I.pager || {};
  function tx(k, fallback) { return (P[k] != null ? P[k] : fallback); }
  function fill(s, map) { for (var k in map) s = s.split('{' + k + '}').join(map[k]); return s; }
  var tb = document.getElementById('tb');
  var all = Array.prototype.slice.call(tb.querySelectorAll('tr.row'));
  var st = { q: '', chip: 'all', sort: 'score', page: 1, size: 100 };
  var elQ = document.getElementById('q'), elCount = document.getElementById('count'),
      elPager = document.getElementById('pager'), elSort = document.getElementById('sort'),
      elSize = document.getElementById('size'), elBar = document.getElementById('bar');
  var wrap = document.querySelector('.tablewrap');
  var cur = [], pageRows = [];

  function setBarH() {
    if (elBar) document.documentElement.style.setProperty('--barh', (elBar.offsetHeight + 2) + 'px');
  }
  window.addEventListener('resize', setBarH); setBarH();

  function match(r) {
    var d = r.dataset;
    if (st.chip === 'kw' && d.kw !== '1') return false;
    if (st.chip === 'fr' && d.fr !== '1') return false;
    if (st.chip === 'high' && parseFloat(d.sc) < 60) return false;
    if (st.chip === 'near' && !(parseFloat(d.r) >= 0.8 && parseFloat(d.r) <= 1.25)) return false;
    if (st.q && d.s.indexOf(st.q) === -1) return false;
    return true;
  }
  var cmp = {
    score: function (a, b) { return b.dataset.sc - a.dataset.sc || a.dataset.i - b.dataset.i; },
    f: function (a, b) { return b.dataset.f - a.dataset.f; },
    r: function (a, b) { return Math.abs(Math.log(a.dataset.r)) - Math.abs(Math.log(b.dataset.r)); },
    st: function (a, b) { return b.dataset.st - a.dataset.st; },
    lk: function (a, b) { return b.dataset.lk - a.dataset.lk; },
    j: function (a, b) { return b.dataset.j.localeCompare(a.dataset.j); },
    i: function (a, b) { return a.dataset.i - b.dataset.i; }
  };

  function render() {
    setBarH(); wrap.scrollTop = 0;
    cur = all.filter(match).sort(cmp[st.sort] || cmp.score);
    // the pinned creator stays first ONLY in the default follow-back-score view;
    // every other sort shows the true order of all rows (including the creator row)
    if (st.sort === 'score') {
      var pinRows = cur.filter(function (r) { return r.dataset.pin === '1'; });
      if (pinRows.length) cur = pinRows.concat(cur.filter(function (r) { return r.dataset.pin !== '1'; }));
    }
    document.documentElement.classList.toggle('sort-score', st.sort === 'score');
    var total = cur.length, pages = Math.max(1, Math.ceil(total / st.size));
    if (st.page > pages) st.page = pages;
    if (st.page < 1) st.page = 1;
    var start = (st.page - 1) * st.size;
    pageRows = cur.slice(start, start + st.size);
    all.forEach(function (r) { r.style.display = 'none'; });
    tb.innerHTML = '';
    var headCells = document.querySelectorAll('#tbl thead th');
    pageRows.forEach(function (r) {
      Array.prototype.forEach.call(r.children, function (td, idx) {
        var th = headCells[idx]; if (!th) return;
        var lab = th.querySelector('.th-zh') || th;
        td.setAttribute('data-label', (lab.textContent || '').trim());
      });
      r.style.display = ''; tb.appendChild(r);
    });
    elCount.textContent = total
      ? fill(tx('pageInfo', '第 {a}–{b} 条 · 共 {t} 条 · 第 {p} / {pg} 页'), {
          a: start + 1, b: start + pageRows.length, t: total.toLocaleString(), p: st.page, pg: pages
        })
      : tx('noMatch', '没有匹配的账号');
    var html = '', p = st.page;
    html += '<button data-p="1"' + (p === 1 ? ' disabled' : '') + '>' + tx('first', '« 首页') + '</button>';
    html += '<button data-p="' + (p - 1) + '"' + (p === 1 ? ' disabled' : '') + '>' + tx('prev', '‹ 上一页') + '</button>';
    var nums = [];
    for (var k = 2; k <= pages - 1; k++) {
      if (Math.abs(k - p) <= 2) nums.push(k);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    [1].concat(nums, pages > 1 ? [pages] : []).forEach(function (n) {
      if (n === '…') html += '<span class="dots">…</span>';
      else html += '<button data-p="' + n + '"' + (n === p ? ' class="on"' : '') + '>' + n + '</button>';
    });
    html += '<button data-p="' + (p + 1) + '"' + (p === pages ? ' disabled' : '') + '>' + tx('next', '下一页 ›') + '</button>';
    html += '<button data-p="' + pages + '"' + (p === pages ? ' disabled' : '') + '>' + tx('last', '末页 »') + '</button>';
    html += '<span class="jump">' + tx('jumpPrefix', '跳到') + ' <input id="jump" type="number" min="1" max="' + pages + '" value="' + p + '"> ' + tx('jumpSuffix', '页') + '</span>';
    elPager.innerHTML = html;
    var jump = document.getElementById('jump');
    if (jump) jump.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { st.page = Math.min(pages, Math.max(1, parseInt(jump.value) || 1)); render(); }
    });
  }

  elPager.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]');
    if (!b || b.disabled) return;
    st.page = parseInt(b.dataset.p); render();
  });

  var timer = null;
  elQ.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { st.q = elQ.value.trim().toLowerCase(); st.page = 1; render(); }, 120);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== elQ) { e.preventDefault(); elQ.focus(); }
    if (e.key === 'Escape' && document.activeElement === elQ) { elQ.value = ''; st.q = ''; st.page = 1; render(); elQ.blur(); }
  });
  document.getElementById('chips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    Array.prototype.forEach.call(this.querySelectorAll('.chip'), function (c) { c.classList.remove('on'); });
    b.classList.add('on'); st.chip = b.dataset.chip; st.page = 1; render();
  });
  elSort.addEventListener('change', function () { st.sort = elSort.value; st.page = 1; render(); });
  elSize.addEventListener('change', function () { st.size = parseInt(elSize.value); st.page = 1; render(); });

  tb.addEventListener('click', function (e) {
    if (e.target.closest('a, button, input, select')) return;
    if (window.getSelection && window.getSelection().toString()) return;
    var tr = e.target.closest('tr.row'); if (!tr) return;
    window.open(tr.dataset.url, '_blank', 'noopener');
  });

  function openOne(url) {
    if (!url) return false;
    try { var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) {} return true; } } catch (e) {}
    // popup blocked: synchronous target=_blank anchor (still counts as the same click gesture)
    try {
      var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 0);
    } catch (e) {}
    return false;
  }
  function openBatch(rows) {
    if (!rows || !rows.length) { toast(fill(tx('opened', '已请求打开 {n} 个标签页；若只开了 1 个，请允许本页弹出窗口'), { n: 0 })); return; }
    var n = 0;
    // must stay synchronous inside the click handler: setTimeout breaks the user gesture and browsers block all later popups
    rows.forEach(function (r) {
      var url = r.dataset.url || (r.querySelector('a.openbtn') ? r.querySelector('a.openbtn').href : '');
      if (url) { openOne(url); n++; }
    });
    toast(fill(tx('opened', '已请求打开 {n} 个标签页；若只开了 1 个，请允许本页弹出窗口'), { n: n }));
  }
  document.getElementById('open10').addEventListener('click', function () { openBatch(cur.slice(0, 10)); });
  document.getElementById('openall').addEventListener('click', function () { openBatch(pageRows); });
  var rangeFrom = document.getElementById('rangeFrom'), rangeTo = document.getElementById('rangeTo'), openRangeBtn = document.getElementById('openRange');
  if (openRangeBtn && rangeFrom && rangeTo) {
    openRangeBtn.addEventListener('click', function () {
      var total = cur.length;
      var a = parseInt(rangeFrom.value, 10), b = parseInt(rangeTo.value, 10);
      if (!isFinite(a) || !isFinite(b) || a < 1 || b < a || b > total) {
        toast(fill(tx('rangeErr', '请输入有效区间（1–{max}，起始 ≤ 结束）'), { max: total })); return;
      }
      openBatch(cur.slice(a - 1, b));
    });
    [rangeFrom, rangeTo].forEach(function (el) {
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); openRangeBtn.click(); } });
    });
  }

  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  document.getElementById('copyh').addEventListener('click', function () {
    var txt = cur.map(function (r) { return r.dataset.sn; }).join('\n');
    function done() { toast(fill(tx('copied', '已复制当前筛选结果 {n} 个 Handle'), { n: cur.length })); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt, done); });
    else fallback(txt, done);
  });
  function fallback(txt, done) {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast(tx('copyFail', '复制失败，请手动选择')); }
    document.body.removeChild(ta);
  }

  // author cards (profile card + floating follow card): open the profile AND send the follow intent in one click
  function authorCardClick(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    if (window.getSelection && String(window.getSelection()).length) return;
    var card = e.currentTarget;
    var handleEl = document.querySelector('.follow-card .fc-handle');
    var author = handleEl ? handleEl.textContent.replace(/^@+/, '').trim() : '';
    var a = card.tagName === 'A' ? card : card.querySelector('a[href*="x.com"]');
    var profile = (a && a.href) || (author ? 'https://x.com/' + encodeURIComponent(author) : '');
    if (!author || !profile) return;
    e.preventDefault();
    var followUrl = 'https://x.com/intent/follow?screen_name=' + encodeURIComponent(author) +
      '&original_referer=' + encodeURIComponent(location.href) +
      '&ref_src=' + encodeURIComponent('twsrc^tfw|twcamp^buttonembed|twterm^follow|twgr^' + author);
    var wFollow = null, wProfile = null;
    // X's official follow web intent is designed for a ~550×420 child window
    var w = Math.max(520, Math.min(600, window.innerWidth - 80));
    var left = Math.round((window.screenX || 0) + Math.max(0, (window.innerWidth - w) / 2));
    var top = Math.round((window.screenY || 0) + 90);
    try { wFollow = window.open(followUrl, 'fbh_follow', 'popup=yes,width=' + w + ',height=420,left=' + left + ',top=' + top); if (wFollow) wFollow.opener = null; } catch (err) {}
    try { wProfile = window.open(profile, '_blank'); if (wProfile) wProfile.opener = null; } catch (err) {}
    // always open in NEW windows/tabs; never navigate the dashboard itself away
    function spawnNew(url) {
      try {
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.style.display = 'none'; document.body.appendChild(a); a.click();
        setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 0);
      } catch (err) {}
    }
    if (!wFollow) spawnNew(followUrl);
    if (!wProfile) spawnNew(profile);
    toast(fill(tx('followToast', '正在打开 @{me} 的主页，并同时提交关注请求…'), { me: author }));
  }
  Array.prototype.forEach.call(document.querySelectorAll('.profile-card, .follow-card'), function (card) {
    card.addEventListener('click', authorCardClick);
  });

  render();
})();
