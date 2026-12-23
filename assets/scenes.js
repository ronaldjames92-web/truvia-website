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

  /* ── 2 · proof: the statement rises line by line, its photographs open from a slit,
          then the numbers roll into place like a departure board ── */
  function proof() {
    var r = $('#proof'); if (!r || !on) return;
    r.classList.add('is-js');
    var say = $('.pf-say', r), split = null, ctx = null, lastW = 0, rise = null;
    window.addEventListener('truvia:through', function (e) { if (rise) { if (e.detail) rise.play(); else rise.reverse(); } });
    var build = function () {
      lastW = window.innerWidth; rise = null;
      if (split) { split.revert(); split = null; }
      if (ctx) ctx.revert();
      ctx = g.context(function () {
        if (window.SplitText) {
          split = new window.SplitText(say, { type: 'lines', mask: 'lines', linesClass: 'pf-l' });
          /* on a computer this section lies under the hero and is shown through its opening:
             the lines rise as the opening spreads (hero.js says when), not at a point of the scroll */
          var lying = r.classList.contains('dh-under'),
              v = { yPercent: 112, duration: 1.2, ease: 'expo.out', stagger: .09 };
          if (lying) v.paused = true; else v.scrollTrigger = { trigger: say, start: 'top 84%', toggleActions: 'play none none reverse' };
          var tw = g.from(split.lines, v);
          if (lying) { rise = tw; if (T.through) tw.progress(1); }
        }
        var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: say, start: 'top 74%', end: 'bottom 52%', scrub: .6 } });
        $$('.pf-pic', say).forEach(function (p, i) {
          tl.fromTo(p, { clipPath: 'inset(0% 48.5% 0% 48.5%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, i * .55);
          tl.fromTo($('img', p), { scale: 1.7 }, { scale: 1, duration: 1.2 }, i * .55);
        });
      });
    };
    if (say) {
      build();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); ST.refresh(); });
      var rt = 0;
      window.addEventListener('resize', function () {
        if (window.innerWidth === lastW) return;
        clearTimeout(rt); rt = setTimeout(build, 260);
      });
    }
    var band = $('.pf-band', r), cols = [];
    $$('.pf-stats b', r).forEach(function (b, bi) {
      var sr = document.createElement('span'), vis = document.createElement('span'), k = 0;
      sr.className = 'pf-sr'; sr.textContent = b.textContent.replace(/[^\d.,+]/g, '');
      vis.setAttribute('aria-hidden', 'true');
      Array.prototype.slice.call(b.childNodes).forEach(function (nd) {
        if (nd.nodeType !== 3) { vis.appendChild(nd); return; }
        nd.nodeValue.split('').forEach(function (ch) {
          var el = document.createElement('span');
          if (!/\d/.test(ch)) { el.className = 'pf-ch'; el.textContent = ch; vis.appendChild(el); return; }
          var n = 12 + k * 7 + bi * 3, html = '';
          for (var j = 0; j < n; j++) html += '<em>' + (((+ch - (n - 1 - j)) % 10 + 10) % 10) + '</em>';
          el.className = 'pf-d'; el.innerHTML = '<s>' + ch + '</s><u>' + html + '</u>';
          vis.appendChild(el);
          cols.push({ el: el.lastChild, n: n, d: bi * .13 + k * .1 });
          g.set(el.lastChild, { yPercent: 100 / n });
          k++;
        });
      });
      b.textContent = ''; b.appendChild(sr); b.appendChild(vis);
    });
    if (band) ST.create({ trigger: band, start: 'top 80%', once: true, onEnter: function () {
      band.classList.add('is-in');
      cols.forEach(function (c) {
        g.to(c.el, { yPercent: -100 * (c.n - 1) / c.n, duration: 1.9 + c.d, delay: c.d, ease: 'power3.out' });
      });
    } });
    var near = $('.pf-near', r);
    if (near) g.fromTo(near, { yPercent: 46, rotate: -24 }, { yPercent: -50, rotate: -4, ease: 'none',
      scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
  }

  /* ── 3 · visa pathways: each panel slides over the one before it; its film plays only while it is on screen ── */
  function pathways() {
    var r = $('#pathways'); if (!r || !on) return;
    r.classList.add('is-js');
    var stack = $('.pw-stack', r), ps = $$('.pw-p', r), n = ps.length;
    if (!stack || n < 2) return;
    /* the lighter film on phones and on a connection the browser reports as slow */
    var conn = navigator.connection || {}, slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    var small = mq('(max-width: 860px)') || slow, save = !!conn.saveData,
        vids = ps.map(function (p) { return $('.pw-v', p); }), ready = [], counted = [],
        inView = false, entered = false, pos = 0;
    var load = function (i) {
      var v = vids[i]; if (!v || ready[i] || save) return; ready[i] = true;
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      /* the still behind the film is its own first frame, so fading out just before the end hides the loop point */
      v.addEventListener('timeupdate', function () {
        if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1);
      });
      /* once this film is running, fetch the next one, so it is ready before its panel arrives */
      v.addEventListener('playing', function () { if (i + 1 < n) load(i + 1); });
      v.preload = 'auto';
      v.src = v.getAttribute(small ? 'data-src-s' : 'data-src');
      v.load();
    };
    var play = function (i, yes) {
      var v = vids[i]; if (!v || save) return;
      if (yes) { load(i); if (v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      else if (ready[i] && !v.paused) v.pause();
    };
    var count = function (i) {
      if (counted[i]) return; counted[i] = true;
      $$('.pw-copy dd', ps[i]).forEach(function (dd, k) {
        var txt = dd.textContent, parts = txt.split(/(\d+)/), o = { v: 0 };
        if (parts.length < 2) return;
        dd.style.minWidth = dd.offsetWidth + 'px';
        g.to(o, { v: 1, duration: 1.4, delay: .3 + k * .14, ease: 'power2.out',
          onUpdate: function () { dd.textContent = parts.map(function (s, j) { return j % 2 ? String(Math.round(+s * o.v)) : s; }).join(''); },
          onComplete: function () { dd.textContent = txt; dd.style.minWidth = ''; } });
      });
    };
    var sync = function () {
      for (var i = 0; i < n; i++) {
        play(i, inView && pos > i - .6 && pos < i + .45);        // one film runs at a time: two at once made the scroll stutter
        if (inView && pos > i - 1.4 && pos < i + 1.2) load(i);   // the film in view and the next one, never the whole set at once
        var isIn = i === 0 ? entered : pos > i - .4;
        if (ps[i].classList.contains('is-in') !== isIn) { ps[i].classList.toggle('is-in', isIn); if (isIn) count(i); }
      }
    };
    var rise = function (tl, p, at) {
      var vid = $('.pw-vid', p), num = $$('.pw-n', p), near = $('.pw-near', p);
      if (vid) tl.fromTo(vid, { yPercent: -6, scale: 1.14 }, { yPercent: 0, scale: 1, duration: 1 }, at);
      if (num.length) tl.fromTo(num, { yPercent: 16 }, { yPercent: 0, duration: 1 }, at);
      if (near) tl.fromTo(near, { yPercent: 70 }, { yPercent: -12, duration: 1 }, at);
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: stack, start: 'top top+=' + NAV, scrub: .35, invalidateOnRefresh: true,
      end: function () { return '+=' + (stack.offsetHeight - ps[0].offsetHeight); },
      onUpdate: function (self) { pos = self.progress * (n - 1); sync(); }
    } });
    ps.forEach(function (p, i) {
      if (i < n - 1) {
        var dim = document.createElement('i'); dim.className = 'pw-dim'; dim.setAttribute('aria-hidden', 'true'); p.appendChild(dim);
        tl.to($('.pw-in', p), { scale: .93, duration: 1 }, i); tl.fromTo(dim, { opacity: 0 }, { opacity: .55, duration: 1 }, i);
      }
      if (i > 0) rise(tl, p, i - 1);
    });
    rise(g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: stack, start: 'top bottom', end: 'top top+=' + NAV, scrub: .35 } }), ps[0], 0);
    ST.create({ trigger: stack, start: 'top 58%', onEnter: function () { entered = true; sync(); }, onLeaveBack: function () { entered = false; sync(); } });
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; sync(); }, { rootMargin: '30% 0px' }).observe(stack);
    /* the first film is fetched ahead of time, so it is already running when its panel arrives:
       on a computer shortly after the page has loaded, on a phone once the panels are two screens away */
    if (small) {
      var near0 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near0.disconnect(); load(0); } }, { rootMargin: '220% 0px' });
      near0.observe(stack);
    } else {
      var first = function () { setTimeout(function () { load(0); }, 1600); };
      if (document.readyState === 'complete') first(); else window.addEventListener('load', first);
    }
  }

  /* ── 5 · how it works: the plane follows the route and each stage lights up as it passes ── */
  function how() {
    var r = $('#how') || $('.hw'); if (!r || !on) return;   /* the visa page reuses this scene under its own id */
    var route = $('.hw-route', r), svg = route && $('svg', route), ghost = $('.hw-ghost', r), line = $('.hw-line', r), plane = $('.hw-plane', r),
        wps = $$('.hw-wp', r), list = $('.hw-steps', r), steps = $$('.hw-steps li', r), nums = $$('.hw-big b', r), n = steps.length;
    if (!route || !svg || !line || !plane || wps.length !== n) return;
    r.classList.add('is-js');
    /* the route as fractions of its box: off-screen left, the five waypoints, off-screen top right */
    var PX = [-.4, 0, .2, .4, .6, .8, 1.4], PY = [.98, .78, .5, .68, .38, .2, -.5];
    var W = 0, H = 0, len = 0, L0 = 0, L1 = 1, wl = [], cur = -2, prog = 0, onStep = null;
    var lenAtX = function (x) {
      var a = 0, b = len;
      for (var k = 0; k < 24; k++) { var m = (a + b) / 2; if (line.getPointAtLength(m).x < x) a = m; else b = m; }
      return (a + b) / 2;
    };
    var draw = function (p) {
      prog = p; if (!len) return;
      var L = L0 + (L1 - L0) * p, pt = line.getPointAtLength(L),
          a = line.getPointAtLength(Math.max(0, L - 3)), b = line.getPointAtLength(Math.min(len, L + 3));
      plane.style.transform = 'translate3d(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px,0) rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(2) + 'deg)';
      line.style.strokeDashoffset = (len - L).toFixed(1);
      var k = -1;
      for (var i = 0; i < n; i++) if (L >= wl[i] - 2) k = i;
      if (k === cur) return; cur = k;
      if (onStep) onStep(k);
      steps.forEach(function (s, i) { s.classList.toggle('is-on', i === k); s.classList.toggle('is-past', i < k); });
      wps.forEach(function (w, i) { w.classList.toggle('is-on', i <= k); });
      g.to(nums, { opacity: function (i) { return i === Math.max(k, 0) ? 1 : 0; }, duration: .45, ease: 'power2.out', overwrite: true });
    };
    var layout = function () {
      W = route.clientWidth; H = route.clientHeight; if (!W || !H) return;
      var p = PX.map(function (x, i) { return [x * W, PY[i] * H]; }), t = .18, f = function (v) { return v.toFixed(1); },
          d = 'M' + f(p[0][0]) + ' ' + f(p[0][1]);
      for (var i = 0; i < p.length - 1; i++) {
        var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
        d += ' C' + f(p1[0] + (p2[0] - p0[0]) * t) + ' ' + f(p1[1] + (p2[1] - p0[1]) * t) + ' ' + f(p2[0] - (p3[0] - p1[0]) * t) + ' ' + f(p2[1] - (p3[1] - p1[1]) * t) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
      }
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      ghost.setAttribute('d', d); line.setAttribute('d', d);
      len = line.getTotalLength();
      var off = route.getBoundingClientRect().left;
      L0 = lenAtX(-off - 80); L1 = lenAtX(window.innerWidth - off + 80);
      wl = wps.map(function (w, i) { return lenAtX(PX[i + 1] * W); });
      line.style.strokeDasharray = len.toFixed(1) + ' ' + len.toFixed(1);
      cur = -2; draw(prog);
    };
    var near = $('.hw-near', r);
    if (near) g.fromTo(near, { yPercent: -18 }, { yPercent: 26, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    var mm = g.matchMedia();
    mm.add('(min-width: 861px)', function () {
      layout(); ST.addEventListener('refreshInit', layout);
      var o = { p: 0 }, tl = g.timeline({ defaults: { ease: 'none' } });
      tl.to(o, { p: 1, duration: 1, onUpdate: function () { draw(o.p); } }).to({}, { duration: .05 });
      ST.create({ trigger: $('.hw-pin', r), start: 'top top+=' + NAV, end: '+=230%', pin: true, scrub: .7, animation: tl, anticipatePin: 1 });
      return function () { ST.removeEventListener('refreshInit', layout); };
    });
    /* phones held upright: the same as on a computer — the scene is held and the plane follows the scrolling;
       the stage cards slide along with it. Decided once, by the screen as it is when the page opens. */
    var pinEl = $('.hw-pin', r);
    var room = function () { var bar = document.getElementById('mbar'); return window.innerHeight - (bar ? bar.offsetHeight : 0); };
    var fits = function () {
      r.classList.add('is-held'); r.classList.remove('is-tight');
      if (pinEl.offsetHeight > room() - NAV) r.classList.add('is-tight');          // closer spacing when it would not clear the menu
      if (pinEl.offsetHeight - room() > 24) { r.classList.remove('is-held', 'is-tight'); return false; }
      return true;
    };
    mm.add('(max-width: 860px) and (orientation: portrait)', function () {
      if (!fits()) return swipe();
      layout(); ST.addEventListener('refreshInit', layout);
      var o = { p: 0 }, tl = g.timeline({ defaults: { ease: 'none' } });
      tl.to(o, { p: 1, duration: 1, onUpdate: function () { draw(o.p); } }).to({}, { duration: .05 });
      onStep = function (k) {
        var s = steps[Math.max(k, 0)];
        g.to(list, { scrollLeft: Math.max(0, s.offsetLeft - list.offsetLeft + s.offsetWidth / 2 - list.clientWidth / 2), duration: .7, ease: 'power3.out', overwrite: true });
      };
      /* held with its lower edge on the contact bar; a scene shorter than the screen sits just under the menu */
      var from = function () {
        var box = /pin-spacer/.test(pinEl.parentNode.className) ? pinEl.parentNode : pinEl;
        return Math.round(box.getBoundingClientRect().top + (window.pageYOffset || 0) - Math.min(NAV, room() - pinEl.offsetHeight));
      };
      ST.create({ trigger: pinEl, start: from, end: function () { return from() + Math.round(window.innerHeight * 1.5); },
        pin: true, scrub: .5, animation: tl, anticipatePin: 1, invalidateOnRefresh: true });
      return function () { ST.removeEventListener('refreshInit', layout); onStep = null; r.classList.remove('is-held', 'is-tight'); list.scrollLeft = 0; };
    });
    /* a phone held sideways, or a screen too short to hold the scene: swipe the cards and the plane flies to each stage */
    mm.add('(max-width: 860px) and (orientation: landscape)', function () { return swipe(); });
    function swipe() {
      layout(); ST.addEventListener('refreshInit', layout);
      var o = { p: 0 }, at = -1, seen = false;
      var go = function (i) {
        if (i === at) return; at = i;
        g.to(o, { p: (wl[i] - L0) / (L1 - L0) + .015, duration: 1.15, ease: 'power2.inOut', overwrite: true, onUpdate: function () { draw(o.p); } });
      };
      var pick = function () {
        if (!seen) return;
        var c = list.scrollLeft + list.clientWidth / 2, best = 0, bd = 1e9;
        steps.forEach(function (s, k) { var d = Math.abs(s.offsetLeft - list.offsetLeft + s.offsetWidth / 2 - c); if (d < bd) { bd = d; best = k; } });
        go(best);
      };
      list.addEventListener('scroll', pick, { passive: true });
      var st = ST.create({ trigger: route, start: 'top 72%', once: true, onEnter: function () { seen = true; pick(); } });
      return function () { ST.removeEventListener('refreshInit', layout); list.removeEventListener('scroll', pick); st.kill(); };
    }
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
    /* the photographs drift up at different speeds, nearer ones faster, and keep moving until the scene ends */
    var depth = [1.05, 1.7, .85, 1.4, .65];
    cards.forEach(function (c, i) {
      var d = depth[i] || 1;
      tl.fromTo(c, { y: function () { return H() * (1.02 + d * .55); } }, { y: function () { return -H() * .045 * d; }, duration: 5.6, ease: 'power1.out' }, 5 + i * .12);
    });
    tl.to({}, { duration: .2 });
  }

  /* ── 8 · why Truvia: with a mouse a photograph follows the cursor over the rows;
          on touch screens the row in the middle of the screen fills and its photograph slides in ── */
  function why() {
    var r = $('#why'); if (!r) return;
    var rows = $$('.wy-rows li', r);
    if (!mq('(hover:hover) and (pointer:fine)')) {
      r.classList.add('is-touch'); if (on) r.classList.add('is-js');
      if (ST) rows.forEach(function (li) {
        ST.create({ trigger: li, start: 'top 50%', end: 'bottom 50%', toggleClass: { targets: li, className: 'is-on' } });
        var ph = $('.wy-pic figure', li);
        if (ph && on) ST.create({ trigger: ph, start: 'top 86%', once: true, onEnter: function () { ph.classList.add('is-seen'); } });
      });
      return;
    }
    if (!on) return;
    /* mouse: one row is open at a time. The open row turns blue and its photograph unfolds below the words. The row
       above closes by the same amount, so the list keeps its height and the pointer never slips out of the row it opened. */
    var open = function (i) { rows.forEach(function (li, k) { li.classList.toggle('is-on', k === i); }); };
    r.classList.add('is-acc'); open(0);
    rows.forEach(function (li, i) {
      var im = $('.wy-pic img', li); if (im) im.loading = 'eager';
      li.addEventListener('pointerenter', function () { open(i); });
      li.addEventListener('click', function () { open(i); });
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add('is-live'); }); });
  }

  /* ── 9 · the question: the plane swings on its thread and wipes one line into the other ── */
  function ask() {
    var r = $('#ask'); if (!r || !on) return;
    var stage = $('.qw-stage', r), els = [$('.qw-a', r), $('.qw-b', r)], pend = $('.qw-pend', r), plane = $('.qw-pl', r);
    if (!stage || !els[0] || !els[1] || !pend || !plane) return;
    r.classList.add('is-js');
    var wins = $$('.qw-w', r), dep = [1, -.8, .55];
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
      /* the windows lean a little against the swing of the plane */
      for (var w = 0; w < wins.length; w++) wins[w].style.transform = 'translate3d(' + (th * dep[w] * -24).toFixed(1) + 'px,0,0) rotate(' + (th * dep[w] * 3).toFixed(2) + 'deg)';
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
      r.classList.add('is-open');
    } });
    $$('.qw-w>span', r).forEach(function (el, i) {
      var d = [1, .7, 1.5][i] || 1;
      g.fromTo(el, { yPercent: 26 * d }, { yPercent: -26 * d, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    });
    var near = $('.qw-near', r);
    if (near) g.fromTo(near, { yPercent: 40, rotate: 10 }, { yPercent: -46, rotate: 34, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
  }

  /* ── 10 · footer: the giant word rises from the bottom edge ── */
  function foot() {
    var b = $('.ft-big'); if (!b || !on || T.footDone) return; T.footDone = true;
    g.fromTo(b, { yPercent: 58 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: document.body, scrub: .4, invalidateOnRefresh: true,
      start: function () { return ST.maxScroll(window) - b.offsetHeight * 1.15; }, end: 'max' } });
  }

  var run = [proof, pathways, how, reviews, life, why, ask, foot];
  run.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
