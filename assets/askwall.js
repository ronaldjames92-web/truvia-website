/* The free assessment as a turning wall (sample: home-askwall.html). Plain WebGL 2, no library.

   The wall is a row of tall slats. One side carries the question on the brand blue, the other carries the answer on
   a photograph. The page's own script (scenes, "the question") still swings the plane and decides which line shows
   where; this file reads that and turns each slat over as the plane passes it, so the plane drives the wall.
   · the plane is drawn as solid brass and throws its shadow on the wall
   · a mouse moving across the wall stirs the slats it passes, and the view shifts a little with it
   · arriving, the slats close into the wall; leaving, they open and the view goes through them into the answers
   One unit is one CSS pixel and the face of the closed wall lies at depth 0, so what is painted on it sits exactly
   where the page's own text is. It draws only while something moves. If anything fails the section stays as it was. */
(function () {
  'use strict';
  var r = document.getElementById('ask'); if (!r) return;
  var mm = window.matchMedia ? function (q) { return window.matchMedia(q).matches; } : function () { return false; };
  if (mm('(prefers-reduced-motion: reduce)') || !('IntersectionObserver' in window)) return;
  var stage = r.querySelector('.qw-stage'), A = r.querySelector('.qw-a'), B = r.querySelector('.qw-b'), pend = r.querySelector('.qw-pend'),
      plane = r.querySelector('.qw-pl'), sub = r.querySelector('.qw-sub'), ph = plane && plane.querySelector('path');
  if (!stage || !A || !B || !pend || !ph || !sub) return;

  /* the photographs: hv = where the shore lies in the picture, fu = what to keep in the middle on a narrow screen */
  var PH = [
    { s: 'uploads/hero/au-bg-', hv: .675, fu: .255 },
    { s: 'uploads/hero/ca-bg-', hv: .955, fu: .39 },
    { s: 'uploads/hero/nz-bg-', hv: .97, fu: .6 }
  ];
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, sm = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var cv, gl, pW, pP, pB, uW, uP, uB, tText, tPl, tPh = [], iBuf, slats = [], n = 0, pitch = 56, thick = 10;
  var W = 0, H = 0, sH = 0, top = 0, bot = 0, D = 1500, dpr = 1, narrow = false, geo = {}, cur = 0;
  var ease = 1, slow = 0, vis = false, raf = 0, last = 0, ready = false, dirty = true, mx = 0, my = 0, tx = 0, ty = 0, hx = -1e4, hv = 0, spin = 0, lastTh = 0, om = 0, sig = '';

  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  /* every point is seen from an eye that can step sideways (e.xy) and go through the wall (push) */
  var CAM = 'uniform vec2 uR;uniform vec3 uE;uniform float uPush;\n' +
    'vec4 cam(vec3 p){float z=p.z+uPush,w=uE.z-z;vec2 s=uE.xy*w+(p.xy-uE.xy)*uE.z;float n=24.,f=uE.z+1400.;return vec4(s/(uR*.5),((f+n)*w-2.*f*n)/(f-n),w);}\n';
  var PSH = 'uniform sampler2D uPl;uniform vec3 uPos;uniform vec2 uRot;uniform vec2 uPiv;uniform float uSz,uZ;\n' +
    /* how much of the lamp the plane and its thread keep off this point of the wall */
    'float shade(vec3 w){float d=uZ-w.z;vec2 q=w.xy+vec2(-.34,.46)*d-uPos.xy;q=vec2(q.x*uRot.x+q.y*uRot.y,-q.x*uRot.y+q.y*uRot.x);' +
    'vec2 t=vec2(q.x,-q.y)/uSz+.5;float s=0.;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)s=smoothstep(-.085,.075,texture(uPl,t).r);' +
    'vec2 a=uPiv-uPos.xy,g=w.xy+vec2(-.34,.46)*d-uPos.xy;float h=clamp(dot(g,a)/dot(a,a),0.,1.);float l=length(g-a*h);return 1.-(1.-(1.-.52*s)*(1.-.2*(1.-smoothstep(0.,7.,l))))*uPos.z;}\n';
  var VW = HEAD + CAM + 'layout(location=0)in vec3 p;layout(location=1)in vec3 nn;layout(location=2)in vec2 i;uniform vec3 uS;out vec3 vN,vW;out vec2 vF;out float vE;flat out int vK;\n' +
    'void main(){vec3 q=p*uS*.5;float c=cos(i.y),s=sin(i.y);vec3 w=vec3(q.x*c+q.z*s+i.x,q.y,-q.x*s+q.z*c-uS.z*.5);' +
    'vN=vec3(nn.x*c+nn.z*s,nn.y,-nn.x*s+nn.z*c);vW=w;vE=p.x;vK=nn.z>.5?0:nn.z<-.5?1:2;vF=vec2(i.x+(vK==1?-q.x:q.x),q.y);gl_Position=cam(w);}';
  var FW = HEAD + PSH + 'in vec3 vN,vW;in vec2 vF;in float vE;flat in int vK;out vec4 o;uniform sampler2D uTx,uIm;uniform vec2 uR;uniform vec3 uE;uniform vec4 uPh;uniform vec4 uY;uniform float uFog;uniform vec3 uTB;\n' +
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    /* the brand blue as the rest of the page lays it: lit from the upper left, falling into the navy */
    'vec3 mid(vec2 p){vec2 u=vec2(p.x/uR.x+.5,.5-p.y/uR.y);float t=clamp(u.x*.28+u.y*.72,0.,1.);vec3 a=vec3(.239,.353,.522),b=vec3(.184,.282,.427),c=vec3(.114,.192,.322),d=vec3(.059,.122,.22);' +
    'vec3 k=t<.3?mix(a,b,t/.3):t<.66?mix(b,c,(t-.3)/.36):mix(c,d,(t-.66)/.34);float e=length((vec2(p.x+uR.x*.34,uR.y*.46-p.y))/vec2(max(uR.x*.62,420.),620.));return mix(k,vec3(.518,.62,.776),.44*pow(clamp(1.-e,0.,1.),1.3));}\n' +
    'void main(){vec3 n=normalize(vN);vec3 tg=normalize(vec3(n.z,0.,-n.x));float ed=smoothstep(.86,1.,abs(vE))*sign(vE);if(vK==1)ed=-ed;if(vK<2)n=normalize(n+tg*ed*mix(.22,.6,smoothstep(0.,.25,1.-abs(n.z))));' +
    'vec3 lp=vec3(-uR.x*.3,uR.y*.62,760.),L=normalize(lp-vW),V=normalize(vec3(uE.xy,uE.z)-vW),h=normalize(L+V);' +
    'float df=max(dot(n,L),0.),f0=max(L.z,.05),sp=pow(max(dot(n,h),0.),70.),sb=pow(max(dot(n,normalize(vec3(.72,.1,.69))),0.),26.);vec3 c;\n' +
    'if(vK==2){float g=pow(max(dot(n,normalize(vec3(-.5,.15,.85))),0.),3.);c=mix(vec3(.2,.15,.07),vec3(.847,.745,.486),g)+vec3(1.,.9,.66)*sp*.5;}\n' +
    'else{vec2 tc=vec2(vF.x/uR.x+.5,.5-vF.y/uR.y);vec2 tt=texture(uTx,tc).rg;float y=uR.y*.5-vF.y;float k=.3+.7*min(df/f0,1.25);' +
    'if(vK==0){c=mid(vF);c=mix(c,vec3(1.),tt.r);}' +
    'else{vec2 iu=(vec2(vF.x+uR.x*.5,y)-uPh.xy)/uPh.zw;c=texture(uIm,iu).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16)*1.12;' +
    /* dusk over the headline, full light on the shore, and the water goes down into the navy for the words below */
    'vec3 dk=mix(vec3(.36,.4,.54),vec3(1.),smoothstep(uY.x-30.,uY.x+.55*(uY.y-uY.x),y));c*=dk;float b=smoothstep(uY.y-14.,uY.y+uY.z,y);c=mix(c,c*vec3(.2,.26,.38)+vec3(.02,.045,.09),b*.96);c=mix(c,vec3(.035,.085,.165),smoothstep(uY.y+uY.z*.8,uR.y,y)*.8);' +
    'c=mix(c,uTB,tt.g);}' +
    'c*=k;c+=vec3(.75,.84,1.)*(sb*.34*(1.-abs(n.z)*.75)+sp*.1);c*=1.-.16*smoothstep(.95,1.,abs(vE));c+=vec3(.5,.6,.8)*.04*max(ed*(vK==1?1.:-1.),0.);}\n' +
    'c*=shade(vW);c=mix(c,vec3(.039,.102,.188),clamp(-vW.z/260.,0.,.45));c+=(h21(gl_FragCoord.xy)-.5)*.018;c=mix(c,vec3(.039,.102,.188),uFog);o=vec4(c,1.);}';
  var VB = HEAD + 'out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,.99999,1.);}';
  /* what is behind the wall: deep navy with a low light in it, so an open slat shows depth and not a hole */
  var FB = HEAD + 'in vec2 u;out vec4 o;uniform float uFog;void main(){float e=length((u-vec2(0.,-.1))*vec2(.8,1.1));vec3 c=mix(vec3(.25,.34,.48),vec3(.03,.07,.14),smoothstep(0.,1.1,e));o=vec4(mix(c,vec3(.039,.102,.188),uFog),1.);}';
  /* the plane: a stack of thin layers gives it its thickness; the top one is polished */
  var VP = HEAD + CAM + 'uniform vec3 uPos;uniform vec2 uRot,uPiv;uniform float uSz,uZ,uYaw,uT;uniform int uM;out vec2 t;flat out float ly;out mat3 fr;out vec3 w;\n' +
    'void main(){vec2 c=vec2((gl_VertexID&1)==0?-.5:.5,(gl_VertexID&2)==0?-.5:.5);vec3 q;if(uM==1){vec2 a=uPiv,b=uPos.xy,d=normalize(b-a);q=vec3(mix(a,b,c.y+.5)+vec2(-d.y,d.x)*c.x*uT,0.);t=c+.5;ly=0.;fr=mat3(1.);}' +
    'else{ly=float(gl_InstanceID)/11.;t=vec2(c.x,-c.y)+.5;vec3 l=vec3(c*uSz,(ly-1.)*uT);float cy=cos(uYaw),sy=sin(uYaw);mat3 Y=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy),R=mat3(uRot.x,uRot.y,0.,-uRot.y,uRot.x,0.,0.,0.,1.);fr=Y*R;q=fr*l+vec3(uPos.xy,0.);}' +
    'q.xy=uE.xy*(uZ/uE.z)+q.xy*(1.-uZ/uE.z);w=vec3(q.xy,q.z+uZ);gl_Position=cam(w);}';
  var FP = HEAD + 'in vec2 t;flat in float ly;in mat3 fr;in vec3 w;out vec4 o;uniform sampler2D uPl;uniform vec3 uE,uPos;uniform int uM;\n' +
    /* the room the brass reflects: a soft lamp above, a long window to the left, navy everywhere else */
    'vec3 env(vec3 d){vec3 c=mix(vec3(.05,.07,.11),vec3(.3,.36,.46),smoothstep(-.5,.9,d.y));c+=vec3(1.7,1.6,1.42)*smoothstep(.5,.72,d.y)*smoothstep(.9,.35,abs(d.x+.15));c+=vec3(1.25,1.2,1.1)*smoothstep(.16,.05,abs(d.x+.62))*smoothstep(-.7,-.1,d.y);c+=vec3(.5,.32,.2)*smoothstep(.55,.9,d.x);return c;}\n' +
    'void main(){if(uM==1){float e=1.-abs(t.x*2.-1.);o=vec4(mix(vec3(.55,.45,.26),vec3(1.,.93,.74),t.y*.6+.3),smoothstep(0.,.6,e)*uPos.z);return;}' +
    'vec4 m=texture(uPl,t);float a=smoothstep(-.006,.006,m.r);if(a<.02)discard;vec3 c,V=normalize(uE-w);' +
    'if(ly<.99){c=mix(vec3(.13,.09,.04),vec3(.5,.38,.18),ly*ly);}' +
    'else{vec3 n=normalize(fr*normalize(vec3(m.g,m.b,1.)));vec3 f=vec3(.9,.72,.4);f=mix(f,vec3(1.),pow(1.-max(dot(n,V),0.),5.));c=env(reflect(-V,n))*f+vec3(.16,.12,.055);c=c/(1.+c*.28);}' +
    'o=vec4(c,a*uPos.z);}';

  function prog(v, f) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    var u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < k; i++) { var q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q); }
    return [p, u];
  }
  function tex(unit, wrap, min) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  /* the plane's own outline, measured inward and outward, becomes a rounded solid: red = distance to the edge, green and blue = slope */
  function plate() {
    var N = 320, c = document.createElement('canvas'); c.width = c.height = N; var x = c.getContext('2d', { willReadFrequently: true });
    x.scale(N / 100, N / 100); x.translate(50, 50); x.scale(.86, .86); x.rotate(Math.PI / 2); x.translate(-50, -50); x.fill(new Path2D(ph.getAttribute('d')));
    var im = x.getImageData(0, 0, N, N).data, BIG = 1e9;
    var edt = function (inside) {
      var f = new Float64Array(N * N), i, j; for (i = 0; i < N * N; i++) { var a = im[i * 4 + 3] / 255; if (!inside) a = 1 - a; f[i] = a <= 0 ? 0 : a >= 1 ? BIG : a * a; }
      var d1 = function (g) {
        var o = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1), k = 0, q, s; z[0] = -BIG; z[1] = BIG;
        for (q = 1; q < N; q++) { s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (k > 0 && s <= z[k]) { k--; s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = BIG; }
        for (k = 0, q = 0; q < N; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; } return o;
      };
      var col = new Float64Array(N); for (i = 0; i < N; i++) { for (j = 0; j < N; j++) col[j] = f[j * N + i]; var e = d1(col); for (j = 0; j < N; j++) f[j * N + i] = e[j]; }
      for (j = 0; j < N; j++) f.set(d1(f.slice(j * N, j * N + N)), j * N);
      return f;
    };
    var fi = edt(true), fo = edt(false), d = new Float32Array(N * N), h = new Float32Array(N * N), R = N * .062, i, j, p;
    for (i = 0; i < N * N; i++) { d[i] = (Math.sqrt(fi[i]) - Math.sqrt(fo[i])) / N; var k = clamp(d[i] * N / R, 0, 1); h[i] = Math.sqrt(1 - (1 - k) * (1 - k)) * R * .8; }
    for (p = 0; p < 4; p++) { var b = h.slice(); for (j = 1; j < N - 1; j++) for (i = 1; i < N - 1; i++) { var q = j * N + i; h[q] = (b[q] * 2 + b[q - 1] + b[q + 1] + b[q - N] + b[q + N]) / 6; } }
    var out = new Float32Array(N * N * 4);
    for (j = 1; j < N - 1; j++) for (i = 1; i < N - 1; i++) { var m = j * N + i; out[m * 4] = d[m]; out[m * 4 + 1] = (h[m - 1] - h[m + 1]) * .5; out[m * 4 + 2] = (h[m + N] - h[m - N]) * .5; out[m * 4 + 3] = 1; }
    for (i = 0; i < N * N; i++) if (!out[i * 4 + 3]) out[i * 4] = -.5;
    tPl = tex(2, gl.CLAMP_TO_EDGE, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, out);
  }

  /* both headlines, painted from the page's own text exactly where the page breaks and places it */
  function paint() {
    var c = document.createElement('canvas'), q = Math.min(dpr, 2); c.width = Math.round(W * q); c.height = Math.round(H * q);
    var x = c.getContext('2d'); x.scale(q, q); x.globalCompositeOperation = 'lighter'; x.textBaseline = 'alphabetic';
    geo.head = 0;
    [[A, '#f00'], [B, '#0f0']].forEach(function (e) {
      var s = getComputedStyle(e[0]), nd = e[0].firstChild, t = nd.data, re = /\S+/g, m; x.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; x.fillStyle = e[1];
      var asc = x.measureText('H').fontBoundingBoxAscent, desc = x.measureText('H').fontBoundingBoxDescent;
      var er = e[0].getBoundingClientRect(), k = er.width / e[0].offsetWidth || 1, ox = e[0].offsetLeft + stage.offsetLeft, oy = e[0].offsetTop + stage.offsetTop + top;   // laid-out place, whatever the scroll is doing to its size
      while ((m = re.exec(t))) {
        var g = document.createRange(); g.setStart(nd, m.index); g.setEnd(nd, m.index + m[0].length); var b = g.getBoundingClientRect();
        var y = (b.top - er.top) / k + oy, hh = b.height / k; x.fillText(m[0].toUpperCase(), (b.left - er.left) / k + ox, y + (hh - asc - desc) / 2 + asc);
        geo.head = Math.max(geo.head, y + hh * .86);
      }
    });
    if (tText) gl.deleteTexture(tText);
    tText = tex(0, gl.CLAMP_TO_EDGE, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  function photo(i, done) {
    var p = PH[i]; if (!p || p.im) return; p.im = new Image(); p.im.decoding = 'async';
    p.im.onload = function () {
      if (!gl || gl.isContextLost()) return;
      tPh[i] = tex(1, gl.MIRRORED_REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p.im); gl.generateMipmap(gl.TEXTURE_2D);
      p.ar = p.im.naturalWidth / p.im.naturalHeight; dirty = true; if (done) done(); wake();
    };
    p.im.src = p.s + (W * dpr > 1300 || (window.devicePixelRatio || 1) >= 2 ? '2400' : '1200') + '.webp';
  }
  function place(p) {   // the shore just above the words, the landmark in view, no edge of the picture on screen
    var yh = geo.sub - (narrow ? 26 : 34), ih = Math.max(W / p.ar * 1.02, yh / p.hv * 1.02), iw = ih * p.ar;
    return [narrow ? clamp(W / 2 - p.fu * iw, W - iw, 0) : (W - iw) / 2, yh - ih * p.hv, iw, ih, yh];
  }

  function size() {
    if (!gl) return;
    var w = r.clientWidth, h = r.offsetHeight, nav = parseFloat(getComputedStyle(r.parentNode).getPropertyValue('--jn-nav')); nav = isFinite(nav) ? nav : 68;
    if (!w || !h) return;
    W = w; sH = h; top = nav; bot = Math.max(0, window.innerHeight - nav - h) + 2; H = h + top + bot; narrow = W <= 860; D = narrow ? 1000 : 1700;
    r.style.setProperty('--qk-t', top + 'px'); r.style.setProperty('--qk-b', bot + 'px');
    dpr = Math.min(window.devicePixelRatio || 1, 2); dpr = Math.min(dpr, Math.sqrt(4.2e6 / (W * H))) * ease;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    pitch = W / Math.round(W / (narrow ? 27 : clamp(W / 27, 38, 66))); thick = narrow ? 6 : 11;
    var k = Math.round(W / pitch) + 6, old = slats; n = k; slats = [];
    for (var i = 0; i < n; i++) slats.push({ x: (i - (n - 1) / 2) * pitch, b: old[i] ? old[i].b : false, t: old[i] ? old[i].t : 0, a: old[i] ? old[i].t : 0, v: 0 });
    gl.bindBuffer(gl.ARRAY_BUFFER, iBuf); gl.bufferData(gl.ARRAY_BUFFER, n * 8, gl.DYNAMIC_DRAW); geo.data = new Float32Array(n * 2);
    geo.sub = sub.offsetTop + top; geo.bh = narrow ? 44 : 70;
    geo.px = stage.offsetLeft + stage.clientWidth / 2; geo.py = stage.offsetTop + top;
    paint(); dirty = true; wake();
  }

  /* which line the page shows at each place: read from the two headlines' own clipping */
  var cutX = function (el) {   // [side, x]: side 0 = all of it, -1 = left of x, 1 = right of x, null = none of it
    if (el.style.visibility === 'hidden') return null;
    var c = el.style.clipPath || el.style.webkitClipPath || ''; if (c.indexOf('polygon') < 0) return [0, 0];
    var q = c.slice(c.indexOf('(') + 1).split(','), l = parseFloat(q[0]) < -3000, a = parseFloat(l ? q[1] : q[0]), b = parseFloat(l ? q[2] : q[3]);
    return [l ? -1 : 1, (a + b) / 2 + el.offsetLeft + stage.offsetLeft - W / 2];
  };

  var fst = null, ast = null, looked = 0;
  function prog01(t) { return t ? (t.animation ? t.animation.progress() : t.progress) : 0; }
  function joins() {   // the two moves of the page this scene takes part in
    if ((fst && ast) || !window.ScrollTrigger || looked > 40) return; looked++;
    window.ScrollTrigger.getAll().forEach(function (s) { var c = s.trigger && s.trigger.classList; if (!c) return; if (!fst && c.contains('fqj')) fst = s; if (!ast && c.contains('akj')) ast = s; });
  }

  function frame(t) {
    raf = 0; if (!ready || !gl) return;
    var gap = t - last, dt = clamp(gap / 1000, 0, .05) || .001; last = t; joins();
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && ease === 1) { slow = 0; ease *= .75; size(); }   // a slow device gets a softer picture, not a jerky one
    var k = 1 - Math.exp(-dt * 5); mx += (tx - mx) * k; my += (ty - my) * k; hv *= Math.exp(-dt * 9);
    var m = /rotate\((-?[\d.]+)rad\)/.exec(pend.style.transform || ''), th = m ? -parseFloat(m[1]) : 0;
    om += ((th - lastTh) / dt - om) * (1 - Math.exp(-dt * 10)); lastTh = th;
    spin += (clamp(om * .34, -.62, .62) + mx * .16 - spin) * (1 - Math.exp(-dt * 4));
    var pf = prog01(fst), pa = ast ? prog01(ast) : 1, open = sm(.03, .46, pf), push = D * .93 * Math.pow(sm(.1, .6, pf), 1.5), fog = sm(.3, .52, pf);
    var cb = cutX(B), ca = cutX(A), busy = 0, anyB = false, dir = om < 0 ? -1 : 1, i, s, d = geo.data;
    for (i = 0; i < n; i++) {
      s = slats[i]; var b = cb ? (cb[0] === 0 ? !(ca && ca[0] === 0) : cb[0] < 0 ? s.x < cb[1] : s.x > cb[1]) : false;
      if (b !== s.b) { s.b = b; s.t += dir * Math.PI; }
      if (hv) { var e = (s.x - hx) / (pitch * 2.1); s.v += hv * Math.exp(-e * e) * dt * 60; }
      for (var q = 0; q < 2; q++) { s.v += ((s.t - s.a) * 46 - s.v * 9.4) * dt / 2; s.a += s.v * dt / 2; }
      if (Math.abs(s.t - s.a) < .0006 && Math.abs(s.v) < .004) { s.a = s.t; s.v = 0; } else busy = 1;
      if (s.b || s.a !== s.t) anyB = true;
      /* closing on the way in from both sides to the middle, opening on the way out from the middle */
      var u = Math.abs(s.x) / (W / 2), cl = 1 - sm(.56 + .14 * (1 - u), .84 + .14 * (1 - u), pa), op = sm(u * .22, .78 + u * .22, open);
      d[i * 2] = s.x; d[i * 2 + 1] = s.a + (cl * .96 + op) * Math.PI / 2 * (i * 2 < n ? 1 : -1);
    }
    if (!anyB && geo.seen) { geo.seen = false; var nx = (cur + 1) % PH.length; if (tPh[nx]) cur = nx; else photo(nx); } else if (anyB && !busy) geo.seen = true;
    var g2 = [th.toFixed(4), mx.toFixed(3), my.toFixed(3), spin.toFixed(3), pf.toFixed(4), pa.toFixed(4), cur].join();
    if (busy || dirty || g2 !== sig) { sig = g2; dirty = false; draw(th, pf, push, fog, r.classList.contains('is-open')); }
    if (vis) raf = requestAnimationFrame(frame);
  }

  function common(u, th, push, fade) {
    var L = parseFloat(r.style.getPropertyValue('--L')) || 600, P = -parseFloat(pend.style.top) || 400, sz = plane.clientWidth || 110, l = L + sz * .2;
    var x0 = geo.px - W / 2, y0 = H / 2 - (geo.py - P), G = sz * (narrow ? 1.5 : 1.62);
    gl.uniform2f(u.uR, W, H); gl.uniform3f(u.uE, mx * (narrow ? 0 : 150), -my * 70, D); gl.uniform1f(u.uPush, push);
    gl.uniform3f(u.uPos, x0 + Math.sin(th) * l, y0 - Math.cos(th) * l, fade); gl.uniform2f(u.uRot, Math.cos(th), Math.sin(th)); gl.uniform2f(u.uPiv, x0, y0);
    gl.uniform1f(u.uSz, G); gl.uniform1f(u.uZ, narrow ? 46 : 84); gl.uniform1i(u.uPl, 2);
  }
  function draw(th, pf, push, fog, on) {
    var p = PH[cur], im = tPh[cur] || tPh[0]; if (!tPh[cur]) p = PH[0]; if (!im) return;
    var fade = on ? 1 - sm(.0, .14, pf) : 0;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tText); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, im); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tPl);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.useProgram(pB); gl.uniform1f(uB.uFog, fog); gl.bindVertexArray(geo.nil); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.useProgram(pW); common(uW, th, push, fade); gl.uniform3f(uW.uS, pitch - (narrow ? .4 : .6), H + 420, thick); gl.uniform1i(uW.uTx, 0); gl.uniform1i(uW.uIm, 1); gl.uniform1f(uW.uFog, fog);
    var f = place(p); gl.uniform4f(uW.uPh, f[0], f[1], f[2], f[3]); gl.uniform4f(uW.uY, Math.min(geo.head, f[4] - 60), f[4], geo.bh, 0); gl.uniform3f(uW.uTB, 1, .985, .96);
    gl.bindVertexArray(geo.vao); gl.bindBuffer(gl.ARRAY_BUFFER, iBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, geo.data); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
    if (fade > .01) {
      gl.bindVertexArray(geo.nil); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(pP); common(uP, th, push, fade); gl.uniform1f(uP.uYaw, spin);
      gl.uniform1i(uP.uM, 1); gl.uniform1f(uP.uT, 2.6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.uniform1i(uP.uM, 0); gl.uniform1f(uP.uT, narrow ? 8 : 13); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 12);
    }
    if (!geo.shown) { geo.shown = true; r.classList.add('qk-on'); }
  }
  function wake() { if (vis && ready && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function build() {
    cv = document.createElement('canvas'); cv.className = 'qk-c'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return;
    try {
      var a = prog(VW, FW), b = prog(VP, FP), c = prog(VB, FB); pW = a[0]; uW = a[1]; pP = b[0]; uP = b[1]; pB = c[0]; uB = c[1];
      var v = [], f = function (nx, ny, nz, ux, uy, uz) { var wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { v.push(nx + ux * q[0] + wx * q[1], ny + uy * q[0] + wy * q[1], nz + uz * q[0] + wz * q[1], nx, ny, nz); }); };
      f(0, 0, 1, 1, 0, 0); f(0, 0, -1, 1, 0, 0); f(1, 0, 0, 0, 0, 1); f(-1, 0, 0, 0, 0, 1); f(0, 1, 0, 1, 0, 0); f(0, -1, 0, 1, 0, 0);
      geo.nil = gl.createVertexArray(); geo.vao = gl.createVertexArray(); gl.bindVertexArray(geo.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      iBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, iBuf); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 8, 0); gl.vertexAttribDivisor(2, 1);
      plate();
    } catch (e) { gl = null; if (window.console) console.warn('turning wall off:', e.message); return; }
    r.insertBefore(cv, r.firstChild);
    cv.addEventListener('webglcontextlost', function () { r.classList.remove('qk-on'); ready = false; gl = null; });
    var go = function () { size(); photo(0, function () { ready = true; wake(); }); };
    if (document.fonts && document.fonts.load) document.fonts.load('400 100px Anton').then(go, go); else go();
    var rt = 0, re = function () { clearTimeout(rt); rt = setTimeout(size, 120); }; window.addEventListener('resize', re); if (window.ResizeObserver) new ResizeObserver(re).observe(r);
  }

  if (mm('(hover: hover) and (pointer: fine)')) {
    var lx = null, lt = 0;
    r.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var b = r.getBoundingClientRect(); tx = clamp(((e.clientX - b.left) / b.width - .5) * 2, -1, 1); ty = clamp(((e.clientY - b.top) / b.height - .5) * 2, -1, 1);
      if (lx !== null && !plane.classList.contains('is-drag')) hv = clamp(hv + (e.clientX - lx) * .006, -.34, .34); lx = e.clientX; hx = e.clientX - b.left - W / 2; wake();
    });
    r.addEventListener('pointerleave', function () { tx = ty = 0; lx = null; });
  }
  /* made only when the visitor comes near, asleep whenever it is off the screen */
  var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near.disconnect(); build(); } }, { rootMargin: '150% 0px' }); near.observe(r);
  new IntersectionObserver(function (es) { vis = es[0].isIntersecting; wake(); }).observe(r);
})();
