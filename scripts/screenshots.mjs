// Screenshots plus layout, contrast, pixel-scale and motion checks for the DESIGN.md rules.
//   SHOW_DRAFTS=1 npm run build && npm run screenshots
// Serves dist/ with `astro preview` unless BASE is set (e.g. BASE=http://localhost:4321 for a running dev server).
// Writes screenshots/<page>-<width>x<height>-<theme>.png, screenshots/motion-*.png for hovered states,
// screenshots/player-*.png, og-*.png and favicons.png, and exits 1 if any check fails.
import { spawn } from 'node:child_process';
import { mkdir, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { CITIES, SCALE, skyState, isUp, bodyXY } from '../src/lib/sky.js';

const OUT = 'screenshots/';
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];
const THEMES = ['dark', 'light'];
// Three moments in New Haven for the sky. The moon is opposite the sun, so it's up exactly when the sun is down:
// daytime (sun up), early evening (moon just risen, low on the left), late night (moon high).
const SKY_MOMENTS = {
  'day-sun-up': '2026-12-14T18:00:00Z',
  'evening-moon-rising': '2026-12-14T22:30:00Z',
  'night-moon-high': '2026-12-15T03:00:00Z',
};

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

// Runs in the page. The composer line must show each name whole or not at all,
// and every shown project thumbnail must be 88×88.
function clipFailures() {
  const fails = [];
  for (const list of document.querySelectorAll('.names')) {
    const box = list.getBoundingClientRect();
    for (const item of list.children) {
      const r = item.getBoundingClientRect();
      const inside = r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
      const outside = r.left >= box.right || r.top >= box.bottom || r.right <= box.left || r.bottom <= box.top;
      if (!inside && !outside) fails.push(`"${item.textContent.trim().slice(0, 30)}" is partly clipped`);
    }
  }
  for (const el of document.querySelectorAll('.project .dither')) {
    if (getComputedStyle(el).display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width !== 88 || r.height !== 88) fails.push(`project thumbnail is ${r.width}×${r.height}, not 88×88`);
  }
  return fails;
}

// Runs in the page. Every shown dot row and rule ends on a whole dot (its width is 5n − 2), and no rule
// reaches past the text column into the margin.
function dotFailures() {
  const fails = [];
  const rows = [
    ...[...document.querySelectorAll('.toc-row .dots')].map((el) => ({ el, name: `toc row "${el.parentElement.getAttribute('aria-label')}"`, box: el.getBoundingClientRect() })),
    ...[...document.querySelectorAll('.rule, .prose h2:not(:first-child)')].map((el) => {
      const before = getComputedStyle(el, '::before'), r = el.getBoundingClientRect();
      return { el, name: el.matches('.rule') ? `rule above "${(el.nextElementSibling?.textContent ?? '').trim().slice(0, 30)}"` : `rule above "${el.textContent.trim().slice(0, 30)}"`,
        box: { left: r.left, width: parseFloat(before.width) }, rule: true };
    }),
  ];
  for (const { el, name, box, rule } of rows) {
    if (el.closest('[hidden]') || getComputedStyle(el).display === 'none' || !el.getClientRects().length) continue;
    if ((box.width + 2) % 5 !== 0) fails.push(`${name}: ${box.width}px wide, not a whole number of dots`);
    if (!rule) continue;
    // The text column: the entry's heading spans it; elsewhere the page's own 660px column, or a post's prose.
    const column = el.closest('.entry')?.querySelector('.entry-title') ?? el.closest('.prose') ?? document.querySelector('.page-head');
    const right = column.getBoundingClientRect().right;
    if (box.left + box.width > right + 0.5) fails.push(`${name}: ends at ${box.left + box.width}px, past the text column's ${right}px`);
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
  page.waitForFunction(() => !document.querySelector('[data-dither] img, [data-sky] .sky-frame img'), null, { timeout: 5000 }).catch(() => {});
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
      const item = items.nth(i), name = (await item.locator('.title').textContent()).trim().toLowerCase();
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

    // The Working to image, hovered.
    await page.locator('.working-to .item canvas').hover();
    await sleep(450);
    await page.locator('.tile.working-to').screenshot({ path: `${OUT}motion-${theme}-hover-working-to.png` });

    // The sky, hovered: a caption appears; contrast holds on the hovered (lighter) tile.
    await page.locator('[data-sky] canvas').hover();
    await sleep(500);
    await page.locator('.tile.now').screenshot({ path: `${OUT}motion-${theme}-hover-sky.png` });
    const caption = (await page.locator('.sky-caption').textContent()).trim();
    if (!/(Sun \d+° up|Moon up|down)/.test(caption)) failures.push(`${where}: sky caption is "${caption}"`);
    for (const f of await page.evaluate(contrastFailures)) failures.push(`${where} (Now tile hovered): contrast ${f}`);
    await page.mouse.move(2, 2);
    await sleep(500);
    if ((await page.locator('.sky-caption').textContent()).trim()) failures.push(`${where}: sky caption stays after leaving`);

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
    ['working to', page.locator('.working-to .item canvas')],
    ['sky', page.locator('[data-sky] canvas')],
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
  const s1 = await page.locator('[data-sky] canvas').screenshot();
  await sleep(100);
  const s2 = await page.locator('[data-sky] canvas').screenshot();
  if (!s1.equals(s2)) failures.push('reduced motion: the sun still slides after switching city');
  if ((await frames(page)) !== 0) failures.push(`reduced motion: requestAnimationFrame was called ${await frames(page)} times`);
  await context.close();

  // Without JS: the build-time images show, and the city buttons stay hidden.
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });
  const p2 = await noJs.newPage();
  await p2.goto(base + '/', { waitUntil: 'networkidle' });
  const shown = await p2.evaluate(() => [...document.querySelectorAll('img.dither')].filter((i) => getComputedStyle(i).display !== 'none' && i.naturalWidth > 0).length);
  if (shown < 5) failures.push(`no JS: only ${shown} dithered images show`);
  if (await p2.locator('.sky-cities').isVisible()) failures.push('no JS: the city buttons show but do nothing');
  await p2.screenshot({ path: `${OUT}home-1280x720-nojs.png` });
  await noJs.close();
}

// Reads at 1440×900, scrolled so the second entry is at the middle: the sidebar stays in view and the
// second table-of-contents row is the current one. Screenshotted with and without the table hovered.
async function tocChecks(base, failures) {
  for (const theme of THEMES) {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1440, height: 900 } });
    await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
    const page = await context.newPage();
    await page.goto(base + '/reads/', { waitUntil: 'networkidle' });
    const where = `toc ${theme}`;
    await page.evaluate(() => {
      const second = document.querySelectorAll('.entry')[1];
      scrollTo(0, second.getBoundingClientRect().top + scrollY - innerHeight / 2 + 40);
    });
    await page.mouse.move(700, 450);
    await sleep(400);
    const m = await page.evaluate(() => {
      const side = document.querySelector('.sidebar').getBoundingClientRect();
      const rows = [...document.querySelectorAll('.toc-row')];
      return { sideTop: side.top, sideBottom: side.bottom, innerHeight, current: rows.findIndex((r) => r.classList.contains('current')),
        currentColor: rows[1] && getComputedStyle(rows[1].querySelector('.dots')).backgroundImage };
    });
    if (m.sideTop < 0 || m.sideBottom > m.innerHeight) failures.push(`${where}: sidebar is out of view (${m.sideTop}–${m.sideBottom})`);
    if (m.current !== 1) failures.push(`${where}: current row is ${m.current}, not the second`);
    await page.screenshot({ path: `${OUT}reads-scrolled-1440x900-${theme}.png` });
    await page.locator('.toc').hover();
    await sleep(300);
    await page.screenshot({ path: `${OUT}reads-scrolled-toc-hover-1440x900-${theme}.png` });
    const shown = await page.evaluate(() => [...document.querySelectorAll('.toc-title')].every((t) => getComputedStyle(t).opacity === '1'));
    if (!shown) failures.push(`${where}: titles don't show when the table of contents is hovered`);
    await context.close();
  }
}

// Reads at 1440×900, with the middle of the long Hassabis entry at the middle of the window: its margin note is
// stuck 56px from the top, and the next entry's (Levine) is still below the window.
async function stickyChecks(base, failures) {
  for (const theme of THEMES) {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1440, height: 900 } });
    await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
    const page = await context.newPage();
    await page.goto(base + '/reads/', { waitUntil: 'networkidle' });
    const where = `sticky ${theme}`;
    const m = await page.evaluate(() => {
      const entry = document.getElementById('hassabis-ai-revolution');
      const r = entry.getBoundingClientRect();
      scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
      const note = entry.querySelector('.entry-margin').getBoundingClientRect();
      const next = document.querySelector('#levine-dwarkesh .entry-margin').getBoundingClientRect();
      return { noteTop: note.top, nextTop: next.top, innerHeight };
    });
    if (Math.abs(m.noteTop - 56) > 0.5) failures.push(`${where}: the Hassabis note is ${m.noteTop}px from the top, not 56px`);
    if (m.nextTop < m.innerHeight) failures.push(`${where}: the Levine note is already in view (${m.nextTop}px)`);
    await page.mouse.move(700, 450);
    await page.screenshot({ path: `${OUT}reads-sticky-1440x900-${theme}.png` });
    await context.close();
  }
}

// The sky at three fixed moments in New Haven, in both themes: at rest, then with the sun and the moon
// each hovered. The pointer goes to where each body is drawn, computed with the same sky.js the page uses.
async function skyChecks(base, failures) {
  for (const theme of THEMES)
    for (const [name, iso] of Object.entries(SKY_MOMENTS)) {
      const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1440, height: 900 } });
      await context.addInitScript((t) => { localStorage.setItem('theme', t); localStorage.setItem('sun-city', 'nh'); }, theme);
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date(iso));
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await waitForCanvases(page);
      const canvas = page.locator('[data-sky] canvas');
      await canvas.screenshot({ path: `${OUT}sky-${name}-${theme}.png` });
      const state = skyState(CITIES.nh, new Date(iso)), box = await canvas.boundingBox();
      for (const body of ['sun', 'moon']) {
        if (!isUp(state, body)) continue;
        const [x, y] = bodyXY(state, body);
        await page.mouse.move(box.x + x * SCALE, box.y + y * SCALE);
        await sleep(500);
        const caption = (await page.locator('.sky-caption').textContent()).trim();
        const want = body === 'sun' ? /^\d+:\d\d [ap]m\. Sun \d+° up/ : /^\d+:\d\d [ap]m\. Moon up, (waxing|waning), \d+% lit, sets \d+:\d\d [ap]m\.$/;
        if (!want.test(caption)) failures.push(`sky ${name} ${theme}: hovering the ${body} gives "${caption}"`);
        await page.locator('.tile.now').screenshot({ path: `${OUT}sky-${name}-${theme}-hover-${body}.png` });
      }
      await context.close();
    }
}

// The pop-up player, in both themes at 1440×900 and 390×844: opened from the homepage Working to tile, then
// carried to Reads by the sidebar link. The player element and its iframe are marked before navigating and must
// be the very same nodes afterwards (headless Chrome may not play audio, so identity is what's checked).
// YouTube must be reachable for the iframe; if it isn't, the iframe checks are a warning.
async function playerChecks(base, failures) {
  for (const theme of THEMES)
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const size = `${vp.width}x${vp.height}`, where = `player ${size} ${theme}`;
      const context = await browser.newContext({ deviceScaleFactor: 1, viewport: vp });
      await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await context.addInitScript(countFrames);
      const page = await context.newPage();
      try {
        await page.goto(base + '/', { waitUntil: 'networkidle' });
        await waitForCanvases(page);
        await page.click('.working-to a.item');
        if (page.url() !== base + '/') failures.push(`${where}: the Working to tile navigated to ${page.url()} instead of opening the player`);
        const player = page.locator('[data-player]');
        if (!(await player.isVisible())) { failures.push(`${where}: the player didn't open`); continue; }
        const hasVideo = await page.waitForSelector('[data-player] iframe', { timeout: 20000 }).catch(() => null);
        if (!hasVideo) console.warn(`Warning (${where}): YouTube's player never loaded (no network?).`);
        await sleep(2500);
        await page.mouse.move(0, 0);

        const m = await page.evaluate(() => {
          const el = document.querySelector('[data-player]'), r = el.getBoundingClientRect();
          const f = el.querySelector('iframe')?.getBoundingClientRect();
          const s = getComputedStyle(el);
          return {
            role: el.getAttribute('role'), label: el.getAttribute('aria-label'), live: !!el.querySelector('[aria-live="polite"]')?.textContent,
            box: [r.left, r.right, r.bottom, r.width], vw: document.documentElement.clientWidth, vh: innerHeight,
            iframe: f && [f.width, f.height, f.left - r.left, r.right - f.right],
            look: [s.borderTopWidth, s.boxShadow, s.borderRadius, s.paddingTop],
            close: el.querySelector('[data-close]').getAttribute('aria-label'),
            context: el.querySelector('[data-context]').textContent, title: el.querySelector('[data-title]').textContent,
            scroll: document.documentElement.scrollWidth > innerWidth,
          };
        });
        if (m.role !== 'region' || m.label !== 'Music player' || !m.live) failures.push(`${where}: region/label/live line is ${m.role}/${m.label}/${m.live}`);
        if (m.close !== 'Close player') failures.push(`${where}: close button label is ${m.close}`);
        if (m.context !== 'Working to' || !m.title) failures.push(`${where}: shows "${m.context}" / "${m.title}"`);
        if (m.look[0] !== '0px' || m.look[1] !== 'none' || m.look[2] !== '0px' || m.look[3] !== '12px') failures.push(`${where}: border/shadow/radius/padding are ${m.look.join(' / ')}`);
        if (vp.width >= 600) {
          if (m.box[3] !== 380 || m.vw - m.box[1] !== 24 || m.vh - m.box[2] !== 24) failures.push(`${where}: window is ${m.box[3]}px wide, ${m.vw - m.box[1]}px from the right, ${m.vh - m.box[2]}px from the bottom`);
        } else if (m.box[0] !== 16 || m.vw - m.box[1] !== 16 || m.vh - m.box[2] !== 0) failures.push(`${where}: window spans ${m.box[0]}–${m.box[1]} of ${m.vw}, ${m.vh - m.box[2]}px above the bottom`);
        if (m.iframe && (m.iframe[0] !== 356 || m.iframe[1] !== 200 || Math.abs(m.iframe[2] - m.iframe[3]) > 1)) failures.push(`${where}: video is ${m.iframe[0]}×${m.iframe[1]}, ${m.iframe[2]}px and ${m.iframe[3]}px from the sides`);
        if (m.scroll) failures.push(`${where}: scrolls sideways with the player open`);
        for (const f of await page.evaluate(contrastFailures)) failures.push(`${where}: contrast ${f}`);
        await page.screenshot({ path: `${OUT}player-home-${size}-${theme}.png` });

        // Next and Previous move through the list.
        const title = () => page.locator('[data-title]').textContent();
        const first = await title();
        await page.click('[data-next]');
        const second = await title();
        await page.click('[data-prev]');
        if (second === first || (await title()) !== first) failures.push(`${where}: Next/Previous went ${first} → ${second} → ${await title()}`);

        // Navigate with the player open: the same element and iframe, no theme flash, and the page's scripts set up.
        await page.evaluate(() => {
          const el = document.querySelector('[data-player]');
          el.dataset.check = 'kept';
          window.__player = el; window.__iframe = el.querySelector('iframe');
        });
        const flashes = page.evaluate(() => new Promise((done) => {
          const seen = [];
          const mo = new MutationObserver(() => seen.push(document.documentElement.dataset.theme));
          mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
          document.addEventListener('astro:page-load', () => { mo.disconnect(); done(seen); }, { once: true });
        }));
        await page.click('.sidebar a[href="/reads/"]');
        await page.waitForURL('**/reads/');
        const seen = await flashes;
        if (seen.some((t) => t !== theme)) failures.push(`${where}: data-theme went through ${seen.join(', ')} while navigating`);
        await sleep(800);
        const after = await page.evaluate(() => {
          const el = document.querySelector('[data-player]');
          return {
            same: el === window.__player && el.dataset.check === 'kept', count: document.querySelectorAll('[data-player]').length,
            iframe: !window.__iframe || el.querySelector('iframe') === window.__iframe, shown: !el.hidden,
            theme: document.documentElement.dataset.theme, toc: document.querySelectorAll('.toc-row.current').length,
            toggle: !document.querySelector('.theme-toggle').hidden,
          };
        });
        if (!after.same || after.count !== 1) failures.push(`${where}: after navigating, the player is a different element (${after.count} found)`);
        if (!after.iframe) failures.push(`${where}: after navigating, the YouTube iframe was replaced`);
        if (!after.shown) failures.push(`${where}: after navigating, the player is closed`);
        if (after.theme !== theme) failures.push(`${where}: after navigating, the theme is ${after.theme}`);
        if (!after.toggle) failures.push(`${where}: after navigating, the theme toggle wasn't set up`);
        if (vp.width >= 900 && after.toc !== 1) failures.push(`${where}: after navigating, the table of contents has ${after.toc} current rows`);
        await page.mouse.move(0, 0);
        await page.screenshot({ path: `${OUT}player-reads-${size}-${theme}.png` });

        // Then the music page: the playing entry gets the filled ring; a Favorites entry plays from its list.
        await page.click('.sidebar a[href="/music/"]');
        await page.waitForURL('**/music/');
        await sleep(500);
        const on = await page.evaluate(() => [...document.querySelectorAll('.tracks a[aria-current="true"]')].map((a) => [a.dataset.trackList, a.dataset.trackIndex, getComputedStyle(a.querySelector('.ring-on')).display]));
        if (on.length !== 1 || on[0][0] !== 'working-to' || on[0][1] !== '0' || on[0][2] === 'none') failures.push(`${where}: music page marks ${JSON.stringify(on)} as playing`);
        await page.locator('a[data-track-list="favorites"]').nth(1).click();
        await sleep(300);
        if (!page.url().endsWith('/music/')) failures.push(`${where}: a Favorites entry navigated to ${page.url()}`);
        if ((await page.locator('[data-context]').textContent()) !== 'Favorites') failures.push(`${where}: a Favorites entry didn't play from Favorites`);
        await page.locator('a[data-track-list="favorites"]').nth(1).scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        await page.screenshot({ path: `${OUT}player-music-favorites-${size}-${theme}.png` });

        // Close: hidden, nothing marked, and no frame loop left running.
        await page.click('[data-close]');
        if (await player.isVisible()) failures.push(`${where}: Close didn't hide the player`);
        if (await page.locator('[data-track-list][aria-current]').count()) failures.push(`${where}: an entry stays marked after Close`);
        await sleep(200);
        const before = await frames(page);
        await sleep(600);
        if ((await frames(page)) !== before) failures.push(`${where}: requestAnimationFrame still runs after Close`);
      } finally {
        await context.close();
      }
    }

  // The waveform scrolls while a track plays and never under reduced motion. Needs YouTube to actually play.
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1440, height: 900 }, reducedMotion });
    const page = await context.newPage();
    try {
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      await page.click('.working-to a.item');
      const playing = await page.waitForSelector('[data-player][data-playing]', { timeout: 20000 }).catch(() => null);
      if (!playing) { console.warn(`Warning (${reducedMotion}): the track never started playing (no network, or autoplay blocked); waveform check skipped.`); continue; }
      const wave = page.locator('[data-player] .wave');
      const a = await wave.screenshot();
      await sleep(400);
      const b = await wave.screenshot();
      const moved = !a.equals(b);
      if (reducedMotion === 'reduce' && moved) failures.push('player: the waveform moves under reduced motion');
      if (reducedMotion === 'no-preference' && !moved) failures.push('player: the waveform stands still while a track plays');
      if (reducedMotion === 'no-preference') {
        await page.frameLocator('[data-player] iframe').locator('video').evaluate((v) => v.pause()).catch(() => {});
        await page.waitForSelector('[data-player]:not([data-playing])', { timeout: 5000 }).catch(() => {});
        const c = await wave.screenshot();
        await sleep(400);
        if (!c.equals(await wave.screenshot())) failures.push('player: the waveform keeps scrolling after the track is paused');
      }
    } finally {
      await context.close();
    }
  }
}

// Each link preview opened as a file: exactly 1200×630, and nothing but background in the 64px padding,
// so no text runs off the card.
async function ogChecks(failures) {
  const files = ['public/og/site.png', ...(await readdir('public/og/posts')).map((f) => `public/og/posts/${f}`)];
  const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1200, height: 630 } });
  const page = await context.newPage();
  for (const file of files) {
    const name = file.replace(/^public\/og\//, '').replace(/\//g, '-').replace(/\.png$/, '');
    await page.goto('file://' + resolve(file));
    const dims = await page.evaluate(() => [document.images[0].naturalWidth, document.images[0].naturalHeight]);
    if (dims[0] !== 1200 || dims[1] !== 630) failures.push(`og ${name}: ${dims.join('×')}, not 1200×630`);
    await page.screenshot({ path: `${OUT}og-${name}.png` });
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let stray = 0;
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        if (x >= 64 && x < info.width - 64 && y >= 64 && y < info.height - 64) continue;
        const i = (y * info.width + x) * 3;
        if (data[i] !== 0x17 || data[i + 1] !== 0x17 || data[i + 2] !== 0x17) stray++;
      }
    if (stray) failures.push(`og ${name}: ${stray} pixels drawn in the 64px padding (text or image cut off at the edge)`);
  }
  await context.close();
}

// The tab icons at their real sizes, side by side on one page, in both themes' backgrounds.
async function faviconChecks(base, failures) {
  const context = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 520, height: 470 } });
  const page = await context.newPage();
  await page.setContent(`<body style="margin:0;display:grid;gap:16px;padding:16px;font:12px monospace">
    ${['#171717', '#e8e8e5'].map((bg) => `<div style="display:flex;gap:16px;align-items:end;background:${bg};padding:12px">
      <img src="${base}/favicon.svg" width="32" height="32"><img src="${base}/favicon.svg" width="16" height="16">
      <img src="${base}/favicon-32.png"><img src="${base}/favicon-16.png"><img src="${base}/apple-touch-icon.png"></div>`).join('')}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  const sizes = await page.evaluate(() => [...document.images].slice(0, 5).map((i) => `${i.naturalWidth}×${i.naturalHeight}`));
  if (sizes.join(' ') !== '32×32 32×32 32×32 16×16 180×180') failures.push(`favicons: natural sizes are ${sizes.join(' ')}`);
  await page.screenshot({ path: `${OUT}favicons.png` });
  await page.goto(base + '/');
  const links = await page.evaluate(() => [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map((l) => l.getAttribute('href')));
  if (links.join(' ') !== '/favicon.svg /favicon-32.png /favicon-16.png /apple-touch-icon.png') failures.push(`favicons: linked as ${links.join(' ')}`);
  await context.close();
}

// /cv is a redirect page that sends the browser to the CV on Google Drive.
async function cvCheck(base, failures) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const toDrive = page.waitForRequest((r) => r.url().startsWith('https://drive.google.com/file/d/13tZmYCQINCc5MoM5BidR_Jeu7VaXdCP1/'), { timeout: 10000 }).catch(() => null);
  await page.goto(base + '/cv').catch(() => {});
  if (!(await toDrive)) failures.push('/cv: the browser was not sent to the CV on Google Drive');
  await context.close();
}

const preview = process.env.BASE ? null : await startPreview();
const base = process.env.BASE ?? preview.base;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const failures = [];

try {
  await mkdir(OUT, { recursive: true });

  // The newest post linked from /posts/ stands in for "a post".
  const probe = await browser.newPage();
  await probe.goto(`${base}/posts/`);
  const postHref = await probe.locator('.entry-title a').first().getAttribute('href').catch(() => null);
  await probe.close();
  const pages = [
    { key: 'home', path: '/' },
    { key: 'reads', path: '/reads/' },
    { key: 'papers', path: '/papers/' },
    { key: 'tidbits', path: '/tidbits/' },
    { key: 'posts', path: '/posts/' },
    ...(postHref ? [{ key: 'post', path: postHref }] : []),
    { key: 'music', path: '/music/' },
    { key: 'projects', path: '/projects/' },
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
        if (vp.width === 1440) {
          const sides = await page.evaluate(() => { const r = document.querySelector('.frame').getBoundingClientRect(); return [r.left, document.documentElement.clientWidth - r.right]; });
          if (Math.abs(sides[0] - sides[1]) > 1) failures.push(`${where}: margins outside the frame are ${sides[0]}px and ${sides[1]}px`);
        }
        if (m.scrollWidth > m.innerWidth) failures.push(`${where}: scrolls sideways (${m.scrollWidth} > ${m.innerWidth})`);
        for (const f of await page.evaluate(contrastFailures)) failures.push(`${where}: contrast ${f}`);
        for (const f of await page.evaluate(ditherFailures, theme)) failures.push(`${where}: dither ${f}`);
        for (const f of await page.evaluate(clipFailures)) failures.push(`${where}: ${f}`);
        for (const f of await page.evaluate(dotFailures)) failures.push(`${where}: ${f}`);
      }
      await page.close();
    }
    await context.close();
  }

  await motionChecks(base, failures);
  await tocChecks(base, failures);
  await stickyChecks(base, failures);
  await skyChecks(base, failures);

  await playerChecks(base, failures);
  await ogChecks(failures);
  await faviconChecks(base, failures);
  await cvCheck(base, failures);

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
