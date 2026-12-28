/* Shedonist Resource — My Drive: one browser for every file, without copies.
 *
 * Files stay where they were saved (a course's personal files, its Readings & Media, an
 * assignment's evidence, a Sovereignty Ledger entry, or the Drive itself). My Drive shows them through folders:
 *   My Drive › School › Course › Readings & Media / Personal files / Assignment evidence
 * plus your own folders. Moving a file only changes where it is listed, never copies it. */
(function () {
  'use strict';
  var SR = window.SR, V = SR.V, A = SR.acts, UI = SR.UI, esc = SR.esc, icon = SR.icon;
  function D() { return SR.D; }
  var school = SR.school, mod = SR.mod, short = SR.short, ymLabel = SR.ymLabel, save = SR.save, toast = SR.toast;
  var KICON = { image: 'image', pdf: 'file', sheet: 'grid', doc: 'note', deck: 'layers', audio: 'sparkle', video: 'sparkle', other: 'file' };

  /* ---------- the index of every file ---------- */
  var fileItem = SR.fileItem = function (f, kind, m, g) {
    var x = { f: f, kind: kind, m: m || null, g: g || null };
    if (kind === 'sov') {
      x.e = m; x.m = null; x.list = m.files; x.school = m.school || '';
      x.where = 'Sovereignty Ledger · ' + m.title; x.href = '#/ledger/' + m.id;
      return x;
    }
    if (kind === 'drive') {
      x.list = D().drive; x.school = f.school || '';
      var fo = f.folder ? SR.folderById(f.folder) : null;
      x.where = (f.school ? school(f.school).name : 'My Drive') + (fo ? ' › ' + fo.name : '');
      x.href = fo ? '#/drive/f/' + fo.id : (f.school ? '#/drive/s/' + encodeURIComponent(f.school) : '#/drive');
    } else {
      x.school = m.school;
      x.list = kind === 'goal' ? g.files : m[kind];
      var sec = kind === 'goal' ? SR.goalLabel(m, g) : kind === 'media' ? 'Readings & Media' : 'Personal files';
      x.where = short(m.school) + ' · ' + ymLabel(m.month) + ' · ' + sec;
      x.href = kind === 'goal' ? SR.goalHref(m, g) : '#/drive/m/' + m.id + '/' + (kind === 'media' ? 'media' : 'files');
    }
    return x;
  };
  var allFiles = SR.allFiles = function () {
    var out = [];
    D().modules.forEach(function (m) {
      m.files.forEach(function (f) { out.push(fileItem(f, 'files', m)); });
      m.media.forEach(function (f) { out.push(fileItem(f, 'media', m)); });
      m.goals.forEach(function (g) { g.files.forEach(function (f) { out.push(fileItem(f, 'goal', m, g)); }); });
    });
    (D().drive || []).forEach(function (f) { out.push(fileItem(f, 'drive')); });
    (D().sovereignty || []).forEach(function (e) { (e.files || []).forEach(function (f) { out.push(fileItem(f, 'sov', e)); }); });
    return out;
  };
  function byPath(p) { return allFiles().filter(function (x) { return x.f.path === p; })[0]; }
  function touch(x) { if (x.m) x.m.t = Date.now(); if (x.g) x.g.t = Date.now(); if (x.e) x.e.t = Date.now(); x.f.t = Date.now(); }

  /* ---------- showing files ---------- */
  function thumb(x) {
    var k = SR.KIND(x.f);
    return k === 'image' ? '<img data-path="' + esc(x.f.path) + '" alt="" loading="lazy">' : '<span class="ficon k-' + k + '">' + icon(KICON[k]) + '<em>' + esc((x.f.name.split('.').pop() || '').toUpperCase().slice(0, 4)) + '</em></span>';
  }
  var fileView = SR.fileView = function (items, o) {
    o = o || {};
    var filt = UI.dtype ? items.filter(function (x) { return SR.KIND(x.f) === UI.dtype; }) : items;
    if (!filt.length) return '<p class="muted small">No ' + (UI.dtype ? SR.KIND_LABEL[UI.dtype].toLowerCase() + ' ' : '') + 'files here.</p>';
    if (o.view === 'list') {
      return '<div class="flist"><div class="fl-h"><span>Name</span><span>Location</span><span>Type</span><span>Size</span><span>Added</span><span></span></div>' + filt.map(function (x) {
        return '<div class="fl-r"><button class="fl-n" data-act="preview" data-path="' + esc(x.f.path) + '"><span class="fl-t">' + thumb(x) + '</span><span>' + esc(x.f.name) + '</span></button>' +
          '<a class="fl-w" href="' + x.href + '">' + esc(x.where) + '</a><span>' + esc(SR.KIND_LABEL[SR.KIND(x.f)]) + '</span><span>' + esc(SR.fsize(x.f.size)) + '</span><span>' + esc(SR.dateLabel((x.f.added || '').slice(0, 10))) + '</span>' +
          '<span class="fl-a"><button class="iconbtn" data-act="fdownload" data-path="' + esc(x.f.path) + '" title="Download">' + icon('download') + '</button>' + (o.readonly ? '' : '<button class="iconbtn" data-act="fmenu" data-path="' + esc(x.f.path) + '" title="More">' + icon('more') + '</button>') + '</span></div>';
      }).join('') + '</div>';
    }
    return '<div class="fgrid">' + filt.map(function (x) {
      return '<div class="file"><button class="file-p" data-act="preview" data-path="' + esc(x.f.path) + '" title="Open ' + esc(x.f.name) + '">' + thumb(x) + '</button>' +
        '<div class="file-b"><span class="file-n" title="' + esc(x.f.name) + '">' + esc(x.f.name) + '</span><span class="file-m">' + (o.where ? '<a href="' + x.href + '">' + esc(x.where) + '</a>' : esc(SR.KIND_LABEL[SR.KIND(x.f)]) + ' · ' + esc(SR.fsize(x.f.size))) + '</span></div>' +
        (o.readonly ? '<button class="iconbtn file-x" data-act="fdownload" data-path="' + esc(x.f.path) + '" title="Download">' + icon('download') + '</button>' : '<button class="iconbtn file-x" data-act="fmenu" data-path="' + esc(x.f.path) + '" title="More">' + icon('more') + '</button>') + '</div>';
    }).join('') + '</div>';
  };

  /* ---------- the Drive page ---------- */
  function loc(args) {
    var a = args || [], t = a[0] || '';
    if (t === 's') return { t: 's', code: a[1] };
    if (t === 'm') return { t: 'm', id: a[1], sec: a[2] || '' };
    if (t === 'f') return { t: 'f', id: a[1] };
    if (t === 'q') return { t: 'q', q: a.slice(1).join('/') };
    if (t === 'resources' || t === 'evidence' || t === 'recent' || t === 'ledger') return { t: t };
    return { t: 'root' };
  }
  function folderKids(parent) { return (D().folders || []).filter(function (f) { return f.parent === parent; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }); }
  function inFolder(id) { return allFiles().filter(function (x) { return x.f.folder === id; }); }
  function folderCount(id) { var n = inFolder(id).length; folderKids(id).forEach(function (k) { n += folderCount(k.id); }); return n; }
  function uploadCtx(L) {
    if (L.t === 'root') return 'drive:root';
    if (L.t === 's') return 'drive:s:' + L.code;
    if (L.t === 'm') return L.sec === 'media' ? 'media:' + L.id : L.sec === 'evidence' ? '' : 'files:' + L.id;
    if (L.t === 'f') return 'folder:' + L.id;
    return '';
  }
  function folderParent(L) { return L.t === 'root' ? 'root' : L.t === 's' ? 's:' + L.code : (L.t === 'm' && !L.sec) ? 'm:' + L.id : L.t === 'f' ? L.id : ''; }
  function path(L) {
    var p = [['My Drive', '#/drive']];
    if (L.t === 's') p.push([school(L.code).name, '']);
    if (L.t === 'm') { var m = mod(L.id); if (m) { p.push([school(m.school).name, '#/drive/s/' + encodeURIComponent(m.school)]); p.push([ymLabel(m.month) + ' · ' + m.title, L.sec ? '#/drive/m/' + m.id : '']); if (L.sec) p.push([{ media: 'Readings & Media', files: 'Personal files', evidence: 'Assignment evidence' }[L.sec], '']); } }
    if (L.t === 'f') {
      var chain = [], f = SR.folderById(L.id), n = 0;
      while (f && n++ < 30) { chain.unshift(f); f = f.parent.indexOf('fo') === 0 ? SR.folderById(f.parent) : null; }
      var base = SR.folderBase(L.id);
      if (base.indexOf('s:') === 0) p.push([school(base.slice(2)).name, '#/drive/s/' + encodeURIComponent(base.slice(2))]);
      if (base.indexOf('m:') === 0) { var mm = mod(base.slice(2)); if (mm) { p.push([school(mm.school).name, '#/drive/s/' + encodeURIComponent(mm.school)]); p.push([ymLabel(mm.month) + ' · ' + mm.title, '#/drive/m/' + mm.id]); } }
      chain.forEach(function (c, i) { p.push([c.name, i < chain.length - 1 ? '#/drive/f/' + c.id : '']); });
    }
    if (L.t === 'resources') p.push(['Resources', '']);
    if (L.t === 'evidence') p.push(['Assignment evidence', '']);
    if (L.t === 'ledger') p.push(['Ledger evidence', '']);
    if (L.t === 'recent') p.push(['Recent', '']);
    if (L.t === 'q') p.push(['Search', '']);
    return p;
  }
  function folderTile(o) {
    return '<a class="folder" href="' + o.href + '"><span class="fo-i ' + (o.cls || '') + '">' + icon(o.icon || 'folder') + '</span><span class="fo-n"><b>' + esc(o.name) + '</b><small>' + esc(o.meta || '') + '</small></span>' +
      (o.custom ? '<span class="fo-a"><button class="iconbtn" data-act="renfolder" data-id="' + o.custom + '" title="Rename">' + icon('edit') + '</button><button class="iconbtn" data-act="delfolder" data-id="' + o.custom + '" title="Delete folder">' + icon('trash') + '</button></span>' : '') + '</a>';
  }
  function nFiles(n) { return n + ' file' + (n === 1 ? '' : 's'); }

  function body(L) {
    var view = SR.pref('view.drive') || 'grid', all = allFiles(), folders = [], files = [];
    var custom = function (parent) { folderKids(parent).forEach(function (f) { folders.push(folderTile({ href: '#/drive/f/' + f.id, name: f.name, meta: nFiles(folderCount(f.id)), custom: f.id })); }); };
    if (L.t === 'root') {
      custom('root');
      D().schools.forEach(function (s) { var n = all.filter(function (x) { return x.school === s.code; }).length; folders.push(folderTile({ href: '#/drive/s/' + encodeURIComponent(s.code), name: s.name, meta: s.code + ' · ' + nFiles(n), cls: 'school' })); });
      files = all.filter(function (x) { return x.kind === 'drive' && !x.f.school && !x.f.folder; });
    } else if (L.t === 's') {
      custom('s:' + L.code);
      var cur = SR.modAt(L.code, SR.selYM());
      SR.modsOf(L.code).forEach(function (m) {
        var n = all.filter(function (x) { return x.m === m; }).length;
        if (n || m === cur || UI.dAll) folders.push(folderTile({ href: '#/drive/m/' + m.id, name: ymLabel(m.month) + ' · ' + m.title, meta: nFiles(n) + (m === cur ? ' · this month' : ''), icon: 'book' }));
      });
      files = all.filter(function (x) { return x.kind === 'drive' && x.f.school === L.code && !x.f.folder; });
    } else if (L.t === 'm') {
      var m = mod(L.id); if (!m) return SR.empty('Course not found.');
      if (!L.sec) {
        var ev = 0; m.goals.forEach(function (g) { ev += g.files.length; });
        folders.push(folderTile({ href: '#/drive/m/' + m.id + '/media', name: 'Readings & Media', meta: nFiles(m.media.filter(function (f) { return !f.folder; }).length), icon: 'book', cls: 'sys' }));
        folders.push(folderTile({ href: '#/drive/m/' + m.id + '/files', name: 'Personal files', meta: nFiles(m.files.filter(function (f) { return !f.folder; }).length), cls: 'sys' }));
        folders.push(folderTile({ href: '#/drive/m/' + m.id + '/evidence', name: 'Assignment evidence', meta: nFiles(ev), icon: 'task', cls: 'sys' }));
        custom('m:' + m.id);
      } else if (L.sec === 'media') files = m.media.filter(function (f) { return !f.folder; }).map(function (f) { return fileItem(f, 'media', m); });
      else if (L.sec === 'files') files = m.files.filter(function (f) { return !f.folder; }).map(function (f) { return fileItem(f, 'files', m); });
      else m.goals.forEach(function (g) { g.files.forEach(function (f) { files.push(fileItem(f, 'goal', m, g)); }); });
    } else if (L.t === 'f') {
      if (!SR.folderById(L.id)) return SR.empty('This folder no longer exists.');
      custom(L.id); files = inFolder(L.id);
    } else if (L.t === 'resources') files = all.filter(function (x) { return x.kind === 'media'; });
    else if (L.t === 'evidence') files = all.filter(function (x) { return x.kind === 'goal'; });
    else if (L.t === 'ledger') files = all.filter(function (x) { return x.kind === 'sov'; });
    else if (L.t === 'recent') files = all.slice().sort(function (a, b) { return (b.f.added || '') < (a.f.added || '') ? -1 : 1; }).slice(0, 60);
    else if (L.t === 'q') {
      var q = (L.q || '').toLowerCase();
      files = all.filter(function (x) {
        var hay = [x.f.name, x.where, x.school, x.school ? school(x.school).name : '', x.m ? x.m.title : '', SR.KIND_LABEL[SR.KIND(x.f)]].join(' ').toLowerCase();
        return !q || hay.indexOf(q) >= 0;
      });
    }
    var where = L.t === 'resources' || L.t === 'evidence' || L.t === 'recent' || L.t === 'q' || L.t === 'ledger';
    var h = '';
    if (folders.length && !UI.dtype) h += '<div class="folders">' + folders.join('') + '</div>';
    if (L.t === 's') h += '<div class="small muted dnote"><label class="ck inline"><input type="checkbox" data-dall' + (UI.dAll ? ' checked' : '') + '><span></span></label> Show every month, including ones without files</div>';
    if (files.length || !folders.length) h += (folders.length ? '<h3 class="dsec">Files</h3>' : '') + (files.length ? fileView(files, { view: view, where: where }) : SR.empty(L.t === 'q' ? 'No files match “' + esc(L.q) + '”.' : uploadCtx(L) ? 'Nothing here yet. Drop files anywhere in this area, or use Upload.' : 'Nothing here yet.'));
    return h;
  }

  V.drive = function () {
    var args = Array.prototype.slice.call(arguments), L = loc(args), all = allFiles(), view = SR.pref('view.drive') || 'grid', ctx = uploadCtx(L), fp = folderParent(L);
    var p = path(L);
    SR.crumbs(p.map(function (c, i) { return [c[0], i < p.length - 1 ? (c[1] || '#/drive') : '']; }));
    var size = all.reduce(function (a, x) { return a + (+x.f.size || 0); }, 0);
    var h = SR.head({ kicker: nFiles(all.length) + ' · ' + SR.fsize(size) + ' · stored privately in your GitHub repo', title: 'My Drive',
      actions: (fp ? '<button class="btn sm ghost" data-act="newfolder" data-parent="' + esc(fp) + '">' + icon('folderPlus') + '<span>New folder</span></button>' : '') +
        (ctx ? SR.uploadBtn(ctx, 'Upload', { cls: 'sm' }) : '') });
    var nav = function (href, ic, label, on, n) { return '<a class="' + (on ? 'on' : '') + '" href="' + href + '">' + icon(ic) + '<span>' + label + '</span>' + (n != null ? '<em>' + n + '</em>' : '') + '</a>'; };
    var curSchool = L.t === 's' ? L.code : L.t === 'm' && mod(L.id) ? mod(L.id).school : '';
    h += '<div class="drive"><aside class="dnav">' + nav('#/drive', 'drive', 'My Drive', L.t === 'root') + nav('#/drive/resources', 'book', 'Resources', L.t === 'resources', all.filter(function (x) { return x.kind === 'media'; }).length) +
      nav('#/drive/evidence', 'task', 'Assignment evidence', L.t === 'evidence', all.filter(function (x) { return x.kind === 'goal'; }).length) +
      nav('#/drive/ledger', 'ledger', 'Ledger evidence', L.t === 'ledger', all.filter(function (x) { return x.kind === 'sov'; }).length) + nav('#/drive/recent', 'clock', 'Recent', L.t === 'recent') +
      '<div class="dnav-h">Schools</div>' + D().schools.map(function (s) { return nav('#/drive/s/' + encodeURIComponent(s.code), 'folder', esc(s.name), curSchool === s.code, all.filter(function (x) { return x.school === s.code; }).length || ''); }).join('') +
      (folderKids('root').length ? '<div class="dnav-h">My folders</div>' + folderKids('root').map(function (f) { return nav('#/drive/f/' + f.id, 'folder', esc(f.name), L.t === 'f' && L.id === f.id); }).join('') : '') + '</aside>';
    h += '<div class="dmain"><div class="dtools"><label class="sbox wide">' + icon('search') + '<input id="dsearch" type="search" placeholder="Search by file name, school, course or type" value="' + esc(L.t === 'q' ? L.q : '') + '" aria-label="Search files"></label>' +
      '<select class="input sm" data-dtype aria-label="File type"><option value="">All types</option>' + Object.keys(SR.KIND_LABEL).map(function (k) { return '<option value="' + k + '"' + (UI.dtype === k ? ' selected' : '') + '>' + SR.KIND_LABEL[k] + 's</option>'; }).join('') + '</select>' +
      SR.viewToggle('drive', view) + '</div>' +
      '<div class="dbody' + (ctx ? ' droppable' : '') + '"' + (ctx ? ' data-drop="' + esc(ctx) + '"' : '') + ' id="drivebody">' + body(L) + (ctx ? '<div class="drophint">' + icon('upload') + 'Drop to upload here</div>' : '') + '</div></div></div>';
    return h;
  };
  var dTimer;
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'dsearch') return;
    var v = e.target.value;
    clearTimeout(dTimer);
    dTimer = setTimeout(function () {
      history.replaceState(null, '', v.trim() ? '#/drive/q/' + encodeURIComponent(v.trim()) : '#/drive');
      var b = document.getElementById('drivebody'); if (!b) return;
      b.innerHTML = body(loc(v.trim() ? ['q', v.trim()] : []));
      b.removeAttribute('data-drop'); b.classList.remove('droppable');
      SR.crumbs([['My Drive', '#/drive'], [v.trim() ? 'Search' : 'My Drive', '']]); SR.drawShell(); SR.loadImages();
    }, 250);
  });
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-dtype]')) { UI.dtype = t.value; SR.render(true); return true; }
    if (t.matches('[data-dall]')) { UI.dAll = t.checked; SR.render(true); return true; }
  });

  /* ---------- preview ---------- */
  A.preview = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    var k = SR.KIND(x.f);
    SR.modal(esc(x.f.name), '<div class="pv" id="pv"><div class="pv-load">Opening…</div></div>',
      { cls: 'preview', head: '<div class="pv-a"><button class="btn sm ghost" data-act="fdownload" data-path="' + esc(x.f.path) + '">' + icon('download') + '<span>Download</span></button>' +
        '<button class="btn sm ghost" data-act="fopen" data-path="' + esc(x.f.path) + '">' + icon('open') + '<span>New tab</span></button></div>',
        foot: '<span class="muted small">' + esc(SR.KIND_LABEL[k]) + ' · ' + esc(SR.fsize(x.f.size)) + ' · added ' + esc(SR.dateLabel((x.f.added || '').slice(0, 10))) + ' · <a href="' + x.href + '" data-act="closemodal-go" data-href="' + x.href + '">' + esc(x.where) + '</a></span>' });
    Store.fileUrl(x.f.path).then(function (u) {
      var pv = document.getElementById('pv'); if (!pv) return;
      if (k === 'image') pv.innerHTML = '<img src="' + u + '" alt="">';
      else if (k === 'pdf') pv.innerHTML = '<iframe src="' + u + '" title="' + esc(x.f.name) + '"></iframe>';
      else if (k === 'video') pv.innerHTML = '<video src="' + u + '" controls></video>';
      else if (k === 'audio') pv.innerHTML = '<audio src="' + u + '" controls></audio>';
      else if (/\.(txt|md|csv|tsv|json)$/i.test(x.f.name)) fetch(u).then(function (r) { return r.text(); }).then(function (t) { pv.innerHTML = '<pre>' + esc(t.slice(0, 200000)) + '</pre>'; });
      else pv.innerHTML = '<div class="pv-none">' + icon(KICON[k]) + '<p>This kind of file can’t be previewed here.</p><button class="btn sm" data-act="fdownload" data-path="' + esc(x.f.path) + '">Download to open it</button></div>';
    }).catch(function (e) { var pv = document.getElementById('pv'); if (pv) pv.innerHTML = '<div class="pv-none"><p>' + esc(e.message) + '</p></div>'; });
  };
  A['closemodal-go'] = function (b) { SR.closeModal(); location.hash = b.getAttribute('data-href'); };
  A.fdownload = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    toast('Preparing ' + x.f.name + '…');
    Store.fileUrl(x.f.path).then(function (u) { var a = document.createElement('a'); a.href = u; a.download = x.f.name; document.body.appendChild(a); a.click(); a.remove(); }).catch(function (e) { toast(e.message); });
  };
  A.fopen = function (b) {
    var p = b.getAttribute('data-path'), w = window.open('', '_blank');
    Store.fileUrl(p).then(function (u) { if (w) w.location = u; else location.href = u; }).catch(function (e) { if (w) w.close(); toast(e.message); });
  };
  A.openfile = A.preview;

  /* ---------- file menu ---------- */
  A.fmenu = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    closeMenu();
    var locked = x.kind === 'goal' && x.g.done;
    var menu = document.createElement('div'); menu.className = 'menu'; menu.id = 'fmenu';
    var it = function (act, ic, label, extra) { return '<button data-act="' + act + '" data-path="' + esc(x.f.path) + '"' + (extra || '') + '>' + icon(ic) + '<span>' + label + '</span></button>'; };
    menu.innerHTML = it('preview', 'image', 'Preview') + it('fdownload', 'download', 'Download') + it('frename', 'edit', 'Rename') +
      (x.kind !== 'goal' && x.kind !== 'sov' ? it('fmove', 'move', 'Move to…') : '') +
      (x.m ? '<a href="' + (x.kind === 'goal' ? SR.goalHref(x.m, x.g) : SR.modHref(x.m, x.kind === 'media' ? 'readings' : 'files')) + '">' + icon(x.kind === 'goal' ? 'task' : 'book') + '<span>Go to ' + (x.kind === 'goal' ? 'assignment' : 'course') + '</span></a>' : (x.e ? '<a href="' + x.href + '">' + icon('ledger') + '<span>Go to Ledger entry</span></a>' : '')) +
      '<hr>' + (locked ? '<span class="menu-note">Reopen the assignment to remove its evidence</span>' : it('fdelete', 'trash', 'Delete', ' class="danger"'));
    document.body.appendChild(menu);
    var r = b.getBoundingClientRect(), mw = 210;
    menu.style.left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw)) + 'px';
    var top = r.bottom + 4; if (top + menu.offsetHeight > window.innerHeight - 8) top = Math.max(8, r.top - menu.offsetHeight - 4);
    menu.style.top = top + 'px';
  };
  function closeMenu() { var m = document.getElementById('fmenu'); if (m) m.remove(); }
  document.addEventListener('click', function (e) { if (!e.target.closest('#fmenu') && !e.target.closest('[data-act="fmenu"]')) closeMenu(); else if (e.target.closest('#fmenu [data-act], #fmenu a')) setTimeout(closeMenu, 0); }, true);
  window.addEventListener('scroll', closeMenu, { passive: true });

  A.frename = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    SR.modal('Rename file', '<label class="flabel" for="rn">Name</label><input class="input" id="rn" value="' + esc(x.f.name) + '" autofocus>' +
      '<p class="muted small">Only the name you see changes; the stored file stays the same.</p>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="dorename" data-path="' + esc(x.f.path) + '">Rename</button>' });
  };
  A.dorename = function (b) {
    var x = byPath(b.getAttribute('data-path')), v = document.getElementById('rn').value.trim(); if (!x || !v) return;
    x.f.name = v; touch(x); save('Renamed file: ' + v); SR.closeModal(); SR.render(true);
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.target.id === 'rn' || e.target.id === 'fname')) { var btn = document.querySelector('#modal .modal-f .btn:not(.ghost)'); if (btn) btn.click(); } });

  function folderLabel(f) { var parts = [], n = 0, c = f; while (c && n++ < 30) { parts.unshift(c.name); c = c.parent.indexOf('fo') === 0 ? SR.folderById(c.parent) : null; } var base = SR.folderBase(f.id); var pre = base.indexOf('s:') === 0 ? short(base.slice(2)) + ' › ' : base.indexOf('m:') === 0 && mod(base.slice(2)) ? short(mod(base.slice(2)).school) + ' ' + ymLabel(mod(base.slice(2)).month) + ' › ' : ''; return pre + parts.join(' › '); }
  A.fmove = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    var m0 = x.m || SR.modAt(x.school || D().schools[0].code, SR.selYM()) || D().modules[0];
    var body = '<p class="muted small">Moving changes where “' + esc(x.f.name) + '” is listed. Nothing is copied.</p>' +
      '<label class="flabel" for="mv-dest">Move to</label><select class="input" id="mv-dest">' +
      '<option value="mod">A course…</option><optgroup label="My Drive"><option value="root">My Drive (top level)</option>' + D().schools.map(function (s) { return '<option value="s:' + esc(s.code) + '">' + esc(s.name) + ' (school level)</option>'; }).join('') + '</optgroup>' +
      ((D().folders || []).length ? '<optgroup label="My folders">' + D().folders.map(function (f) { return '<option value="f:' + f.id + '">' + esc(folderLabel(f)) + '</option>'; }).join('') + '</optgroup>' : '') + '</select>' +
      '<div class="mv-mod" id="mv-mod"><div class="row gap wrap"><select class="input" id="mv-school">' + D().schools.map(function (s) { return '<option value="' + esc(s.code) + '"' + (s.code === m0.school ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<select class="input" id="mv-month">' + D().months.map(function (mi) { return '<option value="' + mi.month + '"' + (mi.month === m0.month ? ' selected' : '') + '>' + esc(SR.ymLong(mi.month)) + '</option>'; }).join('') + '</select>' +
      '<select class="input" id="mv-sec"><option value="files"' + (x.kind !== 'media' ? ' selected' : '') + '>Personal files</option><option value="media"' + (x.kind === 'media' ? ' selected' : '') + '>Readings &amp; Media</option></select></div></div>';
    SR.modal('Move file', body, { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="domove" data-path="' + esc(x.f.path) + '">Move</button>' });
  };
  SR.changeHandlers.push(function (e) { if (e.target.id === 'mv-dest') { document.getElementById('mv-mod').hidden = e.target.value !== 'mod'; return true; } });
  A.domove = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    var dest = document.getElementById('mv-dest').value, f = x.f, target, label;
    if (dest === 'mod') {
      var m = SR.modAt(document.getElementById('mv-school').value, document.getElementById('mv-month').value); if (!m) return toast('No course that month');
      var sec = document.getElementById('mv-sec').value; target = m[sec]; delete f.folder; delete f.school; m.t = Date.now(); label = m.title;
    } else if (dest === 'root') { target = D().drive; delete f.folder; delete f.school; label = 'My Drive'; }
    else if (dest.indexOf('s:') === 0) { target = D().drive; delete f.folder; f.school = dest.slice(2); label = school(f.school).name; }
    else {
      var fid = dest.slice(2), base = SR.folderBase(fid), fo = SR.folderById(fid);
      if (base.indexOf('m:') === 0) { var mm = mod(base.slice(2)); target = mm.files; delete f.school; mm.t = Date.now(); }
      else { target = D().drive; if (base.indexOf('s:') === 0) f.school = base.slice(2); else delete f.school; }
      f.folder = fid; label = fo.name;
    }
    if (target !== x.list) { var i = x.list.indexOf(f); if (i >= 0) x.list.splice(i, 1); target.push(f); }
    touch(x); save('Moved file: ' + f.name); SR.closeModal(); SR.render(true); toast('Moved to ' + label);
  };
  A.fdelete = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    SR.modal('Delete file?', '<p>Delete <b>' + esc(x.f.name) + '</b> from your private repo? This can’t be undone here, though GitHub keeps earlier versions in the repo’s history.</p>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm danger" data-act="dodelete" data-path="' + esc(x.f.path) + '">Delete</button>' });
  };
  A.dodelete = function (b) {
    var x = byPath(b.getAttribute('data-path')); if (!x) return;
    var i = x.list.indexOf(x.f); if (i >= 0) x.list.splice(i, 1);
    if (x.kind === 'drive') D().removed = (D().removed || []).concat([x.f.id]);
    touch(x); save('Removed file: ' + x.f.name); SR.closeModal(); SR.render(true); toast('Deleted ' + x.f.name);
    Store.deleteFile(x.f.path, x.f.sha).catch(function (e) { toast(e.message); });
  };
  /* kept for older buttons */
  A.delfile = A.fdelete;

  /* ---------- folders ---------- */
  A.newfolder = function (b) {
    SR.modal('New folder', '<label class="flabel" for="fname">Folder name</label><input class="input" id="fname" placeholder="e.g. Health records" autofocus>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="mkfolder" data-parent="' + esc(b.getAttribute('data-parent')) + '">Create</button>' });
  };
  A.mkfolder = function (b) {
    var name = document.getElementById('fname').value.trim(); if (!name) return toast('Name the folder');
    var f = { id: SR.uid('fo'), name: name, parent: b.getAttribute('data-parent') || 'root', t: Date.now() };
    D().folders.push(f); save('New folder: ' + name); SR.closeModal(); location.hash = '#/drive/f/' + f.id;
  };
  A.renfolder = function (b) {
    var f = SR.folderById(b.getAttribute('data-id')); if (!f) return;
    SR.modal('Rename folder', '<label class="flabel" for="fname">Folder name</label><input class="input" id="fname" value="' + esc(f.name) + '" autofocus>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="dorenfolder" data-id="' + f.id + '">Rename</button>' });
  };
  A.dorenfolder = function (b) { var f = SR.folderById(b.getAttribute('data-id')), v = document.getElementById('fname').value.trim(); if (!f || !v) return; f.name = v; f.t = Date.now(); save('Renamed folder'); SR.closeModal(); SR.render(true); };
  A.delfolder = function (b) {
    var f = SR.folderById(b.getAttribute('data-id')); if (!f) return;
    SR.modal('Delete folder?', '<p>Delete the folder <b>' + esc(f.name) + '</b>? Nothing inside is deleted: its ' + nFiles(inFolder(f.id).length) + ' and any folders move up one level.</p>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm danger" data-act="dodelfolder" data-id="' + f.id + '">Delete folder</button>' });
  };
  A.dodelfolder = function (b) {
    var f = SR.folderById(b.getAttribute('data-id')); if (!f) return;
    var up = f.parent.indexOf('fo') === 0 ? f.parent : '';
    inFolder(f.id).forEach(function (x) { if (up) x.f.folder = up; else delete x.f.folder; touch(x); });
    folderKids(f.id).forEach(function (k) { k.parent = f.parent; k.t = Date.now(); });
    D().folders = D().folders.filter(function (x) { return x.id !== f.id; }); D().removed = (D().removed || []).concat([f.id]);
    save('Deleted folder: ' + f.name); SR.closeModal();
    var back = f.parent === 'root' ? '#/drive' : f.parent.indexOf('s:') === 0 ? '#/drive/s/' + encodeURIComponent(f.parent.slice(2)) : f.parent.indexOf('m:') === 0 ? '#/drive/m/' + f.parent.slice(2) : '#/drive/f/' + f.parent;
    if (location.hash === back) SR.render(true); else location.hash = back;
  };
})();
