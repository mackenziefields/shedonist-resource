/* Shedonist Resource — core: data helpers, shared pieces, the app shell, routing and shared actions.
 * Views live in views.js, My Drive in drive.js, the Studio trackers in studio.js. */
(function () {
  'use strict';

  /* ---------- art: Femme Vitale cut-outs, used as default covers ---------- */
  var ART = {
    lily: { src: 'img/lily.webp', kind: 'cut' }, pale: { src: 'img/pale.webp', kind: 'cut' }, mirror: { src: 'img/mirror.webp', kind: 'cut tall' },
    coins: { src: 'img/coins.webp', kind: 'cut' }, key: { src: 'img/key.webp', kind: 'cut wide' }, cup: { src: 'img/cup.webp', kind: 'cut' },
    glasses: { src: 'img/glasses.webp', kind: 'cut wide' }, moon: { src: 'img/moon.webp', kind: 'cut' }, envelope: { src: 'img/envelope.webp', kind: 'cut wide' },
    pearls: { src: 'img/pearls.webp', kind: 'cut wide' }, figure: { src: 'img/figure.jpg', kind: 'pic' }, hat: { src: 'img/hat.jpg', kind: 'pic' }, two: { src: 'img/two.jpg', kind: 'pic' }
  };
  var SCHOOL_ART = { 'SM 101': 'mirror', 'WF 101': 'coins', 'IE 101': 'key', 'HL 101': 'cup', 'IC 101': 'glasses', 'HV 101': 'pale', 'BP 101': 'pearls' };
  var TINT = { mirror: 'blush', coins: 'ink', key: 'butter', cup: 'petal', glasses: 'mist', pale: 'mint', pearls: 'wine', lily: 'blush', moon: 'ink', envelope: 'petal', hat: 'mist', figure: 'mist', two: 'mist' };
  var STUDIO = [
    { key: 'skincare', school: 'BP 101', name: 'Skincare Tracker', art: 'mirror', cap: 'Day and night routines, every product, and what is expiring.' },
    { key: 'meals', school: 'HV 101', name: 'Meal Planner', art: 'cup', cap: 'Recipes, this week’s plan and a grocery list that builds itself.' },
    { key: 'workouts', school: 'HV 101', name: 'Workout Database', art: 'pale', cap: 'Exercises by muscle group, with photos and sets.' },
    { key: 'measurements', school: 'HV 101', name: 'Measurements', art: 'hat', cap: 'Progress photos with weight and measurements.' }
  ];

  var SR = window.SR = { D: null, UI: { edit: null, lib: 'all', libYear: '', libStatus: '', open: {}, crumbs: [] }, V: {}, acts: {}, ART: ART, STUDIO: STUDIO };
  var V = SR.V, UI = SR.UI, A = SR.acts;
  var MONTHS = SR.MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LONG = SR.LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function D() { return SR.D; }

  /* ---------- this device's preferences (theme, sidebar, views) ---------- */
  var PREF_KEY = 'sr.ui.v1';
  var pref = SR.pref = function (k, v) {
    var p; try { p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch (e) { p = {}; }
    if (arguments.length < 2) return p[k];
    p[k] = v; try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {}
    return v;
  };
  function applyTheme() {
    var t = pref('theme') || 'light';
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = dark ? '#161415' : '#ffffff';
  }
  SR.applyTheme = applyTheme; applyTheme();

  /* ---------- small helpers ---------- */
  var esc = SR.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  var now = SR.now = function () { return window.__TODAY ? new Date(window.__TODAY + 'T12:00:00') : new Date(); };
  var today = SR.today = function () { var d = now(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var stamp = SR.stamp = function () { var d = new Date(); return today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var uid = SR.uid = function (p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var realYM = SR.realYM = function () { return today().slice(0, 7); };
  var curYM = SR.curYM = function () { var c = realYM(), M = D().months; return c < M[0].month ? M[0].month : (c > M[M.length - 1].month ? M[M.length - 1].month : c); };
  /* the "selected" curriculum month (top bar picker); defaults to this month */
  var selYM = SR.selYM = function () { var s = UI.month; return (s && D().months.some(function (m) { return m.month === s; })) ? s : curYM(); };
  var ymLabel = SR.ymLabel = function (ym) { return MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); };
  var ymLong = SR.ymLong = function (ym) { return LONG[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); };
  var monthName = SR.monthName = function (ym) { return LONG[+ym.slice(5) - 1]; };
  var dateLabel = SR.dateLabel = function (d) { if (!d) return ''; return MONTHS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)); };
  function lastDay(ym) { return new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(); }

  var school = SR.school = function (code) { return D().schools.filter(function (s) { return s.code === code; })[0] || { code: code, name: code, about: '', arcs: [] }; };
  var mod = SR.mod = function (id) { return D().modules.filter(function (m) { return m.id === id; })[0]; };
  var modsOf = SR.modsOf = function (code) { return D().modules.filter(function (m) { return m.school === code; }).sort(function (a, b) { return a.month < b.month ? -1 : 1; }); };
  var modAt = SR.modAt = function (code, ym) { return D().modules.filter(function (m) { return m.school === code && m.month === ym; })[0]; };
  var monthMods = SR.monthMods = function (ym) { return D().schools.map(function (s) { return modAt(s.code, ym); }).filter(Boolean); };
  var monthInfo = SR.monthInfo = function (ym) { return D().months.filter(function (m) { return m.month === ym; })[0] || { month: ym, label: ymLabel(ym), season: '' }; };
  var goalsDone = SR.goalsDone = function (m) { return m.goals.filter(function (g) { return g.done; }).length; };
  var complete = SR.complete = function (m) { return m.goals.length > 0 && m.goals.every(function (g) { return g.done; }); };
  var modPct = SR.modPct = function (m) { return m.goals.length ? Math.round(100 * goalsDone(m) / m.goals.length) : 0; };
  var schoolDone = SR.schoolDone = function (code) { return modsOf(code).filter(complete).length; };
  var short = SR.short = function (code) { return code.split(' ')[0]; };
  var firstSentence = SR.firstSentence = function (t) { t = t || ''; var i = t.indexOf('. '); return i > 0 ? t.slice(0, i + 1) : t; };
  /* where a module stands */
  var modStatus = SR.modStatus = function (m) {
    if (complete(m)) return { key: 'done', label: 'Complete' };
    if (goalsDone(m)) return { key: 'progress', label: 'In progress' };
    if (m.month === realYM()) return { key: 'now', label: 'This month' };
    if (m.month < realYM()) return { key: 'open', label: 'Not started' };
    return { key: 'later', label: 'Upcoming' };
  };
  /* a course (one month) has four weekly modules: W1 days 1–7, W2 8–14, W3 15–21, W4 22 to the end */
  var weekOf = SR.weekOf = function (m, g) { var w = null; (m.weeks || []).some(function (x) { if (x.assignments.indexOf(g) >= 0) { w = x; return true; } }); return w; };
  var weekRange = SR.weekRange = function (ym, n) { var a = 7 * (n - 1) + 1, b = n < 4 ? 7 * n : lastDay(ym); return [ym + '-' + pad(a), ym + '-' + pad(b)]; };
  var weekNow = SR.weekNow = function (ym) { var t = today(); if (t.slice(0, 7) !== ym) return t < ym ? 1 : 4; return Math.min(4, Math.floor((+t.slice(8) - 1) / 7) + 1); };
  var weekLabel = SR.weekLabel = function (ym, n) { var r = weekRange(ym, n); return MONTHS[+ym.slice(5) - 1] + ' ' + (+r[0].slice(8)) + '–' + (+r[1].slice(8)); };
  var goalLabel = SR.goalLabel = function (m, g) {
    if (g.title) return g.title;
    if (g.kind === 'demo') return 'Demonstrate';
    return 'Goal ' + (m.goals.filter(function (x) { return x.kind === 'goal' && !x.title; }).indexOf(g) + 1);
  };
  /* due dates: the last day of the assignment's week (so the old goals keep the 7th, 14th and 21st), unless rescheduled */
  var dueOf = SR.dueOf = function (m, g) {
    if (g.due) return g.due;
    var w = weekOf(m, g);
    return weekRange(m.month, w ? w.n : 4)[1];
  };
  /* where an assignment stands: done, open, late, or catch-up (it arrived after its planned week ended, so it is never called overdue) */
  var lateness = SR.lateness = function (m, g) {
    if (g.done) return 'done';
    var due = dueOf(m, g);
    if (due >= today()) return 'open';
    if (!g.due && g.added && g.added > due) return 'catchup';
    return 'late';
  };
  /* every assignment, optionally filtered */
  var assignments = SR.assignments = function (filter) {
    var out = [];
    D().modules.forEach(function (m) { m.goals.forEach(function (g) { var a = { m: m, g: g, due: dueOf(m, g) }; if (!filter || filter(a)) out.push(a); }); });
    return out.sort(function (a, b) { return a.due === b.due ? (a.m.school < b.m.school ? -1 : 1) : (a.due < b.due ? -1 : 1); });
  };
  /* not done, and due by the end of the selected month */
  var upcoming = SR.upcoming = function (code) {
    var end = selYM() + '-31';
    return assignments(function (a) { return !a.g.done && a.due <= end && (!code || a.m.school === code); });
  };

  /* ---------- Aspiration maths (unchanged) ---------- */
  var balance = SR.balance = function () { return D().ledger.reduce(function (a, l) { return l.type === 'Fear' ? a : a + l.points; }, 0); };
  var meter = SR.meter = function () {
    var n = now(), since = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6), net = 0;
    var gold = +D().settings['Meter: Gold from'] || 250, plat = +D().settings['Meter: Platinum from'] || 750;
    D().ledger.forEach(function (l) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(l.when || ''); if (!m) return; var d = new Date(+m[1], +m[2] - 1, +m[3]); if (d >= since && l.type !== 'Reward') net += l.points; });
    var level = net < 0 ? 'Red' : net < gold ? 'Green' : net < plat ? 'Gold' : 'Platinum';
    var segs = net < 0 ? Math.max(1, Math.min(3, Math.round((net + 60) / 20))) : Math.max(1, Math.min(10, Math.round(1 + 9 * net / plat)));
    return { net: net, level: level, segs: segs, gold: gold, plat: plat };
  };
  SR.meterHtml = function () { var m = meter(), s = ''; for (var i = 0; i < 10; i++) s += '<i class="' + (i < m.segs ? 'on' : '') + '"></i>'; return '<div class="meter lvl-' + m.level + '">' + s + '</div><div class="meter-l">Meter · ' + m.level + ' · ' + (m.net >= 0 ? '+' : '') + m.net + ' this week</div>'; };
  SR.timesOf = function (name) { return D().ledger.filter(function (l) { return l.item === name; }).length; };
  SR.monthPoints = function (ym) { return D().ledger.filter(function (l) { return (l.type === 'Goal' || l.type === 'Demonstrate' || l.type === 'Assignment') && String(l.when).slice(0, 7) === ym; }).reduce(function (a, l) { return a + l.points; }, 0); };

  /* ---------- icons (simple line drawings) ---------- */
  var P = {
    home: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    school: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.6 9 2.6 12 0v-5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    drive: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 6.2l2.9-.8 3.1 13.4-2.9.8z"/>',
    sim: '<path d="M12 2l6 9-6 11-6-11z"/><path d="M6 11h12"/>',
    studio: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>', left: '<path d="M15 6l-6 6 6 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', side: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    move: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 13h7M13 10l3 3-3 3"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    folderPlus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-9 8"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>', circle: '<circle cx="12" cy="12" r="8"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
    note: '<path d="M5 3h14v18H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 1h13v-3"/>',
    task: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12l3 3 5-6"/>',
    open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    ledger: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3v18M9.5 8h5M9.5 12h5M9.5 16h3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', arrowNext: '<path d="M5 12h12M13 7l5 5-5 5"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    image2: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/>'
  };
  var icon = SR.icon = function (name, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.circle) + '</svg>'; };

  /* ---------- covers ---------- */
  var art = SR.art = function (id, seed, mark) {
    var a = ART[id] || ART.lily, n = (seed || 0) * 37, rot = (n % 23) - 11, x = (n % 13) - 6;
    return '<div class="art tint-' + (TINT[id] || 'petal') + ' ' + a.kind + '"><img src="' + a.src + '" alt="" loading="lazy" style="--r:' + rot + 'deg;--x:' + x + '%">' +
      (mark ? '<span class="mark">' + mark + '</span>' : '') + '</div>';
  };
  /* a school's or module's cover: an uploaded image, a chosen cut-out, or the school's default */
  var cover = SR.cover = function (obj, kind, seed) {
    var c = obj && obj.cover;
    if (kind === 'module' && !c) { c = school(obj.school).cover; }
    if (c && c.path) return '<div class="art pic upl"><img data-path="' + esc(c.path) + '" alt=""></div>';
    var key = (c && c.art) || (kind === 'module' ? SCHOOL_ART[obj.school] : SCHOOL_ART[obj.code]) || 'lily';
    return art(key, seed || 3);
  };

  /* ---------- shared pieces ---------- */
  var toast = SR.toast = function (msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 3200); };
  SR.bar = function (p, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>'; };
  SR.dots = function (m) {
    if (!m.goals.length) return '<span class="dots muted">Outline</span>';
    return '<span class="dots" title="' + goalsDone(m) + ' of ' + m.goals.length + ' done">' + m.goals.map(function (g) { return '<i class="' + (g.kind === 'demo' ? 'demo ' : '') + (g.done ? 'on' : '') + '"></i>'; }).join('') + '</span>';
  };
  SR.pill = function (st) { return '<span class="pill st-' + st.key + '">' + esc(st.label) + '</span>'; };
  /* compact page heading */
  SR.head = function (o) {
    return '<header class="phead' + (o.cover ? ' with-cover' : '') + '">' + (o.cover ? '<div class="phead-cover">' + o.cover + '</div>' : '') +
      '<div class="phead-t">' + (o.kicker ? '<div class="kicker">' + o.kicker + '</div>' : '') + '<h1>' + o.title + '</h1>' + (o.sub ? '<div class="sub">' + o.sub + '</div>' : '') + '</div>' +
      (o.actions ? '<div class="phead-a">' + o.actions + '</div>' : '') + '</header>';
  };
  SR.tabs = function (items, active) {
    return '<nav class="tabs" aria-label="Sections">' + items.map(function (t) {
      return '<a href="' + t[2] + '" class="' + (t[0] === active ? 'on' : '') + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + esc(t[1]) + (t[3] != null && t[3] !== '' ? '<span class="cnt">' + t[3] + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
  };
  SR.panel = function (title, body, o) {
    o = o || {};
    return '<section class="panel ' + (o.cls || '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + (title ? '<div class="panel-h"><h2>' + title + '</h2>' + (o.actions ? '<div class="panel-a">' + o.actions + '</div>' : '') + '</div>' : '') +
      '<div class="panel-b">' + body + '</div></section>';
  };
  SR.empty = function (text, action) { return '<div class="empty">' + text + (action ? '<div class="empty-a">' + action + '</div>' : '') + '</div>'; };
  SR.viewToggle = function (key, cur) {
    return '<div class="seg" role="group" aria-label="View"><button class="' + (cur === 'grid' ? 'on' : '') + '" data-act="setview" data-k="' + key + '" data-v="grid" title="Thumbnails">' + icon('grid') + '</button>' +
      '<button class="' + (cur === 'list' ? 'on' : '') + '" data-act="setview" data-k="' + key + '" data-v="list" title="List">' + icon('list') + '</button></div>';
  };
  A.setview = function (b) { pref('view.' + b.getAttribute('data-k'), b.getAttribute('data-v')); render(true); };
  SR.crumbs = function (list) { UI.crumbs = list; };
  SR.schoolHref = function (code, tab) { return '#/school/' + encodeURIComponent(code) + (tab ? '/' + tab : ''); };
  SR.modHref = function (m, tab) { return '#/course/' + m.id + (tab ? '/' + tab : ''); };
  SR.weekHref = function (m, n) { return '#/course/' + m.id + '/w/' + n; };
  SR.goalHref = function (m, g) { return '#/course/' + m.id + '/a/' + g.id; };

  /* ---------- modal ---------- */
  SR.modal = function (title, body, o) {
    o = o || {};
    var root = document.getElementById('modal');
    root.innerHTML = '<div class="modal-back" data-act="closemodal"></div><div class="modal-box ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title.replace(/<[^>]+>/g, '')) + '">' +
      '<div class="modal-h"><h2>' + title + '</h2>' + (o.head || '') + '<button class="iconbtn" data-act="closemodal" title="Close">' + icon('x') + '</button></div><div class="modal-b">' + body + '</div>' +
      (o.foot ? '<div class="modal-f">' + o.foot + '</div>' : '') + '</div>';
    root.hidden = false; document.body.classList.add('noscroll');
    var f = root.querySelector('[autofocus]'); if (f) setTimeout(function () { f.focus(); if (f.select) f.select(); }, 30);
    loadImages();
  };
  var closeModal = SR.closeModal = function () { var r = document.getElementById('modal'); r.hidden = true; r.innerHTML = ''; document.body.classList.remove('noscroll'); };
  A.closemodal = closeModal;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.getElementById('modal').hidden) closeModal(); });

  /* ---------- files ---------- */
  var KIND = SR.KIND = function (f) {
    var n = (f.name || '').toLowerCase(), t = f.type || '', ext = n.split('.').pop();
    if (/^image\//.test(t) || /^(png|jpe?g|gif|webp|heic|avif|svg)$/.test(ext)) return 'image';
    if (t === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (/^(xls|xlsx|csv|numbers|ods|tsv)$/.test(ext)) return 'sheet';
    if (/^(doc|docx|pages|odt|rtf|txt|md)$/.test(ext)) return 'doc';
    if (/^(ppt|pptx|key|odp)$/.test(ext)) return 'deck';
    if (/^audio\//.test(t) || /^(mp3|m4a|wav|aac)$/.test(ext)) return 'audio';
    if (/^video\//.test(t) || /^(mp4|mov|webm|m4v)$/.test(ext)) return 'video';
    return 'other';
  };
  SR.KIND_LABEL = { image: 'Image', pdf: 'PDF', sheet: 'Spreadsheet', doc: 'Document', deck: 'Slides', audio: 'Audio', video: 'Video', other: 'File' };
  var isImg = SR.isImg = function (f) { return KIND(f) === 'image'; };
  var fsize = SR.fsize = function (n) { n = +n || 0; return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; };
  var loadImages = SR.loadImages = function () {
    document.querySelectorAll('img[data-path]').forEach(function (img) {
      if (img._l) return; img._l = 1;
      Store.fileUrl(img.getAttribute('data-path')).then(function (u) { img.src = u; }).catch(function () { img.alt = 'not available'; img.classList.add('broken'); });
    });
  };
  function safeName(n) { return n.replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-80) || 'file'; }
  SR.filesPath = function (parts, name) { return 'files/' + parts.join('/') + '/' + Date.now().toString(36) + '-' + safeName(name); };
  SR.fileMeta = function (r, name) { return { id: uid('f'), name: name, path: r.path, sha: r.sha, size: r.size, type: r.type, added: stamp(), t: Date.now() }; };
  var findGoal = SR.findGoal = function (id) { var r = null; D().modules.some(function (m) { return m.goals.some(function (g) { if (g.id === id) { r = { goal: g, mod: m, week: weekOf(m, g) }; return true; } }); }); return r; };
  var folderById = SR.folderById = function (id) { return (D().folders || []).filter(function (f) { return f.id === id; })[0]; };
  /* what a custom folder ultimately sits in: 'root', 's:CODE' or 'm:ID' */
  var folderBase = SR.folderBase = function (id) { var f = folderById(id), n = 0; while (f && f.parent && f.parent.indexOf('fo') === 0 && n++ < 30) f = folderById(f.parent); return f ? f.parent : 'root'; };

  /* Where an upload goes. ctx: media:<modId> | files:<modId> | goal:<goalId> | drive:root | drive:s:<code> | folder:<id> | cover:school:<code> | cover:module:<id> | studio */
  var listFor = SR.listFor = function (ctx) {
    var p = ctx.split(':'), m;
    if (p[0] === 'media' || p[0] === 'files') { m = mod(p[1]); return m ? { list: m[p[0]], owner: m, parts: [short(m.school).toLowerCase(), m.id, p[0]] } : null; }
    if (p[0] === 'goal') { var g = findGoal(p[1]); return g ? { list: g.goal.files, owner: g.mod, goal: g.goal, parts: [short(g.mod.school).toLowerCase(), g.mod.id, 'goals'] } : null; }
    if (p[0] === 'drive') {
      var code = p[1] === 's' ? p.slice(2).join(':') : '';
      return { list: D().drive, parts: code ? [short(code).toLowerCase(), 'drive'] : ['drive'], extra: code ? { school: code } : {} };
    }
    if (p[0] === 'folder') {
      var fid = p[1], base = folderBase(fid);
      if (base.indexOf('m:') === 0) { m = mod(base.slice(2)); return m ? { list: m.files, owner: m, parts: [short(m.school).toLowerCase(), m.id, 'files'], extra: { folder: fid } } : null; }
      var sc = base.indexOf('s:') === 0 ? base.slice(2) : '';
      return { list: D().drive, parts: sc ? [short(sc).toLowerCase(), 'drive'] : ['drive'], extra: sc ? { school: sc, folder: fid } : { folder: fid } };
    }
    if (p[0] === 'cover') {
      var obj = p[1] === 'school' ? school(p.slice(2).join(':')) : mod(p[2]);
      return obj ? { list: [], owner: obj, parts: ['covers'], single: function (meta) {
        if (obj.cover && obj.cover.path) Store.deleteFile(obj.cover.path, obj.cover.sha).catch(function () {});
        obj.cover = { path: meta.path, sha: meta.sha, name: meta.name }; obj.t = Date.now(); closeModal();
      } } : null;
    }
    return SR.studioList ? SR.studioList(ctx) : null;
  };

  var doUpload = SR.doUpload = function (ctx, files) {
    var target = listFor(ctx); if (!target) return toast('Files can’t be added here. Open a folder or module first.');
    var arr = Array.prototype.slice.call(files), i = 0, ok = 0;
    var next = function () {
      if (i >= arr.length) { if (arr.length > 1) toast('Uploaded ' + ok + ' of ' + arr.length + ' files'); render(true); return; }
      var f = arr[i++];
      toast('Uploading ' + f.name + (arr.length > 1 ? ' (' + i + ' of ' + arr.length + ')' : '') + '…');
      Store.uploadFile(SR.filesPath(target.parts, f.name), f, 'Upload ' + f.name).then(function (r) {
        var meta = SR.fileMeta(r, f.name);
        if (target.extra) Object.keys(target.extra).forEach(function (k) { meta[k] = target.extra[k]; });
        if (target.single) target.single(meta); else target.list.push(meta);
        if (target.owner) target.owner.t = Date.now();
        if (target.goal) target.goal.t = Date.now();
        ok++;
        save('Added file: ' + f.name);
        if (arr.length === 1) toast('Uploaded ' + f.name);
        next();
      }).catch(function (e) { toast(e.message); next(); });
    };
    next();
  };
  SR.uploadBtn = function (ctx, text, o) {
    o = o || {};
    return '<label class="btn ' + (o.cls || 'ghost') + ' upl">' + icon('upload') + '<span>' + (text || 'Upload') + '</span><input type="file" data-upload="' + esc(ctx) + '"' + (o.accept ? ' accept="' + o.accept + '"' : '') + (o.single ? '' : ' multiple') + ' hidden></label>';
  };
  SR.dropzone = function (ctx, text) { return '<div class="dropzone" data-drop="' + esc(ctx) + '">' + icon('upload') + '<span>' + (text || 'Drop files here, or') + '</span>' + SR.uploadBtn(ctx, 'choose files', { cls: 'link' }) + '</div>'; };

  /* ---------- saving ---------- */
  var save = SR.save = function (msg) { D().updated = new Date().toISOString(); Store.change(msg); };
  SR.ledgerAdd = function (type, item, points, ref) {
    var e = { id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), when: stamp(), type: type, item: item, points: points, t: Date.now() };
    if (ref) e.ref = ref;
    D().ledger.push(e);
  };

  /* ---------- safe upgrade of older data (adds fields, changes nothing that exists) ----------
   * Version 3 stores courses → weeks → assignments. For convenience the app also sees
   * d.modules (= the courses) and course.goals (= every assignment in its four weeks, in order).
   * Those two are views only: they are never saved. */
  function migrate(d) {
    window.SRSchema.upgrade(d);
    Object.defineProperty(d, 'modules', { configurable: true, enumerable: false, get: function () { return d.courses; } });
    d.courses.forEach(function (c) {
      Object.defineProperty(c, 'goals', { configurable: true, enumerable: false, get: function () { var out = []; c.weeks.forEach(function (w) { out = out.concat(w.assignments); }); return out; } });
    });
    return d;
  }
  SR.migrate = migrate;
  Store.onReplace = function (data) {
    SR.D = migrate(data);
    var a = document.activeElement;
    if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName)) render(true);
  };

  /* ---------- the shell: sidebar + top bar ---------- */
  var NAV = [
    ['home', 'Dashboard', 'home', '#/home'], ['schools', 'My Schools', 'school', '#/schools'], ['harada', 'Harada Protocol', 'target', '#/harada'], ['calendar', 'Calendar', 'calendar', '#/calendar'],
    ['ledger', 'Sovereignty Ledger', 'ledger', '#/ledger'], ['drive', 'My Drive', 'drive', '#/drive'], ['library', 'Course Library', 'library', '#/library'], ['sim', 'My Sim', 'sim', '#/sim'],
    ['studio', 'Studio', 'studio', '#/studio'], ['settings', 'Settings', 'settings', '#/settings']
  ];
  function sidebar(v, arg) {
    var openSchools = UI.schoolsOpen != null ? UI.schoolsOpen : (v === 'school' || v === 'course' || v === 'schools' || v === 'home');
    var curCode = v === 'school' ? arg[0] : (v === 'course' && mod(arg[0]) ? mod(arg[0]).school : '');
    var h = '<a class="brand" href="#/home"><span class="brand-n">Shedonist Resource</span><span class="brand-m" aria-hidden="true">S</span></a><nav class="snav" aria-label="Main">';
    NAV.forEach(function (n) {
      var on = n[0] === v || (n[0] === 'schools' && (v === 'school' || v === 'course'));
      h += '<div class="sitem' + (on ? ' on' : '') + '"><a href="' + n[3] + '" title="' + n[1] + '">' + icon(n[2]) + '<span>' + n[1] + '</span></a>' +
        (n[0] === 'schools' ? '<button class="sexp" data-act="toggleschools" aria-expanded="' + openSchools + '" title="Show schools">' + icon(openSchools ? 'up' : 'down') + '</button>' : '') + '</div>';
      if (n[0] === 'schools' && openSchools) {
        h += '<div class="ssub">' + D().schools.map(function (s) {
          return '<a class="' + (s.code === curCode ? 'on' : '') + '" href="' + SR.schoolHref(s.code) + '" title="' + esc(s.name) + '"><b>' + esc(short(s.code)) + '</b><span>' + esc(s.name) + '</span></a>';
        }).join('') + '</div>';
      }
    });
    h += '</nav><div class="sfoot"><a class="spoints" href="#/sim" title="Aspiration points">' + icon('sim') + '<span><b>' + balance() + '</b> points</span></a>' +
      '<button class="scollapse" data-act="collapseside" title="Collapse sidebar">' + icon('side') + '<span>Collapse</span></button></div>';
    return h;
  }
  A.toggleschools = function () { UI.schoolsOpen = !(document.querySelector('.sexp').getAttribute('aria-expanded') === 'true'); drawShell(); };
  A.collapseside = function () {
    if (window.innerWidth < 900) { document.body.classList.remove('side-open'); return; }
    pref('side', pref('side') === 'mini' ? 'open' : 'mini'); document.body.classList.toggle('side-mini', pref('side') === 'mini');
  };
  A.openside = function () { document.body.classList.toggle('side-open'); };

  function topbar() {
    var ym = selYM(), M = D().months, i = M.map(function (x) { return x.month; }).indexOf(ym);
    var crumbs = (UI.crumbs || []).map(function (c, k, arr) {
      return k === arr.length - 1 || !c[1] ? '<span class="cur">' + esc(c[0]) + '</span>' : '<a href="' + c[1] + '">' + esc(c[0]) + '</a>';
    }).join('<span class="sep">/</span>');
    return '<button class="iconbtn only-m" data-act="openside" title="Menu">' + icon('menu') + '</button>' +
      '<div class="crumbs">' + crumbs + '</div>' +
      '<div class="tsearch"><label class="sbox">' + icon('search') + '<input id="gsearch" type="search" placeholder="Search courses, assignments, files…" autocomplete="off" aria-label="Search"><kbd>/</kbd></label><div class="sres" id="sres" hidden></div></div>' +
      '<div class="tmonth" title="Selected curriculum month"><button class="iconbtn" data-act="month" data-d="-1"' + (i <= 0 ? ' disabled' : '') + ' title="Previous month">' + icon('left') + '</button>' +
      '<select id="monthpick" aria-label="Curriculum month">' + M.map(function (x) { return '<option value="' + x.month + '"' + (x.month === ym ? ' selected' : '') + '>' + esc(ymLabel(x.month)) + (x.month === curYM() && x.month !== ym ? ' (now)' : '') + '</option>'; }).join('') + '</select>' +
      '<button class="iconbtn" data-act="month" data-d="1"' + (i >= M.length - 1 ? ' disabled' : '') + ' title="Next month">' + icon('right') + '</button></div>' +
      '<a class="tpoints" href="#/sim" title="Aspiration points to spend">' + icon('sim') + '<b>' + balance() + '</b><span>pts</span></a>' +
      '<a class="sync" id="syncdot" href="#/settings" title="' + esc(Store.statusText || '') + '"></a>';
  }
  A.month = function (b) {
    var M = D().months.map(function (x) { return x.month; }), i = M.indexOf(selYM()) + (+b.getAttribute('data-d'));
    if (i < 0 || i >= M.length) return; setMonth(M[i]);
  };
  function setMonth(ym) { UI.month = ym === curYM() ? null : ym; try { sessionStorage.setItem('sr.month', UI.month || ''); } catch (e) {} render(true); }

  var drawShell = SR.drawShell = function () {
    var raw = route();
    document.getElementById('side').innerHTML = sidebar(raw.v, raw.args);
    document.getElementById('top').innerHTML = topbar();
    paintSync();
  };
  function paintSync() {
    var el = document.getElementById('syncdot'); if (!el) return;
    var st = Store.status || 'saved';
    el.className = 'sync ' + st;
    el.innerHTML = '<i></i><span>' + (st === 'saved' || st === 'idle' ? 'Saved' : st === 'offline' ? 'Offline' : st === 'error' ? 'Not saved' : st === 'loading' ? 'Opening' : 'Saving…') + '</span>';
    el.title = Store.statusText || '';
  }

  /* ---------- global search ---------- */
  function searchAll(q) {
    q = q.toLowerCase().trim(); if (q.length < 2) return null;
    var hit = function (s) { return String(s || '').toLowerCase().indexOf(q) >= 0; };
    var schools = D().schools.filter(function (s) { return hit(s.name) || hit(s.code); });
    var mods = D().modules.filter(function (m) { return hit(m.title) || hit(m.subtitle) || hit(m.aim) || hit(m.arc) || hit(ymLong(m.month)); }).slice(0, 8);
    var weeks = []; D().courses.forEach(function (c) { c.weeks.forEach(function (w) { if (hit(w.title) || hit(w.summary)) weeks.push({ c: c, w: w }); }); });
    var tasks = assignments(function (a) { return hit(a.g.text) || hit(a.g.title) || hit(a.g.purpose) || (a.g.harada || []).some(hit); }).slice(0, 6);
    var acts = ((D().harada || {}).actions || []).filter(function (a) { return hit(a.id) || hit(a.title); }).slice(0, 5);
    var sov = (D().sovereignty || []).filter(function (e) { return hit(e.title) || hit(e.desc) || hit(e.reflection); }).slice(0, 4);
    var files = SR.allFiles ? SR.allFiles().filter(function (x) { return hit(x.f.name); }).slice(0, 6) : [];
    return { schools: schools, mods: mods, weeks: weeks.slice(0, 5), tasks: tasks, acts: acts, sov: sov, files: files };
  }
  function drawSearch(q) {
    var box = document.getElementById('sres'), r = searchAll(q);
    if (!r) { box.hidden = true; return; }
    var g = function (t, items) { return items.length ? '<div class="sg"><div class="sg-h">' + t + '</div>' + items.join('') + '</div>' : ''; };
    var html = g('Schools', r.schools.map(function (s) { return '<a href="' + SR.schoolHref(s.code) + '">' + icon('school') + '<span>' + esc(s.name) + '<small>' + esc(s.code) + '</small></span></a>'; })) +
      g('Courses', r.mods.map(function (m) { return '<a href="' + SR.modHref(m) + '">' + icon('book') + '<span>' + esc(m.title) + (m.subtitle ? ': ' + esc(m.subtitle) : '') + '<small>' + esc(short(m.school)) + ' · ' + esc(ymLabel(m.month)) + '</small></span></a>'; })) +
      g('Modules', r.weeks.map(function (x) { return '<a href="' + SR.weekHref(x.c, x.w.n) + '">' + icon('calendar') + '<span>' + esc(x.w.title || 'Week ' + x.w.n) + '<small>' + esc(short(x.c.school)) + ' · ' + esc(x.c.title) + ' · Week ' + x.w.n + '</small></span></a>'; })) +
      g('Assignments', r.tasks.map(function (a) { return '<a href="' + SR.goalHref(a.m, a.g) + '">' + icon('task') + '<span>' + esc(a.g.title || a.g.text) + '<small>' + esc(short(a.m.school)) + ' · ' + esc(a.m.title) + '</small></span></a>'; })) +
      g('Harada actions', r.acts.map(function (a) { return '<a href="#/harada/' + a.id + '">' + icon('target') + '<span>' + esc(a.title) + '<small>' + esc(a.id) + '</small></span></a>'; })) +
      g('Sovereignty Ledger', r.sov.map(function (e) { return '<a href="#/ledger/' + e.id + '">' + icon('ledger') + '<span>' + esc(e.title) + '<small>' + esc(SR.dateLabel(e.date)) + '</small></span></a>'; })) +
      g('Files', r.files.map(function (x) { return '<a href="#/drive/q/' + encodeURIComponent(x.f.name) + '">' + icon('file') + '<span>' + esc(x.f.name) + '<small>' + esc(x.where) + '</small></span></a>'; }));
    box.innerHTML = html || '<div class="sg-none">Nothing found for “' + esc(q) + '”.</div>';
    box.hidden = false;
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'gsearch') drawSearch(e.target.value); });
  document.addEventListener('keydown', function (e) {
    if (e.target.id === 'gsearch') {
      if (e.key === 'Enter') { var a = document.querySelector('#sres a'); if (a) { location.hash = a.getAttribute('href'); e.target.blur(); } }
      if (e.key === 'Escape') { e.target.value = ''; drawSearch(''); e.target.blur(); }
      return;
    }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.getElementById('gsearch')) { e.preventDefault(); document.getElementById('gsearch').focus(); }
  });
  document.addEventListener('click', function (e) {
    var box = document.getElementById('sres');
    if (box && !box.hidden && !e.target.closest('.tsearch')) box.hidden = true;
    if (box && e.target.closest('#sres a')) { box.hidden = true; var gs = document.getElementById('gsearch'); if (gs) gs.value = ''; }
    if (document.body.classList.contains('side-open') && e.target.closest('#side a')) document.body.classList.remove('side-open');
    if (e.target.classList && e.target.classList.contains('scrim')) document.body.classList.remove('side-open');
  });

  /* ---------- routing ---------- */
  var ALIAS = { plan: 'calendar', modules: 'library', courses: 'library' };
  function route() {
    var raw = (location.hash || '#/home').replace(/^#\/?/, ''), anchor = '';
    if (raw.indexOf('#') >= 0) { anchor = raw.slice(raw.indexOf('#') + 1); raw = raw.slice(0, raw.indexOf('#')); }
    var parts = (raw || 'home').split('/').map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
    var v = ALIAS[parts[0]] || parts[0];
    if (!V[v]) v = 'home';
    return { v: v, args: parts.slice(1), anchor: anchor };
  }
  SR.route = route;
  var app = document.getElementById('app');
  var render = SR.render = function (keepScroll) {
    if (!SR.D) return;
    var r = route();
    /* old links: #/module/<id>… is now #/course/<id>…, and #/module/id#g-goal opens the assignment */
    if (/^#\/?module\//.test(location.hash)) {
      var rest = location.hash.replace(/^#\/?module\//, ''), anc = '';
      if (rest.indexOf('#') >= 0) { anc = rest.slice(rest.indexOf('#') + 1); rest = rest.slice(0, rest.indexOf('#')); }
      history.replaceState(null, '', '#/course/' + rest + (anc.indexOf('g-') === 0 ? '/a/' + anc.slice(2) : ''));
      r = route();
    }
    UI.crumbs = [];
    var y = window.scrollY, html;
    try { html = V[r.v].apply(null, r.args); } catch (err) { console.error(err); html = SR.empty('Something went wrong showing this page. ' + esc(err.message)); }
    app.innerHTML = '<div class="page ' + (keepScroll ? '' : 'view') + ' pg-' + r.v + '">' + html + '</div>';
    drawShell();
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
    loadImages();
    if (SR.afterRender) SR.afterRender(r);
    document.title = (UI.crumbs.length ? UI.crumbs[UI.crumbs.length - 1][0] + ' · ' : '') + 'Shedonist Resource';
  };
  window.addEventListener('hashchange', function () { UI.edit = null; if (SR.D) render(false); });

  /* ---------- event wiring ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !SR.D || b.disabled) return;
    var fn = A[b.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(b, b.getAttribute('data-id')); }
  });
  document.addEventListener('change', function (e) {
    if (!SR.D) return;
    if (e.target.id === 'monthpick') return setMonth(e.target.value);
    var up = e.target.closest('[data-upload]');
    if (up && up.files && up.files.length) { doUpload(up.getAttribute('data-upload'), up.files); up.value = ''; return; }
    var fns = SR.changeHandlers || [];
    for (var i = 0; i < fns.length; i++) if (fns[i](e) === true) return;
    if (SR.onChange) SR.onChange(e);
  });
  SR.changeHandlers = [];
  /* drag and drop onto any drop zone */
  ['dragenter', 'dragover'].forEach(function (t) {
    document.addEventListener(t, function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.add('over'); });
  });
  document.addEventListener('dragleave', function (e) { var z = e.target.closest && e.target.closest('[data-drop]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  document.addEventListener('drop', function (e) {
    var z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return;
    e.preventDefault(); z.classList.remove('over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) doUpload(z.getAttribute('data-drop'), e.dataTransfer.files);
  });
  /* remember which collapsible groups are open */
  document.addEventListener('toggle', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-open'); if (k) UI.open[k] = e.target.open; }, true);

  Store.onStatus(function (st, text) {
    paintSync();
    var s2 = document.getElementById('syncstate'); if (s2) s2.textContent = text;
    if (st === 'error') toast(text);
  });

  /* ---------- entry & connect ---------- */
  function entry() {
    document.body.style.overflow = 'hidden';
    var el = document.createElement('div');
    el.className = 'entry';
    el.innerHTML = '<div class="cover"><h1 class="cover-t"><span>Shedonist</span><span>Resource</span></h1>' +
      '<img class="cover-art" src="img/lily.webp" alt="">' +
      '<div class="cover-foot"><div><p class="sig">Personal Sovereignty</p><p class="cover-l">A private curriculum, December 2026 to April 2031. Seven schools, one course in each, every month.</p></div>' +
      '<button class="btn dark-btn big" id="indulge" type="button">Indulge <span class="heart">&lt;3</span></button></div></div>';
    document.body.appendChild(el);
    document.getElementById('indulge').addEventListener('click', function () {
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); document.body.style.overflow = ''; start(); }, 650);
    });
  }

  function connect(err) {
    var cfg = Store.config() || { owner: 'mackenziefields', repo: 'shedonist-resource-data' };
    document.getElementById('shell').hidden = true;
    var dn = new Date(), stampName = dn.getFullYear() + '-' + pad(dn.getMonth() + 1) + '-' + pad(dn.getDate()) + ' ' + pad(dn.getHours()) + pad(dn.getMinutes());
    var keyUrl = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('Shedonist Resource ' + stampName) + '&expires_in=none' +
      '&description=' + encodeURIComponent('Lets my Shedonist Resource site read and save my private data repo.') +
      '&target_name=' + encodeURIComponent(cfg.owner) + '&contents=write';
    var box = document.getElementById('connect');
    box.hidden = false;
    box.innerHTML = '<div class="connect"><div class="connect-art"><img src="img/figure.jpg" alt=""></div><div class="connect-form">' +
      '<div class="kicker">One-time setup on this device</div><h1>Connect privately</h1>' +
      '<p>Your curriculum and progress live in a private GitHub repo. Paste a key so this device can open and save them. The key stays in this browser only.</p>' +
      '<ol><li><a href="' + keyUrl + '" target="_blank" rel="noopener">Make a key on GitHub ↗</a>. Under <b>Repository access</b> choose <b>Only select repositories</b> and pick <b>' + esc(cfg.repo) + '</b>. Leave <b>Contents: Read and write</b> on.</li>' +
      '<li>Click <b>Generate token</b>, copy it, and paste it below.</li></ol>' +
      '<label class="flabel" for="c-key">Key</label><input class="input" id="c-key" type="password" autocomplete="off" placeholder="github_pat_…">' +
      '<details class="more"><summary>Repo details</summary>' +
      '<label class="flabel" for="c-owner">GitHub username</label><input class="input" id="c-owner" value="' + esc(cfg.owner) + '">' +
      '<label class="flabel" for="c-repo">Data repo</label><input class="input" id="c-repo" value="' + esc(cfg.repo) + '"></details>' +
      (err ? '<p class="err">' + esc(err) + '</p>' : '') +
      '<div style="margin-top:24px"><button class="btn" id="c-go">Connect</button></div></div></div>';
    document.getElementById('c-go').addEventListener('click', function () {
      var c = { owner: document.getElementById('c-owner').value.trim(), repo: document.getElementById('c-repo').value.trim(), token: document.getElementById('c-key').value.trim(), branch: 'main', path: 'data.json' };
      if (!c.token) return connect('Paste your key first.');
      this.disabled = true; this.textContent = 'Checking…';
      Store.test(c).then(function () { Store.setConfig(c); start(); }).catch(function (e) { connect(e.message || 'Something went wrong.'); });
    });
  }

  function start() {
    if (!Store.config()) return connect();
    document.getElementById('connect').hidden = true;
    var shell = document.getElementById('shell');
    shell.hidden = false;
    document.body.classList.toggle('side-mini', pref('side') === 'mini');
    app.innerHTML = '<div class="loading">Opening your curriculum…</div>';
    Store.load().then(function (data) {
      if (!data.format || !/\/(2|3)$/.test(data.format)) { app.innerHTML = '<div class="loading">Your data was saved by a newer version of this site. Reload the page to update.</div>'; return; }
      SR.D = migrate(data);
      try { UI.month = sessionStorage.getItem('sr.month') || null; } catch (e) {}
      if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/home');
      render(false);
    }).catch(function (e) {
      if (e.message === 'not-connected') return connect();
      connect(e.message);
    });
  }
  SR.start = start;

  document.addEventListener('DOMContentLoaded', function () {
    var h0 = location.hash.replace(/^#\/?/, '');
    if (!h0 || h0 === 'home') entry(); else start();
  });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
})();
