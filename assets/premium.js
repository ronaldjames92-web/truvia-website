/* Truvia Consultants — premium motion layer (v2)
   GSAP + ScrollTrigger + Lenis drive the motion. Everything interactive
   (menu, reviews, FAQ, header) also works without them. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motion = hasGsap && !reduce;
  var lenis = null;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  window.__tvReady = true;
  if (motion) doc.classList.add('has-motion');
  else doc.classList.remove('js-anim', 'show-intro');

  /* ------------------------------------------------------------------ */
  /* Text splitting: wraps each word in a mask so it can slide up.       */
  /* Keeps inline elements such as <em> and <br>.                        */
  /* ------------------------------------------------------------------ */
  function splitWords(el, cls) {
    if (el.__split) return el.__split;
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var outer = document.createElement('span');
            outer.className = cls || 'w';
            var inner = document.createElement('span');
            inner.textContent = p;
            outer.appendChild(inner);
            frag.appendChild(outer);
            out.push(inner);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
    el.__split = out;
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Smooth scrolling                                                    */
  /* ------------------------------------------------------------------ */
  function initLenis() {
    if (!motion || typeof window.Lenis === 'undefined') return;
    if (!finePointer) return; // native scrolling on touch devices feels best
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToTarget(target) {
    var offset = -((document.querySelector('.hdr') || {}).offsetHeight || 72) + 1;
    if (lenis) lenis.scrollTo(target, { offset: offset, duration: 1.4 });
    else {
      var y = target.getBoundingClientRect().top + window.pageYOffset + offset;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  function initAnchors() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(t);
      if (history.replaceState) history.replaceState(null, '', id);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Header: solid after the hero starts scrolling, hides on the way    */
  /* down and returns on the way up.                                     */
  /* ------------------------------------------------------------------ */
  function initHeader() {
    var hdr = $('.hdr');
    var bar = $('.progress i');
    if (!hdr) return;
    var last = 0;
    function onScroll() {
      var y = window.pageYOffset || doc.scrollTop;
      hdr.classList.toggle('is-solid', y > 40);
      if (!doc.classList.contains('menu-open')) {
        hdr.classList.toggle('is-hidden', y > 500 && y > last + 2);
        if (y < last - 2) hdr.classList.remove('is-hidden');
      }
      last = y;
      if (bar) {
        var h = doc.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------------ */
  /* Full-screen menu (phones / tablets)                                 */
  /* ------------------------------------------------------------------ */
  var menuEl, burger;
  function openMenu() {
    if (!menuEl) return;
    menuEl.classList.add('is-open');
    doc.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close menu');
    $('.hdr').classList.remove('is-hidden');
    if (lenis) lenis.stop();
    if (motion) {
      gsap.fromTo($$('.menu__item, .menu__foot > *', menuEl), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .05, delay: .25 });
    }
  }
  function closeMenu() {
    if (!menuEl || !menuEl.classList.contains('is-open')) return;
    menuEl.classList.remove('is-open');
    doc.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    if (lenis) lenis.start();
  }
  function initMenu() {
    menuEl = $('#menu');
    burger = $('.hdr__burger');
    if (!menuEl || !burger) return;
    burger.addEventListener('click', function () {
      menuEl.classList.contains('is-open') ? closeMenu() : openMenu();
    });
    $$('.menu__top[data-toggle]', menuEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.parentNode;
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1100) closeMenu(); });
  }

  /* ------------------------------------------------------------------ */
  /* Hero: rotating "latest client results"                              */
  /* ------------------------------------------------------------------ */
  function initResults() {
    var items = $$('.results__item');
    if (items.length < 2) return;
    var i = 0;
    items[0].classList.add('is-on');
    setInterval(function () {
      var cur = items[i];
      cur.classList.remove('is-on');
      cur.classList.add('is-off');
      i = (i + 1) % items.length;
      var nxt = items[i];
      nxt.classList.remove('is-off');
      void nxt.offsetWidth;
      nxt.classList.add('is-on');
      setTimeout(function () { cur.classList.remove('is-off'); }, 950);
    }, 3800);
  }

  /* ------------------------------------------------------------------ */
  /* Reviews slider                                                      */
  /* ------------------------------------------------------------------ */
  function initVoices() {
    var stage = $('.voices__stage');
    if (!stage) return;
    var quotes = $$('.quote', stage);
    var countEl = $('.voices__count b');
    var line = $('.voices__line i');
    var idx = 0, DUR = 8000, elapsed = 0, lastT = 0, raf = null, paused = false;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function show(n) {
      idx = (n + quotes.length) % quotes.length;
      quotes.forEach(function (q, k) {
        q.classList.toggle('is-active', k === idx);
        q.setAttribute('aria-hidden', k === idx ? 'false' : 'true');
      });
      if (countEl) countEl.textContent = pad(idx + 1);
      if (motion) {
        var words = splitWords($('blockquote p', quotes[idx]));
        gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .012, overwrite: true });
      }
      restart();
    }
    function tick(t) {
      var dt = lastT ? t - lastT : 0;
      lastT = t;
      if (!paused) elapsed += dt;
      var p = Math.min(1, elapsed / DUR);
      if (line) line.style.transform = 'scaleX(' + p + ')';
      if (p >= 1) { show(idx + 1); return; }
      raf = requestAnimationFrame(tick);
    }
    function restart() {
      cancelAnimationFrame(raf);
      elapsed = 0; lastT = 0;
      if (line) line.style.transform = 'scaleX(0)';
      if (!reduce) raf = requestAnimationFrame(tick);
    }
    var prev = $('.voices__prev'), next = $('.voices__next');
    if (prev) prev.addEventListener('click', function () { show(idx - 1); });
    if (next) next.addEventListener('click', function () { show(idx + 1); });
    stage.addEventListener('mouseenter', function () { paused = true; });
    stage.addEventListener('mouseleave', function () { paused = false; });
    // swipe
    var sx = null;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 45) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
    // only run the timer while the section is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (x) { paused = !x.isIntersecting; });
      }, { threshold: .2 }).observe(stage);
    }
    quotes.forEach(function (q, k) { q.setAttribute('aria-hidden', k === 0 ? 'false' : 'true'); });
    restart();
  }

  /* ------------------------------------------------------------------ */
  /* FAQ: smooth open / close on <details>                               */
  /* ------------------------------------------------------------------ */
  function initFaq() {
    $$('.qa').forEach(function (d) {
      var sum = $('summary', d), body = $('.qa__a', d);
      sum.addEventListener('click', function (e) {
        if (reduce) return;
        e.preventDefault();
        if (d.open) {
          var h = body.offsetHeight;
          body.style.height = h + 'px';
          requestAnimationFrame(function () {
            body.style.transition = 'height .55s cubic-bezier(.16,1,.3,1)';
            body.style.height = '0px';
          });
          setTimeout(function () { d.open = false; body.style.cssText = ''; refresh(); }, 560);
        } else {
          d.open = true;
          var t = body.scrollHeight;
          body.style.height = '0px';
          requestAnimationFrame(function () {
            body.style.transition = 'height .7s cubic-bezier(.16,1,.3,1)';
            body.style.height = t + 'px';
          });
          setTimeout(function () { body.style.cssText = ''; refresh(); }, 720);
        }
      });
    });
  }
  function refresh() { if (hasGsap) ScrollTrigger.refresh(); }

  /* ------------------------------------------------------------------ */
  /* Custom cursor + magnetic buttons (mouse / trackpad only)           */
  /* ------------------------------------------------------------------ */
  function initCursor() {
    if (!motion || !finePointer) return;
    var c = $('.cursor');
    if (!c) return;
    doc.classList.add('has-cursor');
    var dot = $('.cursor__dot', c), ring = $('.cursor__ring', c), label = $('.cursor__label', c);
    var dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    var rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    window.addEventListener('mousemove', function (e) { if (!c.classList.contains('is-live')) { gsap.set([dot, ring], { x: e.clientX, y: e.clientY }); c.classList.add('is-live'); } dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('mouseover', function (e) {
      var v = e.target.closest('[data-cursor]');
      var l = e.target.closest('a, button, summary, select, input, textarea, label');
      c.classList.toggle('is-view', !!v);
      c.classList.toggle('is-link', !v && !!l);
      if (v) label.textContent = v.getAttribute('data-cursor');
    });
    document.documentElement.addEventListener('mouseleave', function () { c.classList.remove('is-live'); });
  }

  function initMagnetic() {
    if (!motion || !finePointer) return;
    $$('.magnetic').forEach(function (el) {
      var xTo = gsap.quickTo(el, 'x', { duration: .8, ease: 'elastic.out(1, .4)' });
      var yTo = gsap.quickTo(el, 'y', { duration: .8, ease: 'elastic.out(1, .4)' });
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .3);
        yTo((e.clientY - r.top - r.height / 2) * .4);
      });
      el.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Intro: logo curtain on the first visit of a session, then hero      */
  /* ------------------------------------------------------------------ */
  function heroIntro(delay) {
    var tl = gsap.timeline({ delay: delay || 0, onComplete: function () { doc.classList.remove('js-anim'); } });
    tl.fromTo('.hero__media img', { scale: 1.25 }, { scale: 1, duration: 2.6, ease: 'expo.out' }, 0)
      .to('.hero__title .line > span', { y: 0, yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: .1 }, .1)
      .fromTo('.hero__eyebrow', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, .3)
      .fromTo('.hero__foot', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out' }, .55)
      .fromTo('.hdr', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform,opacity' }, .4)
      .fromTo('.hero__scroll', { opacity: 0 }, { opacity: 1, duration: 1 }, 1);
    gsap.set('.hero__title .line > span', { yPercent: 105 });
    // safety net: never leave the hero hidden (e.g. if animation frames are paused)
    setTimeout(function () { if (tl.progress() < 1) tl.progress(1); }, 4500);
    return tl;
  }

  function runIntro() {
    var loader = $('.loader');
    if (!motion) return;
    if (!doc.classList.contains('show-intro') || !loader) { heroIntro(.05); return; }
    try { sessionStorage.setItem('tv_intro', '1'); } catch (e) {}
    if (lenis) lenis.stop();
    var counter = { v: 0 };
    var countEl = $('.loader__count');
    var tl = gsap.timeline();
    tl.to('.loader__word i', { y: 0, duration: 1.1, ease: 'expo.out', stagger: .07 }, .1)
      .to('.loader__tag', { opacity: 1, duration: .8 }, .6)
      .to('.loader__bar i', { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0)
      .to(counter, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: function () { countEl.textContent = Math.round(counter.v); } }, 0)
      .to('.loader__word i', { yPercent: -105, duration: .8, ease: 'expo.in', stagger: .04 }, 1.75)
      .to('.loader__tag, .loader__bar, .loader__count', { opacity: 0, duration: .4 }, 1.75)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 2.25)
      .add(function () { heroIntro(0); }, 2.45)
      .add(function () { doc.classList.remove('show-intro'); loader.remove(); if (lenis) lenis.start(); }, 3.4);
    setTimeout(function () { if (tl.progress() < 1) tl.progress(1); }, 6000);
  }

  /* ------------------------------------------------------------------ */
  /* Scroll-driven motion                                                */
  /* ------------------------------------------------------------------ */
  function initScrollMotion() {
    if (!motion) return;
    gsap.registerPlugin(ScrollTrigger);
    var mm = gsap.matchMedia();

    // hero drifts and dims as it leaves
    gsap.to('.hero__media img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__inner', { y: -80, opacity: .15, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });

    // ticker: endless loop that speeds up with scroll velocity
    var track = $('.ticker__track');
    if (track) {
      var loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
      var dir = 1;
      ScrollTrigger.create({
        trigger: '.ticker', start: 'top bottom', end: 'bottom top',
        onUpdate: function (self) {
          var v = self.getVelocity();
          dir = v < 0 ? -1 : 1;
          gsap.to(loop, { timeScale: dir * Math.min(5, 1 + Math.abs(v) / 400), duration: .3, overwrite: true });
          gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .3, overwrite: false });
        }
      });
    }

    // headings: words rise out of masks
    $$('[data-split]').forEach(function (el) {
      var words = splitWords(el);
      gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .045, scrollTrigger: { trigger: el, start: 'top 86%' } });
    });

    // manifesto: words light up as you read down the page
    var st = $('.intro__statement');
    if (st) {
      var sw = splitWords(st, 'sw');
      sw.forEach(function (s) { s.parentNode.classList.add('sw'); });
      gsap.fromTo($$('.sw', st), { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    }

    // generic fade-up
    $$('[data-reveal]').forEach(function (el) {
      gsap.fromTo(el, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, ease: 'expo.out', delay: parseFloat(el.getAttribute('data-reveal')) || 0, scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    // counters
    $$('[data-count]').forEach(function (el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var dec = (el.getAttribute('data-count').split('.')[1] || '').length;
      var o = { v: 0 };
      el.textContent = (0).toFixed(dec);
      gsap.to(o, {
        v: end, duration: 2.2, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' },
        onUpdate: function () { el.textContent = dec ? o.v.toFixed(dec) : Math.round(o.v).toLocaleString('en-US'); }
      });
    });

    // lines that draw in
    $$('.why__item').forEach(function (el) {
      gsap.from(el.querySelectorAll('.why__n, h3, p'), { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    // image reveals with inner parallax
    $$('[data-img]').forEach(function (el) {
      var img = el.querySelector('img');
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } });
      if (img) {
        gsap.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
        gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    });

    // footer wordmark letters
    var mark = $('.ftr__mark');
    if (mark) {
      gsap.from($$('span', mark), { yPercent: 100, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: mark, start: 'top 95%' } });
    }

    // MARA seal floats a touch
    gsap.to('.mara__img img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.mara', start: 'top bottom', end: 'bottom top', scrub: true } });

    mm.add('(min-width: 1024px)', function () {
      // pathways: pinned horizontal scroll
      var paths = $('.paths');
      var trackP = $('.paths__track');
      var bar = $('.paths__progress i');
      if (paths && trackP) {
        var dist = function () { return Math.max(0, trackP.scrollWidth - window.innerWidth); };
        gsap.to(trackP, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: {
            trigger: paths, start: 'top top', end: function () { return '+=' + dist(); },
            pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: function (self) { if (bar) bar.style.transform = 'scaleX(' + self.progress + ')'; }
          }
        });
        $$('.pcard', trackP).forEach(function (card, k) {
          gsap.from(card, { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', delay: k * .08, scrollTrigger: { trigger: paths, start: 'top 70%' } });
        });
      }

      // cinematic reveal: the photo opens up to full screen
      var cine = $('.cine');
      if (cine) {
        var tl = gsap.timeline({ scrollTrigger: { trigger: cine, start: 'top top', end: '+=140%', pin: '.cine__stage', scrub: 1 } });
        tl.fromTo('.cine__frame', { clipPath: 'inset(24% 32% 24% 32% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', duration: 1 }, 0)
          .fromTo('.cine__frame img', { scale: 1.35 }, { scale: 1, ease: 'none', duration: 1 }, 0)
          .fromTo('.cine__title .l', { xPercent: 0 }, { xPercent: -14, ease: 'none', duration: 1 }, 0)
          .fromTo('.cine__title .r', { xPercent: 0 }, { xPercent: 14, ease: 'none', duration: 1 }, 0)
          .fromTo('.cine__title', { color: '#0A1322' }, { color: '#F3EEE5', ease: 'none', duration: .18 }, .3)
          .fromTo('.cine__title em', { color: '#A8874A' }, { color: '#D2B67F', ease: 'none', duration: .18 }, .3)
          .fromTo('.cine__cap', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .25 }, .78);
      }
    });

    mm.add('(max-width: 1023px)', function () {
      var f = $('.cine__frame');
      if (f) {
        gsap.fromTo(f, { clipPath: 'inset(12% 10% 12% 10% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 90%', end: 'top 20%', scrub: true } });
      }
    });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ------------------------------------------------------------------ */
  function init() {
    initLenis();
    initAnchors();
    initHeader();
    initMenu();
    initResults();
    initVoices();
    initFaq();
    initCursor();
    initMagnetic();
    initScrollMotion();
    if (motion) runIntro();
    if (location.hash && document.querySelector(location.hash)) {
      setTimeout(function () { scrollToTarget(document.querySelector(location.hash)); }, 600);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
