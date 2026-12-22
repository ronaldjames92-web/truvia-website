/* Truvia — occupation rail (homepage).
   Work garments hang side-on from a rail. The rail drags, swipes and drifts with the page scroll;
   the garment under the mouse (or, on phones, the one in the middle) turns to face you and its
   name appears as the giant word behind. A click opens a dark stage with that garment lit.
   Without GSAP, or with "reduce motion", none of this runs and the plain row in the page stays. */
(function () {
  'use strict';
  var root = document.getElementById('rail'), dlg = document.getElementById('rail-detail');
  if (!root) return;
  var g = window.gsap, T = window.Truvia || {};
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  if (!g || T.reduce || mq('(prefers-reduced-motion: reduce)')) return;

  var ST = window.ScrollTrigger;
  var q = function (s, p) { return (p || root).querySelector(s); };
  var track = q('.rk-track'), wordEl = q('.rk-word'), near = q('.rk-near'),
      nowN = q('.rk-now-n'), nowT = q('.rk-now-t'), nowS = q('.rk-now-s');
  var originals = [].slice.call(track.querySelectorAll('.rk-item')), N0 = originals.length;
  if (!N0 || !wordEl) return;
  var fine = mq('(hover: hover) and (pointer: fine)');
  var idleT = nowT.textContent, idleWord = wordEl.textContent.replace(/\s+/g, ' ').trim();
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var num = function (el, p, d) { var v = parseFloat(el.style.getPropertyValue(p)); return isNaN(v) ? d : v; };

  var data = originals.map(function (el, k) {
    var more = q('.rk-more', el), dt = q('dt', more), dd = q('dd', more);
    return { k: k, name: q('.rk-name', el).textContent, word: el.getAttribute('data-word') || q('.rk-name', el).textContent,
      href: q('.rk-a', el).getAttribute('href'), lit: el.getAttribute('data-lit') || '124,134,150',
      h: q('h3', more).textContent, p: q('p', more).textContent, fl: dt ? dt.textContent : '', fv: dd ? dd.textContent : '' };
  });

  root.classList.add('js');
  wordEl.textContent = '';

  var items = [], S = { off: 0, drift: 0 }, W = 0, gh = 0, gap = 0, total = 0, wrap = null;
  var dirty = true, centerMode = false, active = null, live = false, introDone = false, isOpen = false, opening = false;
  function mark() { dirty = true; }

  function mkItem(el, k, clone) {
    var it = { el: el, k: k, clone: clone, a: q('.rk-a', el), hang: q('.rk-hang', el), side: q('.rk-side', el), front: q('.rk-front', el),
      push: 0, x0: 0, len: num(el, '--len', 1), rs: num(el, '--rs', .3), rf: num(el, '--rf', .75) };
    el.style.setProperty('--sf', (0.78 + ((k * 37 + items.length * 13) % 10) / 22).toFixed(2));
    it.setX = g.quickSetter(el, 'x', 'px');
    // the turn: side view swings edge-on, front view swings in from edge-on
    it.tl = g.timeline({ paused: true })
      .to(it.side, { rotationY: -90, duration: .24, ease: 'power2.in' })
      .set(it.side, { autoAlpha: 0 })
      .set(it.front, { autoAlpha: 1 }, '<')
      .fromTo(it.front, { rotationY: 90 }, { rotationY: 0, duration: .46, ease: 'power3.out', immediateRender: false });
    el._rk = it;
    return it;
  }
  originals.forEach(function (el, k) { items.push(mkItem(el, k, false)); });

  // ───────── giant word ─────────
  var ctx = document.createElement('canvas').getContext('2d');
  function fitSize(text) {
    ctx.font = "400 100px Anton";
    var w = ctx.measureText(text.toUpperCase()).width + text.length * 1.2;
    return Math.min(gh * (W < 861 ? .42 : .86), .9 * W * 100 / Math.max(w, 1));
  }
  function split(el, text) {
    el.textContent = '';
    text.split(' ').forEach(function (word, wi) {
      if (wi) el.appendChild(document.createTextNode(' '));
      var w = document.createElement('span'); w.style.display = 'inline-block'; w.style.whiteSpace = 'nowrap';
      word.split('').forEach(function (ch) { var c = document.createElement('span'); c.className = 'c'; var i = document.createElement('i'); i.textContent = ch; c.appendChild(i); w.appendChild(c); });
      el.appendChild(w);
    });
  }
  function setWord(text) {
    var olds = [].slice.call(wordEl.querySelectorAll('.rk-word-l'));
    olds.forEach(function (o, i) { if (i < olds.length - 1) { g.killTweensOf(o.querySelectorAll('i')); o.remove(); } });
    var old = olds[olds.length - 1];
    var l = document.createElement('span'); l.className = 'rk-word-l'; l.setAttribute('data-t', text);
    l.style.fontSize = fitSize(text).toFixed(1) + 'px'; split(l, text); wordEl.appendChild(l);
    g.fromTo(l.querySelectorAll('i'), { yPercent: 112 }, { yPercent: 0, duration: .6, ease: 'power4.out', stagger: .03, delay: old ? .1 : 0 });
    if (old) {
      var oi = old.querySelectorAll('i'); g.killTweensOf(oi);
      g.to(oi, { yPercent: 112, duration: .3, ease: 'power2.in', stagger: .012, onComplete: function () { old.remove(); } });
    }
  }
  function fitWord() { [].forEach.call(wordEl.querySelectorAll('.rk-word-l'), function (l) { l.style.fontSize = fitSize(l.getAttribute('data-t') || '').toFixed(1) + 'px'; }); }

  var lastKey = -2;
  function label(d) {
    if (!introDone) return;
    var key = d ? d.k : -1; if (key === lastKey) return; lastKey = key;
    setWord(d ? d.word : idleWord);
    var els = [nowN, nowT, nowS];
    g.killTweensOf(els);
    g.to(els, { autoAlpha: 0, y: -8, duration: .15, ease: 'power1.in', onComplete: function () {
      nowN.textContent = d ? pad(d.k + 1) + ' / ' + pad(N0) : '';
      nowT.textContent = d ? d.name : idleT;
      nowS.textContent = d && d.fl ? d.fl + ': ' + d.fv : '';
      g.fromTo(els, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .4, ease: 'power3.out', stagger: .04 });
    } });
  }

  // ───────── rail layout and movement ─────────
  function snap(off) { var cx = W / 2; return Math.round((off - cx) / gap) * gap + cx; }
  function layout() {
    W = track.clientWidth;
    var p0 = originals[0]._rk; gh = p0.hang.offsetHeight / p0.len;
    var narrow = W < 861;
    centerMode = !fine || narrow;
    gap = Math.round(gh * (narrow ? .34 : .36));
    var sets = Math.max(2, Math.ceil((W + gap * 5) / (N0 * gap)));
    while (items.length < sets * N0) {
      var k = items.length % N0, c = originals[k].cloneNode(true);
      c.setAttribute('aria-hidden', 'true'); c.classList.remove('is-on', 'is-away');
      q('.rk-a', c).tabIndex = -1; g.set(c.querySelectorAll('img'), { clearProps: 'all' });
      track.appendChild(c); items.push(mkItem(c, k, true));
    }
    while (items.length > sets * N0) { var d = items.pop(); d.tl.kill(); g.killTweensOf(d); if (active === d) active = null; d.el.remove(); }
    total = items.length * gap; wrap = g.utils.wrap(-gap * 2.5, total - gap * 2.5);
    items.forEach(function (it) { var h = gh * it.len; it.spread = (h * it.rf - h * it.rs) / 2 * (narrow ? .55 : 1) + (narrow ? 4 : 12); });
    if (centerMode) S.off = snap(S.off);
    fitWord(); dirty = true;
  }
  function render() {
    var base = S.off + S.drift, best = null, bd = 1e9, cx = W / 2;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], x = wrap(i * gap + base); it.x0 = x; it.setX(x + it.push);
      if (centerMode) { var d = Math.abs(x - cx); if (d < bd) { bd = d; best = it; } }
    }
    if (centerMode && introDone && !isOpen && best !== active && bd < gap * .42) setActive(best);
  }
  var swKick = 0;
  function setActive(it) {
    if (it === active) return;
    if (active) { active.tl.reverse(); active.el.classList.remove('is-on'); }
    active = it;
    var n = items.length, ai = it ? items.indexOf(it) : -1;
    if (it) { it.tl.play(); it.el.classList.add('is-on'); swKick = 26; }
    items.forEach(function (o, j) {
      var t = 0;
      if (it && o !== it) {
        var d = j - ai; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        t = (d > 0 ? 1 : -1) * it.spread * Math.max(0, 1 - (Math.abs(d) - 1) / 5);
      }
      g.to(o, { push: t, duration: .55, ease: 'power3.out', overwrite: 'auto', onUpdate: mark });
    });
    label(it ? data[it.k] : null);
  }

  // one loop: garments swing like pendulums when the rail speeds up or stops
  var sw = 0, swV = 0, lastBase = 0, lastSw = 0;
  g.ticker.add(function (time, dt) {
    if (!live && !dirty) return;
    var base = S.off + S.drift, sec = Math.min(.05, Math.max(.008, (dt || 16.7) / 1000));
    var vel = (base - lastBase) / sec; lastBase = base;
    var target = Math.max(-10, Math.min(10, vel * .009));
    swV += ((target - sw) * 70 - swV * 7.5) * sec + swKick; swKick = 0;
    sw += swV * sec;
    if (Math.abs(sw - lastSw) > .02) { lastSw = sw; root.style.setProperty('--sw', sw.toFixed(2) + 'deg'); }
    if (dirty) { dirty = false; render(); }
  });

  // drag / swipe
  var drag = null, inert = null, justDragged = false, leaveT = 0, quiet = false;
  function glide(to, dur) { if (inert) inert.kill(); inert = g.to(S, { off: to, duration: dur, ease: 'power3.out', onUpdate: mark }); }
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (inert) inert.kill();
    drag = { x: e.clientX, y: e.clientY, off: S.off, on: false, id: e.pointerId, lx: e.clientX, lt: performance.now(), v: 0 };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (!drag.on) { if (Math.abs(dx) < 7) return; drag.on = true; track.classList.add('is-drag'); }
    var now = performance.now(), dtm = now - drag.lt;
    if (dtm > 12) { drag.v = drag.v * .5 + ((e.clientX - drag.lx) / dtm * 1000) * .5; drag.lx = e.clientX; drag.lt = now; }
    S.off = drag.off + dx; dirty = true;
  }, { passive: true });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if (!d.on) return;
    track.classList.remove('is-drag'); justDragged = true; setTimeout(function () { justDragged = false; }, 80);
    var v = (performance.now() - d.lt > 120) ? 0 : d.v, to = S.off + v * .3;
    if (centerMode) to = snap(to);
    glide(to, Math.max(.55, Math.min(1.4, .55 + Math.abs(v) / 2600)));
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('dragstart', function (e) { e.preventDefault(); });
  track.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); if (inert) inert.kill();
    S.off -= e.deltaX; dirty = true;
    if (centerMode) { clearTimeout(leaveT); leaveT = setTimeout(function () { glide(snap(S.off), .5); }, 140); }
  }, { passive: false });

  // hover (computers): the garment under the mouse faces you
  if (fine) {
    track.addEventListener('pointerover', function (e) {
      if (centerMode || drag && drag.on || e.pointerType !== 'mouse') return;
      var el = e.target.closest && e.target.closest('.rk-item'); if (!el || !el._rk) return;
      clearTimeout(leaveT); setActive(el._rk);
    });
    track.addEventListener('pointerleave', function () { if (centerMode) return; clearTimeout(leaveT); leaveT = setTimeout(function () { if (!isOpen) setActive(null); }, 240); });
  }
  // keyboard: the focused garment faces you and is brought into view
  track.addEventListener('focusin', function (e) {
    var el = e.target.closest && e.target.closest('.rk-item'); if (!el || !el._rk || quiet) return;
    var it = el._rk;
    if (centerMode) glide(S.off + W / 2 - it.x0, .6);
    else { if (it.x0 < gap || it.x0 > W - gap) glide(S.off + W / 2 - it.x0, .6); setActive(it); }
  });
  track.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('.rk-item'); if (!el || !el._rk) return;
    if (justDragged) { e.preventDefault(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1 || !dlg) return;   // open the page itself in a new tab
    e.preventDefault(); open(el._rk, e.detail === 0);
  });
  [].forEach.call(root.querySelectorAll('.rk-arrow'), function (b) {
    b.addEventListener('click', function () {
      var dir = +b.getAttribute('data-step') || 1, to = (inert && inert.isActive() ? inert.vars.off : S.off) - dir * gap * (centerMode ? 1 : 2);
      glide(centerMode ? snap(to) : to, .8);
    });
  });

  // ───────── entrance, scroll drift, mouse depth ─────────
  function intro() {
    if (introDone) return; introDone = true;
    var to = S.off; S.off = to + gap * 2.8;
    glide(to, 1.6);
    lastKey = -2; label(active ? data[active.k] : null);
    if (near) g.fromTo(near, { xPercent: 40, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 1.5, ease: 'power3.out' });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { live = en[0].isIntersecting; if (live) dirty = true; }, { rootMargin: '120px 0px' }).observe(root);
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); intro(); } }, { threshold: .28 });
    io.observe(root);
  } else { live = true; intro(); }

  layout();
  S.off = centerMode ? snap(W / 2) : Math.round(gap * .7);
  render();

  if (ST) ST.create({ trigger: root, start: 'top bottom', end: 'bottom top', scrub: T.lenis ? true : .6,
    onUpdate: function (self) { S.drift = centerMode ? 0 : -self.progress * gap * 1.8; dirty = true; } });

  if (fine) {
    g.set(wordEl, { xPercent: -50 });
    var wx = g.quickTo(wordEl, 'x', { duration: .9, ease: 'power3.out' }), tx = g.quickTo(track, 'x', { duration: .7, ease: 'power3.out' }),
        nx = near && g.quickTo(near, 'x', { duration: 1.1, ease: 'power3.out' }), ny = near && g.quickTo(near, 'y', { duration: 1.1, ease: 'power3.out' });
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = root.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 2 - 1, my = (e.clientY - r.top) / r.height * 2 - 1;
      wx(mx * 16); tx(mx * -7); if (nx) { nx(mx * -42); ny(my * -20); }
    }, { passive: true });
  }

  var rz = 0;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { layout(); if (isOpen) placeAll(); }, 150); });
  if (document.fonts && document.fonts.load) document.fonts.load("400 40px Anton").then(fitWord, function () {});
  if (ST) requestAnimationFrame(function () { ST.refresh(); });

  // ───────── detail view ─────────
  if (!dlg) return;
  var dq = function (s) { return dlg.querySelector(s); };
  var D = { bg: dq('.rkd-bg'), light: dq('.rkd-light'), word: dq('.rkd-word'), row: dq('.rkd-row'), copy: dq('.rkd-copy'), n: dq('.rkd-n'), t: dq('.rkd-t'),
            h: dq('.rkd-h'), p: dq('.rkd-p'), f: dq('.rkd-f'), fl: dq('.rkd-f dt'), fv: dq('.rkd-f dd'), act: dq('.rkd-act'), btn: dq('.rkd-btn'), x: dq('.rkd-x') };
  var gs = [], cur = 0, from = null, pushed = false, byKeys = false, dtl = null, sp = null;

  function buildRow() {
    data.forEach(function (d) {
      var o = originals[d.k]._rk, el = document.createElement('div'), img = document.createElement('img');
      el.className = 'rkd-g'; img.alt = ''; img.decoding = 'async'; img.draggable = false;
      img.src = o.front.currentSrc || o.front.src;
      el.appendChild(img); D.row.appendChild(el);
      g.set(el, { transformOrigin: '0 0' });
      gs.push({ el: el, img: img, k: d.k, rf: o.rf, hf: num(o.el, '--hf', .5), rel: 9, hi: false });
    });
  }
  function sharpen(o, G) {   // swap in the large file once it has loaded
    if (o.hi || G.h * (window.devicePixelRatio || 1) < 820) return; o.hi = true;
    var big = new Image(), put = function () { o.img.decoding = 'sync'; o.img.src = big.src; };
    big.onload = function () { if (big.decode) big.decode().then(put, put); else put(); };   // decoded first, so the swap never blinks
    big.src = o.img.src.replace('-760.webp', '-1400.webp');
  }
  function geo() {
    var vw = window.innerWidth, m = vw < 861, e = gs[0].el;
    return { vw: vw, vh: window.innerHeight, m: m, c0: m ? vw * .5 : vw * .34, l: m ? -vw * .2 : -vw * .035, r: m ? vw * 1.2 : vw * 1.035,
             top: e.offsetTop, h: e.offsetHeight, ns: m ? .9 : 1.12 };
  }
  function slot(rel, G) {
    if (rel === 0) return { x: G.c0, y: 0, s: 1 };
    if (rel === -1) return { x: G.l, y: G.h * .05, s: G.ns };
    if (rel === 1) return { x: G.r, y: G.h * .05, s: G.ns };
    return { x: rel < 0 ? -G.vw * .8 : G.vw * 1.8, y: G.h * .05, s: G.ns };
  }
  function relOf(k) { var r = k - cur; if (r > N0 / 2 - 1) r -= N0; if (r < -N0 / 2) r += N0; return r; }
  function sizeRow(G) { gs.forEach(function (o) { o.img.style.left = (-G.h * o.rf * o.hf).toFixed(1) + 'px'; }); }
  function placeAll() {
    var G = geo(); sizeRow(G);
    gs.forEach(function (o) { var rel = relOf(o.k), sl = slot(rel, G); o.rel = rel; o.el.classList.toggle('is-lit', rel === 0); g.set(o.el, { x: sl.x, y: sl.y, scale: sl.s, rotation: 0, autoAlpha: 1 }); });
  }
  function fill(d) {
    if (sp) { try { sp.revert(); } catch (e) {} sp = null; }
    D.n.textContent = pad(d.k + 1) + ' / ' + pad(N0);
    split(D.t, d.name); D.t.setAttribute('aria-label', d.name);
    D.h.textContent = d.h; D.p.textContent = d.p;
    D.f.hidden = !d.fl; D.fl.textContent = d.fl; D.fv.textContent = d.fv;
    D.btn.setAttribute('href', d.href); D.word.textContent = d.word;
    dlg.style.setProperty('--lit', d.lit);
  }
  function textIn(tl, at) {
    tl.fromTo(D.copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: .01 }, at)
      .fromTo(D.n, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out' }, at)
      .fromTo(D.t.querySelectorAll('i'), { yPercent: 112 }, { yPercent: 0, duration: .6, ease: 'power4.out', stagger: .03 }, at);
    var rest = [D.f, D.act], lines = null;
    if (window.SplitText) { try { sp = new window.SplitText([D.h, D.p], { type: 'lines', mask: 'lines' }); lines = sp.lines; } catch (e) { sp = null; } }
    if (lines && lines.length) { g.set([D.h, D.p], { autoAlpha: 1, y: 0 }); tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: .7, ease: 'power4.out', stagger: .05 }, at + .14); }
    else rest = [D.h, D.p, D.f, D.act];
    tl.fromTo(rest, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .07 }, at + .3);
  }
  // The page behind must not scroll while the view is open. Hiding the page's overflow would unstick the
  // sticky header on phones (it jumps away), so scrolling is refused at the view itself instead.
  function lock(on) { if (T.lenis) { if (on) T.lenis.stop(); else T.lenis.start(); } }
  function roomy() { return window.innerWidth < 861 && dlg.scrollHeight > dlg.clientHeight + 1; }   // only the phone layout scrolls
  function hold(e) { if (isOpen && !(roomy() && (e.type === 'wheel' ? Math.abs(e.deltaY) >= Math.abs(e.deltaX) : true))) e.preventDefault(); }
  dlg.addEventListener('wheel', hold, { passive: false });
  dlg.addEventListener('touchmove', hold, { passive: false });

  function open(it, keys) {
    if (isOpen) return;
    isOpen = true; opening = true; from = it; cur = it.k; byKeys = !!keys;
    clearTimeout(leaveT); if (inert) inert.kill();
    dlg.hidden = false; g.set(dlg, { autoAlpha: 1 }); dlg.scrollTop = 0;
    if (!gs.length) buildRow();
    lock(true);
    var G = geo(), d = data[cur]; sizeRow(G); fill(d);
    var hp = it.hang.getBoundingClientRect(), hR = gh * it.len, px = hp.left, py = hp.top, cy = py + hR / 2;
    var R = Math.sqrt(Math.pow(Math.max(px, G.vw - px), 2) + Math.pow(Math.max(cy, G.vh - cy), 2)) + 60;
    var wasFront = it === active, at = 'circle(0px at ' + px.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
    it.el.classList.add('is-away');
    if (dtl) dtl.kill();
    dtl = g.timeline({ onComplete: function () { opening = false; } });
    dtl.fromTo(D.bg, { clipPath: at }, { clipPath: at.replace('0px', R.toFixed(0) + 'px'), duration: .95, ease: 'power3.inOut' }, 0)
       .fromTo([D.light, D.word], { autoAlpha: 0 }, { autoAlpha: 1, duration: .7, ease: 'power1.out' }, .4)
       .fromTo(D.x, { opacity: 0 }, { opacity: 1, duration: .4 }, .7);
    g.set(D.copy, { autoAlpha: 0 });
    gs.forEach(function (o) {
      var rel = relOf(o.k), sl = slot(rel, G); o.rel = rel; o.el.classList.toggle('is-lit', rel === 0); g.set(o.img, { rotationY: 0 });
      if (rel === 0) {
        var dir = G.c0 >= px ? 1 : -1; sharpen(o, G);
        dtl.fromTo(o.el, { x: px, y: py - G.top, scale: hR / G.h, autoAlpha: 1 }, { x: sl.x, y: 0, scale: 1, duration: 1.05, ease: 'power3.inOut' }, 0)
           .fromTo(o.el, { rotation: 0 }, { rotation: -5 * dir, duration: .5, ease: 'power2.out' }, .05)
           .to(o.el, { rotation: 0, duration: 1.3, ease: 'elastic.out(1,0.4)' }, .55);
        if (!wasFront) dtl.fromTo(o.img, { rotationY: 78 }, { rotationY: 0, duration: .6, ease: 'power3.out' }, 0);
      } else {
        var far = slot(rel < 0 ? -2 : 2, G);
        dtl.fromTo(o.el, { x: far.x, y: sl.y, scale: sl.s, rotation: 0, autoAlpha: 1 }, { x: sl.x, duration: 1.1, ease: 'power3.out' }, .35);
      }
    });
    textIn(dtl, .5);
    try { history.pushState({ rkd: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
    try { D.x.focus({ preventScroll: true }); } catch (e) {}
  }

  function go(dir) {
    if (!isOpen) return;
    if (dtl) dtl.progress(1).kill();
    opening = false;
    cur = (cur + dir + N0) % N0;
    var G = geo(), d = data[cur];
    dtl = g.timeline();
    gs.forEach(function (o) {
      var prev = o.rel, rel = relOf(o.k), sl = slot(rel, G); o.rel = rel; o.el.classList.toggle('is-lit', rel === 0);
      if (Math.abs(prev) >= 2 && Math.abs(rel) >= 2) g.set(o.el, { x: sl.x, y: sl.y, scale: sl.s, rotation: 0 });
      else dtl.to(o.el, { x: sl.x, y: sl.y, scale: sl.s, duration: .95, ease: 'power3.inOut' }, 0);
      if (rel === 0) { sharpen(o, G); dtl.fromTo(o.el, { rotation: 0 }, { rotation: 4 * dir, duration: .5, ease: 'power2.inOut' }, .1).to(o.el, { rotation: 0, duration: 1.2, ease: 'elastic.out(1,0.4)' }, .6); }
    });
    dtl.to(D.copy, { autoAlpha: 0, duration: .18, ease: 'power1.in' }, 0)
       .to([D.light, D.word], { autoAlpha: 0, duration: .24 }, 0)
       .add(function () { fill(d); textIn(g.timeline(), 0); }, .28)
       .to([D.light, D.word], { autoAlpha: 1, duration: .6 }, .32);
  }

  function home() {   // the rail garment the lit one flies back to
    var cx = W / 2, best = null, bd = 1e9;
    items.forEach(function (it) { if (it.k !== cur) return; var d = Math.abs(it.x0 - cx); if (d < bd) { bd = d; best = it; } });
    if (centerMode && best) { S.off = snap(S.off + cx - best.x0); render(); return best; }
    if (from && from.k === cur && from.x0 > -gap && from.x0 < W + gap) return from;
    return best && best.x0 > 0 && best.x0 < W ? best : null;
  }
  function close(fromPop) {
    if (!isOpen) return;
    if (pushed && !fromPop) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
    if (dtl) dtl.progress(1).kill();
    isOpen = false; opening = false;
    var it = home(), G = geo(), o = gs.filter(function (x) { return x.k === cur; })[0];
    items.forEach(function (x) { x.el.classList.toggle('is-away', x === it); });
    if (centerMode && it) { dirty = true; render(); }
    dtl = g.timeline({ onComplete: function () {
      dlg.hidden = true; g.set(dlg, { clearProps: 'opacity,visibility' });
      items.forEach(function (x) { x.el.classList.remove('is-away'); });
      gs.forEach(function (x) { g.set(x.img, { rotationY: 0 }); });
      lock(false);
      // back on the rail: the garment under the mouse faces you; keyboard users land on the one they closed
      var link = originals[cur]._rk.a;
      if (byKeys) { try { link.focus({ preventScroll: true }); } catch (e) {} }
      else {
        quiet = true; try { link.focus({ preventScroll: true }); } catch (e) {} quiet = false;
        if (centerMode) dirty = true;
        else { var hov = track.querySelector('.rk-item:hover'); setActive(hov && hov._rk ? hov._rk : null); }
      }
    } });
    dtl.to([D.copy, D.light, D.word], { autoAlpha: 0, duration: .2, ease: 'power1.in' }, 0).to(D.x, { opacity: 0, duration: .2 }, 0);
    gs.forEach(function (x) { if (x !== o) dtl.to(x.el, { autoAlpha: 0, duration: .22 }, 0); });
    if (it) {
      var hp = it.hang.getBoundingClientRect(), hR = gh * it.len, px = hp.left, cy = hp.top + hR / 2;
      dtl.to(o.el, { x: px, y: hp.top + dlg.scrollTop - G.top, scale: hR / G.h, rotation: 0, duration: .7, ease: 'power3.inOut' }, 0)
         .to(D.bg, { clipPath: 'circle(0px at ' + px.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)', duration: .7, ease: 'power3.inOut' }, .04);
      if (it !== active) dtl.to(o.img, { rotationY: 80, duration: .3, ease: 'power2.in' }, .4);
    } else dtl.to(dlg, { autoAlpha: 0, duration: .35, ease: 'power1.in' }, 0);
  }

  D.x.addEventListener('click', function () { close(false); });
  [].forEach.call(dlg.querySelectorAll('.rkd-nav'), function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-step') || 1); }); });
  window.addEventListener('popstate', function () { if (isOpen) { pushed = false; close(true); } });
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(false); }
    else if (/^(PageDown|PageUp|Home|End|ArrowUp|ArrowDown)$/.test(e.key) || (e.key === ' ' && !/^(A|BUTTON)$/.test(e.target.tagName))) { if (!roomy()) e.preventDefault(); }
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Tab') {
      var f = [].filter.call(dlg.querySelectorAll('a[href],button'), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || !dlg.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !dlg.contains(a))) { e.preventDefault(); first.focus(); }
    }
  });
  // swipe between garments on phones
  var sx = null;
  D.row.addEventListener('pointerdown', function (e) { sx = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  D.row.addEventListener('pointerup', function (e) {
    if (!sx || e.pointerId !== sx.id) return;
    var dx = e.clientX - sx.x, dy = e.clientY - sx.y; sx = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  });
  D.row.addEventListener('pointercancel', function () { sx = null; });
})();
