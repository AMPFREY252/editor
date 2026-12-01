/* =========================================================
   STRATENET DOCS — editor.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Shared editor shell (topbar, autosave, share, export, mobile tabs)
   + logic for: document, latex, markdown, notes, form, whiteboard.
   Heavier editors (code, sheet, presentation, pdf, image, cv) run
   their own logic inline in their HTML page, using SN.editor helpers.
   ========================================================= */

window.SN = window.SN || {};

SN.editor = (function () {
  'use strict';

  var state = { doc: null, type: 'document', ready: false };
  var saveTimer = null;
  var TYPE_NAMES = {
    document: 'Document Editor', latex: 'LaTeX Visual Editor', markdown: 'Markdown Editor',
    code: 'Code Editor', sheet: 'Spreadsheet Editor', presentation: 'Presentation Editor',
    pdf: 'PDF Editor', image: 'Image Editor', cv: 'CV / Resume Builder', notes: 'Notes Editor',
    form: 'Form Builder', whiteboard: 'Whiteboard / Mindmap'
  };

  function qs() { return new URLSearchParams(location.search); }

  function badge(mode) {
    var b = document.getElementById('saveBadge');
    if (!b) return;
    if (mode === 'saving') {
      b.classList.add('saving');
      b.innerHTML = '<i class="bi bi-arrow-repeat"></i> Saving…';
    } else {
      b.classList.remove('saving');
      b.innerHTML = '<i class="bi bi-cloud-check"></i> Auto-saved';
    }
  }

  function scheduleSave(getter) {
    badge('saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveNow(getter); }, 900);
  }

  function saveNow(getter) {
    var p;
    if (!state.doc) {
      state.doc = SN.store.newDoc(state.type, null, null, {});
      SN.store.bumpStat('created');
      if (SN.pay && SN.pay.trackDoc) SN.pay.trackDoc();
    }
    if (getter) state.doc.content = getter();
    if (state.type === 'document' || state.type === 'latex' || state.type === 'markdown' || state.type === 'notes') {
      var el = document.querySelector('.doc-page, .note-surface');
      if (el) state.doc.preview = (el.textContent || '').trim().slice(0, 80);
    }
    state.doc.updatedAt = Date.now();
    if (document.getElementById('titleInput')) {
      var t = document.getElementById('titleInput').value.trim();
      if (t) state.doc.title = t;
    }
    p = SN.store.putDoc(state.doc);
    p.then(function () {
      badge('saved');
      var fired = state._savedToast;
      if (!fired) { SN.toast('Saved ✓'); state._savedToast = true; }
    });
    return p;
  }

  function loadDoc() {
    var id = qs().get('id');
    var get = id ? SN.store.getDoc(id) : Promise.resolve(null);
    return get.then(function (doc) {
      state.doc = doc || null;
      state.type = doc ? doc.type : (document.body.getAttribute('data-editor') || 'document');
      if (doc) {
        var ti = document.getElementById('titleInput');
        if (ti) ti.value = doc.title || '';
      }
      return doc;
    });
  }

  /* ---------------- Export helpers ---------------- */
  function exportPdf(node, filename, opts) {
    if (!window.html2pdf) {
      SN.toast('PDF engine still loading — check internet once, then retry.', 'danger');
      return;
    }
    SN.toast('Building your PDF…');
    SN.store.bumpStat('exports');
    var opt = Object.assign({
      margin: [10, 10, 12, 10],
      filename: (filename || 'stratenet-doc') + '.pdf',
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }, opts || {});
    html2pdf().set(opt).from(node).save().then(function () {
      SN.toast('PDF exported ✓');
    }).catch(function () {
      SN.toast('Export failed — try again.', 'danger');
    });
  }
  SN.exportPdf = exportPdf;

  function download(dataUrl, filename) {
    var a = document.createElement('a');
    a.href = dataUrl; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    SN.store.bumpStat('exports');
    SN.toast('Downloaded ✓');
  }
  SN.download = download;

  /* ---------------- Mobile edit/preview tabs ---------------- */
  function wireMobileTabs() {
    var tabs = document.getElementById('mobileTabs');
    if (!tabs) return;
    var editPane = document.getElementById('editPane');
    var prevPane = document.getElementById('previewPane');
    if (!editPane || !prevPane) return;
    tabs.addEventListener('click', function (e) {
      var btn = e.target.closest('.nav-link');
      if (!btn) return;
      tabs.querySelectorAll('.nav-link').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var mode = btn.getAttribute('data-pane');
      if (mode === 'edit') {
        editPane.classList.remove('d-none'); prevPane.classList.add('d-none');
      } else {
        editPane.classList.add('d-none'); prevPane.classList.remove('d-none');
        buildPreview();
      }
    });
    function buildPreview() {
      var target = document.getElementById('previewHost');
      var src = document.querySelector('.doc-page, .note-surface, #mdPreview');
      if (target && src) target.innerHTML = (src.innerHTML || src.value || '<p class="text-muted">Nothing to preview yet.</p>');
    }
    SN.buildPreview = buildPreview;
  }

  /* ---------------- Top bar wiring ---------------- */
  function wireTopbar(getter) {
    var back = document.getElementById('backBtn');
    if (back) back.addEventListener('click', function (e) {
      e.preventDefault();
      saveNow(getter).then(function () { window.location.href = 'index.html'; });
    });
    var title = document.getElementById('titleInput');
    if (title) title.addEventListener('input', function () { scheduleSave(getter); });
    var share = document.getElementById('shareWaBtn');
    if (share) share.addEventListener('click', function () {
      saveNow(getter).then(function () {
        SN.waShareDoc(state.doc ? state.doc.title : (document.getElementById('titleInput') || {}).value, TYPE_NAMES[state.type]);
      });
    });
    var exp = document.getElementById('exportBtn');
    if (exp) exp.addEventListener('click', function () {
      var node = document.querySelector('.print-area');
      var t = (state.doc && state.doc.title) || 'stratenet-doc';
      if (node) exportPdf(node, t);
    });
    window.addEventListener('beforeunload', function () { if (state.doc) saveNow(getter); });
  }

  /* ---------------- DOCUMENT EDITOR ---------------- */
  function initDocument(doc) {
    var page = document.getElementById('docPage');
    if (!page) return null;
    page.innerHTML = (doc && doc.content) ? doc.content : '<h1>Untitled Document</h1><p>Start writing your masterpiece. Use the toolbar above — everything saves automatically.</p>';

    function count() {
      var text = (page.innerText || '').trim();
      var words = text ? text.split(/\s+/).length : 0;
      var wc = document.getElementById('wordCount'), cc = document.getElementById('charCount');
      if (wc) wc.innerHTML = '<i class="bi bi-fonts"></i> ' + words + ' word' + (words === 1 ? '' : 's');
      if (cc) cc.innerHTML = '<i class="bi bi-textarea-t"></i> ' + text.length + ' characters';
    }

    document.querySelectorAll('.tbtn[data-cmd]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        page.focus();
        document.execCommand(btn.getAttribute('data-cmd'), false, null);
        scheduleSave(getter); count();
      });
    });
    document.querySelectorAll('.tbtn[data-block]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        page.focus();
        document.execCommand('formatBlock', false, btn.getAttribute('data-block'));
        scheduleSave(getter);
      });
    });

    try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* older */ }

    var fore = document.getElementById('foreColor');
    if (fore) fore.addEventListener('input', function () { document.execCommand('foreColor', false, fore.value); scheduleSave(getter); });
    var hil = document.getElementById('hiliteColor');
    if (hil) hil.addEventListener('input', function () { document.execCommand('hiliteColor', false, hil.value); scheduleSave(getter); });

    var linkBtn = document.getElementById('linkBtn');
    if (linkBtn) {
      linkBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      linkBtn.addEventListener('click', function () {
        var url = prompt('Link URL (https://…):', 'https://');
        if (url && url !== 'https://') {
          page.focus();
          document.execCommand('createLink', false, url);
          scheduleSave(getter);
        }
      });
    }

    var imageBtn = document.getElementById('imageBtn');
    if (imageBtn) imageBtn.addEventListener('click', function () {
      SN.import.pickFiles('image/*', false).then(function (files) {
        if (!files.length) return;
        var r = new FileReader();
        r.onload = function () {
          document.execCommand('insertHTML', false, '<img src="' + r.result + '" alt="image">');
          scheduleSave(getter);
        };
        r.readAsDataURL(files[0]);
      });
    });

    var tableBtn = document.getElementById('tableBtn');
    if (tableBtn) tableBtn.addEventListener('click', function () {
      var rc = prompt('Rows and columns (e.g. 3x4 means 3 rows, 4 columns):', '3x4');
      if (!rc) return;
      var parts = rc.split('x');
      var R = Math.min(parseInt(parts[0], 10) || 2, 20);
      var C = Math.min(parseInt(parts[1], 10) || 2, 10);
      var html = '<table><tbody>';
      for (var r = 0; r < R; r++) {
        html += '<tr>';
        for (var c = 0; c < C; c++) html += '<td>&nbsp;</td>';
        html += '</tr>';
      }
      html += '</tbody></table><p></p>';
      document.execCommand('insertHTML', false, html);
      scheduleSave(getter);
    });

    /* Equation (KaTeX) */
    var savedRange = null;
    var eqBtn = document.getElementById('eqBtn');
    if (eqBtn) eqBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    if (eqBtn) eqBtn.addEventListener('click', function () {
      savedRange = window.getSelection().rangeCount ? window.getSelection().getRangeAt(0).cloneRange() : null;
      var m = bootstrap.Modal.getOrCreateInstance(document.getElementById('eqModal'));
      renderEq(document.getElementById('eqInput').value || 'x^2+1');
      m.show();
    });
    var eqInput = document.getElementById('eqInput');
    function renderEq(tex) {
      var box = document.getElementById('eqPreview');
      if (!box || !window.katex) { if (box) box.textContent = tex; return; }
      try { katex.render(tex, box, { throwOnError: false, displayMode: true }); }
      catch (e) { box.textContent = tex; }
    }
    if (eqInput) eqInput.addEventListener('input', function () { renderEq(eqInput.value); });
    var eqInsert = document.getElementById('eqInsert');
    if (eqInsert) eqInsert.addEventListener('click', function () {
      var tex = (eqInput.value || '').trim();
      if (!tex) return;
      var holder = document.createElement('span');
      holder.className = 'math-embed';
      holder.setAttribute('contenteditable', 'false');
      holder.setAttribute('data-tex', tex);
      if (window.katex) { try { katex.render(tex, holder, { throwOnError: false }); } catch (e) { holder.textContent = tex; } }
      else holder.textContent = tex;

      page.focus();
      var sel = window.getSelection();
      if (savedRange && sel.rangeCount) {
        sel.removeAllRanges(); sel.addRange(savedRange);
      }
      if (sel.rangeCount && page.contains(sel.anchorNode)) {
        var r = sel.getRangeAt(0);
        r.deleteContents();
        r.insertNode(holder);
      } else {
        page.appendChild(holder);
      }
      scheduleSave(getter); count();
      bootstrap.Modal.getOrCreateInstance(document.getElementById('eqModal')).hide();
    });

    /* Double-click a rendered equation to re-edit it */
    page.addEventListener('dblclick', function (e) {
      var m = e.target.closest('.math-embed');
      if (!m) return;
      var tex = m.getAttribute('data-tex') || '';
      var inp = document.getElementById('eqInput');
      inp.value = tex; renderEq(tex);
      m.remove();
      scheduleSave(getter);
      bootstrap.Modal.getOrCreateInstance(document.getElementById('eqModal')).show();
    });

    /* Live counting + autosave */
    page.addEventListener('input', function () { count(); scheduleSave(getter); });
    count();

    return function () { return page.innerHTML; };
  }

  /* ---------------- LATEX VISUAL EDITOR (no code shown) ---------------- */
  function initLatex(doc) {
    var c = (doc && doc.content) || { title: 'Research Thesis Title', author: 'Your Name', course: 'Course / Department', abstract: 'Write your abstract here — a short summary of the work.', sections: [] };
    if (!c.sections) c.sections = [];

    var tEl = document.getElementById('lxTitle'), aEl = document.getElementById('lxAuthor'), cEl = document.getElementById('lxCourse'), abEl = document.getElementById('lxAbstract');
    if (tEl) tEl.value = c.title || '';
    if (aEl) aEl.value = c.author || '';
    if (cEl) cEl.value = c.course || '';
    if (abEl) abEl.value = c.abstract || '';

    function render() {
      var out = document.getElementById('lxRender');
      if (!out) return;
      var h = '<div class="latex-page latex-page-reset">';
      h += '<h1>' + SN.esc(tEl ? tEl.value : c.title) + '</h1>';
      h += '<p class="lx-meta">' + SN.esc(aEl ? aEl.value : '') + (cEl && cEl.value ? ' — ' + SN.esc(cEl.value) : '') + '</p>';
      h += '<div class="lx-abstract"><b>ABSTRACT</b><br>' + SN.esc(abEl ? abEl.value : '') + '</div>';
      (c.sections || []).forEach(function (s, i) {
        h += '<h2>' + SN.esc(s.heading) + '</h2>';
        (s.text || '').split(/\n+/).forEach(function (p) { if (p.trim()) h += '<p>' + SN.esc(p) + '</p>'; });
      });
      h += '</div>';
      out.innerHTML = h;
    }

    function collect() {
      c.title = tEl ? tEl.value : c.title;
      c.author = aEl ? aEl.value : '';
      c.course = cEl ? cEl.value : '';
      c.abstract = abEl ? abEl.value : '';
      return JSON.parse(JSON.stringify(c));
    }
    function getter() { return collect(); }

    /* Sections list UI */
    function renderSections() {
      var host = document.getElementById('lxSections');
      if (!host) return;
      host.innerHTML = c.sections.map(function (s, i) {
        return '<div class="fb-field">' +
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
          '<span class="fb-tag">Section ' + (i + 1) + '</span>' +
          '<div><button class="tbtn" data-lxup="' + i + '" title="Move up"><i class="bi bi-arrow-up"></i></button>' +
          '<button class="tbtn" data-lxdel="' + i + '" title="Remove"><i class="bi bi-trash3" style="color:#ef4444"></i></button></div></div>' +
          '<input class="form-control form-control-sm mb-2" data-lxhead="' + i + '" value="' + SN.esc(s.heading) + '" placeholder="Section heading">' +
          '<textarea class="form-control form-control-sm" rows="4" data-lxtext="' + i + '" placeholder="Write the section content…">' + SN.esc(s.text) + '</textarea>' +
          '</div>';
      }).join('');
    }

    var addBtn = document.getElementById('lxAdd');
    if (addBtn) addBtn.addEventListener('click', function () {
      c.sections.push({ heading: 'New Section', text: '' });
      renderSections(); render(); scheduleSave(getter);
    });
    var host = document.getElementById('lxSections');
    if (host) host.addEventListener('input', function (e) {
      var h = e.target.getAttribute('data-lxhead'), t = e.target.getAttribute('data-lxtext');
      if (h !== null) c.sections[+h].heading = e.target.value;
      if (t !== null) c.sections[+t].text = e.target.value;
      render(); scheduleSave(getter);
    });
    if (host) host.addEventListener('click', function (e) {
      var del = e.target.closest('[data-lxdel]'), up = e.target.closest('[data-lxup]');
      if (del) {
        c.sections.splice(+del.getAttribute('data-lxdel'), 1);
        renderSections(); render(); scheduleSave(getter);
      }
      if (up) {
        var i = +up.getAttribute('data-lxup');
        if (i > 0) {
          var tmp = c.sections[i - 1]; c.sections[i - 1] = c.sections[i]; c.sections[i] = tmp;
          renderSections(); render(); scheduleSave(getter);
        }
      }
    });
    [tEl, aEl, cEl, abEl].forEach(function (el) {
      if (el) el.addEventListener('input', function () { render(); scheduleSave(getter); });
    });

    /* Export LaTeX-style PDF */
    var expBtn = document.getElementById('lxExportBtn');
    if (expBtn) expBtn.addEventListener('click', function () {
      saveNow(getter).then(function () {
        var node = document.createElement('div');
        node.style.cssText = 'background:#fff;padding:24px;font-family:Georgia,serif;';
        node.innerHTML = document.getElementById('lxRender').innerHTML;
        document.body.appendChild(node);
        exportPdf(node, (state.doc && state.doc.title) || 'thesis', {
          filename: ((state.doc && state.doc.title) || 'thesis') + '-latex-style.pdf'
        });
        setTimeout(function () { node.remove(); }, 1500);
      });
    });

    renderSections(); render();
    return getter;
  }

  /* ---------------- MARKDOWN EDITOR ---------------- */
  function initMarkdown(doc) {
    var ta = document.getElementById('mdInput');
    var pv = document.getElementById('mdPreview');
    if (!ta || !pv) return null;
    ta.value = (doc && doc.content) || '# Welcome to Markdown\n\nType **Markdown** on the left — see the *live preview* here.\n\n- Supports lists\n- **Bold**, *italic*, `code`\n- [Links](https://example.com)\n';

    function render() {
      if (window.marked) {
        try { pv.innerHTML = marked.parse(ta.value); } catch (e) { pv.textContent = ta.value; }
      } else pv.textContent = ta.value;
    }
    function getter() { return ta.value; }

    function wrap(before, after) {
      var s = ta.selectionStart, e = ta.selectionEnd;
      var v = ta.value, sel = v.slice(s, e) || 'text';
      ta.value = v.slice(0, s) + before + sel + after + v.slice(e);
      ta.focus();
      ta.selectionStart = s + before.length;
      ta.selectionEnd = s + before.length + sel.length;
      render(); scheduleSave(getter);
    }
    var mdBar = document.getElementById('mdBar');
    if (mdBar) mdBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-md]');
      if (!b) return;
      var k = b.getAttribute('data-md');
      var map = { bold: ['**', '**'], italic: ['*', '*'], h1: ['# ', ''], h2: ['## ', ''], h3: ['### ', ''], ul: ['- ', ''], ol: ['1. ', ''], quote: ['> ', ''], code: ['`', '`'], link: ['[', '](https://)'] };
      if (map[k]) wrap(map[k][0], map[k][1]);
    });
    ta.addEventListener('input', function () { render(); scheduleSave(getter); });
    render();
    return getter;
  }

  /* ---------------- NOTES EDITOR (Notion-like) ---------------- */
  function initNotes(doc) {
    var c = (doc && doc.content) || { blocks: [{ t: 'h1', v: 'My Notes' }, { t: 'p', v: 'Click below to add blocks. Use the + buttons.' }] };
    if (!c.blocks) c.blocks = [];
    var surface = document.getElementById('noteSurface');
    if (!surface) return null;
    function getter() { return JSON.parse(JSON.stringify(c)); }

    var TYPES = { h1: 'Title', h2: 'Heading', p: 'Text', todo: 'To-do', bullet: 'Bullet', quote: 'Quote', divider: 'Divider' };

    function render() {
      surface.innerHTML = c.blocks.map(function (b, i) {
        var inner;
        if (b.t === 'divider') inner = '<div class="text-center w-100 text-muted">— — —</div>';
        else if (b.t === 'todo') inner = '<input type="checkbox" class="form-check-input mt-2 me-2" data-todo="' + i + '"' + (b.done ? ' checked' : '') + '><div class="nb-text" contenteditable="true" data-edit="' + i + '">' + SN.esc(b.v) + '</div>';
        else {
          var cls = b.t === 'h1' ? 'nb-title' : b.t === 'h2' ? 'nb-h' : b.t === 'quote' ? 'nb-quote' : '';
          inner = '<div class="nb-text ' + cls + '" contenteditable="true" data-edit="' + i + '">' + SN.esc(b.v) + '</div>';
        }
        return '<div class="note-block ' + (b.done ? 'done' : '') + '" draggable="true" data-idx="' + i + '">' +
          '<span class="nb-handle"><i class="bi bi-grip-vertical"></i></span>' + inner +
          '<button class="nb-del" data-del="' + i + '"><i class="bi bi-x"></i></button></div>';
      }).join('') +
        '<div class="d-flex gap-2 flex-wrap mt-3" id="noteAddBar">' +
        Object.keys(TYPES).map(function (k) { return '<button class="btn btn-sm btn-soft" data-addblock="' + k + '"><i class="bi bi-plus-lg"></i>' + TYPES[k] + '</button>'; }).join('') +
        '</div>';
    }

    surface.addEventListener('input', function (e) {
      var i = e.target.getAttribute && e.target.getAttribute('data-edit');
      if (i === null || i === undefined) return;
      c.blocks[+i].v = e.target.innerText;
      scheduleSave(getter);
    });
    surface.addEventListener('change', function (e) {
      var i = e.target.getAttribute && e.target.getAttribute('data-todo');
      if (i === null || i === undefined) return;
      c.blocks[+i].done = e.target.checked;
      render(); scheduleSave(getter);
    });
    surface.addEventListener('click', function (e) {
      var add = e.target.closest('[data-addblock]');
      var del = e.target.closest('[data-del]');
      if (add) {
        var t = add.getAttribute('data-addblock');
        c.blocks.push({ t: t, v: t === 'divider' ? '' : (t === 'todo' ? 'New task' : t === 'h1' ? 'New title' : t === 'h2' ? 'New heading' : 'Type here…') });
        render(); scheduleSave(getter);
      }
      if (del) {
        c.blocks.splice(+del.getAttribute('data-del'), 1);
        render(); scheduleSave(getter);
      }
    });
    /* Drag reorder */
    var dragIdx = null;
    surface.addEventListener('dragstart', function (e) {
      var b = e.target.closest('.note-block');
      if (b) { dragIdx = +b.getAttribute('data-idx'); e.dataTransfer.effectAllowed = 'move'; }
    });
    surface.addEventListener('dragover', function (e) {
      var b = e.target.closest('.note-block');
      if (b && dragIdx !== null) { e.preventDefault(); b.classList.add('dragover'); }
    });
    surface.addEventListener('dragleave', function (e) {
      var b = e.target.closest('.note-block');
      if (b) b.classList.remove('dragover');
    });
    surface.addEventListener('drop', function (e) {
      var b = e.target.closest('.note-block');
      if (b && dragIdx !== null) {
        e.preventDefault();
        var to = +b.getAttribute('data-idx');
        var moved = c.blocks.splice(dragIdx, 1)[0];
        c.blocks.splice(to, 0, moved);
        dragIdx = null;
        render(); scheduleSave(getter);
      }
    });

    render();
    return getter;
  }

  /* ---------------- FORM BUILDER ---------------- */
  function initForm(doc) {
    var c = (doc && doc.content) || { title: 'My Form', fields: [{ type: 'text', label: 'Full name', required: true, options: [] }] };
    if (!c.fields) c.fields = [];
    var host = document.getElementById('fbFields');
    var prev = document.getElementById('fbPreview');
    if (!host) return null;
    function getter() { return JSON.parse(JSON.stringify(c)); }
    var TYPE_LABEL = { text: 'Short text', textarea: 'Paragraph', number: 'Number', date: 'Date', email: 'Email', select: 'Dropdown', checkbox: 'Checkbox', radio: 'Multiple choice' };

    function render() {
      host.innerHTML = c.fields.map(function (f, i) {
        var opts = (f.options && f.options.length) ?
          '<input class="form-control form-control-sm mt-2" data-fopts="' + i + '" value="' + SN.esc(f.options.join(', ')) + '" placeholder="Options, comma separated">' : '';
        return '<div class="fb-field">' +
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
            '<span class="fb-tag">' + TYPE_LABEL[f.type] + '</span>' +
            '<div class="d-flex">' +
              '<button class="tbtn" data-fup="' + i + '"><i class="bi bi-arrow-up"></i></button>' +
              '<button class="tbtn" data-fdown="' + i + '"><i class="bi bi-arrow-down"></i></button>' +
              '<button class="tbtn" data-fdel="' + i + '"><i class="bi bi-trash3" style="color:#ef4444"></i></button>' +
            '</div>' +
          '</div>' +
          '<input class="form-control form-control-sm mb-2" data-flabel="' + i + '" value="' + SN.esc(f.label) + '" placeholder="Field label">' +
          '<div class="form-check"><input class="form-check-input" type="checkbox" data-freq="' + i + '"' + (f.required ? ' checked' : '') + ' id="freq' + i + '"><label class="form-check-label small" for="freq' + i + '">Required</label></div>' +
          opts + '</div>';
      }).join('');
      renderPreview();
    }
    function renderPreview() {
      if (!prev) return;
      prev.innerHTML = '<div class="doc-canvas p-3"><h5 class="fw-bold mb-3">' + SN.esc(c.title) + '</h5>' +
        c.fields.map(function (f, i) {
          var req = f.required ? ' <span class="text-danger">*</span>' : '';
          var ctl = '';
          if (f.type === 'textarea') ctl = '<textarea class="form-control" rows="3"></textarea>';
          else if (f.type === 'select') ctl = '<select class="form-select"><option value=""></option>' + (f.options || []).map(function (o) { return '<option>' + SN.esc(o) + '</option>'; }).join('') + '</select>';
          else if (f.type === 'checkbox') ctl = '<div>' + (f.options || ['Option 1']).map(function (o) { return '<label class="d-block mb-1"><input type="checkbox"> ' + SN.esc(o) + '</label>'; }).join('') + '</div>';
          else if (f.type === 'radio') ctl = '<div>' + (f.options || ['Option 1']).map(function (o) { return '<label class="d-block mb-1"><input type="radio" name="fpr' + i + '"> ' + SN.esc(o) + '</label>'; }).join('') + '</div>';
          else ctl = '<input type="' + f.type + '" class="form-control" placeholder="' + SN.esc(f.label) + '">';
          return '<div class="mb-3"><label class="form-label fw-semibold small">' + SN.esc(f.label) + req + '</label>' + ctl + '</div>';
        }).join('') +
        '<button class="btn btn-gradient w-100" type="button"><i class="bi bi-send"></i> Submit</button></div>';
    }

    var palette = document.getElementById('fbPalette');
    if (palette) palette.addEventListener('click', function (e) {
      var b = e.target.closest('[data-addfield]');
      if (!b) return;
      c.fields.push({ type: b.getAttribute('data-addfield'), label: 'New ' + TYPE_LABEL[b.getAttribute('data-addfield')], required: false, options: [] });
      render(); scheduleSave(getter);
    });
    host.addEventListener('input', function (e) {
      var l = e.target.getAttribute('data-flabel'), o = e.target.getAttribute('data-fopts');
      if (l !== null) c.fields[+l].label = e.target.value;
      if (o !== null) c.fields[+o].options = e.target.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      renderPreview(); scheduleSave(getter);
    });
    host.addEventListener('change', function (e) {
      var r = e.target.getAttribute('data-freq');
      if (r !== null) { c.fields[+r].required = e.target.checked; renderPreview(); scheduleSave(getter); }
    });
    host.addEventListener('click', function (e) {
      var del = e.target.closest('[data-fdel]'), up = e.target.closest('[data-fup]'), dn = e.target.closest('[data-fdown]');
      if (del) { c.fields.splice(+del.getAttribute('data-fdel'), 1); render(); scheduleSave(getter); }
      if (up) { var i = +up.getAttribute('data-fup'); if (i > 0) { var t = c.fields[i - 1]; c.fields[i - 1] = c.fields[i]; c.fields[i] = t; render(); scheduleSave(getter); } }
      if (dn) { var j = +dn.getAttribute('data-fdown'); if (j < c.fields.length - 1) { var t2 = c.fields[j + 1]; c.fields[j + 1] = c.fields[j]; c.fields[j] = t2; render(); scheduleSave(getter); } }
    });
    var dl = document.getElementById('fbDownload');
    if (dl) dl.addEventListener('click', function () {
      saveNow(getter).then(function () {
        var blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
        download(URL.createObjectURL(blob), (state.doc && state.doc.title || 'form') + '.json');
      });
    });
    /* Form title input */
    var fbTitle = document.getElementById('fbTitleInput');
    if (fbTitle) {
      fbTitle.value = c.title || '';
      fbTitle.addEventListener('input', function () {
        c.title = fbTitle.value;
        renderPreview(); scheduleSave(getter);
      });
    }
    render();
    return getter;
  }

  /* ---------------- WHITEBOARD / MINDMAP ---------------- */
  function wbStageEvents(stage, c, save) {
    var mode = 'move', linkFrom = null;
    function setMode(m) {
      mode = m;
      stage.querySelectorAll('[data-wbmode]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-wbmode') === m);
      });
    }
    stage.addEventListener('pointerdown', function (e) {
      if (mode !== 'draw') return;
      if (e.target !== stage && !e.target.classList.contains('wb-lines')) return;
      var r = stage.getBoundingClientRect();
      var stroke = { pts: [[e.clientX - r.left, e.clientY - r.top]], color: (document.getElementById('wbColor') || {}).value || '#2563EB' };
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      path.setAttribute('fill', 'none'); path.setAttribute('stroke', stroke.color);
      path.setAttribute('stroke-width', '3'); path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('points', stroke.pts.map(function (p) { return p.join(','); }).join(' '));
      stage.querySelector('.wb-lines').appendChild(path);
      stage.setPointerCapture(e.pointerId);
      function mv(ev) {
        stroke.pts.push([ev.clientX - r.left, ev.clientY - r.top]);
        path.setAttribute('points', stroke.pts.map(function (p) { return p.join(','); }).join(' '));
      }
      function up() {
        stage.removeEventListener('pointermove', mv);
        stage.removeEventListener('pointerup', up);
        if (!c.strokes) c.strokes = [];
        c.strokes.push(stroke); save();
      }
      stage.addEventListener('pointermove', mv);
      stage.addEventListener('pointerup', up);
    });
    return {
      setMode: setMode,
      getMode: function () { return mode; },
      getLinkFrom: function () { return linkFrom; },
      setLinkFrom: function (v) { linkFrom = v; }
    };
  }

  function initWhiteboard(doc) {
    var c = (doc && doc.content) || { nodes: [{ id: 'n1', x: 60, y: 60, text: 'Main Idea', root: true }], links: [], strokes: [] };
    if (!c.nodes) c.nodes = []; if (!c.links) c.links = []; if (!c.strokes) c.strokes = [];
    var stage = document.getElementById('wbStage');
    if (!stage) return null;
    function getter() { return JSON.parse(JSON.stringify(c)); }
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'wb-lines');
    stage.appendChild(svg);

    function nodeById(id) { for (var i = 0; i < c.nodes.length; i++) if (c.nodes[i].id === id) return c.nodes[i]; return null; }
    function renderLines() {
      svg.innerHTML = c.links.map(function (l) {
        var a = nodeById(l.a), b = nodeById(l.b);
        if (!a || !b) return '';
        return '<line x1="' + (a.x + 60) + '" y1="' + (a.y + 22) + '" x2="' + (b.x + 60) + '" y2="' + (b.y + 22) + '" stroke="#7C3AED" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>';
      }).join('') + (c.strokes || []).map(function (s) {
        return '<polyline fill="none" stroke="' + (s.color || '#2563EB') + '" stroke-width="3" stroke-linecap="round" points="' +
          s.pts.map(function (p) { return p.join(','); }).join(' ') + '"/>';
      }).join('');
    }

    var ctl = wbStageEvents(stage, c, function () { scheduleSave(getter); });

    function renderNodes() {
      stage.querySelectorAll('.wb-node').forEach(function (n) { n.remove(); });
      c.nodes.forEach(function (n) {
        var el = document.createElement('div');
        el.className = 'wb-node' + (n.root ? ' root' : '');
        el.style.left = n.x + 'px'; el.style.top = n.y + 'px';
        el.textContent = n.text;
        var del = document.createElement('button');
        del.className = 'wb-del'; del.innerHTML = '<i class="bi bi-x"></i>';
        del.addEventListener('click', function (e) {
          e.stopPropagation();
          c.nodes = c.nodes.filter(function (x) { return x.id !== n.id; });
          c.links = c.links.filter(function (l) { return l.a !== n.id && l.b !== n.id; });
          renderNodes(); scheduleSave(getter);
        });
        el.appendChild(del);
        el.addEventListener('pointerdown', function (e) {
          if (e.target === del) return;
          e.stopPropagation();
          if (ctl.getMode() === 'connect') {
            var lf = ctl.getLinkFrom();
            if (!lf) ctl.setLinkFrom(n.id);
            else if (lf !== n.id) {
              c.links.push({ a: lf, b: n.id });
              ctl.setLinkFrom(null); renderLines(); scheduleSave(getter);
            }
            return;
          }
          if (ctl.getMode() !== 'move') return;
          var sx = e.clientX - n.x, sy = e.clientY - n.y;
          el.setPointerCapture(e.pointerId);
          function mv(ev) { n.x = Math.max(0, ev.clientX - sx); n.y = Math.max(0, ev.clientY - sy); el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; renderLines(); }
          function up() { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); scheduleSave(getter); }
          el.addEventListener('pointermove', mv);
          el.addEventListener('pointerup', up);
        });
        el.addEventListener('dblclick', function () {
          var t = prompt('Node text:', n.text);
          if (t !== null) { n.text = t; renderNodes(); scheduleSave(getter); }
        });
        stage.appendChild(el);
      });
      renderLines();
    }

    var tools = document.getElementById('wbTools');
    if (tools) tools.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var m = b.getAttribute('data-wbmode');
      if (m) { ctl.setMode(m); return; }
      var act = b.getAttribute('data-wbact');
      if (act === 'add') {
        var t = prompt('Node text:', 'New idea');
        if (t) {
          c.nodes.push({ id: SN.uid('n'), x: 40 + Math.random() * 220, y: 40 + Math.random() * 200, text: t });
          renderNodes(); scheduleSave(getter);
        }
      }
      if (act === 'clearStrokes') { c.strokes = []; renderLines(); scheduleSave(getter); }
      if (act === 'clearAll' && confirm('Clear the whole whiteboard?')) {
        c.nodes = []; c.links = []; c.strokes = [];
        renderNodes(); renderLines(); scheduleSave(getter);
      }
    });
    var pngBtn = document.getElementById('wbPng');
    if (pngBtn) pngBtn.addEventListener('click', function () {
      var cv = document.createElement('canvas');
      cv.width = stage.clientWidth; cv.height = stage.clientHeight;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      (c.links || []).forEach(function (l) {
        var a = nodeById(l.a), b = nodeById(l.b); if (!a || !b) return;
        ctx.strokeStyle = 'rgba(124,58,237,.6)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(a.x + 60, a.y + 22); ctx.lineTo(b.x + 60, b.y + 22); ctx.stroke();
      });
      (c.strokes || []).forEach(function (s) {
        ctx.strokeStyle = s.color || '#2563EB'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        s.pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
        ctx.stroke();
      });
      c.nodes.forEach(function (n) {
        var w = Math.max(120, Math.min(240, String(n.text).length * 9 + 40)), h = 44;
        ctx.fillStyle = n.root ? '#7C3AED' : '#ffffff';
        ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 2;
        ctx.fillRect(n.x, n.y, w, h); ctx.strokeRect(n.x, n.y, w, h);
        ctx.fillStyle = n.root ? '#ffffff' : '#0f172a';
        ctx.font = '600 14px Inter, Arial';
        ctx.fillText(String(n.text).slice(0, 30), n.x + 12, n.y + 27);
      });
      download(cv.toDataURL('image/png'), (state.doc && state.doc.title || 'whiteboard') + '.png');
    });

    renderNodes();
    return getter;
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    loadDoc().then(function (doc) {
      var type = state.type;
      document.title = TYPE_NAMES[type] + ' — Stratenet Docs';
      wireMobileTabs();

      var getter = null;
      if (type === 'document') getter = initDocument(doc);
      else if (type === 'latex') getter = initLatex(doc);
      else if (type === 'markdown') getter = initMarkdown(doc);
      else if (type === 'notes') getter = initNotes(doc);
      else if (type === 'form') getter = initForm(doc);
      else if (type === 'whiteboard') getter = initWhiteboard(doc);
      else if (SN.editorExtras && typeof SN.editorExtras[type] === 'function') {
        getter = SN.editorExtras[type](doc, state, {
          scheduleSave: scheduleSave, saveNow: saveNow, badge: badge,
          exportPdf: exportPdf, download: download, wireTopbar: wireTopbar
        });
      }

      /* Title default per type when creating fresh docs */
      if (!state.doc) {
        var defaults = { document: 'Untitled Document', latex: 'Untitled Paper', markdown: 'Untitled Note', notes: 'Untitled Notes', form: 'Untitled Form', whiteboard: 'Untitled Whiteboard', code: 'Untitled Code', sheet: 'Untitled Sheet', presentation: 'Untitled Presentation', pdf: 'Untitled PDF', image: 'Untitled Image', cv: 'Untitled CV' };
        var ti = document.getElementById('titleInput');
        if (ti && ti.value === 'Untitled Document' && defaults[type]) ti.value = defaults[type];
      }

      state.ready = true;
      wireTopbar(getter || function () { return null; });
      SN.initChrome();
    }).catch(function () {
      SN.toast('Could not load this document.', 'danger');
    });
  }

  document.addEventListener('DOMContentLoaded', boot);

  /* Public API used by the heavier editors in their own pages */
  return {
    state: state,
    badge: badge,
    scheduleSave: scheduleSave,
    saveNow: saveNow,
    wireTopbar: wireTopbar,
    exportPdf: exportPdf,
    download: download,
    typeNames: TYPE_NAMES,
    registerExtras: function (obj) { SN.editorExtras = Object.assign(SN.editorExtras || {}, obj); },
    ready: function (fn) { return loadDoc().then(fn); }
  };
})();
/*END-EDITOR*/