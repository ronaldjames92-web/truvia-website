/* Truvia — destination hero. Switches Australia / Canada / New Zealand:
   the photo scene, the country name behind the landmark, the one-line text and
   the links change together. Works by tap, swipe, arrow keys, the tabs, and a
   slow auto-advance. */
(function () {
  'use strict';
  var root = document.getElementById('dhero');
  if (!root) return;

  var ORDER = ['au', 'ca', 'nz'];
  var HOLD = 7000;                      // ms each destination stays before auto-advancing
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function all(sel, ctx) { return [].slice.call((ctx || root).querySelectorAll(sel)); }

  var stage = root.querySelector('.dh-stage');
  var tabs = all('.dh-tab');
  var scenes = {};
  ORDER.forEach(function (d) {
    var el = root.querySelector('.dh-scene[data-bg="' + d + '"]');
    scenes[d] = { el: el, move: el.querySelector('.dh-move'), word: el.querySelector('.dh-word-in') };
  });
  var idx = 0, lock = false, fillAnim = null, bgAnim = null;
  var pauses = {};

  /* ── the country name is split into letters so they can rise one by one ── */
  all('.dh-word').forEach(function (w) {
    var n = 0;
    all('.w', w).forEach(function (part) {
      var t = part.textContent; part.textContent = '';
      for (var i = 0; i < t.length; i++) {
        var l = document.createElement('span');
        l.className = 'l'; l.textContent = t.charAt(i); l.style.setProperty('--i', n++);
        part.appendChild(l);
      }
    });
  });

  /* ── photos of the other destinations are fetched after the first is showing ── */
  function hydrate(d) {
    all('img[data-src]', scenes[d].el).forEach(function (im) {
      if (im.getAttribute('data-srcset')) im.srcset = im.getAttribute('data-srcset');
      im.src = im.getAttribute('data-src');
      im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
    });
  }

  /* ── switching ── */
  function setOn(sel, d) {
    all(sel).forEach(function (el) { el.classList.toggle('is-on', el.getAttribute('data-d') === d); });
  }

  function go(n, dir) {
    n = (n + ORDER.length) % ORDER.length;
    if (n === idx || lock) return;
    lock = true; setTimeout(function () { lock = false; }, reduce ? 150 : 650);
    var d = ORDER[n], pd = ORDER[idx];
    idx = n;
    root.setAttribute('data-dest', d);
    hydrate(d);

    setOn('.dh-sub', d); setOn('.dh-list', d);
    all('.dh-btn-2').forEach(function (b) { b.hidden = b.getAttribute('data-d') !== d; });
    tabs.forEach(function (t, i) { t.setAttribute('aria-current', i === n ? 'true' : 'false'); });

    // the next photo opens as a circle from the landmark; its name rises behind it
    var inc = scenes[d].el, prev = scenes[pd].el;
    if (bgAnim) { bgAnim.onfinish = null; bgAnim.cancel(); bgAnim = null; }
    ORDER.forEach(function (k) {
      var s = scenes[k].el;
      if (s !== inc && s !== prev) s.classList.remove('is-on');
      s.style.zIndex = s === inc ? 2 : 1;
    });
    inc.classList.add('is-on');
    if (!reduce && inc.animate) {
      bgAnim = reveal(inc, 1250);
      bgAnim.onfinish = function () { if (idx === n) prev.classList.remove('is-on'); };
    } else prev.classList.remove('is-on');

    startProgress();
  }

  function reveal(scene, ms) {
    var r = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
    var cx = '50%';
    var cy = ((s.top + s.height * 0.62 - r.top) / r.height * 100).toFixed(1) + '%';
    return scene.animate(
      [{ clipPath: 'circle(0% at ' + cx + ' ' + cy + ')' }, { clipPath: 'circle(150% at ' + cx + ' ' + cy + ')' }],
      { duration: ms, easing: 'cubic-bezier(.65,0,.2,1)' }
    );
  }

  /* ── auto-advance, shown as the line filling above the active tab ── */
  function startProgress() {
    if (fillAnim) { fillAnim.onfinish = null; fillAnim.cancel(); fillAnim = null; }
    all('.dh-fill').forEach(function (f) { f.style.transform = ''; });
    var fill = tabs[idx].querySelector('.dh-fill');
    if (reduce || !fill.animate) { fill.style.transform = 'scaleX(1)'; return; }
    fillAnim = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: HOLD, fill: 'forwards' });
    fillAnim.onfinish = function () { go(idx + 1, 1); };
    if (isPaused()) fillAnim.pause();
  }
  function isPaused() { for (var k in pauses) if (pauses[k]) return true; return false; }
  function pause(why, on) {
    pauses[why] = on;
    if (!fillAnim) return;
    if (isPaused()) fillAnim.pause(); else if (fillAnim.playState === 'paused') fillAnim.play();
  }

  /* ── controls ── */
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i, i > idx ? 1 : -1); }); });
  all('.dh-arrow').forEach(function (a) {
    a.addEventListener('click', function () { var s = a.getAttribute('data-step') === '-1' ? -1 : 1; go(idx + s, s); });
  });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') go(idx + 1, 1);
    else if (e.key === 'ArrowLeft') go(idx - 1, -1);
  });
  root.addEventListener('focusin', function () { pause('focus', true); });
  root.addEventListener('focusout', function () { pause('focus', false); });
  if (finePointer) {
    all('.dh-copy,.dh-side,.dh-bar').forEach(function (el) {
      el.addEventListener('pointerenter', function () { pause('hover', true); });
      el.addEventListener('pointerleave', function () { pause('hover', false); });
    });
  }
  document.addEventListener('visibilitychange', function () { pause('hidden', document.hidden); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { pause('offscreen', !en[0].isIntersecting); }, { threshold: 0.3 }).observe(root);
  }

  /* swipe / drag across the photo */
  var drag = null, dragX = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, on: false };
    pause('drag', true);
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { endDrag(false); return; }   // vertical: let the page scroll
      drag.on = true; stage.classList.add('is-drag');
    }
    drag.dx = dx;
    if (!reduce) { dragX = Math.max(-12, Math.min(12, dx * 0.05)); kick(); }
  }, { passive: true });
  function endDrag(commit) {
    if (!drag) return;
    var d = drag; drag = null;
    stage.classList.remove('is-drag'); pause('drag', false);
    dragX = 0; kick();
    if (commit && d.on && Math.abs(d.dx) > 46) { var s = d.dx < 0 ? 1 : -1; go(idx + s, s); }
  }
  window.addEventListener('pointerup', function () { endDrag(true); });
  window.addEventListener('pointercancel', function () { endDrag(false); });

  /* ── depth: the photo and the name shift against each other with the mouse,
        and the name sinks behind the landmark as the page scrolls ── */
  var tx = 0, ty = 0, cx = 0, cy = 0, sx = 0, raf = 0, scrollShift = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07; sx += (dragX - sx) * 0.18;
    var s = scenes[ORDER[idx]];
    if (s.move) s.move.style.transform = 'translate3d(' + (-cx * 9 + sx).toFixed(2) + 'px,' + (-cy * 5).toFixed(2) + 'px,0)';
    if (s.word) s.word.style.transform = 'translate3d(' + (cx * 13).toFixed(2) + 'px,' + (cy * 5 + scrollShift).toFixed(2) + 'px,0)';
    raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002 || Math.abs(dragX - sx) > 0.05) ? requestAnimationFrame(frame) : 0;
  }
  if (!reduce) {
    if (finePointer) {
      root.addEventListener('pointermove', function (e) {
        var r = root.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        kick();
      }, { passive: true });
      root.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    }
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      if (y > root.offsetHeight + 200) return;
      scrollShift = y * 0.14;
      kick();
    }, { passive: true });
  }

  /* ── start ── */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      root.classList.add('is-ready');
      var first = scenes[ORDER[0]].el;
      if (!reduce && first.animate) reveal(first, 1400);
      startProgress();
    });
  });
  // fetch the other photos once the page has settled, well before the first switch
  var later = function () { ORDER.slice(1).forEach(hydrate); };
  if (document.readyState === 'complete') setTimeout(later, 600);
  else window.addEventListener('load', function () { setTimeout(later, 600); });
})();
