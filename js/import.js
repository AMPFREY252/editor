/* =========================================================
   STRATENET DOCS — import.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Import .docx (mammoth.js), .tex, .pdf, .md, .txt, .csv, images (gallery or
   camera) and drag & drops into the right editor — then auto-organise each
   one into the right folder with tags, skipping duplicates.
   Works fully offline after first CDN load.
   ========================================================= */

window.SN = window.SN || {};

SN.import = (function () {
  'use strict';

  var EDITOR_PAGE = {
    document: 'editor-document.html',
    latex: 'editor-latex.html',
    markdown: 'editor-markdown.html',
    code: 'editor-code.html',
    sheet: 'editor-sheet.html',
    presentation: 'editor-presentation.html',
    pdf: 'editor-pdf.html',
    image: 'editor-image.html',
    cv: 'editor-cv.html',
    notes: 'editor-notes.html',
    form: 'editor-form.html',
    whiteboard: 'editor-whiteboard.html'
  };
  SN.editorPage = function (type) { return EDITOR_PAGE[type] || 'editor-document.html'; };

  /* ---------- Auto-organise map: file kind -> folder ---------- */
  var FOLDER_FOR = {
    document: 'Documents', latex: 'Documents', markdown: 'Documents', notes: 'Documents',
    code: 'Code', sheet: 'Spreadsheets', presentation: 'Presentations', cv: 'CVs',
    pdf: 'PDFs', image: 'Images', form: 'Forms', whiteboard: 'Boards'
  };
  var ACCEPT_ALL = '.docx,.tex,.pdf,.md,.markdown,.txt,.csv,image/*';
  var SUPPORTED_EXT = ['docx', 'tex', 'pdf', 'md', 'markdown', 'txt', 'csv', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'];

  function extOf(name) {
    var n = String(name || '').toLowerCase();
    return n.indexOf('.') !== -1 ? n.split('.').pop() : '';
  }
  function isSupported(file) {
    if (/^image\//.test((file && file.type) || '')) return true;
    return SUPPORTED_EXT.indexOf(extOf(file && file.name)) !== -1;
  }

  function pickFiles(accept, multiple, capture) {
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = accept || '';
      input.multiple = !!multiple;
      if (capture) input.setAttribute('capture', capture);
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        resolve(input.files ? Array.prototype.slice.call(input.files) : []);
        setTimeout(function () { input.remove(); }, 500);
      });
      input.click();
    });
  }

  function readText(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      r.readAsText(file);
    });
  }
  function readBuffer(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      r.readAsArrayBuffer(file);
    });
  }
  function baseName(name) {
    return String(name || 'Imported').replace(/\.[^.]+$/, '').slice(0, 60) || 'Imported';
  }

  /* ---------- Per-format importers ---------- */
  function importDocx(file) {
    return readBuffer(file).then(function (buf) {
      if (!window.mammoth) throw new Error('Mammoth library not loaded (needs internet once).');
      return mammoth.convertToHtml({ arrayBuffer: buf }).then(function (result) {
        var html = result && result.value ? result.value : '<p></p>';
        return SN.store.newDoc('document', baseName(file.name), html, { preview: 'Word document imported' });
      });
    });
  }

  function importMd(file) {
    return readText(file).then(function (text) {
      return SN.store.newDoc('markdown', baseName(file.name), text, { preview: 'Markdown imported' });
    });
  }

  function importTxt(file) {
    return readText(file).then(function (text) {
      var html = text.split(/\n{2,}/).map(function (p) {
        return '<p>' + SN.esc(p).replace(/\n/g, '<br>') + '</p>';
      }).join('');
      return SN.store.newDoc('document', baseName(file.name), html, { preview: 'Text imported' });
    });
  }

  function importTex(file) {
    return readText(file).then(function (tex) {
      return SN.store.newDoc('latex', baseName(file.name), latexToStructure(tex), { preview: 'LaTeX imported' });
    });
  }

  /* Very small friendly .tex reader -> structure (user never sees code) */
  function latexToStructure(tex) {
    var out = { title: 'Imported Paper', author: '', course: '', abstract: '', sections: [] };
    var m;
    m = tex.match(/\\title\{([^}]*)\}/); if (m) out.title = m[1];
    m = tex.match(/\\author\{([^}]*)\}/); if (m) out.author = m[1];
    m = tex.match(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/); if (m) out.abstract = m[1].trim();
    var secRe = /\\(?:sub)*section\*?\{([^}]*)\}([\s\S]*?)(?=\\(?:sub)*section\*?\{|\\end\{document\}|$)/g;
    var found = false, s;
    while ((s = secRe.exec(tex)) !== null) {
      found = true;
      out.sections.push({ heading: s[1], text: s[2].replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1').replace(/[{}\\]/g, '').trim() });
    }
    if (!found) out.sections.push({ heading: 'Content', text: tex.replace(/[{}\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 4000) });
    return out;
  }

  function importPdf(file) {
    var fileId = SN.uid('f');
    return SN.store.putFile(fileId, file, { name: file.name, kind: 'pdf' }).then(function () {
      return SN.store.newDoc('pdf', baseName(file.name), { fileId: fileId, name: file.name, annotations: {} }, { preview: 'PDF imported' });
    });
  }

  function importImage(file) {
    var fileId = SN.uid('f');
    return SN.store.putFile(fileId, file, { name: file.name, kind: 'image' }).then(function () {
      return SN.store.newDoc('image', baseName(file.name), { fileId: fileId, name: file.name, edits: {} }, { preview: 'Image imported' });
    });
  }

  function parseCSV(text) {
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.some(function (x) { return x !== ''; })) rows.push(row);
        row = [];
      } else cur += c;
    }
    row.push(cur);
    if (row.some(function (x) { return x !== ''; })) rows.push(row);
    return rows;
  }

  function importCsv(file) {
    return readText(file).then(function (text) {
      var rows = parseCSV(text);
      var cells = {};
      rows.forEach(function (r, ri) {
        r.forEach(function (v, ci) {
          if (v === '') return;
          var ref = String.fromCharCode(65 + Math.min(ci, 25)) + (ri + 1);
          var num = Number(v);
          cells[ref] = isNaN(num) || v.trim() === '' ? { v: v } : { v: num };
        });
      });
      return SN.store.newDoc('sheet', baseName(file.name), { cols: 8, rows: Math.max(rows.length + 12, 40), cells: cells }, { preview: 'CSV imported' });
    });
  }

  /* ---------- Auto-organise + duplicate detection ---------- */
  function organiseDoc(doc, file) {
    var folder = FOLDER_FOR[doc.type] || 'Documents';
    SN.store.addFolder(folder);
    doc.folder = folder;
    var ext = extOf(file && file.name);
    var tags = ['imported'];
    if (ext) tags.push(ext);
    tags.forEach(SN.store.addTag);
    doc.tags = tags;
    doc.preview = 'Imported from ' + ((file && file.name) || 'file');
    return doc;
  }

  function dupKey(file) { return ((file && file.name) || '') + '|' + ((file && file.size) || 0); }
  function findDuplicate(file) {
    try {
      var map = SN.store.lsGet('imports', {}) || {};
      return map[dupKey(file)] || null;
    } catch (e) { return null; }
  }
  function recordImport(file, docId) {
    try {
      var map = SN.store.lsGet('imports', {}) || {};
      map[dupKey(file)] = docId;
      SN.store.lsSet('imports', map);
    } catch (e) { /* quota */ }
  }

  /* ---------- Dispatcher ---------- */
  function dispatch(file) {
    var name = (file.name || '').toLowerCase();
    var ext = name.indexOf('.') !== -1 ? name.split('.').pop() : '';
    if (ext === 'docx') return importDocx(file);
    if (ext === 'md' || ext === 'markdown') return importMd(file);
    if (ext === 'tex') return importTex(file);
    if (ext === 'txt') return importTxt(file);
    if (ext === 'pdf') return importPdf(file);
    if (ext === 'csv') return importCsv(file);
    if (/^(png|jpe?g|gif|webp|bmp|svg)$/.test(ext)) return importImage(file);
    return Promise.reject(new Error('Unsupported file type: .' + ext));
  }

  /* Import a list of files; returns array of created docs (with .skipped attached).
     opts: { organise:true, skipDuplicates:true, onEach(doc), onSkip(name), onProgress(name, done) }
     Every imported doc is SAVED to IndexedDB here so it is never lost. */
  function importFiles(files, opts) {
    opts = opts || {};
    var created = [], skipped = [];
    var chain = Promise.resolve();
    Array.prototype.forEach.call(files, function (f) {
      chain = chain.then(function () {
        if (opts.skipDuplicates !== false) {
          var dup = findDuplicate(f);
          if (dup) {
            skipped.push(f.name || 'file');
            if (opts.onSkip) opts.onSkip(f.name || 'file');
            return;
          }
        }
        if (opts.onProgress) opts.onProgress(f.name, created.length);
        return dispatch(f).then(function (doc) {
          if (opts.organise !== false) organiseDoc(doc, f);
          return SN.store.putDoc(doc).then(function () {
            recordImport(f, doc.id);
            created.push(doc);
            if (opts.onEach) opts.onEach(doc);
          });
        }).catch(function (err) {
          SN.toast((err && err.message) || ('Could not import ' + f.name), 'danger');
        });
      });
    });
    return chain.then(function () { created.skipped = skipped; return created; });
  }

  /* Full flow: pick -> import -> organise -> summary (a single file opens its editor) */
  function importFlow(opts) {
    opts = opts || {};
    return pickFiles(opts.accept || ACCEPT_ALL, true).then(function (files) {
      if (!files.length) return [];
      SN.toast('Importing ' + files.length + ' file' + (files.length > 1 ? 's' : '') + '…');
      return importFiles(files, { organise: opts.organise, skipDuplicates: opts.skipDuplicates, onEach: opts.onEach }).then(function (docs) {
        var skipped = docs.skipped || [];
        if (docs.length) SN.store.bumpStat('imports', docs.length);
        if (docs.length && skipped.length) SN.toast(docs.length + ' organised · ' + skipped.length + ' duplicate' + (skipped.length > 1 ? 's' : '') + ' skipped');
        else if (docs.length) SN.toast(docs.length + ' file' + (docs.length > 1 ? 's' : '') + ' imported & organised ✓');
        else if (skipped.length) SN.toast('Already imported before — skipped.', 'danger');
        if (opts.open !== false && docs.length === 1) {
          window.location.href = SN.editorPage(docs[0].type) + '?id=' + docs[0].id;
        } else if (docs.length && SN.app && SN.app.showImportSummary) {
          SN.app.showImportSummary(docs, skipped);
        }
        return docs;
      });
    });
  }

  function importCamera(opts) {
    return pickFiles('image/*', false, 'environment').then(function (files) {
      if (!files.length) return [];
      return importFiles(files, opts || {}).then(function (docs) {
        if (docs.length) window.location.href = SN.editorPage('image') + '?id=' + docs[0].id;
        return docs;
      });
    });
  }

  /* ---------- Drag & drop support (files or whole folders) ---------- */
  function readEntry(entry) {
    return new Promise(function (res) {
      if (!entry) return res([]);
      if (entry.isFile) {
        entry.file(function (f) { res([f]); }, function () { res([]); });
      } else if (entry.isDirectory) {
        var reader = entry.createReader(), all = [];
        (function readBatch() {
          reader.readEntries(function (batch) {
            if (!batch.length) {
              Promise.all(all.map(readEntry)).then(function (arrs) {
                res(arrs.reduce(function (a, b) { return a.concat(b); }, []));
              });
              return;
            }
            all = all.concat(Array.prototype.slice.call(batch));
            readBatch();
          }, function () { res([]); });
        })();
      } else res([]);
    });
  }
  function filesFromDataTransfer(dt) {
    var entries = [], i;
    if (dt && dt.items && dt.items.length) {
      for (i = 0; i < dt.items.length; i++) {
        var get = dt.items[i].webkitGetAsEntry;
        if (get) { var en = get.call(dt.items[i]); if (en) entries.push(en); }
      }
    }
    if (entries.length) {
      return Promise.all(entries.map(readEntry)).then(function (arrs) {
        return arrs.reduce(function (a, b) { return a.concat(b); }, []);
      });
    }
    var files = [];
    if (dt && dt.files) for (i = 0; i < dt.files.length; i++) files.push(dt.files[i]);
    return Promise.resolve(files);
  }

  return {
    pickFiles: pickFiles, readText: readText, readBuffer: readBuffer,
    importFiles: importFiles, importFlow: importFlow, importCamera: importCamera,
    dispatch: dispatch, parseCSV: parseCSV,
    organiseDoc: organiseDoc, findDuplicate: findDuplicate,
    isSupported: isSupported, extOf: extOf,
    filesFromDataTransfer: filesFromDataTransfer,
    FOLDER_FOR: FOLDER_FOR, ACCEPT_ALL: ACCEPT_ALL
  };
})();