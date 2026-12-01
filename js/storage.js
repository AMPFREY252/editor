/* =========================================================
   STRATENET DOCS — storage.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   localStorage (settings, folders, tags, favourites, stats)
   + IndexedDB ("stratenet-docs") for document content & imported files.
   Works fully offline.
   ========================================================= */

window.SN = window.SN || {};

SN.store = (function () {
  'use strict';

  var DB_NAME = 'stratenet-docs';
  var DB_VER = 1;
  var _db = null, _dbPromise = null;

  /* ---------- localStorage helpers ---------- */
  function lsGet(key, fallback) {
    try {
      var raw = localStorage.getItem('sn_' + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem('sn_' + key, JSON.stringify(val)); } catch (e) { /* quota */ }
  }

  /* ---------- IndexedDB core ---------- */
  function req(r) {
    return new Promise(function (res, rej) {
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function openDB() {
    if (_db) return Promise.resolve(_db);
    if (!_dbPromise) {
      _dbPromise = new Promise(function (resolve, reject) {
        var rq = indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = function (e) {
          var d = e.target.result;
          if (!d.objectStoreNames.contains('docs')) {
            d.createObjectStore('docs', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('files')) {
            d.createObjectStore('files', { keyPath: 'id' });
          }
        };
        rq.onsuccess = function () { _db = rq.result; resolve(_db); };
        rq.onerror = function () { reject(rq.error); };
      });
    }
    return _dbPromise;
  }

  /* ---------- Documents CRUD ---------- */
  function putDoc(doc) {
    doc.updatedAt = Date.now();
    return openDB().then(function (db) {
      return req(db.transaction('docs', 'readwrite').objectStore('docs').put(doc));
    });
  }
  function getDoc(id) {
    return openDB().then(function (db) {
      return req(db.transaction('docs').objectStore('docs').get(id));
    });
  }
  function allDocs() {
    return openDB().then(function (db) {
      return req(db.transaction('docs').objectStore('docs').getAll());
    });
  }
  function hardDelete(id) {
    return openDB().then(function (db) {
      return req(db.transaction('docs', 'readwrite').objectStore('docs').delete(id));
    });
  }
  function newDoc(type, title, content, extras) {
    var now = Date.now();
    return {
      id: SN.uid('d'), type: type, title: title || 'Untitled',
      folder: (extras && extras.folder) || '',
      tags: (extras && extras.tags) || [],
      fav: false, trashed: false,
      createdAt: now, updatedAt: now,
      content: content == null ? null : content,
      preview: (extras && extras.preview) || ''
    };
  }
  function duplicateDoc(id) {
    return getDoc(id).then(function (doc) {
      if (!doc) return null;
      var copy = JSON.parse(JSON.stringify(doc));
      copy.id = SN.uid('d');
      copy.title = doc.title + ' (copy)';
      copy.createdAt = Date.now();
      copy.updatedAt = Date.now();
      copy.trashed = false;
      return putDoc(copy).then(function () { return copy; });
    });
  }
  /* ---------- Folders, tags, favourites, stats (localStorage) ---------- */
  var DEFAULT_FOLDERS = ['School', 'Work', 'CVs', 'Business', 'Personal'];

  function getFolders() {
    var f = lsGet('folders', null);
    if (!f || !f.length) { f = DEFAULT_FOLDERS.slice(); lsSet('folders', f); }
    return f;
  }
  function addFolder(name) {
    name = (name || '').trim();
    if (!name) return getFolders();
    var f = getFolders();
    if (f.indexOf(name) === -1) { f.push(name); lsSet('folders', f); }
    return f;
  }
  function removeFolder(name) {
    var f = getFolders().filter(function (x) { return x !== name; });
    lsSet('folders', f);
    return f;
  }
  function getTags() { return lsGet('tags', []); }
  function addTag(tag) {
    tag = (tag || '').trim();
    if (!tag) return getTags();
    var t = getTags();
    if (t.indexOf(tag) === -1) { t.push(tag); lsSet('tags', t); }
    return t;
  }
  function getStats() { return lsGet('stats', { exports: 0, created: 0 }); }
  function bumpStat(key, by) {
    var s = getStats();
    s[key] = (s[key] || 0) + (by || 1);
    lsSet('stats', s);
    return s;
  }

  /* ---------- Query / filter documents ---------- */
  function liveDocs() {
    return allDocs().then(function (list) {
      return list.filter(function (d) { return !d.trashed; });
    });
  }
  function filterDocs(opts) {
    opts = opts || {};
    return liveDocs().then(function (list) {
      if (opts.folder) list = list.filter(function (d) { return d.folder === opts.folder; });
      if (opts.fav) list = list.filter(function (d) { return d.fav; });
      if (opts.type) list = list.filter(function (d) { return d.type === opts.type; });
      if (opts.q) {
        var q = opts.q.toLowerCase();
        list = list.filter(function (d) {
          return (d.title || '').toLowerCase().indexOf(q) !== -1 ||
            (d.tags || []).join(' ').toLowerCase().indexOf(q) !== -1 ||
            (d.folder || '').toLowerCase().indexOf(q) !== -1;
        });
      }
      var sort = opts.sort || 'recent';
      list.sort(function (a, b) {
        if (sort === 'name') return (a.title || '').localeCompare(b.title || '');
        if (sort === 'old') return a.updatedAt - b.updatedAt;
        return b.updatedAt - a.updatedAt;
      });
      return list;
    });
  }
  function countByFolder() {
    return liveDocs().then(function (list) {
      var counts = {};
      list.forEach(function (d) { var f = d.folder || 'Unfiled'; counts[f] = (counts[f] || 0) + 1; });
      return counts;
    });
  }

  /* ---------- Imported binary files (Blobs) ---------- */
  function putFile(id, blob, meta) {
    return openDB().then(function (db) {
      return req(db.transaction('files', 'readwrite').objectStore('files').put({ id: id, blob: blob, meta: meta || {}, createdAt: Date.now() }));
    });
  }
  function getFile(id) {
    return openDB().then(function (db) {
      return req(db.transaction('files').objectStore('files').get(id));
    });
  }
  function deleteFile(id) {
    return openDB().then(function (db) {
      return req(db.transaction('files', 'readwrite').objectStore('files').delete(id));
    });
  }

  /* Exports */
  return {
    lsGet: lsGet, lsSet: lsSet,
    putDoc: putDoc, getDoc: getDoc, allDocs: allDocs, hardDelete: hardDelete,
    newDoc: newDoc, duplicateDoc: duplicateDoc,
    getFolders: getFolders, addFolder: addFolder, removeFolder: removeFolder,
    getTags: getTags, addTag: addTag,
    getStats: getStats, bumpStat: bumpStat,
    liveDocs: liveDocs, filterDocs: filterDocs, countByFolder: countByFolder,
    putFile: putFile, getFile: getFile, deleteFile: deleteFile
  };
})();