/* Shedonist Resource — pages and actions (v2: seven modules a month). */
(function () {
  'use strict';

  /* ---------- art: the Femme Vitale cut-outs and illustrations, served from img/ ---------- */
  var ART = {
    lily: { src: 'img/lily.webp', kind: 'cut' }, pale: { src: 'img/pale.webp', kind: 'cut' }, mirror: { src: 'img/mirror.webp', kind: 'cut tall' },
    coins: { src: 'img/coins.webp', kind: 'cut' }, key: { src: 'img/key.webp', kind: 'cut wide' }, cup: { src: 'img/cup.webp', kind: 'cut' },
    glasses: { src: 'img/glasses.webp', kind: 'cut wide' }, moon: { src: 'img/moon.webp', kind: 'cut' }, envelope: { src: 'img/envelope.webp', kind: 'cut wide' },
    pearls: { src: 'img/pearls.webp', kind: 'cut wide' }, figure: { src: 'img/figure.jpg', kind: 'pic' }, hat: { src: 'img/hat.jpg', kind: 'pic' }, two: { src: 'img/two.jpg', kind: 'pic' }
  };
  var U = function (k) { return (ART[k] || ART.lily).src; };
  var PHOTOS = {
    entry: 'lily', home: 'lily', introA: 'figure', sim: 'figure', schools: 'two', modules: 'envelope', plan: 'moon', settings: 'key',
    studio: 'mirror', skincare: 'mirror', meals: 'cup', workouts: 'pale', measure: 'hat'
  };
  var SCHOOL_PHOTOS = { 'SM 101': 'mirror', 'WF 101': 'coins', 'IE 101': 'key', 'HL 101': 'cup', 'IC 101': 'glasses', 'HV 101': 'pale', 'BP 101': 'pearls' };
  var TINT = { mirror: 'blush', coins: 'ink', key: 'butter', cup: 'petal', glasses: 'mist', pale: 'mint', pearls: 'wine', lily: 'blush', moon: 'ink', envelope: 'petal', hat: 'mist', figure: 'mist', two: 'mist' };
  var STUDIO = [
    { key: 'skincare', school: 'BP 101', name: 'Skincare Tracker', cap: 'Day and night routines, every product, and what is expiring.' },
    { key: 'meals', school: 'HV 101', name: 'Meal Planner', cap: 'Recipes, this week’s plan and a grocery list that builds itself.' },
    { key: 'workouts', school: 'HV 101', name: 'Workout Database', cap: 'Exercises by muscle group, with photos and sets.' },
    { key: 'measurements', school: 'HV 101', name: 'Measurements', cap: 'Progress photos with weight and measurements.' }
  ];

  var SR = window.SR = { D: null, UI: { lib: 'all', libYear: '', edit: null }, V: {}, acts: {}, PHOTOS: PHOTOS, ART: ART, U: U, STUDIO: STUDIO };
  var V = SR.V, UI = SR.UI;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var app = document.getElementById('app');
  function D() { return SR.D; }

  /* ---------- helpers ---------- */
  var esc = SR.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  var now = SR.now = function () { return window.__TODAY ? new Date(window.__TODAY + 'T12:00:00') : new Date(); };
  var today = SR.today = function () { var d = now(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var stamp = SR.stamp = function () { var d = new Date(); return today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var curYM = SR.curYM = function () { var c = today().slice(0, 7), M = D().months; return c < M[0].month ? M[0].month : (c > M[M.length - 1].month ? M[M.length - 1].month : c); };
  function realYM() { return today().slice(0, 7); }
  function ymLabel(ym) { return MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); }
  function ymLong(ym) { return LONG[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); }
  function school(code) { return D().schools.filter(function (s) { return s.code === code; })[0] || { code: code, name: code, about: '', arcs: [] }; }
  var mod = SR.mod = function (id) { return D().modules.filter(function (m) { return m.id === id; })[0]; };
  function modsOf(code) { return D().modules.filter(function (m) { return m.school === code; }).sort(function (a, b) { return a.month < b.month ? -1 : 1; }); }
  function modAt(code, ym) { return D().modules.filter(function (m) { return m.school === code && m.month === ym; })[0]; }
  function monthMods(ym) { return D().schools.map(function (s) { return modAt(s.code, ym); }).filter(Boolean); }
  function monthInfo(ym) { return D().months.filter(function (m) { return m.month === ym; })[0] || { month: ym, label: ymLabel(ym), season: '' }; }
  function goalsDone(m) { return m.goals.filter(function (g) { return g.done; }).length; }
  function complete(m) { return m.goals.length > 0 && m.goals.every(function (g) { return g.done; }); }
  function schoolDone(code) { return modsOf(code).filter(complete).length; }
  var schoolPhoto = SR.schoolPhoto = function (code) { var s = school(code); return (s.photo && ART[s.photo]) ? s.photo : (SCHOOL_PHOTOS[code] || 'lily'); };
  function windowOf(m) { var c = realYM(); return c < m.month ? 'Upcoming' : (c > m.month ? 'Past' : 'Now'); }
  var photo = SR.photo = function (id, cls, w, alt) { var a = ART[id] || ART.lily; return '<div class="photo ' + a.kind + ' ' + (cls || '') + '"><img src="' + a.src + '" alt="' + esc(alt || '') + '" loading="lazy"></div>'; };
  /* a cut-out on a tinted tile; seed turns it a little differently each time */
  var art = SR.art = function (id, seed, mark) {
    var a = ART[id] || ART.lily, n = (seed || 0) * 37, rot = (n % 23) - 11, x = (n % 13) - 6;
    return '<div class="art tint-' + (TINT[id] || 'petal') + ' ' + a.kind + '"><img src="' + a.src + '" alt="" loading="lazy" style="--r:' + rot + 'deg;--x:' + x + '%">' +
      (mark ? '<span class="mark">' + mark + '</span>' : '') + '</div>';
  };
  var prog = SR.prog = function (p, label, right) { return '<div class="prog"><i style="width:' + p + '%"></i></div><div class="prog-row"><span>' + esc(label || '') + '</span><span>' + (right != null ? right : p + '%') + '</span></div>'; };
  var toast = SR.toast = function (msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 3000); };
  function dots(m) {
    if (!m.goals.length) return '<span class="dots-row label muted">Outline</span>';
    return '<span class="dots-row">' + m.goals.map(function (g) { return '<i class="' + (g.kind === 'demo' ? 'demo ' : '') + (g.done ? 'on' : '') + '"></i>'; }).join('') + '</span>';
  }
  function split(name) {
    var a, b, i;
    if ((i = name.lastIndexOf(' & ')) > 0) { a = name.slice(0, i); b = name.slice(i + 3); }
    else if (/^[^\s]+-[^\s]+$/.test(name)) { i = name.indexOf('-'); a = name.slice(0, i); b = name.slice(i + 1); }
    else if ((i = name.lastIndexOf(' ')) > 0) { a = name.slice(0, i); b = name.slice(i + 1); }
    else { a = name; b = ''; }
    return [a, b];
  }
  var title = SR.title = function (a, b, cls) { return '<h1 class="title ' + (cls || '') + '"><span class="t-a">' + esc(a) + '</span>' + (b ? ' <span class="t-b">' + esc(b) + '</span>' : '') + '</h1>'; };
  function titleOf(name, cls) { return title(name, '', cls); }
  SR.titleOf = titleOf;
  var hero = SR.hero = function (o) {
    var a = ART[o.photo] || ART.lily, len = o.title.replace(/<[^>]+>/g, '').length;
    var size = len > 30 ? 'xl-long' : len > 16 ? 'long' : '';
    return '<section class="hero ' + (o.short ? 'short ' : '') + size + '"><div class="in rb">' +
      (o.l ? '<div class="kick">' + o.l + '</div>' : '') + o.title +
      '<div class="hero-copy">' + (o.lede ? '<p class="lede">' + o.lede + '</p>' : '') + (o.r ? '<p class="meta">' + o.r + '</p>' : '') +
      (o.actions ? '<div class="actions">' + o.actions + '</div>' : '') + '</div>' +
      '<img class="hero-art ' + a.kind + '" src="' + a.src + '" alt="">' + '</div></section>';
  };
  var thumb = SR.thumb = function (o) {
    return '<a class="thumb ' + (o.cls || '') + '" href="' + o.href + '"><div class="thumb-img">' + (o.img || art(o.photo, o.seed, o.mark)) +
      (o.chip ? '<span class="chip-on">' + esc(o.chip) + '</span>' : '') + (o.badge ? '<span class="badge-on">' + o.badge + '</span>' : '') + '</div>' +
      '<div class="thumb-body">' + (o.meta ? '<div class="k">' + o.meta + '</div>' : '') + '<h3>' + esc(o.title) + '</h3>' + (o.cap ? '<p class="cap">' + esc(o.cap) + '</p>' : '') + (o.foot || '') + '</div></a>';
  };
  function modThumb(m, opts) {
    opts = opts || {};
    var w = opts.plain ? '' : windowOf(m);
    return thumb({ href: '#/module/' + m.id, photo: schoolPhoto(m.school), seed: m.num, mark: opts.plain ? '' : MONTHS[+m.month.slice(5) - 1] + ' ’' + m.month.slice(2, 4), chip: opts.chip || m.school, cls: (w === 'Now' ? 'now' : '') + (complete(m) ? ' done' : ''),
      meta: opts.meta || (ymLabel(m.month) + (m.mini ? ' · mini' : '')), title: opts.title || m.title, cap: opts.cap || m.aim,
      badge: complete(m) ? 'Complete ✦' : (w === 'Now' ? 'This month' : ''), foot: dots(m) });
  }

  /* Aspiration */
  function balance() { return D().ledger.reduce(function (a, l) { return l.type === 'Fear' ? a : a + l.points; }, 0); }
  function meter() {
    var n = now(), since = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6), net = 0;
    var gold = +D().settings['Meter: Gold from'] || 250, plat = +D().settings['Meter: Platinum from'] || 750;
    D().ledger.forEach(function (l) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(l.when || ''); if (!m) return; var d = new Date(+m[1], +m[2] - 1, +m[3]); if (d >= since && l.type !== 'Reward') net += l.points; });
    var level = net < 0 ? 'Red' : net < gold ? 'Green' : net < plat ? 'Gold' : 'Platinum';
    var segs = net < 0 ? Math.max(1, Math.min(3, Math.round((net + 60) / 20))) : Math.max(1, Math.min(10, Math.round(1 + 9 * net / plat)));
    return { net: net, level: level, segs: segs, gold: gold, plat: plat };
  }
  function meterHtml() { var m = meter(), s = ''; for (var i = 0; i < 10; i++) s += '<i class="' + (i < m.segs ? 'on' : '') + '"></i>'; return '<div class="meter lvl-' + m.level + '">' + s + '</div><div class="label">Meter · ' + m.level + ' · ' + (m.net >= 0 ? '+' : '') + m.net + ' this week</div>'; }
  function timesOf(name) { return D().ledger.filter(function (l) { return l.item === name; }).length; }
  function monthPoints(ym) { return D().ledger.filter(function (l) { return (l.type === 'Goal' || l.type === 'Demonstrate') && String(l.when).slice(0, 7) === ym; }).reduce(function (a, l) { return a + l.points; }, 0); }

  /* ---------- files ---------- */
  var ICON = { pdf: 'PDF', doc: 'DOC', docx: 'DOC', xls: 'SHEET', xlsx: 'SHEET', csv: 'SHEET', ppt: 'DECK', pptx: 'DECK', txt: 'TXT', md: 'TXT', mp3: 'AUDIO', m4a: 'AUDIO', mp4: 'VIDEO', mov: 'VIDEO', zip: 'ZIP' };
  var isImg = SR.isImg = function (f) { return /^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp|heic|avif)$/i.test(f.name || ''); };
  var fileTile = SR.fileTile = function (f, ctx, label) {
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    return '<div class="ftile"><button class="ftile-open" data-act="openfile" data-path="' + esc(f.path) + '" title="Open ' + esc(f.name) + '">' +
      (isImg(f) ? '<img data-path="' + esc(f.path) + '" alt="">' : '<span class="fext">' + esc(ICON[ext] || ext.toUpperCase().slice(0, 5) || 'FILE') + '</span>') + '</button>' +
      '<div class="fname" title="' + esc(f.name) + '">' + esc(f.name) + '</div>' + '<div class="fmeta">' + (label || esc((f.added || '').slice(0, 10))) + '</div>' +
      (ctx ? '<button class="x fdel" data-act="delfile" data-ctx="' + esc(ctx) + '" data-path="' + esc(f.path) + '" title="Remove">×</button>' : '') + '</div>';
  };
  var uploadBtn = SR.uploadBtn = function (ctx, text, accept, multiple) {
    return '<label class="btn small ghost upl">' + (text || 'Upload') + '<input type="file" data-upload="' + esc(ctx) + '"' + (accept ? ' accept="' + accept + '"' : '') + (multiple === false ? '' : ' multiple') + ' hidden></label>';
  };
  function loadImages() {
    document.querySelectorAll('img[data-path]').forEach(function (img) {
      if (img._l) return; img._l = 1;
      Store.fileUrl(img.getAttribute('data-path')).then(function (u) { img.src = u; }).catch(function () { img.alt = 'not available'; });
    });
  }
  SR.loadImages = loadImages;
  function safeName(n) { return n.replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-80) || 'file'; }
  function filesPath(parts, name) { return 'files/' + parts.join('/') + '/' + Date.now().toString(36) + '-' + safeName(name); }
  function fileMeta(r, name) { return { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, path: r.path, sha: r.sha, size: r.size, type: r.type, added: stamp(), t: Date.now() }; }

  /* Where an upload goes. ctx: "media:<modId>", "files:<modId>", "goal:<goalId>", or a studio context (studio.js) */
  function findGoal(id) { var r = null; D().modules.some(function (m) { return m.goals.some(function (g) { if (g.id === id) { r = { goal: g, mod: m }; return true; } }); }); return r; }
  function listFor(ctx) {
    var p = ctx.split(':'), m;
    if (p[0] === 'media' || p[0] === 'files') { m = mod(p[1]); return m ? { list: m[p[0]], owner: m, parts: [m.school.split(' ')[0].toLowerCase(), m.id, p[0]] } : null; }
    if (p[0] === 'goal') { var g = findGoal(p[1]); return g ? { list: g.goal.files, owner: g.mod, goal: g.goal, parts: [g.mod.school.split(' ')[0].toLowerCase(), g.mod.id, 'goals'] } : null; }
    return SR.studioList ? SR.studioList(ctx) : null;
  }
  SR.listFor = listFor;

  function doUpload(ctx, files) {
    var target = listFor(ctx); if (!target) return;
    var arr = Array.prototype.slice.call(files), i = 0;
    var next = function () {
      if (i >= arr.length) { render(true); return; }
      var f = arr[i++];
      toast('Uploading ' + f.name + '…');
      Store.uploadFile(filesPath(target.parts, f.name), f, 'Upload ' + f.name).then(function (r) {
        var meta = fileMeta(r, f.name);
        if (target.single) target.single(meta); else target.list.push(meta);
        if (target.owner) target.owner.t = Date.now();
        if (target.goal) target.goal.t = Date.now();
        save('Added file: ' + f.name);
        toast('Uploaded ' + f.name);
        next();
      }).catch(function (e) { toast(e.message); render(true); });
    };
    next();
  }

  /* ---------- shared blocks ---------- */
  var footer = SR.footer = function () {
    var g = D().settings['Graduation Date'] || '2031-04-30';
    return '<footer class="foot"><div class="wrap"><div class="foot-grid"><div><p class="pull">Let’s indulge.</p><p class="sig">Personal Sovereignty</p>' +
      (D().settings['Motto'] ? '<p class="mono" style="margin-top:18px">' + esc(D().settings['Motto']) + '</p>' : '') + '</div>' +
      '<div><div class="k">Lifetime Aspiration</div><p class="foot-big">' + esc(D().settings['Lifetime Aspiration'] || '') + '</p>' +
      '<div class="k">Graduation</div><p class="foot-big">' + esc(ymLong(g.slice(0, 7))) + '</p>' +
      '<a class="txtb" href="#/settings">Settings &amp; Backup</a></div></div>' +
      '<div class="bottom"><span>Shedonist Resource · Personal Sovereignty</span><span>Your data: ' + esc((Store.config() || {}).repo || '') + ' (private)</span></div></div></footer>';
  };
  function studioThumb(s, i) { return thumb({ href: '#/studio/' + s.key, photo: PHOTOS[s.key === 'measurements' ? 'measure' : s.key], seed: (i || 0) + 2, chip: s.school, title: s.name, cap: s.cap }); }

  /* ---------- HOME ---------- */
  V.home = function () {
    var ym = curYM(), info = monthInfo(ym), mods = monthMods(ym), doneN = mods.filter(complete).length;
    var h = hero({ photo: PHOTOS.home, title: title(LONG[+ym.slice(5) - 1], ym.slice(0, 4)),
      l: 'This month · seven modules', r: doneN + ' of 7 complete<br>' + monthPoints(ym) + ' points earned',
      lede: esc(info.season ? info.season + '. ' : '') + 'One module in every school. Finish four goals and the Demonstrate in each.',
      actions: '<a class="btn" href="#/plan">Month by Month</a>' });
    h += '<section class="band bone"><div class="wrap"><div class="rowtitle"><h2>This month</h2><span class="rule"></span><span class="tag">' + esc(info.label) + (info.mini ? ' · mini modules' : '') + '</span></div>' +
      '<div class="thumbs">' + mods.map(function (m) { return modThumb(m, { meta: school(m.school).name, plain: true }); }).join('') + '</div></div></section>';
    var next = []; mods.forEach(function (m) { var g = m.goals.filter(function (x) { return !x.done; })[0]; if (g) next.push({ m: m, g: g }); });
    if (next.length) h += '<section class="band bone2"><div class="wrap"><div class="rowtitle"><h2>Next up</h2><span class="rule"></span><span class="tag">One step in each school</span></div>' +
      '<div class="nextlist">' + next.map(function (x) {
        return '<a class="nextrow" href="#/module/' + x.m.id + '#g-' + x.g.id + '"><span class="code">' + esc(x.m.school) + '</span><span class="what">' + esc(x.g.text) + '</span><span class="pts">+' + x.g.points + '</span></a>';
      }).join('') + '</div></div></section>';
    h += '<section class="band ochre"><div class="wrap grid2"><div><div class="k"><span class="plumbob"></span>My Sim · ' + esc(D().settings['Name'] || '') + '</div>' +
      '<div class="points" style="margin-top:18px">' + balance() + '</div><div class="label">Aspiration points to spend</div>' + meterHtml() +
      '<div style="margin-top:34px"><a class="btn" href="#/sim">Wants, Fears &amp; Rewards</a></div></div>' +
      '<div><div class="rowtitle"><h3>Today\'s wants</h3><span class="rule"></span></div>' + wfrList('Want', true) + '</div></div></section>';
    h += '<section class="band bone"><div class="wrap grid2"><div>' + title('Daily', 'Needs', 'sm') +
      '<p class="mono" style="max-width:380px;margin-top:28px">One quick check-in a day. Score each need from 1 (empty) to 10 (full).</p></div><div>' + needsForm() + '</div></div></section>';
    h += '<section class="band bone2"><div class="wrap"><div class="rowtitle"><h2>Studio</h2><span class="rule"></span><span class="tag">Trackers</span></div><div class="thumbs four">' +
      STUDIO.map(studioThumb).join('') + '</div></div></section>';
    return h + footer();
  };

  /* ---------- Sim ---------- */
  function wfrList(type, compact) {
    var bal = balance(), list = D().items.filter(function (i) { return i.type === type && i.active; });
    if (type === 'Reward') list = list.slice().sort(function (a, b) { return a.points - b.points; });
    var sign = type === 'Want' ? '+' : type === 'Fear' ? '−' : '';
    return '<ul class="wfr">' + list.map(function (i) {
      var btn = type === 'Want' ? '<button class="btn small cream" data-act="fulfil" data-id="' + i.id + '">Done</button>'
        : type === 'Fear' ? '<button class="btn small ghost" data-act="fulfil" data-id="' + i.id + '">Happened</button>'
        : '<button class="btn small" data-act="fulfil" data-id="' + i.id + '"' + (bal < i.points ? ' disabled title="Not enough points yet"' : '') + '>Cash in</button>';
      var times = timesOf(i.name);
      return '<li><span class="nm">' + esc(i.name) + (times ? '<small>× ' + times + '</small>' : '') + '</span><span class="pt">' + sign + i.points + '</span>' +
        '<span class="acts">' + btn + (compact ? '' : '<button class="x" title="Hide this card" data-act="hide" data-id="' + i.id + '">×</button>') + '</span></li>';
    }).join('') + '</ul>' +
    (compact ? '' : '<div class="add"><input class="field" id="new-' + type + '" placeholder="Add a ' + type.toLowerCase() + '…"><input class="field" type="number" min="0" id="pts-' + type + '" value="10" aria-label="Points"><button class="btn small" data-act="additem" data-type="' + type + '">Add</button></div>');
  }
  function needsForm() {
    var t = today(), N = D().needs, todays = N.filter(function (n) { return n.date === t; })[0], last = todays || N[N.length - 1];
    UI.need = {}; D().needNames.forEach(function (n) { UI.need[n] = last ? (last.values[n] || 5) : 5; });
    return '<div class="needs">' + D().needNames.map(function (n) {
      var v = UI.need[n];
      return '<div class="need"><label for="n-' + esc(n) + '">' + esc(n) + '</label><div class="nbar ' + nCls(v) + '" id="nb-' + esc(n) + '"><div class="segs">' + segs(v) + '</div>' +
        '<input type="range" min="1" max="10" value="' + v + '" id="n-' + esc(n) + '" data-need="' + esc(n) + '" aria-label="' + esc(n) + '"></div><span class="val" id="nv-' + esc(n) + '">' + v + '</span></div>';
    }).join('') + '</div><div style="display:flex;gap:18px;align-items:center;margin-top:30px;flex-wrap:wrap"><button class="btn" data-act="saveneeds">' +
      (todays ? 'Update today\'s check-in' : 'Save today\'s check-in') + '</button><span class="label muted">' + (todays ? 'Checked in today ✓' : (last ? 'Last check-in ' + esc(last.date) : 'No check-ins yet')) + '</span></div>';
  }
  function nCls(v) { return v >= 7 ? 'hi' : v >= 4 ? 'mid' : 'lo'; }
  function segs(v) { var s = ''; for (var i = 1; i <= 10; i++) s += '<i class="' + (i <= v ? 'on' : '') + '"></i>'; return s; }

  V.sim = function () {
    var total = D().modules.length, done = D().modules.filter(complete).length, m = meter();
    var h = hero({ photo: PHOTOS.sim, title: title('My', 'Sim'), l: 'Personal Sovereignty', r: 'Aspiration · Wants · Fears<br>Rewards · Needs',
      lede: 'Goals and Wants earn Aspiration points. Fears drain the meter. Spend points on Rewards.' });
    h += '<section class="band ochre"><div class="wrap grid2"><div><div class="k">✦ Lifetime Aspiration</div><h2 class="asp">' + esc(D().settings['Lifetime Aspiration'] || '') + '</h2>' +
      '<p class="mono muted" style="max-width:480px">' + esc(D().settings['Lifetime Aspiration (details)'] || '') + '</p>' + prog(Math.round(100 * done / total), done + ' of ' + total + ' modules complete') +
      '<ul class="mods">' + D().schools.map(function (s) { return '<li>' + esc(s.code) + ' · ' + schoolDone(s.code) + '/53</li>'; }).join('') + '</ul></div>' +
      '<div><div class="k"><span class="plumbob"></span>' + esc(D().settings['Name'] || '') + '</div><div class="points" style="margin-top:16px">' + balance() + '</div><div class="label">Points to spend on Rewards</div>' + meterHtml() +
      '<p class="mono muted" style="margin-top:22px;font-size:12px">Goals earn 10, 20, 35 and 50 points; each Demonstrate earns 230 (mini months: half). Fears drain the meter, not your points. Meter over the last 7 days: Red below 0 · Green · Gold from ' + m.gold + ' · Platinum from ' + m.plat + '.</p></div></div></section>';
    h += '<section class="band bone"><div class="wrap grid3">' +
      '<div><div class="rowtitle"><h3>Wants</h3><span class="rule"></span></div>' + wfrList('Want') + '</div>' +
      '<div><div class="rowtitle"><h3>Fears</h3><span class="rule"></span></div>' + wfrList('Fear') + '</div>' +
      '<div><div class="rowtitle"><h3>Rewards</h3><span class="rule"></span></div>' + wfrList('Reward') + '</div></div></section>';
    var recent = D().ledger.slice(-15).reverse(), lastNeeds = D().needs.slice(-10).reverse();
    h += '<section class="band espresso"><div class="wrap grid2"><div><div class="rowtitle"><h3>Recent</h3><span class="rule"></span></div>' +
      (recent.length ? '<table class="hist"><tbody>' + recent.map(function (l) {
        return '<tr><td style="white-space:nowrap;opacity:.7">' + esc(String(l.when).slice(5, 16)) + '</td><td>' + esc(l.item) + '<br><span style="opacity:.6">' + esc(l.type) + '</span></td><td>' + (l.points > 0 ? '+' : '') + l.points + '</td><td>' +
          (l.ref ? '' : '<button class="textlink" data-act="undo" data-id="' + l.id + '">undo</button>') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="mono muted">Nothing yet.</p>') + '</div>' +
      '<div><div class="rowtitle"><h3>Needs history</h3><span class="rule"></span></div>' + (lastNeeds.length ? '<div style="overflow-x:auto"><table class="hist"><thead><tr><th>Date</th>' +
        D().needNames.map(function (n) { return '<th>' + esc(n.slice(0, 4)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lastNeeds.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(r.date.slice(5)) + '</td>' + D().needNames.map(function (n) {
          var v = r.values[n] || 0; return '<td class="nv ' + nCls(v) + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="mono muted">No check-ins yet.</p>') + '</div></div></section>';
    return h + footer();
  };

  /* ---------- SCHOOLS ---------- */
  V.schools = function () {
    var ym = curYM();
    var h = hero({ photo: PHOTOS.schools, title: title('Seven', 'Schools'), l: 'My Courses', r: '53 modules each<br>Dec 2026 — Apr 2031', short: true });
    h += '<section class="band bone"><div class="wrap"><div class="thumbs">' + D().schools.map(function (s) {
      var cur = modAt(s.code, ym);
      return thumb({ href: '#/school/' + encodeURIComponent(s.code), photo: schoolPhoto(s.code), seed: 3, mark: esc(s.code.split(' ')[0]), chip: s.code, title: s.name,
        meta: cur ? 'Now · ' + esc(cur.arc) : '', cap: s.about.split('. ')[0] + '.',
        foot: prog(Math.round(100 * schoolDone(s.code) / 53), schoolDone(s.code) + ' of 53 modules', '') });
    }).join('') + '</div></div></section>';
    return h + footer();
  };

  V.school = function (code) {
    var s = school(code), mods = modsOf(code), ym = curYM(), cur = modAt(code, ym);
    var studio = STUDIO.filter(function (x) { return x.school === code; });
    var allFiles = []; mods.forEach(function (m) {
      m.files.forEach(function (f) { allFiles.push({ f: f, m: m, where: 'Module Files' }); });
      m.goals.forEach(function (g) { g.files.forEach(function (f) { allFiles.push({ f: f, m: m, where: g.kind === 'demo' ? 'Demonstrate' : 'Goal' }); }); });
    });
    allFiles.sort(function (a, b) { return (b.f.added || '') < (a.f.added || '') ? -1 : 1; });
    var h = hero({ photo: schoolPhoto(code), title: titleOf(s.name, '', 'School'), short: true,
      l: '<a href="#/schools" style="text-decoration:none">← Schools</a>', r: esc(s.code) + '<br>' + schoolDone(code) + ' of 53 complete', lede: esc(s.about) });
    h += '<section class="band bone"><div class="wrap school-layout">';
    h += '<aside class="pace-col"><div class="rowtitle"><h3>Pace</h3><span class="rule"></span></div><p class="label muted" style="margin:-14px 0 18px">Dec 2026 → Apr 2031 · ✎ to edit a month</p>';
    s.arcs.forEach(function (a) {
      h += '<div class="arc"><div class="arc-h"><span class="caps">' + esc(a.name) + '</span><span class="label">' + esc(ymLabel(a.start)) + (a.start !== a.end ? ' — ' + esc(ymLabel(a.end)) : '') + '</span></div>' +
        '<p class="arc-s">' + esc(a.summary) + '</p>';
      mods.filter(function (m) { return m.arc === a.name; }).forEach(function (m) {
        var st = complete(m) ? 'done' : (m.month === ym ? 'now' : (m.month < realYM() ? 'past' : ''));
        if (UI.edit === 'pace:' + m.id) {
          h += '<div class="prow editing"><span class="pm">' + esc(ymLabel(m.month)) + '</span><div><input class="field" id="ed-title" value="' + esc(m.title) + '" aria-label="Module title">' +
            '<textarea class="field" id="ed-aim" rows="2" aria-label="Aim">' + esc(m.aim) + '</textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="btn small" data-act="savepace" data-id="' + m.id + '">Save</button><button class="btn small ghost" data-act="canceledit">Cancel</button></div></div></div>';
        } else {
          h += '<div class="prow ' + st + '"><span class="pm">' + esc(ymLabel(m.month)) + '</span><a href="#/module/' + m.id + '"><b>' + esc(m.title) + '</b><span>' + esc(m.aim) + '</span></a><button class="pedit" data-act="editpace" data-id="' + m.id + '" title="Edit">✎</button></div>';
        }
      });
      h += '</div>';
    });
    h += '</aside><div class="school-main">';
    if (cur) h += '<div class="rowtitle"><h3>This month</h3><span class="rule"></span></div><div class="thumbs one">' + modThumb(cur) + '</div>';
    var curArc = cur ? cur.arc : s.arcs[0].name;
    h += '<div class="rowtitle" style="margin-top:46px"><h3>' + esc(curArc) + '</h3><span class="rule"></span><span class="tag">current arc</span></div><div class="thumbs two">' +
      mods.filter(function (m) { return m.arc === curArc; }).map(function (m) { return modThumb(m); }).join('') + '</div>';
    if (studio.length) h += '<div class="rowtitle" style="margin-top:46px"><h3>Studio</h3><span class="rule"></span></div><div class="thumbs two">' + studio.map(studioThumb).join('') + '</div>';
    h += '<div class="rowtitle" style="margin-top:46px"><h3>School files</h3><span class="rule"></span><span class="tag">' + allFiles.length + '</span></div>' +
      '<p class="label muted" style="margin:-14px 0 16px">Everything uploaded across this school’s modules, except Readings &amp; Media.</p>' +
      (allFiles.length ? '<div class="fgrid">' + allFiles.map(function (x) { return fileTile(x.f, null, '<a href="#/module/' + x.m.id + '">' + esc(ymLabel(x.m.month)) + ' · ' + esc(x.where) + '</a>'); }).join('') + '</div>'
        : '<p class="mono muted">Nothing yet. Files you add to Module Files, or as goal evidence, gather here.</p>');
    h += '</div></div></section>';
    return h + footer();
  };

  /* ---------- MODULE ---------- */
  function evidenceLabel(g) { return g.kind === 'demo' ? 'Write it up and upload proof' : g.evidence === 'write' ? 'Write it down' : g.evidence === 'upload' ? 'Upload proof' : 'Write or upload'; }
  function canComplete(g) {
    var hasText = (g.response || '').trim().length >= 10, hasFile = g.files.length > 0;
    if (g.kind === 'demo') return hasText && hasFile;
    return g.evidence === 'write' ? hasText : g.evidence === 'upload' ? hasFile : (hasText || hasFile);
  }
  function goalCard(m, g, n) {
    var ok = canComplete(g);
    return '<article class="goal ' + (g.kind === 'demo' ? 'demo ' : '') + (g.done ? 'done' : '') + '" id="g-' + g.id + '">' +
      '<div class="goal-h"><span class="goal-n">' + (g.kind === 'demo' ? 'Demonstrate' : 'Goal ' + n) + '</span><span class="goal-p">+' + g.points + '</span></div>' +
      '<p class="goal-t">' + esc(g.text) + '</p>' +
      (g.done ? '<div class="goal-done"><span>✦ Completed ' + esc(g.doneOn) + '</span><button class="textlink" data-act="ungoal" data-id="' + g.id + '">Reopen</button></div>' +
        (g.response ? '<div class="goal-resp">' + esc(g.response) + '</div>' : '') + (g.files.length ? '<div class="fgrid small">' + g.files.map(function (f) { return fileTile(f); }).join('') + '</div>' : '')
      : '<div class="label goal-ev">' + evidenceLabel(g) + '</div>' +
        '<textarea class="field" data-goal-resp="' + g.id + '" rows="' + (g.kind === 'demo' ? 5 : 3) + '" placeholder="Your response, notes or reflection…">' + esc(g.response || '') + '</textarea>' +
        (g.files.length ? '<div class="fgrid small">' + g.files.map(function (f) { return fileTile(f, 'goal:' + g.id); }).join('') + '</div>' : '') +
        '<div class="goal-actions">' + uploadBtn('goal:' + g.id, 'Attach file') +
        '<button class="btn small' + (g.kind === 'demo' ? ' cream' : '') + '" data-act="goal" data-id="' + g.id + '"' + (ok ? '' : ' disabled title="' + esc(evidenceLabel(g)) + ' first"') + '>Complete +' + g.points + '</button></div>') + '</article>';
  }

  V.module = function (id) {
    var m = mod(id); if (!m) return '<section class="band bone" style="padding-top:160px"><div class="wrap"><p>Module not found.</p></div></section>';
    var s = school(m.school), mods = modsOf(m.school), idx = mods.indexOf(m), prev = mods[idx - 1], next = mods[idx + 1];
    var goals = m.goals.filter(function (g) { return g.kind === 'goal'; }), demo = m.goals.filter(function (g) { return g.kind === 'demo'; })[0];
    var h = hero({ photo: schoolPhoto(m.school), title: titleOf(m.title, '', m.mini ? 'Mini' : 'Module'), short: true,
      l: '<a href="#/school/' + encodeURIComponent(s.code) + '" style="text-decoration:none">← ' + esc(s.name) + '</a>',
      r: esc(s.code) + ' · Module ' + m.num + ' of 53<br>' + esc(ymLong(m.month)) + (m.mini ? ' · mini' : ''), lede: esc(m.aim) });
    h += '<section class="band bone"><div class="wrap grid2"><div class="syl">';
    h += '<div class="arcline label">Arc · ' + esc(m.arc) + '</div>';
    if (m.overview) h += '<h2>Overview</h2><p class="overview">' + esc(m.overview) + '</p>';
    else h += '<div class="outline-note"><div class="k">Outline module</div><p class="mono">This module’s full syllabus, four goals and Demonstrate arrive with the next wave, about a month ahead. You can already plan its pace, add readings, upload files and keep notes.</p></div>';
    h += '<h2>Pace <button class="textlink" data-act="editmpace" data-id="' + m.id + '" style="margin-left:auto">' + (UI.edit === 'mpace:' + m.id ? 'cancel' : 'edit') + '</button></h2>';
    if (UI.edit === 'mpace:' + m.id) h += '<p class="label muted">One step per line, for example "Week 1: …"</p><textarea class="field" id="ed-mpace" rows="6">' + esc(m.pace.join('\n')) + '</textarea><div style="margin-top:10px"><button class="btn small" data-act="savempace" data-id="' + m.id + '">Save pace</button></div>';
    else h += m.pace.length ? '<ul class="pace-list">' + m.pace.map(function (l) { var i = l.indexOf(':'); return '<li><b>' + esc(i > 0 ? l.slice(0, i) : '·') + '</b><span>' + esc(i > 0 ? l.slice(i + 1).trim() : l) + '</span></li>'; }).join('') + '</ul>' : '<p class="mono muted">No pace yet. Tap edit to plan this month week by week.</p>';
    if (m.goals.length) {
      h += '<h2>Goals <span class="label muted" style="margin-left:auto">' + goalsDone(m) + ' of ' + m.goals.length + ' done</span></h2>' +
        '<div class="goals">' + goals.map(function (g, i) { return goalCard(m, g, i + 1); }).join('') + '</div>' + (demo ? goalCard(m, demo, 5) : '');
    }
    h += '<h2>Readings &amp; Media</h2>' +
      (m.readings.length ? '<ul class="dots">' + m.readings.map(function (r, i) { return '<li>' + esc(r) + '<button class="x inline" data-act="delreading" data-id="' + m.id + '" data-i="' + i + '" title="Remove">×</button></li>'; }).join('') + '</ul>' : '') +
      (m.links.length ? '<ul class="dots">' + m.links.map(function (l, i) { return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.title || l.url) + ' ↗</a><button class="x inline" data-act="dellink" data-id="' + m.id + '" data-i="' + i + '" title="Remove">×</button></li>'; }).join('') + '</ul>' : '') +
      (m.media.length ? '<div class="fgrid" style="margin-top:16px">' + m.media.map(function (f) { return fileTile(f, 'media:' + m.id); }).join('') + '</div>' : '') +
      '<div class="addrow3"><input class="field" id="new-reading" placeholder="Add a reading (title and author)…"><button class="btn small ghost" data-act="addreading" data-id="' + m.id + '">Add</button></div>' +
      '<div class="addrow3"><input class="field" id="new-link" placeholder="Paste a link…"><button class="btn small ghost" data-act="addlink" data-id="' + m.id + '">Add link</button></div>' +
      '<div style="margin-top:14px">' + uploadBtn('media:' + m.id, 'Upload PDFs, docs, images') + '</div>';
    if (m.ideas.length) h += '<h2>Key ideas</h2><ul class="dots">' + m.ideas.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>';
    if (m.reflection) h += '<h2>Reflection</h2><p class="reflect">' + esc(m.reflection) + '</p>';
    h += '</div>';
    var studio = STUDIO.filter(function (x) { return x.school === m.school; });
    h += '<div class="side"><div class="panel"><div class="rowtitle" style="margin-bottom:14px"><h3>Module files</h3><span class="rule"></span><span class="tag">' + m.files.length + '</span></div>' +
      '<p class="label muted" style="margin:0 0 14px">Your notes, plans, sheets and anything else for this module.</p>' +
      (m.files.length ? '<div class="fgrid small">' + m.files.map(function (f) { return fileTile(f, 'files:' + m.id); }).join('') + '</div>' : '') +
      '<div style="margin-top:12px">' + uploadBtn('files:' + m.id, 'Upload to Module Files') + '</div></div>' +
      '<div class="panel"><div class="rowtitle" style="margin-bottom:14px"><h3>My notes</h3><span class="rule"></span><span class="tag" id="notestate"></span></div>' +
      '<textarea class="field" id="notes" placeholder="Anything for this module…">' + esc(m.notes || '') + '</textarea>' +
      '<div style="margin-top:14px"><button class="btn small" data-act="savenotes" data-id="' + m.id + '">Save notes</button></div></div>' +
      (studio.length ? '<div class="panel"><div class="rowtitle" style="margin-bottom:14px"><h3>Studio</h3><span class="rule"></span></div>' + studio.map(function (x) { return '<a class="studiolink" href="#/studio/' + x.key + '">' + esc(x.name) + ' →</a>'; }).join('') + '</div>' : '') +
      '<div class="modnav">' + (prev ? '<a href="#/module/' + prev.id + '">← ' + esc(ymLabel(prev.month)) + '<b>' + esc(prev.title) + '</b></a>' : '<span></span>') +
      (next ? '<a href="#/module/' + next.id + '" style="text-align:right">' + esc(ymLabel(next.month)) + ' →<b>' + esc(next.title) + '</b></a>' : '') + '</div></div></div></section>';
    h += '<section class="band bone2"><div class="wrap"><div class="rowtitle"><h3>Also this month</h3><span class="rule"></span><span class="tag">' + esc(ymLabel(m.month)) + '</span></div><div class="thumbs">' +
      monthMods(m.month).filter(function (x) { return x.id !== m.id; }).map(function (x) { return modThumb(x, { meta: school(x.school).name, plain: true }); }).join('') + '</div></div></section>';
    return h + footer();
  };

  /* ---------- MODULES LIBRARY ---------- */
  V.modules = function () {
    var f = UI.lib, yr = UI.libYear || curYM().slice(0, 4);
    var years = []; D().months.forEach(function (x) { var y = x.month.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    var list = D().modules.filter(function (m) { return m.month.slice(0, 4) === yr && (f === 'all' || m.school === f); })
      .sort(function (a, b) { return a.month === b.month ? (a.school < b.school ? -1 : 1) : (a.month < b.month ? -1 : 1); });
    var h = hero({ photo: PHOTOS.modules, title: title('Module', 'Library'), l: D().modules.length + ' modules', r: 'Seven a month<br>Dec 2026 — Apr 2031', short: true });
    h += '<section class="band bone"><div class="wrap"><div class="filters">' + ['all'].concat(D().schools.map(function (s) { return s.code; })).map(function (x) {
      return '<button class="' + (x === f ? 'on' : '') + '" data-act="lib" data-f="' + x + '">' + (x === 'all' ? 'All schools' : x) + '</button>'; }).join('') + '</div>' +
      '<div class="filters">' + years.map(function (y) { return '<button class="' + (y === yr ? 'on' : '') + '" data-act="libyear" data-y="' + y + '">' + y + '</button>'; }).join('') + '</div>' +
      '<div class="thumbs">' + list.map(function (m) { return modThumb(m); }).join('') + '</div></div></section>';
    return h + footer();
  };

  /* ---------- MONTH BY MONTH ---------- */
  V.plan = function () {
    var ym = curYM();
    var h = hero({ photo: PHOTOS.plan, title: title('Month by', 'Month'), l: 'December 2026', r: 'April 2031', short: true, lede: 'Seven modules every month, one in each school.' });
    h += '<section class="band bone"><div class="wrap">';
    var lastY = '';
    D().months.forEach(function (mi) {
      var y = mi.month.slice(0, 4);
      if (y !== lastY) { h += '<div class="yearhead"><span class="year">' + y + '</span></div>'; lastY = y; }
      var mods = monthMods(mi.month), doneN = mods.filter(complete).length;
      h += '<div class="mrow ' + (mi.month === ym ? 'cur' : mi.month < realYM() ? 'past' : '') + '" id="m-' + mi.month + '"><div class="mrow-h"><b>' + esc(mi.label) + '</b><span class="label">' + doneN + ' of 7' + (mi.mini ? ' · mini' : '') + '</span>' +
        (mi.season ? '<span class="label muted">' + esc(mi.season) + '</span>' : '') + '</div><div class="mrow-c">' +
        mods.map(function (m) { return '<a class="mchip ' + (complete(m) ? 'done' : '') + '" href="#/module/' + m.id + '"><span>' + esc(m.school.split(' ')[0]) + '</span>' + esc(m.title) + '</a>'; }).join('') + '</div></div>';
    });
    h += '</div></section>';
    return h + footer();
  };

  /* ---------- SETTINGS ---------- */
  V.settings = function () {
    var cfg = Store.config() || {};
    var h = hero({ photo: PHOTOS.settings, title: title('Settings &', 'Backup'), l: 'Your data', r: 'Private · on GitHub', short: true });
    h += '<section class="band bone"><div class="wrap grid2"><div>' +
      '<div class="rowtitle"><h3>Where your data lives</h3><span class="rule"></span></div>' +
      '<p class="mono">Your curriculum and progress are saved in <b>data.json</b>, and your uploads in the <b>files</b> folder, in your private GitHub repo <b>' + esc(cfg.owner + '/' + cfg.repo) + '</b>. Every save is kept as a version. This public site stores no personal content.</p>' +
      '<p class="mono" style="margin-top:18px">Sync: <b id="syncstate">' + esc(Store.statusText || 'Up to date') + '</b></p>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><a class="btn" target="_blank" rel="noopener" href="https://github.com/' + esc(cfg.owner) + '/' + esc(cfg.repo) + '">Open data on GitHub</a>' +
      '<button class="btn ghost" data-act="download">Download backup</button></div></div>' +
      '<div><div class="rowtitle"><h3>This device</h3><span class="rule"></span></div>' +
      '<p class="mono">This device is connected with your key, stored only in this browser. To disconnect it, forget it below. Your data stays safe on GitHub.</p>' +
      '<div style="margin-top:24px"><button class="btn ghost" data-act="forget">Forget this device</button></div></div></div></section>';
    return h + footer();
  };

  /* ---------- entry & connect ---------- */
  function entry() {
    document.body.style.overflow = 'hidden';
    var el = document.createElement('div');
    el.className = 'entry';
    el.innerHTML = '<div class="in cover"><h1 class="cover-t"><span>Shedonist</span><span>Resource</span></h1>' +
      '<img class="cover-art" src="img/lily.webp" alt="">' +
      '<div class="cover-foot"><div><p class="sig">Personal Sovereignty</p><p class="mono">A private curriculum, December 2026 to April 2031. Seven schools, one module in each, every month.</p></div>' +
      '<button class="btn" id="indulge" type="button">Indulge <span class="heart">&lt;3</span></button></div></div>';
    document.body.appendChild(el);
    document.getElementById('indulge').addEventListener('click', function () {
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); document.body.style.overflow = ''; start(); }, 700);
    });
  }

  function connect(err) {
    var cfg = Store.config() || { owner: 'mackenziefields', repo: 'shedonist-resource-data' };
    document.getElementById('topbar').hidden = true;
    var dn = new Date(), stampName = dn.getFullYear() + '-' + pad(dn.getMonth() + 1) + '-' + pad(dn.getDate()) + ' ' + pad(dn.getHours()) + pad(dn.getMinutes());
    var keyUrl = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('Shedonist Resource ' + stampName) + '&expires_in=none' +
      '&description=' + encodeURIComponent('Lets my Shedonist Resource site read and save my private data repo.') +
      '&target_name=' + encodeURIComponent(cfg.owner) + '&contents=write';
    app.innerHTML = '<div class="connect view"><div class="photo pic"><img src="img/figure.jpg" alt=""></div><div class="form">' +
      '<div class="k">One-time setup on this device</div>' + title('Connect', 'Privately', 'sm') +
      '<p class="mono" style="margin-top:26px">Your curriculum and progress live in a private GitHub repo. Paste a key so this device can open and save them. The key stays in this browser only.</p>' +
      '<ol><li><a href="' + keyUrl + '" target="_blank" rel="noopener">Make a key on GitHub ↗</a>. Under <b>Repository access</b> choose <b>Only select repositories</b> and pick <b>' + esc(cfg.repo) + '</b>. Leave <b>Contents: Read and write</b> on.</li>' +
      '<li>Click <b>Generate token</b>, copy it, and paste it below.</li></ol>' +
      '<label class="k" for="c-key">Key</label><input class="field" id="c-key" type="password" autocomplete="off" placeholder="github_pat_…">' +
      '<details style="margin-top:18px"><summary class="label" style="cursor:pointer">Repo details</summary>' +
      '<label class="k" for="c-owner">GitHub username</label><input class="field" id="c-owner" value="' + esc(cfg.owner) + '">' +
      '<label class="k" for="c-repo">Data repo</label><input class="field" id="c-repo" value="' + esc(cfg.repo) + '"></details>' +
      (err ? '<p class="err">' + esc(err) + '</p>' : '') +
      '<div style="margin-top:30px"><button class="btn" id="c-go">Connect</button></div></div></div>';
    document.getElementById('c-go').addEventListener('click', function () {
      var c = { owner: document.getElementById('c-owner').value.trim(), repo: document.getElementById('c-repo').value.trim(), token: document.getElementById('c-key').value.trim(), branch: 'main', path: 'data.json' };
      if (!c.token) return connect('Paste your key first.');
      this.disabled = true; this.textContent = 'Checking…';
      Store.test(c).then(function () { Store.setConfig(c); start(); }).catch(function (e) { connect(e.message || 'Something went wrong.'); });
    });
  }

  /* ---------- actions ---------- */
  var save = SR.save = function (msg) { D().updated = new Date().toISOString(); Store.change(msg); };
  function ledgerAdd(type, item, points, ref) {
    var e = { id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), when: stamp(), type: type, item: item, points: points, t: Date.now() };
    if (ref) e.ref = ref;
    D().ledger.push(e);
  }
  var A = SR.acts;
  A.fulfil = function (b, id) {
    var it = D().items.filter(function (i) { return i.id === id; })[0]; if (!it) return;
    if (it.type === 'Reward' && balance() < it.points) return toast('Not enough Aspiration points yet.');
    ledgerAdd(it.type, it.name, it.type === 'Want' ? it.points : -it.points);
    save((it.type === 'Want' ? 'Want fulfilled: ' : it.type === 'Fear' ? 'Fear happened: ' : 'Reward cashed in: ') + it.name);
    render(true); toast(it.type === 'Want' ? '+' + it.points + ' · ' + it.name : it.type === 'Fear' ? 'Logged. Tomorrow is a fresh start.' : 'Enjoy it: ' + it.name);
  };
  A.undo = function (b, id) { D().ledger = D().ledger.filter(function (l) { return l.id !== id; }); D().removed = (D().removed || []).concat([id]); save('Undid a Sim entry'); render(true); toast('Undone'); };
  A.hide = function (b, id) {
    if (!b._armed) { b._armed = true; b.textContent = 'hide?'; setTimeout(function () { b._armed = false; b.textContent = '×'; }, 2500); return; }
    D().items.forEach(function (i) { if (i.id === id) { i.active = false; i.t = Date.now(); } }); save('Hid a card'); render(true);
  };
  A.additem = function (b) {
    var type = b.getAttribute('data-type'), name = document.getElementById('new-' + type).value.trim(), pts = +document.getElementById('pts-' + type).value || 0;
    if (!name) return toast('Type a name first');
    D().items.push({ id: 'i' + Date.now().toString(36), type: type, name: name, points: pts, active: true, t: Date.now() });
    save('Added ' + type.toLowerCase() + ': ' + name); render(true);
  };
  A.saveneeds = function () {
    var d = today(), vals = Object.assign({}, UI.need), ex = D().needs.filter(function (n) { return n.date === d; })[0];
    if (ex) { ex.values = vals; ex.t = Date.now(); } else D().needs.push({ date: d, values: vals, t: Date.now() });
    save('Needs check-in ' + d); render(true); toast('Needs saved for today');
  };
  A.goal = function (b, id) {
    var x = findGoal(id); if (!x) return; var g = x.goal, m = x.mod;
    var ta = document.querySelector('[data-goal-resp="' + id + '"]'); if (ta) g.response = ta.value;
    if (!canComplete(g)) return toast(evidenceLabel(g) + ' first.');
    g.done = true; g.doneOn = today(); g.t = Date.now(); m.t = Date.now();
    ledgerAdd(g.kind === 'demo' ? 'Demonstrate' : 'Goal', m.title + (g.kind === 'demo' ? ' · Demonstrate' : ' · Goal ' + (m.goals.indexOf(g) + 1)), g.points, g.id);
    save((g.kind === 'demo' ? 'Demonstrated: ' : 'Goal complete: ') + m.title);
    render(true); toast('+' + g.points + ' Aspiration points' + (complete(m) ? ' · Module complete ✦' : ''));
  };
  A.ungoal = function (b, id) {
    var x = findGoal(id); if (!x) return;
    x.goal.done = false; x.goal.doneOn = ''; x.goal.t = Date.now(); x.mod.t = Date.now();
    var ids = D().ledger.filter(function (l) { return l.ref === id; }).map(function (l) { return l.id; });
    D().ledger = D().ledger.filter(function (l) { return l.ref !== id; }); D().removed = (D().removed || []).concat(ids);
    save('Reopened a goal: ' + x.mod.title); render(true);
  };
  A.editpace = function (b, id) { UI.edit = 'pace:' + id; render(true); };
  A.canceledit = function () { UI.edit = null; render(true); };
  A.savepace = function (b, id) {
    var m = mod(id), t = document.getElementById('ed-title').value.trim(), a = document.getElementById('ed-aim').value.trim();
    if (t) m.title = t; m.aim = a; m.t = Date.now(); UI.edit = null; save('Edited pace: ' + m.title); render(true);
  };
  A.editmpace = function (b, id) { UI.edit = UI.edit === 'mpace:' + id ? null : 'mpace:' + id; render(true); };
  A.savempace = function (b, id) {
    var m = mod(id); m.pace = document.getElementById('ed-mpace').value.split('\n').map(function (s) { return s.trim(); }).filter(String); m.t = Date.now();
    UI.edit = null; save('Edited module pace: ' + m.title); render(true);
  };
  A.addreading = function (b, id) { var m = mod(id), v = document.getElementById('new-reading').value.trim(); if (!v) return; m.readings.push(v); m.t = Date.now(); save('Added reading'); render(true); };
  A.delreading = function (b, id) { var m = mod(id); m.readings.splice(+b.getAttribute('data-i'), 1); m.t = Date.now(); save('Removed reading'); render(true); };
  A.addlink = function (b, id) {
    var m = mod(id), v = document.getElementById('new-link').value.trim(); if (!v) return;
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    m.links.push({ url: v, title: v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70), added: stamp() }); m.t = Date.now(); save('Added link'); render(true);
  };
  A.dellink = function (b, id) { var m = mod(id); m.links.splice(+b.getAttribute('data-i'), 1); m.t = Date.now(); save('Removed link'); render(true); };
  A.savenotes = function (b, id) { var m = mod(id); m.notes = document.getElementById('notes').value; m.t = Date.now(); save('Notes: ' + m.title); document.getElementById('notestate').textContent = 'saved'; toast('Notes saved'); };
  A.lib = function (b) { UI.lib = b.getAttribute('data-f'); render(true); };
  A.libyear = function (b) { UI.libYear = b.getAttribute('data-y'); render(true); };
  A.download = function () { Store.download(); };
  A.forget = function (b) { if (!b._armed) { b._armed = true; b.textContent = 'Tap again to forget'; return; } Store.forget(); location.hash = '#/'; location.reload(); };
  A.openfile = function (b) {
    var p = b.getAttribute('data-path'), w = window.open('', '_blank');
    Store.fileUrl(p).then(function (u) { if (w) w.location = u; else location.href = u; }).catch(function (e) { if (w) w.close(); toast(e.message); });
  };
  A.delfile = function (b) {
    if (!b._armed) { b._armed = true; b.textContent = 'delete?'; b.classList.add('armed'); setTimeout(function () { b._armed = false; b.textContent = '×'; b.classList.remove('armed'); }, 2500); return; }
    var ctx = b.getAttribute('data-ctx'), p = b.getAttribute('data-path'), target = listFor(ctx); if (!target) return;
    var list = target.list, f = list.filter(function (x) { return x.path === p; })[0]; if (!f) return;
    list.splice(list.indexOf(f), 1); if (target.owner) target.owner.t = Date.now(); if (target.goal) target.goal.t = Date.now();
    save('Removed file: ' + f.name); render(true);
    Store.deleteFile(p, f.sha).catch(function (e) { toast(e.message); });
  };

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !SR.D) return;
    var fn = A[b.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(b, b.getAttribute('data-id')); }
  });
  document.addEventListener('change', function (e) {
    if (!SR.D) return;
    var up = e.target.closest('[data-upload]');
    if (up && up.files && up.files.length) { doUpload(up.getAttribute('data-upload'), up.files); up.value = ''; return; }
    var gr = e.target.closest('[data-goal-resp]');
    if (gr) { var x = findGoal(gr.getAttribute('data-goal-resp')); if (x && gr.value !== gr.defaultValue) { x.goal.response = gr.value; gr.defaultValue = gr.value; x.goal.t = Date.now(); x.mod.t = Date.now(); save('Goal notes: ' + x.mod.title); } return; }
    if (SR.onChange) SR.onChange(e);
  });
  document.addEventListener('input', function (e) {
    var r = e.target.closest('[data-need]');
    if (r) {
      var n = r.getAttribute('data-need'), v = +r.value; UI.need[n] = v;
      document.getElementById('nv-' + n).textContent = v;
      var bar = document.getElementById('nb-' + n); bar.className = 'nbar ' + nCls(v); bar.querySelector('.segs').innerHTML = segs(v);
    }
    if (e.target.id === 'notes') { var st = document.getElementById('notestate'); if (st) st.textContent = 'unsaved'; }
    var gr = e.target.closest('[data-goal-resp]');
    if (gr) {
      var x = findGoal(gr.getAttribute('data-goal-resp'));
      if (x) { x.goal.response = gr.value; var btn = document.querySelector('[data-act="goal"][data-id="' + x.goal.id + '"]'); if (btn) btn.disabled = !canComplete(x.goal); }
    }
  });

  /* ---------- router ---------- */
  var render = SR.render = function (keepScroll) {
    if (!SR.D) return;
    var raw = (location.hash || '#/home').replace(/^#\/?/, ''), anchor = '';
    if (raw.indexOf('#') >= 0) { anchor = raw.slice(raw.indexOf('#') + 1); raw = raw.slice(0, raw.indexOf('#')); }
    var parts = (raw || 'home').split('/'), v = parts[0];
    if (!V[v]) v = 'home';
    document.getElementById('topbar').hidden = false;
    document.querySelectorAll('.nav a[data-r]').forEach(function (a) {
      var r = a.getAttribute('data-r');
      a.classList.toggle('on', r === v || (v === 'school' && r === 'schools') || (v === 'module' && r === 'modules'));
    });
    var y = window.scrollY;
    app.innerHTML = '<div class="' + (keepScroll ? '' : 'view') + '">' + V[v](decodeURIComponent(parts.slice(1).join('/'))) + '</div>';
    if (keepScroll) window.scrollTo(0, y);
    else if (anchor && document.getElementById(anchor)) setTimeout(function () { document.getElementById(anchor).scrollIntoView({ block: 'center' }); }, 60);
    else window.scrollTo(0, 0);
    onScroll(); loadImages();
    document.getElementById('drawer').hidden = true;
    document.getElementById('menubtn').setAttribute('aria-expanded', 'false');
  };
  window.addEventListener('hashchange', function () { UI.edit = null; if (SR.D) render(false); });

  function onScroll() { document.getElementById('topbar').classList.toggle('solid', window.scrollY > 80); }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.getElementById('menubtn').addEventListener('click', function () {
    var d = document.getElementById('drawer'); d.hidden = !d.hidden; this.setAttribute('aria-expanded', String(!d.hidden));
  });
  document.getElementById('drawer').addEventListener('click', function (e) { if (e.target.tagName === 'A') this.hidden = true; });

  Store.onStatus(function (st, text) {
    var el = document.getElementById('syncdot');
    el.className = 'sync ' + st;
    el.textContent = st === 'saved' ? 'Saved' : st === 'offline' ? 'Offline' : st === 'error' ? 'Not saved' : 'Saving…';
    el.title = text || '';
    var s2 = document.getElementById('syncstate'); if (s2) s2.textContent = text;
    if (st === 'error') toast(text);
  });

  function start() {
    if (!Store.config()) return connect();
    app.innerHTML = '<div class="loading">Opening your curriculum…</div>';
    Store.load().then(function (data) {
      if (!data.format || data.format.indexOf('/2') < 0) { app.innerHTML = '<div class="loading">Your data is updating. Reload in a minute.</div>'; return; }
      SR.D = data;
      if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/home');
      render(false);
    }).catch(function (e) {
      if (e.message === 'not-connected') return connect();
      connect(e.message);
    });
  }

  var h0 = location.hash.replace(/^#\/?/, '');
  if (!h0 || h0 === 'home') entry(); else start();
})();
