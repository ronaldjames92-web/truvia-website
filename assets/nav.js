/* Truvia — behaviour of the top menu (styles in nav.css).
   1. The bar turns solid as soon as the page is scrolled.
   2. On phones it slides away while reading down and returns on the way up.
   3. On phones the menu is one full navy screen, built from the links already in the page. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, nav = d.getElementById('navbar');
  if (!nav || !nav.classList.contains('tn')) return;
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var phone = function () { return mq('(max-width: 860px)'); };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  root.classList.add('tn-js');

  /* an older script builds its own drawer if it runs first: this menu replaces it */
  ['mnav-btn', 'mnav-overlay', 'mnav-drawer'].forEach(function (id) { var e = d.getElementById(id); if (e) e.parentNode.removeChild(e); });

  /* ── 1 + 2: solid on scroll, hide on the way down (phones) ── */
  var lastY = window.pageYOffset || 0, hidden = false, queued = false, menuOpen = false;
  var stages = null;
  function busy() {
    /* a scene held under the bar needs the bar in place */
    var ST = window.ScrollTrigger, i, r;
    if (ST && ST.getAll) { var all = ST.getAll(); for (i = 0; i < all.length; i++) if (all[i].pin && all[i].isActive) return true; }
    if (!stages) stages = d.querySelectorAll('.pw,.lf,.vp');
    for (i = 0; i < stages.length; i++) { r = stages[i].getBoundingClientRect(); if (r.top < 90 && r.bottom > 90) return true; }
    return false;
  }
  function hide(v) { if (v !== hidden) { hidden = v; nav.classList.toggle('tn-hide', v); } }
  function update() {
    queued = false;
    var y = window.pageYOffset || 0, dy = y - lastY;
    nav.classList.toggle('is-solid', y > 8);
    if (!phone() || reduce || menuOpen || y < 320) hide(false);
    else if (dy > 6) hide(!busy());
    else if (dy < -6) hide(false);
    else if (hidden && busy()) hide(false);
    if (Math.abs(dy) > 6 || y < 320) lastY = y;
  }
  function onScroll() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener('pageshow', update);
  update();

  /* a keyboard user leaves an open dropdown with Escape */
  nav.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && d.activeElement && nav.contains(d.activeElement) && d.activeElement.blur) d.activeElement.blur();
  });

  /* ── 3: the phone menu ── */
  var links = nav.querySelector('.tn-links'); if (!links) return;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var label = function (a) { return (a.getAttribute('data-m') || a.textContent || '').replace(/\s+/g, ' ').trim(); };
  var html = '', n = 0;
  Array.prototype.forEach.call(links.children, function (el) {
    var top = el.matches('a') ? el : el.querySelector('.nav-link'); if (!top) return;
    var cur = top.hasAttribute('aria-current') ? ' aria-current="page"' : '';
    var subs = el.matches('a') ? [] : el.querySelectorAll('.dd-link');
    var name = label(top), id = 'tnm-s' + n;
    html += '<div class="tnm-g" style="--i:' + n + '"><div class="tnm-row"><a class="tnm-top" href="' + esc(top.getAttribute('href')) + '"' + cur + '>' + esc(name) + '</a>';
    if (subs.length) {
      html += '<button type="button" class="tnm-tog" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(name) + ': show pages"></button></div><div class="tnm-sub" id="' + id + '"><div>';
      Array.prototype.forEach.call(subs, function (a) {
        var c = a.classList.contains('dd-in') ? ' class="is-in"' : a.classList.contains('dd-head') ? ' class="is-hd"' : '';
        html += '<a href="' + esc(a.getAttribute('href')) + '"' + c + ' tabindex="-1">' + esc(label(a)) + '</a>';
      });
      html += '</div></div>';
    } else html += '</div>';
    html += '</div>';
    n++;
  });
  var logo = nav.querySelector('.tn-logo img'), cta = nav.querySelector('.tn-cta'), tel = nav.querySelector('.tn-tel');
  var menu = d.createElement('div');
  menu.id = 'tn-menu';
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-label', 'Menu'); menu.setAttribute('aria-hidden', 'true');
  menu.innerHTML =
    '<div class="tnm-head"><img src="' + esc(logo ? logo.getAttribute('src') : 'uploads/truvia-logo.png') + '" alt="Truvia Consultants" width="480" height="312"><button type="button" class="tnm-x" aria-label="Close menu"></button></div>' +
    '<nav class="tnm-list" aria-label="Main">' + html + '</nav>' +
    '<div class="tnm-foot">' +
      (tel ? '<a class="call" href="' + esc(tel.getAttribute('href')) + '">Call ' + esc(label(tel)) + '</a>' : '') +
      (cta ? '<a class="book" href="' + esc(cta.getAttribute('href')) + '">' + esc(label(cta)) + '</a>' : '') +
    '</div>';

  var btn = d.createElement('button');
  btn.id = 'mnav-btn'; btn.type = 'button';
  btn.setAttribute('aria-label', 'Open menu'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'tn-menu');
  btn.innerHTML = '<span></span><span></span>';
  nav.appendChild(btn);
  d.body.appendChild(menu);

  var closeBtn = menu.querySelector('.tnm-x');
  function focusables() { return Array.prototype.filter.call(menu.querySelectorAll('a[href],button'), function (e) { return e.tabIndex !== -1; }); }
  function open() {
    if (menuOpen) return;
    menuOpen = true; hide(false);
    menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    d.body.classList.add('tn-lock');
    menu.scrollTop = 0;
    window.setTimeout(function () { if (menuOpen) closeBtn.focus(); }, 60);
  }
  function close(back) {
    if (!menuOpen) return;
    menuOpen = false;
    menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
    d.body.classList.remove('tn-lock');
    if (back !== false) btn.focus();
  }
  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', function () { close(); });
  menu.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  Array.prototype.forEach.call(menu.querySelectorAll('.tnm-tog'), function (t) {
    t.addEventListener('click', function () {
      var g = t.parentNode.parentNode, on = !g.classList.contains('is-open');
      g.classList.toggle('is-open', on);
      t.setAttribute('aria-expanded', on ? 'true' : 'false');
      Array.prototype.forEach.call(g.querySelectorAll('.tnm-sub a'), function (a) { a.tabIndex = on ? 0 : -1; });
    });
  });
  /* a link to a place on this same page: close the menu and let the page move there */
  Array.prototype.forEach.call(menu.querySelectorAll('a[href]'), function (a) { a.addEventListener('click', function () { close(false); }); });
  window.addEventListener('resize', function () { if (menuOpen && !phone()) close(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) close(false); });
})();
