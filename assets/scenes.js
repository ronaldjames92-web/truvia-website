/* Truvia — motion for the layered scenes (styles in scenes.css).
   Every scene is plain readable HTML first. A scene only switches to its moving
   version here, when GSAP has loaded and "reduce motion" is off. */
(function () {
  'use strict';
  var g = window.gsap, ST = window.ScrollTrigger, T = window.Truvia || {};
  var on = !!(g && ST) && !T.reduce;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var NAV = 68;

  /* ── 2 · proof statement: words firm up as you read down, numbers count once ── */
  function proof() {
    var r = $('#proof'); if (!r || !on) return;
    r.classList.add('is-js');
    var say = $('.pf-say', r);
    if (say && window.SplitText) {
      new window.SplitText(say, { type: 'words', wordsClass: 'pf-w' });
      g.fromTo($$('.pf-w,.pf-pill', say), { opacity: .13 }, {
        opacity: 1, ease: 'none', stagger: .5,
        scrollTrigger: { trigger: say, start: 'top 82%', end: 'bottom 55%', scrub: .5 }
      });
    }
    $$('.pf-stats b[data-n]', r).forEach(function (b) {
      var end = +b.getAttribute('data-n'), suf = b.getAttribute('data-s') || '', o = { v: 0 };
      var fmt = function (v) { return Math.round(v).toLocaleString('en-US') + suf; };
      b.textContent = fmt(0);
      ST.create({ trigger: b, start: 'top 88%', once: true, onEnter: function () {
        g.to(o, { v: end, duration: 1.7, ease: 'power3.out', onUpdate: function () { b.textContent = fmt(o.v); } });
      } });
    });
    var near = $('.pf-near', r);
    if (near) g.fromTo(near, { yPercent: 30, rotate: -20 }, { yPercent: -40, rotate: -6, ease: 'none',
      scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
  }

  /* ── 3 · visa pathways: each panel slides over the one before it ── */
  function pathways() {
    var r = $('#pathways'); if (!r || !on) return;
    r.classList.add('is-js');
    var stack = $('.pw-stack', r), ps = $$('.pw-p', r), n = ps.length;
    if (!stack || n < 2) return;
    var rise = function (tl, p, at) {
      var cut = $('.pw-cut', p), num = $('.pw-n', p), near = $('.pw-near', p);
      if (cut) tl.fromTo(cut, { yPercent: 24 }, { yPercent: 0, duration: 1 }, at);
      if (num) tl.fromTo(num, { xPercent: 10 }, { xPercent: 0, duration: 1 }, at);
      if (near) tl.fromTo(near, { yPercent: 70 }, { yPercent: -12, duration: 1 }, at);
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: stack, start: 'top top+=' + NAV, scrub: .35, invalidateOnRefresh: true,
      end: function () { return '+=' + (stack.offsetHeight - ps[0].offsetHeight); }
    } });
    ps.forEach(function (p, i) {
      if (i < n - 1) { tl.to($('.pw-in', p), { scale: .93, duration: 1 }, i); tl.fromTo(p, { '--dim': 0 }, { '--dim': .5, duration: 1 }, i); }
      if (i > 0) rise(tl, p, i - 1);
    });
    rise(g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: stack, start: 'top bottom', end: 'top top+=' + NAV, scrub: .35 } }), ps[0], 0);
  }

  /* ── 5 · how it works: one item goes into the folder per stage ── */
  function how() {
    var r = $('#how'); if (!r || !on) return;
    r.classList.add('is-js');
    var list = $('.hw-steps', r), steps = $$('.hw-steps li', r), nums = $$('.hw-big b', r), bars = $$('.hw-prog b', r),
        sh = $$('.hw-sh', r), band = $('.hw-band', r), n = steps.length;
    var build = function (texts) {
      var tl = g.timeline({ paused: true, defaults: { ease: 'power2.out' } });
      g.set(sh, { opacity: 0, yPercent: -120 });
      g.set(band, { scaleX: 0 });
      for (var k = 0; k < n; k++) {
        tl.fromTo(bars[k], { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, k);
        if (k > 0) {
          tl.to(nums[k - 1], { opacity: 0, yPercent: -18, duration: .3, ease: 'power2.in' }, k);
          tl.fromTo(nums[k], { opacity: 0, yPercent: 18 }, { opacity: 1, yPercent: 0, duration: .4 }, k + .2);
          if (texts) {
            tl.to(steps[k - 1], { autoAlpha: 0, y: -26, duration: .3, ease: 'power2.in' }, k);
            tl.fromTo(steps[k], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .4 }, k + .2);
          }
        }
        if (sh[k]) { tl.to(sh[k], { opacity: 1, duration: .16, ease: 'none' }, k + .2); tl.to(sh[k], { yPercent: 0, duration: .6, ease: 'power3.out' }, k + .2); }
      }
      tl.to(sh, { yPercent: 24, duration: .4, ease: 'power2.inOut', stagger: .03 }, n - 1 + .15);
      tl.to(band, { scaleX: 1, duration: .45, ease: 'power3.out' }, n - 1 + .5);
      tl.to({}, { duration: .05 }, n - .05);
      return tl;
    };
    var mm = g.matchMedia();
    mm.add('(min-width: 861px)', function () {
      var fit = function () { var h = 0; steps.forEach(function (s) { h = Math.max(h, s.offsetHeight); }); r.style.setProperty('--sh', h + 'px'); };
      fit(); ST.addEventListener('refreshInit', fit);
      var tl = build(true);
      ST.create({ trigger: $('.hw-pin', r), start: 'top top+=' + NAV, end: '+=240%', pin: true, scrub: .5, animation: tl, anticipatePin: 1 });
      return function () { ST.removeEventListener('refreshInit', fit); g.set(steps, { clearProps: 'all' }); };
    });
    mm.add('(max-width: 860px)', function () {
      var tl = build(false), cur = -1, seen = false;
      var go = function (i) {
        if (i === cur) return; cur = i;
        steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
        tl.tweenTo(i + .95, { duration: .9, ease: 'power2.out', overwrite: true });
      };
      var pick = function () {
        if (!seen) return;
        var c = list.scrollLeft + list.clientWidth / 2, best = 0, bd = 1e9;
        steps.forEach(function (s, k) { var d = Math.abs(s.offsetLeft - list.offsetLeft + s.offsetWidth / 2 - c); if (d < bd) { bd = d; best = k; } });
        go(best);
      };
      list.addEventListener('scroll', pick, { passive: true });
      var st = ST.create({ trigger: $('.hw-fold', r), start: 'top 78%', once: true, onEnter: function () { seen = true; pick(); } });
      return function () { list.removeEventListener('scroll', pick); st.kill(); steps.forEach(function (s) { s.classList.remove('is-on'); }); };
    });
  }

  /* ── 6 · client reviews: a ring you can turn; it waits while you read ── */
  function reviews() {
    var r = $('#testi-section'); if (!r || !on) return;
    var ring = $('.rv-ring', r), cards = $$('.rv-c', r), n = cards.length; if (!ring || n < 5) return;
    r.classList.add('is-js');
    var line = $('.rv-line', r), count = $('.rv-nav span', r), step = 360 / n, k = .08,
        rot = 0, vel = 0, target = null, drag = false, hover = false, vis = false, hold = 0, nextAt = 0,
        R = 700, front = -1, last = 0, raf = 0, drift = 0, lineW = 0, coarse = !T.fine;
    var pad = function (v) { return (v < 10 ? '0' : '') + v; };
    var render = function () {
      for (var i = 0; i < n; i++) {
        var a = i * step + rot; a = ((a + 180) % 360 + 360) % 360 - 180;
        var ab = Math.abs(a), c = cards[i];
        c.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + a.toFixed(3) + 'deg) translateZ(' + R + 'px)';
        c.style.opacity = ab < 64 ? 1 : ab > 90 ? 0 : ((90 - ab) / 26).toFixed(3);
        c.style.zIndex = 200 - Math.round(ab);
        c.style.pointerEvents = ab < 92 ? 'auto' : 'none';
      }
      var f = ((Math.round(-rot / step) % n) + n) % n;
      if (f !== front) { front = f; if (count) count.textContent = pad(f + 1) + ' / ' + pad(n); }
      if (line && lineW) line.style.transform = 'translate3d(' + (-((((drift - rot * 7) % lineW) + lineW) % lineW)).toFixed(1) + 'px,-50%,0)';
    };
    var size = function () {
      var cw = Math.min(370, Math.round(window.innerWidth * .8)), h = 0;
      r.style.setProperty('--cw', cw + 'px');
      cards.forEach(function (c) { c.style.height = 'auto'; h = Math.max(h, c.offsetHeight); c.style.height = ''; });
      r.style.setProperty('--ch', Math.max(h, 340) + 'px');
      R = Math.round((cw / 2) / Math.tan(Math.PI / n)) + (window.innerWidth < 861 ? 22 : 40);
      k = step / (cw * .92);
      if (line) lineW = line.scrollWidth / 2;
      render();
    };
    var near = function () { return Math.round(rot / step) * step; };
    var tick = function (t) {
      raf = 0;
      var dt = Math.min((t - last) / 1000, .05) || 0; last = t; drift += dt * 26;
      if (!drag) {
        if (target !== null) { var d = target - rot; rot += d * Math.min(1, dt * 5.5); if (Math.abs(d) < .03) { rot = target; target = null; nextAt = t + 5200; } }
        else if (t > hold && !hover && !r.contains(document.activeElement)) {
          if (coarse) { if (!nextAt) nextAt = t + 4200; if (t > nextAt) target = near() - step; }
          else rot -= 2.6 * dt;
        }
      }
      render();
      if (vis) raf = requestAnimationFrame(tick);
    };
    var wake = function () { if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    var go = function (dir) { target = (target !== null ? target : near()) + dir * step; hold = performance.now() + 9000; nextAt = 0; wake(); };
    var sx = 0, srot = 0, lx = 0, lt = 0, pid = null;
    ring.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = true; pid = e.pointerId; sx = lx = e.clientX; srot = rot; lt = e.timeStamp; vel = 0; target = null;
      ring.classList.add('is-drag'); try { ring.setPointerCapture(pid); } catch (x) {}
    });
    ring.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== pid) return;
      rot = srot + (e.clientX - sx) * k;
      var dt = (e.timeStamp - lt) || 16; vel = vel * .6 + ((e.clientX - lx) * k / dt * 1000) * .4; lx = e.clientX; lt = e.timeStamp;
    });
    var up = function (e) {
      if (!drag || (e && e.pointerId !== pid)) return;
      drag = false; ring.classList.remove('is-drag');
      target = Math.round((rot + clamp(vel, -260, 260) * .28) / step) * step;
      hold = performance.now() + (coarse ? 12000 : 2500); nextAt = 0;
    };
    ring.addEventListener('pointerup', up); ring.addEventListener('pointercancel', up); ring.addEventListener('lostpointercapture', up);
    ring.addEventListener('mouseenter', function () { hover = true; if (target === null && !drag) target = near(); });
    ring.addEventListener('mouseleave', function () { hover = false; });
    ring.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var bs = $$('.rv-nav button', r);
    if (bs[0]) bs[0].addEventListener('click', function () { go(1); });
    if (bs[1]) bs[1].addEventListener('click', function () { go(-1); });
    size();
    window.addEventListener('resize', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(ring);
  }

  /* ── 7 · life in Australia: the letters open until the photo fills the screen ── */
  function life() {
    var r = $('#life'); if (!r || !on) return;
    r.classList.add('is-js');
    var pin = $('.lf-pin', r), stage = $('.lf-stage', r), word = $('.lf-word', r), cards = $$('.lf-cards li', r);
    var H = function () { return stage.offsetHeight; };
    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: pin, start: 'top top+=' + NAV, scrub: .45, invalidateOnRefresh: true,
      end: function () { return '+=' + Math.max(200, pin.offsetHeight - 2 * H()); }
    } });
    tl.fromTo(word, { scale: 1 }, { scale: 30, duration: 5, ease: 'power3.in' }, 0)
      .fromTo($('.lf-photo', r), { scale: 1.14 }, { scale: 1, duration: 5.4 }, 0)
      .to([$('.lf-plate', r), $('.lf-tint', r)], { autoAlpha: 0, duration: 1.1 }, 3.9)
      .to($('.lf-shade', r), { opacity: 1, duration: 1.2 }, 4.2)
      .fromTo([$('.lf-head', r), $('.lf-foot', r)], { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1, ease: 'power2.out', stagger: .15 }, 4.7);
    var depth = [1.25, .8, 1.5, .95];
    cards.forEach(function (c, i) {
      tl.fromTo(c, { y: function () { return H() * (1.02 + (depth[i] || 1) * .42); } }, { y: 0, duration: 4.4 + (depth[i] || 1) * .6, ease: 'power2.out' }, 5 + i * .22);
    });
    tl.to({}, { duration: .2 });
  }

  /* ── 8 · why Truvia: on phones the row in the middle of the screen fills with blue ── */
  function why() {
    var r = $('#why'); if (!r || !ST || mq('(hover:hover) and (pointer:fine)')) return;
    $$('.wy-rows li', r).forEach(function (li) {
      ST.create({ trigger: li, start: 'top 50%', end: 'bottom 50%', toggleClass: { targets: li, className: 'is-on' } });
    });
  }

  /* ── 9 · the question: the plane swings on its thread and wipes one line into the other ── */
  function ask() {
    var r = $('#ask'); if (!r || !on) return;
    var stage = $('.qw-stage', r), els = [$('.qw-a', r), $('.qw-b', r)], pend = $('.qw-pend', r), plane = $('.qw-pl', r);
    if (!stage || !els[0] || !els[1] || !pend || !plane) return;
    r.classList.add('is-js');
    var W = 0, P = 400, L = 600, thMax = 1, thC = .75, th = 0, om = 0, omPrev = 0, cur = 0, pass = null, phi = 0,
        dragging = false, userE = false, raf = 0, last = 0, vis = false, started = false, box = [null, null], wake;
    var clip = function (i, side, a) {
      var b = box[i], t = Math.tan(a), x0 = (W / 2 + (b.t + P) * t - b.l).toFixed(1), x1 = (W / 2 + (b.t + b.h + P) * t - b.l).toFixed(1);
      els[i].style.clipPath = els[i].style.webkitClipPath = side < 0
        ? 'polygon(-4000px 0,' + x0 + 'px 0,' + x1 + 'px 100%,-4000px 100%)'
        : 'polygon(' + x0 + 'px 0,4000px 0,4000px 100%,' + x1 + 'px 100%)';
    };
    var draw = function () {
      pend.style.transform = 'rotate(' + (-th).toFixed(4) + 'rad)';
      var nx = 1 - cur;
      if (!pass) {
        els[cur].style.visibility = 'visible'; els[cur].style.clipPath = els[cur].style.webkitClipPath = 'none';
        els[nx].style.visibility = 'hidden';
      } else {
        els[nx].style.visibility = 'visible';
        clip(nx, -pass.dir, phi); clip(cur, pass.dir, phi);
      }
    };
    var size = function () {
      W = stage.clientWidth;
      var hA = els[0].offsetHeight, hB = els[1].offsetHeight, th0 = Math.max(hA, hB), ph = plane.getBoundingClientRect().height || 90;
      els[0].style.top = (th0 - hA) / 2 + 'px'; els[1].style.top = (th0 - hB) / 2 + 'px';
      els[0].style.transform = els[1].style.transform = 'none';
      r.style.setProperty('--qh', Math.round(th0 + 44 + ph) + 'px');
      P = clamp(W * .36, 380, 520); L = P + th0 + 40;
      pend.style.top = -P + 'px'; r.style.setProperty('--L', L + 'px');
      thMax = Math.atan((W / 2 + 24) / P); thC = thMax * .7;
      for (var i = 0; i < 2; i++) box[i] = { l: els[i].offsetLeft, t: els[i].offsetTop, h: els[i].offsetHeight };
      if (!started) th = -thMax * 1.1;
      draw();
    };
    var begin = function (dir) { pass = { dir: dir, back: false }; phi = th; };
    var logic = function () {
      if (pass && !pass.back) {
        phi = th;
        if (th * pass.dir >= thC) { cur = 1 - cur; pass = null; }
        else if (!dragging && om * pass.dir < -.02) {
          var p = pass, o = { v: phi }; p.back = true;
          g.to(o, { v: -p.dir * thMax * 1.25, duration: .55, ease: 'power2.out',
            onUpdate: function () { if (pass === p) { phi = o.v; wake(); } },
            onComplete: function () { if (pass === p) { pass = null; draw(); } } });
        }
      }
      if (!pass && userE && Math.abs(th) >= thC && (dragging || (omPrev * om <= 0 && Math.abs(th) >= thC * 1.1))) begin(th > 0 ? -1 : 1);
    };
    var tick = function (t) {
      raf = 0;
      var dt = Math.min((t - last) / 1000, .034) || 0; last = t;
      if (!dragging) {
        omPrev = om;
        om += (-10 * Math.sin(th) - .55 * om) * dt; th += om * dt;
        if (Math.abs(th) < .003 && Math.abs(om) < .01 && !pass) { th = 0; om = 0; userE = false; draw(); return; }
      }
      logic(); draw();
      if (vis) raf = requestAnimationFrame(tick);
    };
    wake = function () { if (vis && started && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    var ang = function (e) { var b = stage.getBoundingClientRect(); return clamp(Math.atan2(e.clientX - b.left - W / 2, Math.max(40, e.clientY - b.top + P)), -thMax * 1.12, thMax * 1.12); };
    var pid = null, lt = 0;
    plane.addEventListener('pointerdown', function (e) {
      if (e.button || !started) return;
      dragging = true; userE = true; pid = e.pointerId; lt = e.timeStamp; om = 0;
      plane.classList.add('is-drag'); try { plane.setPointerCapture(pid); } catch (x) {}
      e.preventDefault(); wake();
    });
    plane.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var a = ang(e), dt = Math.max(8, e.timeStamp - lt) / 1000; lt = e.timeStamp;
      omPrev = om; om = om * .5 + ((a - th) / dt) * .5; th = a;
    });
    var up = function (e) {
      if (!dragging || (e && e.pointerId !== pid)) return;
      dragging = false; plane.classList.remove('is-drag'); om = clamp(om, -7, 7); wake();
    };
    plane.addEventListener('pointerup', up); plane.addEventListener('pointercancel', up); plane.addEventListener('lostpointercapture', up);
    size();
    window.addEventListener('resize', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; wake(); }).observe(r);
    ST.create({ trigger: stage, start: 'top 62%', once: true, onEnter: function () {
      started = true; th = -thMax * 1.1; om = 0; begin(1); vis = true; wake();
    } });
  }

  /* ── 10 · footer: the giant word rises from the bottom edge ── */
  function foot() {
    var b = $('.ft-big'); if (!b || !on) return;
    g.fromTo(b, { yPercent: 58 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: document.body, scrub: .4, invalidateOnRefresh: true,
      start: function () { return ST.maxScroll(window) - b.offsetHeight * 1.15; }, end: 'max' } });
  }

  var run = [proof, pathways, how, reviews, life, why, ask, foot];
  run.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
