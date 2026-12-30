/* The free assessment as three doorways (sample: home-ask3d.html). No library.

   The plane on its thread is not touched: the page's own script still swings it and wipes the headline. This file
   only makes the place around it answer:
   · the doors and the light on the wall shift a little with the pointer, the near door more than the far one,
     and each door turns a few degrees towards it (a mouse only);
   · the country seen through each door drifts in its opening as the section passes, as a view through a door does;
   · the leaves of the doors stir in the draught of the plane, a moment behind it, and the plane's shadow swings
     across the floor under it.
   One eased value drives each of these. The loop runs only while the section is on screen. With reduced motion
   nothing here runs: the doors stand open (ask3d.css) and the page reads the same. */
(function () {
  'use strict';
  var r = document.getElementById('ask'); if (!r || !r.classList.contains('q3d')) return;
  var set = r.querySelector('.q3d-set'), pend = r.querySelector('.qw-pend'); if (!set) return;
  var mm = window.matchMedia ? function (q) { return window.matchMedia(q).matches; } : function () { return false; };
  if (mm('(prefers-reduced-motion: reduce)')) return;
  var fine = mm('(hover: hover) and (pointer: fine)');
  var DEPTH = [1, .7, .28], SIDE = [1, -1, 1];
  var doors = [].map.call(r.querySelectorAll('.q3d-d'), function (el, i) {
    return { el: el, body: el.querySelector('.q3d-body'), hinge: el.querySelector('.q3d-hinge'), pic: el.querySelector('.q3d-open img'),
      depth: DEPTH[i] || .5, side: SIDE[i] || 1, a: '', b: '', c: '', d: '' };
  });
  var lit = set.querySelector('.q3d-lit'), ps = set.querySelector('.q3d-ps');
  var px = 0, py = 0, tx = 0, ty = 0, sw = 0, vis = false, raf = 0, last = 0, litS = '', psS = '', psO = -1;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var RX = /rotate\((-?[\d.]+)rad\)/;

  function frame(t) {
    raf = 0;
    var dt = clamp((t - last) / 1000, 0, .05) || 0; last = t;
    var k = 1 - Math.exp(-dt * 5);
    px += (tx - px) * k; py += (ty - py) * k;
    var m = pend ? RX.exec(pend.style.transform || '') : null, th = m ? -parseFloat(m[1]) : 0;   // where the plane is on its swing
    sw += (th - sw) * (1 - Math.exp(-dt * 3));                                                   // the draught reaches the doors a moment later
    var b = r.getBoundingClientRect(), H = window.innerHeight || 1;
    var sp = clamp((H - b.top) / (H + b.height), 0, 1) - .5;                                      // -.5 … .5 as the section crosses the screen
    for (var i = 0; i < doors.length; i++) {
      var d = doors[i], s;
      s = 'translate3d(' + (-px * 18 * d.depth).toFixed(2) + 'px,' + (-py * 7 * d.depth).toFixed(2) + 'px,0)';
      if (s !== d.a) { d.a = s; d.el.style.transform = s; }
      if (d.body) { s = 'y ' + (px * 4.5).toFixed(2) + 'deg'; if (s !== d.b) { d.b = s; d.body.style.rotate = s; } }
      if (d.hinge) { s = 'rotateY(' + (sw * d.side * 6).toFixed(2) + 'deg)'; if (s !== d.c) { d.c = s; d.hinge.style.transform = s; } }
      if (d.pic) { s = (px * 3 * d.depth * d.side).toFixed(2) + '% ' + (-sp * 11).toFixed(2) + '%'; if (s !== d.d) { d.d = s; d.pic.style.translate = s; } }
    }
    if (lit) { var ls = 'translate3d(calc(-50% + ' + (-px * 12).toFixed(2) + 'px),' + (-py * 6).toFixed(2) + 'px,0)'; if (ls !== litS) { litS = ls; lit.style.transform = ls; } }
    if (ps) {
      var on = r.classList.contains('is-open'), L = parseFloat(r.style.getPropertyValue('--L')) || 600, c = Math.cos(th);
      var o = on ? Math.round(clamp(c * c, 0, 1) * 62) / 100 : 0;
      var s2 = 'translate3d(' + (Math.sin(th) * L * .9).toFixed(1) + 'px,0,0) scale(' + (1 + (1 - c) * 1.4).toFixed(3) + ')';
      if (s2 !== psS) { psS = s2; ps.style.transform = s2; }
      if (o !== psO) { psO = o; ps.style.opacity = o; }
    }
    if (vis) raf = requestAnimationFrame(frame);
  }
  function wake() { if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  if (fine) {
    r.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var b = r.getBoundingClientRect(); if (!b.width || !b.height) return;
      tx = clamp(((e.clientX - b.left) / b.width - .5) * 2, -1, 1); ty = clamp(((e.clientY - b.top) / b.height - .5) * 2, -1, 1);
    });
    r.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; wake(); }).observe(r);
  else { vis = true; wake(); }
})();
