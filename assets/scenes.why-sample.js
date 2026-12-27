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
    var pin = $('.wy-pin', r), stage = $('.wy-stage', r), head = $('.wy-head', r), lead = $('.wy-lead', r);
    if (!pin || !stage || !head || !lead) return;
    var mk = function (tag, cls, par) { var e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
    /* the reasons, read from the page as it is written */
    var src = [], ma = $('.wy-mara .wy-tx a', r), mp = $('.wy-mara .wy-tx a + p', r);
    if (ma && mp) src.push({ tag: 'MARA', kick: $('.wy-seal b', r), title: ma, p: mp, fig: $('.wy-mara .wy-fig', r) });
    $$('.wy-rows .wy-ch', r).forEach(function (li) {
      var i = $('.wy-tx i', li), t = $('.wy-tx h3', li), p = $('.wy-tx p', li);
      if (t && p) src.push({ tag: i ? i.textContent : '', kick: i, title: t, p: p, fig: $('.wy-fig', li) });
    });
    var n = src.length; if (n < 3) return;
    r.classList.add('is-js', 'wyq');
    $$('.wy-h br', r).forEach(function (b) { b.parentNode.insertBefore(document.createTextNode(' '), b); });

    /* One real photograph of Sydney, cut into as many pieces as there are reasons. The pieces hang in a dark, lit space;
       each turns to face the reader while its reason is told, and at the end they close into the whole picture. */
    var bg = mk('div', 'wyq-bg'); stage.insertBefore(bg, stage.firstChild);
    var figs = mk('div', 'wyq-figs', stage), space = mk('div', 'wyq-space', stage), rig = mk('div', 'wyq-rig', space), veil = mk('div', 'wyq-veil', stage), caps = mk('div', 'wyq-caps', stage);
    caps.setAttribute('aria-hidden', 'true');
    stage.appendChild(head);
    var copy = mk('div', 'wyq-copy', stage), dots = mk('div', 'wyq-dots', stage); dots.setAttribute('aria-hidden', 'true');
    figs.setAttribute('aria-hidden', 'true');
    var letters = function (el) {
      var t = el.textContent, out = []; el.textContent = '';
      t.split('').forEach(function (ch) {
        if (ch === ' ') { el.appendChild(document.createTextNode(' ')); return; }
        var s = mk('span', '', el); s.textContent = ch; out.push(s);
      });
      return out;
    };
    var B = [], S = [];
    var lb = mk('div', 'wyq-first', head); lb.appendChild(lead); B.push({ el: lb, title: lead, kick: null, p: null, M: [], F: [], was: '' });
    src.forEach(function (o, k) {
      var tx = mk('div', 'wyq-tx', copy), t = o.title, name = t.textContent.replace(/\s*\u2197\s*$/, '').replace(/\s+/g, ' ').trim(), cutable = t;
      if (o.kick) { o.kick.className = 'wyq-k'; tx.appendChild(o.kick); }
      if (t.tagName === 'A') {
        t.textContent = name + '\u00a0'; mk('span', 'wyq-arr', t).textContent = '\u2197';
        var h = mk('p', 'wyq-t', tx); h.appendChild(t); cutable = null;
      } else { t.className = 'wyq-t'; tx.appendChild(t); }
      o.p.className = 'wyq-p'; tx.appendChild(o.p);
      B.push({ el: tx, title: cutable, whole: cutable ? null : t.parentNode, kick: o.kick, p: o.p, M: [], F: [], was: '' });
      var f = o.fig, L = [];
      if (f) { f.className = 'wyq-fig'; figs.appendChild(f); L = letters(f); }
      var el = mk('div', 'wyq-slab', rig), bob = mk('div', 'wyq-bob', el), face = mk('div', 'wyq-face', bob);
      mk('i', 'wyq-e wyq-el', bob); mk('i', 'wyq-e wyq-er', bob);
      bob.style.animationDelay = (-k * 1.37) + 's';
      var cap = mk('div', 'wyq-cap', caps); mk('b', '', cap).textContent = o.tag; mk('span', '', cap).textContent = name;
      var dot = mk('span', '', dots); dot.textContent = o.tag;
      S.push({ el: el, face: face, cap: cap, fig: f, L: L, dot: dot, was: '', fwas: '' });
    });

    var W = 0, H = 0, small = false, G = null, sized = '', splits = [], shown = false;
    var SPD = { x: [.5, .605, .71, .815, .92], y: [-30, 26, -44, 18, -22], z: [-60, -170, -40, -210, -110], ry: [-24, -24, -24, -24, -24], rz: [-2, 1.5, -1, 2, -1.5] };
    var SPP = { x: [-50, 40, -20, 55, -35], z: [-80, -200, -40, -160, -110], ry: [18, -20, 14, -16, 20], rz: [-2, 1.5, -1, 2, -1.5] };
    var pick = function (a, i) { return a[i % a.length]; };
    var show = function () {
      if (shown || !W) return; shown = true;
      var dpr = Math.min(window.devicePixelRatio || 1, 3), u = small ? 'uploads/scenes/why-all-p-1170.jpg' : (W * dpr > 2000 ? 'uploads/scenes/why-all-3840.jpg' : 'uploads/scenes/why-all-1920.jpg');
      S.forEach(function (s) { s.face.style.backgroundImage = 'url(' + u + ')'; });
    };
    var lay = function () {
      W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
      var key = W + 'x' + H; if (key === sized) return; sized = key;
      small = mq('(max-width: 860px)');
      /* the picture covers the held screen; every piece shows its own share of it */
      var ia = small ? 1170 / 1588 : 16 / 9, bw = Math.ceil(Math.max(W, H * ia)), bh = Math.ceil(bw / ia), ox = Math.round((bw - W) / 2), oy = Math.round((bh - H) * (small ? .5 : .62));
      S.forEach(function (s, i) {
        if (small) { s.sx = 0; s.sy = Math.round(i * H / n); s.w = W; s.h = Math.round((i + 1) * H / n) - s.sy + (i < n - 1 ? 1 : 0); }
        else { s.sx = Math.round(i * W / n); s.sy = 0; s.w = Math.round((i + 1) * W / n) - s.sx + (i < n - 1 ? 1 : 0); s.h = H; }
        s.el.style.width = s.w + 'px'; s.el.style.height = s.h + 'px';
        s.face.style.backgroundSize = bw + 'px ' + bh + 'px'; s.face.style.backgroundPosition = (-(s.sx + ox)) + 'px ' + (-(s.sy + oy)) + 'px';
        if (small) { s.cap.style.left = '22px'; s.cap.style.width = ''; s.cap.style.bottom = (H - s.sy - s.h + 12) + 'px'; }
        else { s.cap.style.left = (s.sx + Math.round(s.w * .09)) + 'px'; s.cap.style.width = Math.round(s.w * .82) + 'px'; s.cap.style.bottom = ''; }
        s.was = ''; s.fwas = '';
      });
      G = small ? { fx: W / 2, fy: H * .45, sy0: H * .64, sF: .8, sN: .5, sS: .56, R: W * .62, up: 70, upk: .5, dn: 62, dnk: .5, jit: 13, ph: H / n }
                : { fx: W * .7, fy: H * .57, sy0: H * .57, sF: .7, sN: .5, sS: .5, R: W * .3, up: 78, upk: .66, dn: 58, dnk: .62, jit: 18, ph: H };
      rig.style.transformOrigin = r1(G.fx) + 'px ' + r1(G.fy) + 'px';
      space.style.perspectiveOrigin = r1(G.fx) + 'px ' + r1(G.fy) + 'px';
      /* the giant figure stands behind the piece in front, with its foot hidden by the top edge of that piece */
      var top = G.fy - G.ph * G.sF / 2, room = small ? W * .88 : W * .5, cap = small ? H * .17 : H * .21;
      S.forEach(function (s) {
        if (!s.fig) return;
        s.fig.style.fontSize = '100px'; var em = Math.max(1, s.fig.offsetWidth) / 100, fs = Math.min(cap, room / em);
        s.fig.style.fontSize = r1(fs) + 'px'; s.fig.style.left = r1(G.fx) + 'px'; s.fig.style.top = r1(small ? top - fs * .93 - 5 : top - fs * .8) + 'px';
      });
      if (small) copy.style.top = r1(G.fy + G.ph * G.sF / 2 + 18) + 'px'; else copy.style.top = '';
      /* the words: titles and the promise are cut into lines so each line can rise on its own */
      splits.forEach(function (s) { s.revert(); }); splits = [];
      var cut = function (el) {
        if (!el) return [];
        if (!window.SplitText) return [el];
        var s = new window.SplitText(el, { type: 'lines', linesClass: 'wyq-l' }); splits.push(s); return s.lines.length ? s.lines : [el];
      };
      B.forEach(function (b) {
        b.M = (b.kick ? [b.kick] : []).concat(b.title ? cut(b.title) : (b.whole ? [b.whole] : [])); b.F = b.p ? [b.p] : []; b.was = '';
      });
      if (shown) { shown = false; show(); }
    };
    var out3 = function (t) { return 1 - Math.pow(1 - t, 3); };
    var io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    var rise = function (el, y) {
      y = Math.round(y);
      el.style.transform = y ? 'translate3d(0,' + y + '%,0)' : '';
      el.style.clipPath = y > 0 ? 'inset(0 0 ' + Math.min(100, y) + '% 0)' : y < 0 ? 'inset(' + Math.min(100, -y) + '% 0 0 0)' : '';
    };
    var st = { c: -1, q: 0, hold: 0 }, P = { x: 0, y: 0, tx: 0, ty: 0 }, D2R = Math.PI / 180, rwas = '', dwas = '';
    var render = function () {
      if (!G) return;
      var c = st.c, q = st.q, tIn = clamp(c + 1, 0, 1), cf = clamp(c, 0, n - 1), tOut = clamp(c - (n - 1), 0, 1), k;
      S.forEach(function (s, i) {
        /* its place on the curved row: the piece in front faces the reader, the ones still to come wait to the right */
        var d = i - cf, ad = Math.abs(d), bump = clamp(1 - ad, 0, 1);
        var th = d >= 0 ? G.up * (1 - Math.pow(G.upk, d)) : -G.dn * (1 - Math.pow(G.dnk, -d));
        var ax = G.fx + G.R * Math.sin(th * D2R), ay = G.fy + (i % 2 ? 1 : -1) * G.jit * (1 - bump), az = G.R * Math.cos(th * D2R) - G.R - 40 * ad;
        /* before the first reason the pieces simply hang apart */
        var sx = small ? G.fx + pick(SPP.x, i) : W * pick(SPD.x, i), sy = small ? G.sy0 + (i - (n - 1) / 2) * H * .078 : G.sy0 + pick(SPD.y, i);
        var x = mix(sx, ax, tIn), y = mix(sy, ay, tIn), z = mix(pick(small ? SPP.z : SPD.z, i), az, tIn),
            ry = mix(pick(small ? SPP.ry : SPD.ry, i), th - 9 * bump, tIn), rz = mix(pick(SPD.rz, i), (i - (n - 1) / 2) * 1.1 * (1 - bump), tIn),
            sc = mix(G.sS, mix(G.sN, G.sF, bump), tIn), dim = mix(.1, Math.min(1, ad) * .55, tIn), t = 0;
        if (tOut > 0) {   /* the end: every piece flies to its own place in the picture */
          t = io(clamp(tOut * 1.45 - i * (.45 / (n - 1)), 0, 1));
          x = mix(x, s.sx + s.w / 2, t); y = mix(y, s.sy + s.h / 2, t); z = mix(z, 0, t); ry = mix(ry, 0, t); rz = mix(rz, 0, t); sc = mix(sc, 1, t); dim = mix(dim, 0, t);
        }
        if (q > 0) { var qi = clamp(q * 1.5 - i * .1, 0, 1); z -= qi * qi * 900; y += qi * qi * 120; dim = mix(dim, .94, qi); }
        var key = r1(x) + '|' + r1(y) + '|' + r1(z) + '|' + r1(ry) + '|' + Math.round(sc * 1000) + '|' + Math.round(dim * 100) + '|' + Math.round(t * 100);
        if (s.was !== key) {
          s.was = key;
          s.el.style.transform = 'translate3d(' + r1(x - s.w / 2) + 'px,' + r1(y - s.h / 2) + 'px,' + r1(z) + 'px) rotateY(' + r1(ry) + 'deg) rotateZ(' + r1(rz) + 'deg) scale(' + Math.round(sc * 1000) / 1000 + ')';
          s.face.style.setProperty('--dim', Math.round(dim * 100) / 100); s.face.style.setProperty('--ln', Math.round((1 - t) * 100) / 100);
          s.cap.style.opacity = t > .78 ? Math.round((t - .78) / .22 * 100) / 100 : 0;
        }
        /* its figure */
        if (s.fig) {
          var fd = i - c, fa = clamp(1 - Math.abs(fd) * 1.8, 0, 1) * (1 - q), fk = Math.round(fa * 300) + '|' + (fd >= 0);
          if (s.fwas !== fk) {
            s.fwas = fk; s.fig.style.visibility = fa > 0 ? 'visible' : 'hidden';
            var M = Math.max(1, s.L.length);
            if (fa > 0) s.L.forEach(function (sp, m) { sp.style.transform = 'translate3d(0,' + r1((fd >= 0 ? 1 : -1) * (1 - out3(clamp(fa * 1.6 - (m / M) * .6, 0, 1))) * 104) + '%,0)'; });
          }
        }
      });
      var rk = Math.round(P.x * 200) + '|' + Math.round(P.y * 200) + '|' + Math.round(tOut * 200) + '|' + Math.round(st.hold * 200);
      if (rk !== rwas) {
        rwas = rk;
        var live = 1 - tOut;
        rig.style.transform = live > 0 ? 'rotateY(' + r1(P.x * 4 * live) + 'deg) rotateX(' + r1(-P.y * 3 * live) + 'deg)' : (st.hold ? 'scale(' + Math.round((1 + .03 * st.hold) * 1000) / 1000 + ')' : '');
        rig.style.setProperty('--amp', r1((small ? 4 : 7) * live) + 'px');
        veil.style.opacity = Math.round(tOut * 100) / 100;
        dots.style.opacity = Math.round(live * 100) / 100; rig.classList.toggle('wyq-set', tOut > .999);
        if (small) head.style.opacity = Math.round(clamp(1 - tOut * 3, 0, 1) * 100) / 100; else head.style.opacity = '';
      }
      /* the words */
      B.forEach(function (b, bi) {
        k = bi - 1;
        var d0 = bi ? k - c : (c < (n - 1) / 2 ? -1 - c : n - c), d = d0 > .09 ? d0 - .09 : d0 < -.09 ? d0 + .09 : 0, tk = Math.abs(d0) >= .5 ? 'x' : String(Math.round(d * 400));
        if (b.was === tk) return; b.was = tk;
        if (tk === 'x') { b.el.style.visibility = 'hidden'; return; }
        b.el.style.visibility = 'visible';
        var Mn = b.M.length;
        b.M.forEach(function (el, m) { rise(el, d > 0 ? clamp((d - (Mn - 1 - m) * .03) * 470, 0, 104) : clamp((d + m * .028) * 470, -104, 0)); });
        b.F.forEach(function (el) { el.style.opacity = r1(clamp(1 - Math.abs(d) * 3.6, 0, 1) * 100) / 100; el.style.transform = 'translate3d(0,' + r1(d * 40) + 'px,0)'; });
      });
      var now = c > -.5 && c < n - .5 ? Math.round(cf) : -1, dk = String(now);
      if (dk !== dwas) { dwas = dk; S.forEach(function (s, i) { s.dot.classList.toggle('on', i === now); }); }
    };
    /* scroll: the pieces gather, each reason takes its turn and rests, then the picture closes */
    var first = .04, wide = .11, gap = .15, fin = first + (n - 1) * gap + wide + .05, finW = .16, o = { p: 0 }, oq = { p: 0 };
    var seek = function () {
      var c = -1; for (var i = 0; i < n; i++) c += io(clamp((o.p - first - i * gap) / wide, 0, 1));
      c += io(clamp((o.p - fin) / finW, 0, 1));
      st.c = c; st.q = 1 - oq.p; st.hold = clamp((o.p - fin - finW) / Math.max(.001, 1 - fin - finW), 0, 1); render();
    };
    var redo = function () { lay(); seek(); };
    g.to(oq, { p: 1, ease: 'power2.out', onUpdate: seek, scrollTrigger: { trigger: pin, start: 'top 85%', end: 'top top+=' + (NAV + 20), scrub: .5 } });
    var tw = g.to(o, { p: 1, ease: 'none', onUpdate: seek, scrollTrigger: { trigger: pin, start: 'top top+=' + NAV, scrub: .5, invalidateOnRefresh: true,
      end: function () { return '+=' + Math.max(1, pin.offsetHeight - stage.offsetHeight); },
      onRefresh: redo } });
    ST.create({ trigger: r, start: 'top bottom+=120%', end: 'bottom top', onToggle: function (self) { r.classList.toggle('wyq-live', self.isActive); if (self.isActive) show(); } });
    redo();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sized = ''; redo(); });
    S.forEach(function (s, i) {
      s.dot.addEventListener('click', function () {
        var t = tw.scrollTrigger; if (!t) return;
        var y = t.start + (t.end - t.start) * (first + i * gap + wide + .01);
        if (T.lenis && T.lenis.scrollTo) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
      });
    });
    /* under the pointer the whole group of pieces turns a few degrees, like something held up to look at */
    if (mq('(hover: hover) and (pointer: fine)')) {
      stage.addEventListener('pointermove', function (ev) {
        var b = stage.getBoundingClientRect(); if (!b.width) return;
        P.tx = clamp(((ev.clientX - b.left) / b.width - .5) * 2, -1, 1); P.ty = clamp(((ev.clientY - b.top) / b.height - .5) * 2, -1, 1);
      });
      stage.addEventListener('pointerleave', function () { P.tx = P.ty = 0; });
      g.ticker.add(function () {
        if (Math.abs(P.tx - P.x) < .003 && Math.abs(P.ty - P.y) < .003) return;
        P.x += (P.tx - P.x) * .06; P.y += (P.ty - P.y) * .06; render();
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
