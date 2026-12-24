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
    var hold = $('.pf3-hold', r), stage = $('.pf3-stage', r), h = $('.pf3-h', r);
    var words = $$('.pf3-w', r), beats = $$('.pf3-b', r);
    if (!hold || !stage || !h || words.length < 2 || beats.length !== words.length) return;
    r.classList.add('is-js');
    var idx = $$('.pf3-idx li', r), bar = $('.pf3-bar i', r), say = $('.pf-say', r), leaf = $('.pf3-leaf', r), film = $('.pf3-film', r);
    var small = mq('(max-width: 860px)'), last = beats.length - 1;

    /* REVIEW ONLY: other looks of this scene, chosen in the address (?look=2 … 5), for the owner to compare.
       2 the night film with a lighter shade · 3 a daylight film of Sydney · 4 paper, the film inside the letters · 5 a dusk film ·
       6 no giant word: three doors over the daylight film, the open one carries the words */
    var look = +((location.search.match(/[?&]look=([2-6])/) || [])[1] || 1), paper = look === 4;
    var other = { 3: 'gsm-hero', 4: 'gsm-hero', 5: 'pw-482', 6: 'gsm-hero' }[look];
    if (look > 1) r.classList.add('pf3-l' + look);
    if (other && film) {
      var pic = $('img', film), vid = $('video', film);
      if (pic) { pic.removeAttribute('srcset'); pic.src = 'uploads/scenes/' + other + '-' + (small ? '800' : '1600') + '.webp'; }
      if (vid) { vid.setAttribute('data-src', 'uploads/video/' + other + '-hi.mp4'); vid.setAttribute('data-src-s', 'uploads/video/' + other + '-lo.mp4'); }
    }

    /* the heading keeps its words for screen readers; each letter becomes its own piece so it can rise */
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    var chars = words.map(function (w) {
      var t = w.textContent; w.textContent = ''; w.setAttribute('aria-hidden', 'true');
      return t.split('').map(function (ch) {
        var s = document.createElement('span'); s.className = 'pf3-c'; s.textContent = ch; w.appendChild(s); return s;
      });
    });
    /* the widest word spans the stage, unless the stage is too short for letters that tall */
    var lastW = 0;
    var fit = function () {
      var W = h.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      lastW = window.innerWidth;
      h.style.setProperty('--fs', '100px');
      var widest = 1; words.forEach(function (w) { widest = Math.max(widest, w.offsetWidth); });
      h.style.setProperty('--fs', Math.min(100 * W / widest, H * (small ? .22 : .4)).toFixed(1) + 'px');
      if (paper) measure();
    };
    /* look 4: the film sits in a band behind the word; a paper-coloured sheet over it has the letters cut out,
       redrawn only while the letters are moving */
    var band, cv, cx, lay = null, until = 0;
    var measure = function () {
      if (!cx) return;
      var probe = document.createElement('i'); probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      words[0].appendChild(probe);
      var hb = h.getBoundingClientRect(), base = probe.getBoundingClientRect().bottom - hb.top; words[0].removeChild(probe);
      var cs = getComputedStyle(h);
      lay = { W: band.offsetWidth + 4, H: band.offsetHeight + 4, x0: band.offsetLeft - 2, base: base + 2, up: cs.textTransform === 'uppercase', font: '400 ' + cs.fontSize + ' ' + cs.fontFamily, ch: parseFloat(cs.fontSize),
        xs: words.map(function (w, wi) { return chars[wi].map(function (c) { return w.offsetLeft + c.offsetLeft; }); }) };
      var d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(lay.W * d); cv.height = Math.round(lay.H * d); lay.d = d;
      draw();
    };
    var draw = function () {
      if (!lay) return;
      cx.setTransform(lay.d, 0, 0, lay.d, 0, 0);
      cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#EBE8E8'; cx.fillRect(0, 0, lay.W, lay.H);
      cx.font = lay.font; cx.textBaseline = 'alphabetic'; cx.textAlign = 'left';
      cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = '#000';
      chars.forEach(function (cs, wi) {
        cs.forEach(function (c, ci) {
          var y = +g.getProperty(c, 'yPercent') || 0; if (y > 108 || y < -108) return;
          cx.fillText(lay.up ? c.textContent.toUpperCase() : c.textContent, lay.xs[wi][ci] - lay.x0, lay.base + y / 100 * lay.ch);
        });
      });
      cx.globalCompositeOperation = 'source-over';
    };
    if (paper && film) {
      cv = document.createElement('canvas'); cx = cv.getContext && cv.getContext('2d');
      if (cx) {
        band = document.createElement('span'); band.className = 'pf3-band'; band.setAttribute('aria-hidden', 'true');
        cv.className = 'pf3-cv'; band.appendChild(film); band.appendChild(cv); h.insertBefore(band, h.firstChild);
        g.ticker.add(function () { if (performance.now() < until) draw(); });
      } else { paper = false; r.classList.remove('pf3-l4'); }
    }
    fit();

    /* the mission sentence lights up word by word while its beat is on stage */
    var lit = null;
    if (say && window.SplitText) {
      var sp = new window.SplitText(say, { type: 'words', wordsClass: 'pf-wd' });
      lit = g.fromTo(sp.words, { opacity: .26 }, { opacity: 1, ease: 'none', duration: .5, stagger: .1, paused: true });
    }
    /* the numbers: each digit is a column that rolls to its figure */
    var cols = [];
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
          cols.push({ el: el.lastChild, n: n, d: bi * .11 + k * .09 });
          k++;
        });
      });
      b.textContent = ''; b.appendChild(sr); b.appendChild(vis);
    });
    var roll = function () {
      cols.forEach(function (c) {
        g.fromTo(c.el, { yPercent: 100 / c.n }, { yPercent: -100 * (c.n - 1) / c.n, duration: 1.7 + c.d, delay: .35 + c.d, ease: 'power3.out', overwrite: true });
      });
    };

    /* one beat on stage at a time: its word rises letter by letter, its proof follows */
    var kids = beats.map(function (b) { return $$('li, .pf-say', b); });
    var cur = -1, seen = false, p = 0;

    /* look 6: three doors side by side over the film (stacked on a phone). The open door is wide and carries
       its word and proof; the closed ones are narrow, tinted, and show only their word. A click opens a door. */
    var doors = null, dwrap = null, dv = [], dc = [], dht = [], N = 6, prog = null;
    var size = function () {
      if (!dwrap) return;
      var total = small ? dwrap.clientHeight : dwrap.clientWidth; if (!total) return;
      N = small ? Math.max(4, total / 70 - 2) : 6;
      dwrap.style.setProperty('--cw', (total / (N + 2)).toFixed(1) + 'px');
      dwrap.style.setProperty('--ow', (total * N / (N + 2)).toFixed(1) + 'px');
      doors.forEach(function (d, k) { g.set(d, { flexGrow: k === cur ? N : 1 }); });
    };
    var jump = function (i) {
      var st = prog && prog.scrollTrigger; if (!st) return;
      var y = st.start + (st.end - st.start) * [.12, .48, .86][i];
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    };
    if (look === 6) {
      var kick = $('.pf-k', r), names = chars.map(function (cs) { return cs.map(function (c) { return c.textContent; }).join(''); });
      dwrap = document.createElement('div'); dwrap.className = 'pf3-doors';
      doors = beats.map(function (b, i) {
        var d = document.createElement('div'), num = '0' + (i + 1); d.className = 'pf3-door';
        var v1 = document.createElement('div'); v1.className = 'pf3-dv'; v1.setAttribute('aria-hidden', 'true');
        v1.innerHTML = '<span></span><b>' + num + '</b>'; v1.firstChild.textContent = names[i];
        var c1 = document.createElement('div'); c1.className = 'pf3-dc';
        c1.innerHTML = '<p class="pf3-dk" aria-hidden="true"><b>' + num + '</b><span></span></p><div class="pf3-dh" aria-hidden="true"><span><i></i></span></div>';
        $('.pf3-dk span', c1).textContent = kick ? kick.textContent : ''; $('i', c1).textContent = names[i];
        c1.appendChild(b); d.appendChild(v1); d.appendChild(c1); dwrap.appendChild(d);
        dv.push(v1); dc.push(c1); dht.push($('i', c1));
        d.addEventListener('click', function () { if (cur !== i) jump(i); });
        return d;
      });
      $('.pf3-in', r).appendChild(dwrap);
      g.set(dc, { autoAlpha: 0 });
      size();
    }
    chars.forEach(function (c) { g.set(c, { yPercent: 112 }); });
    g.set(beats, { autoAlpha: 0 });
    if (paper) draw();
    var to = function (i, dir) {
      if (i === cur) return;
      var was = cur, wait = doors ? .55 : was >= 0 ? .36 : 0; cur = i;
      until = performance.now() + 2600;
      if (doors) doors.forEach(function (d, k) {
        var open = k === i;
        d.classList.toggle('is-open', open);
        g.to(d, { flexGrow: open ? N : 1, duration: 1.05, ease: 'expo.inOut', overwrite: true });
        g.to(dv[k], { autoAlpha: open ? 0 : 1, duration: .35, delay: open ? 0 : .55, overwrite: true });
        g.to(dc[k], { autoAlpha: open ? 1 : 0, duration: open ? .4 : .22, delay: open ? .5 : 0, overwrite: true });
        if (open) g.fromTo(dht[k], { yPercent: 108 }, { yPercent: 0, duration: .9, ease: 'expo.out', delay: .55, overwrite: true });
      });
      if (was >= 0) {
        g.to(chars[was], { yPercent: dir > 0 ? -112 : 112, duration: .34, ease: 'power2.in', stagger: .012, overwrite: true });
        g.to(beats[was], { autoAlpha: 0, duration: .3, ease: 'power1.in', overwrite: true });
      }
      idx.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
      if (i < 0) return;
      g.fromTo(chars[i], { yPercent: dir > 0 ? 112 : -112 }, { yPercent: 0, duration: .8, ease: 'expo.out', stagger: .035, delay: wait, overwrite: true });
      g.fromTo(beats[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: .45, delay: wait + .12, overwrite: true });
      g.fromTo(kids[i], { y: dir > 0 ? 38 : -38, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .09, delay: wait + .16, overwrite: true });
      if (i === last) roll();
    };
    var CUT = [.3, .66];
    var beatAt = function (v) { return v < CUT[0] ? 0 : v < CUT[1] ? 1 : last; };
    var apply = function () {
      if (bar) g.set(bar, { scaleX: p });
      if (lit) lit.progress(Math.max(0, Math.min(1, (p - CUT[0] - .02) / (CUT[1] - CUT[0] - .1))));
      if (!seen) return;
      var b = beatAt(p); if (b !== cur) to(b, b > cur ? 1 : -1);
    };
    var o = { p: 0 };
    prog = g.to(o, { p: 1, ease: 'none', onUpdate: function () { p = o.p; apply(); },
      scrollTrigger: { trigger: hold, start: function () { return 'top ' + (parseFloat(getComputedStyle(stage).top) || 0) + 'px'; }, end: 'bottom bottom', scrub: .3, invalidateOnRefresh: true } });

    /* the film: loaded ahead, playing only while the stage is seen */
    var v = $('video', film), conn = navigator.connection || {}, loaded = false, inView = false;
    var lies = function () { return r.classList.contains('dh-under'); };
    var shown = function () { return inView && (!lies() || !!T.through) && !document.hidden; };
    var sync = function () {
      if (!v || !loaded) return;
      if (shown()) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause();
    };
    if (v && !conn.saveData && 'IntersectionObserver' in window) {
      var slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
      v.muted = true; v.setAttribute('muted', '');
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      v.addEventListener('timeupdate', function () { if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1); });
      new IntersectionObserver(function (es, io) {
        if (!es[0].isIntersecting) return; io.disconnect(); loaded = true;
        v.preload = 'auto'; v.src = v.getAttribute(small || slow ? 'data-src-s' : 'data-src') || v.getAttribute('data-src'); v.load(); sync();
      }, { rootMargin: '150% 0px' }).observe(stage);
      /* it stops once the stage is half gone, so it never runs beside the first visa film below */
      new IntersectionObserver(function (es) { inView = es[0].intersectionRatio > .55; sync(); }, { threshold: [0, .3, .55, .7] }).observe(stage);
      document.addEventListener('visibilitychange', sync);
    }

    /* on a computer this section lies under the hero and is shown through its opening (hero.js says when);
       elsewhere the first word rises when the stage comes into view */
    var arrive = function (yes) {
      if (yes === seen) return; seen = yes;
      if (yes) to(beatAt(p), 1); else to(-1, -1);
    };
    window.addEventListener('truvia:through', function (e) { if (lies()) arrive(!!e.detail); sync(); });
    if (lies() && T.through) arrive(true);
    ST.create({ trigger: stage, start: 'top 70%', end: 'bottom top',
      onEnter: function () { if (!lies()) arrive(true); }, onLeaveBack: function () { if (!lies()) arrive(false); } });

    /* depth: the film eases back as the page moves, the leaf crosses in front of the word */
    if (film) g.fromTo(film, { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: hold, start: 'top bottom', end: 'bottom bottom', scrub: .5 } });
    if (leaf) g.fromTo(leaf, { yPercent: 7, xPercent: 8, rotate: -24 }, { yPercent: -9, xPercent: -8, rotate: -6, ease: 'none',
      scrollTrigger: { trigger: hold, start: 'top bottom', end: 'bottom bottom', scrub: .6 } });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); ST.refresh(); });
    var rt = 0;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      clearTimeout(rt); rt = setTimeout(function () { small = mq('(max-width: 860px)'); fit(); size(); }, 200);
    });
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
    var W = 0, H = 0, len = 0, L0 = 0, L1 = 1, wl = [], cur = -2, prog = 0, onStep = null, air = $('.hw-air img', r);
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
      if (air) air.style.transform = 'translate3d(' + (-p * 22).toFixed(3) + '%,0,0)';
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
      /* the skyline behind the ring sways very slowly with it, so it is never quite still */
      if (bg) bg.style.transform = 'translate3d(' + (Math.sin(rot * Math.PI / 180) * 2.6).toFixed(3) + '%,0,0)';
    };
    var bg = $('.rv-bg span', r), bgi = $('.rv-bg img', r);
    if (bgi) g.fromTo(bgi, { yPercent: -7, scale: 1.02 }, { yPercent: 7, scale: 1.1, ease: 'none',
      scrollTrigger: { trigger: $('.rv-stage', r), start: 'top bottom', end: 'bottom top', scrub: .6 } });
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

  /* ── 7 · life in Australia: one place at a time. A navy sheet with the place name cut out of it lies over
          each photograph; scrolling opens the letters until the photograph fills the screen, then the next
          sheet rises from below. The sheet is drawn on one canvas, and only when the scroll position changes. ── */
  function life() {
    var r = $('#life'); if (!r || !on) return;
    var pin = $('.lf-pin', r), stage = $('.lf-stage', r), cv = $('.lf-cv', r), items = $$('.lf-phs li', r);
    var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!ctx || !items.length) return;
    r.classList.add('is-js');
    var N = items.length, ZO = .62, WI = .66;
    var imgs = items.map(function (li) { return $('img', li); }), caps = items.map(function (li) { return $('figcaption', li); });
    var ticks = $$('.lf-ticks li', r), head = $('.lf-head', r), near = $('.lf-near', r);
    var words = items.map(function (li) { return (li.getAttribute('data-word') || '').split('|'); });
    var cs = getComputedStyle(r), fam = cs.getPropertyValue('--tv-display') || "'Anton',sans-serif", navy = cs.backgroundColor || '#0A1A30';
    var W = 0, HH = 0, dpr = 1, lay = [], st = { p: 0 }, was = [], tick = -1;
    var H = function () { return stage.offsetHeight; };

    /* where each name sits, and the point inside one of its letters that the opening grows from */
    function measure() {
      W = stage.clientWidth; HH = stage.clientHeight; if (!W || !HH) return;
      dpr = Math.min(window.devicePixelRatio || 1, W > 860 ? 1.5 : 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      var sr = stage.getBoundingClientRect(), small = W <= 860, foot = $('.lf-foot', r);
      var top = head.getBoundingClientRect().bottom - sr.top + HH * .03, bot = (foot ? foot.getBoundingClientRect().top - sr.top : HH) - HH * .035;
      var zone = Math.max(120, bot - top), maxW = W * .9;
      var mw = 360, k = mw / W, mh = Math.max(40, Math.round(HH * k));
      var off = document.createElement('canvas'); off.width = mw; off.height = mh;
      var ox = off.getContext('2d', { willReadFrequently: true });
      lay = words.map(function (ls) {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = '400 100px ' + fam;
        var ms = ls.map(function (t) { var m = ctx.measureText(t); return { t: t, w: m.width / 100, a: (m.actualBoundingBoxAscent || 73) / 100 }; });
        var uni = Infinity; ms.forEach(function (m) { uni = Math.min(uni, maxW / m.w); });
        ms.forEach(function (m) { m.s = small ? Math.min(maxW / m.w, uni * 1.45) : uni; });
        var gap = .07, tot = function () { var h = 0; ms.forEach(function (m, i) { h += m.a * m.s + (i ? gap * m.s : 0); }); return h; };
        var h = tot(); if (h > zone) { var q = zone / h; ms.forEach(function (m) { m.s *= q; }); h = tot(); }
        var y = top + (zone - h) / 2, lines = ms.map(function (m, i) {
          if (i) y += gap * m.s; y += m.a * m.s;
          return { t: m.t, size: m.s, x: W / 2, y: y };
        });
        /* a small picture of the name, to find the point furthest inside a letter and nearest the middle */
        ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, mw, mh); ox.setTransform(k, 0, 0, k, 0, 0);
        ox.fillStyle = '#fff'; ox.textAlign = 'center'; ox.textBaseline = 'alphabetic';
        lines.forEach(function (l) { ox.font = '400 ' + l.size + 'px ' + fam; ox.fillText(l.t, l.x, l.y); });
        var d = ox.getImageData(0, 0, mw, mh).data, n = mw * mh, dist = new Float32Array(n), x, yy, i, v;
        for (i = 0; i < n; i++) dist[i] = d[i * 4 + 3] > 128 ? 1e6 : 0;
        for (yy = 0; yy < mh; yy++) for (x = 0; x < mw; x++) {
          i = yy * mw + x; if (!dist[i]) continue; v = dist[i];
          if (x > 0) v = Math.min(v, dist[i - 1] + 1); else v = 1;
          if (yy > 0) { v = Math.min(v, dist[i - mw] + 1); if (x > 0) v = Math.min(v, dist[i - mw - 1] + 1.414); if (x < mw - 1) v = Math.min(v, dist[i - mw + 1] + 1.414); } else v = 1;
          dist[i] = v;
        }
        var best = 1e9, bx = mw / 2, by = mh / 2;
        for (yy = mh - 1; yy >= 0; yy--) for (x = mw - 1; x >= 0; x--) {
          i = yy * mw + x; if (!dist[i]) continue; v = dist[i];
          if (x < mw - 1) v = Math.min(v, dist[i + 1] + 1); else v = 1;
          if (yy < mh - 1) { v = Math.min(v, dist[i + mw] + 1); if (x < mw - 1) v = Math.min(v, dist[i + mw + 1] + 1.414); if (x > 0) v = Math.min(v, dist[i + mw - 1] + 1.414); } else v = 1;
          dist[i] = v;
          if (v < 2.5) continue;
          var fx = Math.max(x, mw - x), fy = Math.max(yy, mh - yy), sc = Math.sqrt(fx * fx + fy * fy) / (v - 1);
          if (sc < best) { best = sc; bx = x; by = yy; }
        }
        return { lines: lines, ox: (bx + .5) / k, oy: (by + .5) / k, S: Math.min(400, Math.max(12, best * 1.12)) };
      });
    }

    function paint(j, s, y0, dy) {
      var L = lay[j]; if (!L) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = navy; ctx.fillRect(0, y0, W, HH - y0 + 1);
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.translate(L.ox, L.oy + dy); ctx.scale(s, s); ctx.translate(-L.ox, -L.oy);
      for (var i = 0; i < L.lines.length; i++) { var l = L.lines[i]; ctx.font = '400 ' + l.size + 'px ' + fam; ctx.fillText(l.t, l.x, l.y); }
      ctx.globalCompositeOperation = 'source-over';
    }

    /* p runs from 0 to the number of places: the whole part is the place, the rest is how far through it */
    function draw(p) {
      var i = Math.min(N - 1, Math.floor(p)), f = Math.min(1, p - i);
      var z = clamp(f / ZO, 0, 1), w = i < N - 1 ? clamp((f - WI) / (1 - WI), 0, 1) : 0;
      for (var j = 0; j < N; j++) {
        var cur = j === i, nxt = j === i + 1 && w > 0;
        var key = cur ? 'c' + f.toFixed(3) : nxt ? 'n' + w.toFixed(4) : 'h';
        if (was[j] === key) continue; was[j] = key;
        var li = items[j];
        li.style.visibility = cur || nxt ? 'visible' : 'hidden';
        if (cur) {
          li.style.clipPath = 'none'; li.style.zIndex = 1;
          if (imgs[j]) imgs[j].style.transform = 'scale(' + (1.14 - .14 * f).toFixed(4) + ')';
          if (caps[j]) caps[j].style.opacity = clamp((z - .72) / .28, 0, 1).toFixed(3);
        } else if (nxt) {
          li.style.clipPath = 'inset(' + ((1 - w) * 100).toFixed(3) + '% 0 0 0)'; li.style.zIndex = 2;
          if (imgs[j]) imgs[j].style.transform = 'scale(1.14)';
          if (caps[j]) caps[j].style.opacity = 0;
        }
      }
      var t = w > .5 ? i + 1 : i;
      if (t !== tick) { tick = t; ticks.forEach(function (li, q) { li.classList.toggle('is-on', q === t); }); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      if (w > 0) paint(i + 1, 1, HH * (1 - w), (1 - w) * HH * .07);
      else if (z < 1) paint(i, Math.pow(lay[i] ? lay[i].S : 30, Math.pow(z, 1.35)), 0, 0);
    }
    var redo = function () { measure(); was = []; draw(st.p); };

    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: pin, start: 'top top+=' + NAV, scrub: .45, invalidateOnRefresh: true,
      end: function () { return '+=' + Math.max(200, pin.offsetHeight - 2 * H()); }
    } });
    tl.fromTo(st, { p: 0 }, { p: N - .22, duration: 1, onUpdate: function () { draw(st.p); } }, 0);
    if (near) tl.fromTo(near, { yPercent: mq('(max-width: 860px)') ? 22 : 74, rotate: -22 }, { yPercent: 0, rotate: -8, duration: 1 }, 0);
    redo();
    ST.addEventListener('refresh', redo);
    if (document.fonts && document.fonts.load) document.fonts.load('400 100px ' + fam).then(redo, function () {});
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

  /* ── 11 · contact: the form is a sheet of paper that slides up onto the navy scene and settles ── */
  function contact() {
    var r = $('.ct'); if (!r || !on) return;
    var box = $('.ct-r', r), f = $('.ct-form', r), back = $('.ct-back', r); if (!box || !f) return;
    var ph = mq('(max-width: 860px)');
    var st = { trigger: box, start: 'top bottom', end: ph ? 'top 52%' : 'top 24%', scrub: .5 };
    g.fromTo(f, { y: ph ? 90 : 170, rotate: ph ? 1.4 : 2.4 }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: st });
    if (back) g.fromTo(back, { x: ph ? -3 : -12, y: ph ? 150 : 290, rotate: ph ? -5 : -8 }, { x: ph ? -3 : -12, y: ph ? 8 : 10, rotate: ph ? -1.7 : -2.4, ease: 'none', scrollTrigger: st });
  }

  /* ── 12 · footer: the giant word rises from the bottom edge; the film inside its letters is set up in motion.js ── */
  function foot() {
    var b = $('.ft-big'); if (!b || !on || T.footDone) return; T.footDone = true;
    try { if (T.film) T.film(b); } catch (e) { if (window.console) console.error(e); }
    g.fromTo(b, { yPercent: 58 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: document.body, scrub: .4, invalidateOnRefresh: true,
      start: function () { return ST.maxScroll(window) - b.offsetHeight * 1.15; }, end: 'max' } });
  }
  /* ── 10 · questions: the photograph and its leaf (motion.js) ── */
  function faq() { if (T.faq) T.faq(); }

  var run = [proof, pathways, how, reviews, life, why, ask, faq, contact, foot];
  run.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
