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
