/* Shedonist Resource — pages: Dashboard, My Schools, a school, a course (one month) and its assignments,
 * Calendar, Course Library, My Sim and Settings. Weekly modules, the Harada Protocol, the Sovereignty
 * Ledger and capacity modes are in v5.js. */
(function () {
  'use strict';
  var SR = window.SR, V = SR.V, A = SR.acts, UI = SR.UI, esc = SR.esc, icon = SR.icon;
  function D() { return SR.D; }
  var school = SR.school, mod = SR.mod, modsOf = SR.modsOf, modAt = SR.modAt, monthMods = SR.monthMods, complete = SR.complete, goalsDone = SR.goalsDone;
  var ymLabel = SR.ymLabel, ymLong = SR.ymLong, short = SR.short, save = SR.save, toast = SR.toast, bar = SR.bar;
  function render(k) { SR.render(k); }

  /* ============ shared module helpers ============ */
  function evidenceLabel(g) {
    if (g.form) return g.evidence === 'both' ? 'Answer the required questions and upload proof' : 'Answer the required questions';
    return g.kind === 'demo' ? 'Write it up and upload proof' : g.evidence === 'write' ? 'Write it down' : g.evidence === 'upload' ? 'Upload proof' : 'Write or upload';
  }
  SR.evidenceLabel = evidenceLabel;
  /* the completion rules: unchanged for goals; assignments with a form need every required answer */
  function canComplete(g) {
    var hasText = (g.response || '').trim().length >= 10, hasFile = g.files.length > 0;
    if (g.form) { var ok = SR.formComplete ? SR.formComplete(g) : true; return g.evidence === 'both' ? ok && hasFile : ok; }
    if (g.kind === 'demo') return hasText && hasFile;
    return g.evidence === 'write' ? hasText : g.evidence === 'upload' ? hasFile : (hasText || hasFile);
  }
  SR.canComplete = canComplete;
  function earned(m) { return m.goals.reduce(function (a, g) { return a + (g.done ? g.points : 0); }, 0); }
  function worth(m) { return m.goals.reduce(function (a, g) { return a + g.points; }, 0); }
  function overdue(a) { return SR.lateness(a.m, a.g) === 'late'; }
  function dueText(a) { var l = SR.lateness(a.m, a.g); return a.g.done ? 'Done ' + SR.dateLabel(a.g.doneOn) : l === 'catchup' ? 'Catch up when ready' : (l === 'late' ? 'Was due ' : 'Due ') + SR.dateLabel(a.due); }
  function studioFor(code) { return SR.STUDIO.filter(function (x) { return x.school === code; }); }
  function aRow(a, o) {
    o = o || {};
    var st = SR.lateness(a.m, a.g);
    return '<a class="arow st-' + st + (a.g.kind === 'demo' ? ' demo' : '') + (a.g.title ? ' titled' : '') + '" href="' + SR.goalHref(a.m, a.g) + '">' +
      '<span class="adot">' + icon(a.g.done ? 'check' : 'circle') + '</span>' +
      '<span class="at"><b>' + esc(SR.goalLabel(a.m, a.g)) + (o.module ? ' · ' + esc(a.m.title) : '') + '</b><span>' + esc(a.g.title ? (a.g.purpose || a.g.instructions || '') : a.g.text) + '</span></span>' +
      (o.school ? '<span class="acode">' + esc(short(a.m.school)) + '</span>' : '') +
      '<span class="adue">' + esc(dueText(a)) + '</span><span class="apts">+' + a.g.points + '</span></a>';
  }
  SR.aRow = aRow;
  function modRow(m, o) {
    o = o || {}; var st = SR.modStatus(m);
    return '<a class="mrow2 st-' + st.key + '" href="' + SR.modHref(m) + '">' + (o.cover ? '<span class="mr-c">' + SR.cover(m, 'module', m.num) + '</span>' : '') +
      '<span class="mr-m">' + esc(ymLabel(m.month)) + (m.mini ? '<em>mini</em>' : '') + '</span>' +
      '<span class="mr-t"><b>' + esc(m.title) + (m.subtitle ? ' · ' + esc(m.subtitle) : '') + '</b>' + (o.aim ? '<span>' + esc(m.aim) + '</span>' : '') + '</span>' +
      (o.school ? '<span class="mr-s">' + esc(short(m.school)) + '</span>' : '') +
      '<span class="mr-p">' + SR.dots(m) + '</span>' + SR.pill(st) + '</a>';
  }
  function modCard(m, o) {
    o = o || {}; var st = SR.modStatus(m);
    return '<a class="mcard2 st-' + st.key + '" href="' + SR.modHref(m) + '"><div class="mc-c">' + SR.cover(m, 'module', m.num) +
      '<span class="mc-chip">' + esc(o.school ? short(m.school) : ymLabel(m.month)) + '</span></div>' +
      '<div class="mc-b"><div class="mc-k">' + esc(o.school ? school(m.school).name : 'Course ' + m.num + (m.mini ? ' · mini' : '')) + '</div><h3>' + esc(m.title) + '</h3>' + (m.subtitle ? '<p class="small muted">' + esc(m.subtitle) + '</p>' : '') +
      '<div class="mc-f">' + SR.dots(m) + SR.pill(st) + '</div></div></a>';
  }

  /* ============ DASHBOARD ============ */
  var WIDGETS = SR.WIDGETS = { month: 'This month', today: 'Today’s capacity', upcoming: 'Upcoming assignments', harada: 'Harada priorities', ledger: 'Sovereignty Ledger', points: 'Aspiration points', needs: 'Daily needs', wants: 'Today’s wants' };
  var ORDER = ['today', 'upcoming', 'harada', 'ledger', 'points', 'needs', 'wants'];
  function dash() { var d = D().prefs.dash; d.hidden = d.hidden || []; d.collapsed = d.collapsed || []; d.order = (d.order || ORDER).filter(function (k) { return ORDER.indexOf(k) >= 0; }); ORDER.forEach(function (k, i) { if (d.order.indexOf(k) < 0) d.order.splice(Math.min(i, d.order.length), 0, k); }); return d; }

  function schoolCard(s, ym) {
    var cur = modAt(s.code, ym), done = SR.schoolDone(s.code), n = modsOf(s.code).length || 53;
    return '<article class="sch"><a class="sc-cover" href="' + SR.schoolHref(s.code) + '" aria-label="' + esc(s.name) + '">' + SR.cover(s, 'school') + '</a>' +
      '<div class="sc-b"><div class="sc-k"><span>' + esc(s.code) + '</span><span title="Courses complete">' + done + '/' + n + '</span></div>' +
      '<h3><a href="' + SR.schoolHref(s.code) + '">' + esc(s.name) + '</a></h3>' +
      '<p class="sc-d">' + esc(SR.firstSentence(s.about)) + '</p>' +
      (cur ? '<a class="sc-m" href="' + SR.modHref(cur) + '"><span>Course ' + cur.num + ' · ' + esc(SR.monthName(cur.month)) + (cur.mini ? ' · mini' : '') + '</span><b>' + esc(cur.title) + '</b>' + (cur.subtitle ? '<em>' + esc(cur.subtitle) + '</em>' : '') + '</a>' +
        (function () { var wn = SR.weekNow(cur.month), w = cur.weeks[wn - 1]; return '<a class="sc-w" href="' + SR.weekHref(cur, wn) + '"><span>Module ' + wn + '</span>' + esc(w.title || SR.weekLabel(cur.month, wn)) + '</a>'; })() +
        bar(SR.modPct(cur)) + '<div class="sc-f"><span>' + goalsDone(cur) + ' of ' + cur.goals.length + ' done</span><a class="resume" href="' + SR.weekHref(cur, SR.weekNow(cur.month)) + '">' + (goalsDone(cur) ? 'Resume' : 'Start') + ' ' + icon('right') + '</a></div>' : '<p class="sc-d muted">No course this month.</p>') +
      '</div></article>';
  }
  SR.schoolCard = schoolCard;

  function wMonth(ym) {
    var mods = monthMods(ym), all = 0, done = 0;
    mods.forEach(function (m) { all += m.goals.length; done += goalsDone(m); });
    return '<div class="wm-top"><b>' + done + '</b><span>of ' + all + ' assignments</span></div>' + bar(all ? 100 * done / all : 0) +
      '<div class="wm-list">' + mods.map(function (m) { return '<a href="' + SR.modHref(m) + '" title="' + esc(m.title) + '"><span>' + esc(short(m.school)) + '</span>' + bar(SR.modPct(m), 'thin') + '<em>' + goalsDone(m) + '/' + m.goals.length + '</em></a>'; }).join('') + '</div>' +
      '<div class="wm-f">' + SR.monthPoints(ym) + ' points earned · ' + mods.filter(complete).length + ' of ' + mods.length + ' courses complete</div>';
  }
  function wUpcoming() {
    var list = SR.upcoming();
    if (!list.length) return SR.empty('Nothing due this month. Lovely.');
    return '<div class="alist compact">' + list.slice(0, 6).map(function (a) { return aRow(a, { school: true }); }).join('') + '</div>' +
      (list.length > 6 ? '<div class="w-more">+' + (list.length - 6) + ' more this month</div>' : '');
  }
  function wPoints() {
    var b = SR.balance(), can = D().items.filter(function (i) { return i.type === 'Reward' && i.active && i.points <= b; }).length;
    return '<div class="wp"><div class="wp-n">' + b + '</div><div class="wp-l">points to spend</div></div>' + SR.meterHtml() +
      '<div class="w-more"><a href="#/sim">' + (can ? can + ' reward' + (can > 1 ? 's' : '') + ' within reach' : 'Rewards, wants and fears') + ' →</a></div>';
  }
  function wNeeds() { return needsForm(true); }
  function wWants() { return wfrList('Want', true) + '<div class="w-more"><a href="#/sim">All wants →</a></div>'; }
  function widget(k, body, o) {
    o = o || {}; var d = dash(), col = d.collapsed.indexOf(k) >= 0;
    return '<section class="widget w-' + k + (col ? ' collapsed' : '') + '"><div class="w-h"><button class="w-t" data-act="wcollapse" data-k="' + k + '" aria-expanded="' + !col + '">' + icon(col ? 'right' : 'down') + '<span>' + esc(WIDGETS[k]) + '</span></button>' + (o.right || '') + '</div>' +
      (col ? '' : '<div class="w-b">' + body + '</div>') + '</section>';
  }

  V.home = function () {
    var ym = SR.selYM(), info = SR.monthInfo(ym), d = dash();
    SR.crumbs([['Dashboard']]);
    var h = SR.head({ kicker: esc(ymLong(ym)) + (info.mini ? ' · mini courses' : '') + (ym !== SR.curYM() ? ' · <a href="#" data-act="thismonth">back to this month</a>' : ''),
      title: 'My Schools', actions: '<button class="btn ghost sm" data-act="customize">' + icon('settings') + '<span>Customize</span></button>' });
    if (UI.customize) h += customizePanel();
    h += '<div class="schools-grid">' + D().schools.map(function (s) { return schoolCard(s, ym); }).join('') +
      (d.hidden.indexOf('month') < 0 ? widget('month', wMonth(ym), { right: '<a class="w-link" href="#/calendar">Calendar</a>' }) : '') + '</div>';
    var fns = { upcoming: wUpcoming, points: wPoints, needs: wNeeds, wants: wWants };
    Object.keys(SR.extraWidgets || {}).forEach(function (k) { fns[k] = SR.extraWidgets[k]; });
    if (SR.dashTop) h = h.replace('<div class="schools-grid">', SR.dashTop() + '<div class="schools-grid">');
    var ws = d.order.filter(function (k) { return d.hidden.indexOf(k) < 0; });
    if (ws.length) h += '<div class="widgets">' + ws.map(function (k) { return widget(k, fns[k]()); }).join('') + '</div>';
    return h;
  };
  function customizePanel() {
    var d = dash(), keys = ['month'].concat(d.order);
    return SR.panel('Customize your dashboard', '<p class="muted small">Show, hide and reorder the widgets under your schools. This is saved with your data, so it follows you to every device.</p>' +
      '<ul class="custom">' + keys.map(function (k, i) {
        var on = d.hidden.indexOf(k) < 0;
        return '<li><label><input type="checkbox" data-wshow="' + k + '"' + (on ? ' checked' : '') + '><span>' + esc(WIDGETS[k]) + (k === 'month' ? ' <em class="muted">(sits beside your schools)</em>' : '') + '</span></label>' +
          (k === 'month' ? '' : '<span class="ord"><button class="iconbtn" data-act="wmove" data-k="' + k + '" data-d="-1" title="Move up"' + (i <= 1 ? ' disabled' : '') + '>' + icon('up') + '</button><button class="iconbtn" data-act="wmove" data-k="' + k + '" data-d="1" title="Move down"' + (i >= keys.length - 1 ? ' disabled' : '') + '>' + icon('down') + '</button></span>') + '</li>';
      }).join('') + '</ul>', { cls: 'customize', actions: '<button class="btn sm" data-act="customize">Done</button>' });
  }
  A.customize = function () { UI.customize = !UI.customize; render(true); };
  A.thismonth = function () { UI.month = null; try { sessionStorage.setItem('sr.month', ''); } catch (e) {} render(true); };
  A.wcollapse = function (b) { var d = dash(), k = b.getAttribute('data-k'), i = d.collapsed.indexOf(k); if (i >= 0) d.collapsed.splice(i, 1); else d.collapsed.push(k); save('Dashboard layout'); render(true); };
  A.wmove = function (b) {
    var d = dash(), k = b.getAttribute('data-k'), i = d.order.indexOf(k), j = i + (+b.getAttribute('data-d'));
    if (j < 0 || j >= d.order.length) return; d.order.splice(i, 1); d.order.splice(j, 0, k); save('Dashboard layout'); render(true);
  };
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-wshow]')) { var d = dash(), k = t.getAttribute('data-wshow'), i = d.hidden.indexOf(k); if (t.checked && i >= 0) d.hidden.splice(i, 1); if (!t.checked && i < 0) d.hidden.push(k); save('Dashboard layout'); render(true); return true; }
  });

  /* ============ Sim pieces (unchanged behaviour) ============ */
  function wfrList(type, compact) {
    var bal = SR.balance(), list = D().items.filter(function (i) { return i.type === type && i.active; });
    if (type === 'Reward') list = list.slice().sort(function (a, b) { return a.points - b.points; });
    var sign = type === 'Want' ? '+' : type === 'Fear' ? '−' : '';
    return '<ul class="wfr' + (compact ? ' compact' : '') + '">' + list.map(function (i) {
      var btn = type === 'Want' ? '<button class="btn sm ghost" data-act="fulfil" data-id="' + i.id + '">Done</button>'
        : type === 'Fear' ? '<button class="btn sm ghost" data-act="fulfil" data-id="' + i.id + '">Happened</button>'
        : '<button class="btn sm" data-act="fulfil" data-id="' + i.id + '"' + (bal < i.points ? ' disabled title="Not enough points yet"' : '') + '>Cash in</button>';
      var times = SR.timesOf(i.name);
      return '<li><span class="nm">' + esc(i.name) + (times ? '<small>× ' + times + '</small>' : '') + '</span><span class="pt">' + sign + i.points + '</span>' +
        '<span class="acts">' + btn + (compact ? '' : '<button class="iconbtn" title="Hide this card" data-act="hide" data-id="' + i.id + '">' + icon('x') + '</button>') + '</span></li>';
    }).join('') + '</ul>' +
    (compact ? '' : '<div class="addrow"><input class="input" id="new-' + type + '" placeholder="Add a ' + type.toLowerCase() + '…"><input class="input num" type="number" min="0" id="pts-' + type + '" value="10" aria-label="Points"><button class="btn sm" data-act="additem" data-type="' + type + '">Add</button></div>');
  }
  function nCls(v) { return v >= 7 ? 'hi' : v >= 4 ? 'mid' : 'lo'; }
  function segs(v) { var s = ''; for (var i = 1; i <= 10; i++) s += '<i class="' + (i <= v ? 'on' : '') + '"></i>'; return s; }
  function needsForm(compact) {
    var t = SR.today(), N = D().needs, todays = N.filter(function (n) { return n.date === t; })[0], last = todays || N[N.length - 1];
    UI.need = {}; D().needNames.forEach(function (n) { UI.need[n] = last ? (last.values[n] || 5) : 5; });
    return '<div class="needs' + (compact ? ' compact' : '') + '">' + D().needNames.map(function (n) {
      var v = UI.need[n];
      return '<div class="need"><label for="n-' + esc(n) + '">' + esc(n) + '</label><div class="nbar ' + nCls(v) + '" id="nb-' + esc(n) + '"><div class="segs">' + segs(v) + '</div>' +
        '<input type="range" min="1" max="10" value="' + v + '" id="n-' + esc(n) + '" data-need="' + esc(n) + '" aria-label="' + esc(n) + '"></div><span class="val" id="nv-' + esc(n) + '">' + v + '</span></div>';
    }).join('') + '</div><div class="needs-f"><button class="btn sm" data-act="saveneeds">' + (todays ? 'Update check-in' : 'Save check-in') + '</button><span class="muted small">' +
      (todays ? 'Checked in today ✓' : (last ? 'Last check-in ' + esc(SR.dateLabel(last.date)) : 'No check-ins yet')) + '</span></div>';
  }
  document.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('[data-need]');
    if (!r) return;
    var n = r.getAttribute('data-need'), v = +r.value; UI.need[n] = v;
    document.getElementById('nv-' + n).textContent = v;
    var b = document.getElementById('nb-' + n); b.className = 'nbar ' + nCls(v); b.querySelector('.segs').innerHTML = segs(v);
  });
  A.fulfil = function (b, id) {
    var it = D().items.filter(function (i) { return i.id === id; })[0]; if (!it) return;
    if (it.type === 'Reward' && SR.balance() < it.points) return toast('Not enough Aspiration points yet.');
    SR.ledgerAdd(it.type, it.name, it.type === 'Want' ? it.points : -it.points);
    save((it.type === 'Want' ? 'Want fulfilled: ' : it.type === 'Fear' ? 'Fear happened: ' : 'Reward cashed in: ') + it.name);
    render(true); toast(it.type === 'Want' ? '+' + it.points + ' · ' + it.name : it.type === 'Fear' ? 'Logged. Tomorrow is a fresh start.' : 'Enjoy it: ' + it.name);
  };
  A.undo = function (b, id) { D().ledger = D().ledger.filter(function (l) { return l.id !== id; }); D().removed = (D().removed || []).concat([id]); save('Undid a Sim entry'); render(true); toast('Undone'); };
  A.hide = function (b, id) {
    if (!b._armed) { b._armed = true; b.classList.add('armed'); b.title = 'Tap again to hide'; setTimeout(function () { b._armed = false; b.classList.remove('armed'); }, 2500); return toast('Tap × again to hide this card'); }
    D().items.forEach(function (i) { if (i.id === id) { i.active = false; i.t = Date.now(); } }); save('Hid a card'); render(true);
  };
  A.additem = function (b) {
    var type = b.getAttribute('data-type'), name = document.getElementById('new-' + type).value.trim(), pts = +document.getElementById('pts-' + type).value || 0;
    if (!name) return toast('Type a name first');
    D().items.push({ id: 'i' + Date.now().toString(36), type: type, name: name, points: pts, active: true, t: Date.now() });
    save('Added ' + type.toLowerCase() + ': ' + name); render(true);
  };
  A.saveneeds = function () {
    var d = SR.today(), vals = Object.assign({}, UI.need), ex = D().needs.filter(function (n) { return n.date === d; })[0];
    if (ex) { ex.values = vals; ex.t = Date.now(); } else D().needs.push({ date: d, values: vals, t: Date.now() });
    save('Needs check-in ' + d); render(true); toast('Needs saved for today');
  };

  /* ============ MY SCHOOLS ============ */
  V.schools = function () {
    var ym = SR.selYM(), view = SR.pref('view.schools') || 'grid';
    SR.crumbs([['My Schools']]);
    var h = SR.head({ kicker: 'Seven schools · one course a month, four weekly modules each · Dec 2026 to Apr 2031', title: 'My Schools', actions: SR.viewToggle('schools', view) });
    if (view === 'grid') return h + '<div class="schools-grid">' + D().schools.map(function (s) { return schoolCard(s, ym); }).join('') + '</div>';
    return h + '<div class="table slist">' + '<div class="tr th"><span></span><span>School</span><span>' + esc(ymLabel(ym)) + '</span><span>This month</span><span>Overall</span><span></span></div>' +
      D().schools.map(function (s) {
        var cur = modAt(s.code, ym), done = SR.schoolDone(s.code);
        return '<div class="tr"><a class="tc-c" href="' + SR.schoolHref(s.code) + '">' + SR.cover(s, 'school') + '</a><a class="tc-n" href="' + SR.schoolHref(s.code) + '"><b>' + esc(s.name) + '</b><span>' + esc(s.code) + '</span></a>' +
          '<span>' + (cur ? '<a href="' + SR.modHref(cur) + '">' + esc(cur.title) + '</a>' : '—') + '</span><span>' + (cur ? SR.dots(cur) : '') + '</span>' +
          '<span class="tc-p">' + bar(100 * done / 53, 'thin') + '<em>' + done + ' of 53</em></span><span>' + (cur ? '<a class="btn sm ghost" href="' + SR.modHref(cur, 'assignments') + '">Resume</a>' : '') + '</span></div>';
      }).join('') + '</div>';
  };

  /* ============ A SCHOOL ============ */
  V.school = function (code, tab) {
    var s = school(code); if (!s.arcs.length && !modsOf(code).length) return SR.empty('School not found.');
    tab = tab === 'modules' ? 'courses' : (tab || 'home');
    var mods = modsOf(code), done = SR.schoolDone(code), studio = studioFor(code);
    var allA = mods.reduce(function (a, m) { return a + m.goals.length; }, 0), doneA = mods.reduce(function (a, m) { return a + goalsDone(m); }, 0);
    var files = SR.allFiles().filter(function (x) { return x.school === code && x.kind !== 'media'; });
    var T = { home: 'Home', courses: 'Courses', syllabus: 'Syllabus', assignments: 'Assignments', pace: 'Pace', files: 'Files', studio: 'Studio' };
    SR.crumbs([['My Schools', '#/schools'], [s.name, SR.schoolHref(code)]].concat(tab !== 'home' ? [[T[tab] || tab]] : []));
    var h = SR.head({ cover: '<button class="coverbtn" data-act="cover" data-kind="school" data-id="' + esc(code) + '" title="Change cover">' + SR.cover(s, 'school') + '<span>' + icon('image2') + '</span></button>',
      kicker: esc(s.code) + ' · ' + mods.length + ' monthly courses · four weekly modules each', title: esc(s.name),
      sub: '<div class="hprog">' + bar(100 * done / (mods.length || 53)) + '<span>' + done + ' of ' + mods.length + ' courses complete · ' + doneA + ' of ' + allA + ' assignments</span></div>' });
    var items = [['home', 'Home', SR.schoolHref(code)], ['courses', 'Courses', SR.schoolHref(code, 'courses'), mods.length], ['syllabus', 'Syllabus', SR.schoolHref(code, 'syllabus')],
      ['assignments', 'Assignments', SR.schoolHref(code, 'assignments'), SR.upcoming(code).length || ''], ['pace', 'Pace', SR.schoolHref(code, 'pace')], ['files', 'Files', SR.schoolHref(code, 'files'), files.length || '']];
    if (studio.length) items.push(['studio', 'Studio', SR.schoolHref(code, 'studio')]);
    h += SR.tabs(items, tab);
    var fn = { home: schoolHome, courses: schoolModules, syllabus: schoolSyllabus, assignments: schoolAssignments, pace: schoolPace, files: schoolFiles, studio: schoolStudio }[tab] || schoolHome;
    return h + '<div class="tabbody">' + fn(s, mods, files) + '</div>';
  };

  function schoolHome(s, mods) {
    var ym = SR.selYM(), cur = modAt(s.code, ym), arc = cur ? cur.arc : s.arcs[0].name;
    var arcMods = mods.filter(function (m) { return m.arc === arc; }), arcDone = arcMods.filter(complete).length;
    var pts = mods.reduce(function (a, m) { return a + earned(m); }, 0), up = SR.upcoming(s.code);
    var about = UI.edit === 'school:' + s.code
      ? '<label class="flabel" for="es-name">School name</label><input class="input" id="es-name" value="' + esc(s.name) + '"><label class="flabel" for="es-about">Course introduction</label><textarea class="input" id="es-about" rows="5">' + esc(s.about) + '</textarea>' +
        '<div class="row gap"><button class="btn sm" data-act="saveschool" data-id="' + esc(s.code) + '">Save</button><button class="btn sm ghost" data-act="canceledit">Cancel</button></div>'
      : '<p class="lead">' + esc(s.about) + '</p>';
    var left = SR.panel('About this course', about, { actions: UI.edit === 'school:' + s.code ? '' : '<button class="iconbtn" data-act="editschool" data-id="' + esc(s.code) + '" title="Edit">' + icon('edit') + '</button>' });
    if (cur) left += SR.panel('Current course', '<div class="curmod"><a class="cm-c" href="' + SR.modHref(cur) + '">' + SR.cover(cur, 'module', cur.num) + '</a><div class="cm-b">' +
      '<div class="kicker">Course ' + cur.num + ' · ' + esc(ymLong(cur.month)) + ' · ' + esc(cur.arc) + '</div><h3><a href="' + SR.modHref(cur) + '">' + esc(cur.title) + '</a>' + (cur.subtitle ? ' <span class="subt">' + esc(cur.subtitle) + '</span>' : '') + '</h3><p>' + esc(cur.aim) + '</p>' +
      bar(SR.modPct(cur)) + '<div class="cm-f"><span>' + goalsDone(cur) + ' of ' + cur.goals.length + ' assignments · ' + earned(cur) + ' of ' + worth(cur) + ' points</span><a class="btn sm" href="' + SR.weekHref(cur, SR.weekNow(cur.month)) + '">' + (goalsDone(cur) ? 'Resume' : 'Start') + ' Module ' + SR.weekNow(cur.month) + '</a></div></div></div>' +
      (SR.weekStrip ? SR.weekStrip(cur) : ''));
    left += SR.panel('Upcoming assignments', up.length ? '<div class="alist">' + up.slice(0, 8).map(function (a) { return aRow(a, { module: true }); }).join('') + '</div>' : SR.empty('Nothing due by the end of ' + esc(ymLong(ym)) + '.'),
      { actions: '<a class="textlink" href="' + SR.schoolHref(s.code, 'assignments') + '">All assignments</a>' });
    var right = SR.panel('Progress', '<div class="stat"><b>' + SR.schoolDone(s.code) + '</b><span>of ' + mods.length + ' courses complete</span></div>' + bar(100 * SR.schoolDone(s.code) / mods.length) +
      '<div class="stat sm"><b>' + arcDone + '/' + arcMods.length + '</b><span>in the current arc, ' + esc(arc) + '</span></div><div class="stat sm"><b>' + pts + '</b><span>Aspiration points earned here</span></div>');
    right += SR.panel('Arcs', '<ol class="arcs">' + s.arcs.map(function (a) {
      var on = a.name === arc; return '<li class="' + (on ? 'on' : '') + '"><b>' + esc(a.name) + '</b><span>' + esc(ymLabel(a.start)) + (a.start !== a.end ? ' – ' + esc(ymLabel(a.end)) : '') + '</span></li>';
    }).join('') + '</ol>', { actions: '<a class="textlink" href="' + SR.schoolHref(s.code, 'courses') + '">Courses</a>' });
    if (SR.schoolHarada) right += SR.schoolHarada(s.code);
    var st = studioFor(s.code);
    if (st.length) right += SR.panel('Studio', st.map(function (x) { return '<a class="linkrow" href="#/studio/' + x.key + '">' + icon('studio') + '<span>' + esc(x.name) + '</span>' + icon('right') + '</a>'; }).join(''));
    return '<div class="cols"><div class="col-main">' + left + '</div><div class="col-side">' + right + '</div></div>';
  }
  A.editschool = function (b, id) { UI.edit = 'school:' + id; render(true); };
  A.saveschool = function (b, id) {
    var s = school(id), n = document.getElementById('es-name').value.trim(), a = document.getElementById('es-about').value.trim();
    if (n) s.name = n; s.about = a; s.t = Date.now(); UI.edit = null; save('Edited school: ' + s.name); render(true);
  };
  A.canceledit = function () { UI.edit = null; render(true); };

  function arcGroups(s, mods, rowFn, opts) {
    var ym = SR.selYM(), cur = modAt(s.code, ym), curArc = cur ? cur.arc : (s.arcs[0] || {}).name;
    return s.arcs.map(function (a) {
      var list = mods.filter(function (m) { return m.arc === a.name; }); if (!list.length) return '';
      var key = s.code + ':' + a.name, open = UI.open[key] != null ? UI.open[key] : (opts.all != null ? opts.all : a.name === curArc);
      return '<details class="group" data-open="' + esc(key) + '"' + (open ? ' open' : '') + '><summary><span class="g-t">' + icon('down', 'chev') + '<b>' + esc(a.name) + '</b>' + (a.name === curArc ? '<em class="pill st-now">Current arc</em>' : '') + '</span>' +
        '<span class="g-m">' + esc(ymLabel(a.start)) + (a.start !== a.end ? ' – ' + esc(ymLabel(a.end)) : '') + '</span><span class="g-c">' + list.filter(complete).length + ' of ' + list.length + ' complete</span></summary>' +
        '<div class="g-b">' + (a.summary ? '<p class="muted small g-s">' + esc(a.summary) + '</p>' : '') + rowFn(list) + '</div></details>';
    }).join('');
  }
  function schoolModules(s, mods) {
    var view = SR.pref('view.mods') || 'list';
    var tools = '<div class="toolbar"><div class="row gap"><button class="btn sm ghost" data-act="arcs" data-v="1" data-id="' + esc(s.code) + '">Expand all</button><button class="btn sm ghost" data-act="arcs" data-v="0" data-id="' + esc(s.code) + '">Collapse all</button></div>' + SR.viewToggle('mods', view) + '</div>';
    return tools + arcGroups(s, mods, function (list) {
      return view === 'grid' ? '<div class="mgrid">' + list.map(function (m) { return modCard(m); }).join('') + '</div>' : '<div class="mlist">' + list.map(function (m) { return modRow(m, { aim: true }); }).join('') + '</div>';
    }, {});
  }
  A.arcs = function (b, code) { var v = b.getAttribute('data-v') === '1'; school(code).arcs.forEach(function (a) { UI.open[code + ':' + a.name] = v; }); render(true); };

  function schoolSyllabus(s, mods) {
    var st = studioFor(s.code);
    var h = '<article class="doc"><div class="doc-a"><button class="btn sm ghost" data-act="print">' + icon('print') + '<span>Print</span></button></div>' +
      '<div class="kicker">' + esc(s.code) + ' · Syllabus</div><h2 class="doc-t">' + esc(s.name) + '</h2><p class="lead">' + esc(s.about) + '</p>' +
      '<h3>How this school works</h3><ul class="plain"><li>One course a month, December 2026 to April 2031: ' + mods.length + ' in all, ' + mods.filter(function (m) { return m.mini; }).length + ' of them lighter mini courses.</li>' +
      '<li>Each course has exactly four weekly modules: Week 1 is days 1–7, Week 2 days 8–14, Week 3 days 15–21 and Week 4 day 22 to the end of the month.</li>' +
      '<li>The first course is Harm Reduction: an honest audit, then naming what causes harm, small stabilizing steps, and an evaluation against your own baseline.</li>' +
      '<li>Assignments earn Aspiration points to spend on Rewards in My Sim. Some advance actions in the Harada Protocol, and substantive work can be recorded in the Sovereignty Ledger.</li>' +
      '<li>The pace is a plan, not a rule. Maintenance, Standard and Expansion modes let the plan bend to your capacity, and moving work to next week never erases progress.</li>' + (st.length ? '<li>Studio tools for this school: ' + st.map(function (x) { return esc(x.name); }).join(', ') + '.</li>' : '') + '</ul>' +
      '<h3>Course schedule</h3>';
    s.arcs.forEach(function (a) {
      var list = mods.filter(function (m) { return m.arc === a.name; });
      h += '<section class="doc-arc"><h4>' + esc(a.name) + ' <span>' + esc(ymLabel(a.start)) + (a.start !== a.end ? ' – ' + esc(ymLabel(a.end)) : '') + '</span></h4>' + (a.summary ? '<p>' + esc(a.summary) + '</p>' : '') +
        '<table class="doc-tbl"><tbody>' + list.map(function (m) { return '<tr><td>' + esc(ymLabel(m.month)) + '</td><td><a href="' + SR.modHref(m) + '">' + esc(m.title) + (m.subtitle ? ': ' + esc(m.subtitle) : '') + '</a>' + (m.mini ? ' <em>mini</em>' : '') + '<br><span>' + esc(m.aim) + '</span>' +
          (m.weeks.some(function (w) { return w.title; }) ? '<ol class="doc-weeks">' + m.weeks.map(function (w) { return '<li><a href="' + SR.weekHref(m, w.n) + '">' + esc(w.title || 'Week ' + w.n) + '</a></li>'; }).join('') + '</ol>' : '') + '</td></tr>'; }).join('') + '</tbody></table></section>';
    });
    return h + '</article>';
  }
  A.print = function () { window.print(); };

  function schoolAssignments(s, mods) {
    var f = UI.sa || 'open', yr = UI.saYear || SR.selYM().slice(0, 4), end = SR.selYM() + '-31';
    var years = []; mods.forEach(function (m) { var y = m.month.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    var list = SR.assignments(function (a) {
      if (a.m.school !== s.code) return false;
      if (f === 'open') return !a.g.done && a.due <= end;
      if (f === 'done') return a.g.done;
      return a.m.month.slice(0, 4) === yr;
    });
    if (f === 'done') list.reverse();
    var tools = '<div class="toolbar"><div class="chips">' + [['open', 'Upcoming & overdue'], ['done', 'Completed'], ['all', 'All by year']].map(function (x) {
      return '<button class="chip ' + (f === x[0] ? 'on' : '') + '" data-act="sa" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (f === 'all' ? '<div class="chips">' + years.map(function (y) { return '<button class="chip ' + (y === yr ? 'on' : '') + '" data-act="sayear" data-v="' + y + '">' + y + '</button>'; }).join('') + '</div>' : '') + '</div>';
    if (!list.length) return tools + SR.empty(f === 'open' ? 'Nothing due by the end of ' + esc(ymLong(SR.selYM())) + '. Pick a later month in the top bar to look ahead.' : f === 'done' ? 'No completed assignments yet.' : 'No assignments in ' + yr + ' yet.');
    if (f !== 'all') return tools + '<div class="alist">' + list.map(function (a) { return aRow(a, { module: true }); }).join('') + '</div>';
    var out = '', lastM = '';
    list.forEach(function (a) { if (a.m.month !== lastM) { out += (lastM ? '</div>' : '') + '<h3 class="month-h">' + esc(ymLong(a.m.month)) + ' · <a href="' + SR.modHref(a.m) + '">' + esc(a.m.title) + '</a></h3><div class="alist">'; lastM = a.m.month; } out += aRow(a); });
    return tools + out + '</div>';
  }
  A.sa = function (b) { UI.sa = b.getAttribute('data-v'); render(true); };
  A.sayear = function (b) { UI.saYear = b.getAttribute('data-v'); render(true); };

  function schoolPace(s, mods) {
    var h = '<p class="muted small intro">The whole plan, December 2026 to April 2031. Click ' + icon('edit') + ' to rename a course or change its aim. Each course’s four weekly modules are on its page.</p>';
    var years = []; mods.forEach(function (m) { var y = m.month.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    years.forEach(function (y) {
      var inY = mods.filter(function (m) { return m.month.slice(0, 4) === y; }), key = 'pace:' + s.code + ':' + y;
      var sy = SR.selYM().slice(0, 4), short1 = mods.filter(function (m) { return m.month.slice(0, 4) === sy; }).length < 4;
      var open = UI.open[key] != null ? UI.open[key] : (y === sy || (short1 && +y === +sy + 1));
      h += '<details class="group" data-open="' + esc(key) + '"' + (open ? ' open' : '') + '><summary><span class="g-t">' + icon('down', 'chev') + '<b>' + y + '</b></span><span class="g-m">' + inY.length + (inY.length === 1 ? ' month' : ' months') + '</span><span class="g-c">' + inY.filter(complete).length + ' complete</span></summary><div class="g-b">';
      var lastArc = '';
      inY.forEach(function (m) {
        if (m.arc !== lastArc) { var a = s.arcs.filter(function (x) { return x.name === m.arc; })[0] || {}; h += '<div class="pace-arc"><b>' + esc(m.arc) + '</b>' + (a.summary ? '<span>' + esc(a.summary) + '</span>' : '') + '</div>'; lastArc = m.arc; }
        if (UI.edit === 'pace:' + m.id) {
          h += '<div class="prow editing"><span class="pm">' + esc(ymLabel(m.month)) + '</span><div class="pe"><input class="input" id="ed-title" value="' + esc(m.title) + '" aria-label="Course title">' +
            '<textarea class="input" id="ed-aim" rows="2" aria-label="Aim">' + esc(m.aim) + '</textarea><div class="row gap"><button class="btn sm" data-act="savepace" data-id="' + m.id + '">Save</button><button class="btn sm ghost" data-act="canceledit">Cancel</button></div></div></div>';
        } else {
          var st = SR.modStatus(m);
          h += '<div class="prow st-' + st.key + '"><span class="pm">' + esc(ymLabel(m.month)) + (m.mini ? '<em>mini</em>' : '') + '</span><a class="pt" href="' + SR.modHref(m) + '"><b>' + esc(m.title) + '</b><span>' + esc(m.aim) + '</span></a>' +
            SR.pill(st) + '<button class="iconbtn" data-act="editpace" data-id="' + m.id + '" title="Edit">' + icon('edit') + '</button></div>';
        }
      });
      h += '</div></details>';
    });
    return h;
  }
  A.editpace = function (b, id) { UI.edit = 'pace:' + id; render(true); };
  A.savepace = function (b, id) {
    var m = mod(id), t = document.getElementById('ed-title').value.trim(), a = document.getElementById('ed-aim').value.trim();
    if (t) m.title = t; m.aim = a; m.t = Date.now(); UI.edit = null; save('Edited pace: ' + m.title); render(true);
  };

  function schoolFiles(s, mods, files) {
    var view = SR.pref('view.files') || 'grid';
    var h = '<div class="toolbar"><p class="muted small">Everything from this school’s courses (personal files and assignment evidence), plus files kept at school level. Readings &amp; Media live in <a href="#/drive/resources">Resources</a>.</p>' +
      '<div class="row gap">' + SR.viewToggle('files', view) + '<a class="btn sm ghost" href="#/drive/s/' + encodeURIComponent(s.code) + '">' + icon('drive') + '<span>Open in My Drive</span></a></div></div>';
    h += SR.dropzone('drive:s:' + s.code, 'Drop files here to keep them at school level, or');
    files = files.slice().sort(function (a, b) { return (b.f.added || '') < (a.f.added || '') ? -1 : 1; });
    return h + (files.length ? SR.fileView(files, { view: view, where: true }) : SR.empty('No files yet. Files you add to a course, or attach to an assignment, gather here.'));
  }
  function schoolStudio(s) {
    return '<div class="mgrid">' + studioFor(s.code).map(function (x, i) { return studioCard(x, i); }).join('') + '</div>' +
      '<p class="muted small" style="margin-top:16px">Studio tools stay available after their courses end. They’re yours to keep using.</p>';
  }
  function studioCard(x, i) {
    return '<a class="mcard2" href="#/studio/' + x.key + '"><div class="mc-c">' + SR.art(x.art, i + 2) + '<span class="mc-chip">' + esc(short(x.school)) + '</span></div><div class="mc-b"><div class="mc-k">Studio</div><h3>' + esc(x.name) + '</h3><p class="small muted">' + esc(x.cap) + '</p></div></a>';
  }
  SR.studioCard = studioCard;

  /* ============ A COURSE (one month, four weekly modules) ============ */
  V.course = function (id, tab, gid) {
    var m = mod(id); if (!m) return SR.empty('Course not found.');
    var s = school(m.school), mods = modsOf(m.school), idx = mods.indexOf(m), prev = mods[idx - 1], next = mods[idx + 1], studio = studioFor(m.school);
    if (tab === 'a' && gid) return SR.assignmentView ? SR.assignmentView(m, gid) : assignmentView(m, gid);
    if (tab === 'w' && gid) return SR.weekView(m, +gid);
    tab = tab || 'overview';
    var T = { overview: 'Overview', modules: 'Modules', readings: 'Readings & Media', assignments: 'Assignments', files: 'Files', notes: 'Notes', studio: 'Studio' };
    SR.crumbs([['My Schools', '#/schools'], [s.name, SR.schoolHref(s.code)], [m.title, SR.modHref(m)]].concat(tab !== 'overview' ? [[T[tab] || tab]] : []));
    var editing = UI.edit === 'mod:' + m.id;
    var h = modHead(m, s, prev, next, editing);
    var evCount = m.goals.reduce(function (a, g) { return a + g.files.length; }, 0);
    var items = [['overview', 'Overview', SR.modHref(m)], ['modules', 'Modules', SR.modHref(m, 'modules'), 4], ['readings', 'Readings & Media', SR.modHref(m, 'readings'), m.readings.length + m.links.length + m.media.length || ''],
      ['assignments', 'Assignments', SR.modHref(m, 'assignments'), m.goals.length ? goalsDone(m) + '/' + m.goals.length : ''], ['files', 'Files', SR.modHref(m, 'files'), m.files.length + evCount + m.media.length || ''],
      ['notes', 'Notes', SR.modHref(m, 'notes')]];
    if (studio.length) items.push(['studio', 'Studio', SR.modHref(m, 'studio')]);
    h += SR.tabs(items, tab);
    var fn = { overview: modOverview, modules: function (m) { return SR.courseWeeks(m); }, readings: modReadings, assignments: modAssignments, files: modFiles, notes: modNotes, studio: modStudio }[tab] || modOverview;
    return h + '<div class="tabbody">' + fn(m, s, editing) + '</div>';
  };
  function modHead(m, s, prev, next, editing) {
    return SR.head({ cover: '<button class="coverbtn" data-act="cover" data-kind="module" data-id="' + m.id + '" title="Change cover">' + SR.cover(m, 'module', m.num) + '<span>' + icon('image2') + '</span></button>',
      kicker: '<a href="' + SR.schoolHref(s.code) + '">' + esc(s.name) + '</a> · ' + esc(s.code) + ' · Course ' + m.num + ' of ' + SR.modsOf(s.code).length + ' · ' + esc(ymLong(m.month)) + (m.mini ? ' · mini' : ''),
      title: esc(m.title) + (m.subtitle ? ' <span class="subt">' + esc(m.subtitle) + '</span>' : ''),
      sub: (m.milestone && SR.milestoneBanner ? SR.milestoneBanner(m) : '') + '<div class="hprog">' + bar(SR.modPct(m)) + '<span>' + (m.goals.length ? goalsDone(m) + ' of ' + m.goals.length + ' assignments · ' + earned(m) + ' of ' + worth(m) + ' points' : 'Outline course: four weekly modules ready for your own plan') + '</span>' + SR.pill(SR.modStatus(m)) + '</div>',
      actions: '<div class="pager">' + (prev ? '<a class="btn sm ghost" href="' + SR.modHref(prev) + '" title="' + esc(prev.title) + '">' + icon('left') + '<span>' + esc(SR.MONTHS[+prev.month.slice(5) - 1]) + '</span></a>' : '') +
        (next ? '<a class="btn sm ghost" href="' + SR.modHref(next) + '" title="' + esc(next.title) + '"><span>' + esc(SR.MONTHS[+next.month.slice(5) - 1]) + '</span>' + icon('right') + '</a>' : '') + '</div>' +
        '<button class="btn sm ' + (editing ? '' : 'ghost') + '" data-act="editmod" data-id="' + m.id + '">' + icon('edit') + '<span>' + (editing ? 'Editing' : 'Edit') + '</span></button>' });
  }
  A.editmod = function (b, id) { UI.edit = UI.edit === 'mod:' + id ? null : 'mod:' + id; render(true); };

  function listBlock(arr, empty) { return arr.length ? '<ul class="bullets">' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="muted small">' + empty + '</p>'; }
  function modOverview(m, s, editing) {
    var main;
    if (editing) {
      main = SR.panel('Edit course', '<div class="form">' +
        '<label class="flabel" for="em-title">Title</label><input class="input" id="em-title" value="' + esc(m.title) + '">' +
        '<label class="flabel" for="em-aim">Purpose (one line)</label><input class="input" id="em-aim" value="' + esc(m.aim) + '">' +
        '<label class="flabel" for="em-overview">Overview</label><textarea class="input" id="em-overview" rows="4">' + esc(m.overview || '') + '</textarea>' +
        '<label class="flabel" for="em-obj">Learning objectives <span class="muted">(one per line)</span></label><textarea class="input" id="em-obj" rows="4">' + esc(m.objectives.join('\n')) + '</textarea>' +
        '<label class="flabel" for="em-ideas">Key concepts <span class="muted">(one per line)</span></label><textarea class="input" id="em-ideas" rows="4">' + esc(m.ideas.join('\n')) + '</textarea>' +
        m.weeks.map(function (w) { return '<label class="flabel" for="em-w' + w.n + '">Module ' + w.n + ' title <span class="muted">(' + esc(SR.weekLabel(m.month, w.n)) + ')</span></label><input class="input" id="em-w' + w.n + '" value="' + esc(w.title || '') + '">'; }).join('') +
        '<label class="flabel" for="em-refl">Reflection prompt</label><textarea class="input" id="em-refl" rows="2">' + esc(m.reflection || '') + '</textarea>' +
        '<p class="muted small">Assignment wording can be edited on each assignment while Edit is on. Readings are added on the Readings &amp; Media tab.</p>' +
        '<div class="row gap"><button class="btn" data-act="savemod" data-id="' + m.id + '">Save changes</button><button class="btn ghost" data-act="canceledit">Cancel</button></div></div>');
    } else {
      main = SR.panel('Purpose', '<p class="lead">' + esc(m.aim) + '</p>' + (m.overview ? '<p>' + esc(m.overview) + '</p>' : '<div class="note">This course is an outline for now. You can already name its four weekly modules (turn on Edit), add readings, upload files and keep notes. Harada-linked assignments placed in this month appear in its modules.</div>'));
      main += SR.panel('Learning objectives', listBlock(m.objectives, 'No objectives yet. Turn on Edit to add them.'));
      main += SR.panel('Key concepts', listBlock(m.ideas, 'No key concepts yet.'));
      if (m.reflection) main += SR.panel('Reflection', '<p class="reflect">' + esc(m.reflection) + '</p>');
    }
    var side = SR.panel('Weekly modules', SR.weekList(m), { actions: '<a class="textlink" href="' + SR.modHref(m, 'modules') + '">Open</a>' });
    side += SR.panel('Also in ' + esc(SR.monthName(m.month)), '<div class="mini-list">' + monthMods(m.month).filter(function (x) { return x.id !== m.id; }).map(function (x) {
      return '<a href="' + SR.modHref(x) + '"><b>' + esc(short(x.school)) + '</b><span>' + esc(x.title) + '</span>' + SR.dots(x) + '</a>'; }).join('') + '</div>');
    return '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  }
  function lines(id) { return document.getElementById(id).value.split('\n').map(function (x) { return x.trim(); }).filter(String); }
  A.savemod = function (b, id) {
    var m = mod(id), t = document.getElementById('em-title').value.trim();
    if (t) m.title = t;
    m.aim = document.getElementById('em-aim').value.trim(); m.overview = document.getElementById('em-overview').value.trim();
    m.objectives = lines('em-obj'); m.ideas = lines('em-ideas'); m.reflection = document.getElementById('em-refl').value.trim();
    m.weeks.forEach(function (w) { var el = document.getElementById('em-w' + w.n); if (el && el.value.trim() !== (w.title || '')) { w.title = el.value.trim(); w.t = Date.now(); } });
    m.pace = m.weeks.map(function (w) { return 'Week ' + w.n + ': ' + (w.title || ''); });
    m.t = Date.now(); UI.edit = null; save('Edited course: ' + m.title); render(true); toast('Course saved');
  };

  function readRow(m, key, inner, del) {
    var on = !!m.readDone[key];
    return '<li class="rd' + (on ? ' on' : '') + '"><label class="ck"><input type="checkbox" data-read="' + m.id + '" data-key="' + esc(key) + '"' + (on ? ' checked' : '') + '><span></span></label><div class="rd-t">' + inner + '</div>' + del + '</li>';
  }
  function modReadings(m) {
    var total = m.readings.length + m.links.length, readN = m.readings.filter(function (r) { return m.readDone['r:' + r]; }).length + m.links.filter(function (l) { return m.readDone['l:' + l.url]; }).length;
    var items = m.readings.map(function (r, i) { return readRow(m, 'r:' + r, '<span>' + esc(r) + '</span>', '<button class="iconbtn" data-act="delreading" data-id="' + m.id + '" data-i="' + i + '" title="Remove">' + icon('x') + '</button>'); })
      .concat(m.links.map(function (l, i) { return readRow(m, 'l:' + l.url, '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + icon('link') + esc(l.title || l.url) + '</a>', '<button class="iconbtn" data-act="dellink" data-id="' + m.id + '" data-i="' + i + '" title="Remove">' + icon('x') + '</button>'); }));
    var h = SR.panel('Assigned readings &amp; links', (items.length ? '<ul class="reads">' + items.join('') + '</ul>' : SR.empty('No readings yet.')) +
      '<div class="addrow"><input class="input" id="new-reading" placeholder="Add a reading: title and author…"><button class="btn sm ghost" data-act="addreading" data-id="' + m.id + '">Add reading</button></div>' +
      '<div class="addrow"><input class="input" id="new-link" placeholder="Paste a link to an article, video or page…"><button class="btn sm ghost" data-act="addlink" data-id="' + m.id + '">Add link</button></div>',
      { actions: total ? '<span class="muted small">' + readN + ' of ' + total + ' done</span>' : '' });
    var view = SR.pref('view.files') || 'grid';
    var media = m.media.map(function (f) { return SR.fileItem(f, 'media', m); });
    h += SR.panel('Uploaded resources', SR.dropzone('media:' + m.id, 'Drop PDFs, documents or images here, or') + (media.length ? SR.fileView(media, { view: view }) : ''),
      { actions: SR.viewToggle('files', view) });
    return h;
  }
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-read]')) { var m = mod(t.getAttribute('data-read')), k = t.getAttribute('data-key'); if (t.checked) m.readDone[k] = SR.today(); else delete m.readDone[k]; m.t = Date.now(); save('Reading progress: ' + m.title); render(true); return true; }
  });
  A.addreading = function (b, id) { var m = mod(id), v = document.getElementById('new-reading').value.trim(); if (!v) return toast('Type a reading first'); m.readings.push(v); m.t = Date.now(); save('Added reading'); render(true); };
  A.delreading = function (b, id) { var m = mod(id); m.readings.splice(+b.getAttribute('data-i'), 1); m.t = Date.now(); save('Removed reading'); render(true); };
  A.addlink = function (b, id) {
    var m = mod(id), v = document.getElementById('new-link').value.trim(); if (!v) return toast('Paste a link first');
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    m.links.push({ url: v, title: v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70), added: SR.stamp() }); m.t = Date.now(); save('Added link'); render(true);
  };
  A.dellink = function (b, id) { var m = mod(id); m.links.splice(+b.getAttribute('data-i'), 1); m.t = Date.now(); save('Removed link'); render(true); };

  function modAssignments(m) {
    if (!m.goals.length) return SR.empty('No assignments in this course yet. It is an outline: add your own plan in its modules’ notes.');
    return m.weeks.map(function (w) {
      return SR.panel('Module ' + w.n + (w.title ? ' · ' + esc(w.title) : ''), w.assignments.length ? '<div class="alist big">' + w.assignments.map(function (g) { return aRow({ m: m, g: g, due: SR.dueOf(m, g) }); }).join('') + '</div>' : '<p class="muted small">No assignments this week.</p>',
        { actions: '<a class="textlink" href="' + SR.weekHref(m, w.n) + '">' + esc(SR.weekLabel(m.month, w.n)) + '</a>' });
    }).join('') + '<p class="muted small">Open an assignment to see its instructions, do the work, attach evidence and mark it complete.' + (m.mini ? ' Mini month: lighter by design.' : '') + '</p>';
  }

  function assignmentView(m, gid) {
    var g = m.goals.filter(function (x) { return x.id === gid; })[0]; if (!g) return SR.empty('Assignment not found.');
    var s = school(m.school), label = SR.goalLabel(m, g), due = SR.dueOf(m, g), a = { m: m, g: g, due: due }, editing = UI.edit === 'mod:' + m.id;
    var i = m.goals.indexOf(g), prev = m.goals[i - 1], next = m.goals[i + 1], ok = canComplete(g);
    SR.crumbs([['My Schools', '#/schools'], [s.name, SR.schoolHref(s.code)], [m.title, SR.modHref(m)], ['Assignments', SR.modHref(m, 'assignments')], [label]]);
    var h = SR.head({ kicker: '<a href="' + SR.modHref(m, 'assignments') + '">' + icon('left') + ' ' + esc(m.title) + '</a> · ' + esc(s.code) + ' · ' + esc(ymLong(m.month)),
      title: esc(label) + ' <span class="pts-h">+' + g.points + '</span>',
      sub: '<div class="hprog"><span class="pill st-' + (g.done ? 'done' : overdue(a) ? 'late' : 'open') + '">' + (g.done ? 'Complete' : overdue(a) ? 'Overdue' : 'To do') + '</span><span>' + (g.done ? 'Done ' + esc(SR.dateLabel(g.doneOn)) : 'Due ' + esc(SR.dateLabel(due))) + ' · ' + esc(evidenceLabel(g)) + '</span></div>',
      actions: '<div class="pager">' + (prev ? '<a class="btn sm ghost" href="' + SR.goalHref(m, prev) + '">' + icon('left') + '<span>' + esc(SR.goalLabel(m, prev)) + '</span></a>' : '') +
        (next ? '<a class="btn sm ghost" href="' + SR.goalHref(m, next) + '"><span>' + esc(SR.goalLabel(m, next)) + '</span>' + icon('right') + '</a>' : '') + '</div>' });
    var instr = editing
      ? '<label class="flabel" for="eg-text">Instructions</label><textarea class="input" id="eg-text" rows="4">' + esc(g.text) + '</textarea>' +
        (g.kind === 'goal' ? '<label class="flabel" for="eg-ev">Evidence</label><select class="input" id="eg-ev">' + [['write', 'Write it down'], ['upload', 'Upload proof'], ['both', 'Write or upload']].map(function (o) { return '<option value="' + o[0] + '"' + ((g.evidence || 'both') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') +
        '<div class="row gap"><button class="btn sm" data-act="savegoal" data-id="' + g.id + '">Save wording</button><button class="btn sm ghost" data-act="canceledit">Done editing</button></div>'
      : '<p class="instr">' + esc(g.text) + '</p><p class="muted small">' + icon('task') + ' ' + esc(evidenceLabel(g)) + (g.kind === 'demo' ? ': both a written piece and at least one file.' : g.evidence === 'write' ? ': at least a few sentences.' : g.evidence === 'upload' ? ': attach at least one file.' : ': a few sentences, a file, or both.') + '</p>';
    var main = SR.panel('Instructions', instr, { cls: g.kind === 'demo' ? 'demo-panel' : '', actions: editing ? '' : '<button class="iconbtn" data-act="editmod" data-id="' + m.id + '" title="Edit wording">' + icon('edit') + '</button>' });
    var files = g.files.map(function (f) { return SR.fileItem(f, 'goal', m, g); });
    if (g.done) {
      main += SR.panel('Your work', '<div class="done-banner">' + icon('check') + '<span>Completed ' + esc(SR.dateLabel(g.doneOn)) + ' · +' + g.points + ' Aspiration points</span><button class="btn sm ghost" data-act="ungoal" data-id="' + g.id + '">Reopen</button></div>' +
        (g.response ? '<div class="resp">' + esc(g.response) + '</div>' : '') + (files.length ? SR.fileView(files, { view: 'grid', readonly: true }) : ''));
    } else {
      main += SR.panel('Your work', '<label class="flabel" for="resp-' + g.id + '">Response</label><textarea class="input" id="resp-' + g.id + '" data-goal-resp="' + g.id + '" rows="' + (g.kind === 'demo' ? 9 : 6) + '" placeholder="Write your response, notes or reflection…">' + esc(g.response || '') + '</textarea>' +
        '<div class="saved-note muted small" id="respstate">Saves as you type.</div>' +
        '<label class="flabel">Evidence files</label>' + (files.length ? SR.fileView(files, { view: 'grid' }) : '') + SR.dropzone('goal:' + g.id, 'Drop evidence here, or') +
        '<div class="complete-row"><button class="btn" data-act="goal" data-id="' + g.id + '"' + (ok ? '' : ' disabled title="' + esc(evidenceLabel(g)) + ' first"') + '>' + icon('check') + '<span>Mark complete · +' + g.points + '</span></button><span class="muted small" id="cannote">' + (ok ? 'Ready to complete.' : esc(evidenceLabel(g)) + ' first.') + '</span></div>');
    }
    var side = SR.panel('Due date', '<input class="input" type="date" data-due="' + g.id + '" value="' + esc(due) + '" aria-label="Due date">' +
      '<p class="muted small">' + (g.due ? 'Rescheduled. <button class="textlink" data-act="resetdue" data-id="' + g.id + '">Use the planned date</button>' : 'Planned date. Change it if you need more time.') + '</p>');
    var res = m.readings.map(function (r) { return '<li>' + esc(r) + '</li>'; }).concat(m.links.map(function (l) { return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.title || l.url) + ' ↗</a></li>'; }));
    side += SR.panel('Resources', (res.length ? '<ul class="bullets small">' + res.join('') + '</ul>' : '<p class="muted small">No readings yet.</p>') + '<a class="textlink" href="' + SR.modHref(m, 'readings') + '">Readings &amp; Media</a>');
    side += SR.panel('In this module', '<div class="alist compact">' + m.goals.map(function (x) { return aRow({ m: m, g: x, due: SR.dueOf(m, x) }); }).join('') + '</div>');
    return h + '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  }
  var respTimer;
  document.addEventListener('input', function (e) {
    var gr = e.target.closest && e.target.closest('[data-goal-resp]'); if (!gr) return;
    var x = SR.findGoal(gr.getAttribute('data-goal-resp')); if (!x) return;
    x.goal.response = gr.value; if (x.week) x.week.t = Date.now();
    var ok = canComplete(x.goal), btn = document.querySelector('[data-act="goal"][data-id="' + x.goal.id + '"]'); if (btn) btn.disabled = !ok;
    var cn = document.getElementById('cannote'); if (cn) cn.textContent = ok ? 'Ready to complete.' : evidenceLabel(x.goal) + ' first.';
    var st = document.getElementById('respstate'); if (st) st.textContent = 'Saving…';
    clearTimeout(respTimer);
    respTimer = setTimeout(function () { x.goal.t = Date.now(); x.mod.t = Date.now(); save('Assignment notes: ' + x.mod.title); var s2 = document.getElementById('respstate'); if (s2) s2.textContent = 'Saved.'; }, 1200);
  });
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-due]')) { var x = SR.findGoal(t.getAttribute('data-due')); if (x && t.value) { delete x.goal.due; if (t.value !== SR.dueOf(x.mod, x.goal)) x.goal.due = t.value; x.goal.t = Date.now(); x.mod.t = Date.now(); save('Rescheduled: ' + x.mod.title); render(true); toast('Due ' + SR.dateLabel(t.value)); } return true; }
  });
  A.resetdue = function (b, id) { var x = SR.findGoal(id); if (!x) return; delete x.goal.due; x.goal.t = Date.now(); x.mod.t = Date.now(); save('Due date reset: ' + x.mod.title); render(true); };
  A.savegoal = function (b, id) {
    var x = SR.findGoal(id); if (!x) return; var t = document.getElementById('eg-text').value.trim(); if (!t) return toast('Instructions can’t be empty');
    x.goal.text = t; var ev = document.getElementById('eg-ev'); if (ev) x.goal.evidence = ev.value; x.goal.t = Date.now(); x.mod.t = Date.now(); UI.edit = null; save('Edited assignment: ' + x.mod.title); render(true);
  };
  A.goal = function (b, id) {
    var x = SR.findGoal(id); if (!x) return; var g = x.goal, m = x.mod;
    var ta = document.querySelector('[data-goal-resp="' + id + '"]'); if (ta) g.response = ta.value;
    if (!canComplete(g)) return toast(evidenceLabel(g) + ' first.');
    clearTimeout(respTimer);
    g.done = true; g.doneOn = SR.today(); g.t = Date.now(); m.t = Date.now();
    SR.ledgerAdd(g.kind === 'demo' ? 'Demonstrate' : 'Goal', m.title + (g.kind === 'demo' ? ' · Demonstrate' : ' · Goal ' + (m.goals.indexOf(g) + 1)), g.points, g.id);
    save((g.kind === 'demo' ? 'Demonstrated: ' : 'Goal complete: ') + m.title);
    render(true); toast('+' + g.points + ' Aspiration points' + (complete(m) ? ' · Module complete ✦' : ''));
  };
  A.ungoal = function (b, id) {
    var x = SR.findGoal(id); if (!x) return;
    x.goal.done = false; x.goal.doneOn = ''; x.goal.t = Date.now(); x.mod.t = Date.now();
    var ids = D().ledger.filter(function (l) { return l.ref === id; }).map(function (l) { return l.id; });
    D().ledger = D().ledger.filter(function (l) { return l.ref !== id; }); D().removed = (D().removed || []).concat(ids);
    save('Reopened: ' + x.mod.title); render(true);
  };

  function modFiles(m) {
    var view = SR.pref('view.files') || 'grid';
    var personal = m.files.map(function (f) { return SR.fileItem(f, 'files', m); });
    var evidence = []; m.goals.forEach(function (g) { g.files.forEach(function (f) { evidence.push(SR.fileItem(f, 'goal', m, g)); }); });
    var media = m.media.map(function (f) { return SR.fileItem(f, 'media', m); });
    return '<div class="toolbar"><p class="muted small">Your notes, documents, sheets, plans and images for this course.</p><div class="row gap">' + SR.viewToggle('files', view) +
      '<a class="btn sm ghost" href="#/drive/m/' + m.id + '">' + icon('drive') + '<span>Open in My Drive</span></a></div></div>' +
      SR.panel('Personal files', SR.dropzone('files:' + m.id) + (personal.length ? SR.fileView(personal, { view: view }) : ''), { actions: '<span class="cnt">' + personal.length + '</span>' }) +
      SR.panel('Assignment evidence', evidence.length ? SR.fileView(evidence, { view: view, where: true }) : '<p class="muted small">Files you attach to an assignment appear here.</p>', { actions: '<span class="cnt">' + evidence.length + '</span>' }) +
      SR.panel('Readings &amp; Media', media.length ? SR.fileView(media, { view: view }) : '<p class="muted small">Upload resources on the <a href="' + SR.modHref(m, 'readings') + '">Readings &amp; Media</a> tab.</p>', { actions: '<span class="cnt">' + media.length + '</span>' });
  }
  var notesTimer;
  function modNotes(m) {
    return '<div class="notebook"><div class="nb-h"><span class="muted small">Your notebook for this course. It saves as you type.</span><span class="muted small" id="notestate">' + (m.notes ? 'Saved' : '') + '</span></div>' +
      '<textarea class="input nb" id="notes" data-notes="' + m.id + '" placeholder="Write anything: plans, thoughts, quotes, what worked…">' + esc(m.notes || '') + '</textarea></div>';
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-notes]')) return;
    var m = mod(t.getAttribute('data-notes')); if (!m) return;
    m.notes = t.value; var st = document.getElementById('notestate'); if (st) st.textContent = 'Saving…';
    clearTimeout(notesTimer);
    notesTimer = setTimeout(function () { m.t = Date.now(); save('Notes: ' + m.title); var s2 = document.getElementById('notestate'); if (s2) s2.textContent = 'Saved'; }, 1200);
  });
  function modStudio(m) {
    return '<p class="muted small" style="margin-bottom:14px">Tools for ' + esc(school(m.school).name) + '. They keep working after this course ends.</p><div class="mgrid">' + studioFor(m.school).map(function (x, i) { return studioCard(x, i); }).join('') + '</div>';
  }

  /* ---------- covers ---------- */
  A.cover = function (b) {
    var kind = b.getAttribute('data-kind'), id = b.getAttribute('data-id'), obj = kind === 'school' ? school(id) : mod(id);
    var cur = obj.cover || {};
    var body = '<p class="muted small">Upload your own image, or pick one of the Femme Vitale cut-outs.' + (kind === 'module' ? ' Courses use their school’s cover unless you choose one here.' : ' This also becomes the cover of the school’s courses, unless a course has its own.') + '</p>' +
      '<div class="cover-up">' + SR.dropzone('cover:' + kind + ':' + id, 'Drop an image here, or') + '</div>' +
      '<div class="cover-pick">' + Object.keys(SR.ART).map(function (k, i) { return '<button class="' + (cur.art === k ? 'on' : '') + '" data-act="setcover" data-kind="' + kind + '" data-id="' + esc(id) + '" data-art="' + k + '" title="' + k + '">' + SR.art(k, i) + '</button>'; }).join('') + '</div>';
    SR.modal('Cover for ' + esc(kind === 'school' ? obj.name : obj.title), body, { cls: 'wide', foot: (obj.cover ? '<button class="btn ghost sm" data-act="setcover" data-kind="' + kind + '" data-id="' + esc(id) + '" data-art="">Use the default</button>' : '') + '<button class="btn sm" data-act="closemodal">Done</button>' });
    var inp = document.querySelector('#modal input[type=file]'); if (inp) inp.setAttribute('accept', 'image/*');
  };
  A.setcover = function (b) {
    var kind = b.getAttribute('data-kind'), id = b.getAttribute('data-id'), k = b.getAttribute('data-art'), obj = kind === 'school' ? school(id) : mod(id);
    if (obj.cover && obj.cover.path) Store.deleteFile(obj.cover.path, obj.cover.sha).catch(function () {});
    if (k) obj.cover = { art: k }; else delete obj.cover;
    obj.t = Date.now(); save('Changed cover'); SR.closeModal(); render(true);
  };

  /* ============ CALENDAR (Month by Month) ============ */
  V.calendar = function () {
    var ym = SR.selYM();
    SR.crumbs([['Calendar']]);
    if (UI.calView === 'weeks' && SR.calendarWeeks) return SR.calendarWeeks(ym);
    var h = SR.head({ kicker: 'December 2026 to April 2031 · seven courses a month', title: 'Calendar', actions: SR.calToggle('months') + '<a class="btn sm ghost" href="#m-' + ym + '" data-act="jump" data-v="' + ym + '">' + icon('target') + '<span>Go to ' + esc(ymLabel(ym)) + '</span></a>' });
    var cols = D().schools;
    h += '<div class="cal-wrap"><table class="cal"><thead><tr><th>Month</th>' + cols.map(function (s) { return '<th title="' + esc(s.name) + '"><a href="' + SR.schoolHref(s.code) + '">' + esc(short(s.code)) + '<span>' + esc(s.name) + '</span></a></th>'; }).join('') + '</tr></thead><tbody>';
    var lastY = '';
    D().months.forEach(function (mi) {
      var y = mi.month.slice(0, 4);
      if (y !== lastY) { h += '<tr class="yr"><td colspan="' + (cols.length + 1) + '">' + y + '</td></tr>'; lastY = y; }
      var mods = cols.map(function (s) { return modAt(s.code, mi.month); }), doneN = mods.filter(function (m) { return m && complete(m); }).length;
      h += '<tr id="m-' + mi.month + '" class="' + (mi.month === ym ? 'sel ' : '') + (mi.month === SR.curYM() ? 'cur' : '') + '"><th><button class="cal-m" data-act="pickmonth" data-v="' + mi.month + '" title="Make this the selected month"><b>' + esc(SR.MONTHS[+mi.month.slice(5) - 1]) + '</b>' +
        '<span>' + doneN + '/7' + (mi.mini ? ' · mini' : '') + '</span></button></th>' +
        mods.map(function (m) { return '<td>' + (m ? '<a class="cal-c st-' + SR.modStatus(m).key + '" href="' + SR.modHref(m) + '">' + esc(m.title) + '<i style="width:' + SR.modPct(m) + '%"></i></a>' : '') + '</td>'; }).join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  };
  A.pickmonth = function (b) { UI.month = b.getAttribute('data-v') === SR.curYM() ? null : b.getAttribute('data-v'); try { sessionStorage.setItem('sr.month', UI.month || ''); } catch (e) {} render(true); toast('Selected month: ' + ymLong(b.getAttribute('data-v'))); };
  A.jump = function (b) { var el = document.getElementById('m-' + b.getAttribute('data-v')); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  SR.afterRender = function (r) {
    if (r.v === 'calendar') { var el = document.getElementById('m-' + SR.selYM()); if (el && !UI._calJumped) { UI._calJumped = true; setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 30); } }
    else UI._calJumped = false;
  };

  /* ============ MODULE LIBRARY ============ */
  V.library = function () {
    var f = UI.lib, yr = UI.libYear || SR.selYM().slice(0, 4), stf = UI.libStatus || '', view = SR.pref('view.lib') || 'list';
    SR.crumbs([['Course Library']]);
    var years = []; D().months.forEach(function (x) { var y = x.month.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    var list = D().modules.filter(function (m) { return m.month.slice(0, 4) === yr && (f === 'all' || m.school === f) && (!stf || SR.modStatus(m).key === stf); })
      .sort(function (a, b) { return a.month === b.month ? (a.school < b.school ? -1 : 1) : (a.month < b.month ? -1 : 1); });
    var h = SR.head({ kicker: D().modules.length + ' courses · seven a month · four weekly modules each', title: 'Course Library', actions: SR.viewToggle('lib', view) });
    h += '<div class="toolbar wrap"><div class="chips">' + ['all'].concat(D().schools.map(function (s) { return s.code; })).map(function (x) {
      return '<button class="chip ' + (x === f ? 'on' : '') + '" data-act="lib" data-f="' + x + '">' + (x === 'all' ? 'All schools' : esc(short(x))) + '</button>'; }).join('') + '</div>' +
      '<div class="row gap"><select class="input sm" data-lib="year" aria-label="Year">' + years.map(function (y) { return '<option' + (y === yr ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>' +
      '<select class="input sm" data-lib="status" aria-label="Status"><option value="">Any status</option>' + [['now', 'This month'], ['progress', 'In progress'], ['done', 'Complete'], ['open', 'Not started'], ['later', 'Upcoming']].map(function (o) { return '<option value="' + o[0] + '"' + (stf === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>';
    if (!list.length) return h + SR.empty('No courses match.');
    if (view === 'grid') return h + '<div class="mgrid">' + list.map(function (m) { return modCard(m, { school: true }); }).join('') + '</div>';
    return h + '<div class="mlist">' + list.map(function (m) { return modRow(m, { school: true, cover: true }); }).join('') + '</div>';
  };
  A.lib = function (b) { UI.lib = b.getAttribute('data-f'); render(true); };
  SR.changeHandlers.push(function (e) {
    var t = e.target; if (!t.matches('[data-lib]')) return;
    if (t.getAttribute('data-lib') === 'year') UI.libYear = t.value; else UI.libStatus = t.value; render(true); return true;
  });

  /* ============ MY SIM ============ */
  V.sim = function () {
    var total = D().modules.length, done = D().modules.filter(complete).length, m = SR.meter();
    SR.crumbs([['My Sim']]);
    var h = SR.head({ kicker: '<span class="plumbob"></span>' + esc(D().settings['Name'] || '') + ' · Personal Sovereignty', title: 'My Sim' });
    h += '<div class="simtop">' + SR.panel('Lifetime aspiration', '<h3 class="asp">' + esc(D().settings['Lifetime Aspiration'] || '') + '</h3><p class="muted">' + esc(D().settings['Lifetime Aspiration (details)'] || '') + '</p>' +
      bar(100 * done / total) + '<div class="small muted barlabel">' + done + ' of ' + total + ' courses complete</div><div class="chips">' + D().schools.map(function (s) { return '<a class="chip" href="' + SR.schoolHref(s.code) + '">' + esc(short(s.code)) + ' · ' + SR.schoolDone(s.code) + '/53</a>'; }).join('') + '</div>', { cls: 'blush' }) +
      SR.panel('Aspiration points', '<div class="wp big"><div class="wp-n">' + SR.balance() + '</div><div class="wp-l">points to spend on Rewards</div></div>' + SR.meterHtml() +
        '<p class="small muted" style="margin-top:12px">Completed assignments earn the points shown on them. Fears drain the meter, not your points. Meter over the last 7 days: Red below 0 · Green · Gold from ' + m.gold + ' · Platinum from ' + m.plat + '.</p>') + '</div>';
    h += '<div class="three">' + SR.panel('Wants', wfrList('Want')) + SR.panel('Fears', wfrList('Fear')) + SR.panel('Rewards', wfrList('Reward')) + '</div>';
    var recent = D().ledger.slice(-20).reverse(), lastNeeds = D().needs.slice(-10).reverse();
    h += '<div class="cols even">' + SR.panel('Daily needs', needsForm()) +
      SR.panel('Needs history', lastNeeds.length ? '<div class="tscroll"><table class="hist"><thead><tr><th>Date</th>' + D().needNames.map(function (n) { return '<th>' + esc(n.slice(0, 4)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lastNeeds.map(function (r) { return '<tr><td>' + esc(SR.dateLabel(r.date)) + '</td>' + D().needNames.map(function (n) { var v = r.values[n] || 0; return '<td class="nv ' + nCls(v) + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : SR.empty('No check-ins yet.')) + '</div>';
    h += SR.panel('Activity', recent.length ? '<table class="hist act"><tbody>' + recent.map(function (l) {
      return '<tr><td class="nowrap muted">' + esc(String(l.when).slice(5, 16)) + '</td><td>' + esc(l.item) + '</td><td class="muted">' + esc(l.type) + '</td><td class="num ' + (l.points < 0 ? 'neg' : 'posv') + '">' + (l.points > 0 ? '+' : '') + l.points + '</td><td>' +
        (l.ref ? '' : '<button class="textlink" data-act="undo" data-id="' + l.id + '">undo</button>') + '</td></tr>';
    }).join('') + '</tbody></table>' : SR.empty('Nothing yet.'));
    return h;
  };

  /* ============ SETTINGS ============ */
  V.settings = function () {
    var cfg = Store.config() || {}, theme = SR.pref('theme') || 'light';
    SR.crumbs([['Settings']]);
    var h = SR.head({ kicker: 'This device and your data', title: 'Settings' });
    h += '<div class="cols even">' + SR.panel('Appearance', '<div class="chips">' + [['light', 'Light (Femme Vitale)'], ['dark', 'Dark'], ['auto', 'Match this device']].map(function (t) {
      return '<button class="chip ' + (theme === t[0] ? 'on' : '') + '" data-act="theme" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<p class="muted small">Saved on this device only.</p><div class="chips" style="margin-top:12px"><button class="chip ' + (SR.pref('side') !== 'mini' ? 'on' : '') + '" data-act="sidepref" data-v="open">Full sidebar</button><button class="chip ' + (SR.pref('side') === 'mini' ? 'on' : '') + '" data-act="sidepref" data-v="mini">Icons only</button></div>') +
      SR.panel('Dashboard', '<p class="muted small">Choose and order the widgets under your schools.</p><a class="btn sm ghost" href="#/home" data-act="gocustom">Customize dashboard</a>') + '</div>';
    h += '<div class="cols even">' + SR.panel('Where your data lives', '<p>Your curriculum and progress are saved in <b>data.json</b>, and your uploads in the <b>files</b> folder, in your private GitHub repo <b>' + esc(cfg.owner + '/' + cfg.repo) + '</b>. Every save is kept as a version. This public site stores no personal content.</p>' +
      '<p class="small">Sync: <b id="syncstate">' + esc(Store.statusText || 'Up to date') + '</b></p><div class="row gap wrap"><a class="btn sm ghost" target="_blank" rel="noopener" href="https://github.com/' + esc(cfg.owner) + '/' + esc(cfg.repo) + '">' + icon('open') + '<span>Open data on GitHub</span></a></div>') +
      SR.panel('Backup &amp; export', '<p class="small">Keep copies that work without this app.</p><div class="exports">' +
        '<button class="linkrow" data-act="exportmd">' + icon('note') + '<span><b>Readable export</b><small>Every school, course, weekly module, assignment, answer, note, Harada action and Ledger entry as one text document (Markdown)</small></span>' + icon('download') + '</button>' +
        '<button class="linkrow" data-act="download">' + icon('file') + '<span><b>Data backup</b><small>data.json, for restoring everything exactly</small></span>' + icon('download') + '</button>' +
        '<a class="linkrow" target="_blank" rel="noopener" href="https://github.com/' + esc(cfg.owner) + '/' + esc(cfg.repo) + '/archive/refs/heads/' + esc(cfg.branch || 'main') + '.zip">' + icon('drive') + '<span><b>Everything, with all files</b><small>A zip of your private repo from GitHub (you need to be signed in to GitHub)</small></span>' + icon('download') + '</a></div>') + '</div>';
    h += SR.panel('This device', '<p>This device is connected with your key, stored only in this browser. To disconnect it, forget it below. Your data stays safe on GitHub.</p><button class="btn sm ghost" data-act="forget">Forget this device</button>');
    return h;
  };
  A.theme = function (b) { SR.pref('theme', b.getAttribute('data-v')); SR.applyTheme(); render(true); };
  A.sidepref = function (b) { SR.pref('side', b.getAttribute('data-v')); document.body.classList.toggle('side-mini', b.getAttribute('data-v') === 'mini'); render(true); };
  A.gocustom = function () { UI.customize = true; location.hash = '#/home'; };
  A.download = function () { Store.download(); };
  A.forget = function (b) { if (!b._armed) { b._armed = true; b.textContent = 'Tap again to forget this device'; return; } Store.forget(); location.hash = '#/'; location.reload(); };
  A.exportmd = function () {
    var d = D(), L = [], ln = function (s) { L.push(s == null ? '' : s); };
    ln('# Shedonist Resource — Personal Sovereignty'); ln(); ln('Exported ' + SR.stamp() + '. ' + (d.settings['Lifetime Aspiration'] || '')); ln();
    d.schools.forEach(function (s) {
      ln('# ' + s.name + ' (' + s.code + ')'); ln(); ln(s.about); ln();
      s.arcs.forEach(function (a) { ln('## Arc: ' + a.name + ' — ' + ymLabel(a.start) + (a.start !== a.end ? ' to ' + ymLabel(a.end) : '')); if (a.summary) { ln(); ln(a.summary); } ln();
        modsOf(s.code).filter(function (m) { return m.arc === a.name; }).forEach(function (m) {
          ln('### ' + ymLong(m.month) + ' · ' + m.title + (m.mini ? ' (mini)' : '') + (complete(m) ? ' ✓' : '')); ln(); if (m.aim) ln('*' + m.aim + '*'); if (m.overview) { ln(); ln(m.overview); }
          if (m.objectives.length) { ln(); ln('**Objectives**'); m.objectives.forEach(function (x) { ln('- ' + x); }); }
          if (m.ideas.length) { ln(); ln('**Key concepts**'); m.ideas.forEach(function (x) { ln('- ' + x); }); }
          if (m.pace.length) { ln(); ln('**Pace**'); m.pace.forEach(function (x) { ln('- ' + x); }); }
          if (m.readings.length || m.links.length) { ln(); ln('**Readings & links**'); m.readings.forEach(function (x) { ln('- ' + (m.readDone['r:' + x] ? '[x] ' : '[ ] ') + x); }); m.links.forEach(function (l) { ln('- ' + (m.readDone['l:' + l.url] ? '[x] ' : '[ ] ') + '[' + (l.title || l.url) + '](' + l.url + ')'); }); }
          m.weeks.forEach(function (w) {
            if (!w.assignments.length && !w.title && !w.notes) return;
            ln(); ln('#### Module ' + w.n + (w.title ? ': ' + w.title : '')); if (w.notes) { ln(); ln(w.notes); }
            w.assignments.forEach(function (g) { ln(); ln('**' + SR.goalLabel(m, g) + '** (+' + (g.points || 0) + ', ' + (g.done ? 'done ' + g.doneOn : 'due ' + SR.dueOf(m, g)) + (g.harada && g.harada.length ? ', Harada ' + g.harada.join(', ') : '') + '): ' + (g.instructions || g.text || ''));
              var at = SR.answersText ? SR.answersText(g) : ''; if (at) { ln(); ln(at); }
              if (g.response) { ln(); ln('> ' + g.response.replace(/\n/g, '\n> ')); } g.files.forEach(function (f) { ln('- File: ' + f.name + ' (' + f.path + ')'); }); });
          });
          if (m.files.length || m.media.length) { ln(); ln('**Files**'); m.media.concat(m.files).forEach(function (f) { ln('- ' + f.name + ' (' + f.path + ')'); }); }
          if (m.reflection) { ln(); ln('**Reflection:** ' + m.reflection); }
          if (m.notes) { ln(); ln('**My notes**'); ln(); ln(m.notes); }
          ln();
        });
      });
    });
    if (d.drive.length) { ln('# My Drive files'); d.drive.forEach(function (f) { ln('- ' + f.name + ' (' + f.path + ')'); }); ln(); }
    if (SR.exportExtra) SR.exportExtra(ln);
    ln('# My Sim'); ln(); ln('Points to spend: ' + SR.balance()); ln(); ln('## Activity'); d.ledger.forEach(function (l) { ln('- ' + l.when + ' · ' + l.type + ' · ' + l.item + ' · ' + (l.points > 0 ? '+' : '') + l.points); });
    var blob = new Blob([L.join('\n')], { type: 'text/markdown' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'shedonist-resource-export-' + SR.today() + '.md'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('Export downloaded');
  };
})();
