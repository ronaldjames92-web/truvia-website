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

  var closeScenes = function () {};
  /* a keyboard user leaves an open dropdown with Escape */
  nav.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeScenes();
    if (d.activeElement && nav.contains(d.activeElement) && d.activeElement.blur) d.activeElement.blur();
  });

  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var route = nav.classList.contains('tn-route');
  /* each section's scene: the photo, the giant word and the cut-out its own page opens with */
  var SC = {
    'about': { w: 'About', c: '10,26,48', bg: 'uploads/pexels-federicoabisphotography-15571947-8b41f16e.jpg', lf: 'uploads/hero/leaf-au.webp', css: '--wt:20cqh;--oy:42%;' },
    'australia-migration': { w: 'Australia', c: '10,26,48', bg: 'uploads/hero/au-bg-1200.webp', fg: 'uploads/hero/au-fg-1200.webp', css: '--wt:19cqh;--ox:22%;' },
    'canada-immigration': { w: 'Canada', c: '6,38,46', bg: 'uploads/hero/ca-bg-1200.webp', fg: 'uploads/hero/ca-fg-1200.webp', css: '--wt:13cqh;--ox:40%;' },
    'training': { w: 'Training', c: '47,72,109', ob: 'uploads/tools/headphones-front-760.webp', css: '--wt:27cqh;--tr:16%;--tb:5%;--tk:1.1;' },
    'other-services': { w: 'Services', c: '10,26,48', bg: 'uploads/pexels-donovan-kelly-110228397-26834512.jpg', lf: 'uploads/hero/leaf-au.webp', css: '--wt:20cqh;--la:10deg;--lr:8%;--lb:-44%;' }
  };
  /* the tool of the job: it floats into the scene while its link is pointed at (name: height as % of the scene) */
  var TOOL = {
    'australia-engineer-pr': 'hardhat-front-500', 'australia-it-jobs': 'laptop-front-460', 'australia-nurse-salary': 'steth-front-780',
    'australia-nurse-pathway': 'steth-front-780', 'australia-trades-pr': 'helmet-front-620', 'australia-accountant-pr': 'calc-front-600',
    'australia-chef-hospitality-pr': 'toque-front-620', 'australia-pr-points-calculator': 'calc-front-600', 'training#nclex': 'steth-front-780'
  };
  var TH = { 'hardhat-front-500': 46, 'laptop-front-460': 44, 'steth-front-780': 80, 'calc-front-600': 60, 'helmet-front-620': 60, 'toque-front-620': 62 };
  var key = function (a) { return (a.getAttribute('href') || '').replace(/^\//, ''); };
  var lazy = function (list) { each(list, function (i) { var s = i.getAttribute('data-src'); if (s) { i.src = s; i.removeAttribute('data-src'); } }); };
  function scene(s, extra) {
    var sc = d.createElement('div'), imgs = [];
    var img = function (cls, src) { var i = d.createElement('img'); i.className = cls; i.alt = ''; i.decoding = 'async'; i.setAttribute('data-src', src); imgs.push(i); return i; };
    sc.className = 'tn-sc' + (extra ? ' ' + extra : ''); sc.setAttribute('aria-hidden', 'true');
    sc.style.cssText = '--n:' + s.w.length + ';--c:' + s.c + ';' + (s.css || '') + (extra && s.mcss ? s.mcss : '');
    if (s.bg) {
      var cam = d.createElement('div'); cam.className = 'tn-sc-cam tn-sc-bg'; cam.appendChild(img('', s.bg)); sc.appendChild(cam);
      var sh = d.createElement('div'); sh.className = 'tn-sc-shade'; sc.appendChild(sh);
    }
    /* the giant word, one letter at a time */
    var word = d.createElement('div'); word.className = 'tn-sc-w';
    each(s.w.split(''), function (ch, k) { var sp = d.createElement('span'); sp.textContent = ch; sp.style.setProperty('--k', k); word.appendChild(sp); });
    sc.appendChild(word);
    if (s.fg) { var cf = d.createElement('div'); cf.className = 'tn-sc-cam tn-sc-fg'; cf.appendChild(img('', s.fg)); sc.appendChild(cf); }
    if (s.ob) sc.appendChild(img('tn-sc-ob', s.ob));
    if (s.lf) sc.appendChild(img('tn-sc-lf', s.lf));
    return { el: sc, word: word, imgs: imgs, img: img };
  }

  /* ── the pathway line and the scenes (bars that carry .tn-route) ── */
  if (route) (function () {
    var box = nav.querySelector('.tn-links'); if (!box) return;
    each(box.children, function (el, i) { el.style.setProperty('--k', i); });
    var fine = mq('(hover: hover) and (pointer: fine)');
    var cur = box.querySelector('.nav-link[aria-current]');
    var mark = d.createElement('span'); mark.className = 'tn-mark'; mark.setAttribute('aria-hidden', 'true'); box.appendChild(mark);
    function place(a) {
      a = a || cur;
      if (!a || !a.offsetParent) { box.style.setProperty('--p', '0'); box.classList.remove('is-ready'); return; }
      var b = box.getBoundingClientRect(), r = a.getBoundingClientRect(), x = r.left + r.width / 2 - b.left;
      if (!b.width) return;
      var span = b.width - L0 - L1;
      box.style.setProperty('--mx', x.toFixed(1) + 'px'); box.style.setProperty('--p', (span > 0 ? Math.max(0, Math.min(1, (x - L0) / span)) : 0).toFixed(4));
      box.classList.add('is-ready');
    }
    /* the masthead: on a computer the logo sits as a seal at the centre of the bar, five sections to its left and
       three to its right. It is only used when everything fits on one line; otherwise the logo stays in its corner. */
    var L0 = 0, L1 = 0, seal = nav.querySelector('.tn-logo'), chip = nav.querySelector('.mara-chip'), side = nav.querySelector('.tn-side');
    if (seal) {
      var NS = 'http://www.w3.org/2000/svg', ring = d.createElementNS(NS, 'svg'), circ = d.createElementNS(NS, 'circle');
      ring.setAttribute('class', 'tn-seal-ring'); ring.setAttribute('viewBox', '0 0 100 100'); ring.setAttribute('aria-hidden', 'true');
      circ.setAttribute('cx', '50'); circ.setAttribute('cy', '50'); circ.setAttribute('r', '49'); circ.setAttribute('fill', 'none');
      circ.setAttribute('stroke', 'currentColor'); circ.setAttribute('stroke-width', '.9'); circ.setAttribute('stroke-dasharray', '2.2 3.3');
      ring.appendChild(circ); seal.appendChild(ring);
    }
    function crest() {
      var k = box.children, on = !!(seal && side && k.length > 8 && !phone());
      var off = function () { nav.classList.remove('tn-crest', 'tn-nochip'); L0 = L1 = 0; box.style.removeProperty('--bal'); box.style.removeProperty('--l0'); box.style.removeProperty('--l1'); };
      off(); if (!on) return;
      nav.classList.add('tn-crest');
      var nb = nav.getBoundingClientRect(), mid = nb.left + nb.width / 2;
      var gapMid = function () { return (k[4].getBoundingClientRect().right + k[5].getBoundingClientRect().left) / 2; };
      box.style.setProperty('--bal', (2 * (mid - gapMid())).toFixed(1) + 'px');
      var bx = box.getBoundingClientRect(), f = k[0].getBoundingClientRect(), l = k[7].getBoundingClientRect(), s = side.getBoundingClientRect();
      if (Math.abs(gapMid() - mid) > 1.5 || f.left < bx.left + 4 || l.right > s.left - 10) { off(); return; }
      if (chip && chip.offsetParent && chip.getBoundingClientRect().right > f.left - 20) nav.classList.add('tn-nochip');
      L0 = Math.max(0, f.left - bx.left - 8); L1 = Math.max(0, bx.right - l.right - 8);
      box.style.setProperty('--l0', L0.toFixed(1) + 'px'); box.style.setProperty('--l1', L1.toFixed(1) + 'px');
    }
    var openW = null, drawn = false;
    var settle = function () {
      crest();
      place(openW ? openW.querySelector('.nav-link') : null);
      /* the first time, the line draws itself in and the stops appear one after another */
      if (!drawn) { drawn = true; window.requestAnimationFrame(function () { box.classList.add('is-drawn'); }); }
    };
    window.requestAnimationFrame(function () { window.requestAnimationFrame(settle); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(settle);
    window.addEventListener('resize', settle, { passive: true });
    window.addEventListener('load', settle);

    var wraps = box.querySelectorAll('.dd-wrap'), pending = [];
    each(wraps, function (w, n) {
      var top = w.querySelector('.nav-link'), p = w.querySelector('.dd-panel'); if (!top || !p) return;
      var s = SC[key(top)] || { w: (top.textContent || '').trim(), c: '10,26,48' };
      var pl = d.createElement('div'); pl.className = 'tn-pl' + (p.classList.contains('dd-wide') ? ' is-wide' : '');
      var at = Array.prototype.indexOf.call(box.children, w) + 1; pl.setAttribute('data-n', (at < 10 ? '0' : '') + at);
      while (p.firstChild) pl.appendChild(p.firstChild);
      var S = scene(s), sc = S.el, tools = {};
      pending = pending.concat(S.imgs.slice()); w._lazy = [];
      each(pl.querySelectorAll('.dd-link'), function (a, i) {
        a.style.setProperty('--i', i);
        var name = TOOL[key(a)]; if (!name) return;
        if (!tools[name]) { tools[name] = S.img('tn-sc-tool', 'uploads/tools/' + name + '.webp'); tools[name].style.setProperty('--th', TH[name] + '%'); sc.appendChild(tools[name]); w._lazy.push(tools[name]); }
        var im = tools[name];
        var on = function () { window.clearTimeout(w._tt); if (w._tool && w._tool !== im) w._tool.classList.remove('is-on'); im.classList.add('is-on'); w._tool = im; sc.classList.add('has-tool'); };
        var off = function () { window.clearTimeout(w._tt); w._tt = window.setTimeout(function () { dropTool(w); }, 160); };
        a.addEventListener('mouseenter', on); a.addEventListener('focus', on);
        a.addEventListener('mouseleave', off); a.addEventListener('blur', off);
      });
      p.style.setProperty('--c', s.c); p.appendChild(sc); p.appendChild(pl);
      w._c = s.c; w._p = p; w._sc = sc; w._w = S.word;
    });
    function dropTool(w) { window.clearTimeout(w._tt); if (w._tool) w._tool.classList.remove('is-on'); w._tool = null; if (w._sc) w._sc.classList.remove('has-tool'); }
    nav.classList.add('tn-rt');
    var scrim = d.createElement('div'); scrim.className = 'tn-scrim'; scrim.setAttribute('aria-hidden', 'true'); d.body.appendChild(scrim);
    function loadScenes() { if (!pending) return; lazy(pending); pending = null; }

    /* the giant word always fits its scene, whatever the letters */
    function fit(w) {
      var word = w._w, sc = w._sc; if (!word || !sc.clientWidth) return;
      word.style.fontSize = '';
      var room = sc.clientWidth * .87, wide = word.scrollWidth;
      if (wide > room) word.style.fontSize = (parseFloat(window.getComputedStyle(word).fontSize) * room / wide).toFixed(1) + 'px';
    }
    var tOpen = 0, tClose = 0;
    function open(w) {
      window.clearTimeout(tClose);
      if (openW === w || phone()) return;
      loadScenes(); fit(w);
      if (w._lazy) { lazy(w._lazy); w._lazy = null; }
      if (openW) { nav.classList.add('swap'); openW._p.classList.remove('open'); openW._sc.classList.remove('is-live'); dropTool(openW); } else nav.classList.remove('swap');
      nav.style.setProperty('--c', w._c);
      w._p.classList.add('open'); w._sc.classList.add('is-live'); nav.classList.add('is-open'); scrim.classList.add('is-on');
      openW = w; settle();
    }
    function close() {
      window.clearTimeout(tOpen); window.clearTimeout(tClose);
      if (!openW) return;
      nav.classList.remove('swap'); openW._p.classList.remove('open'); openW._sc.classList.remove('is-live'); dropTool(openW); nav.classList.remove('is-open'); scrim.classList.remove('is-on');
      openW = null; settle();
    }
    closeScenes = close;
    if (fine) {
      nav.addEventListener('pointerenter', loadScenes);
      each(box.children, function (el) {
        var top = el.matches('a') ? el : el.querySelector('.nav-link'); if (!top) return;
        var isWrap = !el.matches('a') && el._p;
        el.addEventListener('mouseenter', function () {
          window.clearTimeout(tOpen); window.clearTimeout(tClose);
          if (isWrap) tOpen = window.setTimeout(function () { open(el); }, openW ? 70 : 120);
          else if (openW) tClose = window.setTimeout(close, 140);
          if (!openW) place(top);
        });
        el.addEventListener('mouseleave', function () { window.clearTimeout(tOpen); });
      });
      box.addEventListener('mouseleave', function () { if (!openW) settle(); });
      nav.addEventListener('mouseleave', function () { window.clearTimeout(tOpen); tClose = window.setTimeout(close, 180); });
      nav.addEventListener('mouseenter', function () { window.clearTimeout(tClose); });
      /* depth: the word and the picture drift apart a little as the pointer moves over the scene */
      if (!reduce) each(wraps, function (w) {
        if (!w._sc) return;
        var raf = 0, px = 0, py = 0;
        w._p.addEventListener('pointermove', function (e) {
          var r = w._p.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
          if (!raf) raf = window.requestAnimationFrame(function () { raf = 0; w._sc.style.setProperty('--px', px.toFixed(3)); w._sc.style.setProperty('--py', py.toFixed(3)); });
        });
      });
    }
    /* keyboard: a section opens when focus enters it and closes when focus leaves the menu */
    each(wraps, function (w) { if (w._p) w.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) open(w); }); });
    nav.addEventListener('focusout', function (e) { if (openW && !(e.relatedTarget && nav.contains(e.relatedTarget))) tClose = window.setTimeout(close, 60); });
    each(box.querySelectorAll('.nav-link'), function (a) { a.addEventListener('focus', function () { if (a.matches(':focus-visible') && !(a.parentNode._p)) close(); }); });
    window.addEventListener('resize', function () { if (phone()) close(); else if (openW) fit(openW); });
    window.addEventListener('pagehide', close);
  })();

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
    html += '<div class="tnm-g' + (cur ? ' is-cur' : '') + '" style="--i:' + n + '"><div class="tnm-row"><a class="tnm-top" href="' + esc(top.getAttribute('href')) + '"' + cur + '>' + esc(name) + '</a>';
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
  if (route) menu.className = 'tn-route';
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

  /* pathway menu: each section opens with its own small scene */
  if (route) each(menu.querySelectorAll('.tnm-g'), function (g) {
    var top = g.querySelector('.tnm-top'), sub = g.querySelector('.tnm-sub>div'), s = top && SC[key(top)];
    if (!sub || !s) return;
    g._S = scene(s, 'tnm-sc'); sub.insertBefore(g._S.el, sub.firstChild);
  });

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
      if (g._S) { lazy(g._S.imgs); g._S.el.classList.toggle('is-live', on); }
      t.setAttribute('aria-expanded', on ? 'true' : 'false');
      Array.prototype.forEach.call(g.querySelectorAll('.tnm-sub a'), function (a) { a.tabIndex = on ? 0 : -1; });
    });
  });
  /* a link to a place on this same page: close the menu and let the page move there */
  Array.prototype.forEach.call(menu.querySelectorAll('a[href]'), function (a) { a.addEventListener('click', function () { close(false); }); });
  window.addEventListener('resize', function () { if (menuOpen && !phone()) close(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) close(false); });
})();
