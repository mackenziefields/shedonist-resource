/* Shedonist Resource — version 5 pages and parts:
 * weekly modules, assignment workspaces with interactive audits, the Harada Protocol,
 * the Sovereignty Ledger, capacity modes, the week-by-week calendar and the April 2031 milestone.
 * No personal content lives here: every title, date and objective comes from your private data. */
(function () {
  'use strict';
  var SR = window.SR, V = SR.V, A = SR.acts, UI = SR.UI, esc = SR.esc, icon = SR.icon;
  function D() { return SR.D; }
  var school = SR.school, mod = SR.mod, short = SR.short, save = SR.save, toast = SR.toast, bar = SR.bar, ymLabel = SR.ymLabel, ymLong = SR.ymLong;
  function render(k) { SR.render(k); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  function addMonths(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); }
  function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(String); }
  function stOf(m, g) { return SR.lateness(m, g); }
  function wDone(w) { return w.assignments.filter(function (a) { return a.done; }).length; }

  /* ================= capacity modes ================= */
  var MODES = {
    maintenance: { label: 'Maintenance', icon: 'leaf', note: 'Low-capacity day. Do the smallest version of one thing, or simply rest. Nothing is lost.' },
    standard: { label: 'Standard', icon: 'circle', note: 'A normal day. Work through this week’s module at a comfortable pace.' },
    expansion: { label: 'Expansion', icon: 'bolt', note: 'Extra energy. Finish this week and look ahead, without borrowing from tomorrow’s rest.' }
  };
  SR.MODES = MODES;
  var modeToday = SR.modeToday = function () {
    var t = SR.today(), list = D().modes || [], e = list.filter(function (x) { return x.date === t; })[0];
    return e ? e.mode : 'standard';
  };
  A.setmode = function (b) {
    var t = SR.today(), v = b.getAttribute('data-v'), list = D().modes, e = list.filter(function (x) { return x.date === t; })[0];
    if (e) { e.mode = v; e.t = Date.now(); } else list.push({ date: t, mode: v, t: Date.now() });
    save('Capacity today: ' + MODES[v].label); render(true); toast(MODES[v].label + ' mode for today');
  };
  function modeChips(cur) {
    return '<div class="modes" role="group" aria-label="Capacity today">' + Object.keys(MODES).map(function (k) {
      return '<button class="mode m-' + k + (cur === k ? ' on' : '') + '" data-act="setmode" data-v="' + k + '" aria-pressed="' + (cur === k) + '">' + icon(MODES[k].icon) + '<span>' + MODES[k].label + '</span></button>';
    }).join('') + '</div>';
  }
  /* this week's open work across all schools */
  function weekOpen(ym, n) {
    var out = [];
    SR.monthMods(ym).forEach(function (m) { var w = m.weeks[n - 1]; w.assignments.forEach(function (g) { if (!g.done) out.push({ m: m, g: g, due: SR.dueOf(m, g) }); }); });
    return out;
  }
  function overdueAll() { return SR.assignments(function (a) { return SR.lateness(a.m, a.g) === 'late'; }); }
  function catchupAll() { return SR.assignments(function (a) { return SR.lateness(a.m, a.g) === 'catchup'; }); }

  /* ---------- rescheduling, without penalties ---------- */
  A.later = function (b, id) {
    var x = SR.findGoal(id); if (!x) return;
    var base = SR.dueOf(x.mod, x.goal), t = SR.today(), nd = addDays(base < t ? t : base, 7);
    x.goal.due = nd; x.goal.t = Date.now(); save('Moved to next week: ' + SR.goalLabel(x.mod, x.goal)); render(true);
    toast('Moved to ' + SR.dateLabel(nd) + '. Your progress is kept.');
  };
  A.freshweek = function () {
    var list = overdueAll(), nd = addDays(SR.today(), 7);
    list.forEach(function (a) { a.g.due = nd; a.g.t = Date.now(); });
    save('Gave ' + list.length + ' assignments a fresh week'); render(true);
    toast(list.length + ' assignment' + (list.length === 1 ? '' : 's') + ' now due ' + SR.dateLabel(nd) + '. Nothing was lost.');
  };

  /* ================= dashboard additions ================= */
  SR.dashTop = function () {
    var od = overdueAll(), cu = catchupAll();
    if (!od.length && cu.length) return '<div class="welcome cu">' + icon('sparkle') + '<div><b>New in your curriculum.</b> ' + cu.length + ' assignment' + (cu.length === 1 ? ' was' : 's were') + ' added after ' + (cu.length === 1 ? 'its' : 'their') + ' planned week had passed. They’re marked “catch up when ready”: no dates missed, no pressure. Start with an audit when it suits you.</div>' +
      '<div class="row gap"><a class="btn sm ghost" href="#/calendar" data-act="calweeks">See them by week</a></div></div>';
    if (!od.length) return '';
    return '<div class="welcome">' + icon('leaf') + '<div><b>Welcome back.</b> ' + od.length + ' assignment' + (od.length === 1 ? ' has' : 's have') + ' slipped past ' + (od.length === 1 ? 'its date' : 'their dates') + '. That’s information, not failure: everything you’ve done is still here.</div>' +
      '<div class="row gap"><button class="btn sm" data-act="freshweek">Give them a fresh week</button><a class="btn sm ghost" href="#/calendar" data-act="calweeks">See this week</a></div></div>';
  };
  SR.extraWidgets = {
    today: function () {
      var cur = modeToday(), ym = SR.curYM(), n = SR.weekNow(ym), open = weekOpen(ym, n), body;
      if (cur === 'maintenance') {
        var pick = open.filter(function (a) { return a.g.low; })[0] || open[0];
        body = pick ? '<div class="low-pick"><div class="kicker">One small thing, if you want it</div><a href="' + SR.goalHref(pick.m, pick.g) + '"><b>' + esc(SR.goalLabel(pick.m, pick.g)) + '</b></a><p>' + esc(pick.g.low || 'Open it and do any five minutes of it.') + '</p></div>' : '<p class="muted small">Nothing open this week. Rest well.</p>';
      } else {
        var more = cur === 'expansion' && n < 4 ? weekOpen(ym, n + 1) : [];
        body = (open.length ? '<div class="alist compact">' + open.slice(0, 5).map(function (a) { return SR.aRow(a, { school: true }); }).join('') + '</div>' + (open.length > 5 ? '<div class="w-more">+' + (open.length - 5) + ' more this week</div>' : '') : '<p class="muted small">This week’s modules are done. Lovely.</p>') +
          (more.length ? '<div class="kicker" style="margin-top:12px">Looking ahead · Module ' + (n + 1) + '</div><div class="alist compact">' + more.slice(0, 3).map(function (a) { return SR.aRow(a, { school: true }); }).join('') + '</div>' : '');
      }
      return modeChips(cur) + '<p class="muted small mode-note">' + esc(MODES[cur].note) + '</p><div class="kicker">Module ' + n + ' · ' + esc(SR.weekLabel(ym, n)) + '</div>' + body;
    },
    harada: function () {
      var H = D().harada; if (!H || !H.actions.length) return SR.empty('The Harada Protocol isn’t set up in your data yet.');
      var pri = priorities().slice(0, 5), d = countdown();
      return '<a class="hcount" href="#/harada"><b>' + d.days.toLocaleString() + '</b><span>days to ' + esc(H.goal || 'your milestone') + '</span></a>' +
        (pri.length ? '<ul class="hpri">' + pri.map(function (a) { return '<li class="p-' + a.pillar + '"><a href="#/harada/' + a.id + '"><span class="hp-id p-' + a.pillar + '">' + esc(a.id) + '</span><span class="hp-t">' + esc(a.title) + '</span>' + ring(progress(a).pct) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted small">No active priorities. Choose some on the Harada page.</p>') +
        '<div class="w-more"><a href="#/harada">Open the chart →</a></div>';
    },
    ledger: function () {
      var L = (D().sovereignty || []).slice().sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : 1; });
      return (L.length ? '<ul class="led-mini">' + L.slice(0, 4).map(function (e) { return '<li><a href="#/ledger/' + e.id + '"><b>' + esc(e.title) + '</b><span>' + esc(SR.dateLabel(e.date)) + (e.school ? ' · ' + esc(short(e.school)) : '') + '</span></a></li>'; }).join('') + '</ul>' : '<p class="muted small">Evidence of what you’ve executed lives here. Complete a substantive assignment, or add an entry yourself.</p>') +
        '<div class="w-more"><a href="#/ledger">' + L.length + ' entr' + (L.length === 1 ? 'y' : 'ies') + ' · Open the Ledger →</a></div>';
    }
  };

  /* ================= weekly modules ================= */
  SR.weekList = function (m) {
    var cur = m.month === SR.realYM() ? SR.weekNow(m.month) : 0;
    return '<ol class="wklist">' + m.weeks.map(function (w) {
      var n = w.assignments.length, d = wDone(w);
      return '<li class="' + (w.n === cur ? 'now' : '') + (n && d === n ? ' done' : '') + '"><a href="' + SR.weekHref(m, w.n) + '"><span class="wk-n">' + w.n + '</span><span class="wk-t"><b>' + esc(w.title || 'Week ' + w.n) + '</b><small>' + esc(SR.weekLabel(m.month, w.n)) + (n ? ' · ' + d + '/' + n + ' done' : '') + (w.n === cur ? ' · this week' : '') + '</small></span>' + icon('right') + '</a></li>';
    }).join('') + '</ol>';
  };
  SR.weekStrip = function (m) {
    return '<div class="wkstrip">' + m.weeks.map(function (w) {
      var n = w.assignments.length, d = wDone(w), now = m.month === SR.realYM() && SR.weekNow(m.month) === w.n;
      return '<a class="ws' + (now ? ' now' : '') + (n && d === n ? ' done' : '') + '" href="' + SR.weekHref(m, w.n) + '"><span>Module ' + w.n + '</span><b>' + esc(w.title || SR.weekLabel(m.month, w.n)) + '</b>' + (n ? bar(100 * d / n, 'thin') : '') + '</a>';
    }).join('') + '</div>';
  };
  SR.courseWeeks = function (m) {
    return '<div class="wkcards">' + m.weeks.map(function (w) {
      var n = w.assignments.length, d = wDone(w), now = m.month === SR.realYM() && SR.weekNow(m.month) === w.n;
      return '<a class="wkcard' + (now ? ' now' : '') + '" href="' + SR.weekHref(m, w.n) + '"><div class="wkc-k">Module ' + w.n + ' · ' + esc(SR.weekLabel(m.month, w.n)) + (now ? ' · <em>this week</em>' : '') + '</div>' +
        '<h3>' + esc(w.title || 'Week ' + w.n) + '</h3>' + (w.summary ? '<p>' + esc(w.summary) + '</p>' : '') +
        (n ? '<ul class="wkc-a">' + w.assignments.map(function (g) { return '<li class="st-' + stOf(m, g) + '">' + icon(g.done ? 'check' : 'circle') + '<span>' + esc(SR.goalLabel(m, g)) + '</span></li>'; }).join('') + '</ul>' + bar(100 * d / n, 'thin') : '<p class="muted small">No assignments: use it for your own plan or rest.</p>') + '</a>';
    }).join('') + '</div>';
  };
  SR.weekView = function (m, n) {
    var w = m.weeks[n - 1]; if (!w) return SR.empty('Module not found.');
    var s = school(m.school), prev = m.weeks[n - 2], next = m.weeks[n];
    var mods = SR.modsOf(m.school), i = mods.indexOf(m), pc = mods[i - 1], nc = mods[i + 1];
    SR.crumbs([['My Schools', '#/schools'], [s.name, SR.schoolHref(s.code)], [m.title, SR.modHref(m)], ['Module ' + n]]);
    var mode = modeToday(), now = m.month === SR.realYM() && SR.weekNow(m.month) === n, d = wDone(w), tot = w.assignments.length;
    var pts = w.assignments.reduce(function (a, g) { return a + (g.points || 0); }, 0);
    var h = SR.head({ kicker: '<a href="' + SR.modHref(m) + '">' + esc(m.title) + (m.subtitle ? ': ' + esc(m.subtitle) : '') + '</a> · ' + esc(s.code) + ' · ' + esc(ymLong(m.month)),
      title: '<span class="wk-badge">Module ' + n + '</span> ' + esc(w.title || 'Week ' + n),
      sub: '<div class="hprog">' + (tot ? bar(100 * d / tot) : '') + '<span>' + esc(SR.weekLabel(m.month, n)) + (tot ? ' · ' + d + ' of ' + tot + ' assignments · ' + pts + ' points' : '') + (now ? ' · this week' : '') + '</span></div>',
      actions: '<div class="pager">' + (prev ? '<a class="btn sm ghost" href="' + SR.weekHref(m, n - 1) + '">' + icon('left') + '<span>Module ' + (n - 1) + '</span></a>' : pc ? '<a class="btn sm ghost" href="' + SR.weekHref(pc, 4) + '" title="' + esc(pc.title) + '">' + icon('left') + '<span>' + esc(SR.MONTHS[+pc.month.slice(5) - 1]) + '</span></a>' : '') +
        (next ? '<a class="btn sm ghost" href="' + SR.weekHref(m, n + 1) + '"><span>Module ' + (n + 1) + '</span>' + icon('right') + '</a>' : nc ? '<a class="btn sm ghost" href="' + SR.weekHref(nc, 1) + '" title="' + esc(nc.title) + '"><span>' + esc(SR.MONTHS[+nc.month.slice(5) - 1]) + '</span>' + icon('right') + '</a>' : '') + '</div>' });
    var main = '';
    if (w.summary) main += SR.panel('This week', '<p class="lead">' + esc(w.summary) + '</p>');
    if (m.milestone && n === 4) main += SR.milestoneBanner(m);
    main += SR.panel('Assignments', tot ? '<div class="acards">' + w.assignments.map(function (g) { return aCard(m, g, mode); }).join('') + '</div>' : SR.empty('No assignments this week. ' + (m.written ? '' : 'This course is an outline: plan your own steps in the notes, or let it be a lighter week.')));
    var side = SR.panel('Capacity today', modeChips(mode) + '<p class="muted small mode-note">' + esc(MODES[mode].note) + '</p>');
    side += SR.panel('Weekly modules', SR.weekList(m));
    side += SR.panel('Module notes', '<textarea class="input" rows="6" data-wnotes="' + esc(w.id) + '" placeholder="Plans, thoughts, what worked this week…">' + esc(w.notes || '') + '</textarea><div class="muted small" id="wnotestate">Saves as you type.</div>');
    return h + '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  };
  function aCard(m, g, mode) {
    var st = stOf(m, g), due = SR.dueOf(m, g);
    return '<article class="acard st-' + st + (g.kind === 'audit' ? ' audit' : '') + (g.kind === 'demo' ? ' demo' : '') + '"><a class="ac-main" href="' + SR.goalHref(m, g) + '">' +
      '<span class="adot">' + icon(g.done ? 'check' : 'circle') + '</span><span class="ac-b"><span class="ac-k">' + esc(kindLabel(g)) + (g.time ? ' · ' + esc(g.time) : '') + '</span><b>' + esc(SR.goalLabel(m, g)) + '</b>' +
      '<span class="ac-p">' + esc(g.title ? (g.purpose || '') : g.text) + '</span>' +
      (mode === 'maintenance' && g.low && !g.done ? '<span class="ac-low">' + icon('leaf') + esc(g.low) + '</span>' : '') +
      ((g.harada || []).length ? '<span class="ac-h">' + g.harada.map(function (id) { return '<em class="hchip p-' + id.split('-')[0] + '">' + esc(id) + '</em>'; }).join('') + '</span>' : '') + '</span>' +
      '<span class="ac-r"><span class="adue">' + (g.done ? 'Done ' + esc(SR.dateLabel(g.doneOn)) : st === 'catchup' ? 'Catch up when ready' : (st === 'late' ? 'Was due ' : 'Due ') + esc(SR.dateLabel(due))) + '</span><span class="apts">+' + (g.points || 0) + '</span></span></a>' +
      (!g.done ? '<button class="textlink ac-later" data-act="later" data-id="' + esc(g.id) + '" title="Move to next week. Nothing is lost.">' + icon('arrowNext') + 'Next week</button>' : '') + '</article>';
  }
  function kindLabel(g) { return { audit: 'Audit', form: 'Worksheet', task: 'Assignment', demo: g.title ? 'Evaluation' : 'Demonstrate', goal: 'Goal' }[g.kind] || 'Assignment'; }
  var wnTimer;
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-wnotes]')) return;
    var id = t.getAttribute('data-wnotes'), w = null;
    D().courses.some(function (c) { return c.weeks.some(function (x) { if (x.id === id) { w = x; return true; } }); });
    if (!w) return; w.notes = t.value; var st = document.getElementById('wnotestate'); if (st) st.textContent = 'Saving…';
    clearTimeout(wnTimer); wnTimer = setTimeout(function () { w.t = Date.now(); save('Module notes'); var s2 = document.getElementById('wnotestate'); if (s2) s2.textContent = 'Saved.'; }, 1200);
  });

  SR.milestoneBanner = function (m) {
    var ms = m.milestone; if (!ms) return '';
    var d = daysBetween(SR.today(), ms.date);
    return '<div class="milestone">' + icon('flag') + '<div><div class="kicker">Central milestone · ' + esc(SR.dateLabel(ms.date)) + ', ' + ms.date.slice(0, 4) + '</div><b>' + esc(ms.label || '') + '</b><span>' +
      (d > 0 ? d.toLocaleString() + ' days away. This course honors the date and what it stands for.' : d === 0 ? 'Today.' : 'Reached ' + (-d).toLocaleString() + ' days ago.') + '</span></div><a class="btn sm ghost" href="#/harada">Harada chart</a></div>';
  };

  /* ================= interactive worksheets and audits ================= */
  function fields(g) { var out = []; (g.form ? g.form.sections : []).forEach(function (s) { s.fields.forEach(function (f) { out.push(f); }); }); return out; }
  function filled(f, v) {
    if (f.type === 'rows') return Array.isArray(v) && v.some(function (r) { return r && String(r[0] || '').trim(); });
    if (f.type === 'checks') return Array.isArray(v) && v.length > 0;
    if (f.type === 'note') return true;
    return v !== undefined && v !== null && String(v).trim() !== '';
  }
  SR.formComplete = function (g) { var ans = g.answers || {}; return fields(g).every(function (f) { return !f.req || filled(f, ans[f.id]); }); };
  function formProgress(g) { var fs = fields(g).filter(function (f) { return f.req; }), ans = g.answers || {}; return [fs.filter(function (f) { return filled(f, ans[f.id]); }).length, fs.length]; }
  /* the audit in the same course holds the baseline for "compare" fields */
  function baselineFor(m, ref) {
    var v; m.goals.some(function (a) { if (a.kind === 'audit' && a.answers && a.answers[ref] !== undefined && a.answers[ref] !== '') { v = a.answers[ref]; return true; } });
    return v;
  }
  function fieldHtml(m, g, f, ro) {
    var v = (g.answers || {})[f.id], id = 'f-' + g.id + '-' + f.id, dis = ro ? ' disabled' : '', attr = ' data-fa="' + esc(g.id) + '" data-f="' + esc(f.id) + '"';
    var lab = '<label class="flabel" for="' + id + '">' + esc(f.label) + (f.req ? ' <span class="req" title="Required">*</span>' : '') + (f.baseline ? ' <span class="base-tag">baseline</span>' : '') + '</label>' + (f.help ? '<p class="fhelp">' + esc(f.help) + '</p>' : '');
    if (f.type === 'note') return '<div class="fnote">' + esc(f.label) + (f.help ? ' ' + esc(f.help) : '') + '</div>';
    if (f.type === 'text') return '<div class="ff">' + lab + '<input class="input" id="' + id + '"' + attr + ' value="' + esc(v || '') + '"' + dis + '></div>';
    if (f.type === 'area') return '<div class="ff">' + lab + '<textarea class="input" id="' + id + '"' + attr + ' rows="3"' + dis + '>' + esc(v || '') + '</textarea></div>';
    if (f.type === 'num') return '<div class="ff">' + lab + '<div class="numrow"><input class="input num" type="number" inputmode="decimal" step="any" id="' + id + '"' + attr + ' value="' + esc(v == null ? '' : v) + '"' + dis + '>' + (f.unit ? '<span class="unit">' + esc(f.unit) + '</span>' : '') + '</div></div>';
    if (f.type === 'sel') return '<div class="ff">' + lab + '<select class="input" id="' + id + '"' + attr + dis + '><option value="">Choose…</option>' + (f.options || []).map(function (o) { return '<option' + (v === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
    if (f.type === 'scale') {
      var s = '';
      for (var i = 1; i <= 10; i++) s += '<button type="button" class="sc' + (+v === i ? ' on' : '') + '" data-scale="' + i + '"' + attr + ' aria-pressed="' + (+v === i) + '"' + dis + '>' + i + '</button>';
      return '<div class="ff">' + lab + '<div class="scale" role="group" aria-label="' + esc(f.label) + '">' + s + '</div></div>';
    }
    if (f.type === 'checks') {
      var arr = Array.isArray(v) ? v : [];
      return '<div class="ff">' + lab + '<div class="checks">' + (f.options || []).map(function (o) { return '<label class="chk"><input type="checkbox" data-opt="' + esc(o) + '"' + attr + (arr.indexOf(o) >= 0 ? ' checked' : '') + dis + '><span>' + esc(o) + '</span></label>'; }).join('') + '</div></div>';
    }
    if (f.type === 'compare') {
      var b = baselineFor(m, f.ref);
      return '<div class="ff cmp"><label class="flabel" for="' + id + '">' + esc(f.label) + '</label><div class="cmprow"><span class="cmp-b"><small>Week 1</small><b>' + (b === undefined ? '<em class="muted">not recorded</em>' : esc(b)) + '</b></span>' + icon('right') +
        '<span class="cmp-n"><small>Now</small><input class="input" id="' + id + '"' + attr + ' value="' + esc(v == null ? '' : v) + '"' + dis + '></span></div></div>';
    }
    if (f.type === 'rows') {
      var rows = Array.isArray(v) && v.length ? v : [[]], cols = f.cols || ['Item'];
      return '<div class="ff">' + lab + '<div class="rowsw"><table class="rows"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + (ro ? '' : '<th></th>') + '</tr></thead><tbody>' +
        rows.map(function (r, ri) { return '<tr>' + cols.map(function (c, ci) { return '<td><input class="input" data-r="' + ri + '" data-c="' + ci + '"' + attr + ' value="' + esc((r || [])[ci] || '') + '" aria-label="' + esc(c) + ', row ' + (ri + 1) + '"' + dis + '></td>'; }).join('') + (ro ? '' : '<td><button class="iconbtn" data-act="rowdel" data-fa="' + esc(g.id) + '" data-f="' + esc(f.id) + '" data-r="' + ri + '" title="Remove row">' + icon('x') + '</button></td>') + '</tr>'; }).join('') +
        '</tbody></table></div>' + (ro ? '' : '<button class="btn sm ghost" data-act="rowadd" data-fa="' + esc(g.id) + '" data-f="' + esc(f.id) + '">' + icon('plus') + '<span>Add row</span></button>') + '</div>';
    }
    return '';
  }
  function formHtml(m, g, ro) {
    var p = formProgress(g);
    return '<div class="wform' + (ro ? ' ro' : '') + '">' + (ro ? '' : '<div class="wf-top"><span class="muted small"><span class="req">*</span> required · ' + p[0] + ' of ' + p[1] + ' required answers · saves as you type</span><span class="muted small" id="formstate"></span></div>') +
      g.form.sections.map(function (s, si) {
        return '<section class="wsec"><h3>' + esc(s.title) + '</h3>' + (s.intro ? '<p class="muted small">' + esc(s.intro) + '</p>' : '') + s.fields.map(function (f) { return fieldHtml(m, g, f, ro); }).join('') + '</section>';
      }).join('') + '</div>';
  }
  var formTimer;
  function setAnswer(aid, fid, fn) {
    var x = SR.findGoal(aid); if (!x) return null;
    x.goal.answers = x.goal.answers || {};
    fn(x.goal.answers, fid);
    var st = document.getElementById('formstate'); if (st) st.textContent = 'Saving…';
    clearTimeout(formTimer);
    formTimer = setTimeout(function () { x.goal.t = Date.now(); save('Worksheet answers: ' + SR.goalLabel(x.mod, x.goal)); var s2 = document.getElementById('formstate'); if (s2) s2.textContent = 'Saved.'; }, 1000);
    refreshCan(x.goal);
    return x;
  }
  function refreshCan(g) {
    var ok = SR.canComplete(g), btn = document.querySelector('[data-act="goal"][data-id="' + g.id + '"]'); if (btn) btn.disabled = !ok;
    var cn = document.getElementById('cannote'); if (cn) cn.textContent = ok ? 'Ready to complete.' : SR.evidenceLabel(g) + ' first.';
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-fa][data-f]') || t.type === 'checkbox' || t.tagName === 'BUTTON') return;
    var aid = t.getAttribute('data-fa'), fid = t.getAttribute('data-f');
    if (t.hasAttribute('data-r')) {
      setAnswer(aid, fid, function (ans) {
        var rows = Array.isArray(ans[fid]) ? ans[fid] : [], r = +t.getAttribute('data-r'), c = +t.getAttribute('data-c');
        while (rows.length <= r) rows.push([]); rows[r] = rows[r] || []; rows[r][c] = t.value; ans[fid] = rows;
      });
    } else setAnswer(aid, fid, function (ans) { ans[fid] = t.type === 'number' && t.value !== '' ? +t.value : t.value; });
  });
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-fa][data-f][data-opt]')) {
      setAnswer(t.getAttribute('data-fa'), t.getAttribute('data-f'), function (ans, fid) {
        var arr = Array.isArray(ans[fid]) ? ans[fid] : [], o = t.getAttribute('data-opt'), i = arr.indexOf(o);
        if (t.checked && i < 0) arr.push(o); if (!t.checked && i >= 0) arr.splice(i, 1); ans[fid] = arr;
      });
      return true;
    }
    if (t.matches('select[data-fa][data-f]')) { setAnswer(t.getAttribute('data-fa'), t.getAttribute('data-f'), function (ans, fid) { ans[fid] = t.value; }); return true; }
    if (t.matches('[data-fa][data-f]')) return true;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-scale]'); if (!b || b.disabled) return;
    e.preventDefault();
    var v = +b.getAttribute('data-scale');
    setAnswer(b.getAttribute('data-fa'), b.getAttribute('data-f'), function (ans, fid) { ans[fid] = v; });
    b.parentNode.querySelectorAll('.sc').forEach(function (x) { var on = +x.getAttribute('data-scale') === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  });
  A.rowadd = function (b) {
    var aid = b.getAttribute('data-fa'), fid = b.getAttribute('data-f');
    setAnswer(aid, fid, function (ans) { var rows = Array.isArray(ans[fid]) && ans[fid].length ? ans[fid] : [[]]; rows.push([]); ans[fid] = rows; });
    render(true);
  };
  A.rowdel = function (b) {
    var aid = b.getAttribute('data-fa'), fid = b.getAttribute('data-f'), r = +b.getAttribute('data-r');
    setAnswer(aid, fid, function (ans) { var rows = Array.isArray(ans[fid]) ? ans[fid] : []; rows.splice(r, 1); ans[fid] = rows; });
    render(true);
  };
  function answersText(g) {
    if (!g.form) return '';
    var ans = g.answers || {}, out = [];
    fields(g).forEach(function (f) {
      var v = ans[f.id]; if (!filled(f, v) || f.type === 'note') return;
      if (f.type === 'rows') out.push(f.label + ':\n' + v.filter(function (r) { return r && r.some(String); }).map(function (r) { return '  - ' + (f.cols || []).map(function (c, i) { return c + ': ' + (r[i] || ''); }).join('; '); }).join('\n'));
      else out.push(f.label + ': ' + (Array.isArray(v) ? v.join(', ') : v) + (f.unit ? ' ' + f.unit : ''));
    });
    return out.join('\n');
  }
  SR.answersText = answersText;

  /* ================= the assignment workspace ================= */
  function ul(arr) { return '<ul class="bullets">' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  SR.assignmentView = function (m, gid) {
    var g = m.goals.filter(function (x) { return x.id === gid; })[0]; if (!g) return SR.empty('Assignment not found.');
    var s = school(m.school), w = SR.weekOf(m, g), label = SR.goalLabel(m, g), due = SR.dueOf(m, g), editing = UI.edit === 'mod:' + m.id;
    var all = m.goals, i = all.indexOf(g), prev = all[i - 1], next = all[i + 1], ok = SR.canComplete(g), st = stOf(m, g), mode = modeToday();
    SR.crumbs([['My Schools', '#/schools'], [s.name, SR.schoolHref(s.code)], [m.title, SR.modHref(m)], ['Module ' + (w ? w.n : ''), w ? SR.weekHref(m, w.n) : ''], [label]]);
    var h = SR.head({ kicker: '<a href="' + (w ? SR.weekHref(m, w.n) : SR.modHref(m)) + '">' + icon('left') + ' Module ' + (w ? w.n + (w.title ? ': ' + esc(w.title) : '') : '') + '</a> · ' + esc(m.title) + ' · ' + esc(s.code),
      title: esc(label) + ' <span class="pts-h">+' + (g.points || 0) + '</span>',
      sub: '<div class="hprog"><span class="pill st-' + st + '">' + (g.done ? 'Complete' : st === 'late' ? 'Past its date' : st === 'catchup' ? 'Catch up when ready' : 'To do') + '</span><span>' + esc(kindLabel(g)) + ' · ' + (g.done ? 'Done ' + esc(SR.dateLabel(g.doneOn)) : st === 'catchup' ? 'Planned for ' + esc(SR.dateLabel(due)) + ', added ' + esc(SR.dateLabel(g.added)) : 'Due ' + esc(SR.dateLabel(due))) + (g.time ? ' · ' + esc(g.time) : '') + '</span>' +
        ((g.harada || []).length ? '<span class="ac-h">' + g.harada.map(function (id) { var a = action(id); return '<a class="hchip p-' + id.split('-')[0] + '" href="#/harada/' + id + '" title="' + esc(a ? a.title : '') + '">' + esc(id) + '</a>'; }).join('') + '</span>' : '') + '</div>',
      actions: '<div class="pager">' + (prev ? '<a class="btn sm ghost" href="' + SR.goalHref(m, prev) + '" title="' + esc(SR.goalLabel(m, prev)) + '">' + icon('left') + '<span>Previous</span></a>' : '') +
        (next ? '<a class="btn sm ghost" href="' + SR.goalHref(m, next) + '" title="' + esc(SR.goalLabel(m, next)) + '"><span>Next</span>' + icon('right') + '</a>' : '') + '</div>' });
    var main = '';
    if (g.legacy) main += '<div class="note">This goal is from this course’s original plan. It’s kept because you’d already started it.</div>';
    if (mode === 'maintenance' && g.low && !g.done) main += '<div class="lowbox">' + icon('leaf') + '<div><b>Low-capacity version</b><p>' + esc(g.low) + '</p><span class="muted small">Doing this counts as showing up. You can finish the full version another day.</span></div></div>';
    if (g.purpose) main += SR.panel('Purpose', '<p class="lead">' + esc(g.purpose) + '</p>');
    var instrText = g.instructions || g.text || '';
    var instr = editing
      ? '<label class="flabel" for="eg-text">Instructions</label><textarea class="input" id="eg-text" rows="5">' + esc(instrText) + '</textarea>' +
        (!g.form && g.kind !== 'demo' ? '<label class="flabel" for="eg-ev">Evidence</label><select class="input" id="eg-ev">' + [['write', 'Write it down'], ['upload', 'Upload proof'], ['both', 'Write or upload']].map(function (o) { return '<option value="' + o[0] + '"' + ((g.evidence || 'both') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : '') +
        '<div class="row gap"><button class="btn sm" data-act="savegoal5" data-id="' + g.id + '">Save wording</button><button class="btn sm ghost" data-act="canceledit">Done editing</button></div>'
      : '<p class="instr">' + esc(instrText) + '</p>' + (g.activities && g.activities.length ? '<h4 class="sub-h">Practical activities</h4><ol class="steps">' + g.activities.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '');
    main += SR.panel('Instructions', instr, { cls: g.kind === 'demo' ? 'demo-panel' : '', actions: editing ? '' : '<button class="iconbtn" data-act="editmod" data-id="' + m.id + '" title="Edit wording">' + icon('edit') + '</button>' });
    if (g.material) main += SR.panel('Conceptual material', '<p>' + esc(g.material) + '</p>', { cls: 'concept' });
    var files = g.files.map(function (f) { return SR.fileItem(f, 'goal', m, g); });
    var expect = (g.deliverable ? '<p><b>Deliverable:</b> ' + esc(g.deliverable) + '</p>' : '') + (g.criteria ? '<p><b>Complete when:</b> ' + esc(g.criteria) + '</p>' : '');
    if (g.done) {
      main += SR.panel('Your work', '<div class="done-banner">' + icon('check') + '<span>Completed ' + esc(SR.dateLabel(g.doneOn)) + ' · +' + (g.points || 0) + ' Aspiration points</span><button class="btn sm ghost" data-act="ledgeroffer" data-id="' + g.id + '">' + icon('ledger') + '<span>Add to Ledger</span></button><button class="btn sm ghost" data-act="ungoal" data-id="' + g.id + '">Reopen</button></div>' +
        (g.form ? formHtml(m, g, true) : '') + (g.response ? '<div class="resp">' + esc(g.response) + '</div>' : '') + (files.length ? SR.fileView(files, { view: 'grid', readonly: true }) : ''));
    } else {
      var work = expect ? '<div class="expect">' + expect + '</div>' : '';
      if (g.form) work += formHtml(m, g, false);
      if (!g.form || g.evidence === 'both' || g.evidence === 'write') {
        work += '<label class="flabel" for="resp-' + g.id + '">' + (g.form ? 'Anything else (optional)' : 'Response') + '</label><textarea class="input" id="resp-' + g.id + '" data-goal-resp="' + g.id + '" rows="' + (g.kind === 'demo' ? 9 : 6) + '" placeholder="Write your response, notes or reflection…">' + esc(g.response || '') + '</textarea>' +
          '<div class="saved-note muted small" id="respstate">Saves as you type.</div>';
      }
      work += '<label class="flabel">Evidence files' + (g.evidence === 'upload' || g.evidence === 'both' || g.kind === 'demo' && !g.form ? '' : ' (optional)') + '</label>' + (files.length ? SR.fileView(files, { view: 'grid' }) : '') + SR.dropzone('goal:' + g.id, 'Drop evidence here, or');
      work += '<div class="complete-row"><button class="btn" data-act="goal" data-id="' + g.id + '"' + (ok ? '' : ' disabled') + '>' + icon('check') + '<span>Mark complete · +' + (g.points || 0) + '</span></button><span class="muted small" id="cannote">' + (ok ? 'Ready to complete.' : esc(SR.evidenceLabel(g)) + ' first.') + '</span>' +
        '<button class="btn sm ghost" data-act="later" data-id="' + g.id + '">' + icon('arrowNext') + '<span>Move to next week</span></button></div>';
      main += SR.panel('Your work', work);
    }
    if (g.reflect && g.reflect.length) main += SR.panel('Reflection questions', ul(g.reflect) + '<p class="muted small">Answer them in your response, your notes or a Ledger entry. They are for you, not for grading.</p>');
    var side = SR.panel('At a glance', '<dl class="glance">' + (g.time ? '<dt>Time</dt><dd>' + esc(g.time) + '</dd>' : '') + '<dt>Evidence</dt><dd>' + esc(SR.evidenceLabel(g)) + '</dd>' + (w ? '<dt>Module</dt><dd><a href="' + SR.weekHref(m, w.n) + '">' + w.n + ' · ' + esc(SR.weekLabel(m.month, w.n)) + '</a></dd>' : '') + '<dt>Points</dt><dd>+' + (g.points || 0) + '</dd></dl>' +
      (g.low && mode !== 'maintenance' ? '<details class="lowd"><summary>' + icon('leaf') + 'Low-capacity version</summary><p class="small">' + esc(g.low) + '</p></details>' : ''));
    side += SR.panel('Due date', '<input class="input" type="date" data-due="' + g.id + '" value="' + esc(due) + '" aria-label="Due date">' +
      '<p class="muted small">' + (g.due ? 'Rescheduled. <button class="textlink" data-act="resetdue" data-id="' + g.id + '">Use the planned date</button>' : (st === 'catchup' ? 'This arrived after its week had passed, so it isn’t overdue. Pick a date that suits you, or leave it open.' : 'Planned for the end of Module ' + (w ? w.n : '') + '. Change it whenever you need to: nothing is lost.')) + '</p>');
    if ((g.harada || []).length) side += SR.panel('Harada Protocol', g.harada.map(function (id) { var a = action(id); if (!a) return ''; var p = progress(a); return '<a class="linkrow hlink p-' + a.pillar + '" href="#/harada/' + id + '"><span class="hchip p-' + a.pillar + '">' + esc(id) + '</span><span>' + esc(a.title) + '<small>' + esc(pillarName(a.pillar)) + ' · ' + esc(KIND[a.kind]) + '</small></span>' + ring(p.pct) + '</a>'; }).join(''));
    var res = (g.resources || []).map(function (r) { return '<li>' + esc(r) + '</li>'; });
    var courseRes = m.readings.map(function (r) { return '<li>' + esc(r) + '</li>'; }).concat(m.links.map(function (l) { return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.title || l.url) + ' ↗</a></li>'; }));
    side += SR.panel('Resources', (res.length ? '<ul class="bullets small">' + res.join('') + '</ul>' : '') + (courseRes.length ? '<div class="kicker">From this course</div><ul class="bullets small">' + courseRes.join('') + '</ul>' : '') + (!res.length && !courseRes.length ? '<p class="muted small">No resources listed.</p>' : '') + '<a class="textlink" href="' + SR.modHref(m, 'readings') + '">Readings &amp; Media</a>');
    if (w) side += SR.panel('In this module', '<div class="alist compact">' + w.assignments.map(function (x) { return SR.aRow({ m: m, g: x, due: SR.dueOf(m, x) }); }).join('') + '</div>');
    return h + '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  };
  A.savegoal5 = function (b, id) {
    var x = SR.findGoal(id); if (!x) return; var t = document.getElementById('eg-text').value.trim(); if (!t) return toast('Instructions can’t be empty');
    if (x.goal.instructions !== undefined || x.goal.title) x.goal.instructions = t; else x.goal.text = t;
    var ev = document.getElementById('eg-ev'); if (ev) x.goal.evidence = ev.value;
    x.goal.t = Date.now(); UI.edit = null; save('Edited assignment: ' + SR.goalLabel(x.mod, x.goal)); render(true);
  };

  /* completing: points, Harada progress, and an offer to record it in the Ledger */
  function substantive(g) { return (g.points || 0) >= 25 || g.kind === 'audit' || g.kind === 'demo' || (g.harada || []).length > 0; }
  A.goal = function (b, id) {
    var x = SR.findGoal(id); if (!x) return; var g = x.goal, m = x.mod;
    var ta = document.querySelector('[data-goal-resp="' + id + '"]'); if (ta) g.response = ta.value;
    if (!SR.canComplete(g)) return toast(SR.evidenceLabel(g) + ' first.');
    clearTimeout(formTimer);
    g.done = true; g.doneOn = SR.today(); g.t = Date.now();
    var type = g.kind === 'demo' ? 'Demonstrate' : g.title ? 'Assignment' : 'Goal';
    SR.ledgerAdd(type, m.title + ' · ' + SR.goalLabel(m, g), g.points || 0, g.id);
    (g.harada || []).forEach(function (hid) { var a = action(hid); if (a && (!a.status || a.status === 'not-started')) { a.status = 'active'; a.t = Date.now(); } });
    save('Completed: ' + SR.goalLabel(m, g) + ' · ' + m.title);
    render(true); toast('+' + (g.points || 0) + ' Aspiration points' + (SR.complete(m) ? ' · Course complete ✦' : ''));
    if (substantive(g)) setTimeout(function () { ledgerOffer(m, g, true); }, 350);
  };
  A.ledgeroffer = function (b, id) { var x = SR.findGoal(id); if (x) ledgerOffer(x.mod, x.goal, false); };
  function ledgerOffer(m, g, fresh) {
    var existing = (D().sovereignty || []).filter(function (e) { return e.ref === g.id; })[0];
    if (existing && fresh) return;
    var acts = g.harada || [];
    SR.modal(fresh ? 'Record this in your Sovereignty Ledger?' : 'Add to your Sovereignty Ledger',
      '<p class="muted small">The Ledger is your private record of things you have actually executed. It links back to this assignment and its evidence.</p>' +
      ledgerForm({ title: SR.goalLabel(m, g), desc: g.deliverable ? 'Completed: ' + g.deliverable : '', date: g.doneOn || SR.today(), school: m.school, action: acts[0] || '', reflection: '' }, acts),
      { cls: 'wide', foot: '<button class="btn sm ghost" data-act="closemodal">Not now</button><button class="btn sm" data-act="sovsave" data-ref="' + esc(g.id) + '">' + icon('ledger') + '<span>Add to Ledger</span></button>' });
  }
  function ledgerForm(e, suggest) {
    var acts = (D().harada.actions || []);
    return '<div class="form"><label class="flabel" for="sv-title">Title</label><input class="input" id="sv-title" value="' + esc(e.title || '') + '">' +
      '<label class="flabel" for="sv-desc">What you did</label><textarea class="input" id="sv-desc" rows="3">' + esc(e.desc || '') + '</textarea>' +
      '<div class="row gap wrap"><div class="grow"><label class="flabel" for="sv-date">Date</label><input class="input" type="date" id="sv-date" value="' + esc(e.date || SR.today()) + '"></div>' +
      '<div class="grow"><label class="flabel" for="sv-school">School</label><select class="input" id="sv-school"><option value="">None</option>' + D().schools.map(function (s) { return '<option value="' + esc(s.code) + '"' + (s.code === e.school ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<label class="flabel" for="sv-action">Harada action</label><select class="input" id="sv-action"><option value="">None</option>' +
      (suggest && suggest.length ? '<optgroup label="Linked to this assignment">' + suggest.map(function (id) { var a = action(id); return a ? '<option value="' + id + '"' + (id === e.action ? ' selected' : '') + '>' + esc(id + ' · ' + a.title) + '</option>' : ''; }).join('') + '</optgroup>' : '') +
      D().harada.pillars.map(function (p) { return '<optgroup label="' + esc(p.name) + '">' + acts.filter(function (a) { return a.pillar === p.id && (!suggest || suggest.indexOf(a.id) < 0); }).map(function (a) { return '<option value="' + a.id + '"' + (a.id === e.action ? ' selected' : '') + '>' + esc(a.id + ' · ' + a.title) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>' +
      '<label class="flabel" for="sv-refl">Reflection <span class="muted">(optional)</span></label><textarea class="input" id="sv-refl" rows="3" placeholder="What did it take? What does it prove to you?">' + esc(e.reflection || '') + '</textarea></div>';
  }
  function readLedgerForm() {
    return { title: document.getElementById('sv-title').value.trim(), desc: document.getElementById('sv-desc').value.trim(), date: document.getElementById('sv-date').value || SR.today(),
      school: document.getElementById('sv-school').value, action: document.getElementById('sv-action').value, reflection: document.getElementById('sv-refl').value.trim() };
  }
  A.sovsave = function (b) {
    var v = readLedgerForm(); if (!v.title) return toast('Give the entry a title');
    var id = b.getAttribute('data-id'), ref = b.getAttribute('data-ref'), e;
    if (id) { e = sov(id); if (!e) return; Object.keys(v).forEach(function (k) { e[k] = v[k]; }); }
    else { e = Object.assign({ id: SR.uid('sv'), files: [], refs: ref ? [ref] : [], t: 0 }, v); if (ref) e.ref = ref; D().sovereignty.push(e); }
    e.t = Date.now();
    var a = e.action && action(e.action); if (a && (!a.status || a.status === 'not-started')) { a.status = 'active'; a.t = Date.now(); }
    save((id ? 'Edited' : 'Added') + ' Ledger entry: ' + e.title); SR.closeModal(); render(true); toast(id ? 'Entry saved' : 'Recorded in your Sovereignty Ledger');
  };

  /* ================= the Harada Protocol ================= */
  var KIND = SR.HKIND = { once: 'One-time', recurring: 'Recurring practice', milestone: 'Milestone', capability: 'Long-term capability' };
  var STATUS = { 'not-started': 'Not started', active: 'Active', paused: 'Paused', done: 'Achieved' };
  var POS = [0, 1, 2, 5, 8, 7, 6, 3]; /* clockwise from the top-left of a 3 × 3 block */
  function action(id) { return ((D().harada || {}).actions || []).filter(function (a) { return a.id === id; })[0]; }
  SR.haradaAction = action;
  function pillarName(id) { var p = (D().harada.pillars || []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; }
  function countdown() { var H = D().harada || {}, date = H.date || D().settings['Milestone Date'] || D().months[D().months.length - 1].month + '-28'; return { date: date, days: Math.max(0, daysBetween(SR.today(), date)) }; }
  /* every assignment that advances an action, counted once each */
  function linksOf(id) {
    var out = [], seen = {};
    D().courses.forEach(function (m) { m.weeks.forEach(function (w) { w.assignments.forEach(function (g) { if ((g.harada || []).indexOf(id) >= 0 && !seen[g.id]) { seen[g.id] = 1; out.push({ m: m, w: w, g: g }); } }); }); });
    return out.sort(function (a, b) { return SR.dueOf(a.m, a.g) < SR.dueOf(b.m, b.g) ? -1 : 1; });
  }
  var CAD = { daily: [30, 30], 'twice weekly': [8, 30], weekly: [4, 30], monthly: [1, 31], quarterly: [1, 92] };
  function progress(a) {
    var L = linksOf(a.id), done = L.filter(function (x) { return x.g.done; }).length, ms = a.milestones || [], msDone = ms.filter(function (x) { return (a.ms || {})[x[0]]; }).length;
    var sov = (D().sovereignty || []).filter(function (e) { return e.action === a.id; }).length, pct, detail;
    if (a.status === 'done') pct = 100;
    else if (a.kind === 'recurring') {
      var c = CAD[a.cadence] || CAD.weekly, since = addDays(SR.today(), -c[1]), n = (a.log || []).filter(function (d) { return d >= since; }).length;
      pct = Math.min(100, Math.round(100 * n / c[0])); detail = n + ' of ' + c[0] + ' practices in the last ' + c[1] + ' days';
    } else if (a.kind === 'capability') { pct = Math.round(100 * (a.level || 0) / 5); detail = 'Level ' + (a.level || 0) + ' of 5'; }
    else if (a.kind === 'milestone' && ms.length) { pct = Math.round(100 * msDone / ms.length); detail = msDone + ' of ' + ms.length + ' milestones'; }
    else { pct = L.length ? Math.round(100 * done / L.length) : 0; detail = done + ' of ' + L.length + ' linked assignments'; }
    if (!detail) detail = done + ' of ' + L.length + ' linked assignments';
    return { pct: pct, links: L, done: done, msDone: msDone, sov: sov, detail: detail };
  }
  SR.haradaProgress = progress;
  function ring(p) { var r = 9, c = 2 * Math.PI * r; return '<svg class="ring" viewBox="0 0 24 24" aria-label="' + p + '%"><circle cx="12" cy="12" r="' + r + '" class="rb"/><circle cx="12" cy="12" r="' + r + '" class="rf" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg>'; }
  function upcomingMs(a) {
    var now = SR.realYM(), end = addMonths(now, 2), out = [];
    (a.milestones || []).forEach(function (x) { if (!(a.ms || {})[x[0]] && x[1] >= now && x[1] <= end) out.push(x); });
    if (a.status !== 'done' && a.month >= now && a.month <= end && !out.length) out.push(['Begins', a.month]);
    return out;
  }
  function priorities() {
    var now = SR.realYM();
    return D().harada.actions.filter(function (a) { return a.priority || (a.status === 'active') || (a.status !== 'done' && a.status !== 'paused' && a.month === now); })
      .sort(function (x, y) { return (y.priority ? 1 : 0) - (x.priority ? 1 : 0) || (x.month < y.month ? -1 : x.month > y.month ? 1 : 0); });
  }

  V.harada = function (id) {
    var H = D().harada; SR.crumbs([['Harada Protocol', '#/harada']].concat(id ? [[id]] : []));
    if (!H || !H.actions || !H.actions.length) return SR.head({ title: 'Harada Protocol' }) + SR.empty('Your Harada Protocol hasn’t been added to your data yet.');
    if (id) return actionView(id);
    var cd = countdown(), f = UI.hf || {}, pillars = H.pillars;
    var all = H.actions.map(function (a) { return { a: a, p: progress(a) }; });
    var avg = Math.round(all.reduce(function (s, x) { return s + x.p.pct; }, 0) / all.length), started = all.filter(function (x) { return x.a.status && x.a.status !== 'not-started'; }).length;
    var h = SR.head({ kicker: esc(H.name || 'Harada Protocol') + ' · Open Window 64', title: esc(H.goal || 'Central objective'),
      sub: '<div class="hprog">' + bar(avg) + '<span>' + started + ' of 64 actions underway · overall ' + avg + '%</span></div>' });
    h += '<div class="hgrid-top"><div class="hcd"><div class="hcd-n">' + cd.days.toLocaleString() + '</div><div class="hcd-l">days until ' + esc(SR.dateLabel(cd.date)) + ', ' + cd.date.slice(0, 4) + '</div>' + (H.statement ? '<p class="small">' + esc(H.statement) + '</p>' : '') + '</div>' +
      (H.objectives && H.objectives.length ? '<details class="hobj"><summary>' + icon('target') + '<span>Long-term objectives</span></summary>' + ul(H.objectives) + (H.note ? '<p class="muted small">' + esc(H.note) + '</p>' : '') + '</details>' : '') + '</div>';
    h += '<div class="pchips"><button class="chip' + (!f.pillar ? ' on' : '') + '" data-act="hf" data-k="pillar" data-v="">All pillars</button>' + pillars.map(function (p) { return '<button class="chip pc p-' + p.id + (f.pillar === p.id ? ' on' : '') + '" data-act="hf" data-k="pillar" data-v="' + p.id + '">' + esc(p.name) + '</button>'; }).join('') + '</div>';
    h += '<div class="cols wide-main"><div class="col-main">' + SR.panel('The chart', chart(f.pillar), { actions: '<span class="muted small">Tap a square for details</span>' }) + actionList(all, f) + '</div><div class="col-side">';
    var pri = priorities();
    h += SR.panel('Active priorities', pri.length ? '<ul class="hpri">' + pri.slice(0, 10).map(function (a) { return '<li class="p-' + a.pillar + '"><a href="#/harada/' + a.id + '"><span class="hp-id p-' + a.pillar + '">' + esc(a.id) + '</span><span class="hp-t">' + esc(a.title) + '</span>' + ring(progress(a).pct) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted small">Star an action, or start one, to see it here.</p>');
    var up = []; H.actions.forEach(function (a) { upcomingMs(a).forEach(function (x) { up.push({ a: a, l: x[0], m: x[1] }); }); }); up.sort(function (x, y) { return x.m < y.m ? -1 : 1; });
    h += SR.panel('Next three months', up.length ? '<ul class="hms">' + up.slice(0, 10).map(function (x) { return '<li><span>' + esc(ymLabel(x.m)) + '</span><a href="#/harada/' + x.a.id + '"><b>' + esc(x.a.id) + '</b> ' + esc(x.l) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted small">No milestones in the next three months.</p>');
    var sovN = (D().sovereignty || []).length, doneA = 0; all.forEach(function (x) { doneA += x.p.done; });
    h += SR.panel('Evidence', '<div class="stat sm"><b>' + doneA + '</b><span>linked assignments completed</span></div><div class="stat sm"><b>' + sovN + '</b><span>Sovereignty Ledger entries</span></div>' +
      '<ul class="pev">' + pillars.map(function (p) { var n = (D().sovereignty || []).filter(function (e) { var a = action(e.action); return a && a.pillar === p.id; }).length; return '<li><span class="dotp p-' + p.id + '"></span>' + esc(p.name) + '<b>' + n + '</b></li>'; }).join('') + '</ul><a class="textlink" href="#/ledger">Open the Ledger</a>');
    return h + '</div></div>';
  };
  function chart(focus) {
    var H = D().harada, cells = [];
    var put = function (b, c, html) { var r = Math.floor(b / 3) * 3 + Math.floor(c / 3), col = (b % 3) * 3 + (c % 3); cells.push('<div class="hc" style="grid-row:' + (r + 1) + ';grid-column:' + (col + 1) + '">' + html + '</div>'); };
    put(4, 4, '<div class="hcell goal" title="' + esc(H.goal || '') + '"><span>' + esc(H.goal || 'Central objective') + '</span><b class="pid">' + icon('target') + '</b></div>');
    H.pillars.forEach(function (p, k) {
      var dim = focus && focus !== p.id ? ' dim' : '';
      put(4, POS[k], '<button class="hcell pil p-' + p.id + dim + '" data-act="hf" data-k="pillar" data-v="' + p.id + '" title="' + esc(p.name) + '"><span>' + esc(p.name) + '</span><b class="pid">' + p.id + '</b></button>');
      put(POS[k], 4, '<button class="hcell pil core p-' + p.id + dim + '" data-act="hf" data-k="pillar" data-v="' + p.id + '" title="' + esc(p.name) + '"><span>' + esc(p.name) + '</span><b class="pid">' + p.id + '</b></button>');
      H.actions.filter(function (a) { return a.pillar === p.id; }).slice(0, 8).forEach(function (a, i) {
        var pr = progress(a), st = a.status || 'not-started';
        put(POS[k], POS[i], '<a class="hcell act p-' + p.id + ' s-' + st + dim + '" href="#/harada/' + a.id + '" title="' + esc(a.id + ' · ' + a.title + ' · ' + pr.pct + '%') + '" style="--p:' + pr.pct + '%"><b>' + esc(a.id) + '</b><span>' + esc(a.title) + '</span><i></i></a>');
      });
    });
    return '<div class="hchart" role="grid" aria-label="Open Window 64 chart">' + cells.join('') + '</div><div class="hlegend"><span><i class="s-not-started"></i>Not started</span><span><i class="s-active"></i>Active</span><span><i class="s-paused"></i>Paused</span><span><i class="s-done"></i>Achieved</span><span class="muted">The bar in each square is its progress.</span></div>';
  }
  function actionList(all, f) {
    var now = SR.realYM();
    var list = all.filter(function (x) {
      var a = x.a;
      if (f.pillar && a.pillar !== f.pillar) return false;
      if (f.status && (a.status || 'not-started') !== f.status) return false;
      if (f.school && a.school !== f.school && (a.also || []).indexOf(f.school) < 0) return false;
      if (f.upcoming && !upcomingMs(a).length) return false;
      return true;
    });
    var tools = '<div class="toolbar wrap"><div class="row gap wrap">' +
      '<select class="input sm" data-hf="status" aria-label="Status"><option value="">Any status</option>' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select>' +
      '<select class="input sm" data-hf="school" aria-label="School"><option value="">Any school</option>' + D().schools.map(function (s) { return '<option value="' + esc(s.code) + '"' + (f.school === s.code ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<label class="chk"><input type="checkbox" data-hf="upcoming"' + (f.upcoming ? ' checked' : '') + '><span>Upcoming milestone</span></label></div><span class="muted small">' + list.length + ' of 64</span></div>';
    return SR.panel('All actions', tools + (list.length ? '<div class="hlist">' + list.map(function (x) {
      var a = x.a, st = a.status || 'not-started';
      return '<a class="hrow p-' + a.pillar + ' s-' + st + '" href="#/harada/' + a.id + '"><span class="hchip p-' + a.pillar + '">' + esc(a.id) + '</span><span class="hr-t"><b>' + (a.priority ? '★ ' : '') + esc(a.title) + '</b><small>' + esc(KIND[a.kind] || '') + (a.cadence ? ' · ' + esc(a.cadence) : '') + ' · ' + esc(short(a.school)) + ' · from ' + esc(ymLabel(a.month)) + ' W' + a.week + ' · ' + esc(x.p.detail) + '</small></span>' +
        '<span class="pill st-' + (st === 'done' ? 'done' : st === 'active' ? 'progress' : st === 'paused' ? 'later' : 'open') + '">' + STATUS[st] + '</span>' + ring(x.p.pct) + '</a>';
    }).join('') + '</div>' : SR.empty('No actions match these filters.')));
  }
  A.hf = function (b) { UI.hf = UI.hf || {}; var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); UI.hf[k] = UI.hf[k] === v ? '' : v; if (location.hash.replace(/^#\/?/, '') !== 'harada') location.hash = '#/harada'; else render(true); };
  SR.changeHandlers.push(function (e) {
    var t = e.target; if (!t.matches('[data-hf]')) return;
    UI.hf = UI.hf || {}; UI.hf[t.getAttribute('data-hf')] = t.type === 'checkbox' ? t.checked : t.value; render(true); return true;
  });

  function actionView(id) {
    var a = action(id); if (!a) return SR.empty('Action not found.');
    var p = progress(a), st = a.status || 'not-started', sc = school(a.school), ms = a.milestones || [];
    var acts = D().harada.actions.filter(function (x) { return x.pillar === a.pillar; }), i = acts.indexOf(a), prev = acts[i - 1], next = acts[i + 1];
    var h = SR.head({ kicker: '<a href="#/harada">' + icon('left') + ' Harada Protocol</a> · ' + esc(pillarName(a.pillar)) + ' · ' + esc(KIND[a.kind] || '') + (a.cadence ? ' · ' + esc(a.cadence) : ''),
      title: '<span class="hchip big p-' + a.pillar + '">' + esc(a.id) + '</span> ' + esc(a.title),
      sub: '<div class="hprog">' + bar(p.pct) + '<span>' + p.pct + '% · ' + esc(p.detail) + '</span></div>',
      actions: '<div class="pager">' + (prev ? '<a class="btn sm ghost" href="#/harada/' + prev.id + '">' + icon('left') + '<span>' + esc(prev.id) + '</span></a>' : '') + (next ? '<a class="btn sm ghost" href="#/harada/' + next.id + '"><span>' + esc(next.id) + '</span>' + icon('right') + '</a>' : '') + '</div>' +
        '<button class="btn sm ' + (a.priority ? '' : 'ghost') + '" data-act="hprio" data-id="' + a.id + '">' + (a.priority ? '★ Priority' : '☆ Make a priority') + '</button>' });
    var main = '';
    if (a.purpose) main += SR.panel('Why it matters', '<p class="lead">' + esc(a.purpose) + '</p>');
    var track = '<label class="flabel" for="hst">Status</label><select class="input" id="hst" data-hstat="' + a.id + '">' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (st === k ? ' selected' : '') + '>' + (a.kind === 'recurring' || a.kind === 'capability' ? { 'not-started': 'Not started', active: 'Practicing', paused: 'Paused', done: 'Established' }[k] : STATUS[k]) + '</option>'; }).join('') + '</select>';
    if (a.kind === 'recurring') {
      var log = (a.log || []).slice().sort().reverse();
      track += '<div class="rec"><p class="small">Log each time you do it (' + esc(a.cadence || 'regularly') + '). ' + esc(p.detail) + '.</p><div class="row gap"><input class="input sm" type="date" id="hlogd" value="' + SR.today() + '"><button class="btn sm" data-act="hlog" data-id="' + a.id + '">' + icon('check') + '<span>Log practice</span></button></div>' +
        (log.length ? '<ul class="hlog">' + log.slice(0, 12).map(function (d) { return '<li>' + esc(SR.dateLabel(d)) + ', ' + d.slice(0, 4) + '<button class="iconbtn" data-act="hunlog" data-id="' + a.id + '" data-d="' + d + '" title="Remove">' + icon('x') + '</button></li>'; }).join('') + '</ul>' + (log.length > 12 ? '<p class="muted small">+' + (log.length - 12) + ' earlier</p>' : '') : '') + '</div>';
    }
    if (a.kind === 'capability') {
      var lv = a.level || 0, s = '';
      for (var k = 0; k <= 5; k++) s += '<button class="sc' + (lv === k ? ' on' : '') + '" data-act="hlevel" data-id="' + a.id + '" data-v="' + k + '">' + k + '</button>';
      track += '<label class="flabel">Capability level</label><div class="scale six">' + s + '</div><p class="muted small">0 not begun · 1 learning · 2 practicing · 3 reliable · 4 strong · 5 mastery. Move it whenever it feels true.</p>';
    }
    main += SR.panel('Progress', track);
    if (ms.length) main += SR.panel('Milestones', '<ul class="hmsl">' + ms.map(function (x) { var d = (a.ms || {})[x[0]]; return '<li class="' + (d ? 'on' : '') + '"><label class="chk"><input type="checkbox" data-hms="' + a.id + '" data-l="' + esc(x[0]) + '"' + (d ? ' checked' : '') + '><span><b>' + esc(x[0]) + '</b><small>' + (d ? 'Reached ' + esc(SR.dateLabel(d)) : 'Target ' + esc(ymLong(x[1]))) + '</small></span></label></li>'; }).join('') + '</ul>');
    main += SR.panel('Linked assignments', p.links.length ? '<div class="alist">' + p.links.map(function (x) { return SR.aRow({ m: x.m, g: x.g, due: SR.dueOf(x.m, x.g) }, { school: true, module: true }); }).join('') + '</div>' : '<p class="muted small">None yet.</p>', { actions: '<span class="muted small">' + p.done + ' of ' + p.links.length + ' done</span>' });
    var ev = (D().sovereignty || []).filter(function (e) { return e.action === a.id; });
    main += SR.panel('Evidence in your Ledger', (ev.length ? '<ul class="led-mini">' + ev.map(function (e) { return '<li><a href="#/ledger/' + e.id + '"><b>' + esc(e.title) + '</b><span>' + esc(SR.dateLabel(e.date)) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="muted small">Nothing recorded for this action yet.</p>') + '<button class="btn sm ghost" data-act="sovnew" data-action="' + a.id + '" data-school="' + esc(a.school) + '">' + icon('plus') + '<span>Record evidence</span></button>');
    main += SR.panel('Notes', '<textarea class="input" rows="4" data-hnotes="' + a.id + '" placeholder="Strategy, obstacles, what’s next…">' + esc(a.notes || '') + '</textarea><div class="muted small" id="hnotestate">Saves as you type.</div>');
    var first = p.links[0];
    var side = SR.panel('Where it lives', '<dl class="glance"><dt>Pillar</dt><dd>' + esc(pillarName(a.pillar)) + '</dd><dt>School</dt><dd><a href="' + SR.schoolHref(a.school) + '">' + esc(sc.name) + '</a></dd>' + ((a.also || []).length ? '<dt>Also</dt><dd>' + a.also.map(function (c) { return '<a href="' + SR.schoolHref(c) + '">' + esc(school(c).name) + '</a>'; }).join(', ') + '</dd>' : '') +
      '<dt>Begins</dt><dd>' + esc(ymLong(a.month)) + ', Module ' + a.week + '</dd><dt>Type</dt><dd>' + esc(KIND[a.kind] || '') + '</dd></dl>' + (first ? '<a class="btn sm" href="' + SR.goalHref(first.m, first.g) + '">Open first assignment</a>' : ''));
    side += SR.panel('In this pillar', '<ul class="hpri">' + acts.map(function (x) { return '<li class="p-' + x.pillar + (x === a ? ' on' : '') + '"><a href="#/harada/' + x.id + '"><span class="hp-id p-' + x.pillar + '">' + esc(x.id) + '</span><span class="hp-t">' + esc(x.title) + '</span>' + ring(progress(x).pct) + '</a></li>'; }).join('') + '</ul>');
    return h + '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  }
  function touchA(a, msg) { a.t = Date.now(); save(msg + ': ' + a.id); render(true); }
  A.hprio = function (b, id) { var a = action(id); a.priority = !a.priority; touchA(a, a.priority ? 'Harada priority' : 'Harada priority removed'); };
  A.hlog = function (b, id) {
    var a = action(id), d = document.getElementById('hlogd').value || SR.today(); a.log = a.log || [];
    if (a.log.indexOf(d) >= 0) return toast('Already logged for ' + SR.dateLabel(d));
    a.log.push(d); if (!a.status || a.status === 'not-started') a.status = 'active'; touchA(a, 'Logged practice'); toast('Logged · ' + SR.dateLabel(d));
  };
  A.hunlog = function (b, id) { var a = action(id), d = b.getAttribute('data-d'); a.log = (a.log || []).filter(function (x) { return x !== d; }); touchA(a, 'Removed practice'); };
  A.hlevel = function (b, id) { var a = action(id); a.level = +b.getAttribute('data-v'); if (a.level > 0 && (!a.status || a.status === 'not-started')) a.status = 'active'; touchA(a, 'Capability level'); };
  SR.changeHandlers.push(function (e) {
    var t = e.target;
    if (t.matches('[data-hstat]')) { var a = action(t.getAttribute('data-hstat')); a.status = t.value; touchA(a, 'Harada status'); return true; }
    if (t.matches('[data-hms]')) { var b = action(t.getAttribute('data-hms')), l = t.getAttribute('data-l'); b.ms = b.ms || {}; if (t.checked) b.ms[l] = SR.today(); else delete b.ms[l]; if (t.checked && (!b.status || b.status === 'not-started')) b.status = 'active'; touchA(b, 'Milestone'); return true; }
  });
  var hnTimer;
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-hnotes]')) return;
    var a = action(t.getAttribute('data-hnotes')); if (!a) return; a.notes = t.value;
    var st = document.getElementById('hnotestate'); if (st) st.textContent = 'Saving…';
    clearTimeout(hnTimer); hnTimer = setTimeout(function () { a.t = Date.now(); save('Harada notes: ' + a.id); var s2 = document.getElementById('hnotestate'); if (s2) s2.textContent = 'Saved.'; }, 1200);
  });

  SR.schoolHarada = function (code) {
    var H = D().harada; if (!H || !H.actions) return '';
    var list = H.actions.filter(function (a) { return a.school === code || (a.also || []).indexOf(code) >= 0; });
    if (!list.length) return '';
    return SR.panel('Harada actions here', '<ul class="hpri">' + list.map(function (a) { return '<li class="p-' + a.pillar + '"><a href="#/harada/' + a.id + '"><span class="hp-id p-' + a.pillar + '">' + esc(a.id) + '</span><span class="hp-t">' + esc(a.title) + '</span>' + ring(progress(a).pct) + '</a></li>'; }).join('') + '</ul>', { actions: '<a class="textlink" href="#/harada">Chart</a>' });
  };

  /* ================= the Sovereignty Ledger ================= */
  function sov(id) { return (D().sovereignty || []).filter(function (e) { return e.id === id; })[0]; }
  V.ledger = function (id) {
    SR.crumbs([['Sovereignty Ledger', '#/ledger']].concat(id ? [['Entry']] : []));
    if (id) return entryView(id);
    var f = UI.lf || {}, L = (D().sovereignty || []).slice().sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : (b.date || '') > (a.date || '') ? 1 : 0; });
    var list = L.filter(function (e) { var a = action(e.action); return (!f.school || e.school === f.school) && (!f.pillar || (a && a.pillar === f.pillar)); });
    var h = SR.head({ kicker: 'Private · evidence of execution', title: 'Sovereignty Ledger', actions: '<button class="btn sm" data-act="sovnew">' + icon('plus') + '<span>New entry</span></button>' });
    h += '<p class="muted small intro">A record of what you have actually done: decisions made, work shipped, promises kept. Entries can link to a Harada action, a school and the evidence that proves it.</p>';
    h += '<div class="toolbar wrap"><div class="row gap wrap"><select class="input sm" data-lf="school" aria-label="School"><option value="">All schools</option>' + D().schools.map(function (s) { return '<option value="' + esc(s.code) + '"' + (f.school === s.code ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<select class="input sm" data-lf="pillar" aria-label="Pillar"><option value="">All pillars</option>' + (D().harada.pillars || []).map(function (p) { return '<option value="' + p.id + '"' + (f.pillar === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div><span class="muted small">' + list.length + ' entr' + (list.length === 1 ? 'y' : 'ies') + '</span></div>';
    if (!list.length) return h + SR.empty(L.length ? 'No entries match.' : 'No entries yet. When you finish a substantive assignment you’ll be offered the chance to record it here, or add one now.', '<button class="btn sm" data-act="sovnew">New entry</button>');
    var lastM = '';
    h += '<div class="ledger">';
    list.forEach(function (e) {
      var mth = (e.date || '').slice(0, 7); if (mth !== lastM) { h += '<h3 class="month-h">' + esc(mth ? ymLong(mth) : 'Undated') + '</h3>'; lastM = mth; }
      var a = action(e.action), nf = (e.files || []).length + refFiles(e).length;
      h += '<a class="lrow" href="#/ledger/' + e.id + '"><span class="lr-d"><b>' + (e.date ? +e.date.slice(8) : '·') + '</b><small>' + (e.date ? SR.MONTHS[+e.date.slice(5, 7) - 1] : '') + '</small></span><span class="lr-t"><b>' + esc(e.title) + '</b>' + (e.desc ? '<span>' + esc(e.desc) + '</span>' : '') + '</span>' +
        '<span class="lr-m">' + (a ? '<em class="hchip p-' + a.pillar + '">' + esc(a.id) + '</em>' : '') + (e.school ? '<em class="acode">' + esc(short(e.school)) + '</em>' : '') + (nf ? '<em class="muted small">' + icon('file') + nf + '</em>' : '') + '</span></a>';
    });
    return h + '</div>';
  };
  SR.changeHandlers.push(function (e) { var t = e.target; if (!t.matches('[data-lf]')) return; UI.lf = UI.lf || {}; UI.lf[t.getAttribute('data-lf')] = t.value; render(true); return true; });
  function refFiles(e) { var out = []; (e.refs || []).forEach(function (r) { var x = SR.findGoal(r); if (x) x.goal.files.forEach(function (f) { out.push(SR.fileItem(f, 'goal', x.mod, x.goal)); }); }); return out; }
  function entryView(id) {
    var e = sov(id); if (!e) return SR.empty('Entry not found.');
    var a = action(e.action), view = SR.pref('view.files') || 'grid';
    var h = SR.head({ kicker: '<a href="#/ledger">' + icon('left') + ' Sovereignty Ledger</a>' + (e.date ? ' · ' + esc(ymLong(e.date.slice(0, 7))) : ''), title: esc(e.title),
      sub: '<div class="hprog"><span>' + esc(e.date ? SR.dateLabel(e.date) + ', ' + e.date.slice(0, 4) : '') + (e.school ? ' · ' + esc(school(e.school).name) : '') + '</span>' + (a ? '<a class="hchip p-' + a.pillar + '" href="#/harada/' + a.id + '">' + esc(a.id) + '</a>' : '') + '</div>',
      actions: '<button class="btn sm ghost" data-act="sovedit" data-id="' + e.id + '">' + icon('edit') + '<span>Edit</span></button><button class="btn sm ghost" data-act="sovdel" data-id="' + e.id + '">' + icon('trash') + '<span>Delete</span></button>' });
    var main = SR.panel('What you did', e.desc ? '<p class="lead">' + esc(e.desc) + '</p>' : '<p class="muted small">No description.</p>');
    if (e.reflection) main += SR.panel('Reflection', '<p class="reflect">' + esc(e.reflection) + '</p>');
    var own = (e.files || []).map(function (f) { return SR.fileItem(f, 'sov', e); }), linked = refFiles(e);
    main += SR.panel('Evidence', SR.dropzone('sov:' + e.id, 'Drop evidence here, or') + (own.length ? SR.fileView(own, { view: view }) : '') +
      (linked.length ? '<div class="kicker" style="margin-top:14px">From the linked assignment</div>' + SR.fileView(linked, { view: view, readonly: true }) : ''), { actions: SR.viewToggle('files', view) });
    var refs = (e.refs || []).map(function (r) { var x = SR.findGoal(r); return x ? SR.aRow({ m: x.mod, g: x.goal, due: SR.dueOf(x.mod, x.goal) }, { school: true, module: true }) : ''; }).join('');
    var side = refs ? SR.panel('Linked assignment', '<div class="alist compact">' + refs + '</div>') : '';
    if (a) side += SR.panel('Harada action', '<a class="linkrow hlink p-' + a.pillar + '" href="#/harada/' + a.id + '"><span class="hchip p-' + a.pillar + '">' + esc(a.id) + '</span><span>' + esc(a.title) + '<small>' + esc(pillarName(a.pillar)) + '</small></span>' + ring(progress(a).pct) + '</a>');
    return h + '<div class="cols"><div class="col-main">' + main + '</div><div class="col-side">' + side + '</div></div>';
  }
  A.sovnew = function (b) {
    var act = b.getAttribute('data-action') || '', sc = b.getAttribute('data-school') || '';
    SR.modal('New Ledger entry', ledgerForm({ date: SR.today(), action: act, school: sc }, null), { cls: 'wide', foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="sovsave">Add entry</button>' });
  };
  A.sovedit = function (b, id) { var e = sov(id); if (!e) return; SR.modal('Edit entry', ledgerForm(e, null), { cls: 'wide', foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm" data-act="sovsave" data-id="' + e.id + '">Save</button>' }); };
  A.sovdel = function (b, id) {
    var e = sov(id); if (!e) return;
    SR.modal('Delete this entry?', '<p>Delete “' + esc(e.title) + '” from your Ledger' + ((e.files || []).length ? ', with the ' + e.files.length + ' file' + (e.files.length === 1 ? '' : 's') + ' uploaded to it' : '') + '? Linked assignments and their evidence stay as they are.</p>',
      { foot: '<button class="btn sm ghost" data-act="closemodal">Cancel</button><button class="btn sm danger" data-act="sovdel2" data-id="' + e.id + '">Delete</button>' });
  };
  A.sovdel2 = function (b, id) {
    var e = sov(id); if (!e) return;
    D().sovereignty = D().sovereignty.filter(function (x) { return x.id !== id; }); D().removed = (D().removed || []).concat([id]);
    (e.files || []).forEach(function (f) { Store.deleteFile(f.path, f.sha).catch(function () {}); });
    save('Deleted Ledger entry'); SR.closeModal(); location.hash = '#/ledger'; toast('Entry deleted');
  };
  /* uploads into a Ledger entry */
  var prevList = SR.studioList;
  SR.studioList = function (ctx) {
    if (ctx.indexOf('sov:') === 0) { var e = sov(ctx.slice(4)); if (!e) return null; e.files = e.files || []; return { list: e.files, owner: e, parts: ['ledger', e.id] }; }
    return prevList ? prevList(ctx) : null;
  };

  /* ================= calendar: this month, week by week ================= */
  SR.calToggle = function (cur) {
    return '<div class="seg"><button class="' + (cur === 'months' ? 'on' : '') + '" data-act="calview" data-v="months">Months</button><button class="' + (cur === 'weeks' ? 'on' : '') + '" data-act="calview" data-v="weeks">Weeks</button></div>';
  };
  A.calview = function (b) { UI.calView = b.getAttribute('data-v'); render(false); };
  A.calweeks = function () { UI.calView = 'weeks'; location.hash = '#/calendar'; render(false); };
  SR.calendarWeeks = function (ym) {
    var mods = SR.monthMods(ym), wn = ym === SR.realYM() ? SR.weekNow(ym) : 0;
    var h = SR.head({ kicker: esc(ymLong(ym)) + ' · four weekly modules · change the month in the top bar', title: 'Calendar', actions: SR.calToggle('weeks') });
    h += '<div class="calw-wrap"><table class="calw"><thead><tr><th>School</th>' + [1, 2, 3, 4].map(function (n) { return '<th class="' + (n === wn ? 'now' : '') + '">Module ' + n + '<span>' + esc(SR.weekLabel(ym, n)) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
      mods.map(function (m) {
        return '<tr><th><a href="' + SR.modHref(m) + '"><b>' + esc(short(m.school)) + '</b><span>' + esc(m.title) + '</span></a></th>' + m.weeks.map(function (w) {
          return '<td class="' + (w.n === wn ? 'now' : '') + '"><a class="cw-t" href="' + SR.weekHref(m, w.n) + '">' + esc(w.title || 'Week ' + w.n) + '</a>' + w.assignments.map(function (g) {
            return '<a class="cw-a st-' + stOf(m, g) + '" href="' + SR.goalHref(m, g) + '">' + icon(g.done ? 'check' : 'circle') + '<span>' + esc(SR.goalLabel(m, g)) + '</span></a>';
          }).join('') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    var moved = SR.assignments(function (a) { return a.g.due && a.due.slice(0, 7) === ym && a.m.month !== ym; });
    if (moved.length) h += SR.panel('Moved into ' + esc(ymLong(ym)), '<div class="alist">' + moved.map(function (a) { return SR.aRow(a, { school: true, module: true }); }).join('') + '</div>');
    return h;
  };

  /* ================= export: add worksheets, the Harada Protocol and the Ledger ================= */
  SR.exportExtra = function (ln) {
    var d = D();
    if (d.harada && d.harada.actions && d.harada.actions.length) {
      ln('# ' + (d.harada.name || 'Harada Protocol')); ln(); ln('Central objective: ' + (d.harada.goal || '') + ' (' + (d.harada.date || '') + ')'); ln();
      d.harada.pillars.forEach(function (p) {
        ln('## ' + p.name); ln();
        d.harada.actions.filter(function (a) { return a.pillar === p.id; }).forEach(function (a) { var pr = progress(a); ln('- ' + a.id + ' ' + a.title + ' — ' + STATUS[a.status || 'not-started'] + ', ' + pr.pct + '% (' + pr.detail + ')' + (a.notes ? '\n  Notes: ' + a.notes.replace(/\n/g, ' ') : '')); });
        ln();
      });
    }
    if ((d.sovereignty || []).length) {
      ln('# Sovereignty Ledger'); ln();
      d.sovereignty.forEach(function (e) { ln('## ' + (e.date || '') + ' · ' + e.title); if (e.action) ln('Harada action: ' + e.action); if (e.desc) { ln(); ln(e.desc); } if (e.reflection) { ln(); ln('> ' + e.reflection.replace(/\n/g, '\n> ')); } (e.files || []).forEach(function (f) { ln('- File: ' + f.name + ' (' + f.path + ')'); }); ln(); });
    }
  };
})();
