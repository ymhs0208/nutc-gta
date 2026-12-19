import { browser, file } from './browser.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';

fs.mkdirSync('.preview', { recursive: true });
const b = await browser();
try {
  for (const [label, width, height] of [
    ['desktop', 1344, 834],
    ['phone', 390, 844],
    ['landscape', 740, 370],
  ]) {
    const mobile = label !== 'desktop';
    const p = await b.newPage({
      viewport: { width, height },
      offline: true,
      hasTouch: mobile,
      isMobile: mobile,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 230));
    });
    p.on('crash', () => errors.push('crash'));
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const shot = async (name) => {
      await p.waitForTimeout(550);
      await p.screenshot({
        path: '.preview/character-' + label + '-' + name + '.jpg',
        quality: 94,
        timeout: 8000,
      });
    };
    const click = async (target) => {
      await target[mobile ? 'tap' : 'click']({ timeout: 5500 });
      assert.equal(await target.getAttribute('aria-pressed'), 'true');
    };
    await p.goto(file('NUTC-Character.html'));
    await p.waitForSelector('#cast canvas', { timeout: 10000 });
    assert.equal(await p.locator('#cast canvas').count(), 4);
    assert.equal(await p.locator('#fail').isVisible(), false);
    const overlaps = await p.evaluate(() =>
      [...document.querySelectorAll('button, a')]
        .filter((btn) => {
          const { x, y, width, height } = btn.getBoundingClientRect();
          return (
            x < 0 ||
            y < 0 ||
            x + width > innerWidth + 1 ||
            y + height > innerHeight + 1 ||
            !btn.contains(document.elementFromPoint(x + width / 2, y + height / 2))
          );
        })
        .map((b) => b.textContent || b.title)
    );
    assert.deepEqual(overlaps, []);
    await shot('portrait');
    for (let i = 0; i < 4; i++) {
      await click(p.locator('#cast button').nth(i));
      assert.equal(
        await p.locator('h1').textContent(),
        await p.locator('#cast button').nth(i).getAttribute('title')
      );
    }
    for (let i = 0; i < 3; i++) await click(p.locator('#views button').nth(i));
    for (const i of [1, 2, 3, 0]) {
      await click(p.locator('#actions button').nth(i));
      if (i === 3) {
        assert.equal(await p.locator('#cast button').first().getAttribute('aria-pressed'), 'true');
        await shot('ride');
      }
    }
    await click(p.locator('#spin'));
    await click(p.locator('#pause'));
    await p.locator('#stage').focus();
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.locator('#spin').getAttribute('aria-pressed'), 'false');
    await p.keyboard.press('Equal');
    await p.keyboard.press('Space');
    assert.equal(await p.locator('#pause').getAttribute('aria-pressed'), 'false');
    if (!mobile) {
      await p.mouse.move(width / 2, height / 2);
      await p.mouse.down();
      await p.mouse.move(width * 0.74, height * 0.47, { steps: 6 });
      await p.mouse.up();
      await p.mouse.wheel(0, -123);
    }
    if (label !== 'landscape') {
      await p.locator('a').click();
      await p.waitForURL(file('index.html'));
      await p.waitForFunction(() => document.querySelector('#world').height > 240, null, { timeout: 30000 });
      await p.locator(mobile ? '#enter' : '#ride').waitFor({ state: 'visible', timeout: 6000 });
      if (await p.locator('#startGuide').isVisible()) {
        if (mobile) await p.locator('#startPlay').tap();
        else await p.keyboard.press('Enter');
        await p.locator('#startGuide').waitFor({ state: 'hidden' });
      }
      await shot('game');
      if (mobile) await p.locator('#enter').tap({ timeout: 6000 });
      else await p.keyboard.press('f');
      await p.locator('#speed').waitFor({ state: 'visible', timeout: 6000 });
    }
    assert.deepEqual(errors, []);
    await p.close();
    console.log(label, 'offline character, camera, motion and controls passed');
  }
} finally {
  await b.close();
}
