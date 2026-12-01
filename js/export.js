/* =========================================================
   STRATENET DOCS — export.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Download any document in its natural format (.doc, .md, .csv,
   .html, .json, .png — or the original PDF/image file), pack the
   whole workspace into one ZIP that keeps your folders, and make
   full JSON backups (documents + binary files) that can be
   restored on any device. Vanilla JS only; JSZip loads lazily
   from CDN and is cached offline by the service worker.
   ========================================================= */

window.SN = window.SN || {};

SN.export = (function () {
  'use strict';

  /* ---------------- small helpers ---------------- */
  function esc(s) { return SN.esc ? SN.esc(s) : String(s == null ? '' : s); }

  function safeName(title, ext) {
    var base = String(title || 'document').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 60) || 'document';
    return base + (ext ? '.' + ext : '');
  }

  function dateStamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function textBlob(text, mime) { return new Blob([text], { type: mime || 'text/plain;charset=utf-8' }); }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename || 'download';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    SN.store.bumpStat('exports');
    SN.toast('Downloaded ✓ ' + (filename || 'file'));
    return filename;
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl || '').split(',');
    var m = parts[0].match(/:(.*?);/);
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: m ? m[1] : 'application/octet-stream' });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }

  /* ---------------- page shells ---------------- */
  function htmlShell(title, bodyHtml, css) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(title) + '</title><style>' +
      'body{font-family:Georgia,"Times New Roman",serif;max-width:760px;margin:40px auto;padding:0 24px;color:#1c2333;line-height:1.65;font-size:16px}' +
      'h1,h2,h3{font-family:Arial,Helvetica,sans-serif;line-height:1.25}img{max-width:100%;height:auto}' +
      'table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #c8cdd9;padding:6px 9px;text-align:left}' +
      'blockquote{border-left:3px solid #2563EB;margin:10px 0;padding:4px 16px;color:#4a5468}' +
      (css || '') + '</style></head><body>' + bodyHtml + '</body></html>';
  }

  /* Word opens this happily as .doc */
  function wordShell(title, bodyHtml) {
    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><meta name="ProgId" content="Word.Document"><title>' + esc(title) + '</title>' +
      '<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5}h1{font-size:20pt}h2{font-size:15pt}h3{font-size:12.5pt}' +
      'img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4pt}</style></head><body>' + bodyHtml + '</body></html>';
  }

  /* ---------------- per-type serializers ---------------- */
  function latexBody(c) {
    c = c || {};
    var h = '<h1>' + esc(c.title || 'Untitled Paper') + '</h1>';
    if (c.author || c.course) h += '<p><i>' + esc(c.author || '') + (c.course ? ' — ' + esc(c.course) : '') + '</i></p>';
    if (c.abstract) h += '<h3>Abstract</h3><p>' + esc(c.abstract) + '</p>';
    (c.sections || []).forEach(function (s) {
      h += '<h2>' + esc(s.heading || 'Section') + '</h2>';
      String(s.text || '').split(/\n+/).forEach(function (par) { if (par.trim()) h += '<p>' + esc(par) + '</p>'; });
    });
    return h;
  }

  function notesToMd(c) {
    return ((c && c.blocks) || []).map(function (b) {
      if (b.t === 'divider') return '---';
      var v = String(b.v || '');
      if (b.t === 'h1') return '# ' + v;
      if (b.t === 'h2') return '## ' + v;
      if (b.t === 'todo') return '- [' + (b.done ? 'x' : ' ') + '] ' + v;
      if (b.t === 'bullet') return '- ' + v;
      if (b.t === 'quote') return '> ' + v;
      return v;
    }).join('\n\n');
  }

  function codeHtml(c) {
    c = c || {};
    return htmlShell('Code document',
      (c.html || '<p>(empty HTML pane)</p>') +
      '\n<style>\n' + (c.css || '') + '\n</style>' +
      '\n<script>\n' + (c.js || '') + '\n<\/script>' +
      (c.python ? '\n<script type="text/x-python">\n' + c.python + '\n<\/script>\n' : ''));
  }

  function colName(i) {
    var s = ''; i++;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  /* Formula cells keep their "=..." form — Excel/Sheets recalculate them on open */
  function sheetCsv(c) {
    c = c || {}; var cells = c.cells || {};
    var rows = [];
    for (var r = 0; r < (c.rows || 0); r++) {
      var line = [];
      for (var ci = 0; ci < (c.cols || 0); ci++) {
        var cell = cells[colName(ci) + (r + 1)];
        line.push(csvCell(!cell ? '' : (cell.f != null ? cell.f : (cell.v != null ? cell.v : ''))));
      }
      rows.push(line.join(','));
    }
    return rows.join('\r\n');
  }

  function presHtml(c) {
    var slides = (c && c.slides) || [];
    var body = slides.map(function (s, i) {
      return '<section class="slide"><div class="num">Slide ' + (i + 1) + '</div><h2>' + esc(s.title || 'Untitled slide') + '</h2>' +
        (s.bullets && s.bullets.length ? '<ul>' + s.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '') +
        (s.image ? '<img src="' + esc(s.image) + '" alt="">' : '') + '</section>';
    }).join('');
    return htmlShell('Presentation', body,
      '.slide{page-break-after:always;padding:28px 8px;border-bottom:2px dashed #e3e7f2;margin-bottom:18px}' +
      '.slide .num{font-size:12px;color:#8891a5;letter-spacing:.08em;text-transform:uppercase}' +
      '.slide h2{margin:4px 0 12px}ul{padding-left:22px}li{margin:6px 0}');
  }

  function cvHtml(c) {
    c = c || {}; var p = c.personal || {};
    var skills = String(c.skills || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var langs = String(c.languages || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var body = '<h1>' + esc(p.name || 'Your Name') + '</h1><div class="role">' + esc(p.role || '') + '</div>' +
      '<p class="contact">' + [p.phone, p.email, p.address].filter(Boolean).map(esc).join(' · ') + '</p>' +
      '<h3>Profile</h3><p>' + esc(c.summary || '') + '</p>' +
      '<h3>Experience</h3>' + ((c.experience || []).length ? c.experience.map(function (e) {
        return '<div class="item"><b>' + esc(e.role) + '</b> — ' + esc(e.company) + ' <span class="dates">' + esc(e.dates) + '</span><div>' + esc(e.desc) + '</div></div>';
      }).join('') : '<p class="muted">—</p>') +
      '<h3>Education</h3>' + ((c.education || []).length ? c.education.map(function (e) {
        return '<div class="item"><b>' + esc(e.school) + '</b> <span class="dates">' + esc(e.dates) + '</span><div>' + esc(e.detail) + '</div></div>';
      }).join('') : '<p class="muted">—</p>') +
      (skills.length ? '<h3>Skills</h3><p>' + skills.map(esc).join(' · ') + '</p>' : '') +
      (langs.length ? '<h3>Languages</h3><p>' + langs.map(esc).join(' · ') + '</p>' : '');
    return htmlShell(p.name || 'CV', body,
      'h1{margin-bottom:2px}.role{color:#2563EB;font-weight:600}.contact{color:#5b6478;font-size:14px}' +
      'h3{border-bottom:2px solid #e7eaf3;padding-bottom:4px;margin-top:22px}' +
      '.item{margin:8px 0}.dates{color:#8891a5;font-size:13px}.muted{color:#98a1b3}');
  }

  /* Whiteboard → PNG (same drawing rules as the editor) */
  function whiteboardBlob(c) {
    return new Promise(function (resolve) {
      var nodes = (c && c.nodes) || [], links = (c && c.links) || [], strokes = (c && c.strokes) || [];
      var maxX = 700, maxY = 420;
      nodes.forEach(function (n) { maxX = Math.max(maxX, (n.x || 0) + 260); maxY = Math.max(maxY, (n.y || 0) + 90); });
      strokes.forEach(function (s) { (s.pts || []).forEach(function (p) { maxX = Math.max(maxX, p[0] + 40); maxY = Math.max(maxY, p[1] + 40); }); });
      var cv = document.createElement('canvas');
      cv.width = Math.min(maxX + 60, 4000); cv.height = Math.min(maxY + 60, 4000);
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      function nodeById(id) { for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i]; return null; }
      links.forEach(function (l) {
        var a = nodeById(l.a), b = nodeById(l.b); if (!a || !b) return;
        ctx.strokeStyle = 'rgba(124,58,237,.6)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x + 60, a.y + 22); ctx.lineTo(b.x + 60, b.y + 22); ctx.stroke();
      });
      strokes.forEach(function (s) {
        ctx.strokeStyle = s.color || '#2563EB'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        (s.pts || []).forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.stroke();
      });
      nodes.forEach(function (n) {
        var w = Math.max(120, Math.min(240, String(n.text || '').length * 9 + 40)), h = 44;
        ctx.fillStyle = n.root ? '#7C3AED' : '#ffffff';
        ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 2;
        ctx.fillRect(n.x, n.y, w, h); ctx.strokeRect(n.x, n.y, w, h);
        ctx.fillStyle = n.root ? '#ffffff' : '#0f172a';
        ctx.font = '600 14px Inter, Arial';
        ctx.fillText(String(n.text || '').slice(0, 30), n.x + 12, n.y + 27);
      });
      if (cv.toBlob) cv.toBlob(function (b) { resolve(b || dataUrlToBlob(cv.toDataURL('image/png'))); }, 'image/png');
      else resolve(dataUrlToBlob(cv.toDataURL('image/png')));
    });
  }

  /* ---------------- blob for any document ---------------- */
  function fileBlob(fileId) {
    return SN.store.getFile(fileId).then(function (rec) {
      if (rec && rec.blob) return rec.blob;
      throw new Error('The original file is missing from storage.');
    });
  }

  function blobFor(doc) {
    var c = doc.content || {};
    if (doc.type === 'pdf') return fileBlob(c.fileId);
    if (doc.type === 'image') {
      if (c.dataUrl) { try { return Promise.resolve(dataUrlToBlob(c.dataUrl)); } catch (e) { /* fall through */ } }
      if (c.fileId) return fileBlob(c.fileId);
      return Promise.reject(new Error('This image has no picture data yet.'));
    }
    switch (doc.type) {
      case 'document': return Promise.resolve(textBlob(wordShell(doc.title, String(doc.content || '<p></p>')), 'application/msword'));
      case 'latex': return Promise.resolve(textBlob(wordShell(doc.title, latexBody(c)), 'application/msword'));
      case 'markdown': return Promise.resolve(textBlob(String(doc.content || ''), 'text/markdown;charset=utf-8'));
      case 'notes': return Promise.resolve(textBlob(notesToMd(c), 'text/markdown;charset=utf-8'));
      case 'code': return Promise.resolve(textBlob(codeHtml(c), 'text/html;charset=utf-8'));
      case 'sheet': return Promise.resolve(textBlob(sheetCsv(c), 'text/csv;charset=utf-8'));
      case 'presentation': return Promise.resolve(textBlob(presHtml(c), 'text/html;charset=utf-8'));
      case 'cv': return Promise.resolve(textBlob(cvHtml(c), 'text/html;charset=utf-8'));
      case 'form': return Promise.resolve(textBlob(JSON.stringify(c, null, 2), 'application/json'));
      case 'whiteboard': return whiteboardBlob(c);
      default: return Promise.resolve(textBlob(JSON.stringify(c, null, 2), 'application/json'));
    }
  }

  /* ---------------- names & download ---------------- */
  var EXT_FOR = { document: 'doc', latex: 'doc', markdown: 'md', notes: 'md', code: 'html', sheet: 'csv', presentation: 'html', cv: 'html', form: 'json', whiteboard: 'png', image: 'png', pdf: 'pdf' };
  var MIME_EXT = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/bmp': 'bmp' };

  function extFor(doc) { return EXT_FOR[doc.type] || 'json'; }

  function extFromBlob(blob, doc) {
    if (blob && blob.type && MIME_EXT[blob.type]) return MIME_EXT[blob.type];
    var name = doc && doc.content && doc.content.name;
    if (name && name.indexOf('.') !== -1) return name.split('.').pop().toLowerCase();
    return extFor(doc);
  }

  function fileNameFor(doc, blob) {
    var c = doc.content || {};
    if ((doc.type === 'pdf' || doc.type === 'image') && c.name) {
      return safeName(String(c.name).replace(/\.[^.]+$/, ''), extFromBlob(blob, doc));
    }
    return safeName(doc.title, extFromBlob(blob, doc));
  }

  function downloadDoc(id) {
    return SN.store.getDoc(id).then(function (doc) {
      if (!doc) { SN.toast('Document not found', 'danger'); return null; }
      return blobFor(doc).then(function (blob) {
        if (!blob) throw new Error('Nothing to download yet.');
        saveBlob(blob, fileNameFor(doc, blob));
        return doc;
      }).catch(function (err) {
        SN.toast((err && err.message) || 'Download failed', 'danger');
        return null;
      });
    });
  }

  /* ---------------- ZIP of the whole workspace ---------------- */
  function loadJsZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
      s.onload = function () { res(window.JSZip); };
      s.onerror = function () { rej(new Error('Could not load the ZIP library (needs internet once).')); };
      document.head.appendChild(s);
    });
  }

  function uniqueName(name, used) {
    var key = name.toLowerCase();
    if (!used[key]) { used[key] = 1; return name; }
    var n = used[key] + 1; used[key] = n;
    var dot = name.lastIndexOf('.');
    return (dot > 0 ? name.slice(0, dot) : name) + ' (' + n + ')' + (dot > 0 ? name.slice(dot) : '');
  }

  function zipAll() {
    SN.toast('Packing your documents…');
    return loadJsZip().then(function () {
      return SN.store.liveDocs();
    }).then(function (list) {
      if (!list.length) { SN.toast('No documents to pack yet'); return 0; }
      var zip = new JSZip();
      var used = {};
      var chain = Promise.resolve();
      list.forEach(function (doc) {
        chain = chain.then(function () {
          var folder = zip.folder(doc.folder || 'Unfiled');
          var name = uniqueName(safeName(doc.title, extFor(doc)), used);
          return blobFor(doc).then(function (blob) { folder.file(name, blob); }).catch(function () { /* skip broken docs */ });
        });
      });
      return chain.then(function () {
        return zip.generateAsync({ type: 'blob' });
      }).then(function (blob) {
        saveBlob(blob, 'stratenet-docs-' + dateStamp() + '.zip');
        return list.length;
      });
    });
  }

  /* ---------------- full backup / restore (.json) ---------------- */
  function backupJson() {
    SN.toast('Building backup…');
    return SN.store.allDocs().then(function (docs) {
      var ids = [];
      docs.forEach(function (d) { var fid = d.content && d.content.fileId; if (fid && ids.indexOf(fid) === -1) ids.push(fid); });
      return Promise.all(ids.map(function (fid) { return SN.store.getFile(fid).catch(function () { return null; }); }));
    }).then(function (recs) {
      var files = {};
      var chain = Promise.resolve();
      recs.filter(Boolean).forEach(function (rec) {
        chain = chain.then(function () {
          return blobToDataUrl(rec.blob).then(function (du) { files[rec.id] = { meta: rec.meta || {}, dataUrl: du }; });
        });
      });
      return chain.then(function () {
        var payload = { app: 'stratenet-docs', version: 1, exportedAt: new Date().toISOString(), docs: docs, files: files };
        saveBlob(textBlob(JSON.stringify(payload), 'application/json'), 'stratenet-backup-' + dateStamp() + '.json');
        return docs.length;
      });
    });
  }

  function restoreBackupText(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { return Promise.reject(new Error('That file is not a valid Stratenet backup.')); }
    if (!data || data.app !== 'stratenet-docs' || !Array.isArray(data.docs)) {
      return Promise.reject(new Error('That file is not a valid Stratenet backup.'));
    }
    var files = data.files || {};
    var chain = Promise.resolve();
    Object.keys(files).forEach(function (fid) {
      chain = chain.then(function () {
        var f = files[fid];
        if (!f || !f.dataUrl) return null;
        var blob;
        try { blob = dataUrlToBlob(f.dataUrl); } catch (e) { return null; }
        return SN.store.putFile(fid, blob, f.meta || {});
      });
    });
    return chain.then(function () {
      var chain2 = Promise.resolve();
      data.docs.forEach(function (d) {
        chain2 = chain2.then(function () { return (d && d.id) ? SN.store.putDoc(d) : null; });
      });
      return chain2;
    }).then(function () {
      return { docs: data.docs.length, files: Object.keys(files).length };
    });
  }

  /* ---------------- public API ---------------- */
  return {
    saveBlob: saveBlob, safeName: safeName, extFor: extFor, blobFor: blobFor,
    downloadDoc: downloadDoc, zipAll: zipAll,
    backupJson: backupJson, restoreBackupText: restoreBackupText
  };
})();
/*END-EXPORT*/