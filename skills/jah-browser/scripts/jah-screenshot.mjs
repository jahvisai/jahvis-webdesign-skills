#!/usr/bin/env node
/**
 * jah-screenshot: shoot a page at desktop and phone widths, make one labelled sheet, list what is broken.
 *
 *   node jah-screenshot.mjs <url | page.html | folder> [more targets] [options]
 *
 *   --out DIR          where to save (default: a new folder in the temp directory)
 *   --widths 1440,390,320
 *   --frames N         shoot the screen N times while scrolling, instead of one full-page picture.
 *                      Use it for pages with a fixed 3D layer or scroll animation.
 *   --click SELECTOR   click before shooting (repeatable)
 *   --eval JS          run in the page before shooting (repeatable)
 *   --wait MS          settle time after load (default 1200)
 *   --cdp PORT         open the page in a running Chrome (the jah-browser pool), so logins work
 *
 * A folder or .html file is served on 127.0.0.1 (never file://). A page with several
 * `.page[data-page]` sections gets one sheet per section.
 *
 * Output: one `<name>-sheet.png` per page, one full-size `<name>-<width>.png` per width, report.json.
 * Problems: side scroll, broken images, missing fonts, console errors, failed or 4xx/5xx requests,
 * a `#hero .btn-primary` that is not on the first screen (only a warning under 360 px wide).
 * Exit 0 = no problems, 1 = problems listed, 2 = could not run.
 *
 * Playwright is installed once into ~/.cache/jah-screenshot, so this runs from any folder.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const PLAYWRIGHT = '1.57.0';
const CACHE = path.join(homedir(), '.cache', 'jah-screenshot');
const HEIGHTS = { 1440: 900, 768: 1024, 390: 844, 320: 640 };
const SANDBOX_HINT = 'If this ran inside the Claude Code Bash sandbox, run it again with the sandbox off.';
const USAGE = 'usage: node jah-screenshot.mjs <url | page.html | folder> [more] [--out DIR] [--widths 1440,390,320] [--frames N] [--click SEL] [--eval JS] [--wait MS] [--cdp PORT]';

function die(msg) { console.error(msg); process.exit(2); }

function parseArgs(argv) {
  const o = { targets: [], widths: [1440, 390, 320], frames: 0, clicks: [], evals: [], wait: 1200, out: null, cdp: null };
  const num = (v, flag) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) die(`${flag} needs a whole number above 0`); return n; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o.targets.push(a); continue; }
    if (a === '--help') { console.log(USAGE); process.exit(0); }
    const v = argv[++i];
    if (v === undefined) die(`${a} needs a value\n${USAGE}`);
    if (a === '--out') o.out = v;
    else if (a === '--widths') o.widths = v.split(',').map((w) => num(w, a));
    else if (a === '--frames') o.frames = num(v, a);
    else if (a === '--click') o.clicks.push(v);
    else if (a === '--eval') o.evals.push(v);
    else if (a === '--wait') o.wait = num(v, a);
    else if (a === '--cdp') o.cdp = num(v, a);
    else die(`unknown option ${a}\n${USAGE}`);
  }
  if (!o.targets.length) die(USAGE);
  return o;
}

function loadPlaywright() {
  const req = createRequire(path.join(CACHE, 'package.json'));
  try {
    if (req('playwright/package.json').version === PLAYWRIGHT) return req('playwright');
  } catch { /* not installed yet */ }
  console.error(`jah-screenshot: installing Playwright ${PLAYWRIGHT} into ~/.cache/jah-screenshot (first run only)`);
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(path.join(CACHE, 'package.json'))) writeFileSync(path.join(CACHE, 'package.json'), '{"private":true}\n');
  try {
    // Own npm cache: a root-owned file in ~/.npm has broken installs before.
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--cache', path.join(CACHE, 'npm'), `playwright@${PLAYWRIGHT}`], { cwd: CACHE, stdio: ['ignore', 'ignore', 'inherit'] });
  } catch { die(`Could not install Playwright. ${SANDBOX_HINT}`); }
  return createRequire(path.join(CACHE, 'package.json'))('playwright');
}

async function launch(chromium) {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  try {
    return await chromium.launch({ args });
  } catch (e) {
    if (!/Executable doesn't exist/i.test(e.message)) die(`Could not start the browser: ${e.message.split('\n')[0]}\n${SANDBOX_HINT}`);
    console.error('jah-screenshot: downloading the browser (first run only)');
    try {
      execFileSync(process.execPath, [path.join(CACHE, 'node_modules', 'playwright', 'cli.js'), 'install', 'chromium'], { stdio: ['ignore', 'ignore', 'inherit'] });
      return await chromium.launch({ args });
    } catch (e2) { die(`Could not download or start the browser: ${e2.message.split('\n')[0]}\n${SANDBOX_HINT}`); }
  }
}

const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', ico: 'image/x-icon',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', txt: 'text/plain', pdf: 'application/pdf',
};

function serve(root) {
  const server = createServer((req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = path.join(root, rel);
      if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
      if (!existsSync(file)) { res.writeHead(rel === '/favicon.ico' ? 204 : 404).end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream' });
      res.end(readFileSync(file));
    } catch { res.writeHead(500).end(); }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

const within = (ms, promise) => {
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`took longer than ${ms / 1000}s`)), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

const slug = (s) => s.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).toLowerCase() || 'page';

async function resolveTarget(target, servers) {
  if (/^https?:\/\//.test(target)) return { url: target, name: slug(target) };
  const abs = path.resolve(target);
  if (!existsSync(abs)) die(`not found: ${target}`);
  const isDir = statSync(abs).isDirectory();
  const root = isDir ? abs : path.dirname(abs);
  const server = await serve(root);
  servers.push(server);
  const url = `http://127.0.0.1:${server.address().port}/${isDir ? '' : encodeURIComponent(path.basename(abs))}`;
  return { url, name: slug(path.basename(abs).replace(/\.html?$/i, '')) };
}

/** Runs in the page: what is broken right now. */
async function inspect() {
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]);
  const root = document.documentElement;
  const vw = root.clientWidth;
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const scrollWidth = Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0, window.innerWidth);
  const wide = [];
  if (scrollWidth > vw + 1) {
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= vw + 1) continue;
      let p = el.parentElement, clipped = false;
      while (p && p !== document.body) { if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (!clipped) wide.push(`${label(el)} ends at ${Math.round(r.right)}px`);
      if (wide.length >= 5) break;
    }
  }
  const images = [...document.images]
    .filter((i) => i.getAttribute('src') !== null || i.getAttribute('srcset') !== null)
    .filter((i) => i.complete && i.naturalWidth === 0 && i.getClientRects().length)
    .map((i) => (i.currentSrc || i.getAttribute('src') || '(empty src)').slice(0, 160));

  const unquote = (f) => f.trim().replace(/^["']|["']$/g, '');
  const declared = new Set([...document.fonts].map((f) => unquote(f.family)));
  const failed = [...document.fonts].filter((f) => f.status === 'error').map((f) => `${unquote(f.family)} ${f.weight} (file did not load)`);
  const generic = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|math|emoji|inherit|initial|-apple-system|BlinkMacSystemFont)$/i;
  const used = new Set();
  for (const el of document.body.querySelectorAll('*')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.getClientRects().length) continue;
    const first = unquote(getComputedStyle(el).fontFamily.split(',')[0]);
    if (first && !generic.test(first)) used.add(first);
  }
  const ctx = document.createElement('canvas').getContext('2d');
  const width = (font) => { ctx.font = font; return ctx.measureText('mmmmmmmmmmlli0O@W').width; };
  const installed = (f) => ['serif', 'sans-serif', 'monospace'].some((base) => width(`72px "${f}", ${base}`) !== width(`72px ${base}`));
  const safe = /^(Arial|Helvetica|Helvetica Neue|Times|Times New Roman|Georgia|Verdana|Courier|Courier New|Trebuchet MS|Tahoma)$/i;
  const missing = [...failed];
  const localOnly = [];
  for (const f of used) {
    if (declared.has(f) || safe.test(f)) continue;
    if (installed(f)) localOnly.push(f); else missing.push(`${f} (no web font and not installed)`);
  }

  let heroButtonHidden = null;
  const cta = document.querySelector('.page:not([hidden]) #hero .btn-primary, #hero .btn-primary');
  if (cta && cta.getClientRects().length) {
    const r = cta.getBoundingClientRect();
    const top = r.top + window.scrollY;
    if (top + r.height > window.innerHeight || r.right > vw + 1) heroButtonHidden = `bottom edge at ${Math.round(top + r.height)}px on a ${window.innerHeight}px screen`;
  }
  return { overflow: scrollWidth > vw + 1 ? { scrollWidth, screen: vw, wide } : null, images, missing, localOnly, heroButtonHidden };
}

/** Scroll through once so lazy images load and scroll-reveal content appears. */
async function scrollThrough(page, pause) {
  for (let y = 0, i = 0; i < 80; i++) {
    const { height, view } = await page.evaluate((yy) => { window.scrollTo({ top: yy, behavior: 'instant' }); return { height: document.documentElement.scrollHeight, view: window.innerHeight }; }, y);
    await page.waitForTimeout(pause);
    if (y + view >= height) break;
    y += Math.round(view * 0.8);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(400);
}

const uri = (buf) => 'data:image/png;base64,' + buf.toString('base64');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function composeSheet(browser, title, columns, file) {
  const shown = columns.map((c) => ({ ...c, shown: c.width > 720 ? 720 : c.width }));
  const total = shown.reduce((n, c) => n + c.shown + 24, 24);
  const page = await browser.newPage({ viewport: { width: total, height: 800 } });
  await page.setContent(`<body style="margin:0;padding:12px;background:#2b2b2b;color:#fff;font:600 16px system-ui;display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px;width:${total - 24}px">
    <div style="width:100%;font-size:14px">${esc(title)}</div>
    ${shown.map((c) => `<div style="width:${c.shown}px"><div style="padding-bottom:8px">${c.width} px wide${c.problems ? `, <span style="color:#ff8a80">${c.problems} problem(s)</span>` : ''}</div>${c.shots.map((b) => `<img src="${uri(b)}" style="width:100%;display:block;margin-bottom:8px;background:#fff">`).join('')}</div>`).join('')}
  </body>`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}

async function open(browser, remote, width) {
  const height = HEIGHTS[width] || 900;
  if (remote) {
    const page = await remote.contexts()[0].newPage();
    await page.setViewportSize({ width, height });
    return { page, height, close: () => page.close() };
  }
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 1000 });
  return { page: await context.newPage(), height, close: () => context.close() };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const out = path.resolve(o.out || mkdtempSync(path.join(tmpdir(), 'jah-screenshot-')));
  mkdirSync(out, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await launch(chromium);
  let remote = null;
  const servers = [];
  const report = { pages: [], problems: [], warnings: [] };
  const taken = new Set();
  try {
    if (o.cdp) {
      try { remote = await chromium.connectOverCDP(`http://127.0.0.1:${o.cdp}`, { timeout: 60000 }); }
      catch { die(`No Chrome answering on port ${o.cdp} (is the browser pool tunnel up?). ${SANDBOX_HINT}`); }
    }
    for (const target of o.targets) {
      const { url, name: base } = await resolveTarget(target, servers);
      let name = base;
      for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
      taken.add(name);

      // Hash-routed sites (jah-animated-webdesign) hold several pages in one file.
      let routes = [null];
      const probe = await open(browser, remote, o.widths[0]);
      try {
        await probe.page.goto(url, { waitUntil: 'load', timeout: 45000 });
        const found = await probe.page.evaluate(() => [...document.querySelectorAll('.page[data-page]')].map((p) => p.dataset.page));
        if (found.length > 1) routes = [null, ...found.slice(1)];
      } catch (e) {
        report.problems.push(`${target}: page did not open (${e.message.split('\n')[0]})`);
        continue;
      } finally { await probe.close(); }

      for (const route of routes) {
        const pageName = route ? `${name}-${slug(route)}` : name;
        const address = route ? `${url.split('#')[0]}#/${route}` : url;
        const columns = [];
        const entry = { target, address, widths: {} };
        for (const width of o.widths) {
          const where = `${pageName} at ${width}px`;
          const tab = await open(browser, remote, width);
          const { page, height } = tab;
          const errors = [];
          const failures = new Set();
          page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 250)); });
          page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 250)));
          page.on('response', (r) => { if (r.status() >= 400) failures.add(`${r.status()} ${r.url().slice(0, 160)}`); });
          page.on('requestfailed', (r) => { const why = r.failure()?.errorText || ''; if (!/ERR_ABORTED/.test(why)) failures.add(`${why} ${r.url().slice(0, 160)}`); });
          try {
            await page.goto(address, { waitUntil: 'load', timeout: 45000 });
            await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
            await page.waitForTimeout(o.wait);
            for (const sel of o.clicks) await page.click(sel, { timeout: 5000 }).catch(() => report.problems.push(`${where}: --click ${sel} did not work`));
            for (const js of o.evals) {
              // Throw the result away: a GSAP timeline or DOM node sent back to Node can hang the run.
              await within(15000, page.evaluate(`${js}\n;undefined`)).catch((e) => report.problems.push(`${where}: --eval failed (${e.message.split('\n')[0]})`));
            }
            if (o.clicks.length || o.evals.length) await page.waitForTimeout(600);
            await scrollThrough(page, o.frames ? 250 : 120);

            const found = await page.evaluate(inspect);
            const shots = [];
            if (o.frames) {
              const total = Math.max(0, (await page.evaluate(() => document.documentElement.scrollHeight)) - height);
              const count = Math.min(o.frames, Math.ceil(total / height) + 1);
              for (let i = 0; i < count; i++) {
                const y = count === 1 ? 0 : Math.round((total * i) / (count - 1));
                await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
                await page.waitForTimeout(o.wait);
                shots.push(await page.screenshot());
              }
              shots.forEach((b, i) => writeFileSync(path.join(out, `${pageName}-${width}-${i + 1}.png`), b));
            } else {
              shots.push(await page.screenshot({ fullPage: true, path: path.join(out, `${pageName}-${width}.png`) }));
            }

            const list = [];
            if (found.overflow) list.push(`side scroll: page is ${found.overflow.scrollWidth}px on a ${found.overflow.screen}px screen. ${found.overflow.wide.join('; ')}`);
            for (const src of found.images) list.push(`broken image: ${src}`);
            for (const f of found.missing) list.push(`missing font: ${f}`);
            for (const e of [...new Set(errors)].slice(0, 5)) list.push(`console error: ${e}`);
            for (const f of [...failures].slice(0, 5)) list.push(`request failed: ${f}`);
            if (found.heroButtonHidden) {
              // Very narrow phones are short too: worth knowing, not worth failing a build over.
              if (width < 360) report.warnings.push(`${where}: hero button not on the first screen: ${found.heroButtonHidden}`);
              else list.push(`hero button not on the first screen: ${found.heroButtonHidden}`);
            }
            for (const f of found.localOnly) report.warnings.push(`font "${f}" is not loaded as a web font, so it only shows on computers that have it installed`);
            report.problems.push(...list.map((p) => `${where}: ${p}`));
            entry.widths[width] = { ...found, consoleErrors: errors, failedRequests: [...failures] };
            columns.push({ width, shots, problems: list.length });
          } catch (e) {
            report.problems.push(`${where}: could not shoot (${e.message.split('\n')[0]})`);
          } finally { await tab.close(); }
        }
        if (columns.length) {
          entry.sheet = path.join(out, `${pageName}-sheet.png`);
          await composeSheet(browser, `${target}${route ? ' #/' + route : ''}`, columns, entry.sheet);
          report.pages.push(entry);
        }
      }
    }
  } finally {
    if (remote) await remote.close().catch(() => {});
    await browser.close();
    servers.forEach((s) => s.close());
  }
  report.warnings = [...new Set(report.warnings)];
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  for (const p of report.pages) console.log(`sheet: ${p.sheet}`);
  console.log(`full-size shots and report.json: ${out}`);
  for (const w of report.warnings) console.log(`warning: ${w}`);
  if (!report.pages.length) { console.log('nothing was shot'); report.problems.forEach((p) => console.log('- ' + p)); process.exit(2); }
  console.log(report.problems.length ? `${report.problems.length} problem(s):` : 'no problems found');
  report.problems.slice(0, 40).forEach((p) => console.log('- ' + p));
  if (report.problems.length > 40) console.log(`- ... ${report.problems.length - 40} more in report.json`);
  process.exit(report.problems.length ? 1 : 0);
}

main().catch((e) => die(`jah-screenshot failed: ${e.message.split('\n')[0]}`));
