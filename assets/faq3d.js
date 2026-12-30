/* Truvia — the questions as a turning table of objects (styles and the idea: assets/faq3d.css).
   No library. One number (pos: which object is at the front, with fractions while the ring turns) is eased towards
   its target, and every object's place, size and brightness is worked out from it on each frame. Only transform and
   opacity are written. The pictures load when the section comes near; the frame loop runs only while it is on screen.
   Reduced motion: the ring jumps to its place, nothing sways. If a picture cannot be shown, it is left out and the
   questions and answers work as before. */
(function () {
  'use strict';
  var root = document.querySelector('.f3q'); if (!root) return;
  var list = root.querySelector('.f3q-list'), stage = root.querySelector('.f3q-stage'), view = root.querySelector('.f3q-view');
  var items = [].slice.call(root.querySelectorAll('.f3q-item'));
  if (!list || !stage || !view || items.length < 3 || !window.requestAnimationFrame) return;

  var N = items.length, STEP = Math.PI * 2 / N, DIR = 'uploads/faq/';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null, reduce = !!(mq && mq.matches);
  var el = function (tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var mod = function (n) { return ((n % N) + N) % N; };
  var ARROW = ['M13 8H3M8 3L3 8L8 13', 'M3 8H13M8 3L13 8L8 13'];

  root.classList.add('is-js');
  var btns = items.map(function (li) { return li.querySelector('.f3q-b'); });
  var answers = items.map(function (li) { return li.querySelector('.f3q-a'); });

  /* ── right: counter, the question as a title, the answers (moved here, all kept as text), two arrows ── */
  var head = el('div', 'f3q-head'), cnt = el('p', 'f3q-c'), cn = el('span', 'f3q-cn'), roll = el('b'), ct = el('span', 'f3q-ct');
  cnt.setAttribute('aria-hidden', 'true');
  for (var r = 0; r < N; r++) { var sp = el('span'); sp.textContent = pad(r + 1); roll.appendChild(sp); }
  ct.textContent = '/ ' + pad(N); cn.appendChild(roll); cnt.appendChild(cn); cnt.appendChild(ct);
  var nav = el('div', 'f3q-nav');
  [-1, 1].forEach(function (by, k) {
    var b = el('button', 'tb tb-o'); b.type = 'button'; b.setAttribute('aria-label', by < 0 ? 'Previous question' : 'Next question');
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="' + ARROW[k] + '" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.addEventListener('click', function () { step(by); });
    nav.appendChild(b);
  });
  head.appendChild(cnt); head.appendChild(nav);
  /* one panel per question (its title and its answer), all in the same place: the tallest sets the height, so
     nothing below moves when the question changes */
  var ans = el('div', 'f3q-ans');
  var panels = items.map(function (li, i) {
    var p = el('div', 'f3q-p'), t = el('p', 'f3q-t'), a = answers[i];
    t.textContent = (li.querySelector('.f3q-qt') || btns[i]).textContent; t.setAttribute('aria-hidden', 'true');
    if (!a.id) a.id = 'f3q-p' + (i + 1);
    if (!btns[i].id) btns[i].id = 'f3q-t' + (i + 1);
    btns[i].setAttribute('aria-controls', a.id);
    a.setAttribute('role', 'region'); a.setAttribute('aria-labelledby', btns[i].id);
    p.appendChild(t); p.appendChild(a); ans.appendChild(p); return p;
  });
  view.appendChild(head); view.appendChild(ans);
  view.setAttribute('aria-live', 'polite');

  /* ── middle: light, the giant word, the line on the floor, the eight objects ── */
  stage.setAttribute('aria-hidden', 'true');
  var word = el('span', 'f3q-word'), floor = el('span', 'f3q-floor'), ring = el('div', 'f3q-ring');
  floor.appendChild(el('i')); floor.appendChild(el('i'));
  stage.appendChild(el('span', 'f3q-lit')); stage.appendChild(word); stage.appendChild(floor); stage.appendChild(ring);
  var objs = items.map(function (li, i) {
    var o = el('div', 'f3q-o'), im = new Image();
    im.alt = ''; im.decoding = 'async'; im.draggable = false;
    im.onerror = function () { o.style.display = 'none'; };
    o.appendChild(el('span', 'f3q-sh')); o.appendChild(im); ring.appendChild(o);
    return { el: o, im: im, src: DIR + (li.getAttribute('data-obj') || '') + '-1000.avif',
      fit: parseFloat(li.getAttribute('data-fit')) || 1, lift: parseFloat(li.getAttribute('data-lift')) || 0, tf: '', op: -1, z: -1, it: '' };
  });
  var loaded = false;
  var load = function () { if (loaded) return; loaded = true; objs.forEach(function (o) { o.im.src = o.src; }); };

  /* ── sizes ── */
  var W = 0, H = 0, B = 360, Rx = 220, Ry = 150, y0 = 480, phone = false;
  var fitWord = function (line) {
    var n = 0, tx = line.getAttribute('data-w') || ''; for (var i = 0; i < tx.length; i++) n += tx.charAt(i) === ' ' ? .5 : 1;
    line.style.fontSize = Math.round(Math.min(H * (phone ? .46 : .5), (phone ? 1.78 : 1.86) * W / Math.max(2, n))) + 'px';
  };
  var measure = function () {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    phone = window.innerWidth <= 860;
    B = Math.round(Math.min(H * (phone ? .68 : .72), W * (phone ? .58 : .72)));
    Rx = Math.round(W * (phone ? .46 : .43)); Ry = Math.round(Math.min(H * .3, B * .52)); y0 = Math.round(H * (phone ? .9 : .9));
    stage.style.setProperty('--B', B + 'px'); stage.style.setProperty('--Rx', Rx + 'px');
    stage.style.setProperty('--Ry', Ry + 'px'); stage.style.setProperty('--y0', y0 + 'px');
    [].forEach.call(word.children, fitWord);
    kick();
  };

  /* ── the state: one eased number ── */
  var cur = 0, pos = 0, tpos = 0, lean = 0, tlean = 0, tx = 0, ty = 0, ttx = 0, tty = 0, clock = 0, last = 0, raf = 0, live = false, dragging = false, front = -1;
  var draw = function (now) {
    raf = 0;
    var dt = Math.min(.05, Math.max(.001, (now - last) / 1000 || .016)); last = now; clock += dt;
    var e = function (sp) { return reduce ? 1 : 1 - Math.exp(-dt * sp); };
    pos += (tpos - pos) * e(dragging ? 20 : 5.4);
    lean += (tlean - lean) * e(4); tx += (ttx - tx) * e(5); ty += (tty - ty) * e(5);
    var ry = Ry * (1 - ty * .14), f = mod(Math.round(pos));
    for (var i = 0; i < N; i++) {
      var o = objs[i], d = i - pos; d -= N * Math.round(d / N);
      var a = d * STEP + lean, kd = (1 - Math.cos(a)) / 2;
      var bump = Math.max(0, 1 - Math.abs(d)); bump = bump * bump * (3 - 2 * bump);
      var s = .5 / (1 + 1.1 * kd) * (1 + bump) * o.fit;
      var bob = reduce ? 0 : Math.sin(clock * 1.15 + i * 1.7) * (1.5 + 3 * bump);
      var x = Math.sin(a) * Rx - B / 2, y = y0 - kd * ry - o.lift * B * s + bob - B;
      var tf = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
      if (tf !== o.tf) { o.tf = tf; o.el.style.transform = tf; }
      var op = Math.round((1 - .8 * Math.pow(kd, .62)) * 100) / 100;
      if (op !== o.op) { o.op = op; o.el.style.opacity = op; }
      var z = Math.round((1 - kd) * 100);
      if (z !== o.z) { o.z = z; o.el.style.zIndex = z; }
      /* the object at the front leans a little towards the pointer and sways as it rests */
      var it = '';
      if (!reduce && bump > .02) it = 'perspective(900px) rotateY(' + (tx * 7 * bump).toFixed(2) + 'deg) rotateX(' + (-ty * 4 * bump).toFixed(2) + 'deg) rotate(' + (Math.sin(clock * .7) * .5 * bump).toFixed(2) + 'deg)';
      if (it !== o.it) { o.it = it; o.im.style.transform = it; }
    }
    if (f !== front) { if (front > -1) objs[front].el.classList.remove('is-front'); front = f; objs[f].el.classList.add('is-front'); }
    if (live && !reduce) raf = requestAnimationFrame(draw);
    else if (reduce && Math.abs(tpos - pos) > .001) raf = requestAnimationFrame(draw);
  };
  var kick = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };

  /* ── the giant word: its letters leave upwards, the new ones rise from below ── */
  var setWord = function (i) {
    var txt = items[i].getAttribute('data-word') || '';
    [].forEach.call(word.children, function (old) {
      if (old._out) return; old._out = true; old.classList.add('is-out');
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, reduce ? 0 : 760);
    });
    if (!txt) return;
    var line = el('span', 'f3q-word-l'), k = 0; line.setAttribute('data-w', txt);
    txt.split('').forEach(function (ch) {
      var c = el('span', 'c'), g = el('i');
      if (ch === ' ') { c.style.width = '.24em'; } else { g.textContent = ch; g.style.setProperty('--d', k++); c.appendChild(g); }
      line.appendChild(c);
    });
    fitWord(line); word.appendChild(line);
    void line.offsetWidth; line.classList.add('is-in');
  };

  /* ── choosing ── */
  var show = function (i) {
    if (i === cur && panels[i].classList.contains('is-on')) return;
    var was = cur; cur = i;
    for (var k = 0; k < N; k++) {
      var on = k === i;
      btns[k].setAttribute('aria-current', on ? 'true' : 'false');
      panels[k].classList.toggle('is-on', on); panels[k].classList.toggle('is-was', !on && k === was);
    }
    roll.style.transform = 'translate3d(0,' + (-i * 1.3) + 'em,0)';
    setWord(i);
  };
  var turnTo = function (target) { tpos = target; show(mod(target)); kick(); };
  var step = function (by) { turnTo(Math.round(tpos) + by); };
  var pick = function (i) { turnTo(i + N * Math.round((tpos - i) / N)); };   // the short way round

  btns.forEach(function (b, i) {
    b.addEventListener('click', function () {
      pick(i);
      /* on a phone the list lies under the ring: bring the ring back into view (the visitor asked for it) */
      var q = stage.getBoundingClientRect();
      if (list.getBoundingClientRect().top > q.top + 10 && q.top < 70) {
        try { window.scrollBy({ top: q.top - 84, behavior: reduce ? 'auto' : 'smooth' }); } catch (err) { window.scrollBy(0, q.top - 84); }
      }
    });
    b.addEventListener('keydown', function (ev) {
      var by = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0; if (!by) return;
      ev.preventDefault(); var n = mod(i + by); btns[n].focus(); pick(n);
    });
  });
  view.addEventListener('keydown', function (ev) {
    var by = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (by) { ev.preventDefault(); step(by); }
  });

  /* ── dragging the ring (mouse or finger; an up-and-down swipe still scrolls the page) ── */
  var down = null;
  stage.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    down = { x: ev.clientX, y: ev.clientY, pos: Math.round(tpos), id: ev.pointerId, moved: false, lx: ev.clientX, lt: performance.now(), v: 0, hit: ev.target };
  });
  window.addEventListener('pointermove', function (ev) {
    if (!down || ev.pointerId !== down.id) return;
    var dx = ev.clientX - down.x, dy = ev.clientY - down.y;
    if (!down.moved) {
      if (Math.abs(dx) < 8) { if (Math.abs(dy) > 14) down = null; return; }
      if (Math.abs(dy) > Math.abs(dx)) { down = null; return; }
      down.moved = true; dragging = true; stage.classList.add('is-drag');
      try { stage.setPointerCapture(down.id); } catch (err) {}
    }
    var now = performance.now(), gap = Math.max(1, now - down.lt);
    down.v = .7 * down.v + .3 * ((ev.clientX - down.lx) / gap); down.lx = ev.clientX; down.lt = now;
    tpos = down.pos - dx / (Rx * .62); kick();
  }, { passive: true });
  var up = function (ev) {
    if (!down || (ev.pointerId !== undefined && ev.pointerId !== down.id)) return;
    var d = down; down = null;
    if (d.moved) {
      dragging = false; stage.classList.remove('is-drag');
      var to = Math.round(tpos - Math.max(-1, Math.min(1, d.v * .9)));
      if (to === d.pos && Math.abs(tpos - d.pos) > .16) to = d.pos + (tpos > d.pos ? 1 : -1);
      turnTo(to);
    } else if (ev.type === 'pointerup') {
      var o = d.hit && d.hit.closest ? d.hit.closest('.f3q-o') : null, i = o ? [].indexOf.call(ring.children, o) : -1;
      if (i > -1 && i !== mod(Math.round(tpos))) pick(i);
    }
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);

  /* ── the ring answers the pointer: it turns a few degrees towards it and the view rises or sinks a little ── */
  if (!reduce && window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    root.addEventListener('pointermove', function (ev) {
      var q = root.getBoundingClientRect(); if (!q.width || !q.height) return;
      var px = Math.max(-1, Math.min(1, (ev.clientX - q.left) / q.width * 2 - 1)), py = Math.max(-1, Math.min(1, (ev.clientY - q.top) / q.height * 2 - 1));
      tlean = -px * .1; ttx = px; tty = py;
    }, { passive: true });
    root.addEventListener('pointerleave', function () { tlean = 0; ttx = 0; tty = 0; });
  }

  /* ── near: load the pictures. On screen: run. Arriving: the ring turns in to its place ── */
  var seen = false;
  var arrive = function () { if (reduce) return; pos = tpos - 1.25; kick(); };
  var shown = function () { var b = root.closest ? root.closest('.fqj') : null; return b ? b.classList.contains('fqj-on') : true; };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) load(); }, { rootMargin: '900px 0px' }).observe(root);
    new IntersectionObserver(function (en) {
      live = en[0].isIntersecting; root.classList.toggle('is-live', live);
      if (live) { load(); kick(); }
    }, { threshold: 0 }).observe(root);
    /* inside the page's zoom join the section is in place before it is shown: wait for the join to show it */
    setInterval(function () {
      if (!live) return; var s = shown();
      if (s && !seen) arrive();
      seen = s;
    }, 120);
  } else { load(); live = true; }
  if (mq) { var onMq = function () { reduce = mq.matches; kick(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }

  if (window.ResizeObserver) new ResizeObserver(measure).observe(stage); else window.addEventListener('resize', measure);
  show(0); measure(); kick();
})();
