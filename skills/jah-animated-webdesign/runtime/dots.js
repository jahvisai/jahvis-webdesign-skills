/* taha-animated-mockup: TahaDots, a dependency-free WebGL1 dot engine.
   One fixed canvas, many views. A view renders a cloud of glowing dots into the
   screen rect of a DOM element (or the whole viewport). A cloud morphs between
   shapes on the GPU (position, colour and size all blend).
   Used by the "signal" and "counsel" templates. Fails soft: no WebGL means
   html.no-webgl and every call becomes a no-op. Never writes to the console. */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement;
  var RT = w.TahaRT || { tier: 'mid', reduce: false };

  /* ---------- math (column-major mat4) ---------- */
  function persp(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }

  /* ---------- shaders ---------- */
  var VS = [
    'attribute vec3 aFrom;attribute vec3 aTo;attribute vec3 aC0;attribute vec3 aC1;attribute float aS0;attribute float aS1;attribute float aSeed;',
    'uniform mat4 uProj;uniform mat4 uMV;',
    'uniform float uT;uniform float uTime;uniform float uScale;uniform float uAlpha;uniform float uSwirl;uniform float uHover;uniform float uReach;uniform float uCrisp;uniform float uFlow;uniform float uFlowLen;uniform float uSizeMul;',
    'uniform vec3 uPointer;uniform vec3 uHot;',
    'varying vec3 vColor;varying float vAlpha;varying float vCrisp;',
    'void main(){',
    '  float t=uT;',
    '  vCrisp=uCrisp;',
    '  vec3 p=mix(aFrom,aTo,t);',
    '  float k=sin(t*3.14159)*uSwirl;',
    '  p+=vec3(sin(aSeed*12.0+uTime),cos(aSeed*7.0+uTime*1.3),sin(aSeed*3.0+uTime*0.7))*k*0.3;',
    '  p+=vec3(sin(uTime*0.8+aSeed*20.0),cos(uTime*0.7+aSeed*13.0),sin(uTime*0.6+aSeed*5.0))*0.012*(1.0-uCrisp*0.85);',
    '  if(uFlowLen>0.0){p.z=mod(p.z+uFlow+uFlowLen*0.5,uFlowLen)-uFlowLen*0.5;}',
    '  vec3 dd=p-uPointer;',
    '  float push=uHover*(1.0-smoothstep(0.0,uReach,length(dd)));',
    '  p+=normalize(dd+vec3(0.00001))*push*0.3;',
    '  vec4 mv=uMV*vec4(p,1.0);',
    '  float sz=mix(aS0,aS1,t)*uSizeMul;',
    '  gl_PointSize=max(sz*uScale*(1.0+push*1.4)/max(-mv.z,0.05),1.0);',
    '  gl_Position=uProj*mv;',
    '  float tw=0.78+0.22*sin(uTime*2.2+aSeed*40.0);',
    '  vColor=mix(mix(aC0,aC1,t),uHot,push);',
    '  float nearFade=smoothstep(0.15,1.2,-mv.z);',
    '  vAlpha=uAlpha*mix(tw,1.0,uCrisp)*nearFade;',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 vColor;varying float vAlpha;varying float vCrisp;',
    'void main(){',
    '  float r=length(gl_PointCoord-vec2(0.5));',
    '  float glow=1.0-smoothstep(0.1,0.5,r);',
    '  float crisp=1.0-smoothstep(0.34,0.5,r);',
    '  float a=mix(glow,crisp,vCrisp);',
    '  if(a<0.01)discard;',
    '  gl_FragColor=vec4(vColor,a*vAlpha);',
    '}'
  ].join('\n');

  /* ---------- noise ---------- */
  function hash3(x, y, z) {
    var h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  var fade = function (t) { return t * t * (3 - 2 * t); };
  function noise3(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
    var l = function (a, b, t) { return a + (b - a) * t; };
    var c = function (dx, dy, dz) { return hash3(xi + dx, yi + dy, zi + dz); };
    return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
  }
  function fbm(x, y, z) { return noise3(x, y, z) * 0.55 + noise3(x * 2.03, y * 2.03, z * 2.03) * 0.3 + noise3(x * 4.1, y * 4.1, z * 4.1) * 0.15; }

  /* ---------- shapes: each returns Float32Array(n*3); some return {pos,col,size} ---------- */
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var gauss = function () { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; };
  function P(n) { return new Float32Array(n * 3); }
  var shapes = {
    dust: function (n, r) { r = r || 4; var p = P(n); for (var i = 0; i < n; i++) { var u = Math.random() * 2 - 1, t = Math.random() * 6.2832, rr = r * Math.cbrt(Math.random()), s = Math.sqrt(1 - u * u); p[i * 3] = Math.cos(t) * s * rr * 1.5; p[i * 3 + 1] = u * rr; p[i * 3 + 2] = Math.sin(t) * s * rr; } return p; },
    sphere: function (n, r) { r = r || 1.4; var p = P(n), g = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y), th = g * i; p[i * 3] = Math.cos(th) * rr * r; p[i * 3 + 1] = y * r; p[i * 3 + 2] = Math.sin(th) * rr * r; } return p; },
    planet: function (n, r) {
      r = r || 1.35; var p = P(n), i = 0, guard = 0;
      while (i < n && guard < n * 40) {
        guard++;
        var u = Math.random() * 2 - 1, t = Math.random() * 6.2832, s = Math.sqrt(1 - u * u);
        var x = Math.cos(t) * s, y = u, z = Math.sin(t) * s;
        var land = fbm(x * 1.8 + 7, y * 1.8 + 3, z * 1.8 + 11);
        var keep = land > 0.52 ? 0.95 : 0.16;
        if (Math.random() > keep) continue;
        p[i * 3] = x * r; p[i * 3 + 1] = y * r; p[i * 3 + 2] = z * r; i++;
      }
      return p;
    },
    ring: function (n, R, wdt) { R = R || 2.1; wdt = wdt || 0.32; var p = P(n); for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, rr = R + (Math.random() - 0.5) * wdt; p[i * 3] = Math.cos(a) * rr; p[i * 3 + 1] = gauss() * 0.02; p[i * 3 + 2] = Math.sin(a) * rr; } return p; },
    torus: function (n, R, r) { R = R || 1.5; r = r || 0.2; var p = P(n); for (var i = 0; i < n; i++) { var u = Math.random() * 6.2832, v = Math.random() * 6.2832; p[i * 3] = (R + r * Math.cos(v)) * Math.cos(u); p[i * 3 + 1] = r * Math.sin(v); p[i * 3 + 2] = (R + r * Math.cos(v)) * Math.sin(u); } return p; },
    ground: function (n) { var p = P(n), cols = Math.round(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols); for (var i = 0; i < n; i++) { var cx = (i % cols) / (cols - 1), cz = Math.floor(i / cols) / Math.max(1, rows - 1); var x = (cx - 0.5) * 7.5, z = (cz - 0.5) * 5 - 0.5; p[i * 3] = x; p[i * 3 + 1] = -0.9 + Math.sin(x * 1.3) * 0.08 + Math.cos(z * 1.7) * 0.08; p[i * 3 + 2] = z; } return p; },
    wave: function (n) { var p = P(n), cols = Math.round(Math.sqrt(n * 2.4)), rows = Math.ceil(n / cols); for (var i = 0; i < n; i++) { var cx = (i % cols) / (cols - 1), cz = Math.floor(i / cols) / Math.max(1, rows - 1); var x = (cx - 0.5) * 6.4, z = (cz - 0.5) * 2.6; p[i * 3] = x; p[i * 3 + 1] = Math.sin(x * 1.1 + z * 1.6) * 0.42 + Math.cos(z * 2.3) * 0.12; p[i * 3 + 2] = z; } return p; },
    galaxy: function (n) { var p = P(n); for (var i = 0; i < n; i++) { var arm = i % 3, r = Math.pow(Math.random(), 0.7) * 2.6, a = (arm / 3) * 6.2832 + r * 2.1 + gauss() * 0.35 / (0.4 + r); p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = gauss() * 0.14 * (1.4 - Math.min(r, 1.3)); p[i * 3 + 2] = Math.sin(a) * r; } return p; },
    helix: function (n) { var p = P(n); for (var i = 0; i < n; i++) { var t = Math.random(), a = t * Math.PI * 7 + (i % 2) * Math.PI, r = 0.35 + t * 1.05, j = gauss() * 0.04; p[i * 3] = Math.cos(a) * r + j; p[i * 3 + 1] = -1.5 + t * 3 + j; p[i * 3 + 2] = Math.sin(a) * r + j; } return p; },
    bars: function (n) { var p = P(n), hs = [0.7, 1.1, 1.55, 2.1, 2.8]; for (var i = 0; i < n; i++) { if (Math.random() < 0.1) { p.set([rnd(-1.9, 1.9), -1.4, rnd(-0.35, 0.35)], i * 3); continue; } var k = Math.floor(Math.random() * 5), x0 = -1.6 + k * 0.8, h = hs[k], f = Math.random(), x = rnd(-0.25, 0.25), y = rnd(0, h), z = rnd(-0.25, 0.25); if (f < 0.3) z = (z < 0 ? -1 : 1) * 0.25; else if (f < 0.6) x = (x < 0 ? -1 : 1) * 0.25; else if (f < 0.75) y = h; p.set([x0 + x, -1.4 + y, z], i * 3); } return p; },
    cube: function (n, s) { s = s || 1.25; var p = P(n), g = 5; for (var i = 0; i < n; i++) { var ax = Math.floor(Math.random() * 3), side = Math.random() < 0.5 ? -s : s, a = rnd(-s, s), b = rnd(-s, s); if (Math.random() < 0.5) a = -s + (Math.round(((a + s) / (2 * s)) * g) / g) * 2 * s; else b = -s + (Math.round(((b + s) / (2 * s)) * g) / g) * 2 * s; p.set(ax === 0 ? [side, a, b] : ax === 1 ? [a, side, b] : [a, b, side], i * 3); } return p; },
    network: function (n) {
      var p = P(n), nodes = shapes.sphere(11, 1.5), N = 11, i, a, b;
      for (i = 0; i < nodes.length; i++) nodes[i] += gauss() * 0.3;
      var edges = [];
      for (a = 0; a < N; a++) { var ds = []; for (b = 0; b < N; b++) if (a !== b) ds.push([Math.hypot(nodes[a * 3] - nodes[b * 3], nodes[a * 3 + 1] - nodes[b * 3 + 1], nodes[a * 3 + 2] - nodes[b * 3 + 2]), b]); ds.sort(function (x, y) { return x[0] - y[0]; }); ds.slice(0, 3).forEach(function (e) { if (a < e[1]) edges.push([a, e[1]]); }); edges.push([a, N]); }
      var at = function (k) { return k === N ? [0, 0, 0] : [nodes[k * 3], nodes[k * 3 + 1], nodes[k * 3 + 2]]; };
      for (i = 0; i < n; i++) {
        if (Math.random() < 0.45) { var k = Math.floor(Math.random() * (N + 1)), c = at(k), rr = (k === N ? 0.3 : 0.16) * Math.cbrt(Math.random()), u = Math.random() * 2 - 1, t = Math.random() * 6.2832, s = Math.sqrt(1 - u * u); p.set([c[0] + Math.cos(t) * s * rr, c[1] + u * rr, c[2] + Math.sin(t) * s * rr], i * 3); }
        else { var e = edges[Math.floor(Math.random() * edges.length)], A = at(e[0]), B = at(e[1]), q = Math.random(); p.set([A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q], i * 3); }
      }
      return p;
    },
    globe: function (n, r) { r = r || 1.45; var p = P(n); for (var i = 0; i < n; i++) { var lat, lon; if (Math.random() < 0.5) { lat = (Math.round(rnd(-4, 4)) / 4.6) * (Math.PI / 2); lon = Math.random() * 6.2832; } else { lon = (Math.round(rnd(0, 12)) / 12) * 6.2832; lat = rnd(-1, 1) * (Math.PI / 2); } p[i * 3] = Math.cos(lat) * Math.cos(lon) * r; p[i * 3 + 1] = Math.sin(lat) * r; p[i * 3 + 2] = Math.cos(lat) * Math.sin(lon) * r; } return p; },
    orbit: function (n, count) { count = count || 4; var p = P(n); for (var i = 0; i < n; i++) { var k = i % (count + 1); if (k === count) { var u = Math.random() * 2 - 1, t = Math.random() * 6.2832, s = Math.sqrt(1 - u * u), rr = 0.32 * Math.cbrt(Math.random()); p.set([Math.cos(t) * s * rr, u * rr, Math.sin(t) * s * rr], i * 3); continue; } var R = 0.75 + k * 0.48, a = Math.random() * 6.2832; if (Math.random() < 0.18) { var ba = k * 1.9 + 0.6, br = 0.09 * Math.cbrt(Math.random()), bu = Math.random() * 6.2832; p.set([Math.cos(ba) * R + Math.cos(bu) * br, gauss() * br, Math.sin(ba) * R + Math.sin(bu) * br], i * 3); } else p.set([Math.cos(a) * R, gauss() * 0.012, Math.sin(a) * R], i * 3); } return p; },
    tunnel: function (n, len) { len = len || 14; var p = P(n); for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, r = 1.3 + Math.random() * 2.4; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r; p[i * 3 + 2] = (Math.random() - 0.5) * len; } return p; },
    columns: function (n) { var p = P(n); for (var i = 0; i < n; i++) { var k = Math.floor(Math.random() * 5), x = -2 + k, a = Math.random() * 6.2832, h = rnd(-1.6, 1.6); p.set([x + Math.cos(a) * 0.18, h, Math.sin(a) * 0.18], i * 3); } return p; },
    /* text sampled from the page's own fonts on a 2D canvas; width in world units */
    text: function (n, word, font, width) {
      width = width || 5.2; font = font || '800 200px sans-serif';
      var cv = d.createElement('canvas'), ctx = cv.getContext('2d');
      ctx.font = font;
      var lines = String(word || '').split('\n');
      var tw = 1; lines.forEach(function (l) { tw = Math.max(tw, ctx.measureText(l).width); });
      var fs = parseFloat((font.match(/(\d+)px/) || [0, 200])[1]);
      var lh = fs * 1.05, W = Math.ceil(tw) + 40, H = Math.ceil(lh * lines.length) + 40;
      cv.width = W; cv.height = H;
      ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      lines.forEach(function (l, k) { ctx.fillText(l, W / 2, 20 + lh * (k + 0.5)); });
      var data; try { data = ctx.getImageData(0, 0, W, H).data; } catch (e) { return shapes.sphere(n); }
      var filled = [];
      for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) filled.push(x, y);
      if (!filled.length) return shapes.sphere(n);
      var p = P(n), sc = width / W;
      for (var i = 0; i < n; i++) { var k = Math.floor(Math.random() * (filled.length / 2)) * 2; p[i * 3] = (filled[k] + Math.random() * 2 - W / 2) * sc; p[i * 3 + 1] = -(filled[k + 1] + Math.random() * 2 - H / 2) * sc; p[i * 3 + 2] = gauss() * 0.06; }
      return p;
    },
    /* halftone grid from a photo (needs CORS). Resolves {pos,col,size} or null. */
    image: function (n, url, width) {
      width = width || 4.6;
      return new Promise(function (res) {
        if (!url) { res(null); return; }
        var img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
        var done = false; var to = setTimeout(function () { if (!done) { done = true; res(null); } }, 6000);
        img.onerror = function () { if (!done) { done = true; clearTimeout(to); res(null); } };
        img.onload = function () {
          if (done) return; done = true; clearTimeout(to);
          try {
            var ar = img.naturalHeight / Math.max(1, img.naturalWidth);
            var cols = Math.max(20, Math.round(Math.sqrt(n / ar))), rows = Math.max(10, Math.round(cols * ar));
            var cv = d.createElement('canvas'); cv.width = cols; cv.height = rows;
            var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, cols, rows);
            var px = ctx.getImageData(0, 0, cols, rows).data;
            var pos = P(n), col = new Float32Array(n * 3), size = new Float32Array(n), cell = width / cols;
            for (var i = 0; i < n; i++) {
              var cIdx = i % (cols * rows), cx = cIdx % cols, cy = Math.floor(cIdx / cols);
              var o = cIdx * 4, r = px[o] / 255, g = px[o + 1] / 255, b = px[o + 2] / 255;
              var L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              var extra = i >= cols * rows;
              pos[i * 3] = (cx - cols / 2 + (extra ? Math.random() : 0.5)) * cell;
              pos[i * 3 + 1] = -(cy - rows / 2 + (extra ? Math.random() : 0.5)) * cell;
              pos[i * 3 + 2] = extra ? gauss() * 0.4 : (L - 0.5) * 0.12;
              var boost = 1.25;
              col[i * 3] = Math.min(1, r * boost); col[i * 3 + 1] = Math.min(1, g * boost); col[i * 3 + 2] = Math.min(1, b * boost);
              // feather the edges so the picture dissolves into the dark instead of ending in a hard box
              var edge = Math.min(cx, cols - 1 - cx, cy, rows - 1 - cy) / Math.max(1, cols * 0.09);
              edge = Math.min(1, edge); edge = edge * edge * (3 - 2 * edge);
              size[i] = extra ? 0.001 : cell * (0.55 + L * 0.9) * (0.15 + 0.85 * edge);
            }
            res({ pos: pos, col: col, size: size });
          } catch (e) { res(null); }
        };
        img.src = url;
      });
    }
  };

  /* ---------- palette painting ---------- */
  function paint(n, pal) {
    var out = new Float32Array(n * 3), total = 0, i, k;
    for (k = 0; k < pal.length; k++) total += pal[k][1];
    for (i = 0; i < n; i++) {
      var r = Math.random() * total, c = pal[0][0];
      for (k = 0; k < pal.length; k++) { r -= pal[k][1]; if (r <= 0) { c = pal[k][0]; break; } }
      out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
    }
    return out;
  }

  /* ---------- stage ---------- */
  var stage = null;
  function createStage(opts) {
    if (stage) return stage;
    opts = opts || {};
    var cv = d.createElement('canvas');
    cv.className = 'taha-gl'; cv.setAttribute('aria-hidden', 'true');
    var gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) { root.classList.add('no-webgl'); return null; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) { root.classList.add('no-webgl'); return null; }
    var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.add('no-webgl'); return null; }
    gl.useProgram(prog);
    (opts.parent || d.body).insertBefore(cv, (opts.parent || d.body).firstChild);
    var A = {}, U = {};
    ['aFrom', 'aTo', 'aC0', 'aC1', 'aS0', 'aS1', 'aSeed'].forEach(function (n) { A[n] = gl.getAttribLocation(prog, n); });
    ['uProj', 'uMV', 'uT', 'uTime', 'uScale', 'uAlpha', 'uSwirl', 'uHover', 'uReach', 'uCrisp', 'uFlow', 'uFlowLen', 'uSizeMul', 'uPointer', 'uHot'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    if (opts.blend === 'normal') gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);

    var maxDpr = RT.tier === 'high' ? 2 : RT.tier === 'mid' ? 1.5 : 1.25;
    var dpr = Math.min(w.devicePixelRatio || 1, maxDpr);
    var views = [], ptr = { x: -9999, y: -9999, fine: false }, lost = false;
    try { ptr.fine = w.matchMedia('(pointer:fine)').matches; } catch (e) {}
    w.addEventListener('pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });
    d.addEventListener('pointerleave', function () { ptr.x = ptr.y = -9999; });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; root.classList.add('no-webgl'); });

    function size() {
      var cw = Math.max(1, cv.clientWidth || w.innerWidth), ch = Math.max(1, cv.clientHeight || w.innerHeight);
      var W = Math.round(cw * dpr), H = Math.round(ch * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      return [cw, ch];
    }

    function makeCloud(n, palette) {
      var c = { n: n, from: new Float32Array(n * 3), to: new Float32Array(n * 3), c0: paint(n, palette), c1: null, s0: new Float32Array(n), s1: null, seed: new Float32Array(n), b: {} };
      for (var i = 0; i < n; i++) { c.seed[i] = Math.random(); c.s0[i] = 0.02 + Math.random() * 0.014; }
      c.baseCol = new Float32Array(c.c0); c.baseSize = new Float32Array(c.s0);
      c.c1 = new Float32Array(c.c0); c.s1 = new Float32Array(c.s0);
      ['from', 'to', 'c0', 'c1', 's0', 's1', 'seed'].forEach(function (k) { c.b[k] = gl.createBuffer(); });
      c.dirty = { from: 1, to: 1, c0: 1, c1: 1, s0: 1, s1: 1, seed: 1 };
      return c;
    }
    function upload(c, key) { gl.bindBuffer(gl.ARRAY_BUFFER, c.b[key]); gl.bufferData(gl.ARRAY_BUFFER, c[key], gl.DYNAMIC_DRAW); }
    var ATTR = { from: ['aFrom', 3], to: ['aTo', 3], c0: ['aC0', 3], c1: ['aC1', 3], s0: ['aS0', 1], s1: ['aS1', 1], seed: ['aSeed', 1] };

    /* A view: el (or null = whole viewport) + a morphing cloud. */
    function view(o) {
      o = o || {};
      var n = Math.max(200, Math.round((o.count || 12000) * (RT.tier === 'high' ? 1 : RT.tier === 'mid' ? 0.7 : 0.42)));
      var v = {
        el: o.el || null, n: n, cloud: makeCloud(n, o.palette || [[[0.55, 0.6, 1], 1]]),
        shapes: [], pair: [0, 0], t: 0, anim: null, index: 0,
        camZ: o.camZ || 6, fov: (o.fov || 40) * Math.PI / 180,
        rot: { x: o.rotX || 0, y: o.rotY || 0, z: o.rotZ || 0 }, spin: o.spin == null ? 0.08 : o.spin, tilt: o.tilt || 0,
        offset: { x: o.x || 0, y: o.y || 0 }, scale: o.scale || 1,
        alpha: o.alpha == null ? 1 : o.alpha, alphaTarget: o.alpha == null ? 1 : o.alpha,
        swirl: o.swirl == null ? 1 : o.swirl, crisp: 0, crispTarget: 0, hover: 0, reach: o.reach || 0.6,
        hot: o.hot || [0.83, 1, 0.25], interactive: o.interactive !== false, sizeMul: o.sizeMul || 1,
        flowLen: 0, flow: 0, flowSpeed: 0, drag: !!o.drag, dragVel: 0, onFrame: o.onFrame || null, active: true
      };
      if (v.drag && v.el) {
        var down = false, lx = 0;
        v.el.addEventListener('pointerdown', function (e) { down = true; lx = e.clientX; }, { passive: true });
        w.addEventListener('pointerup', function () { down = false; }, { passive: true });
        w.addEventListener('pointermove', function (e) { if (down) { v.dragVel = (e.clientX - lx) * 0.004; v.rot.y += v.dragVel; lx = e.clientX; } }, { passive: true });
      }
      views.push(v);
      return v;
    }
    /* Shape entries: Float32Array of positions, or {pos,col,size}. */
    function apply(v, slot, shape) {
      var c = v.cloud, pos = shape && shape.pos ? shape.pos : shape;
      var col = shape && shape.col ? shape.col : null, sz = shape && shape.size ? shape.size : null;
      var dst = slot === 0 ? c.from : c.to, dc = slot === 0 ? c.c0 : c.c1, ds = slot === 0 ? c.s0 : c.s1;
      dst.set(pos.length === dst.length ? pos : resize3(pos, c.n));
      dc.set(col && col.length === dc.length ? col : c.baseCol);
      ds.set(sz && sz.length === ds.length ? sz : c.baseSize);
      var k = slot === 0 ? ['from', 'c0', 's0'] : ['to', 'c1', 's1'];
      c.dirty[k[0]] = c.dirty[k[1]] = c.dirty[k[2]] = 1;
    }
    function resize3(src, n) { var o = new Float32Array(n * 3), m = src.length / 3; for (var i = 0; i < n; i++) { var j = (i % m) * 3; o[i * 3] = src[j]; o[i * 3 + 1] = src[j + 1]; o[i * 3 + 2] = src[j + 2]; } return o; }
    function setShapes(v, list) { v.shapes = list.slice(); apply(v, 0, v.shapes[0]); apply(v, 1, v.shapes[0]); v.pair = [0, 0]; v.t = 0; v.index = 0; }
    function replaceShape(v, i, shape) {
      v.shapes[i] = shape;
      if (v.pair[0] === i) apply(v, 0, shape);
      if (v.pair[1] === i) apply(v, 1, shape);
      if (v.pair[0] === -1 && v.index === i) apply(v, 1, shape);
    }
    /* Continuous position along the shape list (scroll-scrubbed). */
    function scrub(v, s) {
      var max = v.shapes.length - 1; if (max < 1) return;
      s = Math.min(Math.max(s, 0), max);
      var i = Math.min(Math.floor(s), max - 1);
      if (v.pair[0] !== i || v.pair[1] !== i + 1) { apply(v, 0, v.shapes[i]); apply(v, 1, v.shapes[i + 1]); v.pair = [i, i + 1]; }
      var t = s - i; v.t = t * t * (3 - 2 * t); v.anim = null; v.index = Math.round(s);
    }
    /* Animate from wherever the dots are now to shape j. */
    function goTo(v, j, dur) {
      if (!v.shapes[j]) return;
      if (j === v.index && v.anim) return;
      if (j === v.index && !v.anim && (v.t >= 1 || v.pair[0] === v.pair[1])) return;
      var c = v.cloud, t = v.t, i;
      for (i = 0; i < c.from.length; i++) c.from[i] = c.from[i] + (c.to[i] - c.from[i]) * t;
      for (i = 0; i < c.c0.length; i++) c.c0[i] = c.c0[i] + (c.c1[i] - c.c0[i]) * t;
      for (i = 0; i < c.s0.length; i++) c.s0[i] = c.s0[i] + (c.s1[i] - c.s0[i]) * t;
      c.dirty.from = c.dirty.c0 = c.dirty.s0 = 1;
      apply(v, 1, v.shapes[j]);
      v.t = 0; v.pair = [-1, -1]; v.index = j;
      v.anim = RT.reduce ? null : { t: 0, dur: dur || 1.2 };
      if (RT.reduce) v.t = 1;
    }

    var last = performance.now(), time = 0, frames = 0, acc = 0, running = true;
    d.addEventListener('visibilitychange', function () { running = !d.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });
    function frame(now) {
      if (!running || lost) return;
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      time += RT.reduce ? 0 : dt;
      frames++; acc += dt;
      if (frames >= 90) { if (acc / frames > 0.026 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); } frames = 0; acc = 0; }
      var sz = size(), cw = sz[0], ch = sz[1];
      gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
      for (var vi = 0; vi < views.length; vi++) {
        var v = views[vi];
        if (v.onFrame) v.onFrame(v, dt, time);
        if (v.anim) { v.anim.t = Math.min(1, v.anim.t + dt / v.anim.dur); var e = v.anim.t; v.t = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; if (v.anim.t >= 1) v.anim = null; }
        v.alpha += (v.alphaTarget - v.alpha) * Math.min(1, dt * 4);
        v.crisp += (v.crispTarget - v.crisp) * Math.min(1, dt * 3);
        if (!v.active || v.alpha < 0.01) continue;
        var rect;
        if (v.el) {
          if (!v.el.offsetParent && v.el.getClientRects().length === 0) continue;
          var r = v.el.getBoundingClientRect();
          rect = { x: r.left, y: r.top, w: r.width, h: r.height };
        } else rect = { x: 0, y: 0, w: cw, h: ch };
        if (rect.w < 2 || rect.h < 2 || rect.y > ch || rect.y + rect.h < 0 || rect.x > cw || rect.x + rect.w < 0) continue;
        var vx = Math.round(rect.x * dpr), vy = Math.round((ch - rect.y - rect.h) * dpr), vw = Math.round(rect.w * dpr), vh = Math.round(rect.h * dpr);
        gl.viewport(vx, vy, vw, vh);
        var sx = Math.max(0, vx), sy = Math.max(0, vy);
        gl.scissor(sx, sy, Math.max(0, Math.min(cv.width, vx + vw) - sx), Math.max(0, Math.min(cv.height, vy + vh) - sy));
        if (!RT.reduce) { v.rot.y += (v.spin + v.dragVel) * dt; v.dragVel *= 0.94; }
        if (v.flowLen) v.flow += v.flowSpeed * dt;
        var aspect = rect.w / rect.h;
        var proj = persp(v.fov, aspect, 0.05, 80);
        var model = mul(rz(v.rot.z), mul(rx(v.rot.x + v.tilt), ry(v.rot.y)));
        var s = v.scale; model = mul(model, new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]));
        var mv = mul(trans(v.offset.x, v.offset.y, -v.camZ), model);
        // pointer in model space on the z=0 plane
        var inside = ptr.fine && v.interactive && ptr.x >= rect.x && ptr.x <= rect.x + rect.w && ptr.y >= rect.y && ptr.y <= rect.y + rect.h;
        v.hover += ((inside ? 1 : 0) - v.hover) * Math.min(1, dt * 5);
        var visH = 2 * v.camZ * Math.tan(v.fov / 2), px = 0, py = 0, pz = 0;
        if (inside) {
          var nx = ((ptr.x - rect.x) / rect.w) * 2 - 1, ny = -(((ptr.y - rect.y) / rect.h) * 2 - 1);
          var wx = (nx * visH * aspect) / 2 - v.offset.x, wy = (ny * visH) / 2 - v.offset.y;
          var cy = Math.cos(-v.rot.y), syy = Math.sin(-v.rot.y), cxr = Math.cos(-(v.rot.x + v.tilt)), sxr = Math.sin(-(v.rot.x + v.tilt));
          var y1 = wy * cxr, z1 = wy * sxr;
          px = (wx * cy + z1 * syy) / s; py = y1 / s; pz = (-wx * syy + z1 * cy) / s;
        }
        var c = v.cloud;
        for (var key in ATTR) {
          if (c.dirty[key]) { upload(c, key); c.dirty[key] = 0; }
          gl.bindBuffer(gl.ARRAY_BUFFER, c.b[key]);
          var loc = A[ATTR[key][0]];
          if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, ATTR[key][1], gl.FLOAT, false, 0, 0); }
        }
        gl.uniformMatrix4fv(U.uProj, false, proj);
        gl.uniformMatrix4fv(U.uMV, false, mv);
        gl.uniform1f(U.uT, v.t);
        gl.uniform1f(U.uTime, time);
        gl.uniform1f(U.uScale, (rect.h * dpr) / (2 * Math.tan(v.fov / 2)));
        gl.uniform1f(U.uAlpha, v.alpha);
        gl.uniform1f(U.uSwirl, v.swirl);
        gl.uniform1f(U.uHover, v.hover);
        gl.uniform1f(U.uReach, v.reach);
        gl.uniform1f(U.uCrisp, v.crisp);
        gl.uniform1f(U.uFlow, v.flow);
        gl.uniform1f(U.uFlowLen, v.flowLen);
        gl.uniform1f(U.uSizeMul, v.sizeMul * (RT.tier === 'low' ? 1.25 : 1));
        gl.uniform3f(U.uPointer, inside ? px : 99, inside ? py : 99, inside ? pz : 99);
        gl.uniform3f(U.uHot, v.hot[0], v.hot[1], v.hot[2]);
        gl.drawArrays(gl.POINTS, 0, c.n);
      }
    }
    requestAnimationFrame(frame);

    stage = { canvas: cv, view: view, setShapes: setShapes, replaceShape: replaceShape, scrub: scrub, goTo: goTo, paint: paint };
    return stage;
  }

  /* Fonts for text shapes: wait for webfonts (max 2.5s) so words are sampled in the brand face. */
  function fontsReady() {
    return Promise.race([d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]);
  }

  w.TahaDots = { stage: createStage, shapes: shapes, paint: paint, fontsReady: fontsReady, fbm: fbm };
})();
