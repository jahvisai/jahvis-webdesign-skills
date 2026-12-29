/* SIGNAL kit behaviour. Binds every [data-gl] placeholder on the visible page to a dot view:
   stars (whole viewport), planet, manifesto, services, orrery, warp, shape.
   Needs runtime.js and dots.js before it. */
(function () {
  'use strict';
  var d = document, w = window;
  var RT = w.TahaRT, TD = w.TahaDots;
  if (!RT || !TD) return;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var stage = null, bound = typeof WeakSet !== 'undefined' ? new WeakSet() : null, S = TD.shapes;
  var C = {};
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function displayFont(weight, px) {
    var fam = getComputedStyle(d.documentElement).getPropertyValue('--display').trim() || 'sans-serif';
    return weight + ' ' + px + 'px ' + fam;
  }
  function concat(parts, n) {
    var out = new Float32Array(n * 3), o = 0;
    parts.forEach(function (p, k) {
      var cnt = k === parts.length - 1 ? n - o : Math.round(n * p.share);
      var src = p.make(cnt);
      out.set(src.subarray(0, cnt * 3), o * 3); o += cnt;
    });
    return out;
  }
  function moon(n, x, y, z, r) { var p = S.sphere(n, r); for (var i = 0; i < n; i++) { p[i * 3] += x; p[i * 3 + 1] += y; p[i * 3 + 2] += z; } return p; }
  function shortName() { var s = RT.site || {}; return (s.short_name || s.name || '').trim(); }

  function shapeByName(name, n) {
    switch (name) {
      case 'planet': return S.planet(n);
      case 'sphere': return S.sphere(n);
      case 'globe': return S.globe(n);
      case 'ring': return S.ring(n);
      case 'torus': return S.torus(n);
      case 'galaxy': return S.galaxy(n);
      case 'helix': return S.helix(n);
      case 'bars': return S.bars(n);
      case 'cube': return S.cube(n);
      case 'network': return S.network(n);
      case 'wave': return S.wave(n);
      case 'ground': return S.ground(n);
      case 'orbit': return S.orbit(n, 4);
      case 'columns': return S.columns(n);
      case 'dust': return S.dust(n, 3.2);
      default:
        if (name && name.indexOf('text:') === 0) return S.text(n, name.slice(5), displayFont(800, 200), 5.2);
        return S.sphere(n);
    }
  }

  var binders = {
    planet: function (el) {
      var v = stage.view({ el: el, count: 16000, camZ: 6.3, spin: 0.12, tilt: 0.38, drag: true, palette: [[C.soft, 0.6], [C.brand, 0.28], [C.ink, 0.12]], hot: C.signal });
      var n = v.n;
      var shape = concat([
        { share: 0.7, make: function (k) { return S.planet(k, 1.25); } },
        { share: 0.22, make: function (k) { return S.ring(k, 1.95, 0.22); } },
        { share: 0.05, make: function (k) { return moon(k, 2.6, 0.45, -0.6, 0.16); } },
        { share: 0.03, make: function (k) { return moon(k, -2.2, -0.7, 0.9, 0.1); } }
      ], n);
      var col = new Float32Array(n * 3);
      var ringStart = Math.round(n * 0.7), ringEnd = ringStart + Math.round(n * 0.22);
      for (var i = 0; i < n; i++) { var c = i >= ringStart && i < ringEnd ? C.signal : (Math.random() < 0.3 ? C.brand : C.soft); col.set(c, i * 3); }
      var dust = S.dust(n, 3.4);
      stage.setShapes(v, [dust, { pos: shape, col: col }]);
      setTimeout(function () { stage.goTo(v, 1, 1.8); }, RT.reduce ? 0 : 250);
    },
    manifesto: function (el) {
      var sec = el.closest('.manifesto') || el.parentElement;
      var lines = $$('.mf-line', sec);
      var v = stage.view({ el: el, count: 18000, camZ: 5.6, spin: 0.05, tilt: 0.25, palette: [[C.soft, 0.6], [C.brand, 0.25], [C.ink, 0.15]], hot: C.signal, interactive: true });
      var n = v.n, word = shortName() || 'Hello';
      var list = [S.dust(n, 3.6), S.ground(n), S.galaxy(n), S.text(n, word.length > 14 ? word.split(' ').slice(0, 2).join('\n') : word, displayFont(800, 200), 5.4)];
      stage.setShapes(v, list);
      TD.fontsReady().then(function () { stage.replaceShape(v, 3, S.text(n, word.length > 14 ? word.split(' ').slice(0, 2).join('\n') : word, displayFont(800, 200), 5.4)); });
      var lastLine = -1;
      v.onFrame = function (view) {
        var r = sec.getBoundingClientRect(), vh = w.innerHeight;
        var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
        stage.scrub(view, p * 3);
        view.tilt = 0.25 + (p > 0.62 ? (p - 0.62) * -0.6 : 0);
        view.spin = p > 0.8 ? 0 : 0.05;
        if (p > 0.8) view.rot.y += (Math.round(view.rot.y / 6.2832) * 6.2832 - view.rot.y) * 0.06;
        // one stage per line, plus a last stage where only the name in dots is on screen
        var li = lines.length ? Math.floor(p * (lines.length + 1) * 0.999) : -1;
        if (li >= lines.length) li = -1;
        if (li !== lastLine) { lines.forEach(function (l, k) { l.classList.toggle('is-on', k === li); }); lastLine = li; }
        // readability: the dots sit back while a line is on screen, full strength once only the name is left
        view.alphaTarget = li >= 0 ? 0.42 : 1;
      };
      if (lines[0]) lines[0].classList.add('is-on');
    },
    services: function (el) {
      var sec = el.closest('.svc') || el.parentElement;
      var rows = $$('.svc-row', sec);
      var names = rows.map(function (r, i) { return r.getAttribute('data-shape') || ['helix', 'cube', 'bars', 'network', 'globe', 'torus', 'galaxy', 'wave'][i % 8]; });
      if (!names.length) names = ['sphere'];
      var v = stage.view({ el: el, count: 11000, camZ: 5.6, spin: 0.16, tilt: 0.3, palette: [[C.soft, 0.55], [C.brand, 0.3], [C.signal, 0.15]], hot: C.signal });
      var list = names.map(function (nm) { return shapeByName(nm, v.n); });
      stage.setShapes(v, list);
      if (names.some(function (nm) { return nm.indexOf('text:') === 0; })) TD.fontsReady().then(function () { names.forEach(function (nm, i) { if (nm.indexOf('text:') === 0) stage.replaceShape(v, i, shapeByName(nm, v.n)); }); });
      var fine = false; try { fine = w.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) {}
      function activate(i) { rows.forEach(function (r, k) { r.classList.toggle('is-on', k === i && !fine); }); stage.goTo(v, i, 1.1); }
      rows.forEach(function (r, i) {
        r.addEventListener('mouseenter', function () { stage.goTo(v, i, 1.1); });
        r.addEventListener('focus', function () { stage.goTo(v, i, 1.1); });
      });
      if (!fine && 'IntersectionObserver' in w) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) activate(rows.indexOf(e.target)); }); }, { rootMargin: '-45% 0px -45% 0px' });
        rows.forEach(function (r) { io.observe(r); });
      }
    },
    orrery: function (el) {
      var sec = el.closest('.proc') || el.parentElement;
      var steps = $$('.step', sec);
      var v = stage.view({ el: el, count: 9000, camZ: 6.2, spin: 0.14, tilt: 0.55, palette: [[C.soft, 0.6], [C.brand, 0.3], [C.signal, 0.1]], hot: C.signal });
      var count = Math.max(2, Math.min(6, steps.length || 4));
      var o = S.orbit(v.n, count);
      stage.setShapes(v, [S.dust(v.n, 3), o]);
      setTimeout(function () { stage.goTo(v, 1, 1.6); }, 200);
      var fine = false; try { fine = w.matchMedia('(pointer:fine)').matches; } catch (e) {}
      if ('IntersectionObserver' in w) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { steps.forEach(function (s) { s.classList.toggle('is-on', s === e.target); }); v.spin = 0.14 + steps.indexOf(e.target) * 0.05; } });
        }, { rootMargin: '-40% 0px -40% 0px' });
        steps.forEach(function (s) { io.observe(s); });
        if (!fine) steps.forEach(function (s) { s.classList.add('is-on'); });
      }
    },
    warp: function (el) {
      var sec = el.closest('.launch') || el.parentElement;
      var v = stage.view({ el: el, count: 9000, camZ: 0.8, fov: 70, spin: 0, palette: [[C.soft, 0.55], [C.ink, 0.25], [C.signal, 0.2]], hot: C.signal, interactive: false, sizeMul: 0.8 });
      stage.setShapes(v, [S.tunnel(v.n, 16)]);
      v.flowLen = 16; v.flowSpeed = 2.2;
      var hot = false;
      $$('.btn', sec).forEach(function (b) {
        b.addEventListener('mouseenter', function () { hot = true; });
        b.addEventListener('mouseleave', function () { hot = false; });
      });
      v.onFrame = function (view, dt) { view.flowSpeed += ((hot ? 9 : 2.2) - view.flowSpeed) * Math.min(1, dt * 2.5); view.rot.z += dt * 0.04; };
    },
    shape: function (el) {
      var name = el.getAttribute('data-shape') || 'sphere';
      var v = stage.view({ el: el, count: 9000, camZ: 5.6, spin: 0.14, tilt: 0.3, palette: [[C.soft, 0.6], [C.brand, 0.28], [C.signal, 0.12]], hot: C.signal });
      stage.setShapes(v, [S.dust(v.n, 3.4), shapeByName(name, v.n)]);
      setTimeout(function () { stage.goTo(v, 1, 1.6); }, 200);
      if (name.indexOf('text:') === 0) TD.fontsReady().then(function () { stage.replaceShape(v, 1, shapeByName(name, v.n)); });
    }
  };

  function bind(el) {
    if (bound && bound.has(el)) return;
    var kind = el.getAttribute('data-gl');
    if (!binders[kind]) return;
    if (bound) bound.add(el);
    try { binders[kind](el); } catch (e) { /* a failed view must never break the page */ }
  }
  // views are built when they come within about a screen of the viewport, not all at once
  var near = 'IntersectionObserver' in w ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); bind(e.target); } });
  }, { rootMargin: '100% 0px 100% 0px' }) : null;
  function bindPage() {
    if (!stage) return;
    var page = RT.page() || d;
    $$('[data-gl]', page).forEach(function (el) { if (near) near.observe(el); else bind(el); });
  }

  function init() {
    stage = TD.stage({ blend: 'add' });
    if (!stage) return;
    C.brand = RT.cssColor('--brand'); C.ink = RT.cssColor('--ink'); C.signal = RT.cssColor('--signal');
    C.soft = mix(C.brand, [1, 1, 1], 0.5);
    // background stars across the whole site, gentle scroll parallax
    var stars = stage.view({ count: 2600, camZ: 7, spin: 0.006, fov: 50, palette: [[C.ink, 0.6], [C.soft, 0.4]], interactive: false, alpha: 0.32, swirl: 0, sizeMul: 0.7 });
    stage.setShapes(stars, [S.dust(stars.n, 9)]);
    stars.onFrame = function (v) { v.offset.y = (w.scrollY || 0) * 0.0009; };
    bindPage();
  }
  RT.on('taha:ready', function () { RT.afterEntrance(init); });
  RT.on('taha:route', function () { setTimeout(bindPage, 30); });
})();
