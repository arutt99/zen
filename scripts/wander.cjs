// Run after build with Playwright. All file operations use a temporary browser profile.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('file://' + path.resolve('dist/index.html') + '?look=lanternfall');
    await page.waitForFunction(() => window.__mb);
    await page.locator('#wind').tap();
    await page.waitForFunction(() => window.__mb.trail.length > 0);
    await page.locator('#menu-btn').tap();
    await page.locator('#wander').check();
    await page.locator('[data-hour="dusk"]').tap();
    await page.screenshot({ path: 'test-results/world.png' });
    const [photo] = await Promise.all([page.waitForEvent('download'), page.locator('#photo').tap()]);
    await photo.saveAs('test-results/landscape.png');
    assert.ok(fs.statSync('test-results/landscape.png').size > 5000);
    console.log('PASS wind, dusk, photo');
    await page.locator('[data-page="files"]').tap();
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#backup').tap()]);
    const backup = await file.path();
    const contents = JSON.parse(fs.readFileSync(backup, 'utf8'));
    assert.ok(contents.data.settings.wander);
    await page.locator('#backup-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await page.waitForFunction(() => document.querySelector('#backup-status').textContent.includes('unchanged'));
    await page.locator('#menu-close').tap();
    await page.locator('#wandering').tap();
    assert.equal(await page.evaluate(() => window.__mb.wandering), false);
    await page.locator('#menu-btn').tap();
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([page.waitForEvent('load'), page.locator('#backup-file').setInputFiles({
      name:'restore.json', mimeType:'application/json', buffer:fs.readFileSync(backup) })]);
    await page.waitForFunction(() => window.__mb?.wandering);
    assert.equal(await page.evaluate(() => window.__mb.time), 0.8);
    assert.deepEqual(errors, []);
    console.log('PASS invalid file rejected and backup restored through reload');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
