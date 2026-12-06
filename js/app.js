/* Shedonist Resource — pages and actions. */
(function () {
  'use strict';

  /* ---------- photos (free to use, from Unsplash; swap any of these for your own) ---------- */
  var U = function (id, w, h) { return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&q=72&w=' + (w || 1800) + (h ? '&h=' + h : ''); };
  var PHOTOS = {
    entry: '1725809590844-409adc95db52',   // marble bust on olive green
    home: '1731763941642-5be9b905d36a',    // amber glass bottles, moody
    introA: '1617325721270-06dce2689456',  // rattan armchair
    introB: '1771583802865-7b5e2ec47b54',  // amber dropper bottle in ice
    month: '1768977652888-45fcedd3394a',   // blurred golden window
    sim: '1793539267098-43390cb7ba2e',     // dropper bottle with olive branch
    schools: '1610790953079-aca4bf5a04b0', // dried golden flowers
    modules: '1637623399155-e52846751250', // windows, soft light
    plan: '1620763050148-af058ab2fff0',    // champagne silk
    settings: '1636400397470-104101d3f4f4' // candle and book
  };
  var SCHOOL_PHOTOS = { 'SM 101': '1636400397470-104101d3f4f4', 'WF 101': '1589180176337-503fed4bcfe0', 'IE 101': '1648994517761-a35b826d5456',
    'HL 101': '1774175927603-129481b459c6', 'IC 101': '1781604882547-7a6c70a18a8d', 'HV 101': '1790293840936-9a26d7cdfa9a', 'BP 101': '1588405748880-12d1d2a59f75' };

  var D = null;
  var UI = { lib: 'All' };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var app = document.getElementById('app');

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function now() { return window.__TODAY ? new Date(window.__TODAY + 'T12:00:00') : new Date(); }
  function today() { var d = now(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function stamp() { var d = new Date(); return today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function curYM() { return today().slice(0, 7); }
  function ymLabel(ym) { var p = ym.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function ymLong(ym) { var p = ym.split('-'); return LONG[+p[1] - 1] + ' ' + p[0]; }
  function ymAdd(ym, k) { var p = ym.split('-'), y = +p[0], m = +p[1] + k; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + pad(m); }
  function range(m) { return ymLabel(m.start) + ' — ' + ymLabel(m.end); }
  function windowOf(m) { var c = curYM(); return c < m.start ? 'Upcoming' : (c > m.end ? 'Past' : 'Now'); }
  function school(code) { return D.schools.filter(function (s) { return s.code === code; })[0] || { code: code, name: code, about: '' }; }
  function mod(id) { return D.modules.filter(function (m) { return m.id === id; })[0]; }
  function modByName(n) { return D.modules.filter(function (m) { return m.name === n; })[0]; }
  function msOf(id) { return D.milestones.filter(function (x) { return x.module === id; }); }
  function pct(list) { return list.length ? Math.round(100 * list.filter(function (x) { return x.done; }).length / list.length) : 0; }
  function modPct(id) { return pct(msOf(id)); }
  function schoolPct(code) { var ids = D.modules.filter(function (m) { return m.school === code; }).map(function (m) { return m.id; }); return pct(D.milestones.filter(function (x) { return ids.indexOf(x.module) >= 0; })); }
  function schoolPhoto(code) { var s = school(code); return s.photo || SCHOOL_PHOTOS[code] || PHOTOS.schools; }
  function photo(id, cls, w, alt) { return '<div class="photo ' + (cls || '') + '"><img src="' + U(id, w) + '" alt="' + esc(alt || '') + '" loading="lazy"></div>'; }
  function prog(p, label) { return '<div class="prog"><i style="width:' + p + '%"></i></div><div class="prog-row"><span>' + esc(label || 'Milestones') + '</span><span>' + p + '%</span></div>'; }
  function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2800); }

  /* CAPS — Script title from a name: "Self-Trust" → SELF — Trust; "Hair Growth & Olaplex" → HAIR GROWTH — Olaplex */
  function split(name) {
    var a, b;
    if (name.indexOf(' & ') > 0) { var i = name.lastIndexOf(' & '); a = name.slice(0, i); b = name.slice(i + 3); }
    else if (/^[^\s]+-[^\s]+$/.test(name)) { var j = name.indexOf('-'); a = name.slice(0, j); b = name.slice(j + 1); }
    else if (name.indexOf(' ') > 0) { var k = name.lastIndexOf(' '); a = name.slice(0, k); b = name.slice(k + 1); }
    else { a = name; b = ''; }
    return [a, b];
  }
  function title(a, b, cls) {
    return '<h1 class="title ' + (cls || '') + '"><span class="t-caps">' + esc(a) + '</span>' + (b ? '<span class="t-dash">—</span><span class="t-script">' + esc(b) + '</span>' : '') + '</h1>';
  }
  function titleOf(name, cls, fallback) { var p = split(name); return title(p[0], p[1] || fallback || '', cls); }

  /* Which pace lines apply to a month ("Dec 2026", "Feb–Apr 2029", "Oct 2030–Jan 2031", "Every week") */
  function paceFor(line, ym) {
    var head = line.split(':')[0], re = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:\s+(\d{4}))?/g, t, toks = [];
    while ((t = re.exec(head))) toks.push({ m: MONTHS.indexOf(t[1]) + 1, y: t[2] ? +t[2] : null });
    if (!toks.length) return 'always';
    var a = toks[0], b = toks[toks.length - 1];
    if (!b.y) return 'no';
    var ay = a.y || (a.m > b.m ? b.y - 1 : b.y);
    var s = ay + '-' + pad(a.m), e = b.y + '-' + pad(b.m);
    return (ym >= s && ym <= e) ? 'yes' : 'no';
  }
  function paceSplit(line) { var i = line.indexOf(':'); return i < 0 ? ['', line] : [line.slice(0, i), line.slice(i + 1).trim()]; }
  function currentPace(m, ym) { var l = m.pace.filter(function (x) { return paceFor(x, ym) === 'yes'; }); return l.length ? l : m.pace.filter(function (x) { return paceFor(x, ym) === 'always'; }); }

  /* Aspiration */
  function balance() { return D.ledger.reduce(function (a, l) { return l.type === 'Fear' ? a : a + l.points; }, 0); }
  function meter() {
    var n = now(), since = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6), net = 0;
    D.ledger.forEach(function (l) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(l.when || ''); if (!m) return; var d = new Date(+m[1], +m[2] - 1, +m[3]); if (d >= since && l.type !== 'Reward') net += l.points; });
    var level = net < 0 ? 'Red' : net < 50 ? 'Green' : net < 150 ? 'Gold' : 'Platinum';
    var segs = net < 0 ? Math.max(1, Math.min(3, Math.round((net + 60) / 20))) : Math.max(1, Math.min(10, Math.round((net + 50) / 25)));
    return { net: net, level: level, segs: segs };
  }
  function meterHtml() { var m = meter(), s = ''; for (var i = 0; i < 10; i++) s += '<i class="' + (i < m.segs ? 'on' : '') + '"></i>'; return '<div class="meter lvl-' + m.level + '">' + s + '</div><div class="label">Meter · ' + m.level + ' · ' + (m.net >= 0 ? '+' : '') + m.net + ' this week</div>'; }
  function timesOf(name) { return D.ledger.filter(function (l) { return l.item === name; }).length; }

  /* ---------- shared blocks ---------- */
  function footer() {
    var g = D.settings['Graduation Date'] || '2031-04-30';
    return '<footer class="foot"><div class="wrap grid2"><div>' + title("Let's", 'Indulge', 'sm') +
      '<p class="mono" style="max-width:420px;margin-top:26px">' + esc(D.settings['Motto'] || '') + '</p></div>' +
      '<div><div class="k">Lifetime Aspiration</div><p style="font-size:18px;margin:8px 0 24px">' + esc(D.settings['Lifetime Aspiration'] || '') + '</p>' +
      '<div class="k">Graduation</div><p class="mono" style="margin:8px 0 24px">' + esc(ymLong(g.slice(0, 7))) + '</p>' +
      '<a class="btn" href="#/settings">Settings &amp; Backup</a></div></div>' +
      '<div class="wrap bottom"><span>Shedonist Resource · Personal Sovereignty</span><span>Your data: ' + esc((Store.config() || {}).repo || '') + ' (private) · Photos from Unsplash</span></div></footer>';
  }

  function hero(o) {
    return '<section class="hero ' + (o.short ? 'short' : '') + '">' + photo(o.photo, 'shade', 2000) +
      (o.l ? '<div class="corner l">' + o.l + '</div>' : '') + (o.r ? '<div class="corner r">' + o.r + '</div>' : '') +
      '<div class="in">' + o.title + (o.lede ? '<p class="lede">' + o.lede + '</p>' : '') + (o.actions ? '<div class="actions">' + o.actions + '</div>' : '') + '</div></section>';
  }

  /* ---------- views ---------- */
  var V = {};

  V.home = function () {
    var ym = curYM(), row = D.plan.filter(function (p) { return p.month === ym; })[0];
    var f = row && modByName(row.focus);
    var h = '';
    if (!row) {
      var first = D.plan[0];
      h += hero({ photo: PHOTOS.home, title: ym < first.month ? title('Almost', 'Time') : title('Graduated', 'Sovereign'),
        l: 'Personal Sovereignty', r: esc(ymLabel(ym)),
        lede: ym < first.month ? 'Your curriculum begins in ' + esc(first.label) + '.' : 'Every month is in your record.' });
    } else if (f) {
      var lines = currentPace(f, ym);
      h += hero({ photo: schoolPhoto(f.school), title: titleOf(f.name),
        l: 'This month · ' + esc(row.label), r: 'Focus module<br>' + esc(f.school),
        lede: lines.map(function (l) { return esc(paceSplit(l)[1]); }).join('<br>'),
        actions: '<a class="btn" href="#/module/' + f.id + '">Open module</a>' });
    } else {
      h += hero({ photo: PHOTOS.month, title: title('Light', 'Month'), l: 'This month · ' + esc(row.label), r: 'No focus module',
        lede: esc(row.season || 'Keep your background modules going and rest.') });
    }

    // Intro
    var grad = D.settings['Graduation Date'] || '2031-04-30', end = new Date(grad + 'T12:00:00'), n = now();
    var months = Math.max(0, (end.getFullYear() - n.getFullYear()) * 12 + end.getMonth() - n.getMonth());
    var overall = pct(D.milestones);
    h += '<section class="band bone"><div class="wrap grid2"><div>' + title('In my', 'sovereign era', 'sm stack') +
      '<p class="mono" style="max-width:440px;margin:34px 0 0">' + esc(D.settings['Lifetime Aspiration (details)'] || '') + '</p>' +
      '<div style="display:flex;gap:46px;margin-top:40px;flex-wrap:wrap"><div><div class="k">Months to graduation</div><div class="points" style="font-size:64px">' + months + '</div></div>' +
      '<div><div class="k">All milestones</div><div class="points" style="font-size:64px">' + overall + '%</div></div></div></div>' +
      '<div class="collage">' + photo(PHOTOS.introB, '', 700) + photo(PHOTOS.introA, '', 900) + '</div></div></section>';

    // This month
    if (row) {
      var bgs = [row.bg1, row.bg2].filter(String).map(modByName).filter(Boolean);
      h += '<section class="band bone2"><div class="wrap"><div class="rowtitle"><h2>This month</h2><span class="rule"></span><span class="tag">' + esc(row.label) + (row.season ? ' · ' + esc(row.season) : '') + '</span></div>';
      if (f) h += '<a class="bgrow" href="#/module/' + f.id + '"><div><div class="k">Focus · ' + esc(f.school) + '</div><h3>' + esc(f.name) + '</h3>' + prog(modPct(f.id)) + '</div>' +
        '<ul class="pace-list">' + currentPace(f, ym).map(function (l) { var p = paceSplit(l); return '<li class="cur"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul></a>';
      bgs.forEach(function (b) {
        h += '<a class="bgrow" href="#/module/' + b.id + '"><div><div class="k">Background · ' + esc(b.school) + '</div><h3>' + esc(b.name) + '</h3>' + prog(modPct(b.id)) + '</div>' +
          '<ul class="pace-list">' + currentPace(b, ym).slice(0, 3).map(function (l) { var p = paceSplit(l); return '<li><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul></a>';
      });
      var nx = D.plan.filter(function (p) { return p.month === ymAdd(ym, 1); })[0];
      if (nx) h += '<p class="label muted" style="margin-top:22px">Next month · ' + esc(nx.focus || 'no focus module') + ' · ' + esc([nx.bg1, nx.bg2].filter(String).join(' · ')) + '</p>';
      h += '</div></section>';
    }

    // Sim snapshot + wants
    h += '<section class="band ochre"><div class="wrap grid2"><div><div class="k"><span class="plumbob"></span>My Sim · ' + esc(D.settings['Name'] || '') + '</div>' +
      '<div class="points" style="margin-top:18px">' + balance() + '</div><div class="label">Aspiration points to spend</div>' + meterHtml() +
      '<div style="margin-top:34px"><a class="btn cream" href="#/sim">Wants, Fears &amp; Rewards</a></div></div>' +
      '<div><div class="rowtitle"><h3>Today\'s wants</h3><span class="rule"></span></div>' + wfrList('Want', true) + '</div></div></section>';

    // Needs
    h += '<section class="band bone"><div class="wrap grid2"><div>' + title('Daily', 'Needs', 'sm') +
      '<p class="mono" style="max-width:380px;margin-top:28px">One quick check-in a day. Score each need from 1 (empty) to 10 (full). Your Sim stays happy when the bars stay full.</p></div><div>' + needsForm() + '</div></div></section>';

    return h + footer();
  };

  function wfrList(type, compact) {
    var bal = balance();
    var list = D.items.filter(function (i) { return i.type === type && i.active; });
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
    var t = today(), todays = D.needs.filter(function (n) { return n.date === t; })[0], last = todays || D.needs[D.needs.length - 1];
    UI.need = {};
    D.needNames.forEach(function (n) { UI.need[n] = last ? (last.values[n] || 5) : 5; });
    return '<div class="needs">' + D.needNames.map(function (n) {
      var v = UI.need[n];
      return '<div class="need"><label for="n-' + esc(n) + '">' + esc(n) + '</label><div class="nbar ' + nCls(v) + '" id="nb-' + esc(n) + '"><div class="segs">' + segs(v) + '</div>' +
        '<input type="range" min="1" max="10" value="' + v + '" id="n-' + esc(n) + '" data-need="' + esc(n) + '" aria-label="' + esc(n) + '"></div><span class="val" id="nv-' + esc(n) + '">' + v + '</span></div>';
    }).join('') + '</div><div style="display:flex;gap:18px;align-items:center;margin-top:30px;flex-wrap:wrap"><button class="btn" data-act="saveneeds">' +
      (todays ? 'Update today\'s check-in' : 'Save today\'s check-in') + '</button><span class="label muted">' + (todays ? 'Checked in today ✓' : (last ? 'Last check-in ' + esc(last.date) : 'No check-ins yet')) + '</span></div>';
  }
  function nCls(v) { return v >= 7 ? 'hi' : v >= 4 ? 'mid' : 'lo'; }
  function segs(v) { var s = ''; for (var i = 1; i <= 10; i++) s += '<i class="' + (i <= v ? 'on' : '') + '"></i>'; return s; }

  V.sim = function () {
    var overall = pct(D.milestones), grads = D.schools.filter(function (s) { return schoolPct(s.code) === 100; }).length;
    var h = hero({ photo: PHOTOS.sim, title: title('My', 'Sim'), l: 'Personal Sovereignty', r: 'Aspiration · Wants · Fears<br>Rewards · Needs',
      lede: 'Fulfil Wants to earn Aspiration points. Avoid your Fears. Keep your Needs bars full. Spend points on Rewards.' });

    h += '<section class="band ochre"><div class="wrap grid2"><div><div class="k">✦ Lifetime Aspiration</div><h2 class="caps" style="font-size:clamp(24px,3vw,40px);margin:18px 0 22px;letter-spacing:.2em">' + esc(D.settings['Lifetime Aspiration'] || '') + '</h2>' +
      '<p class="mono muted" style="max-width:480px">' + esc(D.settings['Lifetime Aspiration (details)'] || '') + '</p>' + prog(overall, grads + ' of ' + D.schools.length + ' schools graduated') +
      '<ul class="mods">' + D.schools.map(function (s) { return '<li style="' + (schoolPct(s.code) === 100 ? 'background:var(--cream);color:var(--espresso)' : '') + '">' + esc(s.code) + '</li>'; }).join('') + '</ul></div>' +
      '<div><div class="k"><span class="plumbob"></span>' + esc(D.settings['Name'] || '') + '</div><div class="points" style="margin-top:16px">' + balance() + '</div><div class="label">Points to spend on Rewards</div>' + meterHtml() +
      '<p class="mono muted" style="margin-top:22px;font-size:12px">Wants add points and fill the meter. Fears drain the meter, not your points. Rewards spend points. Red below 0 · Green · Gold from 50 · Platinum from 150, over the last 7 days.</p></div></div></section>';

    h += '<section class="band bone"><div class="wrap grid3">' +
      '<div><div class="rowtitle"><h3>Wants</h3><span class="rule"></span></div>' + wfrList('Want') + '</div>' +
      '<div><div class="rowtitle"><h3>Fears</h3><span class="rule"></span></div>' + wfrList('Fear') + '</div>' +
      '<div><div class="rowtitle"><h3>Rewards</h3><span class="rule"></span></div>' + wfrList('Reward') + '</div></div></section>';

    var recent = D.ledger.slice(-15).reverse(), lastNeeds = D.needs.slice(-10).reverse();
    h += '<section class="band espresso"><div class="wrap grid2"><div><div class="rowtitle"><h3>Recent</h3><span class="rule"></span></div>' +
      (recent.length ? '<table class="hist"><tbody>' + recent.map(function (l) {
        return '<tr><td style="white-space:nowrap;opacity:.7">' + esc(String(l.when).slice(5, 16)) + '</td><td>' + esc(l.item) + '<br><span style="opacity:.6">' + esc(l.type) + '</span></td><td>' + (l.points > 0 ? '+' : '') + l.points + '</td><td><button class="textlink" data-act="undo" data-id="' + l.id + '">undo</button></td></tr>';
      }).join('') + '</tbody></table>' : '<p class="mono muted">Nothing yet. Fulfil a Want to earn your first points.</p>') + '</div>' +
      '<div><div class="rowtitle"><h3>Needs history</h3><span class="rule"></span></div>' + (lastNeeds.length ? '<div style="overflow-x:auto"><table class="hist"><thead><tr><th>Date</th>' +
        D.needNames.map(function (n) { return '<th>' + esc(n.slice(0, 4)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lastNeeds.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(r.date.slice(5)) + '</td>' + D.needNames.map(function (n) {
          var v = r.values[n] || 0; return '<td style="color:' + (v >= 7 ? '#b8d7a7' : v >= 4 ? '#e6c77c' : '#e8a6a0') + '">' + v + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="mono muted">No check-ins yet.</p>') + '</div></div></section>';
    return h + footer();
  };

  V.schools = function () {
    var h = hero({ photo: PHOTOS.schools, title: title('Seven', 'Schools'), l: 'My Courses', r: D.modules.length + ' modules<br>' + D.plan.length + ' months', short: true });
    D.schools.forEach(function (s, i) {
      var mods = D.modules.filter(function (m) { return m.school === s.code; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      h += '<section class="band ' + (i % 2 ? 'ochre' : 'bone') + '"><div class="wrap"><div class="rowtitle"><h2>' + esc(s.name) + '</h2><span class="rule"></span><span class="tag">' + esc(s.code) + '</span></div>' +
        '<a class="school-row" href="#/school/' + encodeURIComponent(s.code) + '"><div class="about"><p class="mono">' + esc(s.about) + '</p>' + prog(schoolPct(s.code), mods.length + ' module' + (mods.length === 1 ? '' : 's')) +
        '<ul class="mods">' + mods.map(function (m) { return '<li>' + esc(m.name) + '</li>'; }).join('') + '</ul></div>' + photo(schoolPhoto(s.code), '', 1100, s.name) + '</a></div></section>';
    });
    return h + footer();
  };

  V.school = function (code) {
    var s = school(code), mods = D.modules.filter(function (m) { return m.school === code; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var h = hero({ photo: schoolPhoto(code), title: titleOf(s.name, '', 'School'), l: '<a href="#/schools" style="text-decoration:none">← Schools</a>', r: esc(s.code), lede: esc(s.about), short: true });
    h += '<section class="band bone"><div class="wrap"><div class="rowtitle"><h2>Modules</h2><span class="rule"></span><span class="tag">' + schoolPct(code) + '% complete</span></div>' +
      '<div class="cards">' + mods.map(card).join('') + '</div></div></section>';
    return h + footer();
  };

  function card(m) {
    var w = windowOf(m);
    return '<a class="card" href="#/module/' + m.id + '"><div class="meta"><span>' + esc(m.track) + ' · ' + esc(m.school) + '</span><span class="' + (w === 'Now' ? 'now-dot' : '') + '">' + (w === 'Now' ? '● ' : '') + w + '</span></div>' +
      '<h3>' + esc(m.name) + '</h3><div class="dates">' + esc(range(m)) + '</div>' + prog(modPct(m.id)) + '</a>';
  }

  V.module = function (id) {
    var m = mod(id); if (!m) return '<section class="band bone" style="padding-top:160px"><div class="wrap"><p>Module not found.</p></div></section>';
    var s = school(m.school), ym = curYM(), w = windowOf(m), ms = msOf(id);
    var h = hero({ photo: schoolPhoto(m.school), title: titleOf(m.name, '', m.track), short: true,
      l: '<a href="#/school/' + encodeURIComponent(s.code) + '" style="text-decoration:none">← ' + esc(s.name) + '</a>',
      r: esc(s.code) + ' · Module ' + m.num + '<br>' + esc(m.track) + ' · ' + w,
      lede: esc(range(m)) });
    h += '<section class="band bone"><div class="wrap grid2"><div class="syl">' +
      '<h2>Overview</h2><p class="overview">' + esc(m.overview) + '</p>' +
      '<h2>Goals</h2><ul class="dots">' + m.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' +
      '<h2>Pace</h2><ul class="pace-list">' + m.pace.map(function (l) { var p = paceSplit(l), cur = w === 'Now' && paceFor(l, ym) === 'yes';
        return '<li class="' + (cur ? 'cur' : '') + '"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul>' +
      (m.alongside ? '<p class="label muted" style="margin-top:14px">Runs alongside · ' + esc(m.alongside) + '</p>' : '') +
      '<h2>Readings &amp; Media</h2><ul class="dots">' + m.readings.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' +
      '<h2>Key ideas</h2><ul class="dots">' + m.ideas.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' +
      '<h2>Reflection</h2><p class="reflect">' + esc(m.reflection) + '</p></div>';
    h += '<div class="side"><div class="panel"><div class="rowtitle" style="margin-bottom:10px"><h3>Milestones</h3><span class="rule"></span><span class="tag">' + modPct(id) + '%</span></div>' +
      ms.map(function (x) { return '<label class="ms ' + (x.done ? 'done' : '') + '"><input type="checkbox" data-ms="' + x.id + '"' + (x.done ? ' checked' : '') + '><span>' + esc(x.text) + '</span><small>' + esc(x.doneOn || '') + '</small></label>'; }).join('') +
      '<div class="add" style="grid-template-columns:minmax(0,1fr) auto"><input class="field" id="new-ms" placeholder="Add a milestone or assignment…"><button class="btn small" data-act="addms" data-id="' + id + '">Add</button></div></div>' +
      '<div class="panel"><div class="rowtitle" style="margin-bottom:14px"><h3>My notes</h3><span class="rule"></span><span class="tag" id="notestate"></span></div>' +
      '<textarea class="field" id="notes" placeholder="Reflections, answers, links, anything for this module…">' + esc(m.notes || '') + '</textarea>' +
      '<div style="margin-top:14px"><button class="btn small" data-act="savenotes" data-id="' + id + '">Save notes</button></div></div></div></div></section>';
    return h + footer();
  };

  V.modules = function () {
    var f = UI.lib;
    var list = D.modules.slice().sort(function (a, b) { return a.start === b.start ? (a.track === 'Focus' ? -1 : 1) : (a.start < b.start ? -1 : 1); })
      .filter(function (m) { return f === 'All' || windowOf(m) === f || m.track === f; });
    var h = hero({ photo: PHOTOS.modules, title: title('Module', 'Library'), l: 'Sixteen modules', r: 'Focus · the real work<br>Background · steady habits', short: true });
    h += '<section class="band bone"><div class="wrap"><div class="filters">' + ['All', 'Now', 'Upcoming', 'Past', 'Focus', 'Background'].map(function (x) {
      return '<button class="' + (x === f ? 'on' : '') + '" data-act="lib" data-f="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
      (list.length ? '<div class="cards">' + list.map(card).join('') + '</div>' : '<p class="mono">Nothing here.</p>') + '</div></section>';
    return h + footer();
  };

  V.plan = function () {
    var ym = curYM(), by = {};
    D.plan.forEach(function (p) { var y = p.month.slice(0, 4); (by[y] = by[y] || []).push(p); });
    var link = function (n) { var m = modByName(n); return m ? '<a href="#/module/' + m.id + '">' + esc(n) + '</a>' : esc(n); };
    var h = hero({ photo: PHOTOS.plan, title: title('Month by', 'Month'), l: 'December 2026', r: 'April 2031', short: true,
      lede: 'One focus module (the real work) and up to two background modules (small steady habits) each month.' });
    h += '<section class="band bone"><div class="wrap">';
    Object.keys(by).sort().forEach(function (y) {
      h += '<div class="yearhead"><span class="caps" style="font-size:clamp(28px,4vw,52px)">' + y + '</span></div><div style="overflow-x:auto"><table class="plan"><thead><tr><th>Month</th><th>Focus</th><th>Background</th><th>Season</th></tr></thead><tbody>' +
        by[y].map(function (p) {
          return '<tr class="' + (p.month === ym ? 'cur' : p.month < ym ? 'past' : '') + '"><td class="m">' + esc(p.label) + (p.month === ym ? ' ●' : '') + '</td>' +
            '<td class="f">' + (p.focus ? link(p.focus) : '<span class="muted">—</span>') + '</td><td class="b">' + [p.bg1, p.bg2].filter(String).map(link).join('<br>') + '</td><td class="s">' + esc(p.season) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
    h += '</div></section>';
    return h + footer();
  };

  V.settings = function () {
    var cfg = Store.config() || {};
    var h = hero({ photo: PHOTOS.settings, title: title('Settings &', 'Backup'), l: 'Your data', r: 'Private · on GitHub', short: true });
    h += '<section class="band bone"><div class="wrap grid2"><div>' +
      '<div class="rowtitle"><h3>Where your data lives</h3><span class="rule"></span></div>' +
      '<p class="mono">Everything (syllabi, milestones, points, check-ins and notes) is saved in one file, <b>data.json</b>, in your private GitHub repo <b>' + esc(cfg.owner + '/' + cfg.repo) + '</b>. ' +
      'Every save is kept as a new version there, so nothing is ever overwritten for good. This public site stores no personal content.</p>' +
      '<p class="mono" style="margin-top:18px">Sync: <b id="syncstate">' + esc(Store.statusText || 'Up to date') + '</b></p>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><a class="btn" target="_blank" rel="noopener" href="https://github.com/' + esc(cfg.owner) + '/' + esc(cfg.repo) + '/blob/' + esc(cfg.branch || 'main') + '/data.json">Open data on GitHub</a>' +
      '<button class="btn ghost" data-act="download">Download backup</button></div></div>' +
      '<div><div class="rowtitle"><h3>This device</h3><span class="rule"></span></div>' +
      '<p class="mono">This device is connected with your key. The key is stored only in this browser. To disconnect this device (for example a shared computer), forget it below. Your data stays safe on GitHub.</p>' +
      '<div style="margin-top:24px"><button class="btn ghost" data-act="forget">Forget this device</button></div>' +
      '<div class="rowtitle" style="margin-top:56px"><h3>Edit the curriculum</h3><span class="rule"></span></div>' +
      '<p class="mono">To change a syllabus, the monthly plan, school photos or your Lifetime Aspiration, edit data.json on GitHub (pencil icon) and reload this page.</p></div></div></section>';
    return h + footer();
  };

  /* ---------- entry & connect ---------- */
  function entry() {
    document.body.style.overflow = 'hidden';
    var el = document.createElement('div');
    el.className = 'entry';
    el.innerHTML = '<div class="bg"></div><div class="corner l">Personal Sovereignty</div><div class="corner r">Est. 2026 — 2031</div>' +
      '<div class="stage"><div class="photo portrait"><img src="' + U(PHOTOS.entry, 900) + '" alt=""></div>' +
      '<div class="word"><div class="caps">Shedonist<span class="dots"><i>.</i><i>.</i><i>.</i></span></div><span class="script">Resource</span></div>' +
      '<div class="sub"><i></i>Personal Sovereignty<i></i></div>' +
      '<button class="indulge" id="indulge" type="button">Indulge <span class="heart">&lt;3</span></button></div>';
    document.body.appendChild(el);
    document.getElementById('indulge').addEventListener('click', function () {
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); document.body.style.overflow = ''; start(); }, 850);
    });
  }

  function connect(err) {
    var cfg = Store.config() || { owner: 'mackenziefields', repo: 'shedonist-resource-data' };
    document.getElementById('topbar').hidden = true;
    var dn = new Date(), stampName = dn.getFullYear() + '-' + pad(dn.getMonth() + 1) + '-' + pad(dn.getDate()) + ' ' + pad(dn.getHours()) + pad(dn.getMinutes());
    var keyUrl = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('Shedonist Resource ' + stampName) + '&expires_in=none' +
      '&description=' + encodeURIComponent('Lets my Shedonist Resource site read and save data.json in my private data repo.') +
      '&target_name=' + encodeURIComponent(cfg.owner) + '&contents=write';
    app.innerHTML = '<div class="connect view">' + photo(PHOTOS.introA, '', 1200) + '<div class="form">' +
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
  function save(msg) { D.updated = new Date().toISOString(); Store.change(msg); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !D) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    if (act === 'fulfil') {
      var it = D.items.filter(function (i) { return i.id === id; })[0]; if (!it) return;
      if (it.type === 'Reward' && balance() < it.points) return toast('Not enough Aspiration points yet.');
      var entry = { id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), when: stamp(), type: it.type, item: it.name, points: it.type === 'Want' ? it.points : -it.points, t: Date.now() };
      D.ledger.push(entry);
      save((it.type === 'Want' ? 'Want fulfilled: ' : it.type === 'Fear' ? 'Fear happened: ' : 'Reward cashed in: ') + it.name);
      render(true);
      toast(it.type === 'Want' ? '+' + it.points + ' · ' + it.name : it.type === 'Fear' ? 'Logged. Tomorrow is a fresh start.' : 'Enjoy it: ' + it.name);
    } else if (act === 'undo') {
      D.ledger = D.ledger.filter(function (l) { return l.id !== id; });
      D.removed = (D.removed || []).concat([id]);
      save('Undid a Sim entry'); render(true); toast('Undone');
    } else if (act === 'hide') {
      if (!b._armed) { b._armed = true; b.textContent = 'hide?'; setTimeout(function () { b._armed = false; b.textContent = '×'; }, 2500); return; }
      D.items.forEach(function (i) { if (i.id === id) { i.active = false; i.t = Date.now(); } });
      save('Hid a card'); render(true); toast('Hidden. To restore it, set "active" back to true in data.json.');
    } else if (act === 'additem') {
      var type = b.getAttribute('data-type'), name = document.getElementById('new-' + type).value.trim(), pts = +document.getElementById('pts-' + type).value || 0;
      if (!name) return toast('Type a name first');
      D.items.push({ id: 'i' + Date.now().toString(36), type: type, name: name, points: pts, active: true, t: Date.now() });
      save('Added ' + type.toLowerCase() + ': ' + name); render(true); toast('Added');
    } else if (act === 'saveneeds') {
      var d = today(), vals = Object.assign({}, UI.need), ex = D.needs.filter(function (n) { return n.date === d; })[0];
      if (ex) { ex.values = vals; ex.t = Date.now(); } else D.needs.push({ date: d, values: vals, t: Date.now() });
      save('Needs check-in ' + d); render(true); toast('Needs saved for today');
    } else if (act === 'addms') {
      var inp = document.getElementById('new-ms'), txt = inp.value.trim(); if (!txt) return toast('Type a milestone first');
      D.milestones.push({ id: id + '-' + Date.now().toString(36), module: id, text: txt, done: false, doneOn: '', t: Date.now() });
      save('Added milestone: ' + txt); render(true);
    } else if (act === 'savenotes') {
      var m = mod(id); m.notes = document.getElementById('notes').value; m.t = Date.now();
      save('Notes: ' + m.name); document.getElementById('notestate').textContent = 'saved'; toast('Notes saved');
    } else if (act === 'lib') {
      UI.lib = b.getAttribute('data-f'); render(true);
    } else if (act === 'download') {
      Store.download();
    } else if (act === 'forget') {
      if (!b._armed) { b._armed = true; b.textContent = 'Tap again to forget'; return; }
      Store.forget(); D = null; location.hash = '#/'; location.reload();
    }
  });

  document.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-ms]'); if (!cb || !D) return;
    var id = cb.getAttribute('data-ms');
    D.milestones.forEach(function (x) { if (x.id === id) { x.done = cb.checked; x.doneOn = cb.checked ? today() : ''; x.t = Date.now(); } });
    var x = D.milestones.filter(function (m) { return m.id === id; })[0];
    save((cb.checked ? 'Milestone done: ' : 'Milestone reopened: ') + (x ? x.text : id));
    render(true); if (cb.checked) toast('Milestone done ✦');
  });

  document.addEventListener('input', function (e) {
    var r = e.target.closest('[data-need]');
    if (r) {
      var n = r.getAttribute('data-need'), v = +r.value; UI.need[n] = v;
      document.getElementById('nv-' + n).textContent = v;
      var bar = document.getElementById('nb-' + n); bar.className = 'nbar ' + nCls(v); bar.querySelector('.segs').innerHTML = segs(v);
    }
    if (e.target.id === 'notes') { var st = document.getElementById('notestate'); if (st) st.textContent = 'unsaved'; }
  });

  /* ---------- router ---------- */
  function render(keepScroll) {
    if (!D) return;
    var h = (location.hash || '#/home').replace(/^#\/?/, '') || 'home', parts = h.split('/'), v = parts[0];
    if (!V[v]) v = 'home';
    document.getElementById('topbar').hidden = false;
    document.querySelectorAll('.nav a[data-r]').forEach(function (a) {
      var r = a.getAttribute('data-r');
      a.classList.toggle('on', r === v || (v === 'school' && r === 'schools') || (v === 'module' && r === 'modules'));
    });
    var y = window.scrollY;
    app.innerHTML = '<div class="' + (keepScroll ? '' : 'view') + '">' + V[v](decodeURIComponent(parts.slice(1).join('/'))) + '</div>';
    window.scrollTo(0, keepScroll ? y : 0);
    onScroll();
    document.getElementById('drawer').hidden = true;
    document.getElementById('menubtn').setAttribute('aria-expanded', 'false');
  }
  window.addEventListener('hashchange', function () { if (D) render(false); });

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
      D = data;
      ['modules', 'milestones', 'items', 'ledger', 'needs', 'plan', 'schools'].forEach(function (k) { D[k] = D[k] || []; });
      D.needNames = D.needNames || []; D.settings = D.settings || {};
      if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/home');
      render(false);
    }).catch(function (e) {
      if (e.message === 'not-connected') return connect();
      connect(e.message);
    });
  }

  // Always open on the entry page, like the original Shedonist Resource.
  var h0 = location.hash.replace(/^#\/?/, '');
  if (!h0 || h0 === 'home') entry(); else start();

  window.__app = { V: V, paceFor: paceFor, split: split };
})();
