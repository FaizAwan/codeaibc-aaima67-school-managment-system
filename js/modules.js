// Generic CRUD engine: renders any module from the registry into module.html.
// Search, filters, sorting, pagination, detail view, validated forms,
// delete confirmation, and cancel/reverse for protected money records.
(function () {
  'use strict';
  var D = window.SavoraData, R = window.CamporaRegistry, U = window.CamporaUI;
  var params = new URLSearchParams(location.search);
  var key = params.get('m');
  var def = R.get(key);
  var main = document.querySelector('main.app-main');
  if (!def) { main.innerHTML = '<h1>Module not found</h1><p class="muted"><a href="dashboard.html">Back to dashboard</a></p>'; return; }

  var state = { query: '', filters: {}, sortKey: null, sortDir: 1, page: 1, pageSize: 10 };
  var canWrite = !def.readonly;

  // ---- Page skeleton ----
  main.innerHTML =
    '<div id="breadcrumbs"></div>' +
    '<div class="page-head"><div><h1>' + U.esc(def.name) + '</h1><p id="module-note"></p></div>' +
    '<div class="toolbar-group" id="head-actions"></div></div>' +
    '<div class="toolbar">' +
      '<div class="search"><label class="sr-only" for="mod-search">Search ' + U.esc(def.name) + '</label>' +
      '<input id="mod-search" class="input" type="search" placeholder="Search…" autocomplete="off"></div>' +
      '<div class="toolbar-group" id="mod-filters"></div>' +
      '<div class="toolbar-group">' +
        '<label class="sr-only" for="page-size">Rows per page</label>' +
        '<select id="page-size" class="select"><option>10</option><option>25</option><option>50</option></select>' +
        '<button type="button" class="btn btn-outline" id="btn-print">Print</button>' +
      '</div>' +
    '</div>' +
    '<div class="table-wrap"><table class="table" id="mod-table"><thead></thead><tbody></tbody></table>' +
      '<div class="pagination"><span data-page-info></span><span class="pages" data-pages></span></div></div>';

  document.title = def.name + ' | Savora';
  if (def.note) document.getElementById('module-note').textContent = def.note;
  if (window.SavoraLayout) SavoraLayout.breadcrumb([{ label: 'Dashboard', href: 'dashboard.html' }, { label: def.name }]);

  // ---- Head actions ----
  var head = document.getElementById('head-actions');
  if (canWrite) {
    var newBtn = document.createElement('button');
    newBtn.className = 'btn btn-primary';
    newBtn.type = 'button';
    newBtn.textContent = 'New ' + def.name.replace(/s$/, '').replace(/ &.*/, '');
    newBtn.addEventListener('click', function () { openForm(null); });
    head.appendChild(newBtn);
  }
  if (key === 'settings') {
    var ex = document.createElement('button'); ex.className = 'btn btn-outline'; ex.type = 'button'; ex.textContent = 'Export JSON';
    ex.addEventListener('click', function () {
      var blob = new Blob([D.exportJSON()], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'savora-backup.json'; a.click();
      U.toast('Backup file downloaded.', 'success');
    });
    var im = document.createElement('button'); im.className = 'btn btn-outline'; im.type = 'button'; im.textContent = 'Import JSON';
    im.addEventListener('click', function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json';
      inp.addEventListener('change', function () {
        var f = inp.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          try { D.importJSON(rd.result); U.toast('Data imported.', 'success'); render(); }
          catch (err) { U.toast('Import failed: ' + err.message, 'error'); }
        };
        rd.readAsText(f);
      });
      inp.click();
    });
    var rs = document.createElement('button'); rs.className = 'btn btn-outline'; rs.type = 'button'; rs.textContent = 'Reset demo data';
    rs.addEventListener('click', function () {
      U.confirmDialog('Reset all demo data? Your changes in this browser will be lost.', function () {
        D.resetDemo(); U.toast('Demo data restored.', 'success'); render();
      });
    });
    head.appendChild(ex); head.appendChild(im); head.appendChild(rs);
  }

  document.getElementById('btn-print').addEventListener('click', function () { window.print(); });

  // ---- Filters ----
  (def.filters || []).forEach(function (f) {
    var opts = typeof f.options === 'function' ? f.options() : f.options;
    var wrap = document.createElement('label');
    wrap.className = 'toolbar-group';
    wrap.innerHTML = '<span class="sr-only">' + U.esc(f.label) + '</span>';
    var sel = document.createElement('select');
    sel.className = 'select';
    sel.innerHTML = '<option value="">' + U.esc(f.label) + ': all</option>' +
      opts.map(function (o) { return '<option value="' + U.esc(o.value) + '">' + U.esc(o.label) + '</option>'; }).join('');
    sel.addEventListener('change', function () { state.filters[f.key] = sel.value; state.page = 1; render(); });
    wrap.appendChild(sel);
    document.getElementById('mod-filters').appendChild(wrap);
  });

  document.getElementById('mod-search').addEventListener('input', function (e) {
    state.query = e.target.value; state.page = 1; render();
  });
  document.getElementById('page-size').addEventListener('change', function (e) {
    state.pageSize = parseInt(e.target.value, 10); state.page = 1; render();
  });

  // ---- Data pipeline ----
  function rows() {
    var q = state.query.trim().toLowerCase();
    var out = D.list(key).filter(function (r) {
      if (q) {
        var hay = (def.search || []).map(function (k) { return String(r[k] == null ? '' : r[k]); }).join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      for (var k in state.filters) {
        if (state.filters[k] && String(r[k]) !== state.filters[k]) return false;
      }
      return true;
    });
    if (state.sortKey) {
      var c = def.columns.find(function (x) { return x.key === state.sortKey; });
      out = out.slice().sort(function (a, b) {
        var av = c.get ? c.get(a) : a[c.key], bv = c.get ? c.get(b) : b[c.key];
        if (av < bv) return -1 * state.sortDir;
        if (av > bv) return 1 * state.sortDir;
        return 0;
      });
    }
    return out;
  }

  function render() {
    var all = rows();
    var pages = Math.max(1, Math.ceil(all.length / state.pageSize));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * state.pageSize;
    var slice = all.slice(start, start + state.pageSize);

    var thead = '<tr>' + def.columns.map(function (c) {
      var cls = c.num ? ' class="num"' : '';
      if (!c.sortable) return '<th' + cls + '>' + U.esc(c.label) + '</th>';
      var ind = state.sortKey === c.key ? (state.sortDir === 1 ? ' ↑' : ' ↓') : '';
      var aria = state.sortKey === c.key ? (state.sortDir === 1 ? 'ascending' : 'descending') : 'none';
      return '<th' + cls + ' aria-sort="' + aria + '"><button type="button" class="sort" data-sort="' + U.esc(c.key) + '">' + U.esc(c.label) + ind + '</button></th>';
    }).join('') + '<th><span class="sr-only">Actions</span></th></tr>';

    var tbody = slice.length ? slice.map(function (r) {
      return '<tr class="clickable-row" data-id="' + U.esc(r.id) + '" tabindex="0" role="button" aria-label="Open ' + U.esc(def.name) + ' record">' +
        def.columns.map(function (c) {
          var cls = c.num ? ' class="num"' : '';
          var html = c.fmt ? c.fmt(r) : U.esc(r[c.key]);
          return '<td' + cls + '>' + html + '</td>';
        }).join('') +
        '<td class="table-actions">' + rowActionsHtml(r) + '</td></tr>';
    }).join('') : '<tr><td class="table-empty" colspan="' + (def.columns.length + 1) + '">No records yet.' +
      (canWrite ? ' Use the New button to add the first one.' : '') + '</td></tr>';

    document.querySelector('#mod-table thead').innerHTML = thead;
    document.querySelector('#mod-table tbody').innerHTML = tbody;

    document.querySelector('[data-page-info]').textContent = all.length
      ? 'Showing ' + (start + 1) + '–' + Math.min(start + state.pageSize, all.length) + ' of ' + all.length : 'No results';
    document.querySelector('[data-pages]').innerHTML =
      '<button type="button" class="btn btn-outline btn-sm" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Previous</button> ' +
      '<span style="align-self:center">Page ' + state.page + ' of ' + pages + '</span> ' +
      '<button type="button" class="btn btn-outline btn-sm" data-page="' + (state.page + 1) + '"' + (state.page >= pages ? ' disabled' : '') + '>Next</button>';
  }

  function rowActionsHtml(r) {
    if (def.readonly) return '<span class="muted">Read only</span>';
    var out = '<button type="button" class="btn btn-outline btn-sm" data-view="' + U.esc(r.id) + '">View</button>';
    out += '<button type="button" class="btn btn-outline btn-sm" data-edit="' + U.esc(r.id) + '">Edit</button>';
    if (def.protected) {
      out += '<button type="button" class="btn btn-danger btn-sm" data-cancel="' + U.esc(r.id) + '">' + (def.reverseVerb || 'Cancel') + '</button>';
    } else {
      out += '<button type="button" class="btn btn-danger btn-sm" data-del="' + U.esc(r.id) + '">Delete</button>';
    }
    return out;
  }

  // ---- Events on the table ----
  document.getElementById('mod-table').addEventListener('click', function (e) {
    var t = e.target.closest('button, tr.clickable-row');
    if (!t) return;
    var id = t.getAttribute('data-id') || (t.closest('tr') && t.closest('tr').getAttribute('data-id'));
    if (e.target.closest('[data-view]')) { openDetail(D.get(key, id)); return; }
    if (e.target.closest('[data-edit]')) { openForm(D.get(key, id)); return; }
    if (e.target.closest('[data-del]')) {
      U.confirmDialog('Delete this ' + def.name.toLowerCase() + ' record? This cannot be undone.', function () {
        D.remove(key, id); U.toast('Record deleted.', 'success'); render();
      });
      return;
    }
    if (e.target.closest('[data-cancel]')) { openCancel(id); return; }
    if (t.classList.contains('clickable-row')) openDetail(D.get(key, id));
  });
  document.getElementById('mod-table').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList.contains('clickable-row')) {
      openDetail(D.get(key, e.target.getAttribute('data-id')));
    }
  });
  document.querySelector('#mod-table thead').addEventListener('click', function (e) {
    var s = e.target.closest('[data-sort]');
    if (!s) return;
    var k = s.getAttribute('data-sort');
    if (state.sortKey === k) state.sortDir *= -1; else { state.sortKey = k; state.sortDir = 1; }
    render();
  });
  document.querySelector('.pagination').addEventListener('click', function (e) {
    var p = e.target.closest('[data-page]');
    if (p && !p.disabled) { state.page = parseInt(p.getAttribute('data-page'), 10); render(); }
  });

  // ---- Detail view ----
  function openDetail(r) {
    if (!r) return;
    var body = '<dl class="detail-list">' +
      def.fields.map(function (f) {
        var v = r[f.key];
        if (f.type === 'select' && typeof f.options === 'function') {
          var o = f.options().find(function (x) { return x.value === v; });
          v = o ? o.label : v;
        }
        return '<dt>' + U.esc(f.label) + '</dt><dd>' + U.esc(v == null || v === '' ? '—' : v) + '</dd>';
      }).join('') +
      (def.detail ? def.detail(r) : '') +
      '</dl>';
    var wrap = document.createElement('div');
    wrap.innerHTML = body + '<div class="modal-foot">' +
      '<button type="button" class="btn btn-outline" data-print>Print</button>' +
      (canWrite ? '<button type="button" class="btn btn-outline" data-edit2>Edit</button>' : '') +
      '<button type="button" class="btn btn-primary" data-close>Close</button></div>';
    var m = U.openModal({ title: def.name + ' details', content: wrap });
    wrap.querySelector('[data-print]').addEventListener('click', function () { window.print(); });
    var ed = wrap.querySelector('[data-edit2]');
    if (ed) ed.addEventListener('click', function () { m.close(); openForm(r); });
  }

  // ---- Create / edit form ----
  function openForm(record) {
    var editing = !!record;
    var wrap = document.createElement('form');
    wrap.noValidate = true;
    wrap.innerHTML = def.fields.map(function (f) {
      var v = editing ? (record[f.key] == null ? '' : record[f.key]) : '';
      var opts = typeof f.options === 'function' ? f.options() : (f.options || []);
      var control;
      if (f.type === 'select') {
        control = '<select class="select" name="' + U.esc(f.key) + '" id="f-' + U.esc(f.key) + '">' +
          '<option value="">Select…</option>' +
          opts.map(function (o) { return '<option value="' + U.esc(o.value) + '"' + (String(o.value) === String(v) ? ' selected' : '') + '>' + U.esc(o.label) + '</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'textarea') {
        control = '<textarea class="textarea" name="' + U.esc(f.key) + '" id="f-' + U.esc(f.key) + '">' + U.esc(v) + '</textarea>';
      } else {
        control = '<input class="input" type="' + U.esc(f.type || 'text') + '" name="' + U.esc(f.key) + '" id="f-' + U.esc(f.key) + '" value="' + U.esc(v) + '"' +
          (f.min != null ? ' min="' + f.min + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + '>';
      }
      return '<div class="field"><label for="f-' + U.esc(f.key) + '">' + U.esc(f.label) + (f.required ? ' *' : '') + '</label>' + control +
        '<div class="error-text" id="f-' + U.esc(f.key) + '-error" aria-live="polite"></div></div>';
    }).join('') +
    '<div class="modal-foot"><button type="button" class="btn btn-outline" data-close>Cancel</button>' +
    '<button type="submit" class="btn btn-primary">' + (editing ? 'Save changes' : 'Create') + '</button></div>';

    var m = U.openModal({ title: (editing ? 'Edit ' : 'New ') + def.name, content: wrap });

    wrap.addEventListener('submit', function (e) {
      e.preventDefault();
      var patch = {}, ok = true;
      def.fields.forEach(function (f) {
        var el = wrap.elements[f.key];
        var v = el.value.trim();
        var err = '';
        if (f.required && !v) err = f.label + ' is required.';
        else if (v && f.type === 'email' && !U.isEmail(v)) err = 'Enter a valid email address.';
        else if (v && f.type === 'number' && (isNaN(parseFloat(v)) || parseFloat(v) < (f.min || 0))) err = 'Enter a number of at least ' + (f.min || 0) + '.';
        else if (v && f.type === 'date' && !U.isDate(v)) err = 'Enter a valid date.';
        var errEl = document.getElementById('f-' + f.key + '-error');
        errEl.textContent = err;
        el.setAttribute('aria-invalid', err ? 'true' : 'false');
        if (err) ok = false;
        patch[f.key] = f.type === 'number' ? (v === '' ? 0 : parseFloat(v)) : v;
      });
      if (!ok) { U.toast('Please fix the highlighted fields.', 'error'); return; }
      try {
        if (editing) D.update(key, record.id, patch);
        else D.create(key, patch);
        m.close();
        U.toast(editing ? 'Changes saved.' : 'Record created.', 'success');
        render();
      } catch (err) {
        U.toast('Could not save: ' + err.message, 'error');
      }
    });
  }

  // ---- Cancel / reverse with reason (protected modules only) ----
  function openCancel(id) {
    var verb = def.reverseVerb || 'Cancel';
    var wrap = document.createElement('form');
    wrap.noValidate = true;
    wrap.innerHTML = '<p>' + verb + 'ing keeps the record for the audit trail; it is never erased.</p>' +
      '<div class="field"><label for="cancel-reason">Reason *</label>' +
      '<textarea class="textarea" id="cancel-reason" required></textarea>' +
      '<div class="error-text" id="cancel-reason-error" aria-live="polite"></div></div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-outline" data-close>Keep record</button>' +
      '<button type="submit" class="btn btn-danger">' + verb + '</button></div>';
    var m = U.openModal({ title: verb + ' record', content: wrap });
    wrap.addEventListener('submit', function (e) {
      e.preventDefault();
      var reason = document.getElementById('cancel-reason').value.trim();
      if (!reason) { document.getElementById('cancel-reason-error').textContent = 'A reason is required.'; return; }
      D.cancel(key, id, reason, verb);
      m.close();
      U.toast('Record ' + verb.toLowerCase() + 'ed.', 'success');
      render();
    });
  }

  render();
  if (D.wasRestored()) U.toast('Stored data was damaged, so the demo data was restored.', 'warning');
})();