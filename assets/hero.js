/* Truvia — destination hero. Switches Australia / Canada / New Zealand.
   On a switch: the old name drops away letter by letter, the new colour spreads
   from the landmark, the new photo and its cut-out arrive along a curve, and the
   new letters rise from behind the landmark. The mouse moves each layer by a
   different amount. On scroll the camera pushes through the landmark.
   Works by tap, swipe, arrow keys, the tabs, and a slow auto-advance.
   Without GSAP, or with "reduce motion", it switches instantly and nothing moves. */
(function () {
  'use strict';
  var root = document.getElementById('dhero');
  if (!root) return;

  var T = window.Truvia || {};
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  var ORDER = ['au', 'ca', 'nz'];
  var HOLD = 7000;                      // ms each destination stays before auto-advancing
  var still = !gsap || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var finePointer = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  function all(sel, ctx) { return [].slice.call((ctx || root).querySelectorAll(sel)); }

  var stage = root.querySelector('.dh-stage');
  var through = root.querySelector('.dh-through');
  var side = root.querySelector('.dh-side');
  var held = function () { return root.classList.contains('is-held'); };
  // phones and small tablets held upright. Decided by shape, not height: the height changes whenever the
  // address bar slides away, and the scene must not be rebuilt in the middle of a scroll
  var HELD = '(max-width: 860px) and (orientation: portrait)';
  // phones: the share of the hold after which the opening spreads. The next section is in its place just before that
  // (LEAD), so it stands still while it is uncovered and nothing of the scene shows above it
  var OPEN = 0.58, LEAD = 1 - OPEN + 0.02;
  var tabs = all('.dh-tab');
  var scenes = {};
  ORDER.forEach(function (d) {
    var el = root.querySelector('.dh-scene[data-bg="' + d + '"]');
    scenes[d] = {
      el: el, view: el.querySelector('.dh-view'), cam: el.querySelector('.dh-cam'), arc: el.querySelector('.dh-arc'),
      par: el.querySelector('.dh-par'), word: el.querySelector('.dh-word'), wordIn: el.querySelector('.dh-word-in'),
      photo: el.querySelector('.dh-ph'), rig: all('.dh-leaf', el), leaves: all('.dh-leaf-p', el),
      lx: parseFloat(el.getAttribute('data-lx')) || 0.5, ly: parseFloat(el.getAttribute('data-ly')) || 0.5, letters: []
    };
  });
  var idx = 0, lock = false, fillAnim = null, tl = null, pushing = false;
  var pauses = {};

  /* ── the country name is split into letters so they can drop and rise one by one ── */
  ORDER.forEach(function (d) {
    all('.w', scenes[d].word).forEach(function (part) {
      var t = part.textContent; part.textContent = '';
      for (var i = 0; i < t.length; i++) {
        var l = document.createElement('span');
        l.className = 'l'; l.textContent = t.charAt(i);
        part.appendChild(l); scenes[d].letters.push(l);
      }
    });
  });

  /* ── photos of the other destinations are fetched after the first is showing ── */
  function hydrate(d) {
    /* a larger copy for computers sits in a <source>; it has to be set before the picture itself */
    all('source[data-srcset]', scenes[d].el).forEach(function (so) {
      so.srcset = so.getAttribute('data-srcset'); so.removeAttribute('data-srcset');
    });
    all('img[data-src]', scenes[d].el).forEach(function (im) {
      if (im.getAttribute('data-srcset')) im.srcset = im.getAttribute('data-srcset');
      im.src = im.getAttribute('data-src');
      im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
    });
  }

  /* ── where the landmark is on screen (the photo is placed by CSS, so this works before it loads) ── */
  function point(s) {
    var r = root.getBoundingClientRect(), v = s.view.getBoundingClientRect();
    var w = s.photo.offsetWidth, h = s.photo.offsetHeight;
    var x = s.photo.offsetLeft + s.lx * w, y = s.photo.offsetTop + s.ly * h;      // inside the photo area
    var rx = x + v.left - r.left, ry = y + v.top - r.top;                         // inside the whole section
    var far = Math.max(rx, r.width - rx), fary = Math.max(ry, r.height - ry);
    return { vx: x, vy: y, x: rx, y: ry, R: Math.ceil(Math.sqrt(far * far + fary * fary)) + 8 };
  }
  function setOrigins() {
    if (still) return;
    ORDER.forEach(function (d) {
      var s = scenes[d], p = point(s), o = p.vx.toFixed(1) + 'px ' + p.vy.toFixed(1) + 'px';
      gsap.set([s.cam, s.arc], { transformOrigin: o });
    });
    aimThrough();
  }
  function aimThrough() {
    if (!through) return;
    // phones, scene held: that sheet is switched off (the next section is shown instead), so its box is the scene's own
    var sheet = through;
    var p = point(scenes[ORDER[idx]]), r = root.getBoundingClientRect(), b = held() ? r : sheet.getBoundingClientRect();
    var x = p.x + r.left - b.left, y = p.y + r.top - b.top;                       // inside the sheet's own box
    var fx = Math.max(x, b.width - x), fy = Math.max(y, b.height - y);
    sheet.style.setProperty('--lx', x.toFixed(1) + 'px');
    sheet.style.setProperty('--ly', y.toFixed(1) + 'px');
    through._x = x; through._y = y;
    through._R = Math.ceil(Math.sqrt(fx * fx + fy * fy)) + 8;
  }

  /* ── switching ── */
  function setOn(sel, d) {
    all(sel).forEach(function (el) { el.classList.toggle('is-on', el.getAttribute('data-d') === d); });
  }

  function go(n, dir) {
    n = (n + ORDER.length) % ORDER.length;
    if (n === idx || lock || pushing) return;
    var d = ORDER[n], pd = ORDER[idx], inc = scenes[d], out = scenes[pd];
    idx = n;
    root.setAttribute('data-dest', d);
    hydrate(d);

    setOn('.dh-sub', d); setOn('.dh-list', d);
    all('.dh-btn-2').forEach(function (b) { b.hidden = b.getAttribute('data-d') !== d; });
    tabs.forEach(function (t, i) { t.setAttribute('aria-current', i === n ? 'true' : 'false'); });

    if (tl) { var old = tl; tl = null; old.progress(1); old.kill(); }   // finish a switch that is still running
    ORDER.forEach(function (k) {
      var s = scenes[k].el;
      if (s !== inc.el && s !== out.el) s.classList.remove('is-on');
      s.style.zIndex = s === inc.el ? 2 : 1;
    });
    inc.el.classList.add('is-on');
    startProgress();

    if (still) { out.el.classList.remove('is-on'); return; }

    lock = true; gsap.delayedCall(0.7, function () { lock = false; });
    aimThrough();
    var p = point(inc), at = ' at ' + p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px)';
    dir = dir < 0 ? -1 : 1;
    tl = gsap.timeline({
      onComplete: function () {
        out.el.classList.remove('is-on');
        gsap.set(inc.el, { clearProps: 'clipPath' });
        tl = null;
      }
    });
    // 1. the old name drops away letter by letter; its leaves drift off
    tl.to(out.letters, { yPercent: 114, duration: 0.45, ease: 'power2.in', stagger: 0.03 }, 0)
      .to(out.leaves, { xPercent: function (i) { return i ? -26 : 26; }, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0)
      // 2. the new colour spreads from the landmark
      .fromTo(inc.el, { clipPath: 'circle(0px' + at }, { clipPath: 'circle(' + p.R + 'px' + at, duration: 1.1, ease: 'power3.inOut' }, 0.14)
      // 3. the photo and its cut-out arrive along a curve (sideways and downwards ease differently)
      .fromTo(inc.arc, { xPercent: 7 * dir, rotation: 1.8 * dir, scale: 1.16 }, { xPercent: 0, rotation: 0, scale: 1, duration: 1.2, ease: 'power3.out' }, 0.14)
      .fromTo(inc.arc, { yPercent: 6 }, { yPercent: 0, duration: 1.2, ease: 'sine.inOut' }, 0.14)
      // 4. the new letters rise from behind the landmark
      .fromTo(inc.letters, { yPercent: 114 }, { yPercent: 0, duration: 0.6, ease: 'power4.out', stagger: 0.03 }, 0.62)
      .fromTo(inc.leaves, { xPercent: function (i) { return i ? -30 : 30; }, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.08 }, 0.5);
  }

  /* ── auto-advance, shown as the line filling above the active tab ── */
  function startProgress() {
    if (fillAnim) { fillAnim.onfinish = null; fillAnim.cancel(); fillAnim = null; }
    all('.dh-fill').forEach(function (f) { f.style.transform = ''; });
    var fill = tabs[idx].querySelector('.dh-fill');
    if (still || !fill.animate) { fill.style.transform = 'scaleX(1)'; return; }
    fillAnim = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: HOLD, fill: 'forwards' });
    fillAnim.onfinish = function () { go(idx + 1, 1); };
    if (isPaused()) fillAnim.pause();
  }
  function isPaused() { for (var k in pauses) if (pauses[k]) return true; return false; }
  function pause(why, on) {
    if (pauses[why] === on) return;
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
  // A visitor who has a finger on the scene, or has begun to move down the page, is no longer waiting for the next
  // destination. The slow auto-advance stops there, so the place cannot change under the finger and the list that
  // opens is the one for the place they were looking at. Back at the very top it carries on.
  var movedOff = function () { pause('scrolled', (window.pageYOffset || 0) > 2); };
  window.addEventListener('scroll', movedOff, { passive: true }); movedOff();
  root.addEventListener('touchstart', function () { pause('touch', true); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (ev) {
    window.addEventListener(ev, function () { pause('touch', false); }, { passive: true });
  });

  /* ── depth: every layer answers the mouse by a different amount ── */
  var nx = 0, ny = 0, dragX = 0, layers = [];
  function layer(d, el, fx, fy, dragK) {
    layers.push({ d: d, fx: fx, fy: fy, k: dragK || 0,
      x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }) });
  }
  function aim() {
    var d = ORDER[idx];
    layers.forEach(function (L) { if (L.d === d) { L.x(nx * L.fx + dragX * L.k); L.y(ny * L.fy); } });
  }
  if (!still) {
    ORDER.forEach(function (d) {
      var s = scenes[d];
      layer(d, s.par, -10, -6, 1);            // the photo and its cut-out, locked together
      layer(d, s.wordIn, 17, 7, -0.5);        // the name drifts the other way
      if (s.leaves[0]) layer(d, s.leaves[0], -34, -18, 2.2);   // near the camera: moves most
      if (s.leaves[1]) layer(d, s.leaves[1], -52, -26, 3);
    });
    if (finePointer) {
      root.addEventListener('pointermove', function (e) {
        var r = root.getBoundingClientRect();
        nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        aim();
      }, { passive: true });
      root.addEventListener('pointerleave', function () { nx = 0; ny = 0; aim(); });
    }
  }

  /* swipe / drag across the photo */
  var drag = null;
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
    if (!still) { dragX = Math.max(-14, Math.min(14, dx * 0.06)); aim(); }
  }, { passive: true });
  function endDrag(commit) {
    if (!drag) return;
    var d = drag; drag = null;
    stage.classList.remove('is-drag'); pause('drag', false);
    dragX = 0; if (!still) aim();
    if (commit && d.on && Math.abs(d.dx) > 46) { var s = d.dx < 0 ? 1 : -1; go(idx + s, s); }
  }
  window.addEventListener('pointerup', function () { endDrag(true); });
  window.addEventListener('pointercancel', function () { endDrag(false); });

  /* ── scroll: the camera pushes through the landmark into the next section ── */
  function scrollScenes() {
    if (still || !ScrollTrigger) return;
    var cams = ORDER.map(function (d) { return scenes[d].cam; });
    var words = ORDER.map(function (d) { return scenes[d].word; });
    var leavesA = all('.dh-leaf-a'), leavesB = all('.dh-leaf-b');
    var ui = all('.dh-copy,.dh-side,.dh-bar,.dh-place');
    var navH = function () { return Math.max(0, (T.navH ? T.navH() : 0) - lift()); };
    var mm = gsap.matchMedia();

    // the opening shows the real next section, which lies under the hero (see "under" below), so the camera
    // arrives at the page itself and not at an empty sheet. Its centre is kept on the landmark while that section rises.
    var opening = function () {
      var o = { k: 0 }, wasOpen = null;
      var cut = function () {
        var nx = under;
        if (!nx) { through.style.setProperty('--r', (o.k * (through._R || 2000)).toFixed(1) + 'px'); return; }
        if (o.k >= 1) nx.style.clipPath = 'none';
        else if (o.k <= 0) nx.style.clipPath = 'circle(0px at 50% 0px)';
        else {
          var hr = root.getBoundingClientRect(), nr = nx.getBoundingClientRect();
          var cx = hr.left + (through._x || hr.width / 2), cy = hr.top + (through._y || hr.height * 0.4);
          // a phone's screen grows when its address bar slides away: the held scene's foot is the tallest it gets
          var fx = Math.max(cx, window.innerWidth - cx), fy = Math.max(cy, Math.max(window.innerHeight, hr.bottom) - cy);
          nx.style.clipPath = 'circle(' + (o.k * (Math.sqrt(fx * fx + fy * fy) + 8)).toFixed(1) + 'px at ' +
            (cx - nr.left).toFixed(1) + 'px ' + (cy - nr.top).toFixed(1) + 'px)';
        }
        root.classList.toggle('is-thru', o.k >= 1);        // the header (nav.js) reads this: the scene is no longer what shows
        var open = o.k > 0.22;
        if (open !== wasOpen) {
          wasOpen = open; T.through = open;
          try { window.dispatchEvent(new CustomEvent('truvia:through', { detail: open })); } catch (e) {}
        }
      };
      return { o: o, cut: cut };
    };

    // computers: the hero holds still for about one screen while the camera moves in
    mm.add('(min-width: 861px)', function () {
      var op = opening(), o = op.o, cut = op.cut;
      var t = gsap.timeline({
        defaults: { ease: 'none' }, onUpdate: cut,
        scrollTrigger: {
          // the same stretch of scrolling as the hold below, given as plain numbers: a second trigger on a
          // held element that starts at the very top of the page is otherwise pushed to after the hold
          trigger: root,
          start: function () { return hold ? Math.max(0, hold.start) : 'top ' + navH() + 'px'; },
          end: function () { return hold ? hold.end : '+=95%'; },
          scrub: T.lenis ? true : 0.5, invalidateOnRefresh: true,
          onRefreshInit: setOrigins,
          onUpdate: function (self) { pushing = self.progress > 0.03; pause('push', pushing); }
        }
      });
      t.to(ui, { opacity: 0, y: -26, duration: 0.2 }, 0)
        .to(leavesA, { scale: 2.5, xPercent: 55, yPercent: -40, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0)
        .to(leavesB, { scale: 2.8, xPercent: -70, yPercent: 10, opacity: 0, duration: 0.46, ease: 'power1.in' }, 0)
        .to(cams, { scale: 3.3, duration: 1, ease: 'power2.in' }, 0)
        .to(words, { opacity: 0, duration: 0.26 }, 0.3)
        .fromTo(o, { k: 0 }, { k: 1, duration: 0.48, ease: 'power2.in' }, 0.52);
      cut();
      return function () { if (through) through.style.removeProperty('--r'); };
    });

    // phones: the same thing in the photo block — the page holds for most of a screen while the camera moves in,
    // the words leave, and the opening spreads from the landmark to show the next section, as on a computer
    mm.add(HELD, function () {
      var op = opening();
      var t = gsap.timeline({
        defaults: { ease: 'none' }, onUpdate: op.cut,
        scrollTrigger: {
          trigger: root,
          start: function () { return hold ? Math.max(0, hold.start) : 'top ' + navH() + 'px'; },
          end: function () { return hold ? hold.end : '+=70%'; },
          // eased towards the finger, not locked to it: a phone scrolls on its own thread, so a locked scene
          // shows every late frame as a jump; eased, a late frame is absorbed
          scrub: 0.4, invalidateOnRefresh: true, onRefreshInit: setOrigins,
          onUpdate: function (self) { pushing = self.progress > 0.03; pause('push', pushing); }
        }
      });
      t.to(cams, { scale: 3, duration: 1, ease: 'power2.in' }, 0)
        .to(leavesA, { scale: 2.2, xPercent: 40, yPercent: -46, opacity: 0, duration: 0.5, ease: 'power1.in' }, 0)
        .to(leavesB, { scale: 2.4, xPercent: -50, yPercent: -30, opacity: 0, duration: 0.46, ease: 'power1.in' }, 0)
        .to(all('.dh-head,.dh-cta,.dh-bar,.dh-place'), { opacity: 0, y: -18, duration: 0.22 }, 0.28)
        .to(words, { opacity: 0, duration: 0.26 }, 0.3)
        .fromTo(op.o, { k: 0 }, { k: 1, duration: 1 - OPEN, ease: 'power2.in' }, OPEN);
      op.cut();
    });

    // a phone held sideways: no room to hold the scene — a short push while it scrolls away
    mm.add('(max-width: 860px) and (orientation: landscape)', function () {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root, start: function () { return 'top ' + navH() + 'px'; },
          end: function () { return '+=' + Math.round(stage.offsetHeight * 1.1); },
          scrub: true, invalidateOnRefresh: true, onRefreshInit: setOrigins
        }
      })
        .to(cams, { scale: 1.2 }, 0)
        .to(leavesA, { yPercent: -46, scale: 1.35 }, 0)
        .to(leavesB, { yPercent: -70, xPercent: -24, scale: 1.5 }, 0);
    });
  }

  /* ── start ── */
  function start() {
    root.classList.add('is-ready');
    var first = scenes[ORDER[0]];
    if (still) { startProgress(); return; }
    setOrigins();
    var p = point(first), at = ' at ' + p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px)';
    tl = gsap.timeline({ onComplete: function () { gsap.set(first.el, { clearProps: 'clipPath' }); tl = null; scrollScenes(); } });
    tl.fromTo(first.el, { clipPath: 'circle(0px' + at }, { clipPath: 'circle(' + p.R + 'px' + at, duration: 1.25, ease: 'power3.inOut' }, 0)
      .fromTo(first.arc, { scale: 1.14, yPercent: 4 }, { scale: 1, yPercent: 0, duration: 1.5, ease: 'power3.out' }, 0)
      .fromTo(first.letters, { yPercent: 114 }, { yPercent: 0, duration: 0.6, ease: 'power4.out', stagger: 0.03 }, 0.5)
      .fromTo(first.leaves, { xPercent: function (i) { return i ? -30 : 30; }, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 1.1, ease: 'power3.out', stagger: 0.1 }, 0.45);
    startProgress();
  }
  // computers: the distance the hero holds still for is reserved straight away, so the sections below
  // never shift once the entrance has played (the camera move itself is attached in scrollScenes)
  // The section after the hero is pulled up by the hero's own height, so it lies exactly under the hero when the
  // hold ends. It stays cut to the opening until then (scrollScenes), so nothing of it shows early.
  var hold = null, under = null;
  // where the hero's own box runs up behind the header (nav.css sets --dh-lift), the header's height is already
  // inside the box: the hold starts at the top of the screen and the next section is pulled up by that much less
  var lift = function () { return parseFloat(getComputedStyle(root).getPropertyValue('--dh-lift')) || 0; };
  if (!still && ScrollTrigger) gsap.matchMedia().add('(min-width: 861px)', function () {
    var nx = through ? root.nextElementSibling : null;
    var setH = function () { if (nx) nx.style.setProperty('--dh-h', (root.offsetHeight - lift()) + 'px'); };
    if (nx) {
      under = nx; nx.classList.add('dh-under'); setH();
      if ((window.pageYOffset || 0) < 10) nx.style.clipPath = 'circle(0px at 50% 0px)';
      ScrollTrigger.addEventListener('refreshInit', setH);
    }
    var mine = hold = ScrollTrigger.create({ trigger: root, start: function () { return 'top ' + Math.max(0, (T.navH ? T.navH() : 0) - lift()) + 'px'; },
      end: '+=95%', pin: true, anticipatePin: 1, invalidateOnRefresh: true });
    return function () {
      if (hold === mine) hold = null;
      if (nx) {
        ScrollTrigger.removeEventListener('refreshInit', setH);
        nx.classList.remove('dh-under'); nx.style.removeProperty('--dh-h'); nx.style.clipPath = '';
        if (under === nx) under = null;
        T.through = undefined;
      }
    };
  });
  // phones: the scene is held once all of it is on screen. The pathway list is not shown while it is held
  // (hero.css): the opening leads straight into the next section, which lies under the scene as on a computer
  if (!still && ScrollTrigger && side && through) gsap.matchMedia().add(HELD, function () {
    root.classList.add('is-held');
    var cta = root.querySelector('.dh-cta');
    // The hold is the browser's own: the scene sticks inside a holder that is taller than it by the length of the
    // hold (hero.css). A phone scrolls on its own thread, so a scene held by a script arrives a frame late there,
    // which showed as a jolt where the hold begins and ends. Only the camera move is still tied to the scroll.
    var box = document.createElement('div'); box.className = 'dh-hold';
    root.parentNode.insertBefore(box, root); box.appendChild(root);
    var nx = box.nextElementSibling;
    if (nx) {
      under = nx; nx.classList.add('dh-under');
      if ((window.pageYOffset || 0) < 10) nx.style.clipPath = 'circle(0px at 50% 0px)';
    }
    var mine = hold = { start: 0, end: 0 };
    var measure = function () {
      var nav = T.navH ? T.navH() : 0, seen = window.innerHeight;
      var top = Math.round(box.getBoundingClientRect().top + (window.pageYOffset || 0));
      var need = cta ? Math.min(root.offsetHeight, cta.offsetTop + cta.offsetHeight) : root.offsetHeight;   // down to the buttons
      var at = Math.max(0, top + need - seen);
      root.style.top = (top - at) + 'px';                                                 // where the scene sticks
      // the next section is pulled up so that its top is at the top of the screen just before the opening spreads;
      // from there its own held screen stands still under the scene. It is given that stretch of scrolling back
      // (--dh-lead, hero.css), so its first screen is not used up while it is still covered
      var len = Math.max(1, box.offsetHeight - root.offsetHeight), lead = Math.round(len * LEAD);
      if (nx) {
        nx.style.setProperty('--dh-lead', lead + 'px');
        nx.style.setProperty('--dh-h', (root.offsetHeight + top - at + lead) + 'px');
      }
      mine.start = at; mine.end = at + len;
    };
    measure(); ScrollTrigger.addEventListener('refreshInit', measure);
    return function () {
      ScrollTrigger.removeEventListener('refreshInit', measure);
      if (hold === mine) hold = null;
      if (box.parentNode) { box.parentNode.insertBefore(root, box); box.parentNode.removeChild(box); }
      root.style.top = ''; root.classList.remove('is-held', 'is-thru');
      if (nx) {
        nx.classList.remove('dh-under'); nx.style.removeProperty('--dh-h'); nx.style.removeProperty('--dh-lead'); nx.style.clipPath = '';
        if (under === nx) under = null;
        T.through = undefined;
      }
    };
  });

  // the name is drawn in Anton: wait for it (briefly) so the letters do not change shape mid-rise
  var begun = false;
  function begin() { if (begun) return; begun = true; requestAnimationFrame(function () { requestAnimationFrame(start); }); }
  if (document.fonts && document.fonts.load) {
    document.fonts.load('400 40px Anton').then(begin, begin);
    setTimeout(begin, 1200);
  } else begin();

  var rz = 0;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(setOrigins, 160); });

  // fetch the other photos once the page has settled, well before the first switch
  var later = function () { ORDER.slice(1).forEach(hydrate); };
  if (document.readyState === 'complete') setTimeout(later, 600);
  else window.addEventListener('load', function () { setTimeout(later, 600); });
})();
