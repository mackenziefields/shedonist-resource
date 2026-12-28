/* Shedonist Resource — data format version 3 (structure only; no personal content).
 *
 * In plain words:
 * - Version 2 had one "module" per school per month, with a flat list of goals.
 * - Version 3 calls the month a "course" and splits it into four weekly "modules",
 *   each with its own assignments. Old goal ids are kept, so links, files and progress survive.
 * - upgrade() is safe to run more than once (it is "idempotent"): data already in version 3 is left alone.
 * - merge() combines two copies (for two devices) piece by piece: courses, then weeks,
 *   then assignments, newest change wins for each piece, so an edit on one device
 *   doesn't wipe out a different edit on another.
 * Used by the web app and by the private migration script.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SRSchema = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FORMAT = 'shedonist-resource/3';
  var SCHEMA = 3;

  function arr(x) { return Array.isArray(x) ? x : []; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* Which week (1–4) an old goal belongs to: g1→1 … g4→4, the demonstration→4. */
  function weekOfGoal(g, i, n) {
    var m = /-g(\d+)$/.exec(g.id || '');
    if (m) return Math.min(4, Math.max(1, +m[1]));
    if (g.kind === 'demo' || /-demo$/.test(g.id || '')) return 4;
    return Math.min(4, Math.floor(i * 4 / Math.max(1, n)) + 1);
  }
  function weekTitleFromPace(line) {
    return String(line || '').replace(/^\s*week\s*\d+\s*[:\-–—]\s*/i, '').trim();
  }
  function hasWork(a) {
    if (!a) return false;
    if (a.done || a.doneOn || (a.response && String(a.response).trim()) || arr(a.files).length) return true;
    if (a.answers && Object.keys(a.answers).some(function (k) { var v = a.answers[k]; return v !== '' && v != null && !(Array.isArray(v) && !v.length); })) return true;
    if (a.due) return true;
    return false;
  }

  function emptyWeeks(c) {
    var out = [];
    for (var n = 1; n <= 4; n++) out.push({ id: c.id + '-w' + n, n: n, title: weekTitleFromPace(arr(c.pace)[n - 1]), summary: '', assignments: [], notes: '', t: 0 });
    return out;
  }

  /* Make sure every course has exactly four weeks and every list exists. Safe on any v3 data. */
  function normalize(d) {
    d.courses = arr(d.courses);
    d.courses.forEach(function (c) {
      ['files', 'media', 'links', 'readings', 'ideas', 'pace', 'objectives'].forEach(function (k) { if (!Array.isArray(c[k])) c[k] = []; });
      if (!c.readDone || typeof c.readDone !== 'object') c.readDone = {};
      var weeks = arr(c.weeks), fresh = emptyWeeks(c);
      c.weeks = fresh.map(function (w) {
        var have = weeks.filter(function (x) { return x && (x.id === w.id || x.n === w.n); })[0];
        if (!have) return w;
        have.id = w.id; have.n = w.n; have.assignments = arr(have.assignments); if (have.title == null) have.title = w.title;
        have.assignments.forEach(function (a) { if (!Array.isArray(a.files)) a.files = []; if (!a.answers || typeof a.answers !== 'object') a.answers = {}; });
        return have;
      });
    });
    d.drive = arr(d.drive); d.folders = arr(d.folders);
    d.prefs = d.prefs || {}; d.prefs.dash = d.prefs.dash || {};
    d.sovereignty = arr(d.sovereignty); d.modes = arr(d.modes);
    if (!d.harada || typeof d.harada !== 'object') d.harada = { actions: [], pillars: [] };
    d.harada.actions = arr(d.harada.actions); d.harada.pillars = arr(d.harada.pillars);
    d.migrations = arr(d.migrations);
    return d;
  }

  /* Version 2 → 3, structure only. Returns the same object, changed in place. */
  function upgrade(d) {
    if (!d) return d;
    if (d.schema >= SCHEMA && Array.isArray(d.courses)) return normalize(d);
    var mods = arr(d.modules);
    d.courses = mods.map(function (m) {
      var c = {}; Object.keys(m).forEach(function (k) { if (k !== 'goals') c[k] = m[k]; });
      c.weeks = emptyWeeks(c);
      var goals = arr(m.goals);
      goals.forEach(function (g, i) {
        if (!Array.isArray(g.files)) g.files = [];
        if (!g.answers) g.answers = {};
        c.weeks[weekOfGoal(g, i, goals.length) - 1].assignments.push(g);
      });
      return c;
    });
    delete d.modules;
    d.format = FORMAT; d.schema = SCHEMA;
    normalize(d);
    if (d.migrations.indexOf('v3-structure') < 0) d.migrations.push('v3-structure');
    return d;
  }

  /* ---------- merging two copies ---------- */
  function byKey(list, key) { var m = {}; arr(list).forEach(function (x) { if (x) m[x[key]] = x; }); return m; }
  function mergeList(a, b, key) {
    var ma = byKey(a, key), mb = byKey(b, key), out = [], seen = {};
    arr(a).concat(arr(b)).forEach(function (x) {
      if (!x) return; var k = x[key]; if (seen[k]) return; seen[k] = 1;
      var xa = ma[k], xb = mb[k];
      if (xa && xb) out.push((xb.t || 0) > (xa.t || 0) ? xb : xa);
      else out.push(xa || xb);
    });
    return out;
  }
  function pick(a, b) { return (b.t || 0) > (a.t || 0) ? b : a; }

  /* Assignment ids a migration retired into course.archive (kept only if one side has real work in them). */
  function retiredIds(c) { return (c && c.archive && arr(c.archive.goalIds)) || []; }

  function mergeWeek(wa, wb, retired) {
    var top = clone(pick(wa, wb));
    top.assignments = mergeList(wa.assignments, wb.assignments, 'id').filter(function (a) { return !retired[a.id] || hasWork(a); });
    // keep the order the newer copy uses, then anything new from the other copy
    return top;
  }
  function mergeCourse(ca, cb, removed) {
    var top = clone(pick(ca, cb)), retired = {};
    retiredIds(ca).concat(retiredIds(cb)).forEach(function (id) { retired[id] = 1; });
    var wa = byKey(ca.weeks, 'id'), wb = byKey(cb.weeks, 'id');
    top.weeks = arr(top.weeks).map(function (w) {
      var x = wa[w.id], y = wb[w.id];
      var m = x && y ? mergeWeek(x, y, retired) : clone(x || y);
      m.assignments = arr(m.assignments).filter(function (a) { return !removed[a.id]; });
      return m;
    });
    return top;
  }

  function merge(remote, local) {
    if (!remote) return local; if (!local) return remote;
    remote = upgrade(remote); local = upgrade(local);
    var newer = (local.updated || '') > (remote.updated || '') ? local : remote;
    var removed = {};
    arr(remote.removed).concat(arr(local.removed)).forEach(function (id) { removed[id] = 1; });
    var out = clone(newer);
    var rc = byKey(remote.courses, 'id'), lc = byKey(local.courses, 'id'), seen = {};
    out.courses = [];
    arr(remote.courses).concat(arr(local.courses)).forEach(function (c) {
      if (seen[c.id]) return; seen[c.id] = 1;
      var a = rc[c.id], b = lc[c.id];
      out.courses.push(a && b ? mergeCourse(a, b, removed) : clone(a || b));
    });
    out.milestones = mergeList(remote.milestones, local.milestones, 'id');
    out.items = mergeList(remote.items, local.items, 'id');
    out.needs = mergeList(remote.needs, local.needs, 'date').sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    out.ledger = mergeList(remote.ledger, local.ledger, 'id').filter(function (l) { return !removed[l.id]; })
      .sort(function (x, y) { return x.when < y.when ? -1 : 1; });
    out.drive = mergeList(remote.drive, local.drive, 'id').filter(function (x) { return !removed[x.id]; });
    out.folders = mergeList(remote.folders, local.folders, 'id').filter(function (x) { return !removed[x.id]; });
    out.sovereignty = mergeList(remote.sovereignty, local.sovereignty, 'id').filter(function (x) { return !removed[x.id]; })
      .sort(function (x, y) { return (x.date || '') < (y.date || '') ? -1 : 1; });
    out.modes = mergeList(remote.modes, local.modes, 'date').sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    if (remote.harada || local.harada) {
      var rh = remote.harada || {}, lh = local.harada || {};
      out.harada = clone(pick(rh, lh));
      out.harada.actions = mergeList(rh.actions, lh.actions, 'id');
    }
    var mig = {}; arr(remote.migrations).concat(arr(local.migrations)).forEach(function (m) { mig[m] = 1; });
    out.migrations = Object.keys(mig);
    out.removed = Object.keys(removed);
    if (remote.studio || local.studio) {
      var rs = remote.studio || {}, ls = local.studio || {};
      out.studio = out.studio || {};
      ['skincare', 'recipes', 'exercises', 'measurements'].forEach(function (k) {
        out.studio[k] = mergeList(rs[k], ls[k], 'id').filter(function (x) { return !removed[x.id]; });
      });
    }
    return normalize(out);
  }

  return { FORMAT: FORMAT, SCHEMA: SCHEMA, upgrade: upgrade, normalize: normalize, merge: merge, mergeList: mergeList, hasWork: hasWork, weekOfGoal: weekOfGoal };
});
