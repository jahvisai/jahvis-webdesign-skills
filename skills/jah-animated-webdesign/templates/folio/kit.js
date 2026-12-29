/* FOLIO kit behaviour: the business as its own magazine (raw WebGL, no libraries).
   Hero: a ring of covers orbits, then collapses into this issue as you scroll.
   Spreads: every section on the page with data-spread="k" turns the issue to spread k.
   The last numbered spread closes the magazine on its back cover.
   Pages are typeset on canvases from each section's own content (label, h2, first paragraph,
   a pull quote, a fact), so nothing has to be drawn by hand. Needs runtime.js before it. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var RT = w.TahaRT;
  if (!RT) return;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var ASPECT = 543 / 420;

  /* ---------- math ---------- */
  function persp(fovy, aspect, near, far) { var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function scl(x, y, z) { return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- shaders ---------- */
  var PAGE_VS = [
    'attribute vec2 aPos;attribute vec2 aUv;',
    'uniform mat4 uProj;uniform mat4 uMV;uniform float uTurn;uniform float uZ0;uniform float uZ1;uniform float uCurl;',
    'varying vec2 vUv;varying vec3 vN;varying float vD;',
    'void main(){',
    '  vUv=aUv;float dd=aPos.x;float th=uTurn*3.14159265;',
    '  float a=clamp(th-uCurl*sin(th)*dd*dd*1.1,0.0,3.14159265);',
    '  vec3 p=vec3(cos(a)*dd,aPos.y,sin(a)*dd*0.9);',
    '  p.z+=mix(uZ0,uZ1,smoothstep(0.35,0.65,uTurn))+sin(th)*0.02;',
    '  vN=normalize(vec3(-sin(a),0.0,cos(a)));vD=dd;',
    '  gl_Position=uProj*uMV*vec4(p,1.0);',
    '}'].join('\n');
  var PAGE_FS = [
    'precision mediump float;',
    'uniform sampler2D uFront;uniform sampler2D uBack;uniform float uOpacity;',
    'varying vec2 vUv;varying vec3 vN;varying float vD;',
    'void main(){',
    '  vec3 N=gl_FrontFacing?vN:-vN;',
    '  vec4 c=gl_FrontFacing?texture2D(uFront,vUv):texture2D(uBack,vec2(1.0-vUv.x,vUv.y));',
    '  float light=0.8+0.2*max(dot(N,normalize(vec3(0.2,0.4,1.0))),0.0);',
    '  float gutter=mix(0.74,1.0,smoothstep(0.0,0.09,vD));',
    '  float edge=mix(1.0,0.94,smoothstep(0.985,1.0,vD));',
    '  gl_FragColor=vec4(c.rgb*light*gutter*edge,uOpacity);',
    '}'].join('\n');
  var COVER_VS = [
    'attribute vec2 aPos;attribute vec2 aUv;',
    'uniform mat4 uProj;uniform mat4 uMV;uniform float uBend;',
    'varying vec2 vUv;varying float vShade;',
    'void main(){vUv=aUv;vec3 p=vec3(aPos,0.0);p.z-=uBend*p.x*p.x;vShade=1.0-uBend*abs(p.x)*0.5;gl_Position=uProj*uMV*vec4(p,1.0);}'].join('\n');
  var COVER_FS = [
    'precision mediump float;',
    'uniform sampler2D uMap;uniform float uOpacity;uniform vec3 uBackColor;',
    'varying vec2 vUv;varying float vShade;',
    'void main(){vec4 c=gl_FrontFacing?texture2D(uMap,vUv):vec4(uBackColor,1.0);gl_FragColor=vec4(c.rgb*vShade,uOpacity*c.a);}'].join('\n');

  /* ---------- typesetting ---------- */
  var COL = {}, FONT = {};
  function css(v) { var c = RT.cssColor(v); return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')'; }
  function f(weight, px, fam, italic) { return (italic ? 'italic ' : '') + weight + ' ' + Math.round(px) + 'px ' + fam; }
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || '').replace(/\s+/g, ' ').trim().split(' '), line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; } else line = test;
    }
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); var l = lines[maxLines - 1]; while (l.length && ctx.measureText(l + '...').width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l.replace(/[\s,.;:]+$/, '') + '...'; }
    lines.forEach(function (ln, k) { ctx.fillText(ln, x, y + k * lh); });
    return y + lines.length * lh;
  }
  function fitFont(ctx, text, weight, fam, maxW, maxPx, italic) {
    var px = maxPx; ctx.font = f(weight, px, fam, italic);
    var wdt = ctx.measureText(text).width;
    if (wdt > maxW) px = Math.max(10, Math.floor(px * maxW / wdt));
    ctx.font = f(weight, px, fam, italic);
    return px;
  }
  function canvas(W) { var c = d.createElement('canvas'); c.width = W; c.height = Math.round(W * ASPECT); return c; }
  function coverImg(ctx, img, x, y, wd, ht) {
    var ir = img.naturalWidth / img.naturalHeight, r = wd / ht, sw, sh, sx, sy;
    if (ir > r) { sh = img.naturalHeight; sw = sh * r; sx = (img.naturalWidth - sw) / 2; sy = 0; } else { sw = img.naturalWidth; sh = sw / r; sx = 0; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, wd, ht);
  }

  function drawCover(W, o) {
    var c = canvas(W), x = c.getContext('2d'), H = c.height, m = W * 0.07;
    x.fillStyle = o.bg; x.fillRect(0, 0, W, H);
    if (o.img) {
      coverImg(x, o.img, 0, H * 0.25, W, H * 0.5);
      var g = x.createLinearGradient(0, H * 0.25, 0, H * 0.75); g.addColorStop(0, o.bg); g.addColorStop(0.22, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, o.bg);
      x.fillStyle = g; x.fillRect(0, H * 0.25, W, H * 0.5);
    }
    x.fillStyle = o.fg; x.textBaseline = 'alphabetic';
    var px = fitFont(x, o.mast, 800, FONT.serif, W - m * 2, W * 0.26);
    x.fillText(o.mast, m, m + px * 0.82);
    var ry0 = m + px * 0.82 + W * 0.03;
    x.fillStyle = o.accent; x.fillRect(m, ry0, W - m * 2, Math.max(3, W * 0.008));
    x.fillStyle = o.fg; x.font = f(600, W * 0.028, FONT.sans);
    x.fillText(o.issueL.toUpperCase(), m, ry0 + W * 0.055);
    var tr = o.issueR.toUpperCase(); x.fillText(tr, W - m - x.measureText(tr).width, ry0 + W * 0.055);
    // headline in the lower third
    x.font = f(700, W * 0.085, FONT.serif);
    var y = o.img ? H * 0.8 : H * 0.48;
    y = wrapText(x, o.head, m, y, W - m * 2, W * 0.09, o.img ? 2 : 4);
    // cover lines
    x.font = f(500, W * 0.032, FONT.sans);
    var ly = Math.max(y + W * 0.04, H * (o.img ? 0.9 : 0.72));
    (o.lines || []).slice(0, o.img ? 1 : 3).forEach(function (ln, k) {
      x.fillStyle = o.accent; x.fillText(String(k + 1).padStart(2, '0'), m, ly + k * W * 0.052);
      x.fillStyle = o.fg; x.fillText(ln, m + W * 0.08, ly + k * W * 0.052);
    });
    // barcode
    x.fillStyle = o.fg;
    var bx = W - m - W * 0.16, by = H - m - W * 0.08;
    for (var i = 0; i < 26; i++) { var bw = (i * 7919 % 3) + 1; x.fillRect(bx + i * W * 0.006, by, bw * W * 0.0018, W * 0.07); }
    return c;
  }
  function runningHead(x, W, m, left, right, fg, rule) {
    x.font = f(600, W * 0.024, FONT.sans); x.fillStyle = fg;
    x.fillText(left.toUpperCase(), m, m + W * 0.02);
    var rt = right.toUpperCase(); x.fillText(rt, W - m - x.measureText(rt).width, m + W * 0.02);
    x.fillStyle = rule; x.fillRect(m, m + W * 0.04, W - m * 2, Math.max(1, W * 0.002));
  }
  function folioNo(x, W, H, m, n, right) { x.font = f(700, W * 0.04, FONT.serif); x.fillStyle = COL.ink; var t = String(n); x.fillText(t, right ? W - m - x.measureText(t).width : m, H - m * 0.6); }
  function drawContent(W, s, pageNo) {
    var c = canvas(W), x = c.getContext('2d'), H = c.height, m = W * 0.08;
    x.fillStyle = COL.paper; x.fillRect(0, 0, W, H);
    runningHead(x, W, m, RT.site.short_name || RT.site.name || '', s.label || '', COL.ink3, COL.rule);
    var y = m + W * 0.16;
    x.fillStyle = COL.brand; x.font = f(400, W * 0.07, FONT.serif, true); x.fillText(String(s.no).padStart(2, '0'), m, y);
    y += W * 0.1;
    x.fillStyle = COL.ink; x.font = f(700, W * 0.075, FONT.serif);
    y = wrapText(x, s.title, m, y, W - m * 2, W * 0.082, 4) + W * 0.03;
    x.fillStyle = COL.brand; x.fillRect(m, y, W * 0.14, Math.max(2, W * 0.006)); y += W * 0.07;
    x.fillStyle = COL.ink2; x.font = f(400, W * 0.033, FONT.sans);
    y = wrapText(x, s.body, m, y, W - m * 2, W * 0.05, s.fact ? 7 : 11) + W * 0.04;
    if (s.fact) {
      x.fillStyle = COL.ink; x.font = f(700, W * 0.15, FONT.serif); x.fillText(s.fact.big, m, Math.max(y + W * 0.12, H - m - W * 0.16));
      x.fillStyle = COL.ink3; x.font = f(500, W * 0.03, FONT.sans); wrapText(x, s.fact.small, m, Math.max(y + W * 0.18, H - m - W * 0.09), W - m * 2, W * 0.042, 2);
    }
    folioNo(x, W, H, m, pageNo, true);
    return c;
  }
  function drawLeft(W, s, pageNo, img) {
    var c = canvas(W), x = c.getContext('2d'), H = c.height, m = W * 0.08;
    x.fillStyle = COL.paper2; x.fillRect(0, 0, W, H);
    if (img) {
      coverImg(x, img, 0, 0, W, H * 0.78);
      x.fillStyle = COL.paper2; x.fillRect(0, H * 0.78, W, H * 0.22);
      x.fillStyle = COL.ink3; x.font = f(600, W * 0.026, FONT.sans); wrapText(x, (s.label || '').toUpperCase(), m, H * 0.78 + W * 0.08, W - m * 2, W * 0.04, 1);
      folioNo(x, W, H, m, pageNo, false);
      return c;
    }
    if (s.pull) {
      x.fillStyle = COL.brand; x.font = f(400, W * 0.32, FONT.serif, true); x.fillText('“', m - W * 0.01, m + W * 0.26);
      x.fillStyle = COL.ink; x.font = f(400, W * 0.07, FONT.serif, true);
      var y = wrapText(x, s.pull, m, m + W * 0.4, W - m * 2, W * 0.085, 7);
      if (s.cite) { x.fillStyle = COL.ink3; x.font = f(600, W * 0.028, FONT.sans); x.fillText(s.cite.toUpperCase(), m, y + W * 0.05); }
    } else {
      x.fillStyle = COL.brand; x.font = f(400, W * 0.62, FONT.serif, true);
      x.fillText(String(s.no).padStart(2, '0'), m - W * 0.02, H * 0.56);
      x.fillStyle = COL.ink; x.font = f(700, W * 0.06, FONT.serif);
      wrapText(x, s.label || '', m, H * 0.7, W - m * 2, W * 0.07, 2);
    }
    folioNo(x, W, H, m, pageNo, false);
    return c;
  }
  function drawBack(W) {
    var c = canvas(W), x = c.getContext('2d'), H = c.height, m = W * 0.08, s = RT.site;
    x.fillStyle = COL.ink; x.fillRect(0, 0, W, H);
    x.fillStyle = COL.brand; x.fillRect(0, H - W * 0.06, W, W * 0.06);
    x.fillStyle = COL.paper; x.font = f(600, W * 0.028, FONT.sans); x.fillText('BACK COVER', m, m + W * 0.03);
    x.font = f(700, W * 0.1, FONT.serif);
    var y = wrapText(x, s.phone ? 'Call ' + s.phone : (s.name || ''), m, H * 0.36, W - m * 2, W * 0.11, 3);
    x.font = f(400, W * 0.034, FONT.sans); x.fillStyle = COL.paper;
    if (s.address) y = wrapText(x, s.address, m, y + W * 0.05, W - m * 2, W * 0.048, 3);
    (s.hours || []).slice(0, 7).forEach(function (h, k) { x.globalAlpha = 0.7; x.fillText(String(h).slice(0, 44), m, y + W * 0.08 + k * W * 0.044); x.globalAlpha = 1; });
    var px = fitFont(x, (s.short_name || s.name || '').toUpperCase(), 800, FONT.serif, W - m * 2, W * 0.12);
    x.fillText((s.short_name || s.name || '').toUpperCase(), m, H - W * 0.06 - m * 0.7);
    return c;
  }
  function shadowCanvas() { var c = d.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(20,25,35,.38)'); gr.addColorStop(1, 'rgba(20,25,35,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; }

  /* ---------- content from the page ---------- */
  function spreadInfo(page) {
    var map = {};
    $$('[data-spread]', page).forEach(function (sec) {
      var k = parseInt(sec.getAttribute('data-spread'), 10);
      if (!isFinite(k) || map[k]) return;
      var h = sec.querySelector('h1,h2,.h2,.h1');
      var p = sec.querySelector('.lede, .body p, p:not(.kicker):not(.sec__no):not(.cover__kicker)');
      var pull = sec.querySelector('[data-pull], .pull');
      var fact = sec.querySelector('.fact');
      map[k] = {
        no: k, el: sec,
        label: sec.getAttribute('data-folio') || (sec.querySelector('.sec__no span') || {}).textContent || '',
        title: h ? h.textContent.replace(/\s+/g, ' ').trim() : '',
        body: p ? p.textContent.replace(/\s+/g, ' ').trim() : '',
        pull: pull ? (pull.getAttribute('data-pull') || (pull.childNodes[0] && pull.childNodes[0].textContent) || pull.textContent).replace(/\s+/g, ' ').trim() : '',
        cite: pull && pull.querySelector('cite') ? pull.querySelector('cite').textContent.trim() : '',
        fact: fact && fact.querySelector('b') ? { big: fact.querySelector('b').textContent.trim(), small: (fact.querySelector('span') || {}).textContent || '' } : null
      };
    });
    return map;
  }
  function loadImg(url) {
    return new Promise(function (res) {
      if (!url) { res(null); return; }
      var i = new Image(), done = false; i.crossOrigin = 'anonymous';
      var t = setTimeout(function () { if (!done) { done = true; res(null); } }, 3500);
      i.onload = function () { if (done) return; done = true; clearTimeout(t); try { var c = d.createElement('canvas'); c.width = c.height = 2; c.getContext('2d').drawImage(i, 0, 0, 2, 2); c.getContext('2d').getImageData(0, 0, 1, 1); res(i); } catch (e) { res(null); } };
      i.onerror = function () { if (!done) { done = true; clearTimeout(t); res(null); } };
      i.src = url;
    });
  }

  /* ---------- the scene ---------- */
  function start() {
    var home = $('.page[data-page]');
    if (!home || !$('[data-spread]', home)) return;
    var cv = d.createElement('canvas'); cv.className = 'taha-gl'; cv.setAttribute('aria-hidden', 'true');
    var gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }); } catch (e) { gl = null; }
    if (!gl) { root.classList.add('no-webgl'); return; }
    function prog(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); gl.attachShader(p, s); });
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    }
    var PP = prog(PAGE_VS, PAGE_FS), CP = prog(COVER_VS, COVER_FS);
    if (!PP || !CP) { root.classList.add('no-webgl'); return; }
    d.body.insertBefore(cv, d.body.firstChild);
    var loc = function (p, n) { return gl.getUniformLocation(p, n); };
    var PU = {}, CU = {};
    ['uProj', 'uMV', 'uTurn', 'uZ0', 'uZ1', 'uCurl', 'uFront', 'uBack', 'uOpacity'].forEach(function (n) { PU[n] = loc(PP, n); });
    ['uProj', 'uMV', 'uBend', 'uMap', 'uOpacity', 'uBackColor'].forEach(function (n) { CU[n] = loc(CP, n); });

    function grid(segs, x0, x1) {
      var pos = [], uv = [], idx = [], h = ASPECT / 2;
      for (var i = 0; i <= segs; i++) { var t = i / segs, x = x0 + (x1 - x0) * t; pos.push(x, -h, x, h); uv.push(t, 0, t, 1); }
      for (var k = 0; k < segs; k++) { var a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      var g = { pb: gl.createBuffer(), ub: gl.createBuffer(), ib: gl.createBuffer(), n: idx.length };
      gl.bindBuffer(gl.ARRAY_BUFFER, g.pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.ub); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      return g;
    }
    var pageGeo = grid(48, 0, 1), coverGeo = grid(24, -0.5, 0.5);
    function tex(src) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function bindGeo(p, g) {
      var a = gl.getAttribLocation(p, 'aPos'), u = gl.getAttribLocation(p, 'aUv');
      gl.bindBuffer(gl.ARRAY_BUFFER, g.pb); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.ub); gl.enableVertexAttribArray(u); gl.vertexAttribPointer(u, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib);
    }

    // ---- content ----
    COL.paper = css('--paper'); COL.paper2 = css('--paper-2'); COL.ink = css('--ink'); COL.ink2 = css('--ink-2'); COL.ink3 = css('--ink-3'); COL.brand = css('--brand');
    COL.rule = 'rgba(20,23,28,.18)';
    var cs = getComputedStyle(root);
    FONT.serif = cs.getPropertyValue('--serif').trim() || 'Georgia, serif';
    FONT.sans = cs.getPropertyValue('--sans').trim() || 'sans-serif';
    var info = spreadInfo(home), nums = Object.keys(info).map(Number).sort(function (a, b) { return a - b; });
    var K = Math.max(2, nums[nums.length - 1] || 2);
    var W = RT.tier === 'low' ? 512 : 768;
    var s = RT.site || {}, mast = (s.short_name || s.name || 'Issue').toUpperCase();
    var heroH = $('.cover h1, #hero h1', home);
    var heads = [heroH ? heroH.textContent.replace(/\s+/g, ' ').trim() : (s.name || '')].concat(nums.filter(function (k) { return k > 0; }).map(function (k) { return info[k].title; })).filter(Boolean);
    var lines = (s.services || []).slice(0, 6);
    var photos = (s.photos || []).slice(0, 6);
    var city = s.city || '';
    var yr = String(new Date().getFullYear());

    var state = { covers: [], sheets: [], shadow: null, ready: false };
    Promise.all([d.fonts && d.fonts.ready ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })]) : 0].concat(photos.map(loadImg))).then(function (res) {
      var imgs = res.slice(1).filter(Boolean);
      var nCovers = RT.tier === 'low' ? 6 : 9;
      var bgs = [[COL.ink, COL.paper, COL.brand], [COL.brand, COL.paper, COL.ink], [COL.paper2, COL.ink, COL.brand], [COL.paper, COL.ink, COL.brand]];
      for (var i = 0; i < nCovers; i++) {
        var last = i === nCovers - 1, v = last ? bgs[3] : bgs[i % 3];
        var cvs = drawCover(W, {
          bg: v[0], fg: v[1], accent: v[2], mast: mast,
          issueL: last ? (city ? city + ' edition' : 'This issue') : 'No. ' + String(nCovers - i).padStart(2, '0'),
          issueR: last ? yr : (city || yr),
          head: last ? heads[0] : heads[(i % Math.max(1, heads.length - 1)) + 1] || heads[0],
          lines: lines.slice(i % Math.max(1, lines.length)).concat(lines).slice(0, 3),
          img: imgs.length ? imgs[i % imgs.length] : null
        });
        state.covers.push({ tex: tex(cvs), canvas: cvs });
      }
      var coverTex = state.covers[nCovers - 1].tex;
      for (var k = 0; k < K; k++) {
        var front = k === 0 ? coverTex : tex(drawContent(W, info[k] || { no: k, label: '', title: heads[k] || '', body: '' }, k * 2 + 1));
        var nextInfo = info[k + 1] || { no: k + 1, label: '', title: '' };
        var back = k === K - 1 ? tex(drawBack(W)) : tex(drawLeft(W, nextInfo, k * 2 + 2, !nextInfo.pull && imgs.length > 1 ? imgs[(k + 1) % imgs.length] : null));
        state.sheets.push({ front: front, back: back, z0: (K - k) * 0.004, z1: k * 0.004 });
      }
      state.shadow = tex(shadowCanvas());
      state.ready = true;
      tl.build();
    });

    // ---- scroll state ----
    var tl = RT.timeline('data-spread');
    var tv = 0, hero = 0, op = 1, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    w.addEventListener('pointermove', function (e) { ptr.tx = (e.clientX / w.innerWidth) * 2 - 1; ptr.ty = (e.clientY / w.innerHeight) * 2 - 1; }, { passive: true });
    function spreadAt(v) {
      var n = tl.size(); if (!n) return 0;
      var i0 = clamp(Math.floor(v), 0, n - 1), i1 = clamp(i0 + 1, 0, n - 1), fr = v - i0;
      var a = parseFloat(tl.item(i0).key), b = parseFloat(tl.item(i1).key);
      if (!isFinite(a)) a = 0; if (!isFinite(b)) b = a;
      return a + (b - a) * fr;
    }

    var last = performance.now(), time = 0, dpr = Math.min(w.devicePixelRatio || 1, RT.tier === 'high' ? 2 : 1.5);
    var CAMZ = 16, FOV = 30 * Math.PI / 180;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000); last = now; time += RT.reduce ? 0 : dt;
      var cw = cv.clientWidth || w.innerWidth, ch = cv.clientHeight || w.innerHeight;
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var onHome = RT.page() === home;
      if (!state.ready || !onHome) return;
      ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
      var goal = tl.value();
      if (Math.abs(goal - tv) > 1.2) tv = goal - Math.sign(goal - tv);
      tv += RT.reduce ? goal - tv : (goal - tv) * (1 - Math.exp(-dt * 8));
      var spread = spreadAt(tv);
      hero = clamp((w.scrollY || 0) / (w.innerHeight * 0.45), 0, 1);
      var mobile = cw < 1000;
      var fadeM = mobile ? 1 - clamp(((w.scrollY || 0) - ch * 0.18) / (ch * 0.32), 0, 1) : 1;
      // fade out as the last spread section leaves, before any full-bleed closing section covers it
      var spreads = home.querySelectorAll('[data-spread]'), lastSec = spreads[spreads.length - 1];
      var pageEnd = lastSec ? lastSec.getBoundingClientRect().bottom : home.getBoundingClientRect().bottom;
      var fadeEnd = clamp((pageEnd - ch * 0.35) / (ch * 0.3), 0, 1);
      op = fadeM * fadeEnd;
      if (op < 0.01) return;

      var aspect = cw / ch, visH = 2 * CAMZ * Math.tan(FOV / 2), visW = visH * aspect;
      var proj = persp(FOV, aspect, 0.1, 100), view = trans(0, 0, -CAMZ);
      var pw = mobile ? Math.min(visW * 0.36, visH * 0.2 / ASPECT) : Math.min(visW * 0.235, (visH * 0.72) / ASPECT);
      var cx = mobile ? 0 : visW * 0.24, cy = mobile ? visH * 0.24 : -visH * 0.01;
      var N = state.sheets.length;
      var first = clamp(spread, 0, 1), lastT = clamp(spread - (N - 1), 0, 1);
      var open = ease(first) * (1 - ease(lastT));
      var shift = (-pw / 2) * (1 - ease(first)) + (pw / 2) * ease(lastT);
      var magM = mul(trans(cx + shift, cy, 0), mul(rx(-0.08 + ptr.y * 0.06 - (1 - open) * 0.05), mul(ry(ptr.x * 0.1 - 0.12 * (1 - open)), scl(pw, pw, pw))));

      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      var magOp = clamp(hero * 4 - 3, 0, 1) * op;
      // shadow
      gl.useProgram(CP); bindGeo(CP, coverGeo); gl.disable(gl.DEPTH_TEST);
      gl.uniformMatrix4fv(CU.uProj, false, proj);
      if (magOp > 0.01) {
        var sm = mul(view, mul(magM, mul(trans(0.5 * (1 - ease(first)) - 0.5 * ease(lastT), 0, -0.12), scl((1 + open) * 1.25, 1.18, 1))));
        gl.uniformMatrix4fv(CU.uMV, false, sm); gl.uniform1f(CU.uBend, 0); gl.uniform1f(CU.uOpacity, magOp);
        gl.uniform3f(CU.uBackColor, 0.93, 0.92, 0.9);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, state.shadow); gl.uniform1i(CU.uMap, 0);
        gl.drawElements(gl.TRIANGLES, coverGeo.n, gl.UNSIGNED_SHORT, 0);
      }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      // pages
      if (magOp > 0.01) {
        gl.useProgram(PP); bindGeo(PP, pageGeo);
        gl.uniformMatrix4fv(PU.uProj, false, proj); gl.uniformMatrix4fv(PU.uMV, false, mul(view, magM));
        gl.uniform1f(PU.uCurl, 0.55); gl.uniform1f(PU.uOpacity, magOp);
        gl.uniform1i(PU.uFront, 0); gl.uniform1i(PU.uBack, 1);
        for (var i = 0; i < N; i++) {
          var sh = state.sheets[i];
          gl.uniform1f(PU.uTurn, clamp(spread - i, 0, 1)); gl.uniform1f(PU.uZ0, sh.z0); gl.uniform1f(PU.uZ1, sh.z1);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sh.front);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sh.back);
          gl.drawElements(gl.TRIANGLES, pageGeo.n, gl.UNSIGNED_SHORT, 0);
        }
      }
      // covers ring, collapsing onto the closed magazine
      if (hero < 0.999) {
        gl.useProgram(CP); bindGeo(CP, coverGeo);
        gl.uniformMatrix4fv(CU.uProj, false, proj);
        gl.uniform3f(CU.uBackColor, 0.93, 0.92, 0.9);
        var h = ease(hero), nC = state.covers.length;
        var ringR = mobile ? visW * 0.34 : Math.min(visW * 0.34, 7), sz = mobile ? visW * 0.2 : Math.min(visW * 0.098, 1.9), ringY = mobile ? visH * 0.26 : visH * 0.205;
        var spin = time * 0.14 + ptr.x * 0.3;
        var order = [];
        for (var k = 0; k < nC; k++) {
          var a = (k / nC) * Math.PI * 2 + spin;
          var rxp = Math.sin(a) * ringR, rz = Math.cos(a) * ringR * 0.5 - ringR * 0.5;
          var ryp = ringY + Math.sin(a * 2 + time * 0.5) * sz * 0.06 - Math.cos(a) * sz * 0.22;
          // the issue cover lands where the closed magazine's cover is (right of the spine)
          var tx = cx + (k === nC - 1 ? 0 : 0), px = rxp + (tx - rxp) * h, py = ryp + (cy - ryp) * h, pz = rz + (0.02 + k * 0.012 - rz) * h;
          var scale = sz + (pw - sz) * h;
          var ex = (-0.13 + ptr.y * 0.06) * h + 0.06 * (1 - h), ey = a * (1 - h) + (ptr.x * 0.1 - 0.12) * h;
          var o2 = (k === nC - 1 ? 1 : 1 - Math.max(0, h - 0.85) / 0.15) * op;
          order.push({ z: pz, m: mul(view, mul(trans(px, py, pz), mul(rx(ex), mul(ry(ey), scl(scale, scale, scale))))), o: o2, t: state.covers[k].tex, bend: 0.12 * (1 - h) });
        }
        order.sort(function (A, B) { return A.z - B.z; });
        order.forEach(function (c) {
          if (c.o < 0.01) return;
          gl.uniformMatrix4fv(CU.uMV, false, c.m); gl.uniform1f(CU.uBend, c.bend); gl.uniform1f(CU.uOpacity, c.o);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.uniform1i(CU.uMap, 0);
          gl.drawElements(gl.TRIANGLES, coverGeo.n, gl.UNSIGNED_SHORT, 0);
        });
      }
    }
    requestAnimationFrame(frame);
  }

  /* folio indicator: page number and section name of whatever is on screen */
  function folio() {
    var el = $('.folio'); if (!el || !('IntersectionObserver' in w)) return;
    var n = $('.folio__n', el), t = $('.folio__t', el);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var sec = e.target, k = parseInt(sec.getAttribute('data-spread'), 10);
        if (n) n.textContent = isFinite(k) ? String(k * 2 + 1).padStart(2, '0') : '';
        if (t) t.textContent = sec.getAttribute('data-folio') || '';
        el.classList.toggle('is-on', !sec.classList.contains('cover'));
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    $$('[data-folio]').forEach(function (s) { io.observe(s); });
    RT.on('taha:route', function (e) { if (e.page !== ($('.page[data-page]') || {}).getAttribute('data-page')) el.classList.remove('is-on'); });
  }

  RT.on('taha:ready', function () {
    folio();
    RT.afterEntrance(function () { try { start(); } catch (e) { root.classList.add('no-webgl'); } });
  });
})();
