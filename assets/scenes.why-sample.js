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

  /* ── 2 · proof: three doors over one film. The open door is wide and carries its word and proof; the closed
          ones are narrow and tinted. Scrolling opens them in turn, and a click on a closed door opens it too.
          There is no giant word here on purpose: the hero above already has one ── */
  function proof() {
    var r = $('#proof'); if (!r || !on) return;
    var hold = $('.pf3-hold', r), stage = $('.pf3-stage', r), inner = $('.pf3-in', r);
    var words = $$('.pf3-w', r), beats = $$('.pf3-b', r);
    if (!hold || !stage || !inner || words.length < 2 || beats.length !== words.length) return;
    r.classList.add('is-js');
    var bar = $('.pf3-bar i', r), say = $('.pf-say', r), leaf = $('.pf3-leaf', r), film = $('.pf3-film', r), kick = $('.pf-k', r);
    var small = mq('(max-width: 860px)'), last = beats.length - 1, lastW = window.innerWidth;

    /* the mission sentence lights up word by word while its door is open */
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
        g.fromTo(c.el, { yPercent: 100 / c.n }, { yPercent: -100 * (c.n - 1) / c.n, duration: 1.7 + c.d, delay: .8 + c.d, ease: 'power3.out', overwrite: true });
      });
    };

    /* the doors are built here; each takes its proof block from the page. The heading stays in the page for
       screen readers, so the words drawn on the doors are hidden from them */
    var wrap = document.createElement('div'); wrap.className = 'pf3-doors';
    var dv = [], dc = [], dht = [], N = 6, cur = -1, seen = false, p = 0, prog = null;
    var doors = beats.map(function (b, i) {
      var d = document.createElement('div'), num = '0' + (i + 1), name = words[i].textContent.replace(/\s+/g, ' ').trim();
      d.className = 'pf3-door';
      var v1 = document.createElement('div'); v1.className = 'pf3-dv'; v1.setAttribute('aria-hidden', 'true');
      v1.innerHTML = '<span></span><b>' + num + '</b>'; v1.firstChild.textContent = name;
      var c1 = document.createElement('div'); c1.className = 'pf3-dc';
      c1.innerHTML = '<p class="pf3-dk" aria-hidden="true"><b>' + num + '</b><span></span></p><div class="pf3-dh" aria-hidden="true"><span><i></i></span></div>';
      $('.pf3-dk span', c1).textContent = kick ? kick.textContent : '';
      var ht = $('.pf3-dh i', c1); ht.textContent = name;
      c1.appendChild(b); d.appendChild(v1); d.appendChild(c1); wrap.appendChild(d);
      dv.push(v1); dc.push(c1); dht.push(ht);
      d.addEventListener('click', function () { if (cur !== i) jump(i); });
      return d;
    });
    inner.appendChild(wrap);
    g.set(dc, { autoAlpha: 0 });
    var kids = beats.map(function (b) { return $$('li, .pf-say', b); });

    /* a closed door is one share of the row (the column, on a phone) and the open one N shares; the words inside
       keep the open door's full size, so nothing re-wraps while a door moves */
    var size = function () {
      var total = small ? wrap.clientHeight : wrap.clientWidth; if (!total) return;
      N = small ? Math.max(4, total / 70 - 2) : 6;
      wrap.style.setProperty('--cw', (total / (N + 2)).toFixed(1) + 'px');
      wrap.style.setProperty('--ow', (total * N / (N + 2)).toFixed(1) + 'px');
      doors.forEach(function (d, k) { g.set(d, { flexGrow: k === cur ? N : 1 }); });
    };
    size();
    var jump = function (i) {
      var st = prog && prog.scrollTrigger; if (!st) return;
      var y = st.start + (st.end - st.start) * [.12, .48, .86][i];
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    };

    /* one door open at a time: it widens, its word rises, its proof follows */
    var to = function (i, dir) {
      if (i === cur) return;
      cur = i;
      doors.forEach(function (d, k) {
        var open = k === i;
        d.classList.toggle('is-open', open);
        g.to(d, { flexGrow: open ? N : 1, duration: 1.05, ease: 'expo.inOut', overwrite: true });
        g.to(dv[k], { autoAlpha: open ? 0 : 1, duration: .35, delay: open ? 0 : .55, overwrite: true });
        g.to(dc[k], { autoAlpha: open ? 1 : 0, duration: open ? .4 : .22, delay: open ? .5 : 0, overwrite: true });
      });
      if (i < 0) return;
      g.fromTo(dht[i], { yPercent: 108 }, { yPercent: 0, duration: .9, ease: 'expo.out', delay: .55, overwrite: true });
      g.fromTo(kids[i], { y: dir > 0 ? 38 : -38, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .09, delay: .7, overwrite: true });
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
    /* the section, or the holder it sits in (motion.js, joins), is what the hero marks as lying under it */
    var lies = function () { return r.classList.contains('dh-under') || r.parentNode.classList.contains('dh-under'); };
    var covered = false;
    r.addEventListener('truvia:cover', function (e) { covered = !!e.detail; sync(); });   // the first visa film has slid over it
    var shown = function () { return inView && !covered && (!lies() || !!T.through) && !document.hidden; };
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
       elsewhere the first door opens when the stage comes into view */
    var arrive = function (yes) {
      if (yes === seen) return; seen = yes;
      if (yes) to(beatAt(p), 1); else to(-1, -1);
    };
    window.addEventListener('truvia:through', function (e) { if (lies()) arrive(!!e.detail); sync(); });
    if (lies() && T.through) arrive(true);
    ST.create({ trigger: stage, start: 'top 70%', end: 'bottom top',
      onEnter: function () { if (!lies()) arrive(true); }, onLeaveBack: function () { if (!lies()) arrive(false); } });

    /* depth: the film eases back as the page moves, the leaf drifts across the doors */
    if (film) g.fromTo(film, { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: hold, start: 'top bottom', end: 'bottom bottom', scrub: .5 } });
    if (leaf) g.fromTo(leaf, { yPercent: 7, xPercent: 8, rotate: -24 }, { yPercent: -9, xPercent: -8, rotate: -6, ease: 'none',
      scrollTrigger: { trigger: hold, start: 'top bottom', end: 'bottom bottom', scrub: .6 } });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
    var rt = 0;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      clearTimeout(rt); rt = setTimeout(function () { lastW = window.innerWidth; small = mq('(max-width: 860px)'); size(); }, 200);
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
        vids = ps.map(function (p) { return $('.pw-v', p); }), ready = [],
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
    var sync = function () {
      for (var i = 0; i < n; i++) {
        play(i, inView && pos > i - .6 && pos < i + .45);        // one film runs at a time: two at once made the scroll stutter
        if (inView && pos > i - 1.4 && pos < i + 1.2) load(i);   // the film in view and the next one, never the whole set at once
        var isIn = i === 0 ? entered : pos > i - .4;
        if (ps[i].classList.contains('is-in') !== isIn) { ps[i].classList.toggle('is-in', isIn); }
      }
    };
    var rise = function (tl, p, at) {
      var vid = $('.pw-vid', p), num = $$('.pw-n', p), near = $('.pw-near', p);
      if (vid) tl.fromTo(vid, { yPercent: -6, scale: 1.14 }, { yPercent: 0, scale: 1, duration: 1 }, at);
      /* the number enters at the leading edge of its panel and travels down to its place as the panel settles */
      if (num.length) tl.fromTo(num, { yPercent: function () { var a = num[0].offsetParent; return a ? -Math.max(0, num[0].offsetTop - a.offsetHeight * .07) / num[0].offsetHeight * 100 : 16; } }, { yPercent: 0, duration: 1 }, at);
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
    /* when the scrolling stops between two panels the page settles on one of them, so a panel is never left half
       covered and its film always plays. Any real move towards the next panel carries on to it (one notch of a
       mouse wheel is enough), so the page never pulls back against the hand */
    T.pw = { trig: tl.scrollTrigger, ps: ps, n: n, pos: function () { return pos; } };
    var trig = tl.scrollTrigger, dir = 1, lastY = window.pageYOffset, touching = false, tWheel = 0, tScroll = 0;
    var settle = function () {
      if (touching) return;
      var a = trig.start, step = (trig.end - a) / (n - 1); if (!(step > 0)) return;
      var L = T.lenis, y = L && typeof L.targetScroll === 'number' ? L.targetScroll : window.pageYOffset,
          f = (y - a) / step, base = Math.floor(f), frac = f - base, k;
      if (f < 0) { if (dir < 0 || f < -.55) return; k = 0; }                 // arriving: the first panel is over half way in
      else if (f > n - 1) { if (dir > 0 || f > n - 1 + .6) return; k = n - 1; } // coming back up onto the last panel
      else k = dir > 0 ? (frac > .035 ? base + 1 : base) : (frac < .965 ? base : base + 1);
      var to = Math.round(a + Math.max(0, Math.min(n - 1, k)) * step);
      if (Math.abs(to - window.pageYOffset) < 2 && Math.abs(to - y) < 2) return;
      if (L) L.scrollTo(to, { duration: .95, easing: function (t) { return 1 - Math.pow(1 - t, 3); } });
      else window.scrollTo({ top: to, behavior: 'smooth' });
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || !e.deltaY) return; dir = e.deltaY > 0 ? 1 : -1;
      clearTimeout(tWheel); tWheel = setTimeout(settle, 130);
    }, { passive: true });
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset; if (y !== lastY) { if (!T.lenis) dir = y > lastY ? 1 : -1; lastY = y; }
      clearTimeout(tScroll); tScroll = setTimeout(settle, 170);
    }, { passive: true });
    window.addEventListener('touchstart', function () { touching = true; clearTimeout(tScroll); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) {
      window.addEventListener(ev, function (e) { touching = e.touches && e.touches.length > 0; if (!touching) { clearTimeout(tScroll); tScroll = setTimeout(settle, 170); } }, { passive: true });
    });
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

  /* ── 4b · the visa panels' numbers: each giant number leads its panel in as a window onto the city film, then
     fills white one digit at a time. Also the visa's name rising by lines, the hour in each city, depth under the
     pointer, and arrow keys / sideways swipe between the visas. Runs only when the panels' own scene is running ── */
  function pathwaysMore() {
    var T = window.Truvia || {}, P = T.pw, g = window.gsap, ST = window.ScrollTrigger;
    var sec = document.getElementById('pathways'); if (!sec || !P || !g || !ST) return;
    var stack = sec.querySelector('.pw-stack'), ps = P.ps, n = P.n;
    var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
    var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
    var fine = mq('(hover:hover) and (pointer:fine)') && !mq('(max-width: 860px)');
    sec.classList.add('pwx');

    /* 1 · the number, digit by digit (both the outline and the white fill, so they stay together) */
    ps.forEach(function (p) {
      $$('.pw-n', p).forEach(function (el) {
        var t = el.textContent; el.textContent = '';
        t.split('').forEach(function (ch, i) {
          var o = document.createElement('span'), s = document.createElement('span');
          o.className = 'pwx-d'; s.textContent = ch; s.style.setProperty('--i', i); o.appendChild(s); el.appendChild(o);
        });
      });
      /* each figure rises into place already showing its true value: nothing counts up */
      $$('.pw-copy dd', p).forEach(function (dd, i) {
        var s = document.createElement('span'); s.className = 'pwx-v'; s.style.setProperty('--i', i);
        while (dd.firstChild) s.appendChild(dd.firstChild); dd.appendChild(s);
      });
    });

    /* the dark sheet with the number cut out of it. It is a child of the number itself, so it follows every move the
       number makes. Each digit is placed where the real digit sits, measured from the page */
    var NS = 'http://www.w3.org/2000/svg';
    function veils() {
      ps.forEach(function (p, k) {
        var no = p.querySelector('.pw-no'), art = p.querySelector('.pw-art'); if (!no || !art) return;
        var old = no.querySelector('.pwx-veil'); if (old) no.removeChild(old);
        var nr = no.getBoundingClientRect(), s = (nr.width / no.offsetWidth) || 1, pad = 150;
        var L = -no.offsetLeft - pad, Tp = -no.offsetTop - pad, W = art.offsetWidth + pad * 2, H = art.offsetHeight + pad * 2;
        var fs = parseFloat(getComputedStyle(no).fontSize), col = '#050D1A';
        var svg = document.createElementNS(NS, 'svg'), html = '';
        $$('.pwx-d>span', no).forEach(function (sp) {
          var pr = document.createElement('i'); pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; sp.appendChild(pr);
          var r = sp.getBoundingClientRect(), b = pr.getBoundingClientRect(); sp.removeChild(pr);
          html += '<text x="' + ((r.left - nr.left) / s - L).toFixed(2) + '" y="' + ((b.top - nr.top) / s - Tp).toFixed(2) + '" font-size="' + fs + '" fill="#000">' + sp.textContent + '</text>';
        });
        svg.setAttribute('class', 'pwx-veil'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', W); svg.setAttribute('height', H);
        svg.style.left = L + 'px'; svg.style.top = Tp + 'px';
        svg.style.transformOrigin = (-L + no.offsetWidth / 2) + 'px ' + (-Tp + no.offsetHeight / 2) + 'px';
        svg.innerHTML = '<defs><mask id="pwxm' + k + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' + html + '</mask></defs>' +
          '<rect width="' + W + '" height="' + H + '" fill="' + col + '" mask="url(#pwxm' + k + ')"/>';
        no.insertBefore(svg, no.firstChild);
      });
    }
    /* which panels are open (sheet lifted, number filled) and which keep their sheet ready */
    function state() {
      var pos = P.pos();
      ps.forEach(function (p, i) {
        var open = i === 0 ? open0 : pos > i - .1, near = Math.abs(pos - i) < 1.6;
        if (p.classList.contains('pwx-open') !== open) p.classList.toggle('pwx-open', open);
        if (p.classList.contains('pwx-near') !== near) p.classList.toggle('pwx-near', near);
      });
    }

    /* 2 · the visa's name, line by line. Lines are measured again when the width changes */
    var heads = ps.map(function (p) { return p.querySelector('.pw-copy h3'); }), splits = [], lastW = 0;
    function split() {
      if (!window.SplitText || window.innerWidth === lastW) return; lastW = window.innerWidth;
      splits.forEach(function (s) { s.revert(); });
      splits = heads.map(function (h) {
        var s = new window.SplitText(h, { type: 'lines', linesClass: 'pwx-l' });
        s.lines.forEach(function (l, i) {
          var inr = document.createElement('span'); inr.className = 'pwx-li'; inr.style.setProperty('--i', i);
          while (l.firstChild) inr.appendChild(l.firstChild); l.appendChild(inr);
        });
        return s;
      });
      sec.classList.add('pwx-split');
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { split(); veils(); }); else { split(); veils(); }
    var tR = 0; window.addEventListener('resize', function () { clearTimeout(tR); tR = setTimeout(function () { split(); veils(); }, 200); });

    /* 3 · the hour in each city, now */
    var ZONE = { 'New South Wales': 'Australia/Sydney', 'Victoria': 'Australia/Melbourne', 'Western Australia': 'Australia/Perth', 'Queensland': 'Australia/Brisbane' };
    var meta = ps.map(function (p) {
      var loc = (p.querySelector('.pw-loc') || {}).textContent || '', parts = loc.split(','), city = parts[0].replace(/ River$/, '').trim(), zone = ZONE[(parts[1] || '').trim()];
      var num = (p.querySelector('.pw-n') || {}).textContent || '', fmt = null, el = null;
      try { if (zone) fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: zone }); } catch (e) {}
      if (fmt) {
        el = document.createElement('p'); el.className = 'pwx-time'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = 'Now in ' + city + '<b></b>'; p.querySelector('.pw-in').appendChild(el);
      }
      return { city: city, num: num, fmt: fmt, out: el && el.lastChild };
    });
    function clock() { var now = new Date(); meta.forEach(function (m) { if (m.out) m.out.textContent = m.fmt.format(now); }); }
    clock();

    /* 4 · arrow keys and a sideways swipe also move between the visas */
    function go(k) {
      k = Math.max(0, Math.min(n - 1, k));
      var tr = P.trig, y = Math.round(tr.start + (tr.end - tr.start) * k / (n - 1));
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.15 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }
    var seen = false, open0 = false;
    ST.create({ trigger: stack, start: 'top 58%', onEnter: function () { seen = true; }, onLeaveBack: function () { seen = false; } });
    ST.create({ trigger: stack, start: 'top 24%', onEnter: function () { open0 = true; state(); }, onLeaveBack: function () { open0 = false; state(); } });
    function held() { var r = stack.getBoundingClientRect(); return r.top < window.innerHeight * .4 && r.bottom > window.innerHeight * .6; }
    window.addEventListener('keydown', function (e) {
      if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || !held()) return;
      var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      go(cur + (e.key === 'ArrowRight' ? 1 : -1));
    });
    var tx0 = null, ty0 = 0;
    stack.addEventListener('touchstart', function (e) { var t = e.touches[0]; tx0 = e.touches.length === 1 ? t.clientX : null; ty0 = t.clientY; }, { passive: true });
    stack.addEventListener('touchend', function (e) {
      if (tx0 === null) return; var t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });

    /* 5 · depth under the pointer: the film, the number and the words each move a different amount (computers only) */
    var media = ps.map(function (p) { return $$('.pw-poster,.pw-v', p); }), nums = ps.map(function (p) { return $$('.pw-n', p); }), copies = ps.map(function (p) { return p.querySelector('.pw-copy'); });
    var mx = 0, my = 0, sx = 0, sy = 0;
    if (fine) {
      media.forEach(function (m) { g.set(m, { scale: 1.045 }); });
      stack.addEventListener('mousemove', function (e) { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; });
      stack.addEventListener('mouseleave', function () { mx = 0; my = 0; });
    }

    var cur = 0, lastPos = -9, sec0 = -1;
    g.ticker.add(function () {
      var pos = P.pos();
      if (pos !== lastPos) {
        lastPos = pos;
        cur = Math.max(0, Math.min(n - 1, Math.round(pos)));
        state();
      }
      var s = Math.floor(Date.now() / 1000); if (s !== sec0) { sec0 = s; if (seen && !document.hidden) clock(); }
      if (fine && (Math.abs(mx - sx) > .0004 || Math.abs(my - sy) > .0004)) {
        sx += (mx - sx) * .07; sy += (my - sy) * .07;
        g.set(media[cur], { x: -sx * 20, y: -sy * 12 });
        g.set(nums[cur], { x: sx * 26, y: sy * 14 });
        g.set(copies[cur], { x: sx * 7, y: sy * 4 });
      }
    });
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
          each picture; scrolling opens the letters until the picture fills the screen, the camera pushes on,
          then the next sheet rises from below. Three of the places (Sydney, Melbourne, Perth) carry a real film
          over their still picture, so the film is what plays inside the letters. The closing line arrives over
          the last place. The sheet is drawn on one canvas, and only when the scroll position changes. ── */
  function life() {
    var r = $('#life'); if (!r || !on) return;
    var pin = $('.lf-pin', r), stage = $('.lf-stage', r), cv = $('.lf-cv', r), items = $$('.lf-phs li', r);
    var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!ctx || !items.length) return;
    r.classList.add('is-js');
    var N = items.length, ZO = .62, WI = .66, END = .78, PUSH = .13;
    var imgs = items.map(function (li) { return $('img', li); }), caps = items.map(function (li) { return $('figcaption', li); });
    var ticks = $$('.lf-ticks li', r), head = $('.lf-head', r), near = $('.lf-near', r);
    var veil = $('.lf-veil', r), footLines = $$('.lf-foot .l > span', r);
    /* what moves in each place is the film's holder, or the photograph itself where there is no film */
    var vids = items.map(function (li) { return $('video', li); }), mov = items.map(function (li, j) { return $('.lf-f', li) || imgs[j]; });
    var s0 = items.map(function (li) { return parseFloat(li.getAttribute('data-s')) || 1.14; });
    var dy0 = items.map(function (li) { return parseFloat(li.getAttribute('data-dy')) || 0; });
    var rest = function (j) { return 'translate3d(0,' + (dy0[j] * 100).toFixed(3) + '%,0) scale(' + s0[j] + ')'; };
    mov.forEach(function (m, j) { if (m) m.style.transform = rest(j); });
    var words = items.map(function (li) { return (li.getAttribute('data-word') || '').split('|'); });
    var cs = getComputedStyle(r), fam = cs.getPropertyValue('--tv-display') || "'Anton',sans-serif", navy = cs.backgroundColor || '#0A1A30';
    var W = 0, HH = 0, dpr = 1, lay = [], st = { p: 0 }, was = [], tick = -1;
    var H = function () { return stage.offsetHeight; };

    /* where each name sits, and the point inside one of its letters that the opening grows from */
    function measure() {
      W = stage.clientWidth; HH = stage.clientHeight; if (!W || !HH) return;
      dpr = Math.min(window.devicePixelRatio || 1, W > 860 ? 1.5 : 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
      /* a film is held on the point worth looking at, however the screen crops it, and grows from that point */
      var dw = Math.max(W, HH * 16 / 9), dh = Math.max(HH, W * 9 / 16);
      items.forEach(function (li, j) {
        var fx = parseFloat(li.getAttribute('data-fx')), fy = parseFloat(li.getAttribute('data-fy'));
        if (!(fx >= 0) || !(fy >= 0) || !mov[j]) return;
        var px = dw > W + 1 ? clamp((fx * dw - W / 2) / (dw - W), 0, 1) : .5, py = dh > HH + 1 ? clamp((fy * dh - HH / 2) / (dh - HH), 0, 1) : .5;
        var pos = (px * 100).toFixed(2) + '% ' + (py * 100).toFixed(2) + '%';
        $$('img,video', li).forEach(function (m) { m.style.objectPosition = pos; });
        mov[j].style.transformOrigin = (fx * dw - (dw - W) * px).toFixed(1) + 'px ' + (fy * dh - (dh - HH) * py).toFixed(1) + 'px';
      });
      var sr = stage.getBoundingClientRect(), small = W <= 860;
      var top = head.getBoundingClientRect().bottom - sr.top + HH * .03, bot = HH - Math.max(62, HH * .105);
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

    /* On a phone a one-line name is a narrow band on a tall screen, so there the sheet lets a little of the
       picture through all over, and a hairline keeps each letter's shape while the name is whole. */
    function paint(j, s, y0, dy, line) {
      var L = lay[j]; if (!L) return;
      var small = W <= 860, i, l;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = small ? .87 : 1; ctx.fillStyle = navy; ctx.fillRect(0, y0, W, HH - y0 + 1); ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      ctx.translate(L.ox, L.oy + dy); ctx.scale(s, s); ctx.translate(-L.ox, -L.oy);
      if (small && line > .01) {
        ctx.strokeStyle = 'rgba(235,232,232,' + (.3 * line).toFixed(3) + ')'; ctx.lineWidth = 2 / s;
        for (i = 0; i < L.lines.length; i++) { l = L.lines[i]; ctx.font = '400 ' + l.size + 'px ' + fam; ctx.strokeText(l.t, l.x, l.y); }
      }
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
      for (i = 0; i < L.lines.length; i++) { l = L.lines[i]; ctx.font = '400 ' + l.size + 'px ' + fam; ctx.fillText(l.t, l.x, l.y); }
      ctx.globalCompositeOperation = 'source-over';
    }

    /* films: fetched shortly before their place, and playing only while that place is on screen */
    var conn = navigator.connection || {}, close = false, seen = false, at = 0, rising = false, got = [];
    var slowNet = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    function fetchFilm(j) {
      if (got[j]) return; got[j] = 1;
      var im = imgs[j], v = vids[j];
      if (im && v) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); }
      if (!v || conn.saveData) return;
      v.muted = true; v.setAttribute('muted', '');
      v.addEventListener('playing', function () { v.classList.add('is-live'); }, { once: true });
      v.preload = 'auto'; v.src = v.getAttribute(W <= 860 || slowNet ? 'data-src-s' : 'data-src') || v.getAttribute('data-src'); v.load();
    }
    function films() {
      for (var j = 0; j < N; j++) {
        if (close && j <= at + 1) fetchFilm(j);
        var v = vids[j]; if (!v) continue;
        var run = seen && !document.hidden && (j === at || (j === at + 1 && rising));
        if (run && v.getAttribute('src')) { if (v.paused) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } }
        else if (!v.paused) v.pause();
      }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { close = es[0].isIntersecting; films(); }, { rootMargin: '150% 0px' }).observe(stage);
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; films(); }).observe(stage);
      document.addEventListener('visibilitychange', films);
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
          /* it settles back as the letters open, then the camera pushes on into it */
          var e = z * (2 - z), q = clamp((f - ZO) / (1 - ZO), 0, 1);
          if (mov[j]) mov[j].style.transform = 'translate3d(0,' + (dy0[j] * (1 - e) * 100).toFixed(3) + '%,0) scale(' + (s0[j] + (1 - s0[j]) * e + PUSH * q).toFixed(4) + ')';
          /* the last place gives its small line up to the closing words */
          var out = j === N - 1 ? clamp((f - ZO - .02) / .05, 0, 1) : 0;
          if (caps[j]) caps[j].style.opacity = (clamp((z - .72) / .28, 0, 1) * (1 - out)).toFixed(3);
        } else if (nxt) {
          li.style.clipPath = 'inset(' + ((1 - w) * 100).toFixed(3) + '% 0 0 0)'; li.style.zIndex = 2;
          if (mov[j]) mov[j].style.transform = rest(j);
          if (caps[j]) caps[j].style.opacity = 0;
        }
      }
      var t = w > .5 ? i + 1 : i;
      if (t !== tick) { tick = t; ticks.forEach(function (li, q) { li.classList.toggle('is-on', q === t); }); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      if (w > 0) paint(i + 1, 1, HH * (1 - w), (1 - w) * HH * .07, 1);
      else if (z < 1) paint(i, Math.pow(lay[i] ? lay[i].S : 30, Math.pow(z, 1.35)), 0, 0, Math.max(0, 1 - z * 3.2));
      if (i !== at || (w > 0) !== rising) { at = i; rising = w > 0; films(); }
    }
    var redo = function () { measure(); was = []; draw(st.p); };

    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: pin, start: 'top top+=' + NAV, scrub: .45, invalidateOnRefresh: true,
      end: function () { return '+=' + Math.max(200, pin.offsetHeight - 2 * H()); }
    } });
    /* the six places, then the closing line over the last one while the camera keeps pushing in; the line is
       whole well before the end, so it is read before the next section starts to cover it */
    var LAST = N - 1 + ZO + .02, show = function () { draw(st.p); };
    tl.fromTo(st, { p: 0 }, { p: LAST, duration: 1, onUpdate: show }, 0)
      .fromTo(st, { p: LAST }, { p: N - 1 + END, duration: .2, immediateRender: false, onUpdate: show }, 1);
    if (veil) tl.fromTo(veil, { opacity: 0 }, { opacity: .56, duration: .07, ease: 'power1.inOut' }, 1);
    if (footLines.length) { g.set(footLines, { yPercent: 108 }); tl.to(footLines, { yPercent: 0, duration: .055, stagger: .014, ease: 'power3.out' }, 1.015); }
    if (near) tl.fromTo(near, { yPercent: mq('(max-width: 860px)') ? 22 : 74, rotate: -22 }, { yPercent: 0, rotate: -8, duration: 1.2 }, 0);
    redo();
    ST.addEventListener('refresh', redo);
    if (document.fonts && document.fonts.load) document.fonts.load('400 100px ' + fam).then(redo, function () {});
  }

  /* ── 8 + 9 share one gold route. These helpers draw a smooth line through a list of points and find
          how far along that line a given spot lies ── */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  function spline(P) {
    /* the pull at each point is scaled by the distance to its neighbours, so a long straight run
       followed by a tight turn does not swing wide of the turn */
    var dist = function (p, q) { return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])) || 1; };
    var dir = function (i) { var a = P[i - 1] || P[i], c = P[i + 1] || P[i], k = dist(a, P[i]) + dist(P[i], c); return [(c[0] - a[0]) / k, (c[1] - a[1]) / k]; };
    var d = 'M' + r1(P[0][0]) + ' ' + r1(P[0][1]);
    for (var i = 0; i < P.length - 1; i++) {
      var b = P[i], c = P[i + 1], s = dist(b, c) / 3, tb = dir(i), tc = dir(i + 1);
      d += 'C' + r1(b[0] + tb[0] * s) + ' ' + r1(b[1] + tb[1] * s) + ' ' + r1(c[0] - tc[0] * s) + ' ' + r1(c[1] - tc[1] * s) + ' ' + r1(c[0]) + ' ' + r1(c[1]);
    }
    return d;
  }
  function routeLines(host, cls) {
    var svg = document.createElementNS(SVGNS, 'svg'), t = document.createElementNS(SVGNS, 'path'), l = document.createElementNS(SVGNS, 'path');
    if (cls) svg.setAttribute('class', cls);
    t.setAttribute('class', 't'); l.setAttribute('class', 'l');
    svg.appendChild(t); svg.appendChild(l); host.insertBefore(svg, host.firstChild);
    return { t: t, l: l, len: 0,
      set: function (d) { t.setAttribute('d', d); l.setAttribute('d', d); this.len = l.getTotalLength(); l.style.strokeDasharray = this.len + ' ' + (this.len + 40); },
      draw: function (L) { l.style.strokeDashoffset = r1(this.len - L); l.style.visibility = L < 1 ? 'hidden' : ''; },
      /* the length along the line that lies nearest to a point; from/to narrow the search to one stretch of it */
      near: function (x, y, from, to) {
        var best = 0, bd = 1e12, a = from || 0, b = to == null ? this.len : to;
        for (var s = a; s <= b; s += 4) { var p = l.getPointAtLength(s), q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < bd) { bd = q; best = s; } }
        return best;
      },
      /* put an object on the line at a length, turned the way the line is heading */
      ride: function (el, L, half) {
        var p = l.getPointAtLength(L), q = l.getPointAtLength(Math.min(this.len, L + 2)), o = l.getPointAtLength(Math.max(0, L - 2));
        el.style.transform = 'translate3d(' + r1(p.x - half) + 'px,' + r1(p.y - half) + 'px,0) rotate(' + r1(Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI) + 'deg)';
        return p;
      } };
  }
  /* where the route leaves scene 8 and enters scene 9: the same share of the width in both */
  var routeX = function (W, small) { return Math.round(W * (small ? .7 : .76)); };

  /* ── 8 · why Truvia: one held screen. The MARA registration opens it, then the four reasons take the screen
          one at a time. Each has a giant figure lying half on its photograph: navy above the edge, white on the
          picture. The gold route along the foot is drawn from stop to stop as the page scrolls ── */
  function why() {
    var r = $('#why'); if (!r || !on) return;
    var pin = $('.wy-pin', r), stage = $('.wy-stage', r), chs = $$('.wy-ch', r), host = $('.wy-route', r), plane = $('.wy-plane', r);
    if (!pin || !stage || !host || !plane || chs.length < 2) return;
    r.classList.add('is-js', 'wyx');
    var n = chs.length, tx = [], cards = [];
    /* the pictures become a stack of cards: each card carries its photograph and its giant figure */
    var deck = document.createElement('div'); deck.className = 'wyx-deck'; stage.insertBefore(deck, host);
    var letters = function (el) {
      var t = el.textContent, out = []; el.textContent = '';
      t.split('').forEach(function (ch) {
        if (ch === ' ') { el.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span'); s.textContent = ch; el.appendChild(s); out.push(s);
      });
      return out;
    };
    chs.forEach(function (ch, i) {
      var p = $('.wy-pic', ch), f = $('.wy-fig', ch);
      tx.push($('.wy-tx', ch));
      /* a step with no picture of its own keeps the card before it at the front */
      if (!p) { if (cards.length) cards[cards.length - 1].u = i; return; }
      var card = document.createElement('div'), tilt = document.createElement('div'), dim = document.createElement('i'), L = [];
      card.className = 'wyx-card' + (p.classList.contains('wy-seal') ? ' wyx-seal' : ''); tilt.className = 'wyx-tilt'; dim.className = 'wyx-dim';
      card.style.zIndex = 20 - cards.length; card.appendChild(tilt);
      if (f) { var a = letters(f); tilt.appendChild(f); var c2 = f.cloneNode(true); p.appendChild(c2); L = [a, $$('span', c2)]; }
      tilt.appendChild(p); p.appendChild(dim); deck.appendChild(card);
      cards.push({ el: card, pic: p, img: $('img', p), dim: dim, L: L, seal: $('b', p), lines: [], s: i, u: i });
    });
    /* the route: it starts at the left edge and has one stop for every step after the first */
    var line = routeLines(host, 'wy-ln'), at = [], half = 24;
    var stops = chs.slice(1).map(function (ch, k) {
      var num = $('.wy-tx i', ch), s = document.createElement('span'); s.className = 'wy-stop' + (k % 2 ? ' up' : '');
      s.innerHTML = '<i></i><b></b>'; s.lastChild.textContent = num ? num.textContent : 'MARA'; host.insertBefore(s, plane); return s;
    });
    /* the words: every title line and number rises out of its own line; the paragraph follows */
    var parts = [], splits = [], lastW = 0;
    var words = function () {
      if (window.innerWidth === lastW) return; lastW = window.innerWidth;
      splits.forEach(function (s) { s.revert(); }); splits = [];
      var cut = function (el) {
        if (!window.SplitText) return [el];
        var s = new window.SplitText(el, { type: 'lines', linesClass: 'wyx-l' }); splits.push(s); return s.lines.length ? s.lines : [el];
      };
      parts = tx.map(function (T) {
        var M = [], F = []; if (!T) return { M: M, F: F };
        [].slice.call(T.children).forEach(function (el) {
          if (el.tagName === 'I' || el.tagName === 'A') M.push(el);
          else if (el.tagName === 'H3' || el.classList.contains('wy-lead')) M = M.concat(cut(el));
          else F.push(el);
        });
        return { M: M, F: F };
      });
      cards.forEach(function (k) { if (k.seal) k.lines = cut(k.seal); k.was = ''; });
      wasT = [];
    };
    var small = false, pk = 20, H = 400, W = 600, up = 500;
    var lay = function () {
      var Wd = host.clientWidth, Hh = host.clientHeight; if (!Wd || !Hh) return;
      small = mq('(max-width: 860px)');
      var x0 = (parseFloat(getComputedStyle(stage).paddingLeft) || 24) + 8, x1 = Wd * (small ? .56 : .6), xe = routeX(Wd, small),
          y0 = Hh * (small ? .36 : .38), amp = Hh * (small ? .075 : .09), P = [], i;
      for (i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / (n - 1), i ? y0 + (i % 2 ? amp : -amp) : y0 + amp * .2]);
      var end = P[n - 1];
      line.set(spline(P.concat([[end[0] + (xe - end[0]) * .5, y0 - amp * 1.5], [xe - 2, y0 + amp * .4], [xe, Hh * .66], [xe, Hh * .84], [xe, Hh + 12]])));
      at[0] = 0;
      for (i = 1; i < n; i++) { at[i] = line.near(P[i][0], P[i][1]); stops[i - 1].style.transform = 'translate(' + r1(P[i][0]) + 'px,' + r1(P[i][1]) + 'px)'; }
      half = (parseFloat(getComputedStyle(plane).width) || 48) / 2;
      pk = parseFloat(getComputedStyle(deck).getPropertyValue('--pk')) || 20;
      H = deck.clientHeight || 400; W = cards[0] ? cards[0].el.clientWidth : 600; up = H + deck.offsetTop + 60;
      cards.forEach(function (k) { k.was = ''; }); wasT = [];
    };
    var out3 = function (t) { return 1 - Math.pow(1 - t, 3); };
    var rise = function (el, y) {      /* move a line and clip it at the line it came from, like text rising from behind an edge */
      y = Math.round(y);
      el.style.transform = y ? 'translate3d(0,' + y + '%,0)' : '';
      el.style.clipPath = y > 0 ? 'inset(0 0 ' + Math.min(100, y) + '% 0)' : y < 0 ? 'inset(' + Math.min(100, -y) + '% 0 0 0)' : '';
    };
    var st = { c: 0, x: 0, q: 0 }, was = [], wasT = [];
    var render = function () {
      if (!line.len) return;
      var c = st.c, q = st.q, k0 = Math.min(n - 2, Math.floor(c)), L = at[k0] + (at[k0 + 1] - at[k0]) * (c - k0) + (line.len - at[n - 1]) * st.x, now = Math.round(c), i;
      line.draw(L); line.ride(plane, L, half);
      for (i = 1; i < n; i++) {
        var key = (c >= i - .03) + '|' + (now === i); if (was[i] === key) continue; was[i] = key;
        stops[i - 1].classList.toggle('is-on', c >= i - .03); stops[i - 1].classList.toggle('is-now', now === i);
      }
      /* the words */
      for (i = 0; i < n; i++) {
        var T = tx[i], pt = parts[i]; if (!T || !pt) continue;
        var d = i - c, tk = Math.abs(d) >= .5 ? 'x' : String(Math.round(d * 400));
        if (wasT[i] === tk) continue; wasT[i] = tk;
        if (tk === 'x') { T.style.visibility = 'hidden'; continue; }
        T.style.visibility = ''; T.style.opacity = ''; T.style.transform = '';
        var M = pt.M.length;
        pt.M.forEach(function (el, m) { rise(el, d > 0 ? clamp((d - (M - 1 - m) * .03) * 470, 0, 104) : clamp((d + m * .028) * 470, -104, 0)); });
        pt.F.forEach(function (el) { el.style.opacity = r1(clamp(1 - Math.abs(d) * 3.6, 0, 1) * 100) / 100; el.style.transform = 'translate3d(0,' + r1(d * 40) + 'px,0)'; });
      }
      /* the cards: waiting ones stand behind to the right, the front one is whole, a finished one lifts away */
      var cc = 0; for (i = 0; i < cards.length - 1; i++) cc += clamp(c - cards[i].u, 0, 1);   // how many cards have gone, so far
      cards.forEach(function (k, j) {
        var d = Math.max(0, j - cc), e = clamp(cc - j, 0, 1);
        var key = Math.round(d * 300) + '|' + Math.round(e * 500) + '|' + Math.round(q * 300); if (k.was === key) return; k.was = key;
        var el = k.el, op = e ? clamp((1 - e) * 5, 0, 1) : clamp(2.7 - d, 0, 1);
        if (op <= 0) { el.style.visibility = 'hidden'; return; }
        el.style.visibility = ''; el.style.opacity = r1(op * 100) / 100;
        var dd = Math.min(d, 2.5), x, y, rz = 0, rx = 0, sc = 1;
        if (e) {
          if (small) { x = -e * (W + 70); y = -e * 22; rz = -e * 8; }
          else { x = e * W * .03; y = -e * up; rz = -e * 6; rx = e * 12; }
        } else { x = dd * pk * (1 + q * 1.5); y = q * H * .16; sc = 1 - dd * .05 - q * .04; rz = q * (2 + dd * 1.6); }
        el.style.transformOrigin = e ? '24% 100%' : '100% 50%';
        el.style.transform = 'translate3d(' + r1(x) + 'px,' + r1(y) + 'px,0)' + (rx ? ' rotateX(' + r1(rx) + 'deg)' : '') + (rz ? ' rotate(' + r1(rz) + 'deg)' : '') + (sc !== 1 ? ' scale(' + Math.round(sc * 1000) / 1000 + ')' : '');
        el.style.setProperty('--w', r1(clamp(1 - (d + e) * 2.4 - q * 2, 0, 1) * 10) / 10);
        k.dim.style.opacity = r1(Math.min(1, d) * 55) / 100;
        if (k.img) k.img.style.transform = 'translate3d(0,' + r1(e * 7) + '%,0) scale(' + Math.round((1.07 + Math.min(1, d) * .13) * 1000) / 1000 + ')';
        /* the giant figure rises letter by letter as its card comes to the front */
        var tt = clamp((.62 - d) / .62, 0, 1) * (1 - q), Mn = k.L[0] ? k.L[0].length : 0;
        k.L.forEach(function (set) { set.forEach(function (s, m) { s.style.transform = 'translate3d(0,' + r1((1 - out3(clamp(tt * 1.55 - (m / Math.max(1, Mn)) * .55, 0, 1))) * 104) + '%,0)'; }); });
        k.lines.forEach(function (ln, m) { rise(ln, (1 - out3(clamp((1 - q) * 1.5 - m * .16, 0, 1))) * 104); });
      });
    };
    /* each change takes a part of the scroll and then rests, so a reason is never left half way for long */
    var first = .045, wide = .125, gap = (.87 - first - wide) / Math.max(1, n - 2), o = { p: 0 }, oq = { p: 0 };
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var seek = function () {
      var c = 0; for (var i = 0; i < n - 1; i++) c += ease(clamp((o.p - first - i * gap) / wide, 0, 1));
      st.c = c; st.x = clamp((o.p - .9) / .1, 0, 1); st.q = 1 - oq.p; render();
    };
    var redo = function () { words(); lay(); was = []; seek(); };
    /* the stack is dealt in as the section arrives */
    g.to(oq, { p: 1, ease: 'power2.out', onUpdate: seek, scrollTrigger: { trigger: pin, start: 'top 78%', end: 'top top+=' + (NAV + 40), scrub: .5 } });
    g.to(o, { p: 1, ease: 'none', onUpdate: seek, scrollTrigger: { trigger: pin, start: 'top top+=' + NAV, scrub: .45, invalidateOnRefresh: true,
      end: function () { return '+=' + Math.max(1, pin.offsetHeight - stage.offsetHeight); },
      onRefresh: redo } });
    ST.create({ trigger: r, start: 'top bottom', end: 'bottom top', toggleClass: { targets: r, className: 'wyx-live' } });
    redo();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = 0; redo(); });
    /* depth under the pointer: the front card leans a little, its photograph and its figure shift by different amounts */
    if (mq('(hover: hover) and (pointer: fine)')) {
      var P = { x: 0, y: 0, tx: 0, ty: 0 };
      stage.addEventListener('pointermove', function (ev) {
        var b = deck.getBoundingClientRect(); if (!b.width) return;
        P.tx = clamp(((ev.clientX - b.left) / b.width - .5) * 2, -1.5, 1.5); P.ty = clamp(((ev.clientY - b.top) / b.height - .5) * 2, -1.5, 1.5);
      });
      stage.addEventListener('pointerleave', function () { P.tx = P.ty = 0; });
      g.ticker.add(function () {
        if (Math.abs(P.tx - P.x) < .003 && Math.abs(P.ty - P.y) < .003) return;
        P.x += (P.tx - P.x) * .07; P.y += (P.ty - P.y) * .07;
        deck.style.setProperty('--tx', Math.round(P.x * 1000) / 1000); deck.style.setProperty('--ty', Math.round(P.y * 1000) / 1000);
      });
    }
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
      var dt = clamp((t - last) / 1000, 0, .034) || 0; last = t;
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

  var run = [proof, pathways, pathwaysMore, how, reviews, life, why, ask, faq, contact, foot];
  run.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
