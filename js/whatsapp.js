/* =========================================================
   STRATENET DOCS — whatsapp.js
   Stratenetcomputing and Digital Media | "We Build, We Design, We Deliver"
   Tel / WhatsApp: 0773252005  ->  https://wa.me/256773252005
   Injects the floating WhatsApp button + mobile bottom nav on EVERY page,
   wires every [data-wa] element, and provides shared helpers.
   ========================================================= */

window.SN = window.SN || {};

(function () {
  'use strict';

  var WA_NUMBER = '256773252005';
  var WA_DEFAULT = 'Hi Stratenet, I need help with Stratenet Docs';

  /* ---------------- shared micro-helpers ---------------- */
  SN.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>')
      .replace(/"/g, '"').replace(/'/g, '&#39;');
  };
  SN.uid = function (p) {
    return (p || 'd') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };
  SN.fmtDate = function (ts) {
    if (!ts) return '—';
    var d = new Date(ts), now = Date.now(), diff = now - ts;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' min ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' hr ago';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) +
      ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };
  SN.toast = function (msg, kind) {
    var host = document.getElementById('snToastHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'snToastHost';
      host.className = 'sn-toast-host';
      document.body.appendChild(host);
    }
    var t = document.createElement('div');
    t.className = 'sn-toast animate__animated animate__fadeInUp' + (kind ? ' sn-toast-' + kind : '');
    t.innerHTML = '<i class="bi ' + (kind === 'danger' ? 'bi-x-circle-fill' : 'bi-check-circle-fill') + '"></i><span>' + SN.esc(msg) + '</span>';
    host.appendChild(t);
    setTimeout(function () {
      t.classList.remove('animate__fadeInUp');
      t.classList.add('animate__fadeOutDown');
      setTimeout(function () { t.remove(); }, 600);
    }, 2400);
  };

  /* ---------------- WhatsApp core ---------------- */
  SN.waLink = function (msg) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg || WA_DEFAULT);
  };
  SN.waShareDoc = function (title, editorName) {
    var t = title || 'Untitled document';
    var msg = 'Hi Stratenet, sharing my "' + t + '" made with Stratenet Docs' + (editorName ? ' — ' + editorName : '') + '.';
    window.open(SN.waLink(msg), '_blank');
  };
  SN.waHelp = function (topic) {
    window.open(SN.waLink(topic ? 'Hi Stratenet, I need help with ' + topic : WA_DEFAULT), '_blank');
  };

  /* Wire every element carrying data-wa (buttons, icons, links) */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-wa]');
    if (!el) return;
    e.preventDefault();
    SN.waHelp(el.getAttribute('data-wa'));
  });
})();
/* =========================================================
   STRATENET DOCS — whatsapp.js  (part 2: UI chrome injection)
   ========================================================= */

(function () {
  'use strict';
  if (!window.SN || !SN.waLink) return;

  var WA_DEFAULT = 'Hi Stratenet, I need help with Stratenet Docs';

  /* ---------------- Floating WhatsApp button ---------------- */
  function injectFab() {
    if (document.getElementById('snWaFab')) return;
    var fab = document.createElement('a');
    fab.id = 'snWaFab';
    fab.className = 'wa-fab';
    fab.href = SN.waLink(WA_DEFAULT);
    fab.setAttribute('aria-label', 'Chat with Stratenet on WhatsApp');
    fab.setAttribute('data-wa', WA_DEFAULT);
    fab.innerHTML =
      '<span class="wa-fab-ring"></span>' +
      '<svg viewBox="0 0 32 32" width="30" height="30" fill="#fff" aria-hidden="true">' +
      '<path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.6 4.46 1.72 6.4L3.2 28.8l6.56-1.68a12.74 12.74 0 0 0 6.24 1.6h.004c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.8-12.8zm0 23.36h-.004c-1.94 0-3.85-.52-5.52-1.5-.4-.24-.86-.3-1.28-.18l-3.4.88.9-3.3c.12-.44.05-.9-.2-1.28a10.46 10.46 0 0 1-1.62-5.6c0-5.82 4.74-10.56 10.56-10.56s10.56 4.74 10.56 10.56-4.74 10.56-10.56 10.56zm5.8-7.9c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.72.16-.2.32-.82 1.03-1 1.24-.19.21-.37.24-.69.08-.32-.16-1.34-.5-2.55-1.58-.94-.84-1.58-1.88-1.77-2.2-.18-.32-.02-.5.14-.66.15-.14.32-.37.48-.56.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.65 0 1.56 1.14 3.07 1.3 3.28.16.21 2.24 3.42 5.42 4.8.76.32 1.35.52 1.81.67.76.24 1.45.2 2 .13.61-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/></svg>' +
      '<span class="wa-fab-tip">Chat with Stratenet</span>';
    document.body.appendChild(fab);
  }

  /* ---------------- Mobile bottom navigation ---------------- */
  function injectBottomNav() {
    if (document.getElementById('snBottomNav')) return;
    var onDashboard = /(^|\/)(index\.html)?$/.test(location.pathname);
    var nav = document.createElement('nav');
    nav.id = 'snBottomNav';
    nav.className = 'bottom-nav';
    nav.innerHTML =
      '<a href="index.html" class="' + (onDashboard ? 'active' : '') + '"><i class="bi bi-house-door-fill"></i><span>Home</span></a>' +
      '<a href="index.html#new"><i class="bi bi-plus-circle-fill"></i><span>New</span></a>' +
      '<a href="index.html#templates"><i class="bi bi-grid-1x2-fill"></i><span>Templates</span></a>' +
      '<a href="' + SN.waLink(WA_DEFAULT) + '" data-wa="' + WA_DEFAULT + '" class="bn-wa"><i class="bi bi-whatsapp"></i><span>WhatsApp</span></a>' +
      '<a href="index.html#profile"><i class="bi bi-person-fill"></i><span>Profile</span></a>';
    document.body.appendChild(nav);
  }

  /* ---------------- Offline indicator ---------------- */
  function updateNet() {
    var el = document.getElementById('snNetBadge');
    if (!navigator.onLine) {
      if (!el) {
        el = document.createElement('div');
        el.id = 'snNetBadge';
        el.className = 'sn-net-badge';
        el.innerHTML = '<i class="bi bi-wifi-off"></i> Offline — your work is saved on this device';
        document.body.appendChild(el);
      }
    } else if (el) { el.remove(); }
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);

  /* ---------------- PWA service worker ---------------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').catch(function () { /* cache optional */ });
    });
  }

  /* Called once per page by app.js / editor.js */
  SN.initChrome = function () {
    injectFab();
    injectBottomNav();
    updateNet();
  };
})();