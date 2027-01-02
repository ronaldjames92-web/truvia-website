/* Truvia — behaviour of the top menu (styles in nav.css).
   1. The bar turns solid as soon as the page is scrolled. On phones it stays clear while the home page's opening picture is behind it.
   2. On phones it slides away while reading down and returns on the way up.
   3. On phones the menu is one full navy screen, built from the links already in the page. */
(function () {
  'use strict';
  /* tn-resize-guard — phones: the browser's address bar slides away and back as the page is scrolled, and each time
     the browser reports a "resize" although only the height changed. Every scene on the site then measured and drew
     itself again in the middle of the scroll, which cost frames. Nothing on these pages depends on that height (the
     scenes are sized in screen units that do not move with the bar), so on a phone a resize that leaves the width
     as it was stops here. Turning the phone changes the width and goes through as before. This file is the first
     script on every page, so this listener runs before all the others. */
  (function () {
    var w = window.innerWidth, touch = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    window.addEventListener('resize', function (e) {
      var nw = window.innerWidth;
      if (touch && nw === w && nw <= 860 && e.isTrusted) { e.stopImmediatePropagation(); return; }
      w = nw;
    }, true);
  })();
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
    if (!stages) stages = d.querySelectorAll('.pw,.lf,.vp,.qx');
    for (i = 0; i < stages.length; i++) { r = stages[i].getBoundingClientRect(); if (r.top < 90 && r.bottom > 90) return true; }
    return false;
  }
  /* phones: while the home page's held opening scene is still behind the bar, the bar stays clear,
     so the picture is not cut by a navy band */
  var hero = d.getElementById('dhero'), sheet = hero && hero.querySelector('.dh-side');
  function overHero() {
    if (!hero || !phone() || !hero.classList.contains('is-held')) return false;
    /* once the next section has opened over the scene (hero.js sets is-thru), the scene is no longer what shows */
    return !hero.classList.contains('is-thru') && hero.getBoundingClientRect().bottom > nav.offsetHeight + 8;
  }
  function hide(v) { if (v !== hidden) { hidden = v; nav.classList.toggle('tn-hide', v); } }
  function update() {
    queued = false;
    var y = window.pageYOffset || 0, dy = y - lastY;
    nav.classList.toggle('is-solid', y > 8 && !overHero());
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
      box.style.setProperty('--mx', x.toFixed(1) + 'px'); box.style.setProperty('--p', (x / b.width).toFixed(4));
      box.classList.add('is-ready');
    }
    var openW = null, drawn = false;
    var settle = function () {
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
  /* where the header's button is on the shared button system (assets/buttons.css), the menu's two buttons are too */
  var tbc = function (s) { return cta && cta.classList.contains('tb') ? s : ''; };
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
      (tel ? '<a class="call' + tbc(' tb tb-2 tb-pair') + '" href="' + esc(tel.getAttribute('href')) + '">Call ' + esc(label(tel)) + '</a>' : '') +
      (cta ? '<a class="book' + tbc(' tb tb-1 tb-pair') + '" href="' + esc(cta.getAttribute('href')) + '">' + esc(label(cta)) + tbc(' ' + ((cta.querySelector('svg') || {}).outerHTML || '')) + '</a>' : '') +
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

/* >>> floating-header */
/* ── the floating header ──
   Adds the glass behind the capsule and the logo, the highlight that slides between
   the tabs, and tells the header whether the page behind it is light or dark, so the glass stays readable. */
(function () {
  'use strict';
  var d = document;
  function go() {
    var nav = d.getElementById('navbar'); if (!nav) return;
    var glass = function (box) { if (!box || box.querySelector(':scope > .hd-glass')) return; var g = d.createElement('i'); g.className = 'hd-glass'; g.setAttribute('aria-hidden', 'true'); box.appendChild(g); };
    glass(nav.querySelector('.tn-links')); glass(nav.querySelector('.tn-side')); glass(nav.querySelector('.tn-logo'));

    /* the soft highlight in the capsule: rests on the page you are on, slides to the tab under the cursor, and
       stays on a tab while its scene is open */
    var box = nav.querySelector('.tn-links');
    if (box) {
      var hl = d.createElement('i'); hl.className = 'hd-hl'; hl.setAttribute('aria-hidden', 'true'); box.appendChild(hl);
      var hov = null;
      var put = function (a) {
        if (!a || !a.offsetParent) { hl.style.opacity = '0'; return; }
        var b = box.getBoundingClientRect(), r = a.getBoundingClientRect();
        hl.style.setProperty('--hx', (r.left - b.left).toFixed(1) + 'px'); hl.style.setProperty('--hw', r.width.toFixed(1) + 'px'); hl.style.opacity = '1';
      };
      var sync = function () {
        var o = box.querySelector('.dd-panel.open');
        put(o ? o.parentNode.querySelector('.nav-link') : (hov || box.querySelector('.nav-link[aria-current]')));
      };
      [].slice.call(box.querySelectorAll('.nav-link')).forEach(function (a) {
        a.addEventListener('mouseenter', function () { hov = a; put(a); });
        a.addEventListener('focus', function () { hov = a; put(a); });
        a.addEventListener('blur', function () { if (hov === a) hov = null; sync(); });
      });
      box.addEventListener('mouseleave', function () { hov = null; sync(); });
      if (window.MutationObserver) new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ['class'] });
      window.addEventListener('resize', sync, { passive: true });
      window.addEventListener('load', sync);
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(sync);
      sync();
      requestAnimationFrame(function () { requestAnimationFrame(function () { hl.classList.add('is-on'); }); });
    }

    /* phone menu: a touch on the dimmed page around the sheet closes it, and that touch does nothing else */
    var eat = 0;
    d.addEventListener('pointerdown', function (e) {
      var m = d.getElementById('tn-menu'); if (!m || !m.classList.contains('is-open') || m.contains(e.target)) return;
      var x = m.querySelector('.tnm-x'); if (!x) return;
      eat = Date.now(); x.click();
    }, true);
    d.addEventListener('click', function (e) {
      if (!eat || Date.now() - eat > 700) return;
      var m = d.getElementById('tn-menu'); if (m && m.contains(e.target)) return;
      eat = 0; e.preventDefault(); e.stopPropagation();
    }, true);

    /* light or dark behind the logo. Each block of the page has one ground, read from its own colour; the few
       blocks that are film on a pale ground say so here, and so do the dark pictures inside pale blocks.
       Where blocks overlap, the later one is the one on top (it slides over the one before). */
    var logo = nav.querySelector('.tn-logo');
    var SET = { pathways: 'dark' }, PARTS = { '.rv-bg': 'dark', '.fq-ph': 'dark' };
    var lum = function (c) { var m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return -1; var p = m[1].split(',').map(parseFloat); if (p.length > 3 && p[3] < .5) return -1; return (.2126 * p[0] + .7152 * p[1] + .0722 * p[2]) / 255; };
    /* the ground an element really shows: its own colour, or the first solid one behind it */
    var ground = function (e) { for (; e && e.nodeType === 1; e = e.parentNode) { var l = lum(getComputedStyle(e).backgroundColor); if (l >= 0) return l; } return 1; };
    var blocks = [], parts = [], pageTone = 'light';
    var collect = function () {
      pageTone = ground(d.body) > .62 ? 'light' : 'dark';
      blocks = [].slice.call(d.querySelectorAll('section, footer')).filter(function (e) { return !(e.parentNode.closest && e.parentNode.closest('section, footer')) && e.offsetHeight > 40; });
      blocks.forEach(function (e) {
        e._tone = e.getAttribute('data-tone') || SET[e.id] || (ground(e) > .62 ? 'light' : 'dark');
      });
      parts = [];
      Object.keys(PARTS).forEach(function (sel) { [].slice.call(d.querySelectorAll(sel)).forEach(function (e) { var own = e.closest('section, footer'); parts.push({ el: e, tone: PARTS[sel], at: own ? blocks.indexOf(own) : -1 }); }); });
    };
    /* a part that opens through a growing circle only counts once the circle has reached the logo */
    var shown = function (e, px, py) {
      /* the centre can be written in pixels or as a share of the part's own size (the phone hero uses shares) */
      var c = getComputedStyle(e).clipPath || '', m = /^circle\(([\d.]+)(px|%) at ([\d.-]+)(px|%) ([\d.-]+)(px|%)\)/.exec(c);
      if (!m) return true;
      var w = e.offsetWidth, h = e.offsetHeight;
      var r = parseFloat(m[1]) * (m[2] === '%' ? Math.sqrt(w * w + h * h) / Math.SQRT2 / 100 : 1);
      var cx = parseFloat(m[3]) * (m[4] === '%' ? w / 100 : 1), cy = parseFloat(m[5]) * (m[6] === '%' ? h / 100 : 1);
      var dx = px - cx, dy = py - cy;
      return Math.sqrt(dx * dx + dy * dy) < r;
    };
    var over = nav.classList.contains('tn-over');
    var at = function (y) { var best = -1, i, q; for (i = 0; i < blocks.length; i++) { q = blocks[i].getBoundingClientRect(); if (q.top <= y && q.bottom > y) best = i; } return best; };
    var sample = function () {
      var r = logo ? logo.getBoundingClientRect() : { left: 20, width: 80 };
      var x = r.left + r.width / 2, y = Math.round(nav.offsetHeight / 2), best = at(y), i, q;
      /* nothing behind the header itself: on a page whose opening picture runs up behind it, that picture's
         block is the one just below; on any other page it is the page's own ground */
      if (best < 0 && over) best = at(nav.offsetHeight + 4);
      /* a part counts unless a later block has slid over the block it belongs to */
      for (i = 0; i < parts.length; i++) { if (parts[i].at < best) continue; q = parts[i].el.getBoundingClientRect(); if (q.width && q.top <= y && q.bottom > y && q.left <= x && q.right > x && shown(parts[i].el, x - q.left, y - q.top)) return parts[i].tone; }
      return best < 0 ? pageTone : blocks[best]._tone;
    };
    var cur = '', last = 0, timer = 0;
    var read = function () { last = Date.now(); var t = sample(); if (t !== cur) { cur = t; nav.setAttribute('data-tone', t); } };
    var on = function () {
      if (Date.now() - last > 110) requestAnimationFrame(read);
      clearTimeout(timer); timer = setTimeout(read, 140);
    };
    collect(); read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', function () { collect(); on(); }, { passive: true });
    window.addEventListener('load', function () { setTimeout(function () { collect(); read(); }, 600); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', go); else go();
})();
/* <<< floating-header */
