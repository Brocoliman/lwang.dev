// Screenshots plus layout, contrast and pixel-scale checks for the DESIGN.md rules.
//   SHOW_DRAFTS=1 npm run build && npm run screenshots
// Serves dist/ with `astro preview` unless BASE is set (e.g. BASE=http://localhost:4321 for a running dev server).
// Writes screenshots/<page>-<width>x<height>-<theme>.png and exits 1 if any check fails.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = 'screenshots/';
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];
const THEMES = ['dark', 'light'];
const ONE_SCREEN = ['1440x900', '1280x720'];

async function startPreview() {
  const port = 4329;
  // Run Astro's own binary (not via npx) so stopping this process stops the server.
  const proc = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--port', String(port), '--ignore-lock'],
    { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    proc.stdout.on('data', (d) => d.toString().includes(`${port}`) && resolve());
    proc.on('exit', (code) => reject(new Error(`astro preview exited (${code}). Run a build first.`)));
  });
  return { base: `http://localhost:${port}`, stop: () => proc.kill() };
}

// Runs in the page. Returns text elements whose color fails 4.5:1 against their effective background.
function contrastFailures() {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  };
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  const background = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const bg = parse(getComputedStyle(e).backgroundColor);
      if (bg && bg.a > 0) layers.push(bg);
      if (bg && bg.a === 1) break;
    }
    return layers.reduceRight((acc, layer) => over(layer, acc), { r: 255, g: 255, b: 255, a: 1 });
  };
  const lum = ({ r, g, b }) => {
    const ch = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  const fails = [];
  for (const el of document.querySelectorAll('body *')) {
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) continue;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (style.visibility === 'hidden' || style.display === 'none' || rect.width === 0 || rect.height === 0) continue;
    const bg = background(el);
    const fg = over(parse(style.color), bg);
    const r = ratio(fg, bg);
    if (r < 4.5) fails.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 40)}" ${hex(fg)} on ${hex(bg)} = ${r.toFixed(2)}`);
  }
  return fails;
}

// Runs in the page. Every shown dither must be loaded and drawn at exactly its natural pixel size.
function ditherFailures(theme) {
  const fails = [];
  for (const img of document.querySelectorAll('img.dither')) {
    const shown = getComputedStyle(img).display !== 'none';
    const wantShown = img.classList.contains(`dither-${theme}`);
    const name = img.getAttribute('src');
    if (shown !== wantShown) { fails.push(`${name}: shown=${shown} in ${theme} theme`); continue; }
    if (!shown) continue;
    if (!img.complete || img.naturalWidth === 0) { fails.push(`${name}: not loaded`); continue; }
    const rect = img.getBoundingClientRect();
    if (rect.width !== img.naturalWidth || rect.height !== img.naturalHeight)
      fails.push(`${name}: drawn ${rect.width}×${rect.height}, natural ${img.naturalWidth}×${img.naturalHeight}`);
    if (getComputedStyle(img).imageRendering !== 'pixelated') fails.push(`${name}: image-rendering is not pixelated`);
  }
  return fails;
}

// Runs in the page. Clipped lists (row-2 tiles, the composer line) must show each item whole or not at all,
// and every shown project thumbnail must be 88×88.
function clipFailures() {
  const fails = [];
  for (const list of document.querySelectorAll('.fit, .names')) {
    const box = list.getBoundingClientRect();
    for (const item of list.children) {
      const r = item.getBoundingClientRect();
      const inside = r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
      const outside = r.left >= box.right || r.top >= box.bottom || r.right <= box.left || r.bottom <= box.top;
      if (!inside && !outside) fails.push(`"${item.textContent.trim().slice(0, 30)}" is partly clipped`);
      if (list.classList.contains('fit') && outside !== item.inert) fails.push(`"${item.textContent.trim().slice(0, 30)}" inert=${item.inert} but ${outside ? 'hidden' : 'shown'}`);
    }
  }
  for (const img of document.querySelectorAll('.project img.dither')) {
    if (getComputedStyle(img).display === 'none') continue;
    const r = img.getBoundingClientRect();
    if (r.width !== 88 || r.height !== 88) fails.push(`${img.getAttribute('src')}: thumbnail is ${r.width}×${r.height}, not 88×88`);
  }
  return fails;
}

const preview = process.env.BASE ? null : await startPreview();
const base = process.env.BASE ?? preview.base;
const browser = await chromium.launch();
const failures = [];

try {
  await mkdir(OUT, { recursive: true });

  // The newest post linked from /posts/ stands in for "a post".
  const probe = await browser.newPage();
  await probe.goto(`${base}/posts/`);
  const postHref = await probe.locator('.entry h3 a').first().getAttribute('href').catch(() => null);
  await probe.close();
  const pages = [
    { key: 'home', path: '/' },
    ...(postHref ? [{ key: 'post', path: postHref }] : []),
    { key: 'projects', path: '/projects/' },
    { key: 'music', path: '/music/' },
  ];
  if (!postHref) failures.push('No post found on /posts/. Build with SHOW_DRAFTS=1 to include drafts.');

  for (const theme of THEMES) {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
    for (const vp of VIEWPORTS) {
      const page = await context.newPage();
      await page.setViewportSize(vp);
      const size = `${vp.width}x${vp.height}`;
      for (const { key, path } of pages) {
        const where = `${key} ${size} ${theme}`;
        await page.goto(base + path, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
        await page.screenshot({ path: `${OUT}${key}-${size}-${theme}.png`, fullPage: true });

        const m = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          scrollHeight: document.documentElement.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
          innerHeight, innerWidth,
        }));
        if (m.theme !== theme) failures.push(`${where}: data-theme is ${m.theme}`);
        if (key === 'home' && ONE_SCREEN.includes(size) && m.scrollHeight > m.innerHeight)
          failures.push(`${where}: scrolls vertically (${m.scrollHeight} > ${m.innerHeight})`);
        if (m.scrollWidth > m.innerWidth) failures.push(`${where}: scrolls sideways (${m.scrollWidth} > ${m.innerWidth})`);
        for (const f of await page.evaluate(contrastFailures)) failures.push(`${where}: contrast ${f}`);
        for (const f of await page.evaluate(ditherFailures, theme)) failures.push(`${where}: dither ${f}`);
        for (const f of await page.evaluate(clipFailures)) failures.push(`${where}: ${f}`);
      }
      await page.close();
    }
    await context.close();
  }

  // The toggle switches theme and the choice survives a reload.
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base + '/');
  await page.click('.theme-toggle');
  await page.reload();
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  if (after !== 'light') failures.push(`toggle: theme after click and reload is ${after}`);
  await context.close();
} finally {
  await browser.close();
  preview?.stop();
}

const unique = [...new Set(failures)];
console.log(unique.length ? `${unique.length} problems:\n` + unique.join('\n') : 'All checks passed.');
console.log(`Screenshots in ${OUT}`);
process.exit(unique.length ? 1 : 0);
