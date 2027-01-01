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
  /* phones: a film is fetched and started while the page is at rest or moving slowly, never in the middle of a fast
     flick; until then its still picture, which is the film's own first frame, is what is seen. Waiting for a full
     stop was too strict: the owner's own phone, scrolled at an ordinary pace from top to foot, started three films
     of eleven, because a page that is being read on a phone is seldom quite still. A film that is already running
     is never stopped by this. On a computer nothing changes: still() is always true there. */
  var touchy = mq('(max-width: 860px)'), moving = false, tMove = 0, atRest = [], sY = window.pageYOffset, sT = 0, sp = 0;
  var FAST = 1.1, CALM = 0.75;                       // px a millisecond: above FAST is a flick, below CALM it has calmed
  var still = function () { return !touchy || !moving; };
  var onStill = function (fn) { if (touchy) atRest.push(fn); };
  var calm = function () { atRest.forEach(function (f) { try { f(); } catch (e) {} }); };
  if (touchy) window.addEventListener('scroll', function () {
    var y = window.pageYOffset, t = performance.now(), dt = t - sT;
    sp = dt > 0 && dt < 120 ? sp * .6 + Math.abs(y - sY) / dt * .4 : 0; sY = y; sT = t;
    if (!moving && sp > FAST) moving = true;
    else if (moving && sp < CALM) { moving = false; calm(); }
    clearTimeout(tMove);
    tMove = setTimeout(function () { sp = 0; moving = false; calm(); }, 140);
  }, { passive: true });

  /* ── 2 · proof: three doors over one film. The open door is wide and carries its word and proof; the closed
          ones are narrow and tinted. Scrolling opens them in turn, and a click on a closed door opens it too.
          There is no giant word here on purpose: the hero above already has one ── */
  /* ── 2 · proof (sample): one zoom scene. The film keeps pushing in; each of the three words stands huge and faint
     behind, in depth, and the scroll carries the camera through one word to the next. The word's proof sits at the
     side in the same type as the professions view. Nothing slides sideways and nothing opens like a door ── */
  function proof() {
    var r = $('#proof'); if (!r || !on) return;
    var hold = $('.pf3-hold', r), stage = $('.pf3-stage', r), inner = $('.pf3-in', r);
    var words = $$('.pf3-w', r), beats = $$('.pf3-b', r);
    if (!hold || !stage || !inner || words.length < 2 || beats.length !== words.length) return;
    r.classList.add('is-js', 'pf4');
    var bar = $('.pf3-bar i', r), say = $('.pf-say', r), film = $('.pf3-film', r), kick = $('.pf-k', r);
    var small = mq('(max-width: 860px)'), last = beats.length - 1;

    /* the mission sentence lights up word by word while it is on screen */
    var lit = null;
    if (say && window.SplitText) {
      var sp = new window.SplitText(say, { type: 'words', wordsClass: 'pf-wd' });
      lit = g.fromTo(sp.words, { opacity: .3 }, { opacity: 1, ease: 'none', duration: .5, stagger: .1, paused: true });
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
          /* each strip is one layer for the graphics chip: on a phone a strip of 39 numbers is far taller than the screen */
          var n = touchy ? 6 + k * 2 + bi : 12 + k * 7 + bi * 3, html = '';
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


    /* built here from the heading and the three blocks in the page. The heading itself stays in the page for
       screen readers, so the words drawn here are hidden from them */
    var space = document.createElement('div'); space.className = 'pf4-space';
    var deep = document.createElement('div'); deep.className = 'pf4-deep'; deep.setAttribute('aria-hidden', 'true');
    var panes = document.createElement('div'); panes.className = 'pf4-panes';
    var big = [], pane = [], ttl = [], cnt = [], kids = [];
    beats.forEach(function (b, i) {
      var name = words[i].textContent.replace(/\s+/g, ' ').trim();
      var w = document.createElement('span'); w.className = 'pf4-big'; w.textContent = name.replace(/\.$/, '');
      deep.appendChild(w); big.push(w);
      var pn = document.createElement('div'); pn.className = 'pf4-pane';
      pn.innerHTML = '<p class="pf4-n" aria-hidden="true">0' + (i + 1) + ' / 0' + beats.length + '</p><div class="pf4-t" aria-hidden="true"><span><i></i></span></div>';
      var ti = $('.pf4-t i', pn); ti.textContent = name;
      pn.appendChild(b); panes.appendChild(pn);
      pane.push(pn); ttl.push(ti); cnt.push($('.pf4-n', pn)); kids.push($$('li, .pf-say', b));
    });
    /* the words stand in the film itself, under its shade, so the light falls on them as it does on the city */
    var far = document.createElement('div'); far.className = 'pf4-far'; far.setAttribute('aria-hidden', 'true'); far.appendChild(deep);
    stage.insertBefore(far, $('.pf3-shade', r) || inner);
    /* the join into the visa screens (pathways(), below) is a zoom, not a slide. Both sections are told here, before
       either is measured: the visa screens start one screen earlier, under the last screen of this one */
    var box = r.parentNode.classList.contains('jn') ? r.parentNode : null, nx = box && box.nextElementSibling, pwEl = $('#pathways');
    if (nx && pwEl && (nx === pwEl || nx.contains(pwEl)) && $$('.pw-p', pwEl).length > 1) { box.classList.add('pf4-jn'); pwEl.classList.add('pwj'); }
    space.appendChild(panes);
    if (kick) { var ft = document.createElement('p'); ft.className = 'pf4-foot'; ft.setAttribute('aria-hidden', 'true'); ft.textContent = kick.textContent; space.appendChild(ft); }
    inner.appendChild(space);

    var cur = -1, seen = false, p = 0;
    g.set(pane, { autoAlpha: 0 });
    g.set(big, { xPercent: -50, yPercent: -50, transformOrigin: '50% 50%' });
    g.set(deep, { autoAlpha: 0, scale: .62 });

    /* the side text changes at a stop: the old one leaves quickly, the new title rises and its lines follow */
    var to = function (i, dir) {
      if (i === cur) return;
      cur = i;
      pane.forEach(function (pn, k) {
        var open = k === i;
        pn.classList.toggle('is-on', open);
        g.to(pn, { autoAlpha: open ? 1 : 0, duration: open ? .3 : .2, delay: open ? .16 : 0, overwrite: true });
      });
      if (i < 0) return;
      g.fromTo(cnt[i], { opacity: 0 }, { opacity: 1, duration: .6, delay: .2, overwrite: true });
      g.fromTo(ttl[i], { yPercent: 108 }, { yPercent: 0, duration: .95, ease: 'expo.out', delay: .2, overwrite: true });
      g.fromTo(kids[i], { y: dir > 0 ? 34 : -34, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .09, delay: .36, overwrite: true });
      if (i === last) roll();
    };
    var CUT = [.33, .69];
    var beatAt = function (v) { return v < CUT[0] ? 0 : v < CUT[1] ? 1 : last; };
    var apply = function () {
      if (lit) lit.progress(Math.max(0, Math.min(1, (p - CUT[0] - .03) / (CUT[1] - CUT[0] - .12))));
      if (!seen) return;
      var b = beatAt(p); if (b !== cur) to(b, b > cur ? 1 : -1);
    };

    /* the camera: one move tied to the scroll. The film pushes in the whole way; a word drifts while it is read,
       then comes at the camera and is gone as the next one arrives from far off */
    var tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: hold, start: function () { return 'top ' + (parseFloat(getComputedStyle(stage).top) || 0) + 'px'; },
      end: function () { return '+=' + Math.max(1, hold.offsetHeight - stage.offsetHeight); }, scrub: .5, invalidateOnRefresh: true,
      onUpdate: function (self) { p = self.progress; apply(); } } });
    if (film) tl.fromTo(film, { scale: 1.03 }, { scale: 1.22, duration: 1 }, 0);
    if (bar) tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
    var FAR = .42, NEAR = 3.1;
    /* every word's resting state is set here, at once, and each move names where it starts: the scene is right
       wherever the page is opened or re-opened, not only when it is scrolled through from the top */
    g.set(big[0], { scale: 1, autoAlpha: 1 }); g.set(big.slice(1), { scale: FAR, autoAlpha: 0 });
    var mv = function (el, from, to, at, dur, ease) { to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    mv(big[0], { scale: 1 }, { scale: 1.07 }, 0, .24);
    mv(big[0], { scale: 1.07, autoAlpha: 1 }, { scale: NEAR, autoAlpha: 0 }, .24, .14, 'power2.in');
    mv(big[1], { scale: FAR, autoAlpha: 0 }, { scale: 1, autoAlpha: 1 }, .29, .14, 'power2.out');
    mv(big[1], { scale: 1 }, { scale: 1.07 }, .43, .17);
    mv(big[1], { scale: 1.07, autoAlpha: 1 }, { scale: NEAR, autoAlpha: 0 }, .60, .14, 'power2.in');
    mv(big[last], { scale: FAR, autoAlpha: 0 }, { scale: 1, autoAlpha: 1 }, .65, .14, 'power2.out');
    mv(big[last], { scale: 1 }, { scale: 1.1 }, .79, .21);

    /* the film: loaded ahead, playing only while the stage is seen */
    var v = $('video', film), conn = navigator.connection || {}, loaded = false, inView = false;
    /* the section, or the holder it sits in (motion.js, joins), is what the hero marks as lying under it */
    var lies = function () { return r.classList.contains('dh-under') || r.parentNode.classList.contains('dh-under'); };
    var covered = false;
    if (r.parentNode.classList.contains('pf4-jn')) window.addEventListener('truvia:join', function (e) { covered = e.detail >= 1; sync(); });
    else r.addEventListener('truvia:cover', function (e) { covered = !!e.detail; sync(); });   // the first visa film has slid over it
    var shown = function () { return inView && !covered && (!lies() || !!T.through) && !document.hidden; };
    var sync = function () {
      if (!v || !loaded) return;
      if (shown()) { if (v.paused && !still()) return; var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause();
    };
    if (v && !conn.saveData && 'IntersectionObserver' in window) {
      var slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
      v.muted = true; v.setAttribute('muted', '');
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      v.addEventListener('timeupdate', function () { if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1); });
      var want = false, fetchIt = function () {
        if (!want || loaded || !still()) return; loaded = true;
        v.preload = 'auto'; v.src = v.getAttribute(small || slow ? 'data-src-s' : 'data-src') || v.getAttribute('data-src'); v.load(); sync();
      };
      new IntersectionObserver(function (es, io) { if (!es[0].isIntersecting) return; io.disconnect(); want = true; fetchIt(); }, { rootMargin: '150% 0px' }).observe(stage);
      onStill(function () { fetchIt(); sync(); });
      /* it stops once the stage is half gone, so it never runs beside the first visa film below */
      new IntersectionObserver(function (es) { inView = es[0].intersectionRatio > .55; sync(); }, { threshold: [0, .3, .55, .7] }).observe(stage);
      document.addEventListener('visibilitychange', sync);
    }


    /* on a computer this section lies under the hero and is shown through its opening (hero.js says when);
       elsewhere it arrives when the stage comes into view. Arriving, the first word comes forward out of the film */
    var arrive = function (yes) {
      if (yes === seen) return; seen = yes;
      g.to(deep, { autoAlpha: yes ? 1 : 0, scale: yes ? 1 : .62, duration: yes ? 1.5 : .3, ease: yes ? 'expo.out' : 'power2.in', overwrite: true });
      if (yes) to(beatAt(p), 1); else to(-1, -1);
    };
    window.addEventListener('truvia:through', function (e) { if (lies()) arrive(!!e.detail); sync(); });
    if (lies() && T.through) arrive(true);
    ST.create({ trigger: stage, start: 'top 70%', end: 'bottom top',
      onEnter: function () { if (!lies()) arrive(true); }, onLeaveBack: function () { if (!lies()) arrive(false); } });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
  }

  /* ── 3 · visa pathways: one stage that stays on the screen (CSS sticky, no script pin) and holds all five visas.
     One timeline, tied to the scroll, moves them. Each visa has a HOLD, a stretch of scroll in which nothing moves but
     its film, then a TRANS, the stretch that brings the next visa. The script never moves the page: where the hand
     stops, the page stays ── */
  /* the pace, in screens of scroll for each visa. Tune it here */
  var PW_PACE = {
    desk:  { HOLD: .6,  TRANS: 1 },     // computers
    phone: { HOLD: .35, TRANS: .75 }    // phones
  };
  /* the change from one visa to the next, as shares of its scroll (0 = the change starts, 1 = the next visa is still) */
  var PW_CHANGE = {
    textOut: [0, .25],      // the words of the visa leave
    move:    [.1, .8],      // the picture travels from one city into the next
    number:  [.3, .75],     // the number rolls over in its place
    textIn:  [.7, 1]        // the words of the next visa arrive
  };
  function pathways() {
    var r = $('#pathways'); if (!r || !on) return;
    r.classList.add('is-js');
    var stack = $('.pw-stack', r), ps = $$('.pw-p', r), n = ps.length;
    if (!stack || n < 2) return;
    var phone = mq('(max-width: 860px)'), tall = phone && mq('(orientation: portrait)');
    var pace = phone ? PW_PACE.phone : PW_PACE.desk, HOLD = pace.HOLD, TRANS = pace.TRANS;
    /* the first visa screen does not slide up over the Results screen. It is already in its place, unseen, and comes up
       through the film while the camera pushes on past the last word: that zoom is the first visa's own TRANS (LEAD) */
    var pf = $('#proof.pf4'), jn = !!pf && r.classList.contains('pwj'), LEAD = jn ? TRANS : 0, jstate = -1;
    /* the whole run in screens, and where each part of it lies */
    var D = LEAD + n * HOLD + (n - 1) * TRANS;
    var holdAt = function (k) { return LEAD + k * (HOLD + TRANS); };   // visa k is still from here, for HOLD
    var moveAt = function (k) { return holdAt(k) + HOLD; };            // the change from visa k to k + 1 starts here, for TRANS
    /* which visa the stage shows: 2 in the hold of the third visa, 2.5 half way to the fourth, -1 to 0 through the zoom in */
    var posAt = function (t) {
      if (t < LEAD) return LEAD ? t / LEAD - 1 : 0;
      var c = HOLD + TRANS, u = t - LEAD, k = Math.floor(u / c + 1e-9);
      return k >= n - 1 ? n - 1 : k + Math.max(0, u - k * c - HOLD) / TRANS;
    };
    /* the stage: every visa screen lies in it, one over the other */
    var stage = document.createElement('div'); stage.className = 'pw-stage';
    ps.forEach(function (p) { stage.appendChild(p); }); stack.appendChild(stage);
    r.classList.add('pw-one'); r.style.setProperty('--pwd', D.toFixed(3));
    /* one visa changes into the next without a card: the words leave, the picture travels on into the next city, the
       number rolls over in its place, the new words arrive (WHEN below). The small lines at the top of each visa get
       a holder of their own, so they can leave together */
    r.classList.add('pw-cont');
    ps.forEach(function (p, i) {
      var inn = $('.pw-in', p), m = document.createElement('div'); m.className = 'pw-meta';
      $$('.pw-i, .pw-loc', p).forEach(function (e) { m.appendChild(e); });
      if (inn) inn.appendChild(m);
      if (i > 0) p.classList.add('pw-c');
    });
    /* the professions section does not slide up over the last visa screen either. Its holder gets one more holder inside
       it, which keeps the section in its place, unseen, for one screen of scroll: the zoom (railJoin below) */
    var gone = false, rj = null, rk = $('#rail'), pwBox = r.parentNode.classList.contains('jn') ? r.parentNode : null,
        rkBox = rk && rk.parentNode.classList.contains('jn') ? rk.parentNode : null;
    if (jn && pwBox) pwBox.classList.add('pwj-box');
    if (jn && pwBox && rkBox && pwBox.nextElementSibling === rkBox) {
      var inner = document.createElement('div'); inner.className = 'rkj-i is-off'; rkBox.insertBefore(inner, rk); inner.appendChild(rk);
      pwBox.classList.add('pwj-out'); rkBox.classList.add('rkj'); rj = { box: rkBox, inner: inner, rk: rk };
    }
    var lead = function () { if (rj) rj.box.style.setProperty('--lead', stage.offsetHeight + 'px'); };
    lead(); if (rj) ST.addEventListener('refreshInit', lead);
    /* where the stage rests: under the header on a computer, at the very top of the screen on a phone
       (there the film runs on behind the floating header: scenes.css sets --navh to match) */
    var rest = function () { return mq('(max-width: 860px)') ? 0 : NAV; };
    /* the lighter film on phones and on a connection the browser reports as slow */
    var conn = navigator.connection || {}, slow = /(^|-)[23]g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    var small = phone || slow, save = !!conn.saveData,
        vids = ps.map(function (p) { return $('.pw-v', p); }), ready = [],
        inView = false, entered = false, pos = jn ? -1 : 0, tpos = pos;
    var load = function (i) {
      var v = vids[i]; if (!v || ready[i] || save || !still()) return; ready[i] = true;
      v.addEventListener('playing', function () { v.classList.add('is-live'); });
      /* the still behind the film is its own first frame, so fading out just before the end hides the loop point */
      v.addEventListener('timeupdate', function () {
        if (v.duration) v.classList.toggle('is-fade', v.duration - v.currentTime < .8 || v.currentTime < .1);
      });
      /* once this film is running, fetch the next one, so it is ready before its screen arrives */
      v.addEventListener('playing', function () { if (i + 1 < n) load(i + 1); });
      v.preload = 'auto';
      /* a phone held upright gets the film cut tall for it, so the city fills the whole screen sharply */
      v.src = (tall && v.getAttribute('data-src-m')) || v.getAttribute(small ? 'data-src-s' : 'data-src');
      v.load();
    };
    /* if the phone will not start a film by itself (Low Power Mode), the still stays: it is the film's own first frame */
    var play = function (i, yes) {
      var v = vids[i]; if (!v || save) return;
      if (yes) { load(i); if (v.paused && ready[i] && still()) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      else if (ready[i] && !v.paused) v.pause();
    };
    var sync = function () {
      var top = Math.max(0, Math.min(n - 1, Math.round(pos)));   // the visa that fills most of the stage
      for (var i = 0; i < n; i++) {
        /* one film runs at a time, the film of the visa that fills most of the stage. On a phone it starts only once
           its screen has all but arrived (its still is the film's own first frame, so nothing is seen to change):
           starting a film is the heaviest thing a phone does here, and it must not fall in the middle of a change */
        play(i, inView && !gone && i === top && pos > -.6 && (!phone || pos > i - .12));
        if (inView && pos > i - 1.4 && pos < i + 1.2) load(i);   // the film in view and the next one, never the whole set at once
        var isIn = i === 0 ? entered : pos > i - .4;
        if (ps[i].classList.contains('is-in') !== isIn) { ps[i].classList.toggle('is-in', isIn); }
        if (ps[i].classList.contains('pw-live') !== (i === top)) ps[i].classList.toggle('pw-live', i === top);   // only the visa on the stage takes clicks
      }
    };
    /* a visa screen that cannot be seen (not yet started in, or wholly under the next one) is not drawn at all.
       This follows the timeline itself, which trails the scroll by a moment, so a screen is never put away early */
    var shown = [];
    var draw = function () {
      for (var i = 0; i < n; i++) {
        var s = tpos > i - 1 + 1e-4 && tpos < i + 1 - 1e-4;
        if (i === 0) s = tpos < 1 - 1e-4;
        if (i === n - 1) s = tpos > i - 1 + 1e-4;
        if (s !== shown[i]) { shown[i] = s; ps[i].classList.toggle('pw-off', !s); }
      }
    };
    /* how far the zoom has come: 1 the Results film may stop, 2 the visa's words come in, 3 its number opens */
    var join = function () {
      if (!jn) return;
      var s = pos > -.14 ? 3 : pos > -.42 ? 2 : pos > -.6 ? 1 : 0;
      if (s === jstate) return; jstate = s; entered = s >= 2;
      try { window.dispatchEvent(new CustomEvent('truvia:join', { detail: s })); } catch (e) {}
    };
    var rise = function (tl, p, at, dur) {
      var vid = $('.pw-vid', p), num = $$('.pw-n', p), near = $('.pw-near', p);
      if (vid) tl.fromTo(vid, { yPercent: -6, scale: 1.14 }, { yPercent: 0, scale: 1, duration: dur }, at);
      /* the number enters at the leading edge of its screen and travels down to its place as the screen arrives */
      if (num.length) tl.fromTo(num, { yPercent: function () { var a = num[0].offsetParent; return a ? -Math.max(0, num[0].offsetTop - a.offsetHeight * .07) / num[0].offsetHeight * 100 : 16; } }, { yPercent: 0, duration: dur }, at);
      if (near) tl.fromTo(near, { yPercent: 70 }, { yPercent: -12, duration: dur }, at);
    };
    var tl = g.timeline({ defaults: { ease: 'none' },
      onUpdate: function () { tpos = posAt(tl.time()); draw(); },
      scrollTrigger: {
        trigger: stack, start: function () { return 'top top+=' + rest(); }, scrub: phone ? .2 : .35, invalidateOnRefresh: true,
        end: function () { return '+=' + Math.max(1, stack.offsetHeight - stage.offsetHeight); },
        onUpdate: function (self) { pos = posAt(self.progress * D); join(); sync(); },
        onRefresh: function (self) { pos = posAt(self.progress * D); tpos = posAt(tl.time()); join(); sync(); draw(); }
      } });
    /* the change from one visa to the next, as shares of its scroll. Nothing here runs on a clock: stopped anywhere it
       stays as it is, and scrolling up plays it back exactly */
    var WHEN = PW_CHANGE, mid = (WHEN.move[0] + WHEN.move[1]) / 2, half = (WHEN.move[1] - WHEN.move[0]) * .22,
        BLEND = [mid - half, mid + half],   // the new city is blended in around the middle of the move
        SHADE = phone ? .22 : .3;           // how much of the shade under the words is left while there are none
    var seg = function (k, w) { return [moveAt(k) + w[0] * TRANS, (w[1] - w[0]) * TRANS]; };
    var ft = function (el, from, to, at, ease) { if (!el || el.length === 0) return; to.duration = at[1]; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at[0]); };
    ps.forEach(function (a, k) {
      if (k >= n - 1) return;
      var b = ps[k + 1], va = $('.pw-vid', a), vb = $('.pw-vid', b), out = WHEN.textOut, o0 = moveAt(k) + out[0] * TRANS, od = (out[1] - out[0]) * TRANS;
      /* 1 · the words of this visa leave: the small lines at the top first, then the block at the foot */
      ft($$('.pw-meta, .pw-head', a), { opacity: 1, y: 0 }, { opacity: 0, y: -20 }, [o0, od * .72], 'power1.in');
      ft($('.pw-copy', a), { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: -9 }, [o0 + od * .16, od * .84], 'power1.in');
      /* 2 · the picture: one move through both cities. On a computer both travel the same way, at the same speed, and
         the new city is blended in while they travel fastest; on a phone the new city, as a still, is blended in with
         a small change of size */
      var mv = seg(k, WHEN.move), bl = seg(k, BLEND);
      if (phone) {
        ft(va, { scale: 1 }, { scale: 1.06 }, mv, 'sine.inOut');
        tl.fromTo(vb, { scale: 1.06 }, { scale: 1, duration: mv[1], ease: 'sine.inOut' }, mv[0]);
      } else {
        ft(va, { yPercent: 0, scale: 1 }, { yPercent: -9, scale: 1.2 }, mv, 'sine.inOut');
        tl.fromTo(vb, { yPercent: 9, scale: 1.2 }, { yPercent: 0, scale: 1, duration: mv[1], ease: 'sine.inOut' }, mv[0]);
        ft($('.pw-near', a), { yPercent: 0, opacity: .92 }, { yPercent: -80, opacity: 0 }, [mv[0], mv[1] * .6], 'power1.in');
      }
      tl.fromTo(vb, { opacity: 0 }, { opacity: 1, duration: bl[1], ease: 'sine.inOut' }, bl[0]);
      /* the shade that lies under the words lifts with them and comes back with the next ones, so the middle of the
         change is the picture itself and no plain colour is left where the words were */
      ft(va, { '--scr': 1 }, { '--scr': SHADE }, [o0, od * 1.2]);
      var ti0 = seg(k, WHEN.textIn);
      tl.fromTo(vb, { '--scr': SHADE }, { '--scr': 1, duration: ti0[1] + .06 * TRANS, ease: 'none' }, ti0[0] - .06 * TRANS);
      /* 3 · the number rolls over in its place: pathwaysMore adds that, once the digits are split
         4 · the words of the next visa arrive: --in runs from 0 to 1 and the styles place each line by it */
      var ti = seg(k, WHEN.textIn);
      tl.fromTo($$('.pw-copy, .pw-meta', b), { '--in': 0 }, { '--in': 1, duration: ti[1], ease: 'none' }, ti[0]);
      /* until they arrive, the two blocks of words are switched off as a whole (their links stay within reach of
         the keyboard). Safari left a faint trace of the lines otherwise, after scrolling back up */
      tl.fromTo($$('.pw-copy, .pw-meta', b), { opacity: 0 }, { opacity: 1, duration: ti[1] * .16, ease: 'none' }, ti[0]);
    });
    tl.to({}, { duration: D }, 0);
    if (jn) {
      /* going: the side text first, then the last word comes at the camera and the city film is pushed into, towards
         the harbour. Coming: the visa screen, its own film settling from close in. Only size and opacity change */
      var jf = $$('.pf3-film > *', pf), far = $('.pf4-far', pf), sp = $$('.pf4-space, .pf3-bar', pf), vid0 = $('.pw-vid', ps[0]);
      var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur * LEAD; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at * LEAD); };
      g.set(ps[0], { autoAlpha: 0 });
      g.set(jf, { transformOrigin: phone ? '50% 32%' : '17% 27%' });
      jt(sp, { autoAlpha: 1 }, { autoAlpha: 0 }, .02, .14);
      jt(far, { scale: 1, autoAlpha: 1 }, { scale: 3.6, autoAlpha: 0 }, .04, .36, 'power2.in');
      jt(jf, { scale: 1 }, { scale: 2.3 }, .04, .76, 'power1.in');
      jt(ps[0], { autoAlpha: 0 }, { autoAlpha: 1 }, .3, .45, 'power1.inOut');
      jt(stage, { '--jg': 0 }, { '--jg': 1 }, .75, .01);   // the stage's own ground, only once the first film covers it (see .pw-stage::before)
      jt(vid0, { scale: 1.32 }, { scale: 1 }, .3, .7, 'power3.out');
    }
    else rise(g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: stack, start: 'top bottom', end: function () { return 'top top+=' + rest(); }, scrub: .35, invalidateOnRefresh: true } }), ps[0], 0, 1);
    draw();
    var want0 = false;
    onStill(function () { if (want0) load(0); sync(); });
    T.pw = { trig: tl.scrollTrigger, ps: ps, n: n, pos: function () { return Math.max(0, pos); }, join: jn, jstate: function () { return jstate; },
      rj: rj, tail: 0, out: function (v) { if (v !== gone) { gone = v; sync(); } }, pace: pace,
      tl: tl, moveAt: moveAt, TRANS: TRANS, cont: true, when: PW_CHANGE,
      /* where the page is when visa k is still: the middle of its hold */
      at: function (k) { var t = tl.scrollTrigger; return Math.round(t.start + (t.end - t.start) * (holdAt(k) + HOLD / 2) / D); } };
    /* the keyboard reaches a link of a visa that is not the one on the stage: the page goes to that visa at once */
    stage.addEventListener('focusin', function (e) {
      var t = e.target, k = -1; ps.forEach(function (p, i) { if (p.contains(t)) k = i; });
      if (k < 0 || Math.abs(pos - k) < .02) return;
      try { if (!t.matches(':focus-visible')) return; } catch (err) {}
      var y = T.pw.at(k);
      if (T.lenis) T.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: 'instant' });
      stage.scrollTop = 0;
    });
    if (!jn) ST.create({ trigger: stack, start: 'top 58%', onEnter: function () { entered = true; sync(); }, onLeaveBack: function () { entered = false; sync(); } });
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; sync(); }, { rootMargin: '30% 0px' }).observe(stack);
    /* the first film is fetched ahead of time, so it is already running when its screen arrives:
       on a computer shortly after the page has loaded, on a phone once the stage is two screens away */
    if (small) {
      var near0 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near0.disconnect(); want0 = true; load(0); } }, { rootMargin: '220% 0px' });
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
          var rl = document.createElement('span'); rl.className = 'pwx-r'; rl.textContent = ch;   // the part the roll moves
          o.className = 'pwx-d'; s.appendChild(rl); s.style.setProperty('--i', i); o.appendChild(s); el.appendChild(o);
        });
      });
      /* each figure rises into place already showing its true value: nothing counts up */
      $$('.pw-copy dd', p).forEach(function (dd, i) {
        var s = document.createElement('span'); s.className = 'pwx-v'; s.style.setProperty('--i', i);
        while (dd.firstChild) s.appendChild(dd.firstChild); dd.appendChild(s);
      });
    });

    /* the number rolls over in its place as one visa changes into the next. A digit that changes leaves upwards inside
       its own window and the new one comes up from below, first as an outline, then filled white. A digit that stays
       (the 1 of 189 and 190) does not roll: it moves the hair's breadth to where the new number has it, and the new
       number's own digit takes over there */
    if (P.cont && P.tl) (function () {
      var tl = P.tl, W = P.when.number, TR = P.TRANS, span = W[1] - W[0], small = mq('(max-width: 860px)');
      var digs = ps.map(function (p) { return { fill: $$('.pw-n:not(.pw-no) .pwx-d', p), line: $$('.pw-no .pwx-d', p), txt: ((p.querySelector('.pw-no') || {}).textContent || '') }; });
      var inner = function (d) { return d ? d.querySelector('.pwx-r') : null; };
      var ft = function (el, from, to, at, dur, ease, first) { el = [].concat(el).filter(Boolean); if (!el.length) return; to.duration = dur * TR; to.ease = ease || 'none'; to.immediateRender = !!first; tl.fromTo(el, from, to, at); };
      for (var k = 0; k < n - 1; k++) (function (A, B, t0) {
        var len = A.txt.length, even = len === B.txt.length;
        /* on a phone each number sits just above its own words, and the words are not equally tall for every visa:
           the two numbers travel that small difference together while they roll, so they stay one number */
        if (small && A.line[0] && B.line[0]) {
          var na = A.line[0].parentNode, nb = B.line[0].parentNode, dy = function () { return nb.offsetTop - na.offsetTop; };
          ft([na, A.fill[0] && A.fill[0].parentNode], { y: 0 }, { y: dy }, t0 + W[0] * TR, span, 'sine.inOut');
          ft([nb, B.fill[0] && B.fill[0].parentNode], { y: function () { return -dy(); } }, { y: 0 }, t0 + W[0] * TR, span, 'sine.inOut');
        }
        for (var c = 0; c < Math.max(len, B.txt.length); c++) (function (c) {
          var lag = c * span * .07, at = function (f) { return t0 + (W[0] + span * f + lag) * TR; };
          var aOut = [inner(A.fill[c]), inner(A.line[c])], bLine = inner(B.line[c]), bFill = inner(B.fill[c]);
          if (even && A.txt.charAt(c) === B.txt.charAt(c)) {
            var dx = function () { var a = A.line[c], b = B.line[c]; return a && b ? (a.parentNode.offsetWidth - a.offsetLeft) - (b.parentNode.offsetWidth - b.offsetLeft) : 0; };
            var end = t0 + W[1] * TR - .002;
            ft([A.fill[c], A.line[c]], { x: 0 }, { x: dx }, t0 + W[0] * TR, span, 'sine.inOut');
            ft([A.fill[c], A.line[c]], { autoAlpha: 1 }, { autoAlpha: 0 }, end, .002 / TR);
            ft([bLine, bFill], { autoAlpha: 0 }, { autoAlpha: 1 }, end, .002 / TR, 'none', true);
            return;
          }
          ft(aOut, { yPercent: 0 }, { yPercent: -135 }, at(0), span * .5, 'power2.in');
          ft(bLine, { yPercent: 135 }, { yPercent: 0 }, at(.26), span * .5, 'power2.out', true);
          ft(bFill, { yPercent: 135 }, { yPercent: 0 }, at(.44), span * .42, 'power2.out', true);
        })(c);
      })(digs[k], digs[k + 1], P.moveAt(k));
    })();

    /* the dark sheet with the number cut out of it. It is a child of the number itself, so it follows every move the
       number makes. Each digit is placed where the real digit sits, measured from the page */
    var NS = 'http://www.w3.org/2000/svg';
    function veils() {
      /* phones: how tall each panel's words are, so the number and the shading sit just above them (scenes.css) */
      ps.forEach(function (p) { var c = p.querySelector('.pw-copy'); if (c && c.offsetHeight) p.style.setProperty('--ch', c.offsetHeight + 'px'); });
      ps.forEach(function (p, k) {
        var no = p.querySelector('.pw-no'), art = p.querySelector('.pw-art'); if (!no || !art) return;
        var old = no.querySelector('.pwx-veil'); if (old) no.removeChild(old);
        if (P.cont && k > 0) return;   // the dark sheet belongs to the first visa's arrival; the others roll in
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
        if (touchy) return;   // phones: see ready() below
        if (p.classList.contains('pwx-near') !== near) p.classList.toggle('pwx-near', near);
      });
    }
    /* phones: a dark sheet is a large drawing, and drawing one in the middle of a slide costs frames. The sheets of the
       panel in view and its neighbours are made ready while the page rests; a panel reached in one long flick simply
       arrives without its sheet */
    var touchy = mq('(max-width: 860px)'), tReady = 0;
    function ready() {
      var r = stack.getBoundingClientRect(), h = window.innerHeight, close = r.top < h * 2.5 && r.bottom > -h, pos = P.pos();
      ps.forEach(function (p, i) {
        var near = close && Math.abs(pos - i) < 1.6;
        if (p.classList.contains('pwx-near') !== near) p.classList.toggle('pwx-near', near);
      });
    }
    if (touchy) { window.addEventListener('scroll', function () { clearTimeout(tReady); tReady = setTimeout(ready, 180); }, { passive: true }); setTimeout(ready, 400); }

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
    var tR = 0, vW = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === vW) return;     // a phone's address bar sliding away changes only the height: nothing to re-make
      clearTimeout(tR); tR = setTimeout(function () { vW = window.innerWidth; split(); veils(); }, 200);
    });

    /* 3 · the hour in each city, now */
    var ZONE = { 'New South Wales': 'Australia/Sydney', 'Victoria': 'Australia/Melbourne', 'Western Australia': 'Australia/Perth', 'Queensland': 'Australia/Brisbane' };
    var meta = ps.map(function (p) {
      var loc = (p.querySelector('.pw-loc') || {}).textContent || '', parts = loc.split(','), city = parts[0].replace(/ River$/, '').trim(), zone = ZONE[(parts[1] || '').trim()];
      var num = (p.querySelector('.pw-n') || {}).textContent || '', fmt = null, el = null;
      try { if (zone) fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: zone }); } catch (e) {}
      if (fmt) {
        el = document.createElement('p'); el.className = 'pwx-time'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = 'Now in ' + city + '<b></b>'; (p.querySelector('.pw-meta') || p.querySelector('.pw-in')).appendChild(el);
      }
      return { city: city, num: num, fmt: fmt, out: el && el.lastChild };
    });
    function clock() { var now = new Date(); meta.forEach(function (m) { if (m.out) m.out.textContent = m.fmt.format(now); }); }
    clock();

    /* an address that ends in #pathways: the browser lands where the zoom into the visas begins, so it is taken on
       to the first visa at rest */
    if (location.hash === '#pathways' && P.at) {
      var landPw = function () { setTimeout(function () {
        var y = P.at(0); if (Math.abs(window.pageYOffset - P.trig.start) > window.innerHeight * 1.2) return;
        if (T.lenis) T.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: 'instant' });
      }, 350); };
      if (document.readyState === 'complete') landPw(); else window.addEventListener('load', landPw);
    }

    /* 4 · arrow keys and a sideways swipe also move between the visas */
    function go(k) {
      k = Math.max(0, Math.min(n - 1, k));
      var tr = P.trig, y = P.at ? P.at(k) : Math.round(tr.start + (tr.end - tr.start) * k / (n - 1));
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.15 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }
    var seen = false, open0 = false;
    ST.create({ trigger: stack, start: 'top 58%', onEnter: function () { seen = true; }, onLeaveBack: function () { seen = false; } });
    if (P.join) { open0 = P.jstate() >= 3; window.addEventListener('truvia:join', function (e) { var o = e.detail >= 3; if (o !== open0) { open0 = o; state(); } }); }
    else ST.create({ trigger: stack, start: 'top 24%', onEnter: function () { open0 = true; state(); }, onLeaveBack: function () { open0 = false; state(); } });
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
    var mx = 0, my = 0, sx = 0, sy = 0, allNums = $$('.pw-n', sec);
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
        g.set(P.cont ? allNums : nums[cur], { x: sx * 26, y: sy * 14 });
        g.set(copies[cur], { x: sx * 7, y: sy * 4 });
      }
    });
  }

  /* ── 4c · sample: from the last visa screen into the professions section. The words leave, the film is pushed into,
     and the big white number comes at the camera until its white is all there is; the professions section, already in
     its place, comes up out of that white. Only size and opacity change. The section itself is not touched: its own
     arrival (the objects gliding in) starts when it first shows, as it always did ── */
  function railJoin() {
    var P = T.pw, J = P && P.rj; if (!J || !on) return;
    var last = P.ps[P.n - 1], num = $('.pw-n:not(.pw-no)', last), line = $('.pw-no', last), vid = $('.pw-vid', last);
    if (!num || !vid) return;
    var rest = function () { return mq('(max-width: 860px)') ? 0 : NAV; };
    /* the film gets a holder of its own to be pushed into, so this move never meets the one that brought the panel in */
    var zoom = document.createElement('div'); zoom.className = 'pwj-zoom';
    while (vid.firstChild) zoom.appendChild(vid.firstChild); vid.appendChild(zoom);
    /* the number grows from a point inside the upright of its first digit, so the white spreads from there in every
       direction. RUN is where that solid stroke lies across each Anton digit, as a share of the digit's width */
    var RUN = { 0: [.04, .415], 1: [.348, .923], 2: [.385, .799], 3: [.536, .931], 4: [.526, .89], 5: [.587, .961], 6: [.051, .465], 7: [.293, .688], 8: [.051, .425], 9: [.152, .982] };
    var S = 40;
    var place = function () {
      var d = $('.pwx-d', num), fs = parseFloat(getComputedStyle(num).fontSize) || 200, ch = num.textContent.charAt(0), run = RUN[ch] || [.3, .7];
      var dw = d ? d.offsetWidth : fs * .4, dl = d ? d.offsetLeft : 0, art = num.offsetParent; if (!art) return;
      var ox = dl + dw * (run[0] + run[1]) / 2, oy = num.offsetHeight * .5, hw = dw * (run[1] - run[0]) / 2, hh = fs * (ch === '1' ? .3 : .11);
      var px = num.offsetLeft + ox, py = num.offsetTop + oy, W = art.offsetWidth, H = art.offsetHeight;
      g.set(num, { transformOrigin: ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px' });
      g.set(zoom, { transformOrigin: (px / W * 100).toFixed(1) + '% ' + ((py - vid.offsetTop) / (vid.offsetHeight || H) * 100).toFixed(1) + '%' });
      S = Math.ceil(Math.max(Math.max(px, W - px) / hw, Math.max(py + rest(), H - py) / hh) * 1.12);
    };
    place(); ST.addEventListener('refreshInit', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    var words = $$('.pw-copy, .pw-i, .pw-loc, .pwx-time', last), lent = words.concat(line ? [line] : []), state = -1, clean = true;
    g.set(J.inner, { autoAlpha: 0 });
    var step = function (p) {
      var s = p > .97 ? 2 : p > .54 ? 1 : 0; if (s === state) return; state = s;
      J.inner.classList.toggle('is-off', s < 1);     // until then the section is kept out of sight of its own arrival
      last.classList.toggle('pwj-gone', s > 1);      // the section covers everything: the film stops, the number is put away
      P.out(s > 1);
    };
    /* back at the visa screen: its words go back to their own styles, so their own entrance still plays next time */
    var sv = 1;
    var tidy = function () {
      var p = tl.progress(), v = p <= .04 ? 1 : p >= .34 ? .28 : Math.round((1 - .72 * (p - .04) / .3) * 50) / 50;
      if (v !== sv) { sv = v; if (v === 1) vid.style.removeProperty('--scr'); else vid.style.setProperty('--scr', v); }
      if (p < .001) { if (!clean) { clean = true; g.set(lent, { clearProps: 'opacity,visibility' }); } } else clean = false;
      step(p);
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: tidy, scrollTrigger: {
      trigger: J.box, start: function () { return 'top top+=' + rest(); }, end: function () { return '+=' + last.offsetHeight; },
      scrub: .35, invalidateOnRefresh: true,
      onRefresh: function (self) { P.tail = self.end - self.start; tidy(); }
    } });
    var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    jt(words, { autoAlpha: 1 }, { autoAlpha: 0 }, .02, .13);
    jt(line, { autoAlpha: 1 }, { autoAlpha: 0 }, .02, .1);
    vid.classList.add('pwj-v');                    // the shade that sat under the words lifts with them, so no plain colour is left behind
    jt(zoom, { scale: 1 }, { scale: 1.5 }, .04, .78, 'power1.in');
    jt(num, { scale: 1 }, { scale: function () { return S; } }, .08, .58, 'power3.in');
    jt(J.inner, { autoAlpha: 0 }, { autoAlpha: 1 }, .6, .26, 'power1.inOut');   // it comes only once the white has all but filled the screen
    tl.to({}, { duration: 1 }, 0);
    P.tail = tl.scrollTrigger.end - tl.scrollTrigger.start;
  }

  /* ── 4d · sample: from the professions section into "how it works". The section does not slide up over the
     professions any more. The heading and the objects leave, the camera goes into the giant blue word until its blue
     is all there is, and "how it works", already in its place, comes up out of that blue. The professions section
     keeps its layout and its behaviour: only sizes and opacity are set while the zoom runs, and cleared after ── */
  function howJoin() {
    var P = T.pw, J = P && P.rj, hw = $('#how'); if (!J || !hw || !on) return;
    var hwBox = hw.parentNode.classList.contains('jn') ? hw.parentNode : null;
    var nx = J.box.nextElementSibling;
    while (nx && nx !== hwBox && !nx.classList.contains('jn')) nx = nx.nextElementSibling;   // the profession view lies between them, outside the page's flow
    if (!hwBox || nx !== hwBox) return;
    var rk = J.rk, inner = J.inner, wordEl = $('.rk-word', rk), stage = $('.rk-stage', rk), track = $('.rk-track', rk),
        pinEl = $('.hw-pin', hw), air = $('.hw-air', hw), last = P.ps[P.n - 1];
    if (!wordEl || !stage) return;
    var hin = document.createElement('div'); hin.className = 'hwj-i is-off'; hwBox.insertBefore(hin, hw); hin.appendChild(hw);
    var flood = document.createElement('i'); flood.className = 'rkj-f'; flood.setAttribute('aria-hidden', 'true'); inner.appendChild(flood);
    J.box.classList.add('rkj2'); hwBox.classList.add('hwj');
    var phone = function () { return mq('(max-width: 860px)'); };
    var rrest = function () { return phone() ? 0 : NAV; };
    /* where "how it works" rests: under the menu, or as its own script places it on a phone */
    var hrest = function () {
      if (!phone()) return NAV;
      if (!pinEl || !hw.classList.contains('is-held')) return 0;
      var bar = document.getElementById('mbar');
      return Math.round(Math.min(NAV, window.innerHeight - (bar ? bar.offsetHeight : 0) - pinEl.offsetHeight));
    };
    var vars = function () {
      var L = last.offsetHeight + 'px', h = hrest();
      J.box.style.setProperty('--lead2', L); hwBox.style.setProperty('--lead2', L);
      J.box.style.setProperty('--hoff', (h - rrest()) + 'px'); hwBox.style.setProperty('--hrest', h + 'px');
      tall();
    };
    /* the professions section changes height with the profession shown; what follows must not move with it */
    var tall = function () { J.box.style.setProperty('--rjh', rk.offsetHeight + 'px'); };
    vars(); ST.addEventListener('refreshInit', vars);
    if (window.ResizeObserver) new ResizeObserver(tall).observe(rk);
    /* the word grows from a point inside the thickest upright of one of its letters, so its blue spreads from there
       in every direction. Each letter is drawn once, off the page, to find where its solid strokes lie */
    var cv = document.createElement('canvas'), cx = null, glyph = {}, CW = 340, F = 200, X0 = 40, YB = 255;
    var stem = function (ch) {
      if (ch in glyph) return glyph[ch];
      var out = glyph[ch] = [];
      try {
        if (!cx) { cv.width = cv.height = CW; cx = cv.getContext('2d', { willReadFrequently: true }); }
        cx.clearRect(0, 0, CW, CW); cx.font = '400 ' + F + 'px Anton'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#000'; cx.fillText(ch, X0, YB);
        var mH = cx.measureText('H'), cap = mH.actualBoundingBoxAscent || F * .73, A = mH.fontBoundingBoxAscent, D = mH.fontBoundingBoxDescent,
            mid = YB - (A && D ? (A - D) / 2 : F * .424), d = cx.getImageData(0, 0, CW, CW).data,
            a = function (x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= CW || y >= CW ? 0 : d[(y * CW + x) * 4 + 3]; };
        [.5, .3, .7].forEach(function (f) {
          var y = Math.round(YB - cap * f), x = 0;
          while (x < CW) {
            if (a(x, y) > 200) {
              var s = x; while (x < CW && a(x, y) > 200) x++;
              var c = (s + x - 1) / 2, up = y, dn = y; while (a(c, up - 1) > 200) up--; while (a(c, dn + 1) > 200) dn++;
              var cy = (up + dn) / 2, w = (x - s) / 2 * .88, h = (dn - up) / 2 * .92, q = 0,
                  solid = function () {   // every point of the box lies in ink, not only its middle
                    for (var u = -1; u <= 1; u += .25) for (var v = -1; v <= 1; v += .125) if (a(c + u * w, cy + v * h) <= 200) return false;
                    return true;
                  };
              while (q++ < 14 && h > 2 && !solid()) h *= .86;
              if (w > 2 && h > 2 && solid()) out.push({ x: (c - X0) / F, y: (cy - mid) / F, w: w / F, h: h / F });
            } else x++;
          }
        });
      } catch (e) {}
      return out;
    };
    var S = 60, cur = null;
    var place = function (l) {
      var vw = window.innerWidth, vh = window.innerHeight, best = null, mid = null;
      if (cur && cur !== l) { cur.style.scale = ''; cur.style.transformOrigin = ''; }
      cur = l || null;
      if (l) {
        l.style.scale = '';
        var fs = parseFloat(getComputedStyle(l).fontSize) || 200;
        $$('.c i', l).forEach(function (el) {
          var b = el.getBoundingClientRect(); if (!b.width) return;
          stem((el.textContent || '').toUpperCase()).forEach(function (c) {
            var x = b.left + c.x * fs, y = b.top + b.height / 2 + c.y * fs, w = c.w * fs, h = c.h * fs;
            if (x < 4 || x > vw - 4 || y < 4 || y > vh - 4 || w < 1.5 || h < 1.5) return;
            var s = Math.max(Math.max(x, vw - x) / w, Math.max(y, vh - y) / h);
            if (!best || s < best.s) best = { s: s, x: x, y: y };
            if (Math.abs(x - vw / 2) < vw * .2 && (!mid || s < mid.s)) mid = { s: s, x: x, y: y };   // the camera goes in near the middle of the screen when it can
          });
        });
      }
      best = mid || best;
      if (!best) best = { s: 70, x: vw / 2, y: wordEl.getBoundingClientRect().top };
      S = Math.min(170, Math.ceil(best.s * 1.15));
      if (l) { var lb = l.getBoundingClientRect(); l.style.transformOrigin = (best.x - lb.left).toFixed(1) + 'px ' + (best.y - lb.top - lb.height / 2).toFixed(1) + 'px'; }
    };
    ST.addEventListener('refreshInit', function () { placed = false; });
    var outs = $$('.rk-head, .rk-end, .rk-foot', rk).concat(track ? [track] : []), clean = true, placed = false, sc = 1, ts = 1, fo = 0, st = -1;
    g.set(hin, { autoAlpha: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .001) {
        if (!clean) {   // back on the professions section: everything this zoom set is taken off again
          clean = true; placed = false; sc = ts = 1; g.set(outs, { clearProps: 'opacity,visibility' });
          if (cur) { cur.style.scale = ''; cur.style.transformOrigin = ''; cur = null; }
          if (track) track.style.scale = ''; rk.classList.remove('rkj-zoom');
        }
      } else {
        if (clean) { clean = false; rk.classList.add('rkj-zoom'); }
        var t = Math.max(0, Math.min(1, (p - .08) / .44));
        var l = wordEl.lastElementChild;
        if (!placed || l !== cur) { place(l); placed = true; sc = 1; }      // the letters are measured at their own size
        var v = 1 + (S - 1) * t * t * t;
        if (v !== sc) { sc = v; if (cur) cur.style.scale = v === 1 ? '' : v.toFixed(4); }
        var u = Math.max(0, Math.min(1, (p - .02) / .16)), w = 1 + .2 * u * u;   // the objects come towards the camera as they go
        if (track && w !== ts) { ts = w; track.style.scale = w === 1 ? '' : w.toFixed(4); }
      }
      var f = Math.round(Math.max(0, Math.min(1, (p - .52) / .1)) * 50) / 50;
      if (f !== fo) { fo = f; flood.style.opacity = f; }
      var s = p > .97 ? 2 : p > .52 ? 1 : 0;
      if (s !== st) { st = s; hin.classList.toggle('is-off', s < 1); inner.classList.toggle('rkj-gone', s > 1); }
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: hwBox, start: function () { return 'top ' + hrest() + 'px'; }, end: function () { return '+=' + last.offsetHeight; },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { P.tail2 = self.end - self.start; draw(); }
    } });
    var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    jt(outs, { autoAlpha: 1 }, { autoAlpha: 0 }, .02, .16);
    jt(hin, { autoAlpha: 0 }, { autoAlpha: 1 }, .6, .28, 'power1.inOut');
    jt(air, { scale: 1.16 }, { scale: 1 }, .6, .4, 'power3.out');     // its sky settles back as it arrives: the end of the same push
    tl.to({}, { duration: 1 }, 0);
    P.tail2 = tl.scrollTrigger.end - tl.scrollTrigger.start;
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
      /* where the scene rests: just under the menu, or higher when it is taller than the room under the menu */
      var rest = function () { return Math.min(NAV, room() - pinEl.offsetHeight); };
      if (window.CSS && CSS.supports && CSS.supports('overflow', 'clip')) {
        /* held by the browser itself, like the opening scene: it sticks inside a holder taller than it by the length
           of the hold. A scene held by a script arrives a frame late on a phone, which showed as a jolt */
        var box = document.createElement('div'); box.className = 'hw-hold';
        pinEl.parentNode.insertBefore(box, pinEl); box.appendChild(pinEl); r.classList.add('is-stick');
        var place = function () { pinEl.style.top = rest() + 'px'; };
        place(); ST.addEventListener('refreshInit', place);
        ST.create({ trigger: box, start: function () { return 'top ' + rest() + 'px'; },
          end: function () { return '+=' + Math.max(1, box.offsetHeight - pinEl.offsetHeight); }, scrub: .5, animation: tl, invalidateOnRefresh: true });
        return function () {
          ST.removeEventListener('refreshInit', layout); ST.removeEventListener('refreshInit', place); onStep = null;
          box.parentNode.insertBefore(pinEl, box); box.parentNode.removeChild(box); pinEl.style.top = '';
          r.classList.remove('is-held', 'is-tight', 'is-stick'); list.scrollLeft = 0;
        };
      }
      /* older phones: held by the script, with its lower edge on the foot of the screen */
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

  /* ── 5b · sample: from "how it works" into the reviews. The reviews do not slide up over the scene any more.
     The scene stays on its last stage for one more screen: its words leave, the picture is pushed into, and the
     stage number, now solid, grows from inside its first digit until its colour is all there is. The reviews,
     already in place over it, come up out of that colour. "How it works" itself is unchanged ── */
  function revJoin() {
    var P = T.pw, hw = $('#how'), rv = $('#testi-section'); if (!P || !hw || !rv || !on) return;
    var hin = hw.parentNode, hwBox = hin.parentNode, rvBox = rv.parentNode;
    if (!hin.classList.contains('hwj-i') || !rvBox.classList.contains('jn')) return;
    var nx = hwBox.nextElementSibling;
    while (nx && nx !== rvBox && !nx.classList.contains('jn')) nx = nx.nextElementSibling;
    if (nx !== rvBox) return;
    var pinEl = $('.hw-pin', hw), air = $('.hw-air', hw), big = $('.hw-big', hw), grid = $('.hw-grid', hw), near = $('.hw-near', hw),
        head = $('.rv-head', rv), last = P.ps[P.n - 1];
    if (!pinEl || !big || !grid) return;
    var bs = $$('b', big), txt = bs.length ? (bs[bs.length - 1].textContent || '').replace(/\s+/g, '') : '';
    if (!/^[0-9]{1,3}$/.test(txt)) return;
    /* the last stage number again, solid, exactly over the outlined one: this is the one that grows */
    var solid = document.createElement('div'); solid.className = 'hw-big hwj-n'; solid.setAttribute('aria-hidden', 'true');
    var num = document.createElement('b');
    txt.split('').forEach(function (c) { var d = document.createElement('span'); d.textContent = c; num.appendChild(d); });
    solid.appendChild(num); big.parentNode.insertBefore(solid, big.nextSibling);
    var rin = document.createElement('div'); rin.className = 'rvj-i is-off'; rvBox.insertBefore(rin, rv); rin.appendChild(rv);
    hwBox.classList.add('hwj3'); rvBox.classList.add('rvj');
    /* sample "one Sydney": the reviews stand on the same picture as the scene before them, so the background never
       changes between the two. The picture is laid exactly where the scene's own picture is, measured while the
       join plays; after it, the picture stays put and only the reviews move over it */
    var one = true, LK = .62, src = $('.hw-air img', hw), stg = $('.rv-stage', rv), bk = null, bair = null, bimg = null, b2 = null, b2i = null, spare = 0, dv = -1,
        c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    if (one && air && src && stg) {
      rvBox.classList.add('rvs');
      bk = document.createElement('div'); bk.className = 'rvs-bk'; bk.setAttribute('aria-hidden', 'true');
      var pic = document.createElement('div'); pic.className = 'rvs-pic';
      bair = document.createElement('div'); bair.className = 'rvs-air';
      bimg = document.createElement('img'); bimg.alt = ''; bimg.decoding = 'async';
      bair.appendChild(bimg); pic.appendChild(bair); bk.appendChild(pic); rin.insertBefore(bk, rin.firstChild);
      /* version B, the one the owner chose (2 Jan 2027): the same hand-over, but the picture behind changes too. The reviews' own
         picture, Sydney at dusk, comes through the day picture while the words change places */
      if (!/[?&]bg=1(&|$)/.test(location.search)) {   // version A (the day picture stays) is kept for comparison under bg=1
        b2 = document.createElement('div'); b2.className = 'rvs-b2';
        b2i = document.createElement('img'); b2i.alt = ''; b2i.decoding = 'async'; b2i.src = mq('(max-width: 860px)') ? 'uploads/scenes/rv-dusk-p1100.jpg' : 'uploads/scenes/rv-dusk-2400.jpg';   // the same photograph as the band behind the cards, from its full-size original
        b2.appendChild(b2i); pic.appendChild(b2); rvBox.classList.add('rvs2');
      }
    } else one = false;
    var same = function () {
      var u = src.currentSrc || src.src;
      if (u && bimg.getAttribute('src') !== u) bimg.setAttribute('src', u);
    };
    var match = function () {
      same();
      var a = air.getBoundingClientRect(), i = src.getBoundingClientRect(), f = function (v) { return (Math.round(v * 10) / 10) + 'px'; };
      if (!a.width || !i.width) return;
      bair.style.left = f(a.left); bair.style.top = f(a.top); bair.style.right = 'auto'; bair.style.bottom = 'auto'; bair.style.width = f(a.width); bair.style.height = f(a.height);
      bimg.style.left = f(i.left - a.left); bimg.style.top = f(i.top - a.top); bimg.style.width = f(i.width); bimg.style.height = f(i.height);
      spare = Math.max(0, Math.min(i.right - a.right - 2, i.width * .09));
    };
    if (one) {
      same(); src.addEventListener('load', same);
      var lw = window.innerWidth;
      window.addEventListener('resize', function () {
        if (window.innerWidth === lw) return; lw = window.innerWidth;   // a new width: back to the plain fit until the join is passed again
        bair.style.cssText = ''; bimg.style.cssText = ''; spare = 0; dv = -1;
      });
    }
    var phone = function () { return mq('(max-width: 860px)'); };
    /* where the scene's own hold leaves it: its top edge on the screen, and from that the section's */
    var pr = NAV, RUN = { 0: [.04, .415], 1: [.348, .923], 2: [.385, .799], 3: [.536, .931], 4: [.526, .89], 5: [.587, .961], 6: [.051, .465], 7: [.293, .688], 8: [.051, .425], 9: [.152, .982] }, S = 40;
    var vars = function () {
      var L = last.offsetHeight || window.innerHeight, a = pinEl.parentNode, hh = hw.offsetHeight, hend,
          tied = a && a !== hw && (a.classList.contains('pin-spacer') || a.classList.contains('hw-hold'));
      if (one) L = Math.round(L * LK);
      if (!phone()) pr = NAV;
      else { var t = parseFloat(pinEl.style.top); pr = tied && isFinite(t) ? Math.round(t) : 0; }
      if (tied) hend = Math.round(pr + pinEl.offsetHeight - (a.getBoundingClientRect().bottom - hw.getBoundingClientRect().top));
      else hend = Math.round(Math.min(pr, window.innerHeight - hh));
      hwBox.style.setProperty('--lead3', L + 'px'); rvBox.style.setProperty('--lead3', L + 'px');
      hwBox.style.setProperty('--hend', hend + 'px'); rvBox.style.setProperty('--hbot', (hend + hh) + 'px');
      /* the number grows from a point inside the upright of its first digit, so its colour spreads from there in
         every direction; the picture is pushed into at the same point */
      var d = num.firstChild, fs = parseFloat(getComputedStyle(solid).fontSize) || 200, ch = txt.charAt(0), run = RUN[ch] || [.3, .7],
          dw = d.offsetWidth || fs * .45, ox = d.offsetLeft + dw * (run[0] + run[1]) / 2, oy = fs * .45,
          hw2 = dw * (run[1] - run[0]) / 2, hv = fs * (ch === '1' ? .3 : .11),
          px = solid.offsetLeft + num.offsetLeft + ox, py = pr + solid.offsetTop + num.offsetTop + oy,
          W = window.innerWidth, H = Math.max(window.innerHeight, L);
      g.set(num, { transformOrigin: ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px' });
      if (air && air.offsetWidth && air.offsetHeight) air.style.transformOrigin = ((px - air.offsetLeft) / air.offsetWidth * 100).toFixed(1) + '% ' + ((py - pr - air.offsetTop) / air.offsetHeight * 100).toFixed(1) + '%';
      S = Math.ceil(Math.max(Math.max(px, W - px) / hw2, Math.max(py, H - py) / hv) * 1.14);
    };
    vars(); ST.addEventListener('refreshInit', vars);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(vars);
    var outs = [grid, big].concat(near ? [near] : []), clean = true, st = -1, as = 1, range = [0, 0];
    g.set(rin, { autoAlpha: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .001) { if (!clean) { clean = true; g.set(outs, { clearProps: 'opacity,visibility' }); } } else clean = false;
      if (one) {
        var s1 = p > .97 ? 2 : p > .14 ? 1 : 0;
        if (s1 !== st) { st = s1; rin.classList.toggle('is-off', s1 < 1); hin.classList.toggle('hwj-gone', s1 > 1); }
        if (p > .001 && p < .7) match();
        return;
      }
      var t = Math.max(0, Math.min(1, (p - .04) / .6)), v = Math.round((1 + .4 * t * t) * 1000) / 1000;
      if (air && v !== as) { as = v; air.style.scale = v === 1 ? '' : v; }
      var s = p > .97 ? 2 : p > .56 ? 1 : 0;
      if (s !== st) {
        st = s;
        rin.classList.toggle('is-off', s < 1);       // until then the reviews are kept out of sight of their own arrival
        hin.classList.toggle('hwj-gone', s > 1);     // the reviews cover everything: the scene under them is put away
      }
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: rvBox, start: 'top top', end: function () { return '+=' + Math.round((last.offsetHeight || window.innerHeight) * (one ? LK : 1)); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; draw(); }
    } });
    var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    if (one) {
      /* nothing is pushed into and nothing grows: the scene's words go up and out, the reviews come up into their place */
      jt(grid, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -70 }, .02, .24, 'power1.in');
      jt(near, { autoAlpha: .95 }, { autoAlpha: 0 }, .02, .16);
      jt(big, { autoAlpha: 1 }, { autoAlpha: 0 }, .04, .2);
      jt(rin, { autoAlpha: 0 }, { autoAlpha: 1 }, .17, .3, 'power1.inOut');
      jt(head, { y: 80 }, { y: 0 }, .17, .6, 'power3.out');
      jt(stg, { y: 150 }, { y: 0 }, .19, .7, 'power3.out');
      if (b2) {
        jt(b2, { opacity: 0 }, { opacity: 1 }, .08, .5, 'power1.inOut');
        jt(b2i, { scale: 1.08 }, { scale: 1 }, .08, .9, 'power2.out');   // it settles back as it comes, so it arrives rather than appears
      }
    } else {
    jt(grid, { autoAlpha: 1 }, { autoAlpha: 0 }, .01, .1);                  // the words leave first, so the number never lies over them
    jt(near, { autoAlpha: .95 }, { autoAlpha: 0 }, .01, .08);
    jt(big, { autoAlpha: 1 }, { autoAlpha: 0 }, .09, .05);
    jt(solid, { autoAlpha: 0 }, { autoAlpha: 1 }, .07, .06);
    jt(num, { scale: 1 }, { scale: function () { return S; } }, .12, .47, 'power3.in');
    jt(rin, { autoAlpha: 0 }, { autoAlpha: 1 }, .6, .26, 'power1.inOut');   // they come only once the colour has all but filled the screen
    jt(head, { scale: 1.05 }, { scale: 1 }, .6, .4, 'power3.out');           // and settle back as they arrive: the end of the same push
    }
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
    if (one) ST.create({ trigger: rvBox, start: 'top top', end: 'bottom top', onUpdate: function (self) {
      var e = tl.scrollTrigger.end, d = Math.round(c01((self.scroll() - e) / Math.max(1, self.end - e)) * spare * 10) / 10;
      if (d !== dv) { dv = d; bimg.style.transform = d ? 'translate3d(' + (-d) + 'px,0,0)' : ''; if (b2i) b2i.style.translate = d ? (-Math.min(d, 36)) + 'px 0' : ''; }
    } });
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

  /* ── 6b · sample: from the reviews into "life in Australia". The scene does not slide up over the reviews any
     more. The reviews stay on their last screen for one more screen: the cards and the words leave, and the camera
     goes into the band of Sydney at dusk behind them until that picture is all there is. The Sydney scene, already
     in place over it, comes up out of the picture. Both sections are otherwise unchanged ── */
  function lifeJoin() {
    var P = T.pw, rv = $('#testi-section'), lf = $('#life'); if (!P || !rv || !lf || !on) return;
    var rin = rv.parentNode, rvBox = rin.parentNode;
    if (!rin.classList.contains('rvj-i') || !rvBox.classList.contains('rvj') || rvBox.nextElementSibling !== lf) return;
    var stage = $('.rv-stage', rv), bg = $('.rv-bg', rv), ring = $('.rv-ring', rv), line = $('.rv-line', rv),
        lst = $('.lf-stage', lf), last = P.ps[P.n - 1];
    if (!stage || !bg || !ring || !lst) return;
    var deep = $$('.lf-phs, .lf-cv', lf);   // the film and the sheet over it: what settles back as the scene arrives, inside the stage's own edges
    var box = document.createElement('div'); box.className = 'lfj'; box.style.zIndex = lf.style.zIndex || '';
    var lin = document.createElement('div'); lin.className = 'lfj-i is-off';
    var veil = document.createElement('i'); veil.className = 'lfj-f'; veil.setAttribute('aria-hidden', 'true');
    lf.parentNode.insertBefore(box, lf); box.appendChild(veil); box.appendChild(lin); lin.appendChild(lf);
    rvBox.classList.add('rvj2');
    /* sample: the camera does not go in here. It travels sideways: the reviews leave to the left, their cards a little
       faster than the wall behind them, and the navy sheet of the next scene comes in beside them from the right */
    var pan = true, pv = -1; box.classList.add('lfp');
    var placed = false;
    var vars = function () {
      var L = (last.offsetHeight || window.innerHeight) + 'px', t = parseFloat(getComputedStyle(lst).top);
      rvBox.style.setProperty('--lead4', L); box.style.setProperty('--lead4', L);
      box.style.setProperty('--rvh', rv.offsetHeight + 'px');
      box.style.setProperty('--lpad', (isFinite(t) ? Math.round(t) : NAV) + 'px');
      placed = false;
    };
    vars(); ST.addEventListener('refreshInit', vars);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(vars);
    if (window.ResizeObserver) new ResizeObserver(function () { box.style.setProperty('--rvh', rv.offsetHeight + 'px'); }).observe(rv);
    /* how far the band must grow to be the whole screen, from the point that brings its upper and lower edges to the
       edges of the screen together. Measured where the reviews are held, at their own size */
    var S = 2, parts = $$('.rv-head, .rv-cta', rv).concat([stage]);   // the whole screen of reviews moves as one: a camera going in
    var place = function () {
      parts.forEach(function (el) { el.style.scale = ''; });
      var b = bg.getBoundingClientRect(), H = window.innerHeight, W = window.innerWidth;
      if (!b.height) return;
      var den = H + b.top - b.bottom, oy = den > 1 ? H * b.top / den : (b.top + b.bottom) / 2;
      oy = Math.max(b.top + b.height * .2, Math.min(b.bottom - b.height * .2, oy));
      S = Math.max(1.05, b.top > 0 ? oy / (oy - b.top) : 1, b.bottom < H ? (H - oy) / (b.bottom - oy) : 1);
      S = Math.min(4, S);
      parts.forEach(function (el) { var r = el.getBoundingClientRect(); el.style.transformOrigin = (W / 2 - r.left).toFixed(1) + 'px ' + (oy - r.top).toFixed(1) + 'px'; });
    };
    var outs = $$('.rv-head, .rv-nav, .rv-cta', rv), fades = outs.concat([ring]).concat(line ? [line] : []),
        clean = true, st = -1, sv = 1, rs = 1, ls = 1, vo = 0, range = [0, 0];
    var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    g.set(lin, { autoAlpha: pan ? 1 : 0 });
    var draw = function () {
      var p = tl.progress();
      if (pan) {
        var e0 = c01((p - .03) / .9), e = e0 * e0 * (3 - 2 * e0), x = p < .005 ? 0 : Math.round(e * 10000) / 100, s2 = p > .97 ? 2 : p >= .005 ? 1 : 0;
        if (s2 !== st) { st = s2; pv = -1; box.classList.toggle('lfj-done', s2 > 1); lin.classList.toggle('is-off', s2 < 1); rin.classList.toggle('rvj-gone', s2 > 1); }
        if (x !== pv) {
          pv = x;
          rin.style.transform = x ? 'translate3d(' + (-x) + '%,0,0)' : '';
          ring.style.translate = x ? (-x * .14).toFixed(2) + 'vw 0' : '';
          lin.style.transform = s2 === 1 && x < 100 ? 'translate3d(' + (100 - x).toFixed(2) + '%,0,0)' : '';
        }
        return;
      }
      if (p < .001) {
        if (!clean) {   // back on the reviews: everything this zoom set is taken off again
          clean = true; placed = false; sv = rs = ls = 1; g.set(fades, { clearProps: 'opacity,visibility' });
          parts.forEach(function (el) { el.style.scale = ''; el.style.transformOrigin = ''; }); ring.style.scale = ''; deep.forEach(function (el) { el.style.scale = ''; });
        }
      } else {
        clean = false;
        if (!placed) { place(); placed = true; sv = -1; }
        var t = c01((p - .03) / .57), v = Math.round((1 + (S * 1.12 - 1) * Math.pow(t, 1.7)) * 10000) / 10000;   // the push gathers speed
        if (v !== sv) { sv = v; parts.forEach(function (el) { el.style.scale = v === 1 ? '' : v; }); }
        var u = c01((p - .02) / .15), w = Math.round((1 + .14 * u * u) * 1000) / 1000;                  // the cards come towards the camera as they go
        if (w !== rs) { rs = w; ring.style.scale = w === 1 ? '' : w; }
        var a = c01((p - .56) / .4), z = Math.round((1 + .06 * Math.pow(1 - a, 3)) * 10000) / 10000;   // the scene settles back as it arrives: the end of the same push
        if (z !== ls) { ls = z; deep.forEach(function (el) { el.style.scale = z === 1 ? '' : z; }); }
      }
      /* the picture sinks into the blue of the scene's own sheet, and the scene comes up out of that blue */
      var k = c01((p - .44) / .18), f = Math.round(k * k * (3 - 2 * k) * 50) / 50;
      if (f !== vo) { vo = f; veil.style.opacity = f; }
      var s = p > .97 ? 2 : p > .5 ? 1 : 0;
      if (s !== st) {
        st = s; box.classList.toggle('lfj-done', s > 1);
        lin.classList.toggle('is-off', s < 1);       // until then the scene is kept out of sight of its own arrival
        rin.classList.toggle('rvj-gone', s > 1);     // the scene covers everything: the reviews under it are put away
      }
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: box, start: 'top top', end: function () { return '+=' + (last.offsetHeight || window.innerHeight); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; }
    } });
    ST.addEventListener('refresh', function () { placed = false; draw(); });   // measured again once the page lies as it really does
    var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    if (!pan) jt(ring, { autoAlpha: 1 }, { autoAlpha: 0 }, .03, .14);
    if (!pan) jt(outs, { autoAlpha: 1 }, { autoAlpha: 0 }, .06, .26);                  // the words thin out as they pass the camera
    if (!pan) jt(line, { autoAlpha: 1 }, { autoAlpha: 0 }, .05, .2);
    if (!pan) jt(lin, { autoAlpha: 0 }, { autoAlpha: 1 }, .56, .28, 'power1.inOut');   // it comes only once the picture has filled the screen
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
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
    /* depth: on a laptop the place behind the letters shifts a little against them as the pointer moves */
    if (mq('(hover: hover) and (pointer: fine)')) stage.addEventListener('pointermove', function (e) {
      var b = stage.getBoundingClientRect(); if (!b.width || !b.height) return;
      stage.style.setProperty('--mx', ((e.clientX - b.left) / b.width - .5).toFixed(3)); stage.style.setProperty('--my', ((e.clientY - b.top) / b.height - .5).toFixed(3));
    }, { passive: true });
    /* the sheet the names are cut from is the same graded brand blue as the other blue sections of the site
       (--tv-mid in truvia.css: lifted blue, through #2F486D, down into the navy, one soft light at the upper left,
       and the site's own grain), drawn once per size and reused every frame. It is thinner behind the name, so
       the place glows faintly through. Keep it in step with --tv-mid if that ever changes. */
    var bgc = null, gThin = null, glow = { x: 0, y: 0, rx: 1, ry: 1 }, grain = null;
    /* trial (2 Jan 2027, the owner finds the flat blue behind the names too blue): lf=1 in the address makes the sheet
       dark and see-through, so the place itself shows dimly all over and bright inside the letters; lf=2 makes it a
       real evening sky. Without lf the sheet is the graded blue as before. */
    var LF = +((/[?&]lf=([12])(&|$)/.exec(location.search) || [])[1] || 0), sky = null;
    if (LF === 2) (function () { var im = new Image(); im.onload = function () { sky = im; if (W && HH) redo(); }; im.src = 'uploads/scenes/lf-sky-1600.jpg'; })();
    (function () {
      var u = /url\((['"]?)(.*?)\1\)/.exec(getComputedStyle(document.documentElement).getPropertyValue('--tv-grain') || '');
      if (!u) return;
      var im = new Image();
      im.onload = function () { grain = im; if (W && HH) redo(); };
      im.src = u[2].replace(/\\(["'])/g, '$1');
    })();
    function backdrop() {
      var b = document.createElement('canvas'); b.width = cv.width; b.height = cv.height;
      var c = b.getContext('2d'), g, k, t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* linear-gradient(158deg, ...) as CSS lays it out: through the middle of the box, corner to corner */
      var an = 158 * Math.PI / 180, dx = Math.sin(an), dy = -Math.cos(an), len = Math.abs(W * dx) + Math.abs(HH * dy);
      g = c.createLinearGradient(W / 2 - dx * len / 2, HH / 2 - dy * len / 2, W / 2 + dx * len / 2, HH / 2 + dy * len / 2);
      g.addColorStop(0, '#3D5A85'); g.addColorStop(.3, '#2F486D'); g.addColorStop(.66, '#1D3152'); g.addColorStop(1, '#0F1F38');
      if (LF === 1) { g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, '#0A1A30'); g.addColorStop(.5, '#0C1E36'); g.addColorStop(1, '#07142A'); }
      /* until the sky picture has arrived (it is small, but a slow connection can still hold it up) the sheet is an evening grey, never the blue */
      if (LF === 2) { g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, '#1B2636'); g.addColorStop(.45, '#323D4B'); g.addColorStop(.8, '#3B424D'); g.addColorStop(1, '#172130'); }
      c.fillStyle = g; c.fillRect(0, 0, W, HH);
      if (LF === 2 && sky) {
        var ks = Math.max(W / sky.naturalWidth, HH / sky.naturalHeight), sw = sky.naturalWidth * ks, sh = sky.naturalHeight * ks;
        c.drawImage(sky, (W - sw) / 2, HH - sh, sw, sh);
        g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, 'rgba(10,26,48,.5)'); g.addColorStop(.4, 'rgba(10,26,48,.2)'); g.addColorStop(.75, 'rgba(10,26,48,.3)'); g.addColorStop(1, 'rgba(10,26,48,.72)');
        c.fillStyle = g; c.fillRect(0, 0, W, HH);
      }
      /* radial-gradient(ellipse min(1080px,150vw) 700px at 16% 4%, ...) */
      var rx = Math.min(1080, W * 1.5), ry = 700;
      if (!LF) {
      c.save(); c.translate(W * .16, HH * .04); c.scale(rx, ry);
      g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(132,158,198,.46)'); g.addColorStop(.4, 'rgba(92,122,166,.22)'); g.addColorStop(.72, 'rgba(47,72,109,0)'); g.addColorStop(1, 'rgba(47,72,109,0)');
      c.fillStyle = g; c.fillRect(-W / rx, -HH / ry, 2 * W / rx + 1, 2 * HH / ry + 1); c.restore();
      }
      /* the colours along the top edge, for the strip that carries the backdrop up behind the header */
      try {
        var px = function (f) { var q = c.getImageData(Math.min(b.width - 1, Math.round(f * (b.width - 1))), 0, 1, 1).data; return 'rgb(' + q[0] + ',' + q[1] + ',' + q[2] + ')'; };
        r.style.setProperty('--lf-top', 'linear-gradient(90deg,' + [0, .16, .4, .7, 1].map(function (f) { return px(f) + ' ' + (f * 100) + '%'; }).join(',') + ')');
      } catch (e) {}
      /* the site's grain, 240px to a tile */
      if (grain) {
        k = Math.round(240 * dpr); t = document.createElement('canvas'); t.width = t.height = k;
        t.getContext('2d').drawImage(grain, 0, 0, k, k);
        c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, b.width, b.height);
      }
      return b;
    }
    var H = function () { return stage.offsetHeight; };
    var small0 = function () { return W <= 860; };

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
      bgc = backdrop();
      gThin = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gThin.addColorStop(0, 'rgba(0,0,0,' + (small0() ? .16 : .2) + ')'); gThin.addColorStop(.55, 'rgba(0,0,0,' + (small0() ? .1 : .12) + ')'); gThin.addColorStop(1, 'rgba(0,0,0,0)');
      glow = { x: W / 2, y: top + zone / 2, rx: W * (small0() ? .9 : .62), ry: Math.max(zone * .78, HH * .4) };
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
      ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, HH - y0 + 1); ctx.clip();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = LF === 1 ? .8 : small ? .94 : .98;
      if (bgc) ctx.drawImage(bgc, 0, 0, W, HH); else { ctx.fillStyle = navy; ctx.fillRect(0, 0, W, HH); }
      ctx.globalAlpha = 1;
      if (LF === 1) { var tg = ctx.createLinearGradient(0, 0, 0, HH * .3); tg.addColorStop(0, 'rgba(10,26,48,1)'); tg.addColorStop(1, 'rgba(10,26,48,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, HH * .3); }
      if (gThin && LF !== 1) { ctx.globalCompositeOperation = 'destination-out'; ctx.translate(glow.x, glow.y + dy); ctx.scale(glow.rx, glow.ry); ctx.fillStyle = gThin; ctx.fillRect(-1, -1, 2, 2); }
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      ctx.translate(L.ox, L.oy + dy); ctx.scale(s, s); ctx.translate(-L.ox, -L.oy);
      if (line > .01) {
        ctx.strokeStyle = 'rgba(235,232,232,' + ((small ? .3 : .2) * line).toFixed(3) + ')'; ctx.lineWidth = (small ? 2 : 1.5) / s;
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
      if (got[j] || !still()) return; got[j] = 1;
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
        if (run && v.getAttribute('src')) { if (v.paused && still()) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } }
        else if (!v.paused) v.pause();
      }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { close = es[0].isIntersecting; films(); }, { rootMargin: '150% 0px' }).observe(stage);
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; films(); }).observe(stage);
      document.addEventListener('visibilitychange', films);
      onStill(films);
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

  /* ── 7b · sample: from "life in Australia" into "why Truvia". The Sydney scene no longer scrolls away with the
     film following it up. It stays on its closing line for the screen it already waited there: the small words
     leave, and the camera goes into the gold words "Australia awaits" until that gold is all there is. The film
     of "why Truvia", already in place over it, comes up out of the gold as the light of its own sunset. Both
     sections are otherwise unchanged ── */
  function whyJoin() {
    var lf = $('#life'), wy = $('#why'); if (!lf || !wy || !on) return;
    var lin = lf.parentNode, lbox = lin.parentNode, hold = wy.parentNode;
    if (!lin.classList.contains('lfj-i') || !lbox.classList.contains('lfj') || !hold.classList.contains('jn') || lbox.nextElementSibling !== hold) return;
    var lst = $('.lf-stage', lf), foot = $('.lf-foot', lf), gold = $('.lf-foot b', lf), phs = $('.lf-phs', lf), first = $('.lf-foot .l', lf);
    if (!lst || !foot || !gold || !phs || !lf.classList.contains('is-js')) return;
    var tx = gold.firstChild, at = tx && tx.nodeType === 3 ? tx.nodeValue.toLowerCase().indexOf('i') : -1;
    if (at < 0 || !document.createRange) return;
    var box = document.createElement('div'); box.className = 'wyj'; box.style.zIndex = hold.style.zIndex || '';
    var win = document.createElement('div'); win.className = 'wyj-i';
    var veil = document.createElement('i'); veil.className = 'wyj-f'; veil.setAttribute('aria-hidden', 'true');
    veil.style.backgroundColor = getComputedStyle(gold).color;
    hold.parentNode.insertBefore(box, hold); box.appendChild(veil); box.appendChild(win); win.appendChild(hold);
    lin.classList.add('wyj-c');
    /* the two lines are scaled, not the block that holds them: Safari then draws the letters afresh at each size,
       so their edges stay sharp, where a scaled block would be one small picture of the words stretched */
    var zt = $$('.lf-foot .l', lf); if (!zt.length) zt = [foot];
    var placed = false;
    var vars = function () {
      var H = lst.offsetHeight || window.innerHeight, t = parseFloat(getComputedStyle(lst).top), jc = parseFloat(getComputedStyle(hold, '::after').height);
      t = isFinite(t) ? Math.round(t) : NAV;
      box.style.setProperty('--lead5', H + 'px');             // the screen the scene already waited on its closing line
      box.style.setProperty('--wup', (2 * H + t) + 'px');     // how far below the top of the screen the scene's foot lies when that wait begins
      box.style.setProperty('--wjc', (isFinite(jc) ? jc : 0) + 'px');
      placed = false;
    };
    vars(); ST.addEventListener('refreshInit', vars);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(vars);
    /* the upright of the "I" in the gold words: a plain block of gold. Where it lies on the screen, the point that
       brings all four of its edges to the edges of the screen together, and how far it must grow to be the screen */
    var S = 60, fam = getComputedStyle(lf).getPropertyValue('--tv-display') || "'Anton',sans-serif", mc = document.createElement('canvas').getContext('2d');
    var place = function () {
      zt.forEach(function (el) { el.style.scale = ''; });
      var W = document.documentElement.clientWidth, fs = parseFloat(getComputedStyle(gold).fontSize) || 60;
      var rg = document.createRange(); rg.setStart(tx, at); rg.setEnd(tx, at + 1);
      var rr = rg.getBoundingClientRect(), sr = lst.getBoundingClientRect(); if (!rr.width || !sr.height) return;
      var pr = document.createElement('i'); pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;'; gold.appendChild(pr);
      var by = pr.getBoundingClientRect().bottom; gold.removeChild(pr);
      var l = rr.left + rr.width * .3, r = rr.right - rr.width * .3, t = rr.top + rr.height * .34, b = rr.top + rr.height * .7, m = null;
      if (mc) { mc.font = '400 100px ' + fam; m = mc.measureText('I'); }
      if (m && m.actualBoundingBoxAscent > 20 && m.actualBoundingBoxRight > 0) {
        var k = fs / 100, il = rr.left - m.actualBoundingBoxLeft * k, ir = rr.left + m.actualBoundingBoxRight * k, it = by - m.actualBoundingBoxAscent * k,
            ib = by + Math.max(0, m.actualBoundingBoxDescent || 0) * k, dx = (ir - il) * .07 + .5, dy = (ib - it) * .05 + .5;
        if (ir - il > 2 && ib - it > 4) { l = il + dx; r = ir - dx; t = it + dy; b = ib - dy; }
      }
      /* the lines may still be rising into their masks: measured as if they were at rest */
      var sp = gold.parentNode, lift = (parseFloat(g.getProperty(sp, 'yPercent')) || 0) / 100 * sp.offsetHeight; t -= lift; b -= lift;
      var Hc = Math.max(window.innerHeight, sr.bottom);
      var ox = W * l / (W + l - r), oy = Hc * t / (Hc + t - b);
      S = Math.max(8, Math.min(420, Math.max(W / (r - l), Hc / (b - t))));
      zt.forEach(function (el) { var fr = el.getBoundingClientRect(); el.style.transformOrigin = (ox - fr.left).toFixed(1) + 'px ' + (oy - fr.top).toFixed(1) + 'px'; });
    };
    var smalls = $$('.lf-head, .lf-ticks', lf), near = $('.lf-near', lf), fades = smalls.concat(near ? [near] : []).concat(first && first !== gold.parentNode.parentNode ? [first] : []),
        film = null, clean = true, st = -1, fv = 1, ps = 1, ws = 1, vo = 0, range = [0, 0];
    var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    g.set(win, { autoAlpha: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .001) {
        if (!clean) {   // back on the closing line: everything this zoom set is taken off again
          clean = true; placed = false; fv = ps = ws = 1; g.set(fades, { clearProps: 'opacity,visibility' });
          zt.forEach(function (el) { el.style.scale = ''; el.style.transformOrigin = ''; }); phs.style.scale = ''; if (film) film.style.scale = '';
        }
      } else {
        clean = false;
        if (!placed) { place(); placed = true; fv = -1; }
        /* the words come at the camera at an even pace: each stretch of scroll multiplies their size by the same amount */
        var t = c01((p - .05) / .5), v = t <= 0 ? 1 : Math.round(Math.pow(S * 1.15, Math.pow(t, 1.2)) * 1000) / 1000;
        if (v !== fv) { fv = v; zt.forEach(function (el) { el.style.scale = v === 1 ? '' : v; }); }
        var u = c01(p / .6), w = Math.round((1 + .3 * Math.pow(u, 1.6)) * 10000) / 10000;              // the city behind the words is pushed into as well
        if (w !== ps) { ps = w; phs.style.scale = w === 1 ? '' : w; }
        film = film || $('.wyf-film', wy);
        var a = c01((p - .58) / .42), z = Math.round((1 + .06 * Math.pow(1 - a, 3)) * 10000) / 10000;   // the film settles back as it arrives: the end of the same push
        if (film && z !== ws) { ws = z; film.style.scale = z === 1 ? '' : z; }
      }
      /* once the gold of the letter is nearly the whole screen, a plain layer of the same gold makes sure of every edge */
      var k = p < .001 || fv < 1 ? 0 : c01((fv / S - .9) / .12), f = Math.round(k * 50) / 50;
      if (f !== vo) { vo = f; veil.style.opacity = f; }
      var s = p > .97 ? 2 : p > .5 ? 1 : 0;
      if (s !== st) {
        st = s; box.classList.toggle('wyj-done', s > 1);
        lin.classList.toggle('wyj-gone', s > 1);     // the film covers everything: the scene under it is put away
      }
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: box, start: 'top top', end: function () { return '+=' + (lst.offsetHeight || window.innerHeight); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; }
    } });
    ST.addEventListener('refresh', function () { placed = false; draw(); });   // measured again once the page lies as it really does
    var jt = function (el, from, to, at, dur, ease) { if (!el || el.length === 0) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    jt(smalls, { autoAlpha: 1 }, { autoAlpha: 0 }, .01, .1);                 // the small words leave first
    jt(near, { autoAlpha: .94 }, { autoAlpha: 0 }, .01, .12);
    if (first && first !== gold.parentNode.parentNode) jt(first, { autoAlpha: 1 }, { autoAlpha: 0 }, .12, .2);   // the white line thins out as it passes the camera
    jt(win, { autoAlpha: 0 }, { autoAlpha: 1 }, .58, .28, 'power1.inOut');   // the film comes only once the gold has filled the screen
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
    /* a link to this section: go to where its own scroll begins, past the zoom */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#why"]'); if (!a || e.defaultPrevented) return;
      var id = (a.getAttribute('href') || '').split('#')[1]; if ((id !== 'why' && id !== 'why-mara') || (a.pathname && a.pathname !== location.pathname)) return;
      e.preventDefault(); e.stopPropagation();
      var y = Math.round(range[1]) + 2;
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }, true);
    /* the same for a link from another page: the browser lands where the zoom begins, so it is taken to where it ends */
    if (/^#why(-mara)?$/.test(location.hash)) {
      var landed = function () {
        setTimeout(function () {
          if (Math.abs(window.pageYOffset - range[0]) > window.innerHeight * .6) return;
          var y = Math.round(range[1]) + 2;
          if (T.lenis) T.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
        }, 350);
      };
      if (document.readyState === 'complete') landed(); else window.addEventListener('load', landed);
    }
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

  /* ── 8 · why Truvia: one held film. A real sunset flight over Sydney fills the screen and its time follows the
          scroll, so scrolling flies the camera toward Sydney Tower. The heading, then the MARA registration and the
          four reasons, arrive one at a time on the dark side of the picture; each has its figure in gold in the
          corner, and five small marks fill as the visitor goes. Without scripts, or with "reduce motion" on, the
          section stays the plain list the page is written as ── */
  function why() {
    var r = $('#why'); if (!r || !on) return;
    var pin = $('.wy-pin', r), stage = $('.wy-stage', r), head = $('.wy-head', r), lead = $('.wy-lead', r);
    if (!pin || !stage || !head || !lead) return;
    var mk = function (tag, cls, par) { var e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
    /* the reasons, read from the page as it is written */
    var src = [], ma = $('.wy-mara .wy-tx a', r), mp = $('.wy-mara .wy-tx a + p', r), seal = $('.wy-seal b', r), mf = $('.wy-mara .wy-fig', r);
    if (ma && mp) src.push({ title: ma, p: mp, sub: seal ? seal.textContent : '', fig: mf ? mf.textContent : '' });
    $$('.wy-rows .wy-ch', r).forEach(function (li) {
      var t = $('.wy-tx h3', li), p = $('.wy-tx p', li), f = $('.wy-fig', li);
      if (t && p) src.push({ title: t, p: p, sub: '', fig: f ? f.textContent : '' });
    });
    if (src.length < 3) return;
    r.classList.add('wyf');

    /* One held film. Scrolling moves the camera through it, and the reasons arrive one at a time: each rises
       out of a mask, holds, then grows and fades as if it passed the camera. */
    var tallScreen = window.innerWidth / window.innerHeight < .8, phone = mq('(max-width: 860px)');
    var film = mk('div', 'wyf-film'), cam = mk('div', 'wyf-cam', film); film.setAttribute('aria-hidden', 'true');
    /* on a tall screen the film is a wider cut than the screen: it starts on the sun and travels across to the tower */
    var pan = mk('div', 'wyf-pan' + (tallScreen ? ' is-tall' : ''), cam);
    var still = mk('img', '', pan); still.alt = ''; still.decoding = 'async';
    still.src = 'uploads/scenes/' + (tallScreen ? 'why-film-m-1080' : 'why-film-1920') + '.jpg';
    var v = mk('video', '', pan);
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'none'; v.tabIndex = -1;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
    mk('i', 'wyf-sh', film); mk('i', 'wyf-gr', film);
    stage.insertBefore(film, stage.firstChild);

    /* a heading becomes masked lines: the first stays white, the rest are quieter */
    var lines = function (el, parts) {
      el.textContent = '';
      return parts.map(function (t, k) {
        var m = mk('span', 'wyf-m' + (k ? ' wyf-l2' : ''), el), s = mk('span', '', m); s.textContent = t;
        if (k < parts.length - 1) el.appendChild(document.createTextNode(' '));
        return s;
      });
    };
    var two = function (t) { t = t.replace(/\s+/g, ' ').trim(); var i = t.indexOf(' '); return i < 0 ? [t] : [t.slice(0, i), t.slice(i + 1)]; };
    var beats = mk('div', 'wyf-beats', stage), B = [];

    /* stop 0: the section's own heading and opening line */
    (function () {
      var b = mk('div', 'wyf-b', beats), inn = mk('div', 'wyf-in', b), k = $('.wy-k', head), h = $('.wy-h', head), parts = [''];
      Array.prototype.slice.call(h.childNodes).forEach(function (nd) { if (nd.nodeName === 'BR') parts.push(''); else parts[parts.length - 1] += nd.textContent; });
      parts = parts.map(function (t) { return t.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      inn.appendChild(head); inn.appendChild(lead);
      B.push({ el: b, inn: inn, ln: lines(h, parts), fd: [k, lead].filter(Boolean), fg: null });
    })();
    src.forEach(function (o) {
      var b = mk('div', 'wyf-b', beats), fgs = null, first = two(o.title.textContent)[0];
      /* a figure that only repeats the first word of its heading is left out where the two sit together (phones) */
      if (o.fig) { var fg = mk('div', 'wyf-fg' + (o.fig.trim().toLowerCase() === first.toLowerCase() ? ' is-dup' : ''), b); fg.setAttribute('aria-hidden', 'true'); fgs = mk('span', '', fg); fgs.textContent = o.fig; }
      var inn = mk('div', 'wyf-in', b), t = o.title, ln, fd = [];
      if (t.tagName === 'A') { var hp = mk('p', 'wyf-t', inn); hp.appendChild(t); ln = lines(t, two(t.textContent)); }
      else { t.className = 'wyf-t'; inn.appendChild(t); ln = lines(t, two(t.textContent)); }
      if (o.sub) { var sb = mk('p', 'wyf-sub', inn); sb.textContent = o.sub; fd.push(sb); }
      o.p.className = 'wyf-p'; inn.appendChild(o.p); fd.push(o.p);
      B.push({ el: b, inn: inn, ln: ln, fd: fd, fg: fgs });
    });
    $$('.wy-ch,.wy-rows,.wy-route', stage).forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
    var N = B.length, ticks = mk('div', 'wyf-ticks', stage), fills = []; ticks.setAttribute('aria-hidden', 'true');
    for (var q = 1; q < N; q++) fills.push(mk('b', '', mk('i', '', ticks)));

    /* the stops, tied to the scroll: stop k owns the stretch from k to k+1 */
    B.forEach(function (o) { g.set(o.ln, { yPercent: 112 }); g.set(o.fd, { opacity: 0, y: 26 }); if (o.fg) g.set(o.fg, { yPercent: 112 }); });
    B[0].el.classList.add('is-on');
    var cur = 0, tl = g.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: pin, start: 'top top', end: 'bottom bottom', scrub: .5,
      onUpdate: function (self) {
        var k = clamp(Math.floor(self.progress * N + .06), 0, N - 1); if (k === cur) return;
        B[cur].el.classList.remove('is-on'); B[k].el.classList.add('is-on');
        if (timed) swap(k, cur);
        cur = k;
      } } });
    /* phones: the words of a stop change by themselves, quickly, as the scroll reaches the stop. Tied to the scroll,
       the page could come to rest while a heading was half way out of its mask and nothing else was on the screen;
       this way wherever the page rests there is a whole message to read. The film still moves only with the scroll */
    var timed = phone;
    var swap = function (k, from) {
      var o = B[k], po = B[from], up = k > from;
      g.to(po.inn, { opacity: 0, scale: 1.05, y: up ? -24 : 24, duration: .22, ease: 'power2.in', overwrite: true });
      if (po.fg) g.to(po.fg, { yPercent: up ? -112 : 112, duration: .22, ease: 'power2.in', overwrite: true });
      g.set(o.inn, { opacity: 1, scale: 1, y: 0, overwrite: true });
      g.fromTo(o.ln, { yPercent: 112 }, { yPercent: 0, duration: .7, ease: 'power3.out', stagger: .07, delay: .16, overwrite: true });
      g.fromTo(o.fd, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', stagger: .06, delay: .28, overwrite: true });
      if (o.fg) g.fromTo(o.fg, { yPercent: 112 }, { yPercent: 0, duration: .7, ease: 'power3.out', delay: .16, overwrite: true });
    };
    B.forEach(function (o, k) {
      if (k > 0) {
        var a = k - .04;
        if (!timed) {
          tl.to(o.ln, { yPercent: 0, duration: .27, ease: 'power3.out', stagger: .05 }, a);
          tl.to(o.fd, { opacity: 1, y: 0, duration: .24, ease: 'power2.out', stagger: .045 }, a + .09);
          if (o.fg) tl.to(o.fg, { yPercent: 0, duration: .27, ease: 'power3.out' }, a + .02);
        }
        tl.fromTo(fills[k - 1], { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, k);
      }
      if (k < N - 1 && !timed) {
        tl.to(o.inn, { opacity: 0, scale: phone ? 1.05 : 1.13, y: -24, duration: .17, ease: 'power2.in' }, k + .79);
        if (o.fg) tl.to(o.fg, { yPercent: -112, duration: .17, ease: 'power2.in' }, k + .79);
      }
    });
    tl.set({}, {}, N);

    /* The figures of the reasons stand in one line that runs away from the camera into the light of the sun.
       Scrolling walks the line forward: the one in front grows and passes the camera, the rest each take the next
       place, sharper as they come. One number (lp) places them all; where each stands at a given depth is read
       from a table, as is how large, how clear and how soft it is. The words of each reason keep their own place */
    r.classList.add('wyl');
    var line = mk('div', 'wyl-l'); line.setAttribute('aria-hidden', 'true'); stage.insertBefore(line, beats);
    var FG = [];
    src.forEach(function (o, i) {
      var tx = (o.fig || '').replace(/\s+/g, ' ').trim(); if (!tx) return;
      var f = mk('div', 'wyl-f', line), a = mk('span', 'wyl-s', f);
      a.textContent = tx;
      FG.push({ el: f, i: i, w: 0, h: 0, k: 1, po: -1, ps: -1, zi: -1 });
    });
    /* depth -1 (past the camera), 0 (in front), 1 … 5 (lost in the light) */
    var KX = phone ? [1.8, .5, .26, .16, .1, .06, .03] : [1.36, .7, .38, .212, .118, .06, .025],
        KY = phone ? [.38, .31, .2, .155, .13, .115, .105] : [.47, .415, .4, .388, .379, .372, .368],
        KS = [2.5, 1, .46, .25, .15, .095, .06], KO = [0, 1, 1, .95, .8, .55, 0], KB = phone ? [5, 0, .9, 2, 3.2, 4, 4.6] : [7, 0, 1.4, 3.4, 5.4, 7, 8];   // KB: how soft, in pixels on the screen
    var tab = function (a, d) { var j = Math.min(5, Math.floor(d + 1)), f = d + 1 - j; return a[j] + (a[j + 1] - a[j]) * f; };
    var ssm = function (k) { return k * k * (3 - 2 * k); };
    /* a stop holds its figure in front, drifting a touch, and the walk to the next one takes the last third of it */
    var lineAt = function (tau) {
      var u = Math.max(0, tau - .1), k = Math.min(N - 1, Math.floor(u)), f = Math.min(1, u - k), base = k - 1;
      if (k === N - 1) return base + .1 * f - .05;
      return f <= .68 ? base - .05 + .1 * f / .68 : base + .05 + .9 * ssm((f - .68) / .32);
    };
    var LW = 0, LH = 0, lp = -9, lout = 0;
    var lineDraw = function () {
      var p = lineAt(tl.progress() * N) + lout;
      if (Math.abs(p - lp) < .0004) return; lp = p;
      FG.forEach(function (o) {
        var d = o.i - p;
        if (d <= -1 || d >= 5) { if (o.po !== 0) { o.po = 0; o.el.style.opacity = 0; } return; }
        var s = tab(KS, d) * o.k, x = tab(KX, d) * LW, y = tab(KY, d) * LH, op = d < 0 ? Math.round(clamp(1 + d * 1.7, 0, 1) * 100) / 100 : Math.round(tab(KO, d) * 100) / 100, sf = Math.round(tab(KB, d) * 4) / 4, zi = 100 - Math.round(d * 10);
        o.el.style.transform = 'translate3d(' + (x - o.w * s / 2).toFixed(1) + 'px,' + (y - o.h * s / 2).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
        if (op !== o.po) { o.po = op; o.el.style.opacity = op; }
        var bl = sf ? Math.round(sf / s * 10) / 10 : 0;   // the blur is divided by the size, so it looks the same at any depth
        if (bl !== o.ps) { o.ps = bl; o.el.style.filter = bl ? 'blur(' + bl + 'px)' : ''; }
        if (zi !== o.zi) { o.zi = zi; o.el.style.zIndex = zi; }
      });
    };
    var lineSize = function () {
      LW = stage.clientWidth; LH = stage.clientHeight;
      FG.forEach(function (o) { o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; o.k = Math.min(1, LW * (phone ? .84 : .5) / Math.max(1, o.w), LH * (phone ? .2 : .34) / Math.max(1, o.h)); });
      lp = -9; lineDraw();
    };
    tl.eventCallback('onUpdate', lineDraw);
    lineSize(); window.addEventListener('resize', lineSize); ST.addEventListener('refresh', lineSize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lineSize);
    r._lineOut = function (v) { if (v !== lout) { lout = v; lineDraw(); } };

    /* the opening lines rise as the film arrives */
    ST.create({ trigger: pin, start: 'top 52%', once: true, onEnter: function () {
      g.to(B[0].ln, { yPercent: 0, duration: 1.15, ease: 'power4.out', stagger: .1 });
      g.to(B[0].fd, { opacity: 1, y: 0, duration: .95, ease: 'power3.out', stagger: .1, delay: .18 });
    } });

    /* the camera: a slow push in for the whole length, and the film sits a little deeper than its frame while the scene rises */
    g.fromTo(cam, { scale: phone ? 1.07 : 1.08 }, { scale: phone ? 1.16 : 1.2, ease: 'none', scrollTrigger: { trigger: pin, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    g.fromTo(cam, { yPercent: -3.4 }, { yPercent: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: pin, start: 'top bottom', end: 'top top', scrub: true } });
    if (tallScreen) g.fromTo(pan, { x: 0 }, { x: function () { return -Math.max(0, pan.offsetWidth - stage.offsetWidth); }, ease: 'sine.inOut',
      scrollTrigger: { trigger: pin, start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true } });

    /* the film follows the scroll. One seek at a time: the next is asked for only when the last has landed */
    var conn = navigator.connection || {}, vt = { t: 0 }, dur = 0, ready = false, loaded = false;
    var seek = function () {
      if (!ready || v.seeking) return;
      var want = vt.t * (dur - .1);
      if (Math.abs(v.currentTime - want) > .021) { try { v.currentTime = want; } catch (e) {} }
    };
    var shown = function () { if (ready && v.readyState >= 2) v.classList.add('is-ready'); };
    v.addEventListener('seeked', function () { shown(); seek(); });
    v.addEventListener('loadeddata', shown);
    v.addEventListener('loadedmetadata', function () {
      dur = v.duration || 0; if (!(dur > 1)) return;
      ready = true;
      /* phones only decode a film once it has been started: start it and stop it straight away */
      var p; try { p = v.play(); } catch (e) {}
      if (p && p.then) p.then(function () { v.pause(); seek(); }, function () { seek(); }); else { v.pause(); seek(); }
    });
    /* a slow line gets the lighter cut; only "save data" or a 2g line keeps the still picture, which still pushes in and travels */
    var slowNet = /(^|-)3g$/.test(conn.effectiveType || '') || (conn.downlink > 0 && conn.downlink < 4);
    var load = function () {
      if (loaded || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;
      loaded = true;
      var url = 'uploads/video/' + (tallScreen ? 'why-m' : slowNet ? 'why-lo' : 'why-hi') + '.mp4';
      var start = function (src) { v.preload = 'auto'; v.src = src; v.load(); };
      /* the whole film is fetched first and handed to the player from memory: scroll can then jump to any
         moment of it at once, on any host (a film streamed straight from the host can only be jumped around in
         when the host answers part-requests, and the test host does not) */
      if (window.fetch && window.URL && URL.createObjectURL) {
        fetch(url).then(function (res) { if (!res.ok) throw 0; return res.blob(); })
          .then(function (bl) { start(URL.createObjectURL(bl.type ? bl : new Blob([bl], { type: 'video/mp4' }))); })
          .catch(function () { start(url); });
      } else start(url);
    };
    ST.create({ trigger: pin, start: 'top 280%', once: true, onEnter: load });
    g.to(vt, { t: 1, ease: 'none', onUpdate: seek, scrollTrigger: { trigger: pin, start: 'top 80%', end: 'bottom bottom', scrub: .6 } });

    /* the link inside a stop that is not on screen: go to its stop when the keyboard reaches it */
    B.forEach(function (o, k) {
      $$('a', o.inn).forEach(function (a) {
        a.addEventListener('focus', function () {
          var st = tl.scrollTrigger; if (!st || cur === k) return;
          var y = Math.round(st.start + (st.end - st.start) * ((k + .5) / N));
          if (T.lenis) T.lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
        });
      });
    });
  }

  /* ── 8b · sample: from "why Truvia" into the question. The question no longer slides up over the film as a
     separate sheet. The film stays on its last screen for the same length of scroll: the last reason passes the
     camera like the ones before it, and the camera lifts off the city, up past the tower into the evening sky,
     until the sky is all there is. The sky deepens into the brand blue, and the question, already in place under
     the menu, comes up out of that blue. Both sections are otherwise unchanged ── */
  function askJoin() {
    var wy = $('#why'), ak = $('#ask'); if (!wy || !ak || !on) return;
    var whold = wy.parentNode, hold = ak.parentNode, wbox = whold.parentNode ? whold.parentNode.parentNode : null;
    if (!whold.classList.contains('jn') || !hold.classList.contains('jn') || !wbox || !wbox.classList || !wbox.classList.contains('wyj') || wbox.nextElementSibling !== hold) return;
    var stage = $('.wy-stage', wy), pan = $('.wyf-pan', wy), beats = $('.wyf-beats', wy), ticks = $('.wyf-ticks', wy);
    if (!stage || !pan || !beats || !beats.lastElementChild || !wy.classList.contains('wyf')) return;
    var last = beats.lastElementChild, inn = $('.wyf-in', last), fig = $('.wyf-fg', last), phone = mq('(max-width: 860px)');
    var box = document.createElement('div'); box.className = 'akj'; box.style.zIndex = hold.style.zIndex || '';
    var win = document.createElement('div'); win.className = 'akj-i';
    var veil = document.createElement('i'); veil.className = 'akj-f'; veil.setAttribute('aria-hidden', 'true');
    var under = document.createElement('i'); under.className = 'akj-u'; under.setAttribute('aria-hidden', 'true');
    hold.parentNode.insertBefore(box, hold); box.appendChild(under); box.appendChild(veil); box.appendChild(win); win.appendChild(hold);
    whold.classList.add('akj-out');
    /* the sky the camera climbs into: a real film of cloud, from inside it to above it, moved only by the scroll */
    box.classList.add('skj'); ak.classList.add('sky');
    var tall = window.innerWidth / window.innerHeight < .8;
    var mkE = function (tag, cls, par) { var e = document.createElement(tag); if (cls) e.className = cls; e.setAttribute('aria-hidden', 'true'); if (par) par.appendChild(e); return e; };
    var sky = mkE('div', 'sk', veil), skc = mkE('div', 'sk-c', sky), imB = mkE('img', 'sk-b', skc), imA = mkE('img', 'sk-a', skc), sv = mkE('video', '', skc);
    imA.alt = imB.alt = ''; imA.decoding = imB.decoding = 'async';
    imA.src = 'uploads/scenes/' + (tall ? 'sky-a-m' : 'sky-a-1600') + '.jpg'; imB.src = 'uploads/scenes/' + (tall ? 'sky-b-m' : 'sky-b-1920') + '.jpg';
    var skirt = mkE('i', 'sk-k', sky), ko = -1;
    var sh = mkE('i', 'sk-sh', sky); mkE('i', 'sk-gr', sky);
    sv.muted = true; sv.defaultMuted = true; sv.playsInline = true; sv.preload = 'none'; sv.tabIndex = -1;
    sv.setAttribute('muted', ''); sv.setAttribute('playsinline', ''); sv.setAttribute('disablepictureinpicture', '');
    var svt = 0, sdur = 0, sready = false, sq = -1, sloaded = false, sconn = navigator.connection || {};
    var sseek = function () {
      if (!sready || sv.seeking) return;
      var want = svt * (sdur - .08);
      if (Math.abs(sv.currentTime - want) > .021) { try { sv.currentTime = want; } catch (x) {} }
    };
    var sshown = function () { if (sready && sv.readyState >= 2) sv.classList.add('is-ready'); };
    sv.addEventListener('seeked', function () { sshown(); sseek(); });
    sv.addEventListener('loadeddata', sshown);
    sv.addEventListener('loadedmetadata', function () {
      sdur = sv.duration || 0; if (!(sdur > 1)) return;
      sready = true;
      var pp; try { pp = sv.play(); } catch (x) {}
      if (pp && pp.then) pp.then(function () { sv.pause(); sseek(); }, function () { sseek(); }); else { sv.pause(); sseek(); }
    });
    var skyTo = function (q) {
      svt = q;
      imA.style.opacity = (1 - Math.round(c01((q - .3) / .28) * 50) / 50);   // the still pictures stand in until the film is there
      sh.style.opacity = (1 - .8 * c01((q - .3) / .5)).toFixed(2);          // the cloud is dimmed for the words; the open sky needs none
      sseek();
    };
    var sload = function () {
      if (sloaded || sconn.saveData || /(^|-)2g$/.test(sconn.effectiveType || '')) return;
      sloaded = true;
      var slow = /(^|-)3g$/.test(sconn.effectiveType || '') || (sconn.downlink > 0 && sconn.downlink < 4);
      var url = 'uploads/video/' + (tall ? 'sky-m' : slow ? 'sky-lo' : 'sky-hi') + '.mp4';
      var start = function (src) { sv.preload = 'auto'; sv.src = src; sv.load(); };
      if (window.fetch && window.URL && URL.createObjectURL) {
        fetch(url).then(function (res) { if (!res.ok) throw 0; return res.blob(); })
          .then(function (bl) { start(URL.createObjectURL(bl.type ? bl : new Blob([bl], { type: 'video/mp4' }))); })
          .catch(function () { start(url); });
      } else start(url);
    };
    /* the picture and the film are scaled, not the strip that carries them: that strip also travels sideways on a
       tall screen, and a scale put on it would multiply that travel */
    var zt = $$('img, video', pan); if (!zt.length) return;
    var placed = false, lead = 0;
    var vars = function () {
      var n = parseFloat(getComputedStyle(whold).getPropertyValue('--jn-nav')), wjc = parseFloat(getComputedStyle(whold, '::after').height), jc = parseFloat(getComputedStyle(hold, '::after').height);
      n = isFinite(n) ? n : NAV; wjc = isFinite(wjc) && wjc > 0 ? wjc : Math.max(1, (stage.offsetHeight || window.innerHeight) - n);
      lead = wjc;
      box.style.setProperty('--anav', n + 'px');                 // where the question rests: under the menu
      box.style.setProperty('--lead6', wjc + 'px');              // the screen of scroll the film waits on its last stop
      box.style.setProperty('--aup', (2 * wjc + n) + 'px');      // how far above its own place the question is put, to be there when the wait begins
      box.style.setProperty('--ajc', (isFinite(jc) ? jc : 0) + 'px');
      box.style.setProperty('--aqh', ak.offsetHeight + 'px');    // the height of the question: the blue under it is laid to the same measure
      placed = false;
    };
    vars(); ST.addEventListener('refreshInit', vars);
    if (window.ResizeObserver) new ResizeObserver(function () { box.style.setProperty('--aqh', ak.offsetHeight + 'px'); }).observe(ak);
    /* the point of sky the camera rises into, as a place on the film itself */
    var place = function () {};
    var outs = [ticks, inn, fig].filter(Boolean), clean = true, st = -1, fv = -2, zs = 1, vo = 0, range = [0, 0];
    var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    g.set(win, { autoAlpha: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .001) {
        if (!clean) {   // back on the last reason: everything this lift set is taken off again
          clean = true; placed = false; fv = zs = 1; g.set(outs, { clearProps: 'opacity,visibility,transform' });
          zt.forEach(function (el) { el.style.scale = ''; el.style.transformOrigin = ''; }); ak.style.scale = '';
        }
      } else {
        clean = false;
        if (!placed) { placed = true; fv = -1; }
        var a = c01((p - .4) / .5), z = Math.round((1 + .06 * Math.pow(1 - a, 3)) * 10000) / 10000;   // the question settles back as it comes out of the cloud
        if (z !== zs) { zs = z; ak.style.scale = z === 1 ? '' : z; }
      }
      /* the cloud comes down over the city as the camera climbs into it, and the city sinks a little */
      var t = p < .001 ? 0 : c01((p - .02) / .5), e = Math.round(t * (2 - t) * 10000) / 10000;
      if (e !== fv) {
        fv = e; var y = Math.round(e * 70) / 10; zt.forEach(function (el) { el.style.translate = y ? '0 ' + y + '%' : ''; });
        sky.style.transform = 'translate3d(0,' + ((e - 1) * 192).toFixed(2) + '%,0)';
      }
      var f = p < .001 ? 0 : 1; if (f !== vo) { vo = f; veil.style.visibility = f ? 'visible' : 'hidden'; }
      var kk = Math.round((1 - c01((p - .5) / .1)) * 50) / 50; if (kk !== ko) { ko = kk; skirt.style.opacity = kk; }   // once the cloud fills the screen its band is taken off
      /* the climb itself is the film: a slow drift inside the cloud, then out above it */
      var q = p <= .1 ? 0 : p < .5 ? (p - .1) / .4 * .24 : .24 + c01((p - .5) / .46) * .76;
      if (q !== sq) { sq = q; skyTo(q); }
      if (wy._lineOut) wy._lineOut(c01((p - .02) / .3));   // the last figure passes the camera as the others did
      if (p >= .8 && ak._go) ak._go();                       // above the cloud: the plane swings in
      var s = p > .97 ? 2 : 0;
      if (s !== st) { st = s; whold.classList.toggle('akj-gone', s > 1); }   // the blue covers everything: the film under it is put away
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: box, start: 'top top', end: function () { return '+=' + Math.max(1, lead); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; }
    } });
    ST.addEventListener('refresh', function () { placed = false; draw(); });   // measured again once the page lies as it really does
    var jt = function (el, from, to, at, dur, ease) { if (!el) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    jt(ticks, { autoAlpha: 1 }, { autoAlpha: 0 }, .01, .1);
    jt(inn, { opacity: 1, scale: 1, y: 0 }, { opacity: 0, scale: phone ? 1.05 : 1.13, y: -24 }, .02, .17, 'power2.in');   // the last reason leaves as the others did
    jt(fig, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -28 }, .02, .15, 'power2.in');
    jt(win, { autoAlpha: 0 }, { autoAlpha: 1 }, .4, .2, 'power1.inOut');
    var sub = $('.qw-sub', ak), btn = $('.sc-btn', ak);                      // the offer and its button wait for the open sky
    if (sub) { g.set(sub, { opacity: 0 }); jt(sub, { opacity: 0, y: 18 }, { opacity: 1, y: 0 }, .84, .14, 'power2.out'); }
    if (btn) { g.set(btn, { autoAlpha: 0 }); jt(btn, { autoAlpha: 0 }, { autoAlpha: 1 }, .88, .1); }
    ST.create({ trigger: box, start: 'top 250%', once: true, onEnter: sload });     // the question comes only once the blue has filled the screen
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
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
    var go = function () {
      if (started) return;
      started = true; th = -thMax * 1.1; om = 0; begin(1); vis = true; wake();
      r.classList.add('is-open');
    };
    if (r.classList.contains('sky')) r._go = go; else ST.create({ trigger: stage, start: 'top 62%', once: true, onEnter: go });    $$('.qw-w>span', r).forEach(function (el, i) {
      var d = [1, .7, 1.5][i] || 1;
      g.fromTo(el, { yPercent: 26 * d }, { yPercent: -26 * d, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    });
    var near = $('.qw-near', r);
    if (near) g.fromTo(near, { yPercent: 40, rotate: 10 }, { yPercent: -46, rotate: 34, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: .6 } });
  }

  /* ── 10b · sample: from the answers into the form. The form's section no longer arrives as a navy sheet sliding
     over the foot of the answers. The answers scroll as they always did; when their foot reaches the foot of the
     screen they stay there for one more screen of scroll while the camera travels to the photograph beside them
     and into its dusk (on a phone, where the photograph has long left the screen, into the list itself). The
     dark deepens into the navy of the form's section, laid exactly as that section lays it, and the section,
     already in place, comes up out of it with its sheet of paper sliding on. Neither section is rebuilt: the
     answers are only scaled as a whole, and the form keeps every field and its own script ── */
  function ctJoin() {
    var fq = $('#faq'), ct = $('#contact'); if (!fq || !ct || !on) return;
    var fwin = fq.parentNode, fbox = fwin ? fwin.parentNode : null;
    if (!fbox || !fbox.classList || !fbox.classList.contains('fqj') || fbox.nextElementSibling !== ct) return;
    var mk = function (tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; };
    var outer = document.createElement('div'); outer.className = 'ctj-o';
    fbox.parentNode.insertBefore(outer, fbox); outer.appendChild(fbox);
    var band = mk('i', 'ctj-u'); outer.appendChild(band); band.style.zIndex = String((parseInt(fbox.style.zIndex, 10) || 18) - 1);
    var box = document.createElement('div'); box.className = 'ctj'; box.style.zIndex = ct.style.zIndex || '';
    var veil = mk('i', 'ctj-f'), win = document.createElement('div'); win.className = 'ctj-i';
    ct.parentNode.insertBefore(box, ct); box.appendChild(veil); box.appendChild(win); win.appendChild(ct);
    var lead = 0, range = [0, 0], geo = null, S = 4;
    /* sample: no push into the answers here. Their whole scene tips back like a table top and sinks into the navy */
    var tilt = true; outer.classList.add('ctt');
    var px = function (el) { return parseFloat(getComputedStyle(el).height) || el.offsetHeight; };
    var sizes = function () { box.style.setProperty('--cqh', px(ct) + 'px'); };   // the navy is laid to the form section's own height
    var vars = function () {
      var l7 = parseFloat(fbox.style.getPropertyValue('--lead7')), H = window.innerHeight;
      lead = isFinite(l7) && l7 > 0 ? l7 : Math.max(1, H - NAV);
      [outer, box].forEach(function (el) { el.style.setProperty('--lead8', lead + 'px'); el.style.setProperty('--cvh', H + 'px'); });
      /* the answers' box stays when its foot is at the foot of the screen. Its height is taken only here, when the page
         is measured: an answer that opens must not shift the list before the start of the move has moved with it */
      outer.style.setProperty('--fbh', fbox.getBoundingClientRect().height + 'px');
      sizes(); geo = null;
      fq.style.transform = ''; fq.style.transformOrigin = ''; fv = 1;
    };
    var fv = 1, zs = 1, vo = 0, clean = true, shown = false, st = -1;
    vars(); ST.addEventListener('refreshInit', vars);
    /* an answer opening or closing changes where the answers end: everything below is measured again */
    if (window.ResizeObserver) {
      var lastH = 0, rt = 0;
      new ResizeObserver(function () {
        sizes(); var h = fq.offsetHeight; if (!lastH) { lastH = h; return; }
        if (Math.abs(h - lastH) > 1) {
          lastH = h; clearTimeout(rt);
          rt = setTimeout(function () {
            ST.refresh();
            /* an answer closed under the reader can leave the page inside the move: it is put back on the foot of the answers */
            var y = window.pageYOffset, to = Math.round(range[0]);
            if (y > range[0] + 2 && y < range[1] - 2) { if (T.lenis) T.lenis.scrollTo(to, { immediate: true, force: true }); else window.scrollTo(0, to); }
          }, 220);
        }
      }).observe(fq);
      new ResizeObserver(sizes).observe(ct);
    }
    var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function (k) { return k * k * (3 - 2 * k); };
    /* where the camera goes: the photograph when it is on screen, otherwise the question nearest the lower middle */
    var place = function () {
      fq.style.transform = ''; fq.style.transformOrigin = '';
      var W = document.documentElement.clientWidth, H = window.innerHeight, r = fq.getBoundingClientRect();
      if (tilt) { geo = { dx: 0, dy: 0 }; fq.style.transformOrigin = '50% ' + (H - r.top).toFixed(1) + 'px'; return; }   // it hinges on the foot of the screen
      var ph = $('.fq-ph', fq), pr = ph ? ph.getBoundingClientRect() : null, x = W / 2, y = H * .6;
      S = 3.6;
      if (pr && pr.width > 60 && pr.height > 60 && Math.min(pr.bottom, H) - Math.max(pr.top, 0) > pr.height * .6) {
        x = pr.left + pr.width / 2; y = pr.top + pr.height * .52; S = Math.max(W / pr.width, H / pr.height) * 1.3;
      } else {
        var best = null, bd = 1e9;
        $$('.faq-item > summary', fq).forEach(function (el) { var q = el.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - H * .6); if (d < bd) { bd = d; best = q; } });
        if (best) { x = best.left + best.width * .3; y = best.top + best.height / 2; }
      }
      S = Math.max(3, Math.min(8, S));
      geo = { dx: W / 2 - x, dy: H / 2 - y };
      fq.style.transformOrigin = (x - r.left).toFixed(1) + 'px ' + (y - r.top).toFixed(1) + 'px';
    };
    g.set(win, { opacity: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .005) {
        if (!clean) {   // back on the answers: everything this move set is taken off again
          clean = true; geo = null; fv = 1; zs = 1;
          fq.style.transform = ''; fq.style.transformOrigin = ''; ct.style.scale = '';
        }
      } else {
        if (clean || !geo) { place(); fv = -1; }
        clean = false;
        /* the camera comes at an even pace: each stretch of scroll multiplies the size by the same amount */
        var t = c01((p - .04) / .5), q = Math.pow(t, 1.3), v = Math.round(Math.pow(S, q) * 1000) / 1000;
        if (tilt) {
          var tt = c01((p - .03) / .6), a = Math.round(tt * tt * (3 - 2 * tt) * 1000) / 1000;
          if (a !== fv) { fv = a; fq.style.transform = a ? 'perspective(1400px) translate3d(0,' + (a * 7).toFixed(2) + 'vh,0) rotateX(' + (a * 62).toFixed(2) + 'deg) scale(' + (1 - a * .16).toFixed(4) + ')' : ''; }
        } else if (v !== fv) {
          fv = v; var m = sm(c01(q * 1.5));
          fq.style.transform = v === 1 ? '' : 'translate(' + (geo.dx * m).toFixed(1) + 'px,' + (geo.dy * m).toFixed(1) + 'px) scale(' + v + ')';
        }
        var e = c01((p - .6) / .4), z = Math.round((1 + .06 * Math.pow(1 - e, 3)) * 10000) / 10000;   // the form's section settles back as it arrives: the end of the same move
        if (z !== zs) { zs = z; ct.style.scale = z === 1 ? '' : z; }
      }
      var f = p < .005 ? 0 : Math.round(sm(c01(tilt ? (p - .2) / .4 : (p - .36) / .26)) * 50) / 50; if (f !== vo) { vo = f; veil.style.opacity = f; }   // the dusk deepens into the navy
      var o = p >= .6; if (o !== shown) { shown = o; box.classList.toggle('ctj-on', o); }   // the form can be used once it is there
      var s = p > .97 ? 2 : 0;
      if (s !== st) { st = s; outer.classList.toggle('ctj-gone', s > 1); }   // the navy covers everything: the answers under it are put away
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: box, start: 'top top', end: function () { return '+=' + Math.max(1, lead); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; }
    } });
    ST.addEventListener('refresh', function () { geo = null; draw(); });   // measured again once the page lies as it really does
    tl.fromTo(win, { opacity: 0 }, { opacity: 1, duration: .3, ease: 'power1.inOut', immediateRender: false }, .6);   // the section comes only once the navy has filled the screen
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
    /* a link to the form: go to where the form's section rests, past the move. The click itself is left to run on,
       so what else listens to it (the menu closing, the button's own count) still happens */
    var dest = function () { return Math.round(range[1]) + 2; };
    if (T.lenis) {
      var L0 = T.lenis, go0 = L0.scrollTo;
      L0.scrollTo = function (to, o) { return go0.call(L0, to === ct || to === '#contact' ? dest() : to, o); };
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#contact"]'); if (!a || e.defaultPrevented) return;
      var id = (a.getAttribute('href') || '').split('#')[1]; if (id !== 'contact' || (a.pathname && a.pathname !== location.pathname)) return;
      e.preventDefault();
      if (!T.lenis) window.scrollTo({ top: dest(), behavior: 'smooth' });
    }, true);
    var jumpTo = function () { var y = dest(); if (T.lenis) T.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
    /* the same for a link from another page: the browser lands where the move begins */
    if (location.hash === '#contact') {
      var landed = function () { setTimeout(function () { if (Math.abs(window.pageYOffset - range[0]) < window.innerHeight * .8) jumpTo(); }, 350); };
      if (document.readyState === 'complete') landed(); else window.addEventListener('load', landed);
    }
    /* the keyboard reaches a field of the form before the section has come up: it is brought up at once */
    ct.addEventListener('focusin', function () { if (!shown) jumpTo(); });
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

  /* ── 12b · footer (.f3): the scene with the word TRUVIA. It is the same on every page, so it lives in motion.js (T.f3) ── */
  function foot3() { if (T.f3) T.f3(); }
  /* ── 9b · sample: from the question into the answers. The answers no longer slide up over the question as a
     separate sheet. The question stays where it rests for one more screen of scroll: its words and its plane
     fall back, the camera turns to the Australia window and goes through it. The window grows, its picture
     pales into the paper of the page, and that paper passes every edge of the screen. The answers, already in
     place, come up out of it. Both sections are otherwise unchanged: the window that grows is a copy laid over
     the real one, so the question's own swing and drift are left alone ── */
  function faqJoin() {
    var ak = $('#ask'), fq = $('#faq'); if (!ak || !fq || !on) return;
    var hold = ak.parentNode, abox = hold.parentNode ? hold.parentNode.parentNode : null;
    if (!hold.classList.contains('jn') || !abox || !abox.classList || !abox.classList.contains('akj') || abox.nextElementSibling !== fq) return;
    var w1 = $('.qw-w1', ak), sp = w1 && $('span', w1), im = sp && $('img', sp); if (!sp || !im) return;
    var stage = $('.qw-stage', ak), sub = $('.qw-sub', ak), btn = $('.sc-btn', ak), near = $('.qw-near', ak);
    var fades = $$('.qw-w2, .qw-w3', ak); if (near) fades.push(near);
    var B = 5;   // the copy of the window is drawn five times its size and shown smaller, so its edge stays clean as it grows
    var mk = function (tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; };
    var box = document.createElement('div'); box.className = 'fqj'; box.style.zIndex = fq.style.zIndex || '';
    var win = document.createElement('div'); win.className = 'fqj-i';
    var fl = mk('i', 'fqj-f'), back = mk('i', 'fqj-v'), sh = mk('i', 'fqj-sh'), pill = mk('span', 'fqj-p'), pic = mk('img', ''), wash = mk('i', '');
    pic.alt = ''; pic.decoding = 'async'; pic.src = im.getAttribute('src') || im.src;
    var night = mk('i', 'fqj-n'), nfall = ak.classList.contains('sky'), no = -1;
    pill.appendChild(pic); pill.appendChild(wash); if (nfall) fl.appendChild(night); fl.appendChild(back); fl.appendChild(sh); fl.appendChild(pill);
    fq.parentNode.insertBefore(box, fq); box.appendChild(fl); box.appendChild(win); win.appendChild(fq);
    abox.classList.add('fqj-out'); hold.classList.add('fqj-out');
    var lead = 0, range = [0, 0], geo = null, S = 8, pw = 0, ph = 0;
    var up = function () {
      var n = parseFloat(abox.style.getPropertyValue('--anav')), jc = parseFloat(abox.style.getPropertyValue('--ajc'));
      box.style.setProperty('--fup', ((isFinite(jc) ? jc : 0) + (isFinite(n) ? n : NAV) + (parseFloat(getComputedStyle(ak).height) || ak.offsetHeight) + lead) + 'px');   // how far above its own place the answers are put, to be there when the wait begins
    };
    var vars = function () {
      var n = parseFloat(abox.style.getPropertyValue('--anav')), l6 = parseFloat(abox.style.getPropertyValue('--lead6'));
      lead = isFinite(l6) && l6 > 0 ? l6 : Math.max(1, window.innerHeight - (isFinite(n) ? n : NAV));
      abox.style.setProperty('--lead7', lead + 'px'); box.style.setProperty('--lead7', lead + 'px');   // the screen of scroll the question waits
      up(); geo = null; fq.style.scale = ''; zs = 1;
    };
    var zs = 1;
    vars(); ST.addEventListener('refreshInit', vars);
    if (window.ResizeObserver) new ResizeObserver(up).observe(ak);
    var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function (k) { return k * k * (3 - 2 * k); };
    /* the window as it lies at this moment (it leans with the plane and drifts with the scroll), and how large it
       must grow, once upright in the middle of the screen, to pass every corner */
    var read = function () {
      var w = sp.offsetWidth, h = sp.offsetHeight; if (!w || !h) { geo = null; return; }
      var r = sp.getBoundingClientRect(), m = /rotate\((-?[\d.]+)deg\)/.exec(w1.style.transform || '');
      var W = document.documentElement.clientWidth, H = window.innerHeight;
      geo = { w: w, h: h, x: r.left + r.width / 2, y: r.top + r.height / 2, tx: W / 2, ty: H / 2,
        a: (m ? parseFloat(m[1]) : 0) + (parseFloat(g.getProperty(sp, 'rotation')) || 0) };
      if (w !== pw || h !== ph) {
        pw = w; ph = h;
        pill.style.width = w * B + 'px'; pill.style.height = h * B + 'px'; sh.style.width = w + 'px'; sh.style.height = h + 'px';
      }
      var a = w / 2, b = Math.max(0, h / 2 - a), X = W / 2 + 8, Y = H / 2 + 130, lo = 1, hi = 60;
      for (var i = 0; i < 30; i++) { var s = (lo + hi) / 2, dy = Math.max(0, Y - b * s); if (X * X + dy * dy <= a * a * s * s) hi = s; else lo = s; }
      S = hi * 1.05;
    };
    var plain = [stage, sub].filter(Boolean), clean = true, st = -1, thru = false, shown = false, wo = -1, so = -1, bo = 0;
    g.set(win, { autoAlpha: 0 });
    var draw = function () {
      var p = tl.progress();
      if (p < .005) {
        if (!clean) {   // back on the question: everything this move set is taken off again
          clean = true; geo = null; zs = 1;
          ak.classList.remove('fqj-push', 'fqj-thru');
          g.set(plain, { clearProps: 'opacity,transform' });
          if (btn) g.set(btn, { clearProps: 'opacity,visibility' });
          if (fades.length) g.set(fades, { clearProps: 'opacity' });
          fq.style.scale = '';
        }
      } else {
        if (clean || !geo || p < .06) read();   // the copy follows the real window until it has begun to grow
        if (clean) { clean = false; ak.classList.add('fqj-push'); if (geo) ak.classList.add('fqj-thru'); }
        if (geo) {
          /* the window comes at an even pace: each stretch of scroll multiplies its size by the same amount */
          var t = c01((p - .03) / .55), q = Math.pow(t, 1.3), v = Math.pow(S, q), off = Math.max(0, range[0] - window.pageYOffset);
          var x = geo.x + (geo.tx - geo.x) * q, y = geo.y + (geo.ty - geo.y) * q - off, a = geo.a * (1 - sm(c01((v - 1) / 1.5)));
          pill.style.transform = 'translate3d(' + (x - geo.w * B / 2).toFixed(2) + 'px,' + (y - geo.h * B / 2).toFixed(2) + 'px,0) rotate(' + a.toFixed(3) + 'deg) scale(' + (v / B).toFixed(5) + ')';
          sh.style.transform = 'translate3d(' + (x - geo.w / 2).toFixed(2) + 'px,' + (y - geo.h / 2).toFixed(2) + 'px,0) rotate(' + a.toFixed(3) + 'deg) scale(' + v.toFixed(4) + ')';
          var k = Math.round(sm(c01((v - 1.3) / 1.8)) * 100) / 100; if (k !== wo) { wo = k; wash.style.opacity = k; }   // its picture pales into the paper of the page
          var d = Math.round((1 - c01((v - 1) / .6)) * 50) / 50; if (d !== so) { so = d; sh.style.opacity = d; }
        }
        var e = c01((p - .6) / .4), z = Math.round((1 + .06 * Math.pow(1 - e, 3)) * 10000) / 10000;   // the answers settle back as they arrive: the end of the same move
        if (z !== zs) { zs = z; fq.style.scale = z === 1 ? '' : z; }
      }
      var th = p >= .005 && p < .64 && !!geo; if (th !== thru) { thru = th; box.classList.toggle('is-thru', th); }
      var f = p < .005 ? 0 : Math.round(sm(c01(nfall ? (p - .47) / .05 : (p - .5) / .08)) * 50) / 50; if (f !== bo) { bo = f; back.style.opacity = f; }   // the paper is whole by the time the window has passed the corners
      var o = p >= (nfall ? .5 : .6) ? true : p < (nfall ? .4 : .5) ? false : shown; if (o !== shown) { shown = o; box.classList.toggle('fqj-on', o); }   // the photograph of the answers opens as they arrive, not before
      if (nfall) { var nn = p < .005 ? 0 : Math.round(c01((p - .04) / .48) * 1000) / 1000; if (nn !== no) { no = nn; night.style.transform = 'translate3d(0,' + ((nn - 1) * 100).toFixed(2) + '%,0)'; } }   // night comes down the sky to the horizon
      var s = p > .97 ? 2 : 0;
      if (s !== st) { st = s; abox.classList.toggle('fqj-gone', s > 1); }   // the paper covers everything: the question under it is put away
    };
    var tl = g.timeline({ defaults: { ease: 'none' }, onUpdate: draw, scrollTrigger: {
      trigger: box, start: 'top top', end: function () { return '+=' + Math.max(1, lead); },
      scrub: .35, invalidateOnRefresh: true, onRefresh: function (self) { range = [self.start, self.end]; }
    } });
    ST.addEventListener('refresh', function () { geo = null; draw(); });   // measured again once the page lies as it really does
    var jt = function (el, from, to, at, dur, ease) { if (!el) return; to.duration = dur; to.ease = ease || 'none'; to.immediateRender = false; tl.fromTo(el, from, to, at); };
    jt(stage, { opacity: 1, scale: 1 }, { opacity: 0, scale: nfall ? 1 : 1.07 }, nfall ? .2 : .02, nfall ? .22 : .16, 'power2.in');   // the words and the plane fall back past the camera
    jt(sub, { opacity: 1, y: 0 }, { opacity: 0, y: nfall ? 0 : -16 }, nfall ? .12 : .02, nfall ? .2 : .14, 'power2.in');
    jt(btn, { autoAlpha: 1 }, { autoAlpha: 0 }, nfall ? .1 : .02, nfall ? .16 : .12);
    fades.forEach(function (el) { jt(el, { opacity: el === near ? .92 : 1 }, { opacity: 0 }, .03, .15); });
    jt(win, { autoAlpha: 0 }, { autoAlpha: 1 }, nfall ? .5 : .6, .3, 'power1.inOut');     // the answers come only once the paper has filled the screen
    tl.to({}, { duration: 1 }, 0);
    range = [tl.scrollTrigger.start, tl.scrollTrigger.end];
    /* a link to the answers: go to where their own scroll begins, past the move */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#faq"]'); if (!a || e.defaultPrevented) return;
      var id = (a.getAttribute('href') || '').split('#')[1]; if (id !== 'faq' || (a.pathname && a.pathname !== location.pathname)) return;
      e.preventDefault(); e.stopPropagation();
      var y = Math.round(range[1]) + 2;
      if (T.lenis) T.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: 'smooth' });
    }, true);
    if (location.hash === '#faq') {
      var landed = function () {
        setTimeout(function () {
          if (Math.abs(window.pageYOffset - range[0]) > window.innerHeight * .6) return;
          var y = Math.round(range[1]) + 2;
          if (T.lenis) T.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
        }, 350);
      };
      if (document.readyState === 'complete') landed(); else window.addEventListener('load', landed);
    }
  }

  /* ── 10 · questions: the photograph and its leaf (motion.js) ── */
  function faq() { if (T.faq) T.faq(); }

  /* ── a scene keeps its layers ready for the graphics chip (will-change) only while it is on the screen or within a
     screen of it. All at once there were over 200 such layers on this page, and a phone has little graphics memory ── */
  function layers() {
    if (!on || !('IntersectionObserver' in window)) return;
    var secs = $$('section, footer').filter(function (e) { return !e.parentNode.closest('section, footer'); });
    secs.forEach(function (e) { e.setAttribute('data-wc', '0'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.setAttribute('data-wc', e.isIntersecting ? '1' : '0'); });
    }, { rootMargin: '100% 0px' });
    secs.forEach(function (e) { io.observe(e); });
  }

  /* ── phones: the round WhatsApp button steps aside while a control (a question's row, a button, a link, a field)
     or a review card lies under it, and comes back when the way is clear ── */
  function waClear() {
    var wa = document.getElementById('wa-btn'); if (!wa || !touchy || !document.elementsFromPoint) return;
    var SEL = 'summary, button, a[href], input, select, textarea, label, [role="button"], .rv-c, .rk-end p';
    var PTS = [[.5, .5], [.14, .14], [.86, .14], [.14, .86], [.86, .86]], shy = false, last = 0, tm = 0;
    var check = function () {
      last = performance.now();
      var r = wa.getBoundingClientRect(), hit = false;
      if (r.width) for (var i = 0; i < PTS.length && !hit; i++) {
        var els = document.elementsFromPoint(r.left + r.width * PTS[i][0], r.top + r.height * PTS[i][1]);
        for (var k = 0; k < els.length; k++) {
          var el = els[k]; if (el === wa || wa.contains(el)) continue;
          hit = !!(el.closest && el.closest(SEL)); break;          // only what lies on top counts, not what is covered
        }
      }
      if (hit !== shy) { shy = hit; wa.classList.toggle('wa-shy', hit); }
    };
    window.addEventListener('scroll', function () {
      if (performance.now() - last > 140) check();
      clearTimeout(tm); tm = setTimeout(check, 170);
    }, { passive: true });
    window.addEventListener('load', function () { setTimeout(check, 2400); });
    document.addEventListener('toggle', function () { setTimeout(check, 60); }, true);
  }

  var run = [proof, pathways, pathwaysMore, railJoin, howJoin, how, revJoin, reviews, lifeJoin, life, whyJoin, why, askJoin, ask, faqJoin, faq, ctJoin, contact, foot3, layers, waClear];
  run.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
  if (on) window.addEventListener('load', function () { ST.sort(); ST.refresh(); });
})();
