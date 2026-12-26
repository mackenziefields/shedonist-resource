/* Shedonist Resource — Studio trackers: Skincare, Meal Planner, Workout Database, Measurements. */
(function () {
  'use strict';
  var SR = window.SR, esc = SR.esc, A = SR.acts, UI = SR.UI;
  function D() { return SR.D; }
  function S() { var s = SR.D.studio = SR.D.studio || {}; ['skincare', 'recipes', 'exercises', 'measurements'].forEach(function (k) { s[k] = s[k] || []; });
    s.week = s.week || { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] }; s.grocery = s.grocery || {}; s.units = s.units || { weight: 'lb', length: 'in' }; return s; }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function fileOf(id) { var el = document.getElementById(id); return el && el.files && el.files[0] ? el.files[0] : null; }
  function photoImg(p, fallback) { return p ? '<img data-path="' + esc(p.path) + '" alt="">' : '<div class="noimg">' + esc(fallback || '') + '</div>'; }
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var CATS = ['Cleanser', 'Toner', 'Serum', 'Moisturizer', 'Sunscreen', 'Retinol', 'Exfoliant', 'Mask', 'Eye', 'Hair', 'Body', 'Other'];
  var GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Legs', 'Glutes', 'Cardio', 'Mobility'];
  var KINDS = { skincare: 'skincare', recipes: 'meals', exercises: 'workouts', measurements: 'measurements' };

  /* upload contexts: "sphoto:<list>:<id>" → replace that item's photo */
  SR.studioList = function (ctx) {
    var p = ctx.split(':'); if (p[0] !== 'sphoto') return null;
    var item = S()[p[1]].filter(function (x) { return x.id === p[2]; })[0]; if (!item) return null;
    return { list: [], owner: item, parts: ['studio', KINDS[p[1]] || p[1]], single: function (meta) {
      if (item.photo) Store.deleteFile(item.photo.path, item.photo.sha).catch(function () {});
      item.photo = meta; item.t = Date.now();
    } };
  };

  function withPhoto(kind, file, done) {
    if (!file) return done(null);
    SR.toast('Uploading photo…');
    var path = 'files/studio/' + kind + '/' + Date.now().toString(36) + '-' + file.name.replace(/[^\w.\-]+/g, '-').slice(-60);
    Store.uploadFile(path, file, 'Upload ' + file.name).then(function (r) {
      done({ id: uid('f'), name: file.name, path: r.path, sha: r.sha, size: r.size, type: r.type, added: SR.stamp(), t: Date.now() });
    }).catch(function (e) { SR.toast(e.message); });
  }
  function card(o) {
    return '<div class="scard">' + '<div class="scard-img">' + photoImg(o.photo, o.fallback) +
      '<label class="scard-cam" title="Change photo">✎<input type="file" accept="image/*" data-upload="sphoto:' + o.list + ':' + o.id + '" hidden></label></div>' +
      '<div class="scard-b"><h4>' + esc(o.title) + '</h4>' + (o.tags || '') + (o.body || '') +
      '<div class="scard-x">' + (o.extra || '') + '<button class="textlink" data-act="sdel" data-list="' + o.list + '" data-id="' + o.id + '">remove</button></div></div></div>';
  }
  function tag(t, cls) { return '<span class="stag ' + (cls || '') + '">' + esc(t) + '</span>'; }
  function header(key, scriptWord, capsWord, left, right) {
    var ph = SR.PHOTOS[key === 'measurements' ? 'measure' : key];
    return SR.hero({ photo: ph, title: SR.title(capsWord, scriptWord), l: left, r: right, short: true });
  }
  function sideNav(active, schoolCode) {
    return '<aside class="studio-side"><div class="k">Studio</div>' + SR.STUDIO.map(function (s) {
      return '<a class="' + (s.key === active ? 'on' : '') + '" href="#/studio/' + s.key + '">' + esc(s.name) + '<span>' + esc(s.school) + '</span></a>'; }).join('') +
      (schoolCode ? '<a class="back" href="#/school/' + encodeURIComponent(schoolCode) + '">← ' + esc(schoolCode) + ' school page</a>' : '') + '</aside>';
  }

  /* ---------- Studio index ---------- */
  SR.V.studio = function (key) {
    if (key && VIEWS[key]) return VIEWS[key]();
    var h = SR.hero({ photo: SR.PHOTOS.studio, title: SR.title('The', 'Studio'), l: 'Trackers', r: 'Beauty · Health & Vitality', short: true });
    h += '<section class="band bone"><div class="wrap"><div class="thumbs four">' + SR.STUDIO.map(function (s, i) {
      return SR.thumb({ href: '#/studio/' + s.key, photo: SR.PHOTOS[s.key === 'measurements' ? 'measure' : s.key], seed: i + 2, chip: s.school, title: s.name, cap: s.cap }); }).join('') + '</div></div></section>';
    return h + SR.footer();
  };
  var VIEWS = {};

  /* ---------- Skincare ---------- */
  VIEWS.skincare = function () {
    var st = S(), all = st.skincare.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    var active = all.filter(function (p) { return p.status !== 'Finished'; });
    var day = active.filter(function (p) { return p.routine === 'Day' || p.routine === 'Both'; }), night = active.filter(function (p) { return p.routine === 'Night' || p.routine === 'Both'; });
    var soon = new Date(SR.now().getTime() + 30 * 864e5).toISOString().slice(0, 10);
    var expiring = active.filter(function (p) { return p.expires && p.expires <= soon; }).sort(function (a, b) { return a.expires < b.expires ? -1 : 1; });
    var tab = UI.skTab || 'routine';
    var pc = function (p) {
      return card({ list: 'skincare', id: p.id, photo: p.photo, fallback: p.category, title: p.name,
        tags: '<div class="stags">' + tag(p.category) + (p.status !== 'In use' ? tag(p.status, 'soft') : '') + '</div>',
        body: (p.expires ? '<div class="label muted">Expires ' + esc(p.expires) + '</div>' : '') + (p.notes ? '<div class="snote">' + esc(p.notes) + '</div>' : ''),
        extra: '<select class="mini" data-sset="skincare:' + p.id + ':status">' + ['In use', 'Backup', 'Finished'].map(function (s) { return '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' });
    };
    var h = header('skincare', 'Tracker', 'Skincare', 'Beauty & Personal Presentation', active.length + ' in use<br>' + expiring.length + ' expiring soon');
    h += '<section class="band bone"><div class="wrap studio-layout">' + sideNav('skincare', 'BP 101') + '<div>';
    h += '<div class="tabs">' + [['routine', 'Routines'], ['all', 'All products'], ['expiring', 'Expiring']].map(function (t) { return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-act="sktab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'routine') {
      h += '<div class="rowtitle"><h3>☀ Day routine</h3><span class="rule"></span><span class="tag">' + day.length + '</span></div><div class="sgrid">' + (day.map(pc).join('') || '<p class="mono muted">Add products below.</p>') + '</div>';
      h += '<div class="rowtitle" style="margin-top:40px"><h3>☾ Night routine</h3><span class="rule"></span><span class="tag">' + night.length + '</span></div><div class="sgrid">' + (night.map(pc).join('') || '<p class="mono muted">Add products below.</p>') + '</div>';
    } else if (tab === 'all') {
      h += '<div class="sgrid">' + (all.map(pc).join('') || '<p class="mono muted">No products yet.</p>') + '</div>';
    } else {
      h += '<p class="label muted">Expired or expiring within 30 days.</p><div class="sgrid">' + (expiring.map(pc).join('') || '<p class="mono muted">Nothing expiring soon.</p>') + '</div>';
    }
    h += '<div class="panel" style="margin-top:44px"><div class="rowtitle"><h3>Add a product</h3><span class="rule"></span></div><div class="formgrid">' +
      '<label>Name<input class="field" id="sk-name" placeholder="e.g. The Vitamin C 23"></label>' +
      '<label>Category<select class="field" id="sk-cat">' + CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
      '<label>Routine<select class="field" id="sk-rt"><option>Day</option><option>Night</option><option>Both</option></select></label>' +
      '<label>Opened<input class="field" type="date" id="sk-open"></label>' +
      '<label>Expires<input class="field" type="date" id="sk-exp"></label>' +
      '<label>Photo<input class="field" type="file" accept="image/*" id="sk-photo"></label>' +
      '<label class="wide">Notes<input class="field" id="sk-notes" placeholder="How you use it, how your skin reacts…"></label></div>' +
      '<div style="margin-top:18px"><button class="btn" data-act="addproduct">Add product</button></div></div>';
    return h + '</div></div></section>' + SR.footer();
  };
  A.sktab = function (b) { UI.skTab = b.getAttribute('data-t'); SR.render(true); };
  A.addproduct = function () {
    var name = val('sk-name'); if (!name) return SR.toast('Give the product a name');
    var item = { id: uid('p'), name: name, category: val('sk-cat'), routine: val('sk-rt'), opened: val('sk-open'), expires: val('sk-exp'), status: 'In use', notes: val('sk-notes'), photo: null, t: Date.now() };
    withPhoto('skincare', fileOf('sk-photo'), function (ph) { item.photo = ph; S().skincare.push(item); SR.save('Skincare: added ' + name); SR.render(true); SR.toast('Added ' + name); });
  };

  /* ---------- Meal planner ---------- */
  VIEWS.meals = function () {
    var st = S(), recipes = st.recipes, byId = {}; recipes.forEach(function (r) { byId[r.id] = r; });
    var groceries = {}, gOrder = [];
    DAYS.forEach(function (d) { (st.week[d] || []).forEach(function (id) { var r = byId[id]; if (!r) return; (r.ingredients || []).forEach(function (ing) { var k = ing.trim(); var key = k.toLowerCase(); if (!k) return; if (!groceries[key]) { groceries[key] = k; gOrder.push(key); } }); }); });
    var h = header('meals', 'Planner', 'Meal', 'Health & Vitality', recipes.length + ' recipes');
    h += '<section class="band bone"><div class="wrap studio-layout">' + sideNav('meals', 'HV 101') + '<div>';
    h += '<div class="rowtitle"><h3>This week</h3><span class="rule"></span><button class="textlink" data-act="clearweek">Clear week plan</button></div><div class="week">' +
      DAYS.map(function (d) {
        return '<div class="day"><div class="day-h">' + d + '</div>' + (st.week[d] || []).map(function (id, i) {
          var r = byId[id]; if (!r) return '';
          return '<div class="wk"><div class="wk-img">' + photoImg(r.photo, r.name.slice(0, 1)) + '</div><div class="wk-n">' + esc(r.name) + '</div><button class="x" data-act="unplan" data-d="' + d + '" data-i="' + i + '" title="Remove">×</button></div>';
        }).join('') + (recipes.length ? '<select class="mini" data-plan="' + d + '"><option value="">+ add</option>' + recipes.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + '</option>'; }).join('') + '</select>' : '') + '</div>';
      }).join('') + '</div>';
    h += '<div class="grid2" style="margin-top:44px"><div><div class="rowtitle"><h3>Recipes</h3><span class="rule"></span><span class="tag">' + recipes.length + '</span></div><div class="sgrid">' +
      (recipes.map(function (r) {
        return card({ list: 'recipes', id: r.id, photo: r.photo, fallback: r.name.slice(0, 1), title: r.name, tags: r.tags ? '<div class="stags">' + r.tags.split(',').map(function (t) { return tag(t.trim()); }).join('') + '</div>' : '',
          body: r.ingredients && r.ingredients.length ? '<div class="snote">' + esc(r.ingredients.slice(0, 6).join(', ')) + (r.ingredients.length > 6 ? '…' : '') + '</div>' : '' });
      }).join('') || '<p class="mono muted">Add your first recipe.</p>') + '</div></div>' +
      '<div><div class="rowtitle"><h3>Grocery list</h3><span class="rule"></span><button class="textlink" data-act="cleargrocery">Clear ticks</button></div>' +
      (gOrder.length ? '<ul class="groc">' + gOrder.map(function (k) { return '<li><label><input type="checkbox" data-groc="' + esc(k) + '"' + (st.grocery[k] ? ' checked' : '') + '><span>' + esc(groceries[k]) + '</span></label></li>'; }).join('') + '</ul>'
        : '<p class="mono muted">Plan meals for the week and the ingredients appear here.</p>') + '</div></div>';
    h += '<div class="panel" style="margin-top:44px"><div class="rowtitle"><h3>New recipe</h3><span class="rule"></span></div><div class="formgrid">' +
      '<label>Name<input class="field" id="rc-name" placeholder="e.g. Banana Smoothie"></label>' +
      '<label>Tags<input class="field" id="rc-tags" placeholder="breakfast, quick"></label>' +
      '<label>Photo<input class="field" type="file" accept="image/*" id="rc-photo"></label>' +
      '<label class="wide">Ingredients (one per line)<textarea class="field" id="rc-ing" rows="5"></textarea></label></div>' +
      '<div style="margin-top:18px"><button class="btn" data-act="addrecipe">Add recipe</button></div></div>';
    return h + '</div></div></section>' + SR.footer();
  };
  A.addrecipe = function () {
    var name = val('rc-name'); if (!name) return SR.toast('Give the recipe a name');
    var item = { id: uid('r'), name: name, tags: val('rc-tags'), ingredients: val('rc-ing').split('\n').map(function (s) { return s.trim(); }).filter(String), photo: null, t: Date.now() };
    withPhoto('meals', fileOf('rc-photo'), function (ph) { item.photo = ph; S().recipes.push(item); SR.save('Meal planner: added ' + name); SR.render(true); });
  };
  A.unplan = function (b) { var st = S(), d = b.getAttribute('data-d'); st.week[d].splice(+b.getAttribute('data-i'), 1); st.weekT = Date.now(); SR.save('Meal plan updated'); SR.render(true); };
  A.clearweek = function (b) { if (!b._armed) { b._armed = true; b.textContent = 'Tap again to clear'; return; } var st = S(); DAYS.forEach(function (d) { st.week[d] = []; }); SR.save('Cleared week plan'); SR.render(true); };
  A.cleargrocery = function () { S().grocery = {}; SR.save('Cleared grocery ticks'); SR.render(true); };

  /* ---------- Workouts ---------- */
  VIEWS.workouts = function () {
    var st = S(), g = UI.wGroup || '', ex = st.exercises;
    var h = header('workouts', 'Database', 'Workout', 'Health & Vitality', ex.length + ' exercises');
    h += '<section class="band bone"><div class="wrap studio-layout">' + sideNav('workouts', 'HV 101') + '<div>';
    h += '<div class="rowtitle"><h3>Muscle groups</h3><span class="rule"></span>' + (g ? '<button class="textlink" data-act="wgroup" data-g="">show all</button>' : '') + '</div><div class="ggrid">' +
      GROUPS.map(function (name) {
        var list = ex.filter(function (e) { return e.group === name; }), cover = list.filter(function (e) { return e.photo; })[0];
        return '<button class="gtile ' + (g === name ? 'on' : '') + '" data-act="wgroup" data-g="' + name + '"><div class="gimg">' + photoImg(cover && cover.photo, name) + '</div><div class="gname">' + name + '<span>' + list.length + '</span></div></button>';
      }).join('') + '</div>';
    var shown = ex.filter(function (e) { return !g || e.group === g; });
    h += '<div class="rowtitle" style="margin-top:44px"><h3>' + (g || 'All exercises') + '</h3><span class="rule"></span><span class="tag">' + shown.length + '</span></div><div class="sgrid">' +
      (shown.map(function (e) { return card({ list: 'exercises', id: e.id, photo: e.photo, fallback: e.group, title: e.name, tags: '<div class="stags">' + tag(e.group) + (e.sets ? tag(e.sets, 'soft') : '') + '</div>', body: e.notes ? '<div class="snote">' + esc(e.notes) + '</div>' : '' }); }).join('') || '<p class="mono muted">No exercises here yet.</p>') + '</div>';
    h += '<div class="panel" style="margin-top:44px"><div class="rowtitle"><h3>New exercise</h3><span class="rule"></span></div><div class="formgrid">' +
      '<label>Name<input class="field" id="ex-name" placeholder="e.g. Hip thrust"></label>' +
      '<label>Muscle group<select class="field" id="ex-group">' + GROUPS.map(function (x) { return '<option' + (x === g ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
      '<label>Sets × reps<input class="field" id="ex-sets" placeholder="3 × 12"></label>' +
      '<label>Photo<input class="field" type="file" accept="image/*" id="ex-photo"></label>' +
      '<label class="wide">Notes<input class="field" id="ex-notes" placeholder="Form cues, weight, video link…"></label></div>' +
      '<div style="margin-top:18px"><button class="btn" data-act="addexercise">Add exercise</button></div></div>';
    return h + '</div></div></section>' + SR.footer();
  };
  A.wgroup = function (b) { UI.wGroup = b.getAttribute('data-g'); SR.render(true); };
  A.addexercise = function () {
    var name = val('ex-name'); if (!name) return SR.toast('Name the exercise');
    var item = { id: uid('e'), name: name, group: val('ex-group'), sets: val('ex-sets'), notes: val('ex-notes'), photo: null, t: Date.now() };
    withPhoto('workouts', fileOf('ex-photo'), function (ph) { item.photo = ph; S().exercises.push(item); SR.save('Workouts: added ' + name); SR.render(true); });
  };

  /* ---------- Measurements ---------- */
  var FIELDS = [['weight', 'Weight'], ['neck', 'Neck'], ['chest', 'Chest'], ['waist', 'Waist'], ['hips', 'Hips']];
  VIEWS.measurements = function () {
    var st = S(), u = st.units, list = st.measurements.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var first = list[list.length - 1], last = list[0];
    var h = header('measurements', 'Tracker', 'Progress', 'Health & Vitality', list.length + ' records');
    h += '<section class="band bone"><div class="wrap studio-layout">' + sideNav('measurements', 'HV 101') + '<div>';
    if (first && last && first !== last) h += '<div class="deltas">' + FIELDS.map(function (f) {
      var a = parseFloat(first[f[0]]), b = parseFloat(last[f[0]]); if (isNaN(a) || isNaN(b)) return '';
      var d = Math.round((b - a) * 10) / 10; return '<div><div class="k">' + f[1] + '</div><div class="dv">' + (d > 0 ? '+' : '') + d + ' <small>' + (f[0] === 'weight' ? u.weight : u.length) + '</small></div></div>';
    }).join('') + '<div class="label muted" style="grid-column:1/-1">Change since ' + esc(first.date) + '</div></div>';
    h += '<div class="rowtitle"><h3>Records</h3><span class="rule"></span><span class="tag">Units: <button class="textlink" data-act="units">' + u.weight + ' · ' + u.length + '</button></span></div><div class="mgrid">' +
      (list.map(function (r) {
        return '<div class="mcard"><div class="mimg">' + photoImg(r.photo, 'No photo') + '<label class="scard-cam" title="Change photo">✎<input type="file" accept="image/*" data-upload="sphoto:measurements:' + r.id + '" hidden></label></div>' +
          '<div class="mb"><h4>' + esc(r.date) + '</h4>' + FIELDS.map(function (f) { return r[f[0]] ? '<div class="mrowv"><i>' + f[1] + '</i><span>' + esc(r[f[0]]) + ' ' + (f[0] === 'weight' ? u.weight : u.length) + '</span></div>' : ''; }).join('') +
          (r.notes ? '<div class="snote">' + esc(r.notes) + '</div>' : '') + '<div class="scard-x"><button class="textlink" data-act="sdel" data-list="measurements" data-id="' + r.id + '">remove</button></div></div></div>';
      }).join('') || '<p class="mono muted">Record your first check-in below. Photos stay in your private repo.</p>') + '</div>';
    h += '<div class="panel" style="margin-top:44px"><div class="rowtitle"><h3>Record</h3><span class="rule"></span></div><div class="formgrid">' +
      '<label>Date<input class="field" type="date" id="ms-date" value="' + SR.today() + '"></label>' +
      FIELDS.map(function (f) { return '<label>' + f[1] + ' (' + (f[0] === 'weight' ? u.weight : u.length) + ')<input class="field" type="number" step="0.1" id="ms-' + f[0] + '"></label>'; }).join('') +
      '<label>Photo<input class="field" type="file" accept="image/*" id="ms-photo"></label>' +
      '<label class="wide">Notes<input class="field" id="ms-notes" placeholder="How you feel, what changed…"></label></div>' +
      '<div style="margin-top:18px"><button class="btn" data-act="addmeasure">Save record</button></div></div>';
    return h + '</div></div></section>' + SR.footer();
  };
  A.addmeasure = function () {
    var item = { id: uid('m'), date: val('ms-date') || SR.today(), notes: val('ms-notes'), photo: null, t: Date.now() };
    var any = false; FIELDS.forEach(function (f) { item[f[0]] = val('ms-' + f[0]); if (item[f[0]]) any = true; });
    var file = fileOf('ms-photo'); if (!any && !file) return SR.toast('Add at least one measurement or a photo');
    withPhoto('measurements', file, function (ph) { item.photo = ph; S().measurements.push(item); SR.save('Measurements: ' + item.date); SR.render(true); SR.toast('Record saved'); });
  };
  A.units = function () { var u = S().units; if (u.weight === 'lb') { u.weight = 'kg'; u.length = 'cm'; } else { u.weight = 'lb'; u.length = 'in'; } SR.save('Changed units'); SR.render(true); };

  /* ---------- shared ---------- */
  A.sdel = function (b) {
    if (!b._armed) { b._armed = true; b.textContent = 'tap again to remove'; setTimeout(function () { b._armed = false; b.textContent = 'remove'; }, 2500); return; }
    var listName = b.getAttribute('data-list'), id = b.getAttribute('data-id'), list = S()[listName], it = list.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    list.splice(list.indexOf(it), 1); D().removed = (D().removed || []).concat([id]);
    if (listName === 'recipes') DAYS.forEach(function (d) { S().week[d] = (S().week[d] || []).filter(function (x) { return x !== id; }); });
    SR.save('Removed ' + (it.name || it.date)); SR.render(true);
    if (it.photo) Store.deleteFile(it.photo.path, it.photo.sha).catch(function () {});
  };
  SR.onChange = function (e) {
    var t = e.target;
    if (t.matches('[data-plan]') && t.value) { var st = S(); st.week[t.getAttribute('data-plan')].push(t.value); SR.save('Meal plan updated'); SR.render(true); return; }
    if (t.matches('[data-groc]')) { S().grocery[t.getAttribute('data-groc')] = t.checked; SR.save('Grocery list'); return; }
    if (t.matches('[data-sset]')) { var p = t.getAttribute('data-sset').split(':'), it = S()[p[0]].filter(function (x) { return x.id === p[1]; })[0]; if (it) { it[p[2]] = t.value; it.t = Date.now(); SR.save('Updated ' + it.name); SR.render(true); } }
  };
})();
