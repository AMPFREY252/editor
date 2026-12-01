/* =========================================================
   STRATENET DOCS — paywall.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   Payment gate: Creating & Editing are FREE — DOWNLOADS are locked
   until the user pays (UGX 5,000 per file / UGX 15,000 PRO monthly)
   or redeems an activation code, or the admin approves a payment.
   - localStorage keys: stratenet_payments, stratenet_users,
     stratenet_codes, stratenet_settings, stratenet_activity
   - Injects: paywall modal, 2-step payment modal, announcement banner
   - Gates every download/export button on every page.
   Add data-paywall="off" on <body> to disable (admin.html).
   ========================================================= */

window.SN = window.SN || {};

SN.pay = (function () {
  'use strict';

  var ADMIN_WA = '256773252005';
  var ADMIN_TEL = '0773252005';
  var ADMIN_NAMES = 'STRATENET COMPUTING';

  /* ---------- raw localStorage (exact keys, no sn_ prefix) ---------- */
  function rawGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function rawSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* quota */ } }

  /* ---------- settings (admin.html controls these) ---------- */
  var DEFAULTS = { downloadPrice: 5000, proPrice: 15000, freeDownloads: false, aiEnabled: true, scanEnabled: true, announcement: '' };
  function settings() { return Object.assign({}, DEFAULTS, rawGet('stratenet_settings', {})); }
  function saveSettings(patch) { var s = settings(); Object.assign(s, patch || {}); rawSet('stratenet_settings', s); return s; }

  /* ---------- activity log ---------- */
  function activity() { return rawGet('stratenet_activity', []); }
  function log(text, kind) {
    var a = activity();
    a.unshift({ id: SN.uid('a'), text: text, kind: kind || 'info', time: Date.now() });
    rawSet('stratenet_activity', a.slice(0, 300));
  }

  /* ---------- users ---------- */
  function normPhone(p) {
    var d = String(p || '').replace(/[^0-9]/g, '');
    if (d.charAt(0) === '0') d = '256' + d.slice(1);
    return d;
  }
  function users() { return rawGet('stratenet_users', []); }
  function saveUsers(list) { rawSet('stratenet_users', list); }
  function ensureUser(name, phone) {
    var list = users(), n = normPhone(phone), u = null, i;
    for (i = 0; i < list.length; i++) if (normPhone(list[i].phone) === n) { u = list[i]; break; }
    if (!u) {
      u = { id: SN.uid('u'), name: String(name || '').trim() || 'Stratenet user', phone: String(phone || '').trim(),
            status: 'free', credits: 0, docs: 0, joined: Date.now(), lastSeen: Date.now() };
      list.push(u);
      log('New user registered: ' + u.name + ' (' + u.phone + ')', 'user');
    } else if (name && String(name).trim()) { u.name = String(name).trim(); }
    u.lastSeen = Date.now();
    saveUsers(list);
    rawSet('stratenet_current_user', u.id);
    return u;
  }
  function currentUser() {
    var id = rawGet('stratenet_current_user', null), list = users(), i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function updateUser(id, patch) {
    var list = users(), i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) { Object.assign(list[i], patch); saveUsers(list); return list[i]; }
    return null;
  }
  function trackDoc() {
    var u = currentUser();
    if (u) updateUser(u.id, { docs: (u.docs || 0) + 1 });
  }

  /* ---------- payments ---------- */
  function payments() { return rawGet('stratenet_payments', []); }
  function addPayment(p) {
    var list = payments();
    p.id = p.id || SN.uid('p');
    p.status = p.status || 'pending';
    p.date = p.date || Date.now();
    list.unshift(p);
    rawSet('stratenet_payments', list);
    log('Payment request from ' + p.name + ' — UGX ' + p.amount + ' (' + p.plan + ') for "' + p.doc + '"', 'payment');
    return p;
  }
  function setPaymentStatus(id, status) {
    var list = payments(), i, p = null;
    for (i = 0; i < list.length; i++) if (list[i].id === id) { list[i].status = status; p = list[i]; }
    rawSet('stratenet_payments', list);
    return p;
  }
  function pendingForMe() {
    var u = currentUser();
    if (!u) return false;
    var n = normPhone(u.phone);
    return payments().some(function (p) { return p.status === 'pending' && normPhone(p.phone) === n; });
  }

  /* ---------- activation codes ---------- */
  function codes() { return rawGet('stratenet_codes', []); }
  function generateCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '', i;
    for (i = 0; i < 4; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    var code = 'STRATE-PRO-' + s;
    var list = codes();
    list.unshift({ code: code, createdAt: Date.now(), status: 'unused', usedBy: '', usedAt: null });
    rawSet('stratenet_codes', list);
    log('Activation code generated: ' + code, 'code');
    return code;
  }
  function redeemCode(code, name, phone) {
    var c = String(code || '').trim().toUpperCase(), list = codes(), i;
    for (i = 0; i < list.length; i++) {
      if (String(list[i].code).toUpperCase() === c) {
        if (list[i].status === 'used') return { ok: false, msg: 'That code has already been used.' };
        var u = currentUser() || ensureUser(name, phone);
        if (!u) return { ok: false, msg: 'Enter your name and phone together with the code.' };
        list[i].status = 'used';
        list[i].usedBy = u.name + ' (' + u.phone + ')';
        list[i].usedAt = Date.now();
        rawSet('stratenet_codes', list);
        updateUser(u.id, { status: 'pro' });
        log('Activation code redeemed by ' + u.name + ': ' + c, 'code');
        return { ok: true, msg: 'PRO unlocked! Enjoy unlimited downloads.' };
      }
    }
    return { ok: false, msg: 'Invalid code. Ask the admin (0773252005) for a valid STRATE-PRO-XXXX code.' };
  }


  /* ---------- access control ---------- */
  function isAdmin() {
    try { return sessionStorage.getItem('stratenet_admin') === '1'; } catch (e) { return false; }
  }
  function canDownload() {
    if (isAdmin()) return { ok: true, reason: 'admin' };
    var u = currentUser();
    if (u && u.status === 'blocked') return { ok: false, reason: 'blocked' };
    if (u && u.status === 'pro') return { ok: true, reason: 'pro' };
    if (u && (u.credits | 0) > 0) return { ok: true, reason: 'credit' };
    if (settings().freeDownloads) return { ok: true, reason: 'free' };
    return { ok: false, reason: 'locked' };
  }
  function consume() {
    var c = canDownload();
    if (!c.ok || c.reason !== 'credit') return;
    var u = currentUser();
    if (u) {
      updateUser(u.id, { credits: Math.max(0, (u.credits | 0) - 1) });
      SN.toast('Download credit used — ' + Math.max(0, ((currentUser() || {}).credits | 0)) + ' left');
    }
  }
  function fmtUGX(n) { return 'UGX ' + Number(n || 0).toLocaleString(); }

  /* ---------- the gate ---------- */
  function gate(docName, fn) {
    var c = canDownload();
    if (!c.ok) { openPaywall(typeof docName === 'function' ? docName() : docName, c.reason); return false; }
    if (typeof fn === 'function') fn();
    return true;
  }

  function docNameFor(el) {
    var t = document.getElementById('titleInput');
    var name = (t && t.value.trim()) || '';
    if (el && el.hasAttribute && el.hasAttribute('data-dl-id')) {
      var card = el.closest('.doc-card');
      var dt = card && card.querySelector('.doc-title');
      if (dt) name = dt.textContent.trim();
    }
    if (el && el.id === 'scanSavePdfBtn') name = 'Scanned document (PDF)';
    if (el && /^(exportZipBtn|navZipBtn|impZipBtn|pfZipBtn)$/.test(el.id || '')) name = 'All documents (ZIP)';
    if (el && el.id === 'pfBackupBtn') name = 'Full backup (.json)';
    return name || 'Untitled document';
  }

  function allowed(el) {
    var c = canDownload();
    if (!c.ok) { openPaywall(docNameFor(el), c.reason); return false; }
    consume();
    /* The wrapped export functions re-check access; for credit users the
       credit was just consumed above, so give this click a short pass. */
    _justPassed = true;
    setTimeout(function () { _justPassed = false; }, 500);
    return true;
  }
  var _justPassed = false;

  /* Every download / export button in the whole app */
  var DL_SELECTOR = '#exportBtn,#mdDownload,#cvPrintBtn,#imgSaveBtn,#csvBtn,#wbPng,#fbDownload,' +
    '#presPdfBtn,#lxExportBtn,#pdfExportBtn,#exportZipBtn,#navZipBtn,#impZipBtn,#pfZipBtn,#pfBackupBtn,' +
    '#scanSavePdfBtn,[data-dl-id]';

  function wireInterceptor() {
    /* capture phase = runs BEFORE the page's own handlers */
    document.addEventListener('click', function (e) {
      if (e.button && e.button !== 0) return;
      var el = e.target.closest(DL_SELECTOR);
      if (!el || el.disabled) return;
      if (allowed(el)) return;                 /* unlocked -> let the page handler run */
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  /* Second safety net: wrap the shared download functions so even
     programmatic exports (and any button we missed) are gated. */
  function docTitleNow() {
    var t = document.getElementById('titleInput');
    return (t && t.value.trim()) || 'Untitled document';
  }
  function gateBlocked(fnName) {
    if (_justPassed) return false;   /* interceptor already approved this click */
    var c = canDownload();
    if (!c.ok) { openPaywall(fnName === 'zipAll' ? 'All documents (ZIP)' : (fnName === 'backupJson' ? 'Full backup (.json)' : docTitleNow()), c.reason); return true; }
    return false;
  }
  function wrapExports() {
    if (typeof SN.download === 'function' && !SN.download.__gated) {
      var od = SN.download;
      var gd = function (dataUrl, filename) { if (gateBlocked('download')) return; return od(dataUrl, filename); };
      gd.__gated = true;
      SN.download = gd;
      if (SN.editor) SN.editor.download = gd;
    }
    if (SN.editor && typeof SN.editor.exportPdf === 'function' && !SN.editor.exportPdf.__gated) {
      var op = SN.editor.exportPdf;
      var gp = function (node, filename, opts) { if (gateBlocked('exportPdf')) return; return op(node, filename, opts); };
      gp.__gated = true;
      SN.editor.exportPdf = gp;
      if (typeof SN.exportPdf === 'function') SN.exportPdf = gp;
    }
    if (SN.export) {
      ['downloadDoc', 'zipAll', 'saveBlob', 'backupJson'].forEach(function (fn) {
        var orig = SN.export[fn];
        if (typeof orig !== 'function' || orig.__gated) return;
        var g = function () { if (gateBlocked(fn)) return; return orig.apply(this, arguments); };
        g.__gated = true;
        SN.export[fn] = g;
      });
    }
  }

  /* Third safety net: the heavy editors (image, sheet, presentation, pdf, cv)
     receive their own "kit" object with download/exportPdf helpers. Wrap
     registerExtras so every kit those editors get is gated too. Runs at
     parse time — BEFORE the editor pages' inline scripts register. */
  function wrapRegisterExtras() {
    if (!SN.editor || typeof SN.editor.registerExtras !== 'function' || SN.editor.registerExtras.__gated) return;
    function gateKit(kit) {
      if (!kit) return;
      if (typeof kit.download === 'function' && !kit.download.__gated) {
        var od = kit.download;
        var gd = function (dataUrl, filename) { if (gateBlocked('download')) return; return od(dataUrl, filename); };
        gd.__gated = true;
        kit.download = gd;
      }
      if (typeof kit.exportPdf === 'function' && !kit.exportPdf.__gated) {
        var op = kit.exportPdf;
        var gp = function (node, filename, opts) { if (gateBlocked('exportPdf')) return; return op(node, filename, opts); };
        gp.__gated = true;
        kit.exportPdf = gp;
      }
    }
    var origReg = SN.editor.registerExtras;
    var wrapped = function (obj) {
      var keys = obj ? Object.keys(obj) : [];
      keys.forEach(function (type) {
        var runner = obj[type];
        if (typeof runner !== 'function' || runner.__gated) return;
        var g = function (doc, state, kit) { gateKit(kit); return runner(doc, state, kit); };
        g.__gated = true;
        obj[type] = g;
      });
      return origReg.call(this, obj);
    };
    wrapped.__gated = true;
    SN.editor.registerExtras = wrapped;
  }
  wrapRegisterExtras();   /* must run at parse time, before editor inline scripts */

  /* =====================  MODALS  ===================== */
  function ensureModals() {
    if (document.getElementById('snPaywallModal')) return;
    var host = document.createElement('div');
    var h = '';

    /* ---- Paywall modal ---- */
    h += '<div class="modal fade" id="snPaywallModal" tabindex="-1" aria-hidden="true">';
    h += '<div class="modal-dialog modal-dialog-centered"><div class="modal-content sn-pay-modal">';
    h += '<div class="modal-header sn-pay-head"><h5 class="modal-title"><i class="bi bi-lock-fill me-2"></i>Download Locked</h5>';
    h += '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>';
    h += '<div class="modal-body">';
    h += '<p class="sn-pay-doc"><i class="bi bi-file-earmark me-1"></i> <span id="snPwDoc">Document</span></p>';
    h += '<p class="sn-pay-lead">Creating and editing is <b>FREE</b>. To download this file, choose an option:</p>';
    h += '<div class="sn-pay-opt" role="button" id="snPwPayDl" tabindex="0">';
    h += '<span class="sn-pay-ico"><i class="bi bi-file-earmark-arrow-down"></i></span>';
    h += '<span class="flex-grow-1"><b>Pay Per Download</b><small id="snPwDlPrice">UGX 5,000 — this file only</small></span><i class="bi bi-chevron-right"></i></div>';
    h += '<div class="sn-pay-opt sn-pay-opt-pro" role="button" id="snPwPayPro" tabindex="0">';
    h += '<span class="sn-pay-ico gold"><i class="bi bi-star-fill"></i></span>';
    h += '<span class="flex-grow-1"><b>Upgrade PRO — Unlimited</b><small id="snPwProPrice">UGX 15,000 / month — all downloads</small></span><i class="bi bi-chevron-right"></i></div>';
    h += '<div class="sn-pay-pending d-none" id="snPwPending"><i class="bi bi-hourglass-split"></i> You have a payment <b>awaiting admin approval</b>. Your document stays locked until the admin approves it.</div>';
    h += '<hr class="my-3">';
    h += '<label class="form-label fw-bold small mb-1"><i class="bi bi-key me-1"></i>Have an activation code? Unlock instantly</label>';
    h += '<div class="input-group mb-2"><input type="text" id="snPwCode" class="form-control text-uppercase" placeholder="STRATE-PRO-XXXX">';
    h += '<button class="btn btn-gradient" id="snPwRedeem" type="button">Unlock</button></div>';
    h += '<div class="row g-2" id="snPwCodeWho">';
    h += '<div class="col-6"><input type="text" id="snPwCodeName" class="form-control form-control-sm" placeholder="Your full name"></div>';
    h += '<div class="col-6"><input type="tel" id="snPwCodePhone" class="form-control form-control-sm" placeholder="Phone e.g. 077…"></div></div>';
    h += '<div class="text-danger small mt-2 d-none" id="snPwErr"></div>';
    h += '<button type="button" class="btn btn-soft w-100 mt-3" data-bs-dismiss="modal">Maybe later</button>';
    h += '</div></div></div></div>';
    host.innerHTML = h;
    document.body.appendChild(host);
    ensurePayModal();
  }

  /* ---- 2-step payment modal ---- */
  function ensurePayModal() {
    if (document.getElementById('snPayModal')) return;
    var host = document.createElement('div');
    var h = '';
    h += '<div class="modal fade" id="snPayModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">';
    h += '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    h += '<div class="modal-header py-3"><h5 class="modal-title" id="snPayTitle"><i class="bi bi-credit-card me-2" style="color:var(--sn-blue)"></i>Step 1 of 2 — Your details</h5>';
    h += '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>';
    h += '<div class="modal-body">';
    /* step 1 — form */
    h += '<div id="snPayStep1">';
    h += '<div class="mb-3"><label class="form-label fw-semibold small">Full Name <span class="text-danger">*</span></label>';
    h += '<input type="text" id="snPayName" class="form-control" placeholder="e.g. John Mukasa" autocomplete="name"></div>';
    h += '<div class="mb-3"><label class="form-label fw-semibold small">Phone Number <span class="text-danger">*</span></label>';
    h += '<input type="tel" id="snPayPhone" class="form-control" placeholder="e.g. 0773 252 005" autocomplete="tel"></div>';
    h += '<div class="mb-3"><label class="form-label fw-semibold small">Document Name</label>';
    h += '<input type="text" id="snPayDoc" class="form-control" readonly></div>';
    h += '<div class="mb-3"><label class="form-label fw-semibold small">Plan</label>';
    h += '<select id="snPayPlan" class="form-select">';
    h += '<option value="download">Per Download — this file only</option>';
    h += '<option value="pro">PRO — Unlimited downloads (monthly)</option></select></div>';
    h += '<button class="btn btn-gradient w-100" id="snPayContinue">Continue <i class="bi bi-arrow-right"></i></button>';
    h += '</div>';
    /* step 2 — deposit details */
    h += '<div id="snPayStep2" class="d-none">';
    h += '<div class="sn-deposit-box">';
    h += '<div class="sn-deposit-row"><span>MTN MoMo / Airtel</span><b class="sn-copy" data-copy="0773252005" role="button" title="Copy number">0773252005 <i class="bi bi-copy"></i></b></div>';
    h += '<div class="sn-deposit-row"><span>Names</span><b>STRATENET COMPUTING</b></div>';
    h += '<div class="sn-deposit-row"><span>Reference</span><b id="snPayRef">—</b></div>';
    h += '<div class="sn-deposit-row"><span>Amount</span><b id="snPayAmount" class="sn-amount">—</b></div>';
    h += '</div>';
    h += '<div class="sn-deposit-note"><i class="bi bi-info-circle"></i> Deposit the exact amount, then press the button below. Your document stays <b>locked</b> until the admin approves your payment.</div>';
    h += '<button class="btn btn-success w-100 mt-2" id="snPaySent"><i class="bi bi-cash-coin me-1"></i> I Have Sent Money</button>';
    h += '<button class="btn btn-soft w-100 mt-2" id="snPayBack"><i class="bi bi-arrow-left"></i> Back</button>';
    h += '</div>';
    /* step 3 — success */
    h += '<div id="snPayStep3" class="d-none text-center">';
    h += '<div class="sn-pay-success"><i class="bi bi-check-circle-fill"></i></div>';
    h += '<h5 class="fw-bold mb-1">Payment submitted!</h5>';
    h += '<p class="text-muted small mb-3">Saved as <b>pending</b>. Your document unlocks as soon as the admin approves it.</p>';
    h += '<a class="btn btn-gradient w-100 mb-2" id="snPayCall" href="tel:0773252005"><i class="bi bi-telephone me-1"></i> Call Admin — 0773252005</a>';
    h += '<a class="btn btn-wa w-100 mb-2" id="snPayWa" target="_blank" rel="noopener"><i class="bi bi-whatsapp me-1"></i> WhatsApp Admin</a>';
    h += '<button class="btn btn-soft w-100" data-bs-dismiss="modal">Done</button>';
    h += '</div>';
    h += '</div></div></div></div>';
    host.innerHTML = h;
    document.body.appendChild(host);
    wirePayFlow();
  }

  /* ---------- paywall modal behaviour ---------- */
  function modal(id) { return bootstrap.Modal.getOrCreateInstance(document.getElementById(id)); }

  function openPaywall(docName, reason) {
    ensureModals();
    var s = settings();
    document.getElementById('snPwDoc').textContent = docName || 'This document';
    document.getElementById('snPwDlPrice').textContent = fmtUGX(s.downloadPrice) + ' — this file only';
    document.getElementById('snPwProPrice').textContent = fmtUGX(s.proPrice) + ' / month — all downloads';
    var pend = document.getElementById('snPwPending');
    if (pendingForMe()) pend.classList.remove('d-none'); else pend.classList.add('d-none');
    var u = currentUser();
    document.getElementById('snPwCodeName').value = u ? u.name : '';
    document.getElementById('snPwCodePhone').value = u ? u.phone : '';
    var err = document.getElementById('snPwErr');
    err.classList.add('d-none');
    if (reason === 'blocked') { err.textContent = 'Your account has been blocked by the admin. Please contact Stratenet (0773252005).'; err.classList.remove('d-none'); }
    modal('snPaywallModal').show();
  }

  function pwError(msg) {
    var err = document.getElementById('snPwErr');
    err.textContent = msg; err.classList.remove('d-none');
  }

  function wirePaywall() {
    var pw = document.getElementById('snPaywallModal');
    if (!pw || pw.__wired) return;
    pw.__wired = true;
    document.getElementById('snPwPayDl').addEventListener('click', function () { startPayFlow('download'); });
    document.getElementById('snPwPayPro').addEventListener('click', function () { startPayFlow('pro'); });
    document.getElementById('snPwRedeem').addEventListener('click', doRedeem);
    document.getElementById('snPwCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') doRedeem(); });
  }

  function doRedeem() {
    var code = document.getElementById('snPwCode').value;
    var name = document.getElementById('snPwCodeName').value.trim();
    var phone = document.getElementById('snPwCodePhone').value.trim();
    if (!currentUser() && (!name || !phone)) { pwError('Enter your name and phone together with the code.'); return; }
    var res = redeemCode(code, name, phone);
    if (res.ok) {
      modal('snPaywallModal').hide();
      SN.toast(res.msg);
      log('Download unlocked via activation code', 'unlock');
    } else pwError(res.msg);
  }

  /* ---------- 2-step payment flow ---------- */
  var payCtx = { plan: 'download', doc: '', name: '', phone: '' };
  function planLabel(p) { return p === 'pro' ? 'PRO' : 'Per Download'; }
  function planAmount(p) { return p === 'pro' ? settings().proPrice : settings().downloadPrice; }

  function startPayFlow(plan) {
    payCtx.plan = plan || 'download';
    payCtx.doc = document.getElementById('snPwDoc').textContent || 'Untitled document';
    var u = currentUser();
    document.getElementById('snPayName').value = u ? u.name : (document.getElementById('snPwCodeName').value || '');
    document.getElementById('snPayPhone').value = u ? u.phone : (document.getElementById('snPwCodePhone').value || '');
    document.getElementById('snPayDoc').value = payCtx.doc;
    document.getElementById('snPayPlan').value = payCtx.plan;
    showPayStep(1);
    modal('snPaywallModal').hide();
    modal('snPayModal').show();
  }

  function showPayStep(n) {
    document.getElementById('snPayStep1').classList.toggle('d-none', n !== 1);
    document.getElementById('snPayStep2').classList.toggle('d-none', n !== 2);
    document.getElementById('snPayStep3').classList.toggle('d-none', n !== 3);
    document.getElementById('snPayTitle').innerHTML = n === 1
      ? '<i class="bi bi-credit-card me-2" style="color:var(--sn-blue)"></i>Step 1 of 2 — Your details'
      : '<i class="bi bi-cash-coin me-2" style="color:var(--sn-green)"></i>Step 2 of 2 — Deposit the money';
  }

  function wirePayFlow() {
    var m = document.getElementById('snPayModal');
    if (!m || m.__wired) return;
    m.__wired = true;

    document.getElementById('snPayPlan').addEventListener('change', function () { payCtx.plan = this.value; });

    document.getElementById('snPayContinue').addEventListener('click', function () {
      var name = document.getElementById('snPayName').value.trim();
      var phone = document.getElementById('snPayPhone').value.trim();
      if (!name) { document.getElementById('snPayName').focus(); SN.toast('Full name is required', 'danger'); return; }
      if (phone.replace(/[^0-9]/g, '').length < 9) { document.getElementById('snPayPhone').focus(); SN.toast('Enter a valid phone number', 'danger'); return; }
      payCtx.name = name;
      payCtx.phone = phone;
      payCtx.plan = document.getElementById('snPayPlan').value;
      ensureUser(name, phone);
      document.getElementById('snPayRef').textContent = name.toUpperCase();
      document.getElementById('snPayAmount').textContent = fmtUGX(planAmount(payCtx.plan));
      showPayStep(2);
    });

    document.getElementById('snPayBack').addEventListener('click', function () { showPayStep(1); });

    document.getElementById('snPaySent').addEventListener('click', function () {
      var amount = planAmount(payCtx.plan);
      addPayment({
        name: payCtx.name, phone: payCtx.phone,
        plan: payCtx.plan, amount: amount,
        doc: payCtx.doc, ref: payCtx.name.toUpperCase(), status: 'pending'
      });
      var waMsg = 'Hi Stratenet, I am ' + payCtx.name + ', I paid UGX ' + Number(amount).toLocaleString() + ' for ' + planLabel(payCtx.plan);
      document.getElementById('snPayWa').href = 'https://wa.me/' + ADMIN_WA + '?text=' + encodeURIComponent(waMsg);
      document.getElementById('snPayCall').href = 'tel:' + ADMIN_TEL;
      showPayStep(3);
      SN.toast('Payment saved — waiting for admin approval');
    });

    /* copy-to-clipboard on deposit details */
    m.addEventListener('click', function (e) {
      var c = e.target.closest('.sn-copy');
      if (!c) return;
      var txt = c.getAttribute('data-copy');
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { SN.toast('Copied ' + txt); });
      else SN.toast(txt);
    });
  }

  /* ---------- announcement banner (admin sets the text) ---------- */
  function injectAnnouncement() {
    var s = settings();
    if (!s.announcement) return;
    var dismissed = '';
    try { dismissed = sessionStorage.getItem('sn_ann_dismissed') || ''; } catch (e) {}
    if (dismissed === s.announcement) return;
    var bar = document.createElement('div');
    bar.className = 'sn-announce';
    bar.innerHTML = '<i class="bi bi-megaphone-fill"></i><span class="flex-grow-1">' + SN.esc(s.announcement) + '</span>' +
      '<button type="button" aria-label="Dismiss">&times;</button>';
    bar.querySelector('button').addEventListener('click', function () {
      bar.remove();
      try { sessionStorage.setItem('sn_ann_dismissed', s.announcement); } catch (e) {}
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  /* ---------- boot ---------- */
  function init() {
    if (document.body.getAttribute('data-paywall') === 'off') return;   /* admin.html */
    ensureModals();
    wirePaywall();
    wrapExports();
    wireInterceptor();
    injectAnnouncement();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ---------- public API ---------- */
  return {
    settings: settings, saveSettings: saveSettings,
    users: users, ensureUser: ensureUser, currentUser: currentUser, updateUser: updateUser,
    payments: payments, addPayment: addPayment, setPaymentStatus: setPaymentStatus, pendingForMe: pendingForMe,
    codes: codes, generateCode: generateCode, redeemCode: redeemCode,
    activity: activity, log: log,
    canDownload: canDownload, gate: gate, consume: consume,
    openPaywall: openPaywall, trackDoc: trackDoc,
    isAdmin: isAdmin, normPhone: normPhone, fmtUGX: fmtUGX, planLabel: planLabel, planAmount: planAmount
  };
})();
/*END-PAYWALL*/
