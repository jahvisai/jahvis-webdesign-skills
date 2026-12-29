#!/usr/bin/env node
/**
 * finish.mjs: one command after every edit. Inlines the kit, then at the same time shoots each
 * width, checks the copy and checks the phone layout. Prints only what is wrong.
 *
 *   node finish.mjs page.src.html site.html [options]
 *
 *   --shots DIR       where the pictures go (default: shots/ next to site.html)
 *   --widths LIST     default 1440,390,320 (add 768 for a multi-page business site)
 *   --frames N        pictures per width while scrolling (default 8)
 *   --url URL         shoot this address instead of the file (Next.js dev server, output mode B)
 *   --type TYPE       copy check type (default web)
 *
 * Writes: site.html, copy.txt (the visible words), shots/<page>-sheet.png (every width, readable
 * in one look), shots/<page>-<width>-<n>.png (full size), shots/report.json.
 * Exit 0 = nothing to fix, 1 = fix list printed, 2 = a check could not run (not a pass).
 *
 * The pictures come from the shared jah-screenshot command, one process per width.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inlineKit } from './inline-kit.mjs';

const HERE = path.dirname(realpathSync(fileURLToPath(import.meta.url)));
const EM_DASH = String.fromCharCode(8212);
const HYPE = ['elevate', 'seamless', 'unleash', 'next-level', 'revolutionize', 'supercharge', 'world-class', 'cutting-edge', 'look no further'];
const EXAMPLE = ['Northline', 'Harbor Street', 'Little Fig', 'Example review', 'EXAMPLE PAGE', 'Story paragraph built from'];

const unescape = (s) => s.replace(/&nbsp;/g, ' ').replace(/&copy;/g, '(c)').replace(/&mdash;|&#8212;/g, EM_DASH).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&#9733;/g, '').replace(/&amp;/g, '&');

/** The words a visitor reads, one block per line, title and description first. */
export function visibleText(html) {
  const head = [html.match(/<title>([\s\S]*?)<\/title>/i)?.[1], html.match(/<meta\s+name=["']description["']\s+content="([^"]*)"/i)?.[1]];
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(b|i|em|strong|small|br|u)\b[^>]*>/gi, (t) => (/^<br/i.test(t) ? ' ' : ''))
    .replace(/<span class="(?:nowrap|hl|signal|glow)"[^>]*>([\s\S]*?)<\/span>/gi, '$1')
    .replace(/<[^>]+>/g, '\n');
  return [...head, ...body.split('\n')].filter(Boolean).map((l) => unescape(l).replace(/\s+/g, ' ').trim()).filter((l) => /[\p{L}\p{N}]/u.test(l));
}

/** Checks that need only the source page. Returns { problems, notes }. */
export function checkSource(html) {
  const problems = [], notes = [];
  const words = visibleText(html);
  const text = words.join('\n');
  const live = html.replace(/<!--[\s\S]*?-->/g, '');
  if (html.includes(EM_DASH) || /&mdash;|&#8212;/i.test(html)) problems.push('em dash on the page');
  for (const w of HYPE) if (new RegExp(`\\b${w}`, 'i').test(text)) problems.push(`hype word: ${w}`);
  for (const w of EXAMPLE) if (html.includes(w)) problems.push(`example content left in: "${w}"`);
  const hero = live.match(/<section\b[^>]*\bid=["']hero["'][^>]*>[\s\S]*?<\/section>/i)?.[0];
  if (!hero) problems.push('no section#hero');
  else {
    if (!/<h1\b/i.test(hero)) problems.push('no <h1> in the hero');
    for (let i = 1; i <= 5; i++) if (!new RegExp(`data-in=["']${i}["']`).test(hero)) problems.push(`hero has no data-in="${i}"`);
    if (!/<a\b[^>]*class=["'][^"']*\bbtn-primary\b/i.test(hero)) problems.push('hero has no a.btn-primary');
  }
  const home = live.split(/data-page=/)[1] ?? live;
  const reveals = (home.match(/data-jv-reveal/g) || []).length;
  if (reveals < 3) problems.push(`only ${reveals} data-jv-reveal on Home (at least 3)`);
  if (!/<!--\s*template:/i.test(html)) problems.push('no <!-- template: ... | why: ... --> comment in <head>');
  const ids = new Set([...live.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]));
  const pages = new Set([...live.matchAll(/data-page=["']([^"']+)["']/g)].map((m) => m[1]));
  for (const h of new Set([...live.matchAll(/href=["']#([^"']*)["']/g)].map((m) => m[1]))) {
    if (h === '' || h === '/') continue;
    const [page, sub] = h.replace(/^\//, '').split('/');
    if (h.startsWith('/') ? !pages.has(page) || (sub && !ids.has(sub)) : !ids.has(h) && !pages.has(h)) problems.push(`link goes nowhere: #${h}`);
  }
  const hosts = [...new Set([...live.matchAll(/(?:src|data-src)=["']https?:\/\/([^/"']+)|<link\b(?=[^>]*stylesheet)[^>]*href=["']https?:\/\/([^/"']+)/gi)].map((m) => m[1] || m[2]))].filter((h) => h !== 'fonts.googleapis.com');
  if (hosts.length) notes.push(`loads files from: ${hosts.join(', ')} (allowed only for the given image hosts)`);
  if (!/data-jv-chat/.test(live)) notes.push('the chat bubble is on: it says "Usually replies in a minute". Keep it only if the facts say so');
  if (!/data-jv-popup/.test(live)) notes.push('the call popup is on: it says "One call and you are on the schedule" (or "Pick a time online in under a minute"). Keep it only if the facts say so');
  const plain = (m) => visibleText(`<body>${m || ''}</body>`).join(' ');
  if (hero) {
    const sub = plain(hero.match(/<p\b[^>]*data-in=["']3["'][^>]*>[\s\S]*?<\/p>/i)?.[0]);
    notes.push(`headline: "${plain(hero.match(/<h1\b[\s\S]*?<\/h1>/i)?.[0])}" / subhead: "${sub}". Does the subhead prove the headline with a fact?`);
  }
  const rush = [...new Set((text.match(/\b(today|tonight|right now|24\/7|same[- ]day|any time|anytime)\b/gi) || []).map((x) => x.toLowerCase()))];
  if (rush.length) notes.push(`says ${rush.map((x) => `"${x}"`).join(', ')}: keep it only if the hours and facts allow it on every day`);
  const lines = words.filter((l) => /\d/.test(l) && !/^\d{1,2}$/.test(l));
  notes.push(`lines with a number, check each against the facts: ${[...new Set(lines)].join(' | ') || 'none'}`);
  return { problems, notes, text };
}

function run(cmd, args, ms) {
  return new Promise((ok) => {
    let out = '', late = false;
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => { late = true; p.kill('SIGKILL'); }, ms);
    p.stdout.on('data', (b) => { out += b; });
    p.stderr.on('data', (b) => { out += b; });
    p.on('error', (e) => { clearTimeout(timer); ok({ code: 2, out: e.message }); });
    p.on('close', (code) => { clearTimeout(timer); ok({ code: late ? 2 : code, out: late ? `${out}\nstopped after ${ms / 1000}s` : out }); });
  });
}

const firstExisting = (list) => list.find((f) => existsSync(f));

function browserKit() {
  const cache = path.join(homedir(), '.cache', 'jah-screenshot');
  return createRequire(path.join(cache, 'package.json'))('playwright').chromium;
}

/** Runs in the page at 390 and 1440 px: headline length, tap size on the phone, headings that touch the next block. */
function layout({ width, maxLines, tap }) {
  const out = [];
  const edge = (el) => { // where the first line or filled box below the heading starts; plain text under a heading is fine
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (parseFloat(s.borderTopWidth) || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent')) return r.top;
    return Math.min(...[...el.children].filter((c) => c.getClientRects().length && !c.hasAttribute('data-gl')).map(edge), Infinity);
  };
  for (const page of document.querySelectorAll('.page[data-page]')) {
    const hidden = page.hidden;
    page.hidden = false;
    const h1 = page.querySelector('h1');
    if (h1) {
      const lines = Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
      if (lines > maxLines) out.push(`${page.dataset.page} at ${width}px: headline is ${lines} lines (${maxLines} at most here): shorten it or make the hero h1 smaller, see the GUIDE`);
    }
    for (const h of page.querySelectorAll('h2')) {
      if (!h.getClientRects().length || !h.nextElementSibling || !h.nextElementSibling.getClientRects().length) continue;
      const gap = edge(h.nextElementSibling) - h.getBoundingClientRect().bottom;
      if (gap > -40 && gap < 12) out.push(`${page.dataset.page} at ${width}px: heading "${h.textContent.trim().slice(0, 40)}" touches the block below it (${Math.round(gap)}px)`);
    }
    for (const b of page.querySelectorAll('.tile .big, .stat .big, .fact b, .num')) {
      const box = b.parentElement.getBoundingClientRect(), range = document.createRange();
      range.selectNodeContents(b);
      if (box.width && range.getBoundingClientRect().right > box.right + 1) out.push(`${page.dataset.page} at ${width}px: "${b.textContent.trim().slice(0, 30)}" is wider than its card: use a shorter word`);
    }
    if (tap) for (const b of page.querySelectorAll('a.btn, button')) {
      const r = b.getBoundingClientRect();
      if (r.height && r.height < 43.5) out.push(`${page.dataset.page} at 390px: button "${b.textContent.trim().slice(0, 30)}" is ${Math.round(r.height)}px tall (44 at least)`);
    }
    page.hidden = hidden;
  }
  return out;
}

async function sheet(browser, title, rows, file) {
  const page = await browser.newPage({ viewport: { width: 2400, height: 900 } });
  const uri = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
  const row = ({ width, files }) => {
    const w = width > 1000 ? 582 : width > 600 ? 385 : 285;
    return `<h2 style="margin:18px 0 8px;font:600 22px system-ui">${width} px wide</h2><div style="display:flex;flex-wrap:wrap;gap:12px">${files.map((f, i) => `<figure style="margin:0;width:${w}px"><img src="${uri(f)}" style="width:100%;display:block"><figcaption style="font:14px system-ui">${i + 1}</figcaption></figure>`).join('')}</div>`;
  };
  await page.setContent(`<body style="margin:0;padding:12px;background:#2b2b2b;color:#fff"><div style="font:600 18px system-ui">${title}</div>${rows.map(row).join('')}</body>`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}

async function main() {
  const opt = { widths: '1440,390,320', frames: '8', type: 'web' };
  const files = [];
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a.startsWith('--')) opt[a.slice(2)] = process.argv[++i]; else files.push(a);
  }
  const unknown = Object.keys(opt).filter((k) => !['shots', 'widths', 'frames', 'url', 'type'].includes(k));
  if (!files.length || unknown.length || !/^\d+(,\d+)*$/.test(opt.widths) || !/^\d+$/.test(opt.frames)) {
    console.error('usage: node finish.mjs page.src.html site.html [--shots DIR] [--widths 1440,390,320] [--frames 8] [--url URL] [--type web]');
    return 2;
  }
  const [src, out = path.join(path.dirname(src), 'site.html')] = files;
  if (!existsSync(src)) { console.error(`not found: ${src}`); return 2; }
  if (path.resolve(src) === path.resolve(out)) { console.error('give the finished page its own name, so the source stays small'); return 2; }
  const source = readFileSync(src, 'utf8');
  const built = inlineKit(source);
  if (!built.ok) { console.log('FIX (the page was not built):'); built.errors.forEach((e) => console.log('- ' + e)); return 1; }
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, built.html);

  const { problems, notes, text } = checkSource(source);
  const couldNot = [];
  const dir = path.dirname(path.resolve(out));
  const shots = path.resolve(opt.shots || path.join(dir, 'shots'));
  const copyFile = path.join(dir, 'copy.txt');
  writeFileSync(copyFile, text.split('\n').join('\n\n') + '\n');
  mkdirSync(shots, { recursive: true });
  for (const f of readdirSync(shots)) if (/-(sheet|\d+-\d+)\.png$|^report\.json$/.test(f)) rmSync(path.join(shots, f)); // this command's own old pictures

  const shooter = firstExisting([path.join(HERE, '../../jah-browser/scripts/jah-screenshot.mjs'), path.join(homedir(), '.claude/skills/jah-browser/scripts/jah-screenshot.mjs')]);
  const checker = firstExisting([path.join(HERE, '../../jah-copy-check/copy_check.py'), path.join(homedir(), '.claude/skills/jah-copy-check/copy_check.py')]);
  const widths = opt.widths.split(',').map(Number);
  const target = opt.url || out;

  const shoot = shooter
    ? Promise.all(widths.map(async (w) => {
      const tmp = path.join(shots, `.w${w}`);
      const r = await run(process.execPath, [shooter, target, '--widths', String(w), '--frames', opt.frames, '--out', tmp], 400000);
      let report = null;
      try { report = JSON.parse(readFileSync(path.join(tmp, 'report.json'), 'utf8')); } catch { /* did not run */ }
      return { w, tmp, r, report };
    }))
    : Promise.resolve([]);
  if (!shooter) couldNot.push('screenshots: the jah-browser skill is not installed');
  const copy = checker ? run('python3', [checker, copyFile, '--type', opt.type], 150000) : Promise.resolve(null);
  const [shotRuns, copyRun] = await Promise.all([shoot, copy]);

  const pictures = new Map();
  const merged = { pages: [], problems: [], warnings: [] };
  for (const { w, tmp, r, report } of shotRuns) {
    if (!report || r.code === 2) { couldNot.push(`screenshots at ${w}px: ${r.out.trim().split('\n').slice(-2).join(' ')}`); if (!report) continue; }
    merged.pages.push(...report.pages); merged.problems.push(...report.problems); merged.warnings.push(...report.warnings);
    for (const f of readdirSync(tmp)) {
      const m = f.match(/^(.+)-(\d+)-(\d+)\.png$/);
      if (!m) continue;
      renameSync(path.join(tmp, f), path.join(shots, f));
      if (!pictures.has(m[1])) pictures.set(m[1], new Map());
      const byWidth = pictures.get(m[1]);
      if (!byWidth.has(w)) byWidth.set(w, []);
      byWidth.get(w).push([Number(m[3]), path.join(shots, f)]);
    }
    rmSync(tmp, { recursive: true, force: true });
  }
  problems.push(...merged.problems);
  notes.push(...new Set(merged.warnings));

  const sheets = [];
  if (pictures.size) {
    const browser = await browserKit().launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
      const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      await phone.goto(opt.url || pathToFileURL(path.resolve(out)).href, { waitUntil: 'load', timeout: 45000 });
      await phone.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
      problems.push(...await phone.evaluate(layout, { width: 390, maxLines: 4, tap: true }));
      await phone.setViewportSize({ width: 1440, height: 900 });
      await phone.waitForTimeout(300);
      problems.push(...await phone.evaluate(layout, { width: 1440, maxLines: 3, tap: false }));
      await phone.close();
      for (const [name, byWidth] of pictures) {
        const file = path.join(shots, `${name}-sheet.png`);
        const rows = widths.filter((w) => byWidth.has(w)).map((width) => ({ width, files: byWidth.get(width).sort((a, b) => a[0] - b[0]).map((x) => x[1]) }));
        await sheet(browser, name, rows, file);
        sheets.push(file);
      }
    } finally { await browser.close(); }
  }
  writeFileSync(path.join(shots, 'report.json'), JSON.stringify(merged, null, 2));

  if (!copyRun) couldNot.push('copy check: the jah-copy-check skill is not installed');
  else {
    const lines = copyRun.out.split('\n').filter((l) => l.trim());
    if (copyRun.code === 1) problems.push('copy check:\n    ' + lines.join('\n    '));
    else if (copyRun.code !== 0) {
      const why = lines.find((l) => /NOT RUN|stopped after|rror/.test(l)) || lines[lines.length - 1] || 'no output';
      const words = /RESULT: PASS/.test(copyRun.out) ? 'the word rules passed, but the AI reading did not run' : 'did not finish';
      couldNot.push(`copy check: ${words} (${why.trim()})`);
      if (/RESULT: FAIL/.test(copyRun.out)) problems.push('copy check:\n    ' + lines.join('\n    '));
    }
  }

  console.log(problems.length ? `FIX (${problems.length}):` : 'FIX: nothing found');
  problems.forEach((p) => console.log('- ' + p));
  if (couldNot.length) { console.log('COULD NOT CHECK (not a pass, say so in the reply):'); couldNot.forEach((p) => console.log('- ' + p)); }
  console.log('CHECK BY EYE:');
  notes.forEach((n) => console.log('- ' + n));
  sheets.forEach((s) => console.log(`- look at ${s}`));
  if (sheets.length) console.log(`- full size: ${shots}/<page>-<width>-<picture number>.png`);
  console.log(`page: ${path.resolve(out)} (${Math.round(Buffer.byteLength(built.html) / 1024)} KB)`);
  return problems.length ? 1 : couldNot.length ? 2 : 0;
}

if (process.argv[1] && HERE === path.dirname(realpathSync(path.resolve(process.argv[1]))) && path.basename(process.argv[1]) === 'finish.mjs') {
  main().then((code) => process.exit(code), (e) => { console.error(`finish failed: ${e.message.split('\n')[0]}. If this ran inside the Bash sandbox, run it again with the sandbox off.`); process.exit(2); });
}
