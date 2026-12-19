import { platforms } from '../src/transitPlan.js';
import { shopWalk } from '../src/shopWalk.js';
import { entryViews } from '../src/approaches.js';
import { stairways } from '../src/stairs.js';
import { entryStops } from '../src/entryWalk.js';
import { roads, sanminTurnZ } from '../src/layout.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { browser, file } from './browser.mjs';
import { bundle } from './build.mjs';

fs.mkdirSync('.preview', { recursive: true });
const src = fs
  .readFileSync('src/ui.html', 'utf8')
  .replace('/*STYLE*/', () => fs.readFileSync('src/game.css', 'utf8'));
const code = await bundle('src/game.js', { __TEST__: 'true' });
fs.writeFileSync(
  '.preview/test.html',
  src.replace('/*GAME*/', () => code)
);
const b = await browser();
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto(file('.preview/test.html'), { waitUntil: 'commit' });
  await p.waitForFunction(() => window.inspectGame, null, { timeout: 90000 });
  const shot = async (n) => {
    await p.waitForTimeout(220);
    await p.screenshot({ path: '.preview/' + n + '.png' });
  };
  await shot('opening');
  assert.ok(await p.locator('#ride').isVisible());
  await p.keyboard.press('f');
  await p.keyboard.down('w');
  // Leave coasting headroom above the 1.4 m/s exit threshold.
  await p.waitForFunction(() => inspectGame.car.v > 3);
  await p.keyboard.up('w');
  assert.ok(await p.evaluate(() => inspectGame.car.v > 1.4));
  await p.keyboard.press('f');
  assert.ok(
    await p.evaluate(() => inspectGame.state.driving && Math.abs(inspectGame.car.v) > 1.4),
    'Prevent exiting moving vehicle'
  );
  assert.match(
    await p.locator('#toast').textContent(),
    /行駛中無法下車！請先按住 S／空白鍵（手機按煞車）停穩，再按 F 下車/
  );
  await p.keyboard.down('Space');
  await p.waitForFunction(() => Math.abs(inspectGame.car.v) < 0.25);
  await p.keyboard.up('Space');
  await p.keyboard.press('f');
  assert.equal(await p.evaluate(() => inspectGame.state.driving), false);
  await p.keyboard.press('r');
  await p.keyboard.press('Space');
  await p.waitForFunction(() => inspectGame.player.y > 0.2);
  assert.ok(await p.evaluate(() => inspectGame.player.y > 0.2), 'jump');
  await p.keyboard.press('r');
  const startZ = await p.evaluate(() => inspectGame.player.z);
  await p.keyboard.down('w');
  await p.waitForFunction((z) => inspectGame.player.z < z - 0.5, startZ);
  await p.keyboard.up('w');
  assert.ok((await p.evaluate(() => inspectGame.player.z)) < startZ - 0.5, 'movement');
  await p.keyboard.press('Escape');
  await shot('pause');
  assert.ok(await p.evaluate(() => inspectGame.state.paused));
  await p.keyboard.press('Escape');
  await p.keyboard.press('m');
  await shot('detailed-map');
  await p.locator('#mapView').click({ position: { x: 246, y: 205 } });
  assert.ok(await p.evaluate(() => inspectGame.state.custom));
  await p.locator('#returnRoute').click();
  await p.locator('#trackTour').click();
  console.log('Passed keyboard, car entry/exit, braking, jump, map, pause and reset.');
  // Verify every arrival point, including entry into walkable ground-floor passages.
  const arrivals = await p.locator('#visit option').allTextContents();
  assert.equal(
    arrivals.length,
    62 +
      platforms.filter((p) => p.next).length +
      entryStops.length +
      stairways.length +
      entryViews.length +
      shopWalk.length
  );
  for (const name of arrivals.slice(1)) {
    await p.keyboard.press('m');
    await p.locator('#visit').selectOption({ label: name });
    const place = await p.evaluate(() => {
      const {
        blocks,
        player: { x, z },
        state,
      } = inspectGame;
      return {
        x,
        z,
        level: state.level,
        view: state.view,
        yaw: state.camYaw,
        collision: blocks.find(
          (o) => x > o.left - 0.316 && x < o.right + 0.316 && z > o.back - 0.316 && z < o.front + 0.316
        ),
      };
    });
    assert.ok(!place.collision, name + ' ' + JSON.stringify(place));
    if (name.startsWith('步道')) {
      assert.equal(place.view, 3);
      assert.ok(name.includes('左側') ? place.yaw > 1.3 : place.yaw < -1.3);
    }
  }
  const visit = async (name) => {
    await p.keyboard.press('m');
    await p.locator('#visit').selectOption({ label: name });
  };
  for (const [name, id] of [
    ['行政大樓一樓', 'admin'],
    ['資訊館一樓', 'info'],
    ['翰英樓', 'han'],
    ['弘業樓穿堂', 'hong'],
    ['中科大樓', 'zk'],
    ['昌明樓', 'chang'],
    ['中商大樓入口', 'zs'],
    ['中技大樓', 'tech'],
    ['學生活動中心', 'student'],
    ['奇秀樓', 'qi'],
    ['體育館', 'gym'],
    ['女生宿舍', 'female'],
    ['男生宿舍', 'male'],
  ]) {
    await visit(name);
    const result = await p.evaluate((id) => {
      const { player, keys, simulate, placeAt, schools } = inspectGame,
        b = schools[id];
      keys.add('KeyW');
      keys.add('ShiftLeft');
      let entered = false;
      for (let n = 0; n < 650; n++) {
        simulate(1 / 90);
        if (
          placeAt(player) === b &&
          Math.abs(player.x - b.x) < b.w / 2 - 1.2 &&
          Math.abs(player.z - b.z) < b.d / 2 - 1.2
        ) {
          entered = true;
          break;
        }
      }
      keys.clear();
      return { entered, x: player.x, z: player.z };
    }, id);
    assert.ok(result.entered, name + ' entry ' + JSON.stringify(result));
  }
  console.log('Walked into 13 buildings from exterior spawns.');
  await p.keyboard.press('g');
  await p.locator('#find').fill('6602');
  await p.locator('#places button').first().click();
  assert.equal(await p.evaluate(() => inspectGame.state.level), 6);
  await p.keyboard.press('e');
  await p.locator('#floors button').last().click();
  if (await p.evaluate(() => inspectGame.life.daily.type)) await p.keyboard.press('q');
  assert.equal(await p.evaluate(() => inspectGame.state.level), 1);
  await p.keyboard.press('m');
  await p.locator('#rooms').click();
  await p.locator('#area').selectOption('gym');
  await p.locator('#places button').first().click();
  assert.equal(await p.evaluate(() => inspectGame.state.level), -1);
  await p.keyboard.press('e');
  await p.locator('#floors button').first().click();
  if (await p.evaluate(() => inspectGame.life.daily.type)) await p.keyboard.press('q');
  assert.equal(await p.evaluate(() => inspectGame.state.level), 2);
  await p.keyboard.press('r');
  console.log('Directory search, basement and balcony transitions passed.');
  for (const [name, axis, finish] of [
    ['行政大樓一樓', 'x', -72],
    ['資訊館一樓', 'x', -90],
    ['翰英樓', 'z', -160],
    ['中科大樓', 'x', -74],
    ['中商大樓入口', 'z', -246],
  ]) {
    await visit(name);
    const end = await p.evaluate(
      ({ axis, finish }) => {
        const { player, keys, simulate } = inspectGame;
        keys.add('KeyW');
        keys.add('ShiftLeft');
        for (let i = 0; i < 900 && player[axis] > finish; i++) simulate(1 / 90);
        keys.clear();
        return player[axis];
      },
      { axis, finish }
    );
    assert.ok(end <= finish, name + ' route stopped at ' + end);
  }
  await visit('中商大樓入口');
  const inside = await p.evaluate(() => {
    const { state, player, keys, simulate } = inspectGame;
    keys.add('KeyW');
    for (let i = 0; i < 650 && player.z > -197.9; i++) simulate(1 / 90);
    state.camYaw = -Math.PI / 2;
    for (let i = 0; i < 490 && player.x < 69.45; i++) simulate(1 / 90);
    keys.clear();
    for (let i = 0; i < 60; i++) simulate(1 / 90);
    return [player.x, player.z];
  });
  assert.ok(inside[0] > 69 && inside[1] < -197.8, 'Entry to library blocked ' + inside);
  await p.keyboard.press('e');
  assert.equal(await p.locator('#floors button').count(), 4);
  await p.keyboard.press('Escape');
  await visit('弘業樓穿堂');
  const reach = await p.evaluate(() => {
    const { player, keys, simulate, state, placeAt } = inspectGame;
    const move = (yaw, n, goal = () => false) => {
      state.camYaw = yaw;
      keys.add('KeyW');
      for (let j = 0; j < n && !goal(); j++) simulate(1 / 90);
      keys.clear();
      for (let j = 0; j < 22; j++) simulate(1 / 90);
    };
    move(-Math.PI / 2, 590);
    const center = player.x;
    move(Math.PI / 2, 190, () => player.x < 44.2);
    move(0, 450, () => player.z < -42.79);
    move(-Math.PI / 2, 340);
    const gym = placeAt(player)?.id;
    move(Math.PI / 2, 340);
    return { center, gym, back: placeAt(player)?.id, z: player.z };
  });
  assert.ok(
    reach.center < 49.25 && reach.center > 48,
    'Old gym opening should be closed ' + JSON.stringify(reach)
  );
  assert.equal(reach.gym, 'gym', JSON.stringify(reach));
  assert.equal(reach.back, 'hong', JSON.stringify(reach));
  for (const [name, list] of [
    ['中商大樓電梯', [9, 8, 7, 6, 5, 4, 3, 2, 1]],
    ['圖書館電梯', [12, 11, 10, 1]],
  ]) {
    await visit(name);
    for (let i = 0; i < 3; i++) await p.keyboard.press('c');
    assert.equal(await p.evaluate(() => inspectGame.state.view), 3);
    for (const [index, floor] of list.entries()) {
      await p.keyboard.press('e');
      await p.locator('#floors button').nth(index).click({ timeout: 7000 });
      if (await p.evaluate(() => inspectGame.life.daily.type)) await p.keyboard.press('q');
      const pos = await p.evaluate(() => {
        const { state, player, keys, simulate } = inspectGame;
        state.camYaw = Math.PI / 2;
        keys.add('KeyW');
        for (let i = 0; i < 25; i++) simulate(1 / 90);
        keys.clear();
        for (let i = 0; i < 21; i++) simulate(1 / 90);
        return [state.level, player.x];
      });
      assert.ok(pos[0] === floor && pos[1] < 79.9, 'Floor ' + floor + ' ' + JSON.stringify(pos));
    }
  }
  await p.keyboard.press('r');
  console.log(
    `${arrivals.length - 1} fast travel points, six ground-floor passages, first person and both elevator banks across 12 levels passed.`
  );
  const result = await p.evaluate(() => {
    const { player, keys, simulate, state, nav, reset, carHits } = inspectGame;
    reset();
    state.index = 0;
    state.custom = null;
    inspectGame.route();
    let n = 0;
    const trace = [];
    while (state.index < 5 && n++ < 20) {
      const id = state.index;
      const course = nav.path(player, state.goal);
      trace.push({ stage: id, course });
      for (const dest of course.slice(1)) {
        let ticks = 0;
        while (
          state.index === id &&
          Math.hypot(dest.x - player.x, dest.z - player.z) > 0.56 &&
          ++ticks < 2300
        ) {
          state.camYaw = Math.atan2(player.x - dest.x, player.z - dest.z);
          keys.add('KeyW');
          keys.add('ShiftLeft');
          simulate(1 / 90);
        }
        if (ticks >= 2300) break;
      }
    }
    keys.clear();
    return {
      done: state.index,
      x: player.x,
      z: player.z,
      trace: trace.slice(0, 6),
      collision: carHits(5.15, 0, 0) && !carHits(0, 0, 0),
    };
  });
  assert.equal(result.done, 5, JSON.stringify(result));
  assert.ok(result.collision);
  console.log('Reached all five stops using movement physics and navigation. Gate collision passed.');
  await p.keyboard.press('m');
  await p.locator('#race').click();
  await shot('circuit');
  assert.ok(await p.evaluate(() => inspectGame.state.driving && inspectGame.state.race.stage === 0));
  const lap = await p.evaluate(
    ({ lane, turn }) => {
      const { car, keys, simulate, state } = inspectGame;
      // Exercise steering at the four turns without teleporting or changing the car's velocity.
      const path = [
        [-191, lane],
        [-191, -261],
        [186, -261],
        [186, turn],
        [141, lane],
        [112, lane],
        [0, lane],
      ];
      let i = 0,
        n = 0;
      const waypoints = [];
      while (state.race && n++ < 15000) {
        const [x, z] = path[i];
        const dist = Math.hypot(x - car.x, z - car.z);
        if (dist < 7.3 && i < path.length - 1) {
          waypoints.push({ x: car.x, z: car.z, stage: state.race.stage });
          i++;
          continue;
        }
        const aim = Math.atan2(car.x - x, car.z - z) - car.yaw;
        const angle = Math.atan2(Math.sin(aim), Math.cos(aim));
        keys.clear();
        if (car.v < (dist < 29 ? 10.2 : 18)) keys.add('KeyW');
        if (dist < 29 && car.v > 11.1) keys.add('KeyS');
        if (angle > 0.062) keys.add('KeyA');
        else if (angle < -0.062) keys.add('KeyD');
        simulate(1 / 90);
      }
      keys.clear();
      return { waypoints, car, race: state.race, best: localStorage.getItem('nutc-v2-best') };
    },
    { lane: roads.raceFront, turn: sanminTurnZ }
  );
  assert.equal(lap.race, null, JSON.stringify(lap));
  assert.ok(lap.best);
  console.log('Drove through all nine checkpoints. Best time saved.');
  await p.reload({ waitUntil: 'commit' });
  await p.waitForFunction(() => window.inspectGame, null, { timeout: 90000 });
  assert.equal(await p.evaluate(() => inspectGame.state.index), 5);
  await p.keyboard.press('m');
  await p.locator('#restart').click();
  await p.keyboard.press('v');
  await shot('overview');
  await p.locator('#near').click();
  await p.mouse.move(300, 400);
  await p.mouse.down();
  await p.mouse.move(470, 470);
  await p.mouse.up();
  assert.equal(await p.evaluate(() => inspectGame.state.overview), true);
  for (let n = 1; n <= 5; n++) {
    await p.keyboard.press('' + n);
    assert.equal(await p.locator('#vantage').evaluate((el) => el.selectedIndex), n);
  }
  await p.keyboard.press('0');
  assert.equal(await p.locator('#vantage').evaluate((el) => el.selectedIndex), 0);
  await p.keyboard.press('v');
  assert.equal(await p.evaluate(() => inspectGame.state.overview), false);
  await p.keyboard.press('t');
  await p.keyboard.press('t');
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => inspectGame.state.phase), 2);
  await p.keyboard.press('b');
  await p.keyboard.press('c');
  await p.keyboard.press('h');
  assert.equal(await p.locator('#hud').isVisible(), false);
  await p.keyboard.press('h');
  await p.keyboard.press('b');
  await p.setViewportSize({ width: 390, height: 844 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
  console.log('Day/night, camera, audio, HUD, layout and reload checks passed.');
} finally {
  await b.close();
}
