/* taha-animated-mockup runtime. Shared by every template. Inlined by inline-kit.mjs.
   Reads the site JSON in <script type="application/json" id="taha-site">.
   Exposes window.TahaRT for the template kits. Never logs errors to the console:
   the worker's QA fails a build on any console error. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var reduce = false;
  try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var site = {};
  try { var sj = $('#taha-site'); if (sj) site = JSON.parse(sj.textContent || '{}') || {}; } catch (e) { site = {}; }

  /* ---------- quality tier ---------- */
  function tier() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('q') || ''; } catch (e) {}
    if (q === 'high' || q === 'mid' || q === 'low') return q;
    var cores = navigator.hardwareConcurrency || 4;
    var wv = w.innerWidth;
    if (wv < 760 || cores <= 4) return 'low';
    if (wv >= 1200 && cores >= 8) return 'high';
    return 'mid';
  }

  /* ---------- colours ---------- */
  var probe = null;
  function rgbOf(cssValue) {
    if (!probe) { probe = d.createElement('i'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'; d.body.appendChild(probe); }
    probe.style.color = ''; probe.style.color = cssValue;
    var c = getComputedStyle(probe).color || 'rgb(0,0,0)';
    var m = c.match(/[\d.]+/g) || [0, 0, 0];
    if (/^color\(/.test(c)) return [+m[0], +m[1], +m[2]];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  }
  function cssColor(varName) { return rgbOf('var(' + varName + ')'); }
  function lum(c) {
    var f = function (v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  function contrast(a, b) { var la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  /* Text colour that sits on a filled token: white or near-black, whichever reads better. */
  function setInks() {
    ['--brand', '--signal', '--accent', '--c-accent'].forEach(function (v) {
      var raw = getComputedStyle(root).getPropertyValue(v).trim();
      if (!raw) return;
      var c = cssColor(v);
      var ink = contrast(c, [1, 1, 1]) >= contrast(c, [0.04, 0.05, 0.07]) ? '#ffffff' : '#0b0d12';
      root.style.setProperty(v + '-ink', ink);
    });
  }

  /* ---------- tel / text helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function telHref(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }

  /* ---------- router ---------- */
  var pages = [], current = null;
  function pageFromHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var name = h.split('/')[0];
    for (var i = 0; i < pages.length; i++) if (pages[i].getAttribute('data-page') === name) return pages[i];
    return pages[0] || null;
  }
  function show(page, first) {
    if (!page || page === current) return;
    pages.forEach(function (p) { p.hidden = p !== page; p.classList.remove('is-entering'); });
    current = page;
    if (!first) {
      w.scrollTo(0, 0);
      if (!reduce) { void page.offsetWidth; page.classList.add('is-entering'); }
    }
    var name = page.getAttribute('data-page');
    $$('a[href^="#/"]').forEach(function (a) {
      var target = a.getAttribute('href').replace(/^#\//, '').split('/')[0] || (pages[0] && pages[0].getAttribute('data-page'));
      if (target === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var t = page.getAttribute('data-title');
    var biz = site.name || '';
    d.title = t && page !== pages[0] ? t + ' | ' + biz : (pages[0] && pages[0].getAttribute('data-title-full')) || d.title;
    closeMenu();
    observeReveals(page);
    fitAll();
    var sub = (location.hash || '').replace(/^#\/?/, '').split('/')[1];
    if (sub) { var el = d.getElementById(sub); if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 30); }
    emit('taha:route', { page: name, first: !!first });
  }
  function initRouter() {
    pages = $$('.page[data-page]');
    if (!pages.length) return;
    if (!pages[0].getAttribute('data-title-full')) pages[0].setAttribute('data-title-full', d.title);
    show(pageFromHash(), true);
    w.addEventListener('hashchange', function () {
      var h = location.hash || '';
      if (h === '' || h.charAt(1) === '/') { show(pageFromHash(), false); return; }
    });
    d.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (href.charAt(1) === '/' || href === '#') {
        if (href === '#' || href === '#/') { e.preventDefault(); if (location.hash && location.hash !== '#/') location.hash = '#/'; else if (current !== pages[0]) show(pages[0], false); else w.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
        else if (href === location.hash) { e.preventDefault(); w.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
        closeMenu();
        return;
      }
      var id = href.slice(1);
      var el = id && d.getElementById(id);
      if (el && current && current.contains(el)) {
        e.preventDefault(); closeMenu();
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      for (var i = 0; i < pages.length; i++) {
        if (pages[i].getAttribute('data-page') === id) { e.preventDefault(); location.hash = '#/' + id; return; }
        var inner = d.getElementById(id);
        if (inner && pages[i].contains(inner)) { e.preventDefault(); location.hash = '#/' + pages[i].getAttribute('data-page') + '/' + id; return; }
      }
    });
  }

  /* ---------- header + menu ---------- */
  var hd = null;
  function closeMenu() {
    root.classList.remove('menu-open');
    $$('[data-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  function initHeader() {
    hd = $('[data-header]');
    var lastY = 0;
    w.addEventListener('scroll', function () {
      var y = w.scrollY || 0;
      if (hd) {
        hd.classList.toggle('is-scrolled', y > 24);
        hd.classList.toggle('is-hidden', y > lastY && y > 360 && !root.classList.contains('menu-open'));
      }
      lastY = y;
    }, { passive: true });
    $$('[data-menu]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () {
        var open = !root.classList.contains('menu-open');
        root.classList.toggle('menu-open', open);
        b.setAttribute('aria-expanded', String(open));
      });
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- entrance + words ---------- */
  function splitWords(el) {
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(' ').forEach(function (word, i) {
      if (i > 0) el.appendChild(d.createTextNode(' '));
      var s = d.createElement('span');
      s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = word;
      s.style.transitionDelay = (110 + i * 60) + 'ms';
      el.appendChild(s);
    });
  }

  /* ---------- reveals, counts ---------- */
  var io = null, ioCount = null;
  function observeReveals(scope) {
    var els = $$('[data-reveal],[data-stagger],[data-jv-reveal]', scope);
    if (!('IntersectionObserver' in w) || reduce) { els.forEach(function (el) { el.classList.add('in'); }); $$('[data-count]', scope).forEach(finishCount); return; }
    if (!io) io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { if (!el.classList.contains('in')) io.observe(el); });
    if (!ioCount) ioCount = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); ioCount.unobserve(e.target); } });
    }, { threshold: 0.4 });
    $$('[data-count]', scope).forEach(function (el) { if (!el.getAttribute('data-counted')) ioCount.observe(el); });
  }
  // keeps thousands separators when the page wrote the number with them (27,058)
  function fmt(v, dec, sep) { if (dec > 0) return v.toFixed(dec); var n = Math.round(v); return sep ? n.toLocaleString('en-US') : String(n); }
  function hasSep(el) { if (el.getAttribute('data-sep') == null) el.setAttribute('data-sep', /\d,\d/.test(el.textContent) ? '1' : '0'); return el.getAttribute('data-sep') === '1'; }
  function finishCount(el) { var end = parseFloat(el.getAttribute('data-count')); if (!isFinite(end)) return; el.textContent = fmt(end, +(el.getAttribute('data-decimals') || 0), hasSep(el)); el.setAttribute('data-counted', '1'); }
  function runCount(el) {
    var end = parseFloat(el.getAttribute('data-count')); if (!isFinite(end)) return;
    var dec = +(el.getAttribute('data-decimals') || 0), t0 = performance.now(), dur = 1400, sep = hasSep(el);
    el.setAttribute('data-counted', '1');
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(end * e, dec, sep);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- marquee, fit text, year ---------- */
  function initMarquee() {
    $$('[data-marquee]').forEach(function (m) {
      var t = $('.mq-track', m); if (!t || t.getAttribute('data-dup')) return;
      var kids = Array.prototype.slice.call(t.children);
      kids.forEach(function (k) { var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); t.appendChild(c); });
      t.setAttribute('data-dup', '1');
    });
  }
  function fitAll() {
    $$('[data-fit]').forEach(function (el) {
      if (!el.offsetParent) return;
      var box = el.parentElement; var avail = box.clientWidth - (parseFloat(getComputedStyle(box).paddingLeft) || 0) - (parseFloat(getComputedStyle(box).paddingRight) || 0);
      el.style.fontSize = '100px'; el.style.whiteSpace = 'nowrap'; el.style.display = 'block';
      el.style.width = 'max-content'; // a block is never narrower than its box, so a short word would not grow
      var wd = el.offsetWidth || 1;
      el.style.width = '';
      var max = parseFloat(el.getAttribute('data-fit-max') || '0') || 0;
      var size = Math.max(16, Math.floor((avail / wd) * 100 * 0.98));
      if (max) size = Math.min(size, max);
      el.style.fontSize = size + 'px';
    });
  }

  /* ---------- chat (data-jv-chat) ---------- */
  var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  function hoursFor(dayIdx) {
    var lines = site.hours || [];
    var name = DAYS[dayIdx];
    for (var i = 0; i < lines.length; i++) if (String(lines[i]).toLowerCase().indexOf(name) === 0 || String(lines[i]).toLowerCase().indexOf(name.slice(0, 3)) === 0) return lines[i];
    return null;
  }
  function callLine() {
    return site.phone ? 'Call <a href="' + telHref(site.phone) + '">' + esc(site.phone) + '</a> and we will sort it out.' : 'Send us a message and we will get back to you.';
  }
  function answer(q) {
    var s = q.toLowerCase();
    var hours = site.hours || [];
    var avail = /(availab|opening|slot|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\bat \d)/.test(s);
    if (avail) {
      var day = new Date().getDay();
      if (/tomorrow/.test(s)) day = (day + 1) % 7;
      for (var i = 0; i < 7; i++) if (s.indexOf(DAYS[i]) >= 0) day = i;
      var h = hoursFor(day);
      if (h) return 'Our hours that day: ' + esc(h) + '. I cannot see the live calendar from here, so the fastest way to lock in a time is a quick call. ' + callLine();
      return 'We would be glad to fit you in. ' + callLine();
    }
    if (/hour|open|close|when/.test(s)) return hours.length ? 'Here are our hours:<br>' + hours.map(esc).join('<br>') : 'Hours vary, so give us a ring first. ' + callLine();
    if (/where|address|locat|direction|map|park/.test(s)) {
      if (site.address) return 'You will find us at ' + esc(site.address) + '. <a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(site.address) + '" target="_blank" rel="noopener">Open in Maps</a>';
      return 'We serve ' + esc(site.city || 'the area') + '. ' + callLine();
    }
    if (/price|cost|quote|estimate|how much/.test(s)) return 'Pricing depends on the job, so we quote it properly rather than guess. ' + callLine();
    if (/service|offer|do you|menu|treat|repair|install/.test(s)) {
      var list = (site.services || []).slice(0, 8);
      return list.length ? 'Here is what we do:<br>' + list.map(function (x) { return '&middot; ' + esc(x); }).join('<br>') : 'Ask away, and if it is in our wheelhouse we will say so. ' + callLine();
    }
    if (/book|appoint|call|phone|contact|reserve|schedule/.test(s)) {
      if (site.booking_url) return 'You can book online here: <a href="' + esc(site.booking_url) + '" target="_blank" rel="noopener">Book now</a>. Or ' + callLine().charAt(0).toLowerCase() + callLine().slice(1);
      return callLine();
    }
    return 'Good question. The quickest answer comes from a real person. ' + callLine();
  }
  function initChat() {
    if ($('[data-jv-chat]')) return;
    var name = site.name || 'us';
    var btn = d.createElement('button');
    btn.className = 'tchat-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Chat with ' + name); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
    var panel = d.createElement('div');
    panel.className = 'tchat'; panel.setAttribute('data-jv-chat', ''); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat with ' + name); panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<div class="tchat-hd"><div>' + esc(name) + '<small>Usually replies in a minute</small></div><button type="button" class="tchat-x" aria-label="Close chat">&times;</button></div>' +
      '<div class="tchat-log" aria-live="polite"></div>' +
      '<div class="tchat-chips"><button type="button">Hours</button><button type="button">Services</button><button type="button">Where are you</button><button type="button">Book or call</button></div>' +
      '<form class="tchat-form"><input type="text" placeholder="Type a question" aria-label="Your question"><button type="submit">Send</button></form>';
    d.body.appendChild(panel); d.body.appendChild(btn);
    var log = $('.tchat-log', panel), input = $('input', panel), greeted = false;
    function add(html, cls) { var m = d.createElement('div'); m.className = 'tmsg' + (cls ? ' ' + cls : ''); m.innerHTML = html; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
    function reply(text) {
      add(esc(text), 'me');
      var t = add('<i></i><i></i><i></i>', 'typing');
      setTimeout(function () { t.remove(); add(answer(text)); }, reduce ? 0 : 400 + Math.random() * 300);
    }
    function setOpen(o) {
      panel.setAttribute('aria-hidden', String(!o)); btn.setAttribute('aria-expanded', String(o));
      if (o && !greeted) { greeted = true; add('Hi, this is ' + esc(name) + '. Ask about hours, services or a time that suits you.'); }
      if (o) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }
    btn.addEventListener('click', function () { setOpen(panel.getAttribute('aria-hidden') === 'true'); });
    $('.tchat-x', panel).addEventListener('click', function () { setOpen(false); btn.focus(); });
    $('.tchat-chips', panel).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) reply(b.textContent); });
    $('form', panel).addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (v) { input.value = ''; reply(v); } });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.getAttribute('aria-hidden') === 'false') setOpen(false); });
  }

  /* ---------- popup (data-jv-popup) ---------- */
  function initPopup() {
    if ($('[data-jv-popup]')) return;
    var seen = false;
    try { seen = sessionStorage.getItem('taha-pop') === '1'; } catch (e) {}
    var booking = !!site.booking_url;
    var pop = d.createElement('div');
    pop.className = 'tpop'; pop.setAttribute('data-jv-popup', ''); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-hidden', 'true'); pop.setAttribute('aria-label', booking ? 'Book now' : 'Call now');
    var noun = site.industry_noun || 'visit';
    var cta = booking ? '<a class="tpop-cta" href="' + esc(site.booking_url) + '" target="_blank" rel="noopener">Book now</a>' : (site.phone ? '<a class="tpop-cta" href="' + telHref(site.phone) + '">Call ' + esc(site.phone) + '</a>' : '');
    pop.innerHTML = '<button type="button" class="tpop-x" aria-label="Close">&times;</button><b>' + (booking ? 'Book now' : 'Call now') + '</b><p>Ready for your ' + esc(noun) + '? ' + (booking ? 'Pick a time online in under a minute.' : 'One call and you are on the schedule.') + '</p>' + cta;
    d.body.appendChild(pop);
    if (seen || (!booking && !site.phone)) return;
    var shown = false;
    function mark() { try { sessionStorage.setItem('taha-pop', '1'); } catch (e) {} }
    function open() { if (shown) return; shown = true; pop.setAttribute('aria-hidden', 'false'); mark(); }
    function close() { pop.setAttribute('aria-hidden', 'true'); mark(); }
    $('.tpop-x', pop).addEventListener('click', close);
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    setTimeout(open, 10000);
    w.addEventListener('scroll', function () {
      var max = d.documentElement.scrollHeight - w.innerHeight;
      if (max > 0 && w.scrollY / max >= 0.45) open();
    }, { passive: true });
  }

  /* ---------- scroll timeline helper for the engines ----------
     timeline(attr) returns { keys, value() } over the CURRENT page's [attr] sections:
     value() is a continuous index into keys. A section holds its key while it
     fills the screen; between sections the value travels with the scroll. */
  function timeline(attr) {
    var list = [];
    function build() {
      list = [];
      if (!current) return;
      var vh = w.innerHeight, sy = w.scrollY || 0;
      $$('[' + attr + ']', current).forEach(function (sec) {
        var r = sec.getBoundingClientRect(); var top = r.top + sy, bottom = top + sec.offsetHeight;
        var h0 = top - vh * 0.12, h1 = bottom - vh * 0.88;
        if (h1 < h0) h0 = h1 = (h0 + h1) / 2;
        var key = sec.getAttribute(attr), prev = list[list.length - 1];
        if (prev && prev.key === key) prev.h1 = Math.max(prev.h1, h1);
        else list.push({ key: key, el: sec, h0: h0, h1: h1 });
      });
      if (list.length) { list[0].h0 = -1e9; list[list.length - 1].h1 = 1e9; }
    }
    function value() {
      var y = w.scrollY || 0;
      for (var i = 0; i < list.length; i++) {
        var A = list[i];
        if (y <= A.h1) {
          if (i === 0 || y >= A.h0) return i;
          var P = list[i - 1];
          return (i - 1) + Math.min(1, Math.max(0, (y - P.h1) / Math.max(1, A.h0 - P.h1)));
        }
      }
      return Math.max(0, list.length - 1);
    }
    build();
    var t = null;
    w.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(build, 150); });
    on('taha:route', function () { setTimeout(build, 60); });
    on('taha:fonts', build);
    w.addEventListener('load', build);
    return { build: build, value: value, keys: function () { return list.map(function (x) { return x.key; }); }, item: function (i) { return list[Math.max(0, Math.min(list.length - 1, i))]; }, size: function () { return list.length; } };
  }

  /* ---------- events ---------- */
  function emit(name, detail) { try { d.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} }
  function on(name, fn) { d.addEventListener(name, function (e) { fn(e.detail || {}); }); }

  /* ---------- boot ---------- */
  /* Heavy 3D setup waits until the hero entrance has played (about 850ms), so building
     point clouds never stalls the first impression. */
  function afterEntrance(fn) {
    setTimeout(function () {
      if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 600 }); else fn();
    }, reduce ? 0 : 700);
  }

  w.TahaRT = { site: site, reduce: reduce, tier: tier(), cssColor: cssColor, rgbOf: rgbOf, timeline: timeline, on: on, emit: emit, esc: esc, telHref: telHref, afterEntrance: afterEntrance, page: function () { return current; } };

  function boot() {
    setInks();
    $$('[data-words]').forEach(splitWords);
    initRouter();
    initHeader();
    initMarquee();
    $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
    initChat();
    initPopup();
    observeReveals(current || d);
    fitAll();
    var rt; w.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitAll, 120); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { fitAll(); emit('taha:fonts', {}); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('go'); }); });
    afterEntrance(function () { root.classList.add('settled'); });
    emit('taha:ready', {});
  }
  // The kit script is the last thing in <body>, so the DOM above it is already parsed. Boot in
  // a microtask (after the template kit in this same script has registered its listeners)
  // instead of waiting for DOMContentLoaded, which a slow font stylesheet can hold back.
  if (d.body && d.querySelector('script[data-taha-kit]')) Promise.resolve().then(boot);
  else if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
