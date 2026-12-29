// node --test scripts/tests/   (no browser needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSource, visibleText } from '../finish.mjs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const page = (body, extra = '') => `<!doctype html><html><head><!-- template: signal | why: test --><title>Acme | pipes</title><meta name="description" content="We fix Dayton's pipes."></head><body>
<a href="#how">How</a><div class="page" data-page="start">
<section class="hero" id="hero"><p data-in="1">Hi</p><h1 data-in="2">Pipes fixed</h1><p data-in="3">x</p><p data-in="4"><a class="btn btn-primary" href="tel:1">Call</a></p><p data-in="5">y</p></section>
<section id="how" data-jv-reveal>${body}</section><section data-jv-reveal></section><section data-jv-reveal></section></div>${extra}</body></html>`;
const both = '<div data-jv-chat hidden></div><div data-jv-popup hidden></div>';

test('a clean page has no problems', () => assert.deepEqual(checkSource(page('Open since 2011', both)).problems, []));
test('planted faults are found', () => {
  const p = checkSource(page('A seamless job ' + String.fromCharCode(8212) + ' by Northline <a href="#nope">x</a>', both)).problems.join('\n');
  for (const want of ['em dash', 'hype word: seamless', 'Northline', '#nope']) assert.ok(p.includes(want), want);
});
test('missing hero parts are found', () => {
  const p = checkSource(page('x', both).replace('data-in="3"', '').replace('btn-primary', '')).problems.join('\n');
  assert.match(p, /data-in="3"/); assert.match(p, /btn-primary/);
});
test('near misses pass: links to pages and sections, a hyphen, class names', () => {
  const body = 'Same-day work <a href="#/">Home</a><a href="#/start/how">How</a><a class="elevate-x" href="#how">y</a>';
  assert.deepEqual(checkSource(page(body, both)).problems, []);
});
test('chat and popup promises are named only when they are on', () => {
  assert.match(checkSource(page('x')).notes.join('\n'), /chat bubble is on[\s\S]*popup is on/);
  assert.doesNotMatch(checkSource(page('x', both)).notes.join('\n'), /is on/);
});
test('numbers are listed, words keep their line', () => {
  assert.match(checkSource(page('Open since <b>2011</b>', both)).notes.join('\n'), /Open since 2011/);
  assert.ok(visibleText(page('Tom &amp; <em>Ann</em><script>var hidden=1</script>')).includes('Tom & Ann'));
});
test('every template example keeps its hero parts and links', () => {
  for (const t of ['signal', 'counsel', 'folio']) {
    const bad = checkSource(read(`templates/${t}/example.html`)).problems.filter((p) => /hero|h1|goes nowhere|reveal/.test(p));
    assert.deepEqual(bad, [], t);
  }
});
test('what SKILL.md says the kit does is still in the kit', () => {
  const rt = read('runtime/runtime.js'), css = read('templates/signal/kit.css'), skill = read('SKILL.md');
  for (const s of ['Usually replies in a minute', 'One call and you are on the schedule']) { assert.ok(rt.includes(s), s); }
  assert.ok(skill.replace(/\s+/g, ' ').includes('Usually replies in a minute'));
  for (const s of ['data-fit', 'data-words', 'data-count', 'data-marquee', 'closeMenu']) assert.ok((rt + read('runtime/base.css')).includes(s), s);
  assert.match(css, /max-width:1060px\)\{\.nav,\.hd \.btn\{display:none\}/);
  assert.match(css, /max-aspect-ratio:4\/3\)\{\.mf-gl/);
});
test('rush words and the hero lines are named, near misses are not', () => {
  const n = (t) => checkSource(page(t, both)).notes.join('\n');
  assert.match(n('Clogged? Call today.'), /says "today"/);
  assert.doesNotMatch(n('Todays work, known now and then'), /says "/);
  assert.match(n('x'), /headline: "Pipes fixed" \/ subhead: "x"/);
});
