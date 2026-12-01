/* =========================================================
   STRATENET DOCS — app.js (dashboard)
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Editor grid, tabs, count-up stats, folders, recent docs,
   templates, search, trash & profile. Vanilla JS only.
   ========================================================= */

window.SN = window.SN || {};

SN.app = (function () {
  'use strict';

  /* ---------------- The 12 editors on earth ---------------- */
  var EDITORS = [
    { type: 'document',     name: 'Document Editor',      desc: 'Word-like rich text with images, tables & equations.', icon: 'bi-file-earmark-text',    cat: 'Documents', tile: 'tile-docs' },
    { type: 'latex',        name: 'LaTeX Visual Editor',  desc: 'Academic paper look — exports LaTeX-style PDF, zero code.', icon: 'bi-mortarboard-fill', tile: 'tile-docs', cat: 'Documents' },
    { type: 'markdown',     name: 'Markdown Editor',      desc: 'Write Markdown, see the live preview instantly.', icon: 'bi-markdown',            tile: 'tile-docs', cat: 'Documents' },
    { type: 'notes',        name: 'Notes Editor',         desc: 'Notion-style notes, checklists & quick blocks.', icon: 'bi-journal-text',        tile: 'tile-docs', cat: 'Documents' },
    { type: 'code',         name: 'Code Editor',          desc: 'HTML, CSS, JS & Python with instant live preview.', icon: 'bi-code-slash',        tile: 'tile-code', cat: 'Code' },
    { type: 'sheet',        name: 'Spreadsheet Editor',   desc: 'Excel-style grid with formulas & auto totals.', icon: 'bi-table',               tile: 'tile-office', cat: 'Office' },
    { type: 'presentation', name: 'Presentation Editor',  desc: 'PowerPoint-style slides with a full present mode.', icon: 'bi-easel',            tile: 'tile-office', cat: 'Office' },
    { type: 'cv',           name: 'CV / Resume Builder',  desc: 'Fill a friendly form, get a polished CV.', icon: 'bi-person-badge',             tile: 'tile-office', cat: 'Office' },
    { type: 'pdf',          name: 'PDF Editor',           desc: 'View, annotate and highlight any PDF.', icon: 'bi-file-earmark-pdf',            tile: 'tile-pdf', cat: 'PDF' },
    { type: 'image',        name: 'Image Editor',         desc: 'Crop, filters and text — quick photo fixes.', icon: 'bi-image',                 tile: 'tile-media', cat: 'Media' },
    { type: 'form',         name: 'Form Builder',         desc: 'Build smart forms, preview live & export JSON.', icon: 'bi-ui-checks',          tile: 'tile-design', cat: 'Design' },
    { type: 'whiteboard',   name: 'Whiteboard / Mindmap', desc: 'Sketch ideas as nodes and connect them.', icon: 'bi-diagram-3',                 tile: 'tile-design', cat: 'Design' }
  ];

  function editorByType(type) {
    for (var i = 0; i < EDITORS.length; i++) if (EDITORS[i].type === type) return EDITORS[i];
    return EDITORS[0];
  }
  SN.editorByType = editorByType;

  /* ---------------- Editors grid ---------------- */
  function renderEditors(filter, q) {
    var grid = document.getElementById('editorsGrid');
    if (!grid) return;
    var html = '', shown = 0;
    EDITORS.forEach(function (ed, i) {
      var okCat = !filter || filter === 'All' || ed.cat === filter;
      var okQ = !q || (ed.name + ' ' + ed.desc + ' ' + ed.cat).toLowerCase().indexOf(q) !== -1;
      if (!okCat || !okQ) return;
      shown++;
      html +=
        '<div class="col-12 col-md-6 col-lg-3" data-aos="fade-up" data-aos-delay="' + (i % 4) * 60 + '">' +
          '<div class="editor-card" data-open="' + ed.type + '" role="button" tabindex="0" aria-label="Open ' + SN.esc(ed.name) + '">' +
            '<span class="cat-badge">' + SN.esc(ed.cat) + '</span>' +
            '<div class="icon-tile ' + ed.tile + '"><i class="bi ' + ed.icon + '"></i></div>' +
            '<h5>' + SN.esc(ed.name) + '</h5>' +
            '<p>' + SN.esc(ed.desc) + '</p>' +
            '<div class="card-cta">' +
              '<span class="open-link">Open <i class="bi bi-arrow-right"></i></span>' +
              '<button class="wa-mini" data-wa="Hi Stratenet, I need help with ' + SN.esc(ed.name) + '" aria-label="WhatsApp help for ' + SN.esc(ed.name) + '" title="Ask on WhatsApp"><i class="bi bi-whatsapp"></i></button>' +
            '</div>' +
          '</div>' +
        '</div>';
    });
    grid.innerHTML = html ||
      '<div class="col-12"><div class="empty-state"><i class="bi bi-search"></i><h5>No editors match your search</h5>' +
      '<p>Try a different keyword, or ask us directly.</p>' +
      '<button class="btn btn-wa btn-lift" data-wa="Hi Stratenet, I need help finding the right editor on Stratenet Docs"><i class="bi bi-whatsapp"></i> Message Stratenet on WhatsApp</button></div></div>';
    grid.classList.remove('anim-fade');
    void grid.offsetWidth;
    grid.classList.add('anim-fade');
    if (window.AOS) AOS.refreshHard();
  }

  /* ---------------- Tabs (category pills) ---------------- */
  function wireTabs() {
    var host = document.getElementById('catTabs');
    if (!host) return;
    host.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn');
      if (!btn) return;
      host.querySelectorAll('.btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      renderEditors(btn.getAttribute('data-filter'), currentQuery());
    });
  }

  /* ---------------- Search ---------------- */
  var _q = '';
  function currentQuery() { return _q.trim().toLowerCase(); }
  function wireSearch() {
    ['globalSearch', 'globalSearchMob'].forEach(function (id) {
      var input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('input', function () {
        _q = input.value;
        var other = document.getElementById(id === 'globalSearch' ? 'globalSearchMob' : 'globalSearch');
        if (other && other.value !== _q) other.value = _q;
        renderEditors(activeFilter(), currentQuery());
        renderRecent();
      });
    });
  }

  /* ---------------- Count-up stats ---------------- */
  function animateCount(el, target, suffix) {
    var dur = 1400, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + (suffix || '');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function refreshStats() {
    var docsEl = document.getElementById('statDocs');
    var expEl = document.getElementById('statExports');
    var tplEl = document.getElementById('statTemplates');
    var usrEl = document.getElementById('statUsers');
    SN.store.liveDocs().then(function (list) {
      if (docsEl && !docsEl.dataset.done) {
        docsEl.dataset.done = '1';
        animateCount(docsEl, Math.max(list.length, 12), '+');
      } else if (docsEl) {
        docsEl.textContent = Math.max(list.length, 12).toLocaleString() + '+';
      }
    });
    if (tplEl && !tplEl.dataset.done) {
      tplEl.dataset.done = '1';
      animateCount(tplEl, SN.templates.length, '');
    }
    if (expEl && !expEl.dataset.done) {
      expEl.dataset.done = '1';
      var st = SN.store.getStats();
      animateCount(expEl, 120 + (st.exports || 0), '+');
    } else if (expEl) {
      var st2 = SN.store.getStats();
      expEl.textContent = (120 + (st2.exports || 0)).toLocaleString() + '+';
    }
    if (usrEl && !usrEl.dataset.done) {
      usrEl.dataset.done = '1';
      animateCount(usrEl, 1240, '+');
    }
  }

  /* ---------------- New document modal ---------------- */
  function renderNewDocChoices() {
    var host = document.getElementById('newDocChoices');
    if (!host) return;
    var html = '';
    EDITORS.forEach(function (ed) {
      html +=
        '<div class="col-6 col-md-4 col-lg-3">' +
          '<div class="new-doc-choice" data-new="' + ed.type + '" role="button" tabindex="0">' +
            '<div class="icon-tile ' + ed.tile + '"><i class="bi ' + ed.icon + '"></i></div>' +
            '<div><div class="nd-name">' + SN.esc(ed.name) + '</div><div class="nd-cat">' + SN.esc(ed.cat) + '</div></div>' +
          '</div>' +
        '</div>';
    });
    host.innerHTML = html;
  }

  function createDoc(type, title, content, extras) {
    if (SN.pay && SN.pay.trackDoc) SN.pay.trackDoc();
    return SN.store.newDoc(type, title || (editorByType(type).name + ' — Untitled'), content || null, extras || {});
  }

  function openDoc(doc) {
    window.location.href = SN.editorPage(doc.type) + '?id=' + doc.id;
  }

  function useTemplate(tplId) {
    var tpl = SN.templateById(tplId);
    if (!tpl) return;
    var doc = createDoc(tpl.editor, tpl.name, tpl.content, { preview: 'From ' + tpl.name + ' template' });
    SN.store.putDoc(doc).then(function () {
      SN.store.bumpStat('created');
      SN.toast('Template ready — opening editor…');
      setTimeout(function () { openDoc(doc); }, 450);
    });
  }
  SN.useTemplate = useTemplate;

  /* ---------------- Folders ---------------- */
  var activeFolder = '';
  function activeFilter() { return activeCatFilter; }

  function renderFolders() {
    var host = document.getElementById('folderRow');
    if (!host) return;
    SN.store.countByFolder().then(function (counts) {
      var folders = SN.store.getFolders();
      var html = '<button class="folder-chip ' + (!activeFolder ? 'active' : '') + '" data-folder="">' +
        '<i class="bi bi-inboxes"></i> All <span class="cnt">' + Object.values(counts).reduce(function (a, b) { return a + b; }, 0) + '</span></button>';
      folders.forEach(function (f) {
        html += '<button class="folder-chip ' + (activeFolder === f ? 'active' : '') + '" data-folder="' + SN.esc(f) + '">' +
          '<i class="bi bi-folder2"></i> ' + SN.esc(f) + ' <span class="cnt">' + (counts[f] || 0) + '</span></button>';
      });
      html += '<button class="folder-chip folder-add" id="newFolderBtn"><i class="bi bi-plus-lg"></i> New Folder</button>';
      host.innerHTML = html;
    });
  }

  function wireFolders() {
    var host = document.getElementById('folderRow');
    if (!host) return;
    host.addEventListener('click', function (e) {
      var chip = e.target.closest('.folder-chip');
      if (!chip) return;
      if (chip.id === 'newFolderBtn') {
        var modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('folderModal'));
        document.getElementById('folderNameInput').value = '';
        modal.show();
        return;
      }
      activeFolder = chip.getAttribute('data-folder') || '';
      renderFolders();
      renderRecent();
    });
    document.getElementById('folderSaveBtn').addEventListener('click', function () {
      var input = document.getElementById('folderNameInput');
      var name = input.value.trim();
      if (!name) { input.focus(); return; }
      SN.store.addFolder(name);
      SN.toast('Folder "' + name + '" created ✓');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('folderModal')).hide();
      renderFolders();
      renderFolderMenu();
    });
  }

  /* ---------------- Recent documents ---------------- */
  var currentSort = SN.store.lsGet('sort', 'recent');
  function activeFilter() { return activeCatFilter; }

  function thumbClass(type) {
    var map = { document: 'g-blue', latex: 'g-navy', markdown: 'g-sky', notes: 'g-green', code: 'g-sky', sheet: 'g-green', presentation: 'g-purple', cv: 'g-gold', pdf: 'g-purple', image: 'g-gold', form: 'g-blue', whiteboard: 'g-purple' };
    return map[type] || 'g-blue';
  }
  function typeIcon(type) {
    return editorByType(type).icon || 'bi-file-earmark';
  }

  function renderRecent() {
    var row = document.getElementById('recentRow');
    if (!row) return;
    SN.store.filterDocs({ folder: activeFolder, q: currentQuery(), sort: currentSort }).then(function (list) {
      if (!list.length) {
        row.innerHTML =
          '<div class="col-12"><div class="empty-state">' +
          '<i class="bi bi-file-earmark-plus"></i><h5>' + (activeFolder ? 'Nothing in this folder yet' : 'No documents yet') + '</h5>' +
          '<p>Create your first document, or import one — it takes seconds.</p>' +
          '<div class="d-flex gap-2 justify-content-center flex-wrap">' +
          '<button class="btn btn-gradient btn-lift" data-bs-toggle="modal" data-bs-target="#newDocModal"><i class="bi bi-plus-lg"></i> New Document</button>' +
          '<button class="btn btn-wa btn-lift" data-wa="Hi Stratenet, I need help creating my first document on Stratenet Docs"><i class="bi bi-whatsapp"></i> Stuck? Message Stratenet on WhatsApp</button>' +
          '</div></div></div>';
        return;
      }
      var html = '';
      list.slice(0, 12).forEach(function (d, i) {
        html +=
          '<div class="col-6 col-md-4 col-lg-3" data-aos="fade-up" data-aos-delay="' + (i % 4) * 50 + '">' +
            '<div class="doc-card">' +
              '<div class="doc-thumb ' + thumbClass(d.type) + '">' + SN.esc((d.title || 'D').charAt(0).toUpperCase()) + '<i class="bi ' + typeIcon(d.type) + ' t-ico"></i></div>' +
              '<div class="doc-meta">' +
                '<div class="flex-grow-1 minw0">' +
                  '<p class="doc-title" title="' + SN.esc(d.title) + '">' + SN.esc(d.title) + '</p>' +
                  '<span class="doc-sub"><i class="bi bi-folder2"></i> ' + SN.esc(d.folder || 'Unfiled') + ' · ' + SN.fmtDate(d.updatedAt) + '</span>' +
                '</div>' +
                '<button class="star-btn ' + (d.fav ? 'on' : '') + '" data-fav="' + d.id + '" title="Favourite"><i class="bi bi-star' + (d.fav ? '-fill' : '') + '"></i></button>' +
                '<div class="dropdown">' +
                  '<button class="kebab" data-bs-toggle="dropdown" aria-expanded="false"><i class="bi bi-three-dots"></i></button>' +
                  '<ul class="dropdown-menu dropdown-menu-end shadow-sm sn-menu">' +
                    '<li><a class="dropdown-item" data-open-id="' + d.id + '"><i class="bi bi-box-arrow-up-right me-2"></i>Open</a></li>' +
                    '<li><a class="dropdown-item" data-rename-id="' + d.id + '"><i class="bi bi-pencil-square me-2"></i>Rename</a></li>' +
                    '<li><a class="dropdown-item" data-wa-doc="' + d.id + '"><i class="bi bi-whatsapp me-2" style="color:#25D366"></i>Share via WhatsApp</a></li>' +
                    '<li><a class="dropdown-item" data-dup-id="' + d.id + '"><i class="bi bi-copy me-2"></i>Duplicate</a></li>' +
                    '<li><a class="dropdown-item" data-dl-id="' + d.id + '"><i class="bi bi-download me-2"></i>Download</a></li>' +
                    '<li><hr class="dropdown-divider"></li>' +
                    '<li><a class="dropdown-item text-danger" data-del-id="' + d.id + '"><i class="bi bi-trash me-2"></i>Delete</a></li>' +
                  '</ul>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
      });
      row.innerHTML = html;
      if (window.AOS) AOS.refreshHard();
    });
  }

  /* ---------------- Doc actions (delegated) ---------------- */
  function wireDocActions() {
    document.addEventListener('click', function (e) {
      var open = e.target.closest('[data-open-id]');
      var ren = e.target.closest('[data-rename-id]');
      var wa = e.target.closest('[data-wa-doc]');
      var dup = e.target.closest('[data-dup-id]');
      var del = e.target.closest('[data-del-id]');
      var fav = e.target.closest('[data-fav]');
      var card = e.target.closest('[data-open]');

      if (card && !e.target.closest('.wa-mini')) {
        var t = card.getAttribute('data-open');
        SN.store.putDoc(SN.store.newDoc(t, null, null, {})).then(function (doc) {
          SN.store.bumpStat('created');
          openDoc(doc);
        });
        return;
      }
      if (open) { SN.store.getDoc(open.getAttribute('data-open-id')).then(function (d) { if (d) openDoc(d); }); return; }
      if (wa) {
        SN.store.getDoc(wa.getAttribute('data-wa-doc')).then(function (d) {
          if (d) SN.waShareDoc(d.title, editorByType(d.type).name);
        });
        return;
      }
      if (dup) {
        SN.store.duplicateDoc(dup.getAttribute('data-dup-id')).then(function () {
          SN.toast('Duplicated ✓'); renderRecent(); renderFolders();
        });
        return;
      }
      if (del) {
        var id = del.getAttribute('data-del-id');
        SN.store.getDoc(id).then(function (d) {
          d.trashed = true;
          return SN.store.putDoc(d);
        }).then(function () {
          SN.toast('Moved to Trash');
          renderRecent(); renderFolders();
        });
        return;
      }
      if (fav) {
        var fid = fav.getAttribute('data-fav');
        SN.store.getDoc(fid).then(function (d) {
          d.fav = !d.fav;
          return SN.store.putDoc(d);
        }).then(function () { renderRecent(); });
        return;
      }
      var dl = e.target.closest('[data-dl-id]');
      if (dl) { if (SN.export) SN.export.downloadDoc(dl.getAttribute('data-dl-id')); return; }
      if (ren) { openRename(ren.getAttribute('data-rename-id')); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var card = e.target.closest && e.target.closest('[data-open]');
        if (card) card.click();
      }
    });
  }

  /* ---------------- Rename / details modal ---------------- */
  function renderFolderMenu(sel) {
    var selEl = document.getElementById('renFolder');
    if (!selEl) return;
    var folders = SN.store.getFolders();
    selEl.innerHTML = '<option value="">Unfiled</option>' + folders.map(function (f) {
      return '<option value="' + SN.esc(f) + '"' + (f === sel ? ' selected' : '') + '>' + SN.esc(f) + '</option>';
    }).join('');
  }
  var renameId = null;
  function openRename(id) {
    SN.store.getDoc(id).then(function (d) {
      if (!d) return;
      renameId = id;
      document.getElementById('renTitle').value = d.title || '';
      document.getElementById('renTags').value = (d.tags || []).join(', ');
      renderFolderMenu(d.folder || '');
      bootstrap.Modal.getOrCreateInstance(document.getElementById('renameModal')).show();
    });
  }
  function wireRename() {
    var btn = document.getElementById('renSaveBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!renameId) return;
      var title = document.getElementById('renTitle').value.trim() || 'Untitled';
      var tags = document.getElementById('renTags').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      tags.forEach(SN.store.addTag);
      var folder = document.getElementById('renFolder').value;
      SN.store.getDoc(renameId).then(function (d) {
        d.title = title; d.tags = tags; d.folder = folder;
        return SN.store.putDoc(d);
      }).then(function () {
        bootstrap.Modal.getOrCreateInstance(document.getElementById('renameModal')).hide();
        SN.toast('Saved ✓');
        renderRecent(); renderFolders();
      });
    });
  }

  /* ---------------- Templates gallery ---------------- */
  function renderTemplates() {
    var row = document.getElementById('templateRow');
    if (!row) return;
    var html = '';
    SN.templates.forEach(function (t, i) {
      html +=
        '<div class="col-6 col-lg-4 col-xl-3" data-aos="fade-up" data-aos-delay="' + (i % 4) * 60 + '">' +
          '<div class="template-card">' +
            '<div class="tpl-preview ' + t.grad + '">' +
              '<span class="tpl-badge">' + SN.esc(t.badge) + '</span>' +
              '<div class="lines"><span></span><span></span><span></span><span></span><span></span></div>' +
            '</div>' +
            '<div class="tpl-body">' +
              '<p class="tpl-name"><i class="bi ' + t.icon + ' me-1" style="color:var(--sn-blue)"></i> ' + SN.esc(t.name) + '</p>' +
              '<p class="tpl-desc">' + SN.esc(t.desc) + '</p>' +
              '<div class="tpl-actions">' +
                '<button class="btn btn-gradient" data-tpl="' + t.id + '"><i class="bi bi-magic"></i> Use</button>' +
                '<button class="btn btn-soft" data-wa="Hi Stratenet, I\'m interested in the ' + SN.esc(t.name) + ' template on Stratenet Docs" title="Ask on WhatsApp"><i class="bi bi-whatsapp" style="color:#25D366"></i></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    });
    row.innerHTML = html;
    if (window.AOS) AOS.refreshHard();
  }

  /* ---------------- Trash / Profile ---------------- */
  function renderTrash() {
    var host = document.getElementById('trashList');
    if (!host) return;
    SN.store.allDocs().then(function (list) {
      var trashed = list.filter(function (d) { return d.trashed; });
      if (!trashed.length) {
        host.innerHTML = '<div class="text-center text-muted py-4"><i class="bi bi-trash3" style="font-size:2rem"></i><p class="mt-2 mb-0">Trash is empty</p></div>';
        return;
      }
      host.innerHTML = trashed.map(function (d) {
        return '<div class="d-flex align-items-center justify-content-between border-bottom py-2">' +
          '<div class="minw0"><div class="fw-bold text-truncate"><i class="bi ' + typeIcon(d.type) + ' me-2" style="color:var(--sn-blue)"></i>' + SN.esc(d.title) + '</div>' +
          '<small class="text-muted">' + SN.fmtDate(d.updatedAt) + '</small></div>' +
          '<div class="flex-shrink-0 ms-2">' +
          '<button class="btn btn-sm btn-soft me-1" data-restore="' + d.id + '"><i class="bi bi-arrow-counterclockwise"></i> Restore</button>' +
          '<button class="btn btn-sm btn-outline-danger" data-purge="' + d.id + '"><i class="bi bi-x-lg"></i></button>' +
          '</div></div>';
      }).join('');
    });
  }
  function wireTrash() {
    var host = document.getElementById('trashList');
    if (!host) return;
    host.addEventListener('click', function (e) {
      var res = e.target.closest('[data-restore]');
      var pur = e.target.closest('[data-purge]');
      if (res) {
        SN.store.getDoc(res.getAttribute('data-restore')).then(function (d) {
          d.trashed = false; return SN.store.putDoc(d);
        }).then(function () { SN.toast('Restored ✓'); renderTrash(); renderRecent(); renderFolders(); });
      }
      if (pur) {
        SN.store.hardDelete(pur.getAttribute('data-purge')).then(function () {
          SN.toast('Deleted forever', 'danger'); renderTrash(); renderFolders();
        });
      }
    });
    var emptyBtn = document.getElementById('emptyTrashBtn');
    if (emptyBtn) emptyBtn.addEventListener('click', function () {
      SN.store.allDocs().then(function (list) {
        var chain = Promise.resolve();
        list.filter(function (d) { return d.trashed; }).forEach(function (d) {
          chain = chain.then(function () { return SN.store.hardDelete(d.id); });
        });
        return chain;
      }).then(function () { SN.toast('Trash emptied'); renderTrash(); renderFolders(); });
    });
  }

  function fillProfile() {
    var host = document.getElementById('profileBody');
    if (!host) return;
    var folders = SN.store.getFolders().map(function (f) { return '<span class="chip-tag me-1 mb-1"><i class="bi bi-folder2"></i>' + SN.esc(f) + '</span>'; }).join('');
    var tags = SN.store.getTags().map(function (t) { return '<span class="chip-tag me-1 mb-1"><i class="bi bi-tag"></i>' + SN.esc(t) + '</span>'; }).join('');
    var st = SN.store.getStats();
    host.innerHTML =
      '<div class="d-flex align-items-center gap-3 mb-3">' +
        '<div class="logo-tile" style="width:52px;height:52px;font-size:1.5rem">S</div>' +
        '<div><div class="fw-bold">Stratenetcomputing<br>and Digital Media</div><small class="text-muted">We Build, We Design, We Deliver</small></div>' +
      '</div>' +
      '<div class="row g-2 mb-3">' +
        '<div class="col-4"><div class="p-2 rounded-3 text-center" style="background:#f1f4fb"><div class="fw-bold" id="pfDocs">0</div><small class="text-muted">Docs</small></div></div>' +
        '<div class="col-4"><div class="p-2 rounded-3 text-center" style="background:#f1f4fb"><div class="fw-bold">' + (st.exports || 0) + '</div><small class="text-muted">Exports</small></div></div>' +
        '<div class="col-4"><div class="p-2 rounded-3 text-center" style="background:#f1f4fb"><div class="fw-bold">' + SN.store.getFolders().length + '</div><small class="text-muted">Folders</small></div></div>' +
      '</div>' +
      '<h6 class="fw-bold small text-uppercase text-muted">Folders</h6><div class="mb-2">' + (folders || '<small class="text-muted">None yet</small>') + '</div>' +
      '<h6 class="fw-bold small text-uppercase text-muted">Tags</h6><div class="mb-3">' + (tags || '<small class="text-muted">None yet</small>') + '</div>' +
      '<button class="btn btn-soft w-100 mb-2" id="pfZipBtn"><i class="bi bi-file-earmark-zip"></i> Download all documents (ZIP)</button>' +
      '<button class="btn btn-soft w-100 mb-2" id="pfBackupBtn"><i class="bi bi-save2"></i> Backup everything (.json)</button>' +
      '<button class="btn btn-outline-secondary w-100 mb-2" id="pfRestoreBtn"><i class="bi bi-arrow-counterclockwise"></i> Restore a backup (.json)</button>' +
      '<button class="btn btn-outline-danger w-100 mb-2" data-bs-toggle="modal" data-bs-target="#trashModal"><i class="bi bi-trash3"></i> Open Trash</button>' +
      '<a class="btn btn-wa w-100" data-wa="Hi Stratenet, I need help with Stratenet Docs"><i class="bi bi-whatsapp"></i> Contact Stratenet — 0773252005</a>';
    SN.store.liveDocs().then(function (l) {
      var el = document.getElementById('pfDocs');
      if (el) el.textContent = l.length;
    });
    var zb = document.getElementById('pfZipBtn');
    if (zb) zb.addEventListener('click', function () { SN.export.zipAll(); });
    var bb = document.getElementById('pfBackupBtn');
    if (bb) bb.addEventListener('click', function () { SN.export.backupJson(); });
    var rb = document.getElementById('pfRestoreBtn');
    if (rb) rb.addEventListener('click', function () {
      if (!confirm('Restore a backup? Documents with the same IDs will be replaced.')) return;
      SN.import.pickFiles('.json', false).then(function (files) {
        if (!files.length) return;
        SN.import.readText(files[0]).then(function (text) {
          return SN.export.restoreBackupText(text);
        }).then(function (res) {
          SN.toast('Restored ' + res.docs + ' document' + (res.docs === 1 ? '' : 's') + ' ✓');
          renderRecent(); renderFolders(); refreshStats(); fillProfile();
        }).catch(function (err) {
          SN.toast((err && err.message) || 'Restore failed', 'danger');
        });
      });
    });
  }

  /* ---------------- Import & Organise ---------------- */
  var impPrefs = SN.store.lsGet('importPrefs', { organise: true, skipDup: true });
  function saveImpPrefs() { SN.store.lsSet('importPrefs', impPrefs); }
  function openImportModal() {
    bootstrap.Modal.getOrCreateInstance(document.getElementById('importModal')).show();
  }
  function refreshAll() { renderRecent(); renderFolders(); refreshStats(); }
  function showImportSummary(docs, skipped) {
    var host = document.getElementById('importSummary');
    if (host) {
      var groups = {};
      (docs || []).forEach(function (d) { var f = d.folder || 'Unfiled'; (groups[f] = groups[f] || []).push(d); });
      var html = '';
      Object.keys(groups).forEach(function (f) {
        html += '<div class="imp-group"><div class="imp-group-head"><i class="bi bi-folder2-open"></i>' + SN.esc(f) +
          '<span class="cnt">' + groups[f].length + '</span></div>' +
          groups[f].map(function (d) {
            return '<div class="imp-row"><i class="bi ' + typeIcon(d.type) + '"></i><span class="t">' + SN.esc(d.title) + '</span>' +
              '<button class="btn btn-sm btn-soft" data-open-id="' + d.id + '">Open</button></div>';
          }).join('') + '</div>';
      });
      if (skipped && skipped.length) {
        html += '<div class="imp-skipped"><i class="bi bi-info-circle"></i> Skipped ' + skipped.length +
          ' duplicate' + (skipped.length > 1 ? 's' : '') + ': ' + skipped.map(SN.esc).join(', ') + '</div>';
      }
      host.innerHTML = html || '<div class="text-muted small">No files imported yet — drop files above or click “Choose files”.</div>';
    }
    openImportModal();
  }
  function runBrowseImport() {
    SN.import.importFlow({
      open: false,
      organise: impPrefs.organise !== false,
      skipDuplicates: impPrefs.skipDup !== false
    }).then(function (docs) {
      if (docs && docs.length) refreshAll();
    });
  }
  function handleDroppedFiles(dt) {
    SN.import.filesFromDataTransfer(dt).then(function (files) {
      var ok = files.filter(function (f) { return SN.import.isSupported(f); });
      if (!ok.length) { SN.toast('No supported files in that drop', 'danger'); return; }
      SN.toast('Importing ' + ok.length + ' file' + (ok.length > 1 ? 's' : '') + '…');
      return SN.import.importFiles(ok, {
        organise: impPrefs.organise !== false,
        skipDuplicates: impPrefs.skipDup !== false
      }).then(function (docs) {
        var skipped = docs.skipped || [];
        if (docs.length) SN.store.bumpStat('imports', docs.length);
        showImportSummary(docs, skipped);
        if (docs.length) refreshAll();
      });
    }).catch(function () { SN.toast('Could not read the dropped files', 'danger'); });
  }
  function wireImportModal() {
    var modal = document.getElementById('importModal');
    if (!modal) return;
    var dz = document.getElementById('importDrop');
    var org = document.getElementById('impOrganise');
    var dupCk = document.getElementById('impSkipDup');
    if (org) {
      org.checked = impPrefs.organise !== false;
      org.addEventListener('change', function () { impPrefs.organise = org.checked; saveImpPrefs(); });
    }
    if (dupCk) {
      dupCk.checked = impPrefs.skipDup !== false;
      dupCk.addEventListener('change', function () { impPrefs.skipDup = dupCk.checked; saveImpPrefs(); });
    }
    if (dz) {
      dz.addEventListener('click', runBrowseImport);
      dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); runBrowseImport(); } });
      ['dragenter', 'dragover'].forEach(function (ev) {
        dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('dragover'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('dragover'); });
      });
      dz.addEventListener('drop', function (e) { handleDroppedFiles(e.dataTransfer); });
    }
    var browse = document.getElementById('impBrowseBtn');
    if (browse) browse.addEventListener('click', runBrowseImport);
    var zip = document.getElementById('impZipBtn');
    if (zip) zip.addEventListener('click', function () { SN.export.zipAll(); });
  }

  /* ---------------- Wire global clicks ---------------- */
  function wireGlobalClicks() {
    document.addEventListener('click', function (e) {
      var tpl = e.target.closest('[data-tpl]');
      if (tpl) { useTemplate(tpl.getAttribute('data-tpl')); return; }

      var nd = e.target.closest('[data-new]');
      if (nd) {
        var type = nd.getAttribute('data-new');
        var doc = createDoc(type, null, null, {});
        SN.store.putDoc(doc).then(function () {
          SN.store.bumpStat('created');
          bootstrap.Modal.getOrCreateInstance(document.getElementById('newDocModal')).hide();
          setTimeout(function () { openDoc(doc); }, 250);
        });
        return;
      }

      var sort = e.target.closest('[data-sort]');
      if (sort) {
        currentSort = sort.getAttribute('data-sort');
        SN.store.lsSet('sort', currentSort);
        renderRecent();
      }
    });

    var importBtn = document.getElementById('importBtn');
    if (importBtn) importBtn.addEventListener('click', function (e) { e.preventDefault(); openImportModal(); });
    var importBtnInModal = document.getElementById('importBtnInModal');
    if (importBtnInModal) importBtnInModal.addEventListener('click', function () {
      bootstrap.Modal.getOrCreateInstance(document.getElementById('newDocModal')).hide();
      setTimeout(openImportModal, 320);
    });
    var exportZipBtn = document.getElementById('exportZipBtn');
    if (exportZipBtn) exportZipBtn.addEventListener('click', function () { SN.export.zipAll(); });
    var navZipBtn = document.getElementById('navZipBtn');
    if (navZipBtn) navZipBtn.addEventListener('click', function (e) { e.preventDefault(); SN.export.zipAll(); });
    var cameraBtn = document.getElementById('cameraBtn');
    if (cameraBtn) cameraBtn.addEventListener('click', function () { SN.import.importCamera({}); });

    var favPill = document.getElementById('favPill');
    if (favPill) favPill.addEventListener('click', function () {
      favPill.classList.toggle('on');
      var on = favPill.classList.contains('on');
      favPill.innerHTML = on ? '<i class="bi bi-star-fill"></i> Favourites' : '<i class="bi bi-star"></i> Favourites';
      var row = document.getElementById('recentRow');
      if (!on) { renderRecent(); return; }
      SN.store.filterDocs({ fav: true, q: currentQuery(), sort: currentSort }).then(function (list) {
        row.innerHTML = list.length ? '' : '<div class="col-12"><div class="empty-state"><i class="bi bi-star"></i><h5>No favourites yet</h5><p>Tap the star on any document to pin it here.</p></div></div>';
        if (!list.length) return;
        var html = '';
        list.slice(0, 12).forEach(function (d, i) {
          html += '<div class="col-6 col-md-4 col-lg-3"><div class="doc-card">' +
            '<div class="doc-thumb ' + thumbClass(d.type) + '">' + SN.esc((d.title || 'D').charAt(0).toUpperCase()) + '<i class="bi ' + typeIcon(d.type) + ' t-ico"></i></div>' +
            '<div class="doc-meta"><div class="flex-grow-1 minw0"><p class="doc-title">' + SN.esc(d.title) + '</p>' +
            '<span class="doc-sub">' + SN.fmtDate(d.updatedAt) + '</span></div>' +
            '<button class="star-btn on" data-fav="' + d.id + '"><i class="bi bi-star-fill"></i></button></div></div></div>';
        });
        row.innerHTML = html;
      });
    });
  }

  /* ---------------- Init ---------------- */
  var activeCatFilter = 'All';

  function handleHash() {
    if (location.hash === '#new') {
      var m = bootstrap.Modal.getOrCreateInstance(document.getElementById('newDocModal'));
      setTimeout(function () { m.show(); }, 350);
    }
    if (location.hash === '#import') {
      setTimeout(openImportModal, 350);
    }
    if (location.hash === '#profile') {
      var oc = document.getElementById('profileCanvas');
      if (oc && window.bootstrap) {
        var off = bootstrap.Offcanvas.getOrCreateInstance(oc);
        setTimeout(function () { off.show(); fillProfile(); }, 350);
      }
    }
    if (location.hash === '#templates') {
      setTimeout(function () {
        var t = document.getElementById('templates');
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
    }
  }

  function init() {
    SN.initChrome();
    if (window.AOS) AOS.init({ once: true, duration: 700, offset: 60, easing: 'ease-out-cubic' });
    renderEditors('All', '');
    wireTabs();
    wireSearch();
    renderFolders();
    wireFolders();
    renderRecent();
    renderTemplates();
    renderNewDocChoices();
    wireDocActions();
    wireRename();
    wireTrash();
    wireGlobalClicks();
    wireImportModal();
    refreshStats();
    fillProfile();
    handleHash();
    window.addEventListener('hashchange', handleHash);

    /* Vanilla IntersectionObserver fallback for fade-up blocks */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('fade-up-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.fade-up-init').forEach(function (el) { io.observe(el); });

    /* Refresh stats + recent when returning to the tab */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { refreshStats(); renderRecent(); renderFolders(); }
    });

    /* Animate modals with Animate.css too (double motion, tasteful) */
    document.querySelectorAll('.modal').forEach(function (m) {
      m.addEventListener('show.bs.modal', function () {
        var d = m.querySelector('.modal-dialog');
        if (d) d.classList.add('animate__animated', 'animate__fadeInUp', 'animate__faster');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  return { renderRecent: renderRecent, renderFolders: renderFolders, refreshStats: refreshStats, showImportSummary: showImportSummary, EDITORS: EDITORS };
})();
/*END-APP*/