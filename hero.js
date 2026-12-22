/* Truvia — destination hero. Switches Australia / Canada / New Zealand:
   colour scene, giant word, centre picture and floating pieces change together.
   Works by tap, swipe, arrow keys, the tabs, and a slow auto-advance. */
(function () {
  'use strict';
  var root = document.getElementById('dhero');
  if (!root) return;

  var ORDER = ['au', 'ca', 'nz'];
  var HOLD = 7000;                      // ms each destination stays before auto-advancing
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mobileMq = window.matchMedia('(max-width: 860px)');

  /* Real destination pictures go here (transparent PNG/WebP). While a value is
     empty the plain stand-in passport already in the page is shown instead. */
  var PICTURES = { au: '', ca: '', nz: '' };

  /* Floating pieces. x / y are % of the stage, s is size, r rotation, z depth
     (bigger = nearer = moves more), b blur for depth of field, f = in front. */
  var PIECES = {
    au: [
      { x: -14, y: 20, s: 9,  r: -28, z: 14, b: 0 },
      { x: 112, y: 14, s: 12, r: 36,  z: 26, b: 0, f: 1 },
      { x: 4,   y: 84, s: 15, r: 64,  z: 40, b: 3, f: 1, m: 1 },
      { x: 94,  y: 80, s: 8,  r: -50, z: 12, b: 0 },
      { x: 30,  y: 6,  s: 6,  r: 110, z: 8,  b: 1.5 },
      { x: 106, y: 60, s: 7,  r: 18,  z: 18, b: 0, m: 1 },
      { x: -6,  y: 60, s: 6,  r: 140, z: 10, b: 1.5, m: 1 }
    ],
    ca: [
      { x: -12, y: 22, s: 11, r: -18, z: 16, b: 0 },
      { x: 110, y: 16, s: 14, r: 24,  z: 28, b: 0, f: 1 },
      { x: 6,   y: 86, s: 17, r: 40,  z: 40, b: 3, f: 1, m: 1 },
      { x: 96,  y: 82, s: 9,  r: -32, z: 12, b: 0 },
      { x: 28,  y: 5,  s: 7,  r: 70,  z: 8,  b: 1.5 },
      { x: 106, y: 60, s: 8,  r: 12,  z: 18, b: 0, m: 1 },
      { x: -6,  y: 60, s: 7,  r: 150, z: 10, b: 1.5, m: 1 }
    ],
    nz: [
      { x: -12, y: 22, s: 13, r: -40, z: 16, b: 0 },
      { x: 112, y: 16, s: 16, r: 30,  z: 28, b: 0, f: 1 },
      { x: 4,   y: 86, s: 19, r: 58,  z: 40, b: 3, f: 1, m: 1 },
      { x: 96,  y: 82, s: 11, r: -60, z: 12, b: 0 },
      { x: 30,  y: 5,  s: 8,  r: 100, z: 8,  b: 1.5 },
      { x: 106, y: 60, s: 9,  r: 14,  z: 18, b: 0, m: 1 },
      { x: -6,  y: 60, s: 8,  r: 150, z: 10, b: 1.5, m: 1 }
    ]
  };

  /* Stand-in shapes for the pieces (gum leaf, maple leaf, fern frond). */
  function fern(c1) {
    var s = '<path d="M0 46 Q4 0 0 -46" fill="none" stroke="' + c1 + '" stroke-width="2.2" stroke-linecap="round"/>';
    for (var i = 0; i < 9; i++) {
      var y = 38 - i * 9.5, w = 17 - i * 1.5;
      s += '<ellipse cx="' + (w / 2 + 2) + '" cy="' + y + '" rx="' + w / 2 + '" ry="3.4" transform="rotate(-28 2 ' + y + ')" fill="' + c1 + '"/>';
      s += '<ellipse cx="' + (-w / 2 - 2) + '" cy="' + y + '" rx="' + w / 2 + '" ry="3.4" transform="rotate(28 -2 ' + y + ')" fill="' + c1 + '"/>';
    }
    return s;
  }
  var SHAPES = {
    au: function (i) {
      var c = ['#7C9A63', '#A8BD86', '#5E7C4C'][i % 3];
      return '<path d="M0 -48 C19 -22 17 22 0 48 C-17 22 -19 -22 0 -48Z" fill="' + c + '"/><path d="M0 -44 Q3 0 0 44" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.4"/>';
    },
    ca: function (i) {
      var c = ['#FFD9A0', '#FFB45C', '#FFE8C4'][i % 3];
      return '<path d="M0 -46 L8 -28 L20 -34 L16 -10 L30 -20 L34 -8 L46 -6 L32 10 L36 18 L11 22 L13 38 L2 36 L1 48 L-1 48 L-2 36 L-13 38 L-11 22 L-36 18 L-32 10 L-46 -6 L-34 -8 L-30 -20 L-16 -10 L-20 -34 L-8 -28Z" fill="' + c + '"/>';
    },
    nz: function (i) { return fern(['#BFE8C7', '#8FD3A2', '#E2F5E4'][i % 3]); }
  };

  function all(sel, ctx) { return [].slice.call((ctx || root).querySelectorAll(sel)); }
  function byDest(sel, d) { return root.querySelector(sel + '[data-d="' + d + '"]'); }

  var stage = root.querySelector('.dh-stage');
  var back = root.querySelector('.dh-pieces.is-back');
  var front = root.querySelector('.dh-pieces.is-front');
  var wordBox = root.querySelector('.dh-word');
  var words = all('.dh-word-item');
  var tabs = all('.dh-tab');
  var idx = 0, lock = false, fillAnim = null, bgAnim = null;
  var pauses = {};

  /* ── build: letters, pieces, pictures ── */
  words.forEach(function (w) {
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

  ORDER.forEach(function (d) {
    PIECES[d].forEach(function (p, i) {
      var el = document.createElement('div');
      el.className = 'dh-piece' + (d === ORDER[0] ? ' is-on' : '') + (p.m ? ' m-hide' : '');
      el.setAttribute('data-d', d); el.setAttribute('data-z', p.z);
      el.style.cssText = '--x:' + p.x + '%;--mx:' + Math.round(6 + (p.x + 14) / 126 * 88) + '%;--y:' + p.y + '%;--s:' + p.s + ';--r:' + p.r + 'deg;--i:' + i + ';--b:' + (p.b || 0) + 'px;--d:' + (6 + (i % 4) * 1.3) + 's;' + (p.b > 2 ? '--o:.85;' : '');
      el.innerHTML = '<div class="dh-piece-in"><div class="dh-piece-f"><svg viewBox="-50 -50 100 100" aria-hidden="true">' + SHAPES[d](i) + '</svg></div></div>';
      (p.f ? front : back).appendChild(el);
    });
    if (PICTURES[d]) {
      var bob = byDest('.dh-item', d).querySelector('.dh-bob');
      var img = new Image();
      img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.onload = function () { bob.innerHTML = ''; bob.appendChild(img); };
      img.src = PICTURES[d];
    }
  });
  var pieces = all('.dh-piece');

  /* ── the giant word always fills the width, whatever the screen ── */
  function fitWords() {
    var mobile = mobileMq.matches;
    var maxW = root.clientWidth * (mobile ? 0.95 : 0.93);
    var maxH = stage.clientHeight * (mobile ? 0.66 : 0.44);
    words.forEach(function (w) {
      w.style.fontSize = '100px';
      var k = Math.min(maxW / w.offsetWidth, maxH / w.offsetHeight);
      w.style.fontSize = Math.floor(100 * k) + 'px';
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
    var prev = idx, d = ORDER[n], pd = ORDER[prev];
    idx = n; dir = dir || 1;
    root.setAttribute('data-dest', d);

    // word: old letters leave upwards, new ones rise in
    words.forEach(function (w) {
      var wd = w.getAttribute('data-d');
      w.classList.remove('is-out');
      if (wd === pd) { w.classList.remove('is-on'); w.classList.add('is-out'); setTimeout(function () { w.classList.remove('is-out'); }, 900); }
      else w.classList.toggle('is-on', wd === d);
    });

    // centre picture: turns out one side, the next turns in from the other
    var inc = byDest('.dh-item', d), out = byDest('.dh-item', pd);
    inc.style.transition = 'none';
    inc.setAttribute('data-side', dir > 0 ? 'r' : 'l');
    void inc.offsetWidth;
    inc.style.transition = '';
    out.setAttribute('data-side', dir > 0 ? 'l' : 'r');
    out.classList.remove('is-on');
    inc.classList.add('is-on');
    all('.dh-par').forEach(function (p) { p.style.transform = ''; });

    setOn('.dh-piece', d); setOn('.dh-sub', d); setOn('.dh-list', d);
    all('.dh-btn-2').forEach(function (b) { b.hidden = b.getAttribute('data-d') !== d; });
    tabs.forEach(function (t, i) { t.setAttribute('aria-current', i === n ? 'true' : 'false'); });

    // colour scene opens as a circle from the centre of the picture
    var layers = all('.dh-bg-layer'), incBg = byDest('.dh-bg-layer', d) || root.querySelector('.dh-bg-layer[data-bg="' + d + '"]');
    var prevBg = root.querySelector('.dh-bg-layer[data-bg="' + pd + '"]');
    if (bgAnim) { bgAnim.cancel(); bgAnim = null; }
    layers.forEach(function (l) { if (l !== incBg && l !== prevBg) l.classList.remove('is-on'); l.style.zIndex = l === incBg ? 2 : 1; });
    incBg.classList.add('is-on');
    if (!reduce && incBg.animate) {
      bgAnim = revealBg(incBg, 1150);
      bgAnim.onfinish = function () { if (idx === n) prevBg.classList.remove('is-on'); };
    } else prevBg.classList.remove('is-on');

    startProgress();
  }

  function revealBg(layer, ms) {
    var r = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
    var cx = ((s.left + s.width / 2 - r.left) / r.width * 100).toFixed(1) + '%';
    var cy = ((s.top + s.height / 2 - r.top) / r.height * 100).toFixed(1) + '%';
    return layer.animate(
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

  /* swipe / drag on the picture */
  var drag = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, on: false, par: byDest('.dh-item', ORDER[idx]).querySelector('.dh-par') };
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
    if (!reduce) drag.par.style.transform = 'translate3d(' + dx * 0.35 + 'px,0,0) rotateY(' + Math.max(-28, Math.min(28, dx * 0.09)) + 'deg)';
  }, { passive: true });
  function endDrag(commit) {
    if (!drag) return;
    var d = drag; drag = null;
    stage.classList.remove('is-drag'); pause('drag', false);
    if (commit && d.on && Math.abs(d.dx) > 46) { var s = d.dx < 0 ? 1 : -1; go(idx + s, s); }
    else if (d.on) {
      d.par.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)'; d.par.style.transform = '';
      setTimeout(function () { d.par.style.transition = ''; }, 520);
    }
  }
  window.addEventListener('pointerup', function () { endDrag(true); });
  window.addEventListener('pointercancel', function () { endDrag(false); });

  /* ── depth: layers follow the mouse (desktop) and the word drifts on scroll ── */
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  function frame() {
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
    pieces.forEach(function (p) {
      var z = +p.getAttribute('data-z');
      p.style.transform = 'translate3d(' + (-cx * z).toFixed(2) + 'px,' + (-cy * z * 0.7).toFixed(2) + 'px,0)';
    });
    if (!drag) {
      var par = byDest('.dh-item', ORDER[idx]).querySelector('.dh-par');
      par.style.transform = 'translate3d(' + (-cx * 10).toFixed(2) + 'px,' + (-cy * 7).toFixed(2) + 'px,0) rotateY(' + (cx * 7).toFixed(2) + 'deg) rotateX(' + (-cy * 5).toFixed(2) + 'deg)';
    }
    wordBox.style.transform = 'translate3d(' + (cx * 9).toFixed(2) + 'px,' + (cy * 6 + scrollShift).toFixed(2) + 'px,0)';
    raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(frame) : 0;
  }
  var scrollShift = 0;
  if (!reduce) {
    if (finePointer) {
      root.addEventListener('pointermove', function (e) {
        var r = root.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!raf) raf = requestAnimationFrame(frame);
      }, { passive: true });
      root.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(frame); });
    }
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      if (y > root.offsetHeight + 200) return;
      scrollShift = y * 0.16;
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
  }

  /* ── start ── */
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitWords, 120); });
  fitWords();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      root.classList.add('is-ready');
      var first = root.querySelector('.dh-bg-layer.is-on');
      if (first && !reduce && first.animate) revealBg(first, 1300);
      startProgress();
    });
  });
})();
