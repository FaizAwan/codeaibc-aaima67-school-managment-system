// App shell: grouped sidebar, header with DYNAMIC button, global search, user menu.
// Requires data.js, module-registry.js and ui.js to load first.
(function () {
  'use strict';
  var U = window.CamporaUI, D = window.CamporaData, R = window.CamporaRegistry;

  var session = D.getSession();
  if (!session) { window.location.replace('login.html'); return; }

  var page = (location.pathname.split('/').pop() || 'dashboard.html');
  var role = session.role;

  // Which modules each role may see.
  var roleModules = {
    Administrator: null, // all
    Teacher: ['students', 'classes', 'subjects', 'timetable', 'studentAttendance', 'staffAttendance', 'homework', 'exams', 'marks', 'library', 'events', 'notifications'],
    Student: ['exams', 'marks', 'homework', 'timetable', 'events', 'notifications'],
    Parent: ['students', 'exams', 'marks', 'feeChallans', 'feePayments', 'events', 'notifications']
  };

  function svg(paths) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + paths + '</svg>';
  }

  function visibleNav() {
    var allowed = roleModules[role];
    var mods = R.all.filter(function (m) { return !allowed || allowed.indexOf(m.key) >= 0; });
    var groups = [];
    mods.forEach(function (m) {
      var g = groups.find(function (x) { return x.name === m.group; });
      if (!g) { g = { name: m.group, items: [] }; groups.push(g); }
      g.items.push(m);
    });
    return groups;
  }

  function buildShell() {
    var main = document.querySelector('main.app-main');
    if (!main) return;

    var sidebar = document.createElement('aside');
    sidebar.className = 'sidebar';
    sidebar.id = 'sidebar';
    sidebar.setAttribute('aria-label', 'Main navigation');
    var navHtml = '<li><a href="dashboard.html"' + (page === 'dashboard.html' ? ' aria-current="page"' : '') + '>' + svg('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>') + '<span>Dashboard</span></a></li>';
    visibleNav().forEach(function (g) {
      navHtml += '<li class="side-group">' + U.esc(g.name) + '</li>';
      g.items.forEach(function (m) {
        var href = 'module.html?m=' + encodeURIComponent(m.key);
        var active = page === 'module.html' && new URLSearchParams(location.search).get('m') === m.key;
        navHtml += '<li><a href="' + href + '"' + (active ? ' aria-current="page"' : '') + '><span>' + U.esc(m.name) + '</span></a></li>';
      });
    });
    if (role === 'Administrator') {
      navHtml += '<li class="side-group">Platform</li><li><a href="superadmin.html"' + (page === 'superadmin.html' ? ' aria-current="page"' : '') + '><span>Super admin panel</span></a></li>';
    }
    sidebar.innerHTML = '<a class="brand" href="dashboard.html"><span class="brand-mark" aria-hidden="true">C</span><span class="brand-name">Campora</span></a>' +
      '<nav aria-label="Modules"><ul class="side-links">' + navHtml + '</ul></nav>';

    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.hidden = true;

    var header = document.createElement('header');
    header.className = 'app-header';
    header.innerHTML =
      '<button class="icon-btn menu-btn" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">' +
        svg('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>') + '</button>' +
      '<div class="global-search" role="search">' +
        '<label class="sr-only" for="global-search">Search students and teachers</label>' +
        '<input id="global-search" class="input" type="search" placeholder="Search students or teachers" autocomplete="off" aria-controls="global-results" aria-expanded="false">' +
        '<div id="global-results" class="search-results" role="listbox" hidden></div></div>' +
      '<div class="header-actions">' +
        '<a class="btn btn-accent btn-sm" href="dynamic.html">Do you want to make this DYNAMIC?</a>' +
        '<button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle dark theme" aria-pressed="false">' +
          svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') + '</button>' +
        '<div class="user-menu"><button type="button" class="user-btn" aria-haspopup="true" aria-expanded="false" aria-controls="user-dropdown">' +
          '<span class="avatar" aria-hidden="true">' + U.esc(session.name.charAt(0)) + '</span><span class="user-name">' + U.esc(session.name) + '</span></button>' +
          '<div id="user-dropdown" class="dropdown" hidden>' +
            '<div class="dropdown-meta">' + U.esc(session.role) + ' (demo)</div>' +
            '<a href="module.html?m=settings">Settings</a>' +
            '<a href="module.html?m=audit">Audit log</a>' +
            '<button type="button" data-logout>Log out</button></div></div></div>';

    var crumbs = document.getElementById('breadcrumbs');
    var wrap = document.createElement('div');
    wrap.className = 'app-body';
    main.parentNode.insertBefore(wrap, main);
    wrap.appendChild(sidebar);
    wrap.appendChild(scrim);
    var content = document.createElement('div');
    content.className = 'app-content';
    content.appendChild(header);
    content.appendChild(main);
    wrap.appendChild(content);
    if (crumbs) main.insertBefore(crumbs, main.firstChild);

    main.id = main.id || 'main';
    var skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#main';
    skip.textContent = 'Skip to content';
    document.body.insertBefore(skip, document.body.firstChild);

    var menuBtn = header.querySelector('.menu-btn');
    function setDrawer(open) {
      sidebar.classList.toggle('is-open', open);
      scrim.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { var first = sidebar.querySelector('a'); if (first) first.focus(); }
    }
    menuBtn.addEventListener('click', function () { setDrawer(!sidebar.classList.contains('is-open')); });
    scrim.addEventListener('click', function () { setDrawer(false); menuBtn.focus(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('is-open')) { setDrawer(false); menuBtn.focus(); }
    });

    var userBtn = header.querySelector('.user-btn');
    var dropdown = header.querySelector('#user-dropdown');
    userBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = dropdown.hidden;
      dropdown.hidden = !open;
      userBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      if (!dropdown.hidden && !e.target.closest('.user-menu')) { dropdown.hidden = true; userBtn.setAttribute('aria-expanded', 'false'); }
    });
    header.querySelector('[data-logout]').addEventListener('click', function () {
      D.clearSession();
      window.location.href = 'login.html';
    });

    var input = header.querySelector('#global-search');
    var results = header.querySelector('#global-results');
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      if (!q) { results.hidden = true; return; }
      var st = D.list('students').filter(function (s) {
        return (s.firstName + ' ' + s.lastName).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 5);
      var te = D.list('teachers').filter(function (t) { return t.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 3);
      var html = st.map(function (s) {
        return '<a role="option" href="module.html?m=students">' + U.esc(s.firstName + ' ' + s.lastName) + ' <span class="muted">Student</span></a>';
      }).join('') + te.map(function (t) {
        return '<a role="option" href="module.html?m=teachers">' + U.esc(t.name) + ' <span class="muted">Teacher</span></a>';
      }).join('');
      results.innerHTML = html || '<div class="search-empty">No matches found</div>';
      results.hidden = false;
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.global-search')) results.hidden = true; });
  }

  window.CamporaLayout = {
    breadcrumb: function (items) {
      var el = document.getElementById('breadcrumbs');
      if (!el) return;
      el.innerHTML = '<ol class="breadcrumbs">' + items.map(function (it, i) {
        var last = i === items.length - 1;
        var inner = last || !it.href ? '<span aria-current="' + (last ? 'page' : 'false') + '">' + U.esc(it.label) + '</span>'
          : '<a href="' + it.href + '">' + U.esc(it.label) + '</a>';
        return '<li>' + inner + '</li>';
      }).join('') + '</ol>';
    },
    session: session
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildShell);
  else buildShell();
})();