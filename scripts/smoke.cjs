// Browser smoke test: loads dist/index.html at phone and laptop sizes, checks it boots without
// errors, the canvas is not blank, keyboard and touch move the caretaker, the core loop gathers and
// deposits, later sites stay hidden, a poem stone can be read, a reload keeps exactly what was delivered
// and read, and saves a screenshot of each run. Phase 4: the journey — walk out through the open trail gate
// to the bamboo grove, cut bamboo, reload there (place and satchel kept), and travel home by the map.
// Phase 5: a chosen season, a seasonal find, a decoration and a building style survive a reload.
// Needs Playwright (`npm i -D playwright` locally; preinstalled in some CI images).
const path = require('node:path');
const fs = require('node:fs');
const { chromium, devices } = require('playwright');

const file = 'file://' + path.resolve(__dirname, '../dist/index.html');
const outDir = path.resolve(__dirname, '../test-results');
fs.mkdirSync(outDir, { recursive: true });

async function run(name, contextOpts, drive, { needMove = true, query = '' } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(file + query);
  // Software GL in CI containers can run at a few fps, so give it time.
  await page.waitForFunction(() => window.__mb && window.__mb.fps > 0, null, { timeout: 90000 });
  // Let shader compilation and the first frames settle before driving.
  await page.waitForTimeout(3000);
  const start = await page.evaluate(() => window.__mb.pos);
  // Track the caretaker's top speed during the drive: at ~1 fps (software GL, laptop size) the distance
  // walked is tiny, but speed shows the input reached the movement code.
  await page.evaluate(() => { window.__topSpeed = 0; setInterval(() => { window.__topSpeed = Math.max(window.__topSpeed, window.__mb.speed); }, 50); });
  await drive(page);
  const topSpeed = await page.evaluate(() => window.__topSpeed);
  const end = await page.evaluate(() => window.__mb.pos);
  const moved = Math.hypot(end.x - start.x, end.z - start.z);
  // Non-blank check: sample the composited screenshot for colour variety.
  const shot = path.join(outDir, `smoke-${name}.png`);
  // Software GL can take well over 30 s to hand back a 1280x720 frame in a busy container.
  await page.screenshot({ path: shot, timeout: 120000 });
  const variety = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const g = document.createElement('canvas');
    g.width = 32; g.height = 18;
    const x = g.getContext('2d');
    x.drawImage(img, 0, 0, 32, 18);
    const d = x.getImageData(0, 0, 32, 18).data;
    const set = new Set();
    for (let i = 0; i < d.length; i += 4) set.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
    return set.size;
  }, fs.readFileSync(shot).toString('base64'));
  const info = await page.evaluate(() => ({ fps: window.__mb.fps, tier: window.__mb.tier }));
  await browser.close();
  const ok = errors.length === 0 && (!needMove || (moved > 0.5 && topSpeed > 1)) && variety > 12;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: moved ${moved.toFixed(2)} m (top speed ${topSpeed.toFixed(1)} m/s), ${variety} colour buckets, tier ${info.tier}, ${info.fps} fps (software GL), screenshot ${path.relative(process.cwd(), shot)}`);
  for (const e of errors) console.log('   error:', e);
  return ok;
}

(async () => {
  // Software GL renders a 1280x720 frame in a second or more, too slow for input to show up in time,
  // so the laptop run checks layout and rendering, and keyboard movement is checked in a small window.
  // The laptop run loads the default look (Lanternfall+, A6). Its rich detail runs at 1-2 fps in software
  // GL, too slow for the movement checks, so those use plain Lanternfall: same game, lighter drawing.
  const LIGHT = '?look=lanternfall';
  const laptop = await run('laptop', { viewport: { width: 1280, height: 720 } }, async (page) => {
    await page.waitForTimeout(3000);
    const look = await page.evaluate(() => window.__mb.look);
    if (look !== 'lanternfallplus') throw new Error(`default look is ${look}, expected lanternfallplus`);
  }, { needMove: false });
  const keyboard = await run('keyboard', { viewport: { width: 640, height: 360 } }, async (page) => {
    await page.keyboard.press('KeyL');
    await page.waitForFunction(() => window.__mb.guide === 'words:poem_gate');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(4000);
    await page.keyboard.up('KeyD');
  }, { query: LIGHT });
  const phone = await run('phone', { ...devices['iPhone 13 landscape'] }, async (page) => {
    // Drag a floating joystick on the left of the screen with a synthetic touch pointer.
    await page.evaluate(async () => {
      const el = document.getElementById('game');
      const fire = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
      fire('pointerdown', 150, 250);
      for (let i = 1; i <= 10; i++) { fire('pointermove', 150 + i * 6, 250); await new Promise((r) => setTimeout(r, 16)); }
      await new Promise((r) => setTimeout(r, 3000));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', clientX: 210, clientY: 250 }));
    });
  }, { query: LIGHT });
  // The core loop in the real build: stand by a tree until wood arrives, then on the shelter site until
  // some is delivered, then reload and check the delivered amount and satchel came back exactly.
  const loopRun = await run('loop', { viewport: { width: 640, height: 360 } }, async (page) => {
    const wait = (fn) => page.waitForFunction(fn, null, { timeout: 120000, polling: 200 });
    const tree = await page.evaluate(() => window.__mb.nodes.find((n) => n.id.startsWith('tree')));
    await page.evaluate((t) => window.__mb.teleport(t.x - 1.3, t.z), tree);
    await wait(() => window.__mb.satchel.wood >= 3);
    await page.evaluate(() => window.__mb.teleport(9.5, -1.1));
    await wait(() => (window.__mb.deposits.shelter?.wood ?? 0) >= 2);
    await page.evaluate(() => window.__mb.teleport(2, 9)); // walk off mid-deposit
    // Phase 3: the next site stays hidden until the shelter is done; a poem stone joins the collection.
    const open = await page.evaluate(() => window.__mb.open);
    if (JSON.stringify(open) !== '["shelter"]') throw new Error(`only the shelter should be open, got ${JSON.stringify(open)}`);
    await page.evaluate(() => window.__mb.teleport(5.2, 14.0));
    await wait(() => window.__mb.context === 'words:poem_gate');
    await page.evaluate(() => window.__mb.pressContext());
    await wait(() => window.__mb.collection.includes('poem_gate'));
    const before = await page.evaluate(() => ({ s: window.__mb.satchel, d: window.__mb.deposits, c: window.__mb.collection }));
    await page.reload();
    await wait(() => window.__mb && window.__mb.fps > 0);
    const after = await page.evaluate(() => ({ s: window.__mb.satchel, d: window.__mb.deposits, c: window.__mb.collection }));
    const same = JSON.stringify(before) === JSON.stringify(after);
    console.log(`   loop: before reload ${JSON.stringify(before)}, after ${JSON.stringify(after)} → ${same ? 'kept' : 'CHANGED'}`);
    if (!same) throw new Error('reload changed the saved facts');
    // The reload cleared the speed tracker; restart it and walk south so the movement check passes too.
    await page.evaluate(() => { window.__topSpeed = 0; setInterval(() => { window.__topSpeed = Math.max(window.__topSpeed, window.__mb.speed); }, 50); });
    await page.keyboard.down('KeyS');
    await page.waitForTimeout(4000);
    await page.keyboard.up('KeyS');
  }, { query: LIGHT });
  const journey = await run('journey', { viewport: { width: 640, height: 360 } }, async (page) => {
    const wait = (fn, t = 180000) => page.waitForFunction(fn, null, { timeout: t, polling: 200 });
    const facts = () => page.evaluate(() => ({ place: window.__mb.place, places: window.__mb.places, s: window.__mb.satchel, d: window.__mb.deposits }));
    // The home valley built (as facts), then walk north-east out through the trail gate.
    await page.evaluate(() => { for (const [s, w, st] of [['shelter', 6, 0], ['gravel_garden', 4, 6], ['meditation_hall', 14, 10], ['bell_tower', 10, 8]]) window.__mb.deliver(s, w, st); });
    await page.evaluate(() => window.__mb.teleport(17.6, -16.8));
    await page.keyboard.down('KeyW'); await page.keyboard.down('KeyD');
    await wait(() => window.__mb.place === 'bamboo_grove' && !window.__mb.travelling);
    await page.keyboard.up('KeyW'); await page.keyboard.up('KeyD');
    const grove = await facts();
    if (JSON.stringify(grove.places) !== '["bamboo_grove","home_valley"]') throw new Error(`grove not discovered: ${JSON.stringify(grove)}`);
    const clump = await page.evaluate(() => window.__mb.nodes.find((n) => n.kind === 'bamboo'));
    await page.evaluate((n) => window.__mb.teleport(n.x - 1.2, n.z), clump);
    await wait(() => window.__mb.satchel.bamboo >= 2);
    await page.evaluate(() => window.__mb.teleport(5.2, -7.6)); // by the map board, away from the clump
    await page.waitForTimeout(1500);
    const before = await facts();
    await page.reload();
    await wait(() => window.__mb && window.__mb.fps > 0);
    const after = await facts();
    console.log(`   journey: before reload ${JSON.stringify(before)}, after ${JSON.stringify(after)}`);
    if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('reload in the grove changed the facts or the place');
    await wait(() => window.__mb.context === 'map');
    await page.evaluate(() => window.__mb.pressContext());
    await wait(() => window.__mb.mapOpen);
    await page.evaluate(() => window.__mb.pressContext());
    await wait(() => window.__mb.place === 'home_valley' && !window.__mb.travelling);
    const home = await facts();
    if (home.s.bamboo !== before.s.bamboo) throw new Error('bamboo did not come home');
    console.log(`   journey: home by map with ${home.s.bamboo} bamboo`);
    await page.evaluate(() => { window.__topSpeed = 0; setInterval(() => { window.__topSpeed = Math.max(window.__topSpeed, window.__mb.speed); }, 50); });
    // Check actual movement after returning home, not the distance between the two maps.
    const arrival = await page.evaluate(() => window.__mb.pos.z);
    await page.keyboard.down('KeyS');
    await page.waitForFunction(z => window.__mb.pos.z > z + 0.5 && window.__topSpeed > 1,
      arrival, { polling: 200, timeout: 60000 });
    await page.keyboard.up('KeyS');
  }, { query: LIGHT });
  // Phase 5: choose autumn, look at the season's find, decorate (F opens the mode; a lantern placed with the
  // game's own checks), restyle the hall, open the book, then reload: the season setting, the find, the
  // decoration and the style all come back.
  const seasons = await run('seasons', { viewport: { width: 640, height: 360 } }, async (page) => {
    const wait = (fn, t = 120000) => page.waitForFunction(fn, null, { timeout: t, polling: 200 });
    await page.evaluate(() => { for (const [s, w, st] of [['shelter', 6, 0], ['gravel_garden', 4, 6], ['meditation_hall', 14, 10]]) window.__mb.deliver(s, w, st); window.__mb.setSeason('autumn'); });
    await wait(() => window.__mb.season === 'autumn' && window.__mb.finds.includes('find_leaf'));
    await page.evaluate(() => window.__mb.teleport(17.0, 7.4));
    await wait(() => window.__mb.context === 'find:find_leaf');
    await page.evaluate(() => window.__mb.pressContext());
    await wait(() => window.__mb.collection.includes('find_leaf'));
    await page.keyboard.press('KeyF');
    await wait(() => window.__mb.decorating);
    const why = await page.evaluate(() => window.__mb.decorate('stone_lantern', 5.0, 8.8, 0.3));
    if (why !== null) throw new Error(`could not place a lantern: ${why}`);
    const bad = await page.evaluate(() => window.__mb.decorate('stone_lantern', 1.6, 12));
    if (bad !== 'path') throw new Error(`a lantern on the path should be refused, got ${bad}`);
    await page.keyboard.press('KeyF');
    await wait(() => !window.__mb.decorating);
    await page.evaluate(() => { window.__mb.setStyle('meditation_hall', 'temple'); window.__mb.openBook(true); window.__mb.openBook(false); });
    const facts = () => page.evaluate(() => ({ season: window.__mb.season, c: window.__mb.collection, d: window.__mb.decorations, st: window.__mb.styles }));
    await page.waitForTimeout(1500);
    const before = await facts();
    await page.reload();
    await wait(() => window.__mb && window.__mb.fps > 0);
    const after = await facts();
    console.log(`   seasons: before reload ${JSON.stringify(before)}, after ${JSON.stringify(after)}`);
    if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('reload changed the season, finds, decorations or styles');
    if (after.d.length !== 1 || after.st.meditation_hall !== 'temple') throw new Error('decoration or style missing');
    await page.evaluate(() => { window.__topSpeed = 0; setInterval(() => { window.__topSpeed = Math.max(window.__topSpeed, window.__mb.speed); }, 50); });
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(4000);
    await page.keyboard.up('KeyA');
  }, { query: LIGHT });
  process.exit(laptop && keyboard && phone && loopRun && journey && seasons ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
