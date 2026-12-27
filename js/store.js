/* Shedonist Resource — saving and syncing.
 *
 * In plain words:
 * - Your curriculum and progress live in ONE file, data.json, in your PRIVATE GitHub repo.
 * - This public site holds no personal content. It only reads/writes that file using a key
 *   (a GitHub "fine-grained token") that you paste in once per device. The key stays on the device.
 * - Every change is also kept on this device first, so nothing is lost if you're offline.
 * - If two devices change things at once, the changes are merged item by item (newest wins).
 */
(function () {
  'use strict';

  var CFG_KEY = 'sr.config.v1';
  var CACHE_KEY = 'sr.cache.v1';
  var API = 'https://api.github.com';

  function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function writeJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }

  /* ---------- text <-> base64 (UTF-8 safe) ---------- */
  function toB64(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fromB64(b64) {
    var bin = atob(String(b64).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- merging two copies (for two devices) ---------- */
  function byKey(list, key) { var m = {}; (list || []).forEach(function (x) { m[x[key]] = x; }); return m; }
  function mergeList(a, b, key) {
    var ma = byKey(a, key), mb = byKey(b, key), out = [], seen = {};
    (a || []).concat(b || []).forEach(function (x) {
      var k = x[key]; if (seen[k]) return; seen[k] = 1;
      var xa = ma[k], xb = mb[k];
      if (xa && xb) out.push((xb.t || 0) > (xa.t || 0) ? xb : xa);
      else out.push(xa || xb);
    });
    return out;
  }
  function merge(remote, local) {
    if (!remote) return local; if (!local) return remote;
    var newer = (local.updated || '') > (remote.updated || '') ? local : remote;
    var removed = {};
    (remote.removed || []).concat(local.removed || []).forEach(function (id) { removed[id] = 1; });
    var out = JSON.parse(JSON.stringify(newer));
    out.modules = mergeList(remote.modules, local.modules, 'id');
    out.milestones = mergeList(remote.milestones, local.milestones, 'id');
    out.items = mergeList(remote.items, local.items, 'id');
    out.needs = mergeList(remote.needs, local.needs, 'date').sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    out.ledger = mergeList(remote.ledger, local.ledger, 'id').filter(function (l) { return !removed[l.id]; })
      .sort(function (x, y) { return x.when < y.when ? -1 : 1; });
    out.drive = mergeList(remote.drive, local.drive, 'id').filter(function (x) { return !removed[x.id]; });
    out.folders = mergeList(remote.folders, local.folders, 'id').filter(function (x) { return !removed[x.id]; });
    out.removed = Object.keys(removed);
    if (remote.studio || local.studio) {
      var rs = remote.studio || {}, ls = local.studio || {};
      out.studio = out.studio || {};
      ['skincare', 'recipes', 'exercises', 'measurements'].forEach(function (k) {
        out.studio[k] = mergeList(rs[k], ls[k], 'id').filter(function (x) { return !removed[x.id]; });
      });
    }
    return out;
  }

  /* ---------- GitHub calls ---------- */
  function headers(cfg, extra) {
    var h = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28' };
    for (var k in extra || {}) h[k] = extra[k];
    return h;
  }
  function fileUrl(cfg) { return API + '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + '/contents/' + (cfg.path || 'data.json'); }

  function explain(status, body) {
    if (status === 401) return 'GitHub didn\'t accept that key. It may be mistyped, expired or deleted. Make a new one and paste it in.';
    if (status === 403) return 'The key works, but it isn\'t allowed to save to this repo. Check it has "Contents: Read and write" for the data repo. ' + ((body && body.message) || '');
    if (status === 404) return 'Couldn\'t find the data repo or data.json. Check the repo name, and that the key was given access to that repo.';
    return 'GitHub said: ' + status + ' ' + ((body && body.message) || '');
  }

  function fetchRemote(cfg) {
    return fetch(fileUrl(cfg) + '?ref=' + encodeURIComponent(cfg.branch || 'main') + '&_=' + Date.now(), { headers: headers(cfg), cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok) { var e = new Error(explain(r.status, body)); e.status = r.status; throw e; }
          if (body.content) return { sha: body.sha, data: JSON.parse(fromB64(body.content)) };
          // Files over 1 MB come without content: ask for the raw file instead.
          return fetch(fileUrl(cfg) + '?ref=' + encodeURIComponent(cfg.branch || 'main'), { headers: headers(cfg, { 'Accept': 'application/vnd.github.raw+json' }), cache: 'no-store' })
            .then(function (r2) { return r2.text(); })
            .then(function (txt) { return { sha: body.sha, data: JSON.parse(txt) }; });
        });
      });
  }

  function putRemote(cfg, data, sha, message) {
    return fetch(fileUrl(cfg), {
      method: 'PUT', headers: headers(cfg, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ message: message || 'Update from Shedonist Resource', content: toB64(JSON.stringify(data, null, 1) + '\n'), sha: sha, branch: cfg.branch || 'main' })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        if (!r.ok) { var e = new Error(explain(r.status, body)); e.status = r.status; throw e; }
        return body.content.sha;
      });
    });
  }

  /* ---------- the store ---------- */
  var S = {
    data: null, sha: null, status: 'idle', statusText: '', lastSaved: null,
    pendingMsgs: [], timer: null, listeners: [],

    config: function () { return readJSON(CFG_KEY); },
    setConfig: function (cfg) { writeJSON(CFG_KEY, cfg); },
    forget: function () { localStorage.removeItem(CFG_KEY); localStorage.removeItem(CACHE_KEY); S.data = null; S.sha = null; },

    onStatus: function (fn) { S.listeners.push(fn); },
    setStatus: function (st, text) { S.status = st; S.statusText = text || ''; S.listeners.forEach(function (fn) { try { fn(st, text); } catch (e) {} }); },

    cache: function () { return readJSON(CACHE_KEY); },
    writeCache: function (dirty) { writeJSON(CACHE_KEY, { data: S.data, sha: S.sha, dirty: !!dirty, at: new Date().toISOString() }); },

    /** Check a key + repo before saving it. */
    test: function (cfg) { return fetchRemote(cfg).then(function () { return true; }); },

    /** Load from GitHub (merging any unsaved changes from this device). Falls back to this device's copy if offline. */
    load: function () {
      var cfg = S.config(); if (!cfg) return Promise.reject(new Error('not-connected'));
      var cached = S.cache();
      S.setStatus('loading', 'Opening your data…');
      return fetchRemote(cfg).then(function (res) {
        S.sha = res.sha;
        if (cached && cached.dirty && cached.data) {
          S.data = merge(res.data, cached.data);
          S.writeCache(true);
          S.queue('Synced changes made on this device while offline');
        } else {
          S.data = res.data; S.writeCache(false);
          S.setStatus('saved', 'Up to date');
        }
        return S.data;
      }).catch(function (e) {
        if (e.status) throw e; // a real GitHub answer (bad key etc.)
        if (cached && cached.data) { S.data = cached.data; S.sha = cached.sha; S.setStatus('offline', 'Offline: showing this device\'s copy'); return S.data; }
        throw new Error('Couldn\'t reach GitHub. Check your internet connection and try again.');
      });
    },

    /** Call after every change. Saves on this device right away and to GitHub a moment later. */
    change: function (message) {
      S.data.updated = new Date().toISOString();
      S.writeCache(true);
      S.queue(message);
    },

    queue: function (message) {
      if (message) S.pendingMsgs.push(message);
      S.setStatus('pending', 'Saving…');
      clearTimeout(S.timer);
      S.timer = setTimeout(S.push, 1800);
    },

    push: function () {
      var cfg = S.config(); if (!cfg || !S.data) return Promise.resolve();
      if (S.pushing) { S.again = true; return S.pushing; }
      var msgs = S.pendingMsgs.splice(0);
      var message = msgs.length ? (msgs.length === 1 ? msgs[0] : msgs[0] + ' (+' + (msgs.length - 1) + ' more)') : 'Update from Shedonist Resource';
      S.setStatus('saving', 'Saving…');
      var attempt = function (retry) {
        return putRemote(cfg, S.data, S.sha, message).then(function (sha) {
          S.sha = sha; S.lastSaved = new Date(); S.writeCache(false);
          S.setStatus('saved', 'Saved to GitHub');
        }).catch(function (e) {
          if ((e.status === 409 || e.status === 422) && retry) {
            // Another device saved first: merge both versions, then try again.
            return fetchRemote(cfg).then(function (res) { S.sha = res.sha; S.data = merge(res.data, S.data); S.writeCache(true); return attempt(false); });
          }
          throw e;
        });
      };
      S.pushing = attempt(true).catch(function (e) {
        S.pendingMsgs = msgs.concat(S.pendingMsgs);
        S.setStatus(e.status ? 'error' : 'offline', e.status ? e.message : 'Offline: saved on this device, will sync when you\'re back online');
      }).then(function () {
        S.pushing = null;
        if (S.again) { S.again = false; S.queue(); }
      });
      return S.pushing;
    },

    /* ---------- files (uploads live in the private repo under files/) ---------- */
    MAX_FILE: 25 * 1024 * 1024,
    blobs: {},

    uploadFile: function (path, file, message) {
      var cfg = S.config();
      if (file.size > S.MAX_FILE) return Promise.reject(new Error(file.name + ' is over 25 MB. Try a smaller copy.'));
      return file.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf), bin = '';
        for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        var body = JSON.stringify({ message: message || ('Upload ' + file.name), content: btoa(bin), branch: cfg.branch || 'main' });
        var put = function (retry) {
          return fetch(API + '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/'),
            { method: 'PUT', headers: headers(cfg, { 'Content-Type': 'application/json' }), body: body })
            .then(function (r) {
              return r.json().catch(function () { return {}; }).then(function (b) {
                if (r.status === 409 && retry) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return put(false); });
                if (!r.ok) { var e = new Error(explain(r.status, b)); e.status = r.status; throw e; }
                S.blobs[path] = URL.createObjectURL(file);
                return { path: path, sha: b.content.sha, size: file.size, type: file.type || '', name: file.name };
              });
            });
        };
        return put(true);
      });
    },

    fileUrl: function (path) {
      if (S.blobs[path]) return Promise.resolve(S.blobs[path]);
      var cfg = S.config(), url = API + '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + (cfg.branch || 'main');
      var fromCache = ('caches' in window) ? caches.open('sr-files').then(function (c) { return c.match(path); }).catch(function () { return null; }) : Promise.resolve(null);
      return fromCache.then(function (hit) {
        if (hit) return hit.blob();
        return fetch(url, { headers: headers(cfg, { 'Accept': 'application/vnd.github.raw+json' }) }).then(function (r) {
          if (!r.ok) throw new Error('Couldn\'t open that file (' + r.status + ').');
          return r.blob().then(function (b) {
            if ('caches' in window) caches.open('sr-files').then(function (c) { c.put(path, new Response(b)); }).catch(function () {});
            return b;
          });
        });
      }).then(function (b) { S.blobs[path] = URL.createObjectURL(b); return S.blobs[path]; });
    },

    deleteFile: function (path, sha) {
      var cfg = S.config();
      if ('caches' in window) caches.open('sr-files').then(function (c) { c.delete(path); }).catch(function () {});
      return fetch(API + '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/'),
        { method: 'DELETE', headers: headers(cfg, { 'Content-Type': 'application/json' }), body: JSON.stringify({ message: 'Remove ' + path.split('/').pop(), sha: sha, branch: cfg.branch || 'main' }) })
        .then(function (r) { if (!r.ok && r.status !== 404) throw new Error('Couldn\'t delete that file (' + r.status + ').'); });
    },

    download: function () {
      var blob = new Blob([JSON.stringify(S.data, null, 1)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'shedonist-resource-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
  };

  window.addEventListener('online', function () { if (S.data && S.status === 'offline') S.queue(); });
  window.addEventListener('beforeunload', function (e) {
    if (S.status === 'pending' || S.status === 'saving') { S.push(); e.preventDefault(); e.returnValue = ''; }
  });

  S._merge = merge; // for tests
  window.Store = S;
})();
