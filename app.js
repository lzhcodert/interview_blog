(function () {
  'use strict';

  var posts = (window.INTERVIEW_POSTS || []).slice().sort(function (a, b) {
    return (b.date + ' ' + b.time).localeCompare(a.date + ' ' + a.time);
  });

  var COLORS = {
    'Java': '#007aff',
    '集合': '#d946ef',
    'IO流': '#0f766e',
    '并发': '#ff9500',
    'JVM': '#5e5ce6',
    '数据库': '#1d9e75',
    '缓存': '#af52de',
    '网络': '#00a8a8',
    '操作系统': '#ff375f',
    '算法': '#6e6e73',
    '系统设计': '#c2410c',
    '行为面': '#8e8e93',
    'AI工程': '#1e40af',
    '消息队列': '#7a4b00',
    'Spring': '#1a4d2e',
    'MyBatis': '#342661',
    '微服务': '#900b69'
  };

  var STORE_KEY = 'interview-blog-mastered-v1';
  var THEME_KEY = 'interview-blog-theme';
  var state = {
    query: '',
    category: 'all',
    onlyUnmastered: false,
    mastered: loadMastered()
  };

  var els = {
    search: document.getElementById('search'),
    clear: document.getElementById('clear'),
    chips: document.getElementById('chips'),
    toggle: document.getElementById('unmasteredToggle'),
    count: document.getElementById('count'),
    groups: document.getElementById('groups'),
    empty: document.getElementById('empty'),
    listView: document.getElementById('listView'),
    postView: document.getElementById('postView'),
    filters: document.getElementById('filters'),
    hint: document.getElementById('hint'),
    brand: document.getElementById('brand'),
    themeToggle: document.getElementById('themeToggle')
  };

  function loadMastered() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (e) {
      return new Set();
    }
  }

  function saveMastered() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(Array.from(state.mastered)));
    } catch (e) {
      /* file:// 或隐私模式下不可用，忽略即可 */
    }
  }

  function syncThemeButton() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var label = isDark ? '切换到浅色主题' : '切换到深色主题';
    els.themeToggle.innerHTML = '<svg class="ic"><use href="#' + (isDark ? 'i-sun' : 'i-moon') + '"></use></svg>';
    els.themeToggle.setAttribute('aria-label', label);
    els.themeToggle.title = label;
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeButton();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function colorOf(category) {
    return COLORS[category] || '#8e8e93';
  }

  function shortDate(date) {
    return date.slice(5).replace('-', '.');
  }

  function monthLabel(date) {
    var parts = date.split('-');
    return parts[0] + ' 年 ' + Number(parts[1]) + ' 月';
  }

  function categories() {
    var seen = {};
    var result = [];
    posts.forEach(function (p) {
      if (!seen[p.category]) {
        seen[p.category] = true;
        result.push(p.category);
      }
    });
    return result;
  }

  function renderChips() {
    var html = '<button class="chip' + (state.category === 'all' ? ' active' : '') + '" data-cat="all" type="button">全部</button>';
    categories().forEach(function (cat) {
      html += '<button class="chip' + (state.category === cat ? ' active' : '') + '" data-cat="' + escapeHtml(cat) + '" type="button">' + escapeHtml(cat) + '</button>';
    });
    els.chips.innerHTML = html;
  }

  function filteredPosts() {
    var q = state.query.trim().toLowerCase();
    return posts.filter(function (p) {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.onlyUnmastered && state.mastered.has(p.id)) return false;
      if (!q) return true;
      var haystack = [p.title, p.category, p.summary, p.tags.join(' ')].join(' ').toLowerCase();
      return haystack.indexOf(q) > -1;
    });
  }

  function renderList() {
    var list = filteredPosts();
    var groups = {};
    list.forEach(function (p) {
      var key = monthLabel(p.date);
      (groups[key] || (groups[key] = [])).push(p);
    });

    var html = '';
    Object.keys(groups).forEach(function (month) {
      html += '<section class="group"><h2 class="month">' + escapeHtml(month) + '</h2><div class="list">';
      groups[month].forEach(function (p) {
        var done = state.mastered.has(p.id);
        html += '<div class="entry' + (done ? ' is-mastered' : '') + '" data-id="' + escapeHtml(p.id) + '">';
        html += '<div class="row">';
        html += '<span class="dot" style="background:' + colorOf(p.category) + '"></span>';
        if (p.hot) html += '<span class="badge">高频</span>';
        html += '<span class="title">' + escapeHtml(p.title) + '</span>';
        if (done) html += '<svg class="ic check"><use href="#i-check"></use></svg>';
        html += '<span class="meta">' + shortDate(p.date) + ' · ' + p.read + ' 分钟</span>';
        html += '</div></div>';
      });
      html += '</div></section>';
    });
    els.groups.innerHTML = html;
    els.empty.hidden = list.length !== 0;
    els.count.textContent = list.length + ' 题';
    els.clear.hidden = !state.query;
  }

  function currentPost() {
    var match = location.hash.match(/^#\/post\/(.+)$/);
    if (!match) return null;
    var id = decodeURIComponent(match[1]);
    return posts.filter(function (p) { return p.id === id; })[0] || null;
  }

  function renderPost(post) {
    var index = posts.indexOf(post);
    var prev = posts[index - 1];
    var next = posts[index + 1];
    var done = state.mastered.has(post.id);

    var sectionsHtml = post.sections.map(function (s) {
      return '<div class="section"><h2>' + escapeHtml(s.h) + '</h2>' + s.html + '</div>';
    }).join('');

    var navHtml = '<div class="post-nav">';
    navHtml += prev
      ? '<button type="button" data-id="' + escapeHtml(prev.id) + '">上一篇<strong>' + escapeHtml(prev.title) + '</strong></button>'
      : '<span></span>';
    navHtml += next
      ? '<button type="button" data-id="' + escapeHtml(next.id) + '">下一篇<strong>' + escapeHtml(next.title) + '</strong></button>'
      : '<span></span>';
    navHtml += '</div>';

    els.postView.innerHTML =
      '<div class="post-view">' +
        '<button class="back" id="backBtn" type="button"><svg class="ic"><use href="#i-back"></use></svg>返回列表</button>' +
        '<article class="post-card">' +
          '<div class="post-kicker">' + escapeHtml(post.category) + (post.hot ? ' · 高频' : '') + '</div>' +
          '<h1 class="post-title">' + escapeHtml(post.title) + '</h1>' +
          '<div class="post-meta"><span>' + post.date + '</span><span>约 ' + post.read + ' 分钟</span><span>面试题库</span></div>' +
          '<div class="tags">' + post.tags.map(function (t) { return '<span class="tag">#' + escapeHtml(t) + '</span>'; }).join('') + '</div>' +
          '<p class="summary">' + escapeHtml(post.summary) + '</p>' +
          sectionsHtml +
          '<div class="actions">' +
            '<button class="btn ' + (done ? 'done' : 'primary') + '" id="masterBtn" type="button">' + (done ? '✓ 已掌握 · 点击取消' : '标记为已掌握') + '</button>' +
            '<button class="btn" id="printBtn" type="button">打印 / 存为 PDF</button>' +
          '</div>' +
        '</article>' +
        navHtml +
      '</div>';

    document.title = post.title + ' · 面经库';
  }

  function render() {
    var post = currentPost();
    if (post) {
      els.listView.hidden = true;
      els.filters.hidden = true;
      els.hint.hidden = true;
      els.postView.hidden = false;
      renderPost(post);
      window.scrollTo(0, 0);
    } else {
      els.listView.hidden = false;
      els.filters.hidden = false;
      els.hint.hidden = false;
      els.postView.hidden = true;
      document.title = '面经库 · 面试专用博客';
      renderChips();
      renderList();
    }
  }

  function goHome() {
    if (location.hash && location.hash !== '#/') {
      location.hash = '#/';
    } else {
      render();
    }
  }

  function toggleMastered(id) {
    if (state.mastered.has(id)) state.mastered.delete(id);
    else state.mastered.add(id);
    saveMastered();
  }

  els.search.addEventListener('input', function () {
    state.query = els.search.value;
    if (currentPost()) goHome();
    else { renderList(); }
  });

  els.clear.addEventListener('click', function () {
    els.search.value = '';
    state.query = '';
    renderList();
    els.search.focus();
  });

  els.chips.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    state.category = chip.dataset.cat;
    renderChips();
    renderList();
  });

  els.toggle.addEventListener('click', function () {
    state.onlyUnmastered = !state.onlyUnmastered;
    els.toggle.setAttribute('aria-pressed', String(state.onlyUnmastered));
    renderList();
  });

  els.groups.addEventListener('click', function (e) {
    var entry = e.target.closest('.entry');
    if (!entry) return;
    location.hash = '#/post/' + encodeURIComponent(entry.dataset.id);
  });

  els.postView.addEventListener('click', function (e) {
    if (e.target.closest('#backBtn')) {
      goHome();
      return;
    }
    if (e.target.closest('#masterBtn')) {
      var post = currentPost();
      if (!post) return;
      toggleMastered(post.id);
      var btn = document.getElementById('masterBtn');
      var done = state.mastered.has(post.id);
      btn.className = 'btn ' + (done ? 'done' : 'primary');
      btn.textContent = done ? '✓ 已掌握 · 点击取消' : '标记为已掌握';
      return;
    }
    if (e.target.closest('#printBtn')) {
      window.print();
      return;
    }
    var navBtn = e.target.closest('.post-nav button');
    if (navBtn) location.hash = '#/post/' + encodeURIComponent(navBtn.dataset.id);
  });

  document.addEventListener('keydown', function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA';
    if (!typing && (e.key === 't' || e.key === 'T')) {
      toggleTheme();
    } else if (e.key === '/' && !typing) {
      e.preventDefault();
      els.search.focus();
    } else if (e.key === 'Escape') {
      if (currentPost()) {
        goHome();
      } else if (state.query) {
        els.search.value = '';
        state.query = '';
        renderList();
      }
    }
  });

  els.themeToggle.addEventListener('click', toggleTheme);

  els.brand.addEventListener('click', function () {
    state.query = '';
    els.search.value = '';
    if (!currentPost()) renderList();
  });
  window.addEventListener('hashchange', render);

  syncThemeButton();
  render();
})();
