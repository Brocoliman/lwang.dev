// Screenshots plus layout, contrast, pixel-scale and motion checks for the DESIGN.md rules.
//   SHOW_DRAFTS=1 npm run build && npm run screenshots
// Serves dist/ with `astro preview` unless BASE is set (e.g. BASE=http://localhost:4321 for a running dev server).
// Writes screenshots/<page>-<width>x<height>-<theme>.png, screenshots/motion-*.png for hovered states,
// and exits 1 if any check fails.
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

// Runs in the page. Every shown dither must be loaded and drawn at exact integer scale:
// an <img> at its natural size, a live <canvas> at a whole multiple of its pixel size.
function ditherFailures(theme) {
  const fails = [];
  for (const box of document.querySelectorAll('[data-dither]'))
    if (box.querySelector('img')) fails.push(`${box.dataset.dither}: still an <img>, the live canvas never replaced it`);
  for (const c of document.querySelectorAll('canvas.dither')) {
    const r = c.getBoundingClientRect(), k = r.width / c.width;
    if (!Number.isInteger(k) || k < 1 || r.height !== c.height * k) fails.push(`canvas ${c.width}×${c.height} drawn at ${r.width}×${r.height}`);
    if (getComputedStyle(c).imageRendering !== 'pixelated') fails.push(`canvas ${c.width}×${c.height}: image-rendering is not pixelated`);
  }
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
  for (const el of document.querySelectorAll('.project .dither')) {
    if (getComputedStyle(el).display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width !== 88 || r.height !== 88) fails.push(`project thumbnail is ${r.width}×${r.height}, not 88×88`);
  }
  return fails;
}

// Counts requestAnimationFrame calls, so a check can tell whether any frame loop is running.
const countFrames = () => {
  window.__frames = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { window.__frames++; return raf(cb); };
};
const frames = (page) => page.evaluate(() => window.__frames);
const waitForCanvases = (page) =>
  page.waitForFunction(() => !document.querySelector('[data-dither] img, [data-sun] .sun-frame img'), null, { timeout: 5000 }).catch(() => {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Hovered states, city switching, idle frame loops and reduced motion, on the homepage at 1280×720.
async function motionChecks(base, failures) {
  for (const theme of THEMES) {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 720 } });
    await context.addInitScript((t) => { localStorage.setItem('theme', t); localStorage.removeItem('sun-city'); }, theme);
    await context.addInitScript(countFrames);
    const page = await context.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await waitForCanvases(page);
    const where = `motion ${theme}`;

    // Nothing hovered: no frame loop may run.
    await page.mouse.move(2, 2);
    await sleep(800);
    let before = await frames(page);
    await sleep(1000);
    if ((await frames(page)) !== before) failures.push(`${where}: requestAnimationFrame runs while nothing is hovered`);

    // Each project thumbnail, hovered.
    const items = page.locator('.project .item');
    for (let i = 0; i < (await items.count()); i++) {
      const item = items.nth(i), name = (await item.locator('b').textContent()).trim().toLowerCase();
      await item.locator('canvas').hover();
      await sleep(450);
      await page.locator('.tile.projects').screenshot({ path: `${OUT}motion-${theme}-hover-${name}.png` });
      if (name === 'modellabs') {
        const a = await item.locator('canvas').screenshot();
        await sleep(120);
        const b = await item.locator('canvas').screenshot();
        if (a.equals(b)) failures.push(`${where}: the torus doesn't spin while hovered`);
      }
      await page.mouse.move(2, 2);
      await sleep(450);
    }
    before = await frames(page);
    await sleep(500);
    if ((await frames(page)) !== before) failures.push(`${where}: a frame loop keeps running after the torus is left`);

    // The music image, hovered.
    await page.locator('.music-image canvas').hover();
    await sleep(450);
    await page.locator('.tile.music').screenshot({ path: `${OUT}motion-${theme}-hover-music.png` });

    // The sun, hovered: caption appears; contrast holds on the hovered (lighter) tile.
    await page.locator('[data-sun] canvas').hover();
    await sleep(500);
    await page.locator('.tile.now').screenshot({ path: `${OUT}motion-${theme}-hover-sun.png` });
    const caption = (await page.locator('.sun-caption').textContent()).trim();
    if (!/(above|Below) the horizon at \d/.test(caption)) failures.push(`${where}: sun caption is "${caption}"`);
    for (const f of await page.evaluate(contrastFailures)) failures.push(`${where} (Now tile hovered): contrast ${f}`);
    await page.mouse.move(2, 2);
    await sleep(500);
    if ((await page.locator('.sun-caption').textContent()).trim()) failures.push(`${where}: sun caption stays after leaving`);

    // Each city: pressed state, remembered choice, and where the sun lands.
    for (const city of ['ba', 'nh']) {
      await page.click(`[data-city="${city}"]`);
      await page.mouse.move(2, 2);
      await sleep(900);
      await page.locator('.tile.now').screenshot({ path: `${OUT}motion-${theme}-sun-${city}.png` });
      const pressed = await page.getAttribute(`[data-city="${city}"]`, 'aria-pressed');
      const saved = await page.evaluate(() => localStorage.getItem('sun-city'));
      if (pressed !== 'true' || saved !== city) failures.push(`${where}: ${city} pressed=${pressed}, saved=${saved}`);
    }
    await context.close();
  }

  // Reduced motion: hovering changes things at once, and nothing moves afterwards.
  const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await context.addInitScript(countFrames);
  const page = await context.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await waitForCanvases(page);
  const targets = [
    ['torus', page.locator('.project .item').nth(1).locator('canvas')],
    ['honing', page.locator('.project .item').nth(0).locator('canvas')],
    ['music', page.locator('.music-image canvas')],
    ['sun', page.locator('[data-sun] canvas')],
  ];
  for (const [name, el] of targets) {
    await el.hover();
    const a = await el.screenshot();
    await sleep(100);
    const b = await el.screenshot();
    if (!a.equals(b)) failures.push(`reduced motion: ${name} still changes 100ms after hover`);
    await page.mouse.move(2, 2);
  }
  await page.click('[data-city="ba"]');
  const s1 = await page.locator('[data-sun] canvas').screenshot();
  await sleep(100);
  const s2 = await page.locator('[data-sun] canvas').screenshot();
  if (!s1.equals(s2)) failures.push('reduced motion: the sun still slides after switching city');
  if ((await frames(page)) !== 0) failures.push(`reduced motion: requestAnimationFrame was called ${await frames(page)} times`);
  await context.close();

  // Without JS: the build-time images show, and the city buttons stay hidden.
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });
  const p2 = await noJs.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  const shown = await p2.evaluate(() => [...document.querySelectorAll('img.dither')].filter((i) => getComputedStyle(i).display !== 'none' && i.naturalWidth > 0).length);
  if (shown < 5) failures.push(`no JS: only ${shown} dithered images show`);
  if (await p2.locator('.sun-row').isVisible()) failures.push('no JS: the city buttons show but do nothing');
  await p2.screenshot({ path: `${OUT}home-1280x720-nojs.png` });
  await noJs.close();
}

// The music page's player. It needs YouTube, so if YouTube can't be reached this is a warning, not a failure.
// The video must stay at least 200×200 (YouTube's terms) at every width; Play, Next and Previous must work.
async function playerChecks(base, failures) {
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(base + '/music/', { waitUntil: 'load' });
    if (!(await page.waitForSelector('.player-ui:not([hidden])', { timeout: 20000 }).catch(() => null))) {
      console.warn('Warning: the YouTube player never became ready (no network?). Player checks skipped.');
      return;
    }
    const read = () => page.evaluate(() => ({
      title: document.querySelector('[data-title]').textContent,
      play: document.querySelector('[data-play]').textContent,
      at: +document.querySelector('[data-seek]').value,
    }));
    await page.click('[data-play]');
    await sleep(4000);
    const playing = await read();
    if (playing.play !== 'Pause' || playing.at < 1) failures.push(`player: Play didn't start playback (${JSON.stringify(playing)})`);
    await page.locator('#working-to').screenshot({ path: `${OUT}music-player-playing.png` });
    await page.click('[data-next]');
    await sleep(1500);
    const next = await read();
    if (next.title === playing.title) failures.push('player: Next stayed on the same track');
    await page.click('[data-prev]');
    await sleep(1500);
    if ((await read()).title !== playing.title) failures.push('player: Previous did not go back');
    await page.click('[data-play]');
    for (const width of [1440, 1280, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await sleep(200);
      const r = await page.locator('#working-to iframe').boundingBox();
      if (!r || r.width < 200 || r.height < 200) failures.push(`player: video is ${r && `${Math.round(r.width)}×${Math.round(r.height)}`} at ${width} wide, under 200×200`);
    }
  } finally {
    await context.close();
  }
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
        await waitForCanvases(page);
        await page.mouse.move(0, 0);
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

  await motionChecks(base, failures);

  await playerChecks(base, failures);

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
