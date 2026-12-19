import { browser, file } from './browser.mjs';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
// Exercise the exact standalone file with real touch events, without test hooks or clock overrides.
mkdirSync('.preview', { recursive: true });
const b = await browser();
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  offline: true,
});
p.setDefaultTimeout(75000);
const errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push(r.url());
});
p.on('crash', () => errors.push('crash'));
const shot = (n) => p.screenshot({ path: '.preview/ride-' + n + '.jpg', quality: 95 });
const tap = (id) => p.locator('#bus' + id).tap();
const has = async (id, text) => {
  await p
    .locator('#bus' + id + ':visible')
    .filter({ hasText: text })
    .waitFor();
  console.log(id, text);
};
try {
  const cd = await p.context().newCDPSession(p);
  const pad = async (down) => {
    const box = down ? await p.locator('#busPad').boundingBox() : null;
    await cd.send('Input.dispatchTouchEvent', {
      type: down ? 'touchStart' : 'touchEnd',
      touchPoints: down ? [{ x: box.x + box.width * 0.5, y: box.y + 7 }] : [],
    });
  };
  await p.goto(file('NUTC-Bus.html'), { waitUntil: 'commit' });
  await p.waitForSelector('#boot', { state: 'detached' });
  await p.locator('#startPlay').tap();
  await p.locator('#startGuide').waitFor({ state: 'hidden' });
  assert.equal(await p.locator('#modal').isVisible(), false);
  assert.equal(await p.locator('#busHud').isVisible(), false);
  await p.locator('#activities').tap();
  await p.locator('[data-action=bus]').tap();
  await p.waitForSelector('#lifePane[data-kind=transit]:visible');
  assert.equal(await p.locator('video').count(), 0);
  await p.locator('.choices button').first().tap();
  await has('Action', '招手');
  await tap('Action');
  await tap('Sound');
  await has('Sound', '靜音');

  await has('Info', '走進前門');
  await shot('ready');
  await pad(true);
  await has('Action', '刷卡上車');
  await p.waitForTimeout(520);
  await pad(false);
  await p.waitForTimeout(1350);
  await has('Action', '刷卡上車');
  await tap('Action');
  await has('Action', '按下車鈴');
  await tap('Turn');
  await pad(true);
  await has('Seat', '坐');
  await pad(false);
  await tap('Seat');
  await has('Seat', '站起來');
  await p.waitForTimeout(1380);
  await shot('seated');
  await tap('Action');
  await has('Action', '已按鈴');
  await tap('Seat');
  await tap('Turn');
  await pad(true);
  await has('Info', '後門');
  await pad(false);
  await tap('Turn');
  await tap('Fast');
  await p.waitForTimeout(900);
  await shot('rear');
  await has('Phase', '抵達');
  await has('Action', '刷卡下車');
  await tap('Action');
  await p.waitForFunction(
    () =>
      document.getElementById('busInfo').textContent.includes('先轉向') ||
      document.getElementById('busInfo').textContent.includes('走下車')
  );
  if (await p.locator('#busAction').isVisible()) await tap('Action');
  await pad(true);
  await p.waitForSelector('#hud:visible');
  await pad(false);
  await p.waitForTimeout(780);
  await shot('out');
  assert.deepEqual(errors, []);
  console.log(
    'Offline release passed with real touch input, active audio, zero contact with network, no videos'
  );
} catch (e) {
  console.log(
    await p
      .locator('#busHud')
      .innerText()
      .catch(() => '')
  );
  await shot('error');
  throw e;
} finally {
  await b.close();
}
