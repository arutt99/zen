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
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))});
    page.on('pageerror',e=>console.error(e));
    await page.waitForFunction(() => window.__mb);
    const shot = async name => {
      await page.evaluate(()=> new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await page.screenshot({path:'test-results/'+name+'.png'});
      console.log(name);
    };
    await page.evaluate(()=>{__mb.setTime('day');__mb.setSeason('autumn');__mb.teleport(2.2,14);});
    await page.locator('#tend').tap();
    await page.waitForFunction(()=>document.querySelector('#stroke').textContent.includes('Sweep'));
    await shot('sweep');
    await page.locator('#stroke').tap();
    await page.waitForFunction(()=>Object.values(__mb.care).length===1);
    assert.equal(await page.evaluate(()=>Object.values(__mb.care)[0].strokes),1);
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>Object.values(__mb.care)[0].strokes===5);
    await page.keyboard.up('Space');
    await shot('swept');
    await page.locator('#tool').selectOption('Hands');
    await page.evaluate(()=>__mb.teleport(3.7,12.9));
    await page.keyboard.press('e');
    await page.waitForFunction(()=>__mb.care.valley_sticks);
    await page.locator('#breeze').tap();
    assert.deepEqual(await page.evaluate(()=>Object.keys(__mb.care)),['valley_sticks']);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>__mb.tending),false);
    await page.reload();
    await page.waitForFunction(()=>window.__mb);
    assert.equal(await page.evaluate(()=>__mb.care.valley_sticks.strokes),1);
    await page.evaluate(()=>{__mb.setSeason('winter');__mb.teleport(2.2,14);});
    await page.keyboard.press('t');
    await page.waitForFunction(()=>document.querySelector('#stroke').textContent.includes('Push'));
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>Object.keys(__mb.care).length===2);
    await shot('winter');
    await page.keyboard.up('Space');
    await page.keyboard.press('t');
    await page.evaluate(()=>{__mb.restoreAll();__mb.setSeason('autumn');__mb.teleport(-2,-8.55);__mb.settle()});
    await page.keyboard.press('t');
    await page.locator('#tool').selectOption('Brush');
    await page.waitForFunction(()=>document.querySelector('#stroke').textContent.includes('Scrub'));
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>__mb.care.valley_meditation_hall_steps);
    await shot('temple');
    await page.keyboard.up('Space');
    assert.deepEqual(errors,[]);
    console.log('PASS tending');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
