/* Truvia — shared motion setup for every page.
   Registers the GSAP plugins that are loaded and switches on smooth scrolling
   on computers. Phones, tablets and "reduce motion" keep the normal scroll. */
(function () {
  'use strict';
  /* a page-to-page cross-fade the browser decides to skip must not log an error */
  window.addEventListener('pagereveal', function (e) { var v = e.viewTransition; if (v) { v.ready.catch(function () {}); v.finished.catch(function () {}); } });
  var g = window.gsap;
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var T = window.Truvia = {
    reduce: mq('(prefers-reduced-motion: reduce)'),
    fine: mq('(hover: hover) and (pointer: fine)'),
    lenis: null,
    navH: function () { var n = document.getElementById('navbar'); return n ? n.offsetHeight : 0; }
  };

  /* ── pictures ──
     A browser fetches a "lazy" picture only when it is about to scroll into view. On a slow connection, or while
     a film is downloading, that is too late: the scene arrives and its pictures are still missing. So once the
     page itself has loaded, the remaining pictures are fetched quietly in page order, three at a time, and a
     picture that fails to arrive is asked for again (twice at most). Skipped when the visitor has asked the
     browser to save data. */
  var conn = navigator.connection || {};
  var again = function (im) {
    var tries = 0;
    im.addEventListener('error', function () {
      if (tries++ >= 2) return;
      setTimeout(function () {
        var ss = im.getAttribute('srcset'), s = im.getAttribute('src');
        if (ss) { im.removeAttribute('srcset'); im.setAttribute('srcset', ss); }
        if (s) im.setAttribute('src', s);
      }, 1500 * tries);
    });
  };
  var warm = function () {
    var list = [].slice.call(document.querySelectorAll('img[loading="lazy"]')), i = 0, busy = 0;
    var next = function () {
      while (busy < 3 && i < list.length) {
        var im = list[i++];
        if (im.naturalWidth) continue;
        busy++;
        (function (im) {
          var open = true, done = function () { if (!open) return; open = false; busy--; next(); };
          im.addEventListener('load', done); im.addEventListener('error', done); setTimeout(done, 7000);
          im.loading = 'eager';
        })(im);
      }
    };
    next();
  };
  [].forEach.call(document.querySelectorAll('img'), again);
  if (!conn.saveData) {
    var go = function () { setTimeout(warm, 1200); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  /* ── shared by the home page and the inner pages ── */
  var ST = window.ScrollTrigger, on = !!(g && ST) && !T.reduce;

  /* questions: the photograph opens under the heading and drifts; a leaf passes in front */
  /* questions: opening one closes the one that was open (every page) */
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d || !d.open || !d.classList || !d.classList.contains('faq-item') || !d.parentNode) return;
    [].forEach.call(d.parentNode.querySelectorAll('details.faq-item[open]'), function (o) { if (o !== d) o.open = false; });
  }, true);
  T.faq = function () {
    var r = document.querySelector('.fq2'); if (!r || !on || T.faqDone) return; T.faqDone = true;
    var ph = r.querySelector('.fq-ph'), img = r.querySelector('.fq-pi img'), near = r.querySelector('.fq-near'); if (!ph) return;
    r.classList.add('is-js');
    ST.create({ trigger: ph, start: 'top 88%', once: true, onEnter: function () { ph.classList.add('is-in'); } });
    var st = { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 };
    if (img) g.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: st });
    if (near) g.fromTo(near, { yPercent: 46, rotate: -16 }, { yPercent: -58, rotate: 12, ease: 'none', scrollTrigger: st });
  };

  /* footer: a film plays inside the letters of the giant word. The film is an ordinary video; over it lies a sheet
     in the footer's colour with the word cut out of it, redrawn only when the size changes, so nothing is
     recomputed while the film plays. It needs no GSAP, so the reading and tool pages have it too. The page names its film on the word (data-film); the still behind the film
     is that film's own first frame, which hides the loop point. */
  T.film = function (b) {
    if (T.reduce || !b || !b.closest || !b.closest('.ft2') || b._film) return; b._film = true;
    if (conn.saveData) return;
    var cv = document.createElement('canvas'), cx = cv.getContext && cv.getContext('2d'); if (!cx) return;
    var word = (b.textContent || '').replace(/\s+/g, ' ').trim(); if (!word) return;
    var name = b.getAttribute('data-film') || 'pw-189';
    var small = mq('(max-width: 860px)') || /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    var w = document.createElement('span'); w.className = 'ft-w'; w.textContent = word;
    var v = document.createElement('video'); v.className = 'ft-v';
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.tabIndex = -1;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('disablepictureinpicture', '');
    cv.className = 'ft-cv';
    b.textContent = ''; b.appendChild(w); b.appendChild(v); b.appendChild(cv);
    b.classList.add('is-film');
    var draw = function () {
      var W = b.offsetWidth + 2, H = b.offsetHeight + 2, d = Math.min(2, window.devicePixelRatio || 1); if (W < 4 || H < 4) return;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      var cs = getComputedStyle(w), px = parseFloat(cs.fontSize);
      cx.setTransform(d, 0, 0, d, 0, 0);
      cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#06101f'; cx.fillRect(0, 0, W, H);
      cx.font = '400 ' + px + 'px ' + cs.fontFamily; cx.textBaseline = 'alphabetic'; cx.textAlign = 'left';
      var m = cx.measureText(word), asc = m.fontBoundingBoxAscent || px * .92;
      /* the hidden word is laid out by the page; the cut-out is drawn exactly where it sits (offsets ignore the rise) */
      cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = '#000';
      cx.fillText(word, w.offsetLeft + 1, w.offsetTop + asc + 1);
      cx.globalCompositeOperation = 'source-over';
    };
    draw();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    window.addEventListener('load', draw);
    v.addEventListener('playing', function () { v.classList.add('is-live'); });
    v.addEventListener('timeupdate', function () {
      if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1);
    });
    var loaded = false, seen = false;
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      seen = es[0].isIntersecting;
      if (seen && !loaded) { loaded = true; b.style.backgroundImage = 'url(uploads/scenes/' + name + '-' + (small ? '800' : '1600') + '.webp)'; v.preload = 'auto'; v.src = 'uploads/video/' + name + '-' + (small ? 'lo' : 'hi') + '.mp4'; v.load(); }
      if (seen) play(); else if (loaded) v.pause();
    }, { rootMargin: '500px 0px 200px 0px' }).observe(b);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && seen && loaded) play(); });
  };

  /* footer, new frame (.ftl): one film stays on the screen behind the whole footer while its parts scroll over it. The
     giant word is not a box with its own film: it is a dark sheet with the letters cut out of it, so the same film
     shows through the letters, and the sheet reaches far enough above the word to cover its rise. It needs no GSAP.
     It hands back the footer and the film's holder, so the page's own script can add the moves tied to the scroll. */
  T.ftl = function (b) {
    var ft = b && b.closest && b.closest('.ftl'); if (!ft) return null;
    var cam = ft.querySelector('.ftl-cam'), out = { ft: ft, cam: cam };
    if (b._film) return out; b._film = true;
    /* the head of the footer repeats the foot of the navy section above it, mirrored, so the two meet without an edge: it needs that section's height */
    var ctS = document.getElementById('contact');
    if (!ctS || !/(^|\s)(ct|pcta)(\s|$)/.test(ctS.className)) { var ps = document.querySelectorAll('section.pcta'); ctS = ps[ps.length - 1] || null; }
    var ctq = function () { if (ctS) ft.style.setProperty('--ctq', (parseFloat(getComputedStyle(ctS).height) || ctS.offsetHeight) + 'px'); };
    ctq(); if (ctS && window.ResizeObserver) new ResizeObserver(ctq).observe(ctS);
    var cv = document.createElement('canvas'), cx = cv.getContext && cv.getContext('2d');
    var word = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (cx && word) {
      var w = document.createElement('span'); w.className = 'ft-w'; w.textContent = word; cv.className = 'ft-cv';
      b.textContent = ''; b.appendChild(w); b.appendChild(cv); b.classList.add('is-win'); ft.classList.add('ftl-on');
      var draw = function () {
        var W = b.offsetWidth + 2, H = b.offsetHeight, EX = Math.round(H * .9), d = Math.min(2, window.devicePixelRatio || 1); if (W < 4 || H < 4) return;
        cv.style.top = -EX + 'px'; cv.style.height = (H + EX + 1) + 'px';
        cv.width = Math.round(W * d); cv.height = Math.round((H + EX + 1) * d);
        var cs = getComputedStyle(w), px = parseFloat(cs.fontSize);
        cx.setTransform(d, 0, 0, d, 0, 0);
        cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#06101f'; cx.fillRect(0, 0, W, H + EX + 1);
        cx.font = '400 ' + px + 'px ' + cs.fontFamily; cx.textBaseline = 'alphabetic'; cx.textAlign = 'left';
        var m = cx.measureText(word), asc = m.fontBoundingBoxAscent || px * .92;
        cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = '#000';
        cx.fillText(word, w.offsetLeft + 1, EX + w.offsetTop + asc);
        cx.globalCompositeOperation = 'source-over';
      };
      draw();
      var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
      window.addEventListener('load', draw);
    }
    if (cam && !T.reduce && !conn.saveData && 'IntersectionObserver' in window) {
      var slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4), tall = mq('(max-width: 860px)');
      var v = document.createElement('video'); v.className = 'ftl-v';
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.tabIndex = -1;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('disablepictureinpicture', '');
      cam.appendChild(v);
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      /* the still behind the film is its own first frame: the film fades to it at the loop point */
      v.addEventListener('timeupdate', function () { if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1); });
      var loaded = false, seen = false, play = function () { var q = v.play(); if (q && q.catch) q.catch(function () {}); };
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting;
        if (seen && !loaded) { loaded = true; v.preload = 'auto'; v.src = 'uploads/video/pw-189-' + (tall ? 'm' : slow ? 'lo' : 'hi') + '.mp4'; v.load(); }
        if (seen) play(); else if (loaded) v.pause();
      }, { rootMargin: '500px 0px 200px 0px' }).observe(ft);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && seen && loaded) play(); });
    }
    return out;
  };

  /* ── footer (.f3), every page: the word TRUVIA stands between the harbour and the cut-out of the Opera House and the
     bridge. The letter under the mouse rises from behind them, its neighbours a little, and all of it drifts gently
     with the mouse. On a touch screen the wave plays once as the word arrives, and a finger can tap a letter or be
     drawn sideways across the word. The styles (and the still scene shown with no script or with reduced motion)
     are at the end of scenes.css. Tune it here ── */
  var F3 = {
    UP: .22,        // how far the letter under the mouse rises, as a share of its height
    SIDE: .06,      // the same for the letters beside it
    RISE: .35,      // seconds to rise
    BACK: .6,       // seconds to drop back and settle
    PIC: 8,         // most the picture and its cut-out move with the mouse, in pixels
    WORD: 14,       // most the word drifts the other way
    SMALL: .81      // on a short laptop window the word may shrink to this share of its full size, to fit one screen
  };
  T.f3 = function () {
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var on = !!g && !T.reduce;
    var ft = $('.f3'); if (!ft || T.f3Done) return; T.f3Done = true;
    /* the round WhatsApp button steps aside while the footer is on the screen (with reduced motion too) */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      document.documentElement.classList.toggle('f3-near', es[0].isIntersecting);
    }).observe(ft);
    var sc = $('.f3-scene', ft), word = $('.f3-word', ft), ls = $$('.f3-l', ft), pics = $$('.f3-pic', ft);
    /* the head of the footer repeats the foot of the form's section, so it needs that section's height (still, too) */
    var ctS = $('#contact'), ctq = function () { if (ctS) ft.style.setProperty('--ctq', (parseFloat(getComputedStyle(ctS).height) || ctS.offsetHeight) + 'px'); };
    ctq(); if (ctS && window.ResizeObserver) new ResizeObserver(ctq).observe(ctS);
    /* one frame, one screen: on a laptop the word takes the height left under the links, never more than the style
       sheet's size and never less than F3.SMALL of it (a short window then simply scrolls a little) */
    var fit = function () {
      if (!sc || !word) return;
      ft.style.removeProperty('--w');
      if (!mq('(min-width: 861px)')) return;
      var cs = getComputedStyle(ft), num = function (k) { return parseFloat(cs.getPropertyValue(k)) || 0; };
      var fs = num('--fs'), w0 = (parseFloat(getComputedStyle(word).fontSize) || 0) / fs, vw = window.innerWidth / 100;
      if (!fs || !w0) return;
      var other = ft.offsetHeight - sc.offsetHeight, water = vw * (num('--pb') + num('--wb'));
      var w = Math.max(w0 * F3.SMALL, Math.min(w0, (document.documentElement.clientHeight - other - water) / (fs * 1.045 + 1.5)));
      if (w < w0 - .05) ft.style.setProperty('--w', w.toFixed(2) + 'px');
    };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    var ft0; window.addEventListener('resize', function () { clearTimeout(ft0); ft0 = setTimeout(fit, 140); });
    /* the two pictures are asked for a few screens before the footer is reached, so the word never stands on an empty sky */
    var imgs = $$('.f3-pic img', ft), ready = null;
    var pictures = function () {
      if (!ready) ready = Promise.all(imgs.map(function (im) {
        im.loading = 'eager';
        return im.decode ? im.decode().catch(function () {}) : null;
      }));
      return ready;
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { io.disconnect(); pictures(); }
    }, { rootMargin: '2800px 0px 2800px 0px' }).observe(ft);
    else pictures();
    if (!on || !sc || !word || ls.length < 2 || !('IntersectionObserver' in window)) return;
    var fine = mq('(hover: hover) and (pointer: fine)');
    var n = ls.length, cap = 0, edges = [], act = -1, live = false, tgt = ls.map(function () { return 0; });
    var cx = document.createElement('canvas').getContext('2d');
    /* the height of a capital and the fixed zones, one per letter, read from where the letters rest (never from where they are) */
    var measure = function () {
      var cs = getComputedStyle(word), fs = parseFloat(cs.fontSize) || 0, k = .73;
      if (cx) { cx.font = '400 100px ' + cs.fontFamily; var m = cx.measureText('T'); if (m.actualBoundingBoxAscent > 40) k = m.actualBoundingBoxAscent / 100; }
      cap = fs * k; edges = [];
      for (var i = 0; i < n - 1; i++) edges.push((ls[i].offsetLeft + ls[i].offsetWidth + ls[i + 1].offsetLeft) / 2);
    };
    var zone = function (clientX) {
      var x = clientX - sc.getBoundingClientRect().left;
      for (var i = 0; i < edges.length; i++) if (x < edges[i]) return i;
      return n - 1;
    };
    /* which letter is up: it and its neighbours go to their heights, the rest go home */
    var set = function (i) {
      if (i === act) return; act = i;
      ls.forEach(function (l, k) {
        var d = i < 0 ? 9 : Math.abs(k - i), to = d === 0 ? F3.UP : d === 1 ? F3.SIDE : 0;
        if (to === tgt[k]) return;
        var up = to > tgt[k]; tgt[k] = to;
        g.to(l, { y: -to * cap, duration: up ? F3.RISE : to ? F3.BACK * .75 : F3.BACK, ease: up ? 'power3.out' : to ? 'power2.out' : 'back.out(1.25)', overwrite: true });
      });
    };
    var home = function () { act = -1; tgt = ls.map(function () { return 0; }); g.killTweensOf(ls); g.set(ls, { y: 0 }); };
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { home(); measure(); }, 150); });

    if (fine) {
      /* the mouse: the wave, and the gentle depth (the picture and its cut-out together, the word the other way) */
      var q = function (el, p) { return g.quickTo(el, p, { duration: 1.1, ease: 'power3.out' }); };
      var px = pics.map(function (p) { return q(p, 'x'); }), py = pics.map(function (p) { return q(p, 'y'); }), wx = q(word, 'x'), wy = q(word, 'y');
      var aim = function (nx, ny) {
        px.forEach(function (f) { f(nx * F3.PIC); }); py.forEach(function (f) { f(ny * F3.PIC * .25); });
        wx(-nx * F3.WORD); wy(-ny * F3.WORD * .2);
      };
      sc.addEventListener('pointermove', function (e) {
        if (!live || e.pointerType === 'touch') return;
        var r = sc.getBoundingClientRect();
        set(zone(e.clientX));
        aim(((e.clientX - r.left) / r.width - .5) * 2, ((e.clientY - r.top) / r.height - .5) * 2);
      }, { passive: true });
      sc.addEventListener('pointerleave', function () { set(-1); aim(0, 0); }, { passive: true });
    }
    /* a finger: a tap lifts one letter and lets it settle; drawn sideways, the wave follows it. Nothing here ever
       stops the page from scrolling: an up-and-down swipe is the browser's, and it simply ends the touch */
    var t0 = null, follow = false;
    sc.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' || !live) return; t0 = { x: e.clientX, y: e.clientY }; follow = false; }, { passive: true });
    sc.addEventListener('pointermove', function (e) {
      if (!t0 || e.pointerType === 'mouse') return;
      var dx = Math.abs(e.clientX - t0.x), dy = Math.abs(e.clientY - t0.y);
      if (!follow && dx > 8 && dx > dy) follow = true;
      if (follow) set(zone(e.clientX));
    }, { passive: true });
    var lift = function (e) {
      if (!t0 || e.pointerType === 'mouse') return;
      var tap = !follow && e.type === 'pointerup' && Math.abs(e.clientX - t0.x) < 10 && Math.abs(e.clientY - t0.y) < 10;
      t0 = null; follow = false;
      if (tap) { set(zone(e.clientX)); g.delayedCall(F3.RISE + .06, function () { if (!t0) set(-1); }); }
      else set(-1);
    };
    sc.addEventListener('pointerup', lift, { passive: true });
    sc.addEventListener('pointercancel', lift, { passive: true });

    /* nothing is worked out while the footer is away from the screen; with no mouse the wave is shown once, left to right */
    var shown = fine;
    new IntersectionObserver(function (es) {
      live = es[0].isIntersecting; ft.classList.toggle('f3-live', live);
      if (!live) { t0 = null; follow = false; if (act >= 0) set(-1); }
    }, { rootMargin: '300px 0px 300px 0px' }).observe(ft);
    if (!fine) new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting || shown) return; shown = true; io.disconnect();
      pictures().then(function () {
        if (act >= 0 || t0) return;                       /* a finger got there first */
        ls.forEach(function (l, k) {
          g.to(l, { y: -F3.UP * cap, duration: F3.RISE, ease: 'power3.out', delay: .15 + k * .12, overwrite: true });
          g.to(l, { y: 0, duration: F3.BACK, ease: 'back.out(1.25)', delay: .15 + k * .12 + F3.RISE * .9 });
        });
      });
    }, { threshold: .7 }).observe(sc);
  
  };

  /* ── joins between sections (styles and the idea: truvia.css) ──
     Each section marked data-join is put in a holder and holds on its last screen while the next one slides over.
     This runs before the page's own scenes are set up, so they measure the page as it will be. */
  T.joins = function () {
    if (T.reduce || T.joined) return;
    var outs = [].slice.call(document.querySelectorAll('[data-join]'));
    if (!outs.length || !(window.CSS && CSS.supports && CSS.supports('position', 'sticky'))) return;
    T.joined = true;
    var root = document.documentElement, z = 10, list = [];
    /* boxes that take no room in the page (scripts, dialogs, fixed layers) are not sections */
    var flows = function (el) { var cs = getComputedStyle(el); return !/^(SCRIPT|STYLE|TEMPLATE|DIALOG)$/.test(el.tagName) && !/^(fixed|absolute)$/.test(cs.position) && cs.display !== 'none'; };
    /* from the first marked section down, every section gets its place in the pile: later ones lie on top */
    var sibs = [].filter.call(outs[0].parentNode.children, flows), from = sibs.indexOf(outs[0]);
    sibs.slice(from).forEach(function (s, k, all) {
      var nx = all[k + 1];
      if (!s.hasAttribute('data-join') || !nx) { s.classList.add('jn-top'); s.style.zIndex = z++; return; }
      var w = document.createElement('div'); w.className = 'jn'; w.style.zIndex = z++;
      /* the value is how much of the next section may show before this one holds: 0 for a full-screen scene,
         a share of the screen for a section with words at its foot, so they are not covered as soon as they arrive */
      var q = Math.max(0, Math.min(.6, parseFloat(s.getAttribute('data-join')) || 0));
      w.style.setProperty('--jq', q);
      s.parentNode.insertBefore(w, s); w.appendChild(s); s.classList.add('jn-s');
      var dim = document.createElement('i'); dim.className = 'jn-dim'; dim.setAttribute('aria-hidden', 'true'); s.appendChild(dim);
      var ride = [].filter.call(s.children, function (c) { return c.classList.contains('jn-carry'); });
      ride.forEach(function (c) { w.appendChild(c); });
      var set = function () { w.style.setProperty('--jh', s.offsetHeight + 'px'); };
      set(); if (window.ResizeObserver) new ResizeObserver(set).observe(s); else window.addEventListener('resize', set);
      list.push({ s: s, w: w, nx: nx, dim: dim, ride: ride, q: q });
    });
    root.classList.add('jn-on');
    /* a link to a section that is being held at that moment: go to where the section really starts */
    var jump = function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]'); if (!a || e.defaultPrevented) return;
      var id = (a.getAttribute('href') || '').split('#')[1]; if (!id || (a.pathname && a.pathname !== location.pathname)) return;
      var el = document.getElementById(id), s = el && el.closest('.jn-s'); if (!s) return;
      var off = s.getBoundingClientRect().top - s.parentNode.getBoundingClientRect().top; if (Math.abs(off) < 2) return;
      e.preventDefault(); e.stopPropagation();
      var y = Math.max(0, Math.round((window.pageYOffset || 0) + el.getBoundingClientRect().top - off - (el === s ? T.navH() : 84)));
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    };
    document.addEventListener('click', jump, true);
    /* the darkening follows the scroll; set up once the page's own held scenes exist, so it is measured after them */
    var ST = window.ScrollTrigger;
    if (!g || !ST) return;
    ST.addEventListener('refreshInit', function () { root.classList.add('jn-measure'); });
    ST.addEventListener('refresh', function () { root.classList.remove('jn-measure'); });
    var later = function () {
      list.forEach(function (j) {
        var box = j.nx.parentNode && j.nx.parentNode.classList.contains('jn') ? j.nx.parentNode : j.nx, was = false;
        /* an object riding on this section's top edge fades before it reaches the menu */
        if (j.ride.length) g.to(j.ride, { opacity: 0, ease: 'none', scrollTrigger: { trigger: j.w, start: 'top 30%', end: 'top 12%', scrub: true } });
        /* from the moment the section holds (the next one's top edge is then at the foot of what stays in view) */
        var hold = function () {
          var bar = document.getElementById('mbar'), nav = T.navH(), line = (window.innerHeight - (bar ? bar.offsetHeight : 0)) * (1 - j.q);
          return 'top ' + Math.round(nav + Math.min(j.s.offsetHeight, line - nav)) + 'px';
        };
        g.fromTo(j.dim, { opacity: 0 }, { opacity: .5, ease: 'none',
          scrollTrigger: { trigger: box, start: hold, end: function () { return 'top ' + T.navH() + 'px'; }, scrub: true, invalidateOnRefresh: true,
            onUpdate: function (self) {
              var c = self.progress > .6; if (c === was) return; was = c;
              j.s.classList.toggle('is-covered', c);
              try { j.s.dispatchEvent(new CustomEvent('truvia:cover', { detail: c })); } catch (e) {}
            } } });
      });
    };
    var ran = false, once = function () { if (!ran) { ran = true; later(); } };
    if (document.readyState === 'complete') once(); else { document.addEventListener('DOMContentLoaded', once); window.addEventListener('load', once); }
  };
  T.joins();

  /* footer: its parts rise into place as it scrolls into view, and settle back when the page is scrolled up
     past it again. The moving is plain CSS (scenes.css); this only says when, so it needs no GSAP. */
  (function () {
    if (T.reduce || !('IntersectionObserver' in window)) return;
    var gs = [].slice.call(document.querySelectorAll('.ft2 [data-rg]')); if (!gs.length) return;
    var vh = window.innerHeight || 0;
    gs.forEach(function (x) { if (x.getBoundingClientRect().top < vh * .86) x.classList.add('is-in'); });   /* already on screen: no flash */
    document.documentElement.classList.add('ft-go');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('is-in');
        else if (e.boundingClientRect.top > 0) e.target.classList.remove('is-in');
      });
    }, { rootMargin: '0px 0px -14% 0px', threshold: 0 });
    gs.forEach(function (x) { io.observe(x); });
  })();


  if (!g) return;
  ['ScrollTrigger', 'SplitText', 'Draggable', 'InertiaPlugin'].forEach(function (p) { if (window[p]) g.registerPlugin(window[p]); });
  /* phones: the address bar sliding away changes the screen height on every scroll; held scenes must not be
     re-measured for that, or they jump */
  if (window.ScrollTrigger && ScrollTrigger.config) ScrollTrigger.config({ ignoreMobileResize: true });

  if (!T.reduce && T.fine && mq('(min-width: 861px)') && window.Lenis) {
    try {
      var lenis = T.lenis = new window.Lenis({ duration: 1.05, anchors: true, autoRaf: false });
      if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
      g.ticker.add(function (t) { lenis.raf(t * 1000); });
      g.ticker.lagSmoothing(0);
    } catch (e) { T.lenis = null; }
  }
})();
