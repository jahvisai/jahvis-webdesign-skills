/* COUNSEL kit behaviour. One fixed particle world behind the page. Every section on the
   visible page with data-form="..." names the formation it holds while it fills the screen;
   between sections the world morphs with the scroll (eased, never lagging far behind).
   Forms: photo (halftone of data-src, or the first photo in the site data), name, monogram,
   text:<short word or number>, nebula, globe, ring, orbit, helix, wave, galaxy, bars,
   network, cube, columns, sphere, ground.
   Optional per section: data-place="right|left|center" (desktop), data-dim="0..1". */
(function () {
  'use strict';
  var d = document, w = window;
  var RT = w.TahaRT, TD = w.TahaDots;
  if (!RT || !TD) return;
  var S = TD.shapes, stage = null, view = null, tl = null;
  var C = {}, keys = [], places = [], widths = [], tv = 0, ready = false;
  /* half-width of a shape in world units (rotating 3D forms use their xz radius) */
  function extent(shape, crisp) {
    var p = shape && shape.pos ? shape.pos : shape, m = 0;
    if (!p) return 2.4;
    for (var i = 0; i < p.length; i += 9) {
      var x = Math.abs(p[i]), r = crisp ? x : Math.sqrt(p[i] * p[i] + p[i + 2] * p[i + 2]);
      if (r > m) m = r;
    }
    return Math.max(0.6, Math.min(m, 4.5));
  }
  var CRISP = { photo: 1, name: 1, monogram: 1, text: 1 };
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function font(weight, px) { return weight + ' ' + px + 'px ' + (getComputedStyle(d.documentElement).getPropertyValue('--display').trim() || 'sans-serif'); }
  function site() { return RT.site || {}; }
  function nameLines() {
    var n = (site().short_name || site().name || '').trim();
    if (n.length <= 12) return n;
    var words = n.split(/\s+/);
    if (words.length === 1) return n;
    var half = Math.ceil(words.length / 2);
    return words.slice(0, half).join(' ') + '\n' + words.slice(half).join(' ');
  }
  function initials() {
    var n = (site().short_name || site().name || '').replace(/[^A-Za-z0-9 &]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return (n.length > 1 ? n[0][0] + n[1][0] : (n[0] || 'A').slice(0, 2)).toUpperCase();
  }
  function kindOf(key) { return String(key || 'nebula').split(':')[0]; }
  function isCrisp(key) { return !!CRISP[kindOf(key)]; }

  function shapeFor(key, n) {
    var k = kindOf(key), arg = String(key || '').slice(k.length + 1);
    switch (k) {
      case 'name': return S.text(n, nameLines(), font(700, 200), 5);
      case 'monogram': return S.text(n, initials(), font(700, 260), 3.2);
      case 'text': return S.text(n, arg || initials(), font(700, 240), Math.min(5.2, 1.2 + arg.length * 0.75));
      case 'nebula': return S.dust(n, 4.6);
      case 'globe': return S.globe(n, 1.6);
      case 'ring': return S.ring(n, 1.9, 0.5);
      case 'orbit': return S.orbit(n, 4);
      case 'helix': return S.helix(n);
      case 'wave': return S.wave(n);
      case 'galaxy': return S.galaxy(n);
      case 'bars': return S.bars(n);
      case 'network': return S.network(n);
      case 'cube': return S.cube(n);
      case 'columns': return S.columns(n);
      case 'ground': return S.ground(n);
      case 'sphere': return S.sphere(n, 1.5);
      case 'photo': return S.text(n, initials(), font(700, 260), 3.2);
      default: return S.dust(n, 4.6);
    }
  }

  function placeFor(item) {
    var el = item.el, p = el.getAttribute('data-place');
    if (!p) p = el.classList.contains('is-right') ? 'left' : el.classList.contains('is-center') ? 'center' : (el.classList.contains('statement') || el.classList.contains('sec') ? 'center' : 'right');
    var dim = parseFloat(el.getAttribute('data-dim'));
    if (!isFinite(dim)) dim = p === 'center' ? 0.55 : 1;
    return { side: p === 'right' ? 1 : p === 'left' ? -1 : 0, dim: dim, crisp: isCrisp(item.key) ? 1 : 0 };
  }

  function photoUrl(item) {
    var src = item.el.getAttribute('data-src');
    if (src) return src;
    var ph = site().photos || [];
    return ph[0] || null;
  }

  function build() {
    if (!view) return;
    tl.build();
    var n = tl.size();
    keys = []; places = []; widths = [];
    var list = [];
    for (var i = 0; i < n; i++) { var it = tl.item(i), sh = shapeFor(it.key, view.n); keys.push(it.key); places.push(placeFor(it)); list.push(sh); widths.push(kindOf(it.key) === 'photo' ? 2.4 : extent(sh, isCrisp(it.key))); }
    if (!list.length) { keys = ['nebula']; places = [{ side: 0, dim: 0.5, crisp: 0 }]; widths = [4.5]; list = [S.dust(view.n, 4.6)]; }
    if (list.length === 1) list.push(list[0]);
    stage.setShapes(view, list);
    tv = tl.value();
    var gen = (build.gen = (build.gen || 0) + 1);
    keys.forEach(function (k, i) {
      if (kindOf(k) === 'photo') {
        S.image(view.n, photoUrl(tl.item(i)), 4.8).then(function (res) { if (res && gen === build.gen) stage.replaceShape(view, i, res); });
      }
    });
    TD.fontsReady().then(function () {
      if (gen !== build.gen) return;
      keys.forEach(function (k, i) { var kk = kindOf(k); if (kk === 'name' || kk === 'monogram' || kk === 'text') { var sh = shapeFor(k, view.n); widths[i] = extent(sh, true); stage.replaceShape(view, i, sh); } });
    });
  }

  function onFrame(v, dt) {
    if (!ready || !keys.length) return;
    var goal = tl.value();
    if (Math.abs(goal - tv) > 1.2) tv = goal - Math.sign(goal - tv);
    tv += RT.reduce ? goal - tv : (goal - tv) * (1 - Math.exp(-dt * 8));
    stage.scrub(v, Math.min(tv, Math.max(1, keys.length - 1)));
    var i0 = Math.max(0, Math.min(places.length - 1, Math.floor(tv))), i1 = Math.min(places.length - 1, i0 + 1), f = tv - i0;
    f = f * f * (3 - 2 * f);
    var A = places[i0], B = places[i1] || A;
    var mobile = w.innerWidth < 900;
    var visH = 2 * v.camZ * Math.tan(v.fov / 2), visW = visH * (w.innerWidth / Math.max(1, w.innerHeight));
    var side = A.side + (B.side - A.side) * f, dim = A.dim + (B.dim - A.dim) * f, crisp = A.crisp + (B.crisp - A.crisp) * f;
    var half = (widths[i0] || 2.4) + ((widths[i1] || 2.4) - (widths[i0] || 2.4)) * f;
    // fade the world out once the page has scrolled past its last section (footer)
    var pg = RT.page(), tail = 1;
    if (pg) { var pb = pg.getBoundingClientRect().bottom; tail = Math.max(0.12, Math.min(1, (pb - w.innerHeight * 0.35) / (w.innerHeight * 0.5))); }
    if (mobile) {
      v.offset.x = 0; v.offset.y = visH * 0.17;
      v.scale = Math.min(0.9, (visW * 0.46) / half);
      v.alphaTarget = dim * 0.5 * tail;
    } else {
      var room = Math.abs(side) > 0.5 ? visW * 0.19 : visW * 0.42;
      v.offset.x = side * visW * 0.27; v.offset.y = 0;
      v.scale = Math.min(1.1, room / half);
      v.alphaTarget = dim * tail;
    }
    v.crispTarget = crisp;
    // crisp forms face the camera; 3D forms drift
    if (crisp > 0.5) { var target = Math.round(v.rot.y / 6.2832) * 6.2832; v.rot.y += (target - v.rot.y) * Math.min(1, dt * 3); v.rot.x += (0 - v.rot.x) * Math.min(1, dt * 3); }
    else if (!RT.reduce) { v.rot.y += dt * 0.12; v.rot.x += (0.22 - v.rot.x) * Math.min(1, dt * 2); }
  }

  function init() {
    stage = TD.stage({ blend: 'add' });
    if (!stage) return;
    C.brand = RT.cssColor('--brand'); C.ink = RT.cssColor('--ink');
    C.hi = mix(C.brand, [1, 1, 1], 0.45);
    view = stage.view({ count: 24000, camZ: 6, fov: 40, spin: 0, swirl: 0.8, reach: 0.9, palette: [[C.hi, 0.5], [C.brand, 0.3], [C.ink, 0.2]], hot: mix(C.brand, [1, 1, 1], 0.7) });
    view.onFrame = onFrame;
    tl = RT.timeline('data-form');
    build();
    ready = true;
  }
  RT.on('taha:ready', function () { RT.afterEntrance(init); });
  RT.on('taha:route', function () { if (view) setTimeout(build, 80); });
  RT.on('taha:fonts', function () { if (view && tl) tl.build(); });
})();
