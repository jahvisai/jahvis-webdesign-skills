/**
 * inline-kit.mjs - turns a taha-animated-mockup source page into the final single-file HTML.
 *
 * The model writes two markers in its page:
 *   <!-- taha:kit:css <template> -->   inside <head>, before its own <style>
 *   <!-- taha:kit:js <template> -->    as the last thing inside <body>
 * This replaces them with the shared runtime, the dot engine (signal, counsel) and the
 * template's kit, inlined, so the stored page needs no extra hosts and works offline.
 *
 * CLI: node inline-kit.mjs <in.html> [out.html]   (out defaults to in; prints a JSON report)
 * API: inlineKit(html) -> { ok, html, template, errors[] }
 */
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TEMPLATES = ['signal', 'folio', 'counsel'];
const USES_DOTS = new Set(['signal', 'counsel']);

const CSS_RE = /<!--\s*taha:kit:css\s+([a-z]+)\s*-->/i;
const JS_RE = /<!--\s*taha:kit:js\s+([a-z]+)\s*-->/i;

function read(rel) {
  return readFileSync(path.join(SKILL_DIR, rel), 'utf8');
}

export function kitAssets(template) {
  const css = read('runtime/base.css') + '\n' + read(`templates/${template}/kit.css`);
  const parts = [read('runtime/runtime.js')];
  if (USES_DOTS.has(template)) parts.push(read('runtime/dots.js'));
  parts.push(read(`templates/${template}/kit.js`));
  return { css, js: parts.join('\n;\n') };
}

export function inlineKit(html) {
  const errors = [];
  const cssM = html.match(CSS_RE);
  const jsM = html.match(JS_RE);
  if (!cssM) errors.push('missing <!-- taha:kit:css <template> --> marker in <head>');
  if (!jsM) errors.push('missing <!-- taha:kit:js <template> --> marker before </body>');
  const template = (cssM?.[1] || jsM?.[1] || '').toLowerCase();
  if (cssM && jsM && cssM[1].toLowerCase() !== jsM[1].toLowerCase()) errors.push(`css marker says "${cssM[1]}" but js marker says "${jsM[1]}"`);
  if (template && !TEMPLATES.includes(template)) errors.push(`unknown template "${template}" (use ${TEMPLATES.join(', ')})`);

  const siteJson = html.match(/<script[^>]*id=["']taha-site["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!siteJson) errors.push('missing <script type="application/json" id="taha-site"> block');
  else {
    try { JSON.parse(siteJson[1]); } catch (e) { errors.push(`taha-site JSON does not parse: ${String(e.message).slice(0, 120)}`); }
  }
  if (!/class=["'][^"']*\bpage\b[^"']*["'][^>]*data-page=|data-page=["'][^"']+["'][^>]*class=["'][^"']*\bpage\b/i.test(html)) {
    errors.push('no <div class="page" data-page="..."> found (the site needs its pages)');
  }
  if (errors.length) return { ok: false, html, template, errors };

  const { css, js } = kitAssets(template);
  if (/<\/script/i.test(js)) return { ok: false, html, template, errors: ['kit js contains a closing script tag'] };
  // Google Fonts must not block rendering: the hero entrance starts on first paint, and a
  // blocking stylesheet held the whole page in "loading" for 700ms+ in QA.
  // Idempotent: a page that was already rewritten (a revise job's source) is left alone.
  let out = /onload="this\.media='all'"/.test(html) ? html : html.replace(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](https:\/\/fonts\.googleapis\.com\/[^"']+)["'])[^>]*>/gi,
    (tag, href) => (/media=/.test(tag) ? tag : `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="${href}"></noscript>`));
  out = out.replace(CSS_RE, () => `<style data-taha-kit="${template}">\n${css}\n</style>`);
  out = out.replace(JS_RE, () => `<script data-taha-kit="${template}">\n${js}\n</script>`);
  return { ok: true, html: out, template, errors: [] };
}

/** Reverse of inlineKit: restores the two markers so a revise job edits the small source. */
export function deinlineKit(html) {
  let out = html.replace(/<style data-taha-kit="([a-z]+)">[\s\S]*?<\/style>/i, (_, t) => `<!-- taha:kit:css ${t} -->`);
  out = out.replace(/<script data-taha-kit="([a-z]+)">[\s\S]*?<\/script>/i, (_, t) => `<!-- taha:kit:js ${t} -->`);
  return out;
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(path.resolve(process.argv[1]))) {
  const [, , inPath, outPath] = process.argv;
  if (!inPath) {
    console.error('usage: node inline-kit.mjs <in.html> [out.html]');
    process.exit(2);
  }
  const res = inlineKit(readFileSync(inPath, 'utf8'));
  if (res.ok) writeFileSync(outPath || inPath, res.html, 'utf8');
  console.log(JSON.stringify({ ok: res.ok, template: res.template, errors: res.errors, bytes: Buffer.byteLength(res.html) }));
  process.exit(res.ok ? 0 : 1);
}
