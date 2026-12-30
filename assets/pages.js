/* Truvia — motion for every page after the home page (styles in pages.css).
   Each page is plain readable HTML first. Motion is only added here, when "reduce motion" is off.
   Tool and reading pages load this file without GSAP: they get the gentle "rise into view" and nothing else. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, g = window.gsap, ST = window.ScrollTrigger, T = window.Truvia || {};
  /* a page-to-page transition the browser cancels (a fast second tap, say) must not log an error */
  ['pageswap', 'pagereveal'].forEach(function (ev) {
    window.addEventListener(ev, function (e) { var v = e.viewTransition; if (v) { if (v.ready) v.ready.catch(function () {}); if (v.finished) v.finished.catch(function () {}); } });
  });
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var reduce = T.reduce != null ? T.reduce : mq('(prefers-reduced-motion: reduce)');
  var on = !!(g && ST) && !reduce;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var small = mq('(max-width: 860px)'), save = !!(navigator.connection && navigator.connection.saveData);
  var NAV = 68;

  /* ── films: each loads before it is seen, and only one plays at a time: the one filling most of the screen.
        Two or three high-resolution films decoding together is what made these pages stutter. ── */
  function films() {
    var vids = $$('video[data-src]'); if (!vids.length || reduce || save || !('IntersectionObserver' in window)) return;
    var conn = navigator.connection || {}, slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    var load = function (v) {
      if (v._tv) return; v._tv = true;
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      /* the still behind the film is its own first frame, so fading out just before the end hides the loop point */
      v.addEventListener('timeupdate', function () {
        if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1);
      });
      v.preload = 'auto';
      v.src = v.getAttribute(small || slow ? 'data-src-s' : 'data-src') || v.getAttribute('data-src');
      v.load();
    };
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }); }, { rootMargin: '130% 0px' });
    var area = vids.map(function () { return 0; }), cur = -1, steps = [];
    for (var k = 0; k <= 20; k++) steps.push(k / 20);
    var pick = function () {
      var best = -1, top = 0;
      area.forEach(function (a, i) { if (a > top) { top = a; best = i; } });
      /* stay with the film that is playing until another clearly fills more of the screen */
      if (cur > -1 && best !== cur && area[cur] > 0 && top < area[cur] * 1.12) best = cur;
      cur = best;
      vids.forEach(function (v, i) {
        if (i === best) { load(v); if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (v._tv && !v.paused) v.pause();
      });
    };
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var r = e.intersectionRect; area[vids.indexOf(e.target)] = e.isIntersecting ? r.width * r.height : 0; });
      pick();
    }, { threshold: steps });
    vids.forEach(function (v) { near.observe(v); seen.observe(v); });
    d.addEventListener('visibilitychange', function () { if (!d.hidden) pick(); });
  }

  /* ── rise into view: one calm entrance per block, staggered when several arrive together ── */
  function rise() {
    var els = $$('[data-rise]'); if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) return;
    root.classList.add('is-js');
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--i', k++); e.target.classList.add('is-in'); io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -9% 0px', threshold: .06 });
    els.forEach(function (el) { io.observe(el); });
    /* safety: nothing may stay hidden if the observer never fires */
    window.addEventListener('load', function () { setTimeout(function () { els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); }); }, 1200); });
  }

  /* ── numbers count up once ── */
  function counts() {
    if (!on) return;
    $$('[data-count]').forEach(function (box) {
      var dds = $$('dd', box);
      ST.create({ trigger: box, start: 'top 82%', once: true, onEnter: function () {
        dds.forEach(function (dd, k) {
          var txt = dd.textContent, parts = txt.split(/(\d[\d,]*)/), o = { v: 0 };
          if (parts.length < 2) return;
          dd.style.minWidth = dd.offsetWidth + 'px';
          g.to(o, { v: 1, duration: 1.5, delay: .1 + k * .12, ease: 'power2.out',
            onUpdate: function () {
              dd.textContent = parts.map(function (s, j) {
                if (!(j % 2)) return s;
                var n = Math.round(+s.replace(/,/g, '') * o.v);
                return s.indexOf(',') > -1 ? n.toLocaleString('en-US') : String(n);
              }).join('');
            },
            onComplete: function () { dd.textContent = txt; dd.style.minWidth = ''; } });
        });
      } });
    });
  }

  /* ── hero: the word arrives letter by letter, the heading line by line; the layers part as you scroll ── */
  function hero() {
    var h = $('.ph'); if (!h) return;
    var word = $$('.ph-word', h), obj = $('.ph-obj img', h), nears = $$('.ph-near', h), bg = $('.ph-bg', h),
        h1 = $('.ph-h', h), soft = $$('[data-in]', h), isObj = h.classList.contains('ph-o');
    var done = function () { root.classList.add('tv-in'); };
    if (!on) { done(); return; }
    /* arriving from the home page's professions row, the object has just flown across: it must not enter twice */
    var flown = false;
    try { flown = !!obj && !!d.startViewTransition && d.referrer && new URL(d.referrer).origin === location.origin && /^\/(index(\.html)?)?$/.test(new URL(d.referrer).pathname); } catch (e) {}
    var chars = [];
    word.forEach(function (w) {
      var t = w.textContent; w.textContent = '';
      t.split('').forEach(function (ch) { var s = d.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch; w.appendChild(s); chars.push(s); });
    });
    var tl = g.timeline({ defaults: { ease: 'expo.out' }, onComplete: function () { g.set(soft, { clearProps: 'transform' }); } });
    g.set(soft, { autoAlpha: 0, y: 24 });
    done();
    if (bg && !isObj) tl.fromTo(bg, { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power3.out' }, 0);
    if (chars.length) tl.fromTo(chars, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .6, stagger: word.length > 1 ? .015 : .03, ease: 'power4.out' }, .1);
    if (obj) { g.set(obj, { x: 0, y: 0, xPercent: -50, yPercent: -50 }); if (!flown) tl.fromTo(obj, { scale: .88, y: 34 }, { scale: 1, y: 0, duration: 1.3 }, .1); }
    nears.forEach(function (n, i) { tl.fromTo(n, { autoAlpha: 0, x: i % 2 ? -90 : 90, y: 60 }, { autoAlpha: .94, x: 0, y: 0, duration: 1.4 }, .25 + i * .1); });
    var split = null;
    var lines = function () {
      if (!h1 || !window.SplitText) return null;
      try { split = new window.SplitText(h1, { type: 'lines', mask: 'lines' }); return split.lines; } catch (e) { return null; }
    };
    var go = function () {
      var ls = lines();
      if (ls && ls.length) { g.set(h1, { autoAlpha: 1, y: 0 }); tl.fromTo(ls, { yPercent: 112 }, { yPercent: 0, duration: 1, stagger: .08, onComplete: function () { try { split.revert(); } catch (e) {} } }, .3); }
      tl.to(soft.filter(function (el) { return !(ls && ls.length && el === h1); }), { autoAlpha: 1, y: 0, duration: .9, stagger: .07, ease: 'power3.out' }, .42);
    };
    if (d.fonts && d.fonts.ready) { var w8 = false, run = function () { if (!w8) { w8 = true; go(); } }; d.fonts.ready.then(run); setTimeout(run, 900); } else go();

    /* scroll: the back moves least, the near cut-out most */
    var sc = { trigger: h, start: 'top top+=' + NAV, end: 'bottom top', scrub: .5 };
    if (bg) g.fromTo(bg, { yPercent: 0 }, { yPercent: 10, ease: 'none', scrollTrigger: sc });
    /* the centred word keeps its centring whatever the rounding of its width */
    word.forEach(function (w) { if (isObj) g.set(w, { xPercent: -50, yPercent: -50, x: 0, y: 0 }); g.fromTo(w, { x: 0, y: 0 }, { x: isObj ? 0 : -60, y: isObj ? 70 : 0, ease: 'none', scrollTrigger: sc }); });
    nears.forEach(function (n, i) { g.fromTo(n, { yPercent: 0 }, { yPercent: i % 2 ? -46 : -70, ease: 'none', scrollTrigger: sc, immediateRender: false }); });
    var holder = $('.ph-obj', h);
    if (holder) g.fromTo(holder, { y: 0 }, { y: -90, ease: 'none', scrollTrigger: sc });

    /* the object is never still: it floats, and leans toward the mouse (it sways by itself on phones). No flashes. */
    if (obj) {
      var L = { t0: performance.now(), mx: 0, my: 0, sx: 0, sy: 0, last: -1e9, vis: true, amp: 0 };
      g.to(L, { amp: 1, duration: 1.4, delay: flown ? .3 : 1.1, ease: 'power2.out' });
      h.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = h.getBoundingClientRect();
        L.mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)); L.my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)); L.last = performance.now();
      }, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { L.vis = es[0].isIntersecting; }).observe(h);
      var w0 = word[0];
      g.ticker.add(function () {
        if (!L.vis || L.amp < .002) return;
        var now = performance.now(), t = (now - L.t0) / 1000, mouse = now - L.last < 2600;
        var ax = mouse ? L.mx : Math.sin(t * .62) * .55, ay = mouse ? L.my : Math.sin(t * .47 + 1.3) * .4;
        L.sx += (ax - L.sx) * .06; L.sy += (ay - L.sy) * .06;
        var bob = Math.sin(t * 1.15) * (small ? 6 : 10), ry = L.sx * 15 * L.amp, rx = -L.sy * 9 * L.amp, a = Math.sqrt(rx * rx + ry * ry);
        obj.style.translate = (L.sx * 12 * L.amp).toFixed(2) + 'px ' + ((bob + L.sy * 8) * L.amp).toFixed(2) + 'px';
        obj.style.rotate = a < .01 ? '0deg' : (rx / a).toFixed(4) + ' ' + (ry / a).toFixed(4) + ' 0 ' + a.toFixed(3) + 'deg';
        if (w0) w0.style.translate = (-L.sx * 26 * L.amp).toFixed(2) + 'px ' + (-L.sy * 12 * L.amp).toFixed(2) + 'px';
      });
    }
  }

  /* ── scroll parallax for the photograph window and the visa films ── */
  function drift() {
    if (!on) return;
    $$('.pband figure img').forEach(function (im) {
      g.fromTo(im, { yPercent: -6 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: .5 } });
    });
    $$('.vp-film').forEach(function (f) {
      var vid = $('.pw-vid', f), n = $('.vp-n', f), st = { trigger: f, start: 'top bottom', end: 'top top+=' + NAV, scrub: .4 };
      if (vid) g.fromTo(vid, { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: st });
      /* the visa number: each digit rolls up into place, one after the other, as the film arrives */
      var txt = n ? (n.textContent || '').trim() : '';
      if (txt && /^[0-9]{2,4}$/.test(txt)) {
        var sr = d.createElement('span'); sr.className = 'vp-sr'; sr.textContent = txt;
        n.textContent = ''; n.appendChild(sr);
        var bs = txt.split('').map(function (c) {
          var i = d.createElement('i'), b = d.createElement('b'); i.setAttribute('aria-hidden', 'true'); b.textContent = c; i.appendChild(b); n.appendChild(i); return b;
        });
        g.set(bs, { yPercent: 104 });
        ST.create({ trigger: f, start: 'top 68%', once: true, onEnter: function () { g.to(bs, { yPercent: 0, duration: 1.15, ease: 'expo.out', stagger: .1 }); } });
      }
    });
    $$('.pth-n').forEach(function (n) { g.fromTo(n, { yPercent: 18 }, { yPercent: 0, duration: 1.4, ease: 'expo.out' }); });
  }

  /* ── footer: the giant word rises from the bottom edge (scenes.js does this where it is loaded) ── */
  function foot() {
    if (T.f3) T.f3();                 /* the footer scene with the word TRUVIA (motion.js) */
    var b = $('.ft-big'); if (!b || T.footDone) return; T.footDone = true;
    var L = null;
    try { L = T.ftl ? T.ftl(b) : null; if (!L && T.film) T.film(b); } catch (e) { if (window.console) console.error(e); }
    if (!on) return;
    /* new footer: the camera settles back onto the harbour as the footer comes up */
    if (L && L.cam) g.fromTo(L.cam, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: L.ft, start: 'top bottom', end: 'top top', scrub: .5 } });
    g.fromTo(b, { yPercent: 58 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: d.body, scrub: .4, invalidateOnRefresh: true,
      start: function () { return ST.maxScroll(window) - b.offsetHeight * 1.15; }, end: 'max' } });
  }

  /* ── directory filter (skills assessment): works without GSAP, and with no script every authority simply shows ── */
  function filters() {
    var bs = $$('[data-filterbtn]'); if (!bs.length) return;
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-cat');
        $$('[data-auth]').forEach(function (el) { el.hidden = !(c === 'All' || el.getAttribute('data-cat') === c); });
        bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (on) ST.refresh();
      });
    });
  }

  function faq() { if (T.faq) T.faq(); }
  [films, rise, hero, counts, drift, faq, foot, filters].forEach(function (f) { try { f(); } catch (e) { root.classList.add('tv-in'); if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
