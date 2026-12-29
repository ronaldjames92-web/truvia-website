/* Truvia — frame meter (test branch only; remove before go-live). Loaded only when the address ends in ?meter=1.
   While the page is scrolled as usual it notes, screen by screen, how long each frame took on this very phone.
   Nothing is sent anywhere: the result is shown on the page with a Copy button, for the owner to paste to the developer. */
(function () {
  'use strict';
  var map = [], base = [], baseMs = 0, last = 0, lastMove = 0, lastY = -1, worst = [], t0 = performance.now(), vh = window.innerHeight, docH = 0, bottom = false;
  function tops() {
    var seen = {}, m = [];
    [].forEach.call(document.querySelectorAll('section[id], footer'), function (e) {
      var id = e.id || 'footer'; if (seen[id]) return; seen[id] = 1;
      var el = e; while (el.parentNode && el.parentNode !== document.body && el.parentNode.tagName !== 'MAIN') el = el.parentNode;
      var old = null; map.forEach(function (o) { if (o.id === id) old = o; });
      m.push(old ? (old.top = el.getBoundingClientRect().top + window.pageYOffset, old) : { id: id, top: el.getBoundingClientRect().top + window.pageYOffset, n: 0, sum: 0, slow: 0, bad: 0, max: 0, js: 0, lay: 0, sc: 0 });
    });
    m.sort(function (a, b) { return a.top - b.top; }); map = m; docH = document.documentElement.scrollHeight;
  }
  function at(y) { var b = map[0]; for (var i = 0; i < map.length; i++) if (map[i].top <= y + vh * .35) b = map[i]; return b; }
  function med(a) { var s = a.slice().sort(function (x, z) { return x - z; }); return s.length ? s[s.length >> 1] : 0; }
  /* what filled the time: js = the page's own motion script in the frame before, lay = working out sizes and
     positions after it, sc = scroll listeners; the remainder is drawing, films and everything else */
  var restLog = [], lastMove = 0;
  window.addEventListener('scroll', function () { lastMove = performance.now(); }, { passive: true });
  var hooked = false, t1 = 0, pJs = 0, pLay = 0, sc = 0, sc0 = 0, cJs = 0, cLay = 0;
  window.addEventListener('scroll', function (e) { if (e.target === document) sc0 = performance.now(); }, true);
  window.addEventListener('scroll', function () { if (sc0) { sc += performance.now() - sc0; sc0 = 0; } });
  function hook() {
    var g = window.gsap; if (hooked || !g || !g.ticker) return false; hooked = true;
    g.ticker.add(function () { t1 = performance.now(); frame(t1); }, false, true);
    g.ticker.add(function () { var t2 = performance.now(); cJs = t2 - t1; void document.documentElement.offsetHeight; cLay = performance.now() - t2; });
    return true;
  }
  function raf(t) { if (hooked) return; requestAnimationFrame(raf); frame(t); }
  function frame(t) {
    var y = window.pageYOffset, dt = last ? t - last : 0; last = t;
    var js = cJs, lay = cLay, scr = sc; cJs = cLay = sc = 0;
    if (dt > 50 && !document.hidden && restLog.length < 40) { var dh = document.getElementById('dhero'); restLog.push(Math.round((t - t0) / 1000) + 's ' + Math.round(dt) + 'ms' + (lastMove && t - lastMove < 250 ? ' moving' : ' still') + ' y' + Math.round(y) + ' ' + (dh ? dh.getAttribute('data-dest') : '') + ' js' + Math.round(js)); }
    if (y !== lastY) { lastY = y; lastMove = t; }
    if (docH && y + vh >= docH - 320) bottom = true;
    if (!dt || document.hidden) return;
    var moving = t - lastMove < 250;
    if (!moving) { if (base.length < 240) base.push(dt); if (base.length === 30 || base.length === 240) baseMs = med(base); return; }
    if (!map.length) return;
    var b = at(y), unit = baseMs || 16.7;
    b.n++; b.sum += dt; if (dt > b.max) b.max = dt; b.js += js; b.lay += lay; b.sc += scr;
    if (dt > unit * 1.6) b.slow++;
    if (dt > unit * 3.2) { b.bad++; worst.push({ id: b.id, y: Math.round(y), dt: Math.round(dt), s: Math.round((t - t0) / 1000), js: Math.round(js), lay: Math.round(lay), sc: Math.round(scr) }); }
  }
  function seen() { return map.filter(function (m) { return m.n; }).length; }
  function pad(v, n) { v = String(v); while (v.length < n) v = ' ' + v; return v; }
  function report() {
    var ua = navigator.userAgent, os = (/OS (\d+[_\d]*) like Mac/.exec(ua) || /Android ([\d.]+)/.exec(ua) || ['', '?'])[1].replace(/_/g, '.');
    var kind = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh/.test(ua) ? 'iPad/Mac' : /Android/.test(ua) ? 'Android' : 'other';
    var br = /CriOS/.test(ua) ? 'Chrome' : /FxiOS/.test(ua) ? 'Firefox' : /Instagram|FBAN|FBAV/.test(ua) ? 'in-app' : /Safari/.test(ua) ? 'Safari' : '?';
    var hz = baseMs ? Math.round(1000 / baseMs) : 0, vids = [].slice.call(document.querySelectorAll('video'));
    var playing = vids.filter(function (v) { return !v.paused && v.readyState > 2; }).length, started = vids.filter(function (v) { return v.currentTime > 0; }).length;
    var out = 'TRUVIA METER 4\n' + kind + ' ' + os + ' ' + br + '  screen ' + screen.width + 'x' + screen.height + ' @' + (window.devicePixelRatio || 1) + '  view ' + window.innerWidth + 'x' + window.innerHeight +
      '\nat rest: ' + (baseMs ? baseMs.toFixed(1) + ' ms a frame = ' + hz + ' a second' : 'not measured (keep the page still for a moment)') +
      (hz && hz < 45 ? '  << HALF RATE: Low Power Mode?' : '') +
      '\nfilms started ' + started + ' of ' + vids.length + ', playing now ' + playing + '  cores ' + (navigator.hardwareConcurrency || '?') +
      '\ncovered ' + seen() + ' of ' + map.length + ' screens, reached the end: ' + (bottom ? 'yes' : 'NO') +
      '  scroll-timeline: ' + (window.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()') ? 'yes' : 'no') +
      '\nfilm frames dropped/shown: ' + (vids.map(function (v, i) { var q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : null; return q && q.totalVideoFrames ? i + ':' + q.droppedVideoFrames + '/' + q.totalVideoFrames : ''; }).filter(Boolean).join(' ') || 'none') +
      '\nscreen       frames  avg slow bad worst   js  lay   sc\n' +
      map.filter(function (m) { return m.n; }).map(function (m) {
        return (m.id + '            ').slice(0, 12) + pad(m.n, 6) + pad((m.sum / m.n).toFixed(1), 6) + pad(m.slow, 5) + pad(m.bad, 4) + pad(Math.round(m.max), 6) + pad((m.js / m.n).toFixed(1), 6) + pad((m.lay / m.n).toFixed(1), 5) + pad((m.sc / m.n).toFixed(1), 5);
      }).join('\n');
    worst.sort(function (a, b) { return b.dt - a.dt; });
    out += '\nlong frames, moving or still:\n' + (restLog.join('\n') || 'none') + '\n';
    out += '\nworst (ms; js, lay, sc of that frame):\n' + (worst.slice(0, 16).map(function (w) { return w.id.slice(0, 6) + '@' + w.y + '=' + w.dt + '(js' + w.js + ' lay' + w.lay + ' sc' + w.sc + ')/' + w.s + 's'; }).join('\n') || 'none');
    return out;
  }
  function ui() {
    var btn = document.createElement('button'), box = document.createElement('div');
    btn.type = 'button'; btn.textContent = 'Result';
    btn.style.cssText = 'position:fixed;right:0;top:42%;z-index:2147483646;height:44px;padding:0 12px 0 14px;border:0;border-radius:22px 0 0 22px;background:rgba(216,190,124,.92);color:#0A1A30;font:600 12px/1 Poppins,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)';
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:none;background:#06101F;color:#EBE8E8;padding:calc(18px + env(safe-area-inset-top,0px)) 14px 18px;overflow:auto;-webkit-overflow-scrolling:touch';
    box.innerHTML = '<p data-m style="margin:0 0 10px;font:600 15px/1.4 Poppins,system-ui,sans-serif"></p>' +
      '<div style="display:flex;gap:10px;margin:0 0 12px"><button type="button" data-a="copy" style="height:44px;padding:0 20px;border:0;border-radius:8px;background:#D8BE7C;color:#0A1A30;font:600 14px/1 Poppins,system-ui,sans-serif">Copy</button>' +
      '<button type="button" data-a="close" style="height:44px;padding:0 20px;border:1px solid rgba(255,255,255,.4);border-radius:8px;background:none;color:#fff;font:500 14px/1 Poppins,system-ui,sans-serif">Close</button></div>' +
      '<textarea readonly style="width:100%;height:62vh;box-sizing:border-box;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:#000;color:#9FE3A0;padding:10px;font:10.5px/1.4 Menlo,monospace;white-space:pre-wrap;overflow:auto"></textarea>';
    var ta = box.querySelector('textarea'), msg = box.querySelector('[data-m]');
    /* the tab counts the screens covered until the foot of the page has been reached: a result taken before that
       only describes the first screens */
    var label = function () { btn.textContent = bottom ? 'Result \u2713' : 'Test ' + seen() + '/' + (map.length || '?'); btn.style.background = bottom ? 'rgba(216,190,124,.96)' : 'rgba(235,232,232,.9)'; };
    label(); setInterval(label, 400);
    btn.addEventListener('click', function () {
      ta.value = report(); box.style.display = 'block'; e0(box).textContent = 'Copy';
      msg.textContent = bottom ? 'Test complete: tap Copy, then paste it in the chat.' : 'Not finished yet: only ' + seen() + ' of ' + map.length + ' screens tested. Tap Close, scroll slowly right down to the foot of the page, then tap the tab again.';
      msg.style.color = bottom ? '#EBE8E8' : '#F0B46A';
    });
    function e0(b) { return b.querySelector('[data-a="copy"]'); }
    box.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'close') box.style.display = 'none';
      if (a === 'copy') {
        var ok = function () { e.target.textContent = 'Copied'; }, old = function () { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); try { if (document.execCommand('copy')) ok(); } catch (x) {} };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, old); else old();
      }
    });
    document.body.appendChild(btn); document.body.appendChild(box);
  }
  function start() { tops(); ui(); setTimeout(tops, 4000); setInterval(tops, 15000); }
  if (!hook()) { requestAnimationFrame(raf); var hk = setInterval(function () { if (hook()) clearInterval(hk); }, 200); }
  if (document.readyState === 'complete') setTimeout(start, 800); else window.addEventListener('load', function () { setTimeout(start, 800); });
})();
