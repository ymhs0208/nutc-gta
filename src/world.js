import { groceryInterior } from './marketFixtures.js';
import { deckOffset } from './approaches.js';
import { entranceSteps, cutStairs, recessBlocks, stairModels } from './stairModels.js';
import { routePlanting } from './planting.js';
import { paths } from './paths.js';
import { sanmin } from './sanmin.js';
import { buildFloor } from './rooms.js';
import { schools, floors } from './plans.js';
import { garden } from './garden.js';
import { buildLibrary } from './library.js';
import {
  T,
  V,
  group,
  mesh,
  bake,
  mat,
  cyl,
  box,
  ball,
  flat,
  panel,
  ring,
  beam,
  canvas,
  tile,
  mapped,
  grain,
  pick,
  rand,
  random,
  PI,
  TAU,
  label,
  blob,
} from './kit.js';
import { tree, palm, lamp, bed, bench, scooter, lights, litGlass } from './scenery.js';
import { building, gate } from './architecture.js';
import { buildings, avenues } from './layout.js';

import { sport } from './fields.js';
import { bounds } from './layout.js';
function city(g) {
  const tex = canvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fbefd8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8d928a';
    ctx.fillRect(0, 0, 256, 29);
    for (let i = 0; i < 3; i++) {
      const xx = 18 + i * 74;
      ctx.fillStyle = i === 1 ? '#547189' : '#485a76';
      ctx.fillRect(xx, 34, 68, 144);
      ctx.fillStyle = '#95acb3';
      ctx.fillRect(xx, 115, 68, 63);
      ctx.fillStyle = '#bfc3b9';
      ctx.fillRect(xx, 86, 68, 5);
    }
    ctx.fillStyle = '#a0958a';
    ctx.fillRect(0, 188, 256, 15);
    ctx.fillStyle = '#c7c6bc';
    ctx.fillRect(0, 203, 256, 37);
    grain(ctx, w, h, 16);
  });
  const shops = [
    '春日茶坊',
    '三民書局',
    '日和食堂',
    '好時光',
    '山海眼鏡',
    '晨光早餐',
    '巷口咖啡',
    '大學麵館',
    '北區旅店',
    '一中商行',
  ];
  const hues = ['#79312c', '#136356', '#263f57', '#cf601e', '#2b5266'];
  for (let side = 0; side < 4; side++)
    for (let k = 0; k < 21; k++) {
      const span = side % 2 ? 16.7 : 20.7;
      const yaw = ((side + 2) * PI) / 2;
      const x = side % 2 ? (side === 1 ? 212 : -218) : k * span - 205;
      const z = side % 2 ? k * span - 282 : side === 0 ? 46 : -287;
      if (side === 1 && z > -153 && z < -77) continue;
      if (side % 2 && z > -40) continue;
      const b = group(g, x, 0, z, yaw);
      if (side === 0) {
        if (Math.abs(x + 10.16) < 18) continue;
        const tall = rand(10, 25);
        box(b, 0, tall * 0.5, -39, span, tall, 24, 0xaaa79f);
        panel(b, 0, tall * 0.5, -26.96, span, tall, mapped(tex, 5, Math.floor(tall / 3.3), 0xc4bdb4));
        continue;
      }
      const f = Math.floor(rand(4, 10)),
        w = span - 0.63,
        h = f * 3.27;
      box(b, 0, h / 2, 0, w, h, 20, pick([0xb7ad9c, 0xccbba8, 0x919e9d, 0xaa9d91]));
      panel(
        b,
        0,
        h / 2,
        10.025,
        w - 0.3,
        h,
        mapped(tex, 4, f, pick([0xeedccf, 0xe5e5da, 0x9fb9cc, 0xb9a99b]))
      );
      for (let i = 0; i < f; i++) box(b, 0, i * 3.27, 10.26, w, 0.18, 0.85, 0xbbaea3);
      box(b, 0, h + 1, 0, w * 0.44, 2, 7, 0xb9b099);
      cyl(b, w * 0.32, h + 1, 1, 1, 1, 2.2, 0xb0b9b5);
      if (side === 1) {
        box(b, 0, 1.6, 10.4, w, 3.2, 0.65, 0x24384a);
        for (let i = 0; i < 7; i++)
          box(b, (i * w) / 7 - w / 2 + 0.54, 1.75, 10.88, 0.18, 3.5, 0.43, 0x716e6b);
        const color = hues[k % 5];
        box(b, 0, 3.52, 11.05, w, 0.34, 2.3, color);
        panel(
          b,
          0,
          4.51,
          11.03,
          w - 0.36,
          1.69,
          label(shops[k % 10], color, '#ffedc3', 9, { spaced: true, scale: 0.74 })
        );
        box(b, w * 0.4, 6.54, 12, 0.3, 3.9, 1.43, color);
      }
      const tall = rand(24, 74);
      box(b, 0, tall * 0.5, -46, span * 1.21, tall, 31, 0x9baabc);
      panel(b, 0, tall * 0.5, -30.48, span * 1.2, tall, mapped(tex, 5, Math.floor(tall / 3.1), 0xc7d0d7));
    }
}
export function makeWorld(maxUpperFloors = Infinity) {
  const root = group(),
    blocks = [];
  const obstacle = (x, z, w, d, h = 3) =>
    blocks.push({ x, z, w, d, h, left: x - w / 2, right: x + w / 2, back: z - d / 2, front: z + d / 2 });
  const batch = (name, fn, spatial = true) => {
    const g = group(root);
    g.name = name;
    fn(g);
    bake(g, spatial);
  };
  const ground = flat(root, 0, -0.15, -90, 840, 840, 0x9da092);
  ground.name = '街區地面';
  const stone = tile('#b9b5a8', '#514f474d', 7, 7, 20);

  const lawn = tile('#73904e', null, 0, 0, 47);
  const road = tile('#666970', null, 0, 0, 56);

  const place = (g, x, z, w, d, y, t, scale = 6) => flat(g, x, y, z, w, d, mapped(t, w / scale, d / scale));
  batch(
    '三民校區與周邊道路',
    (g) => {
      place(g, bounds.x, bounds.z, bounds.w, bounds.d, 0, stone);
      place(g, -63, -178, 218, 143, 0.005, lawn);
      place(g, 105, -98, 130, 102, 0.004, lawn);
      for (const [i, [x, z, w, d]] of avenues.entries()) {
        place(g, x, z, w, d, 0.009 + i * 0.0006, road, 7);
        if (i === 0) continue;
        for (const s of [-1, 1]) {
          if (w > d) {
            flat(g, x, 0.036, z + 0.149 * s, w, 0.115, 0xf0b343);
            flat(g, x, 0.035, z + (d / 2 - 0.47) * s, w, 0.151, 0xeae6d7);
            flat(g, x, 0.034, z + (d / 2 - 0.11) * s, w, 0.17, 0xc44e41);
            for (let j = -180; j < 177; j += 6)
              if (Math.abs(j) > 11) flat(g, j, 0.036, z + s * 5, 3.21, 0.144, 0xf2f3e6);
          } else flat(g, x + s * 0.127, 0.033, z, 0.11, d - 22, 0xf3bd4e);
        }
      }
      for (const [x, z, w, d] of [
        [-132, -69, 48, 51],
        [-120, -22, 22, 51],
        [143, -17, 66, 32],
        [34, -216, 12, 58],
      ]) {
        place(g, x, z, w, d, 0.024, road);
        const k = Math.floor(w / 2.6);
        for (let i = 0; i < k; i++)
          flat(g, x - w * 0.5 + 1 + i * 2.6, 0.035, z - d * 0.36, 0.092, 5, 0xe6e7d8);
      }
    },
    false
  );
  batch('三民路正門', (g) => gate(g, obstacle), false);
  for (const def of buildings)
    batch(
      def[0],
      (g) => {
        building(g, def, obstacle);
        const b = Object.values(schools).find((item) => def[0].startsWith(item.name));
        if (b) {
          cutStairs(g, b.id, 1);
          g.position.y = deckOffset[b.id] || 0;
        }
      },
      false
    );
  batch('田徑場、網球場與戶外球場', (g) => sport(g, obstacle), false);
  batch('花園廣場', (g) => garden(g, obstacle), true);
  batch('校內鋪面、側門與場館步道', (g) => paths(g, obstacle), false);
  batch('校園行道樹、圍牆與機車棚', (g) => {
    function plant(x, z, h) {
      tree(g, x, z, h);
      obstacle(x, z, 0.63, 0.63, h);
    }
    function planter(x, z, w, d) {
      bed(g, x, z, w, d);
      obstacle(x, z, w, d, 0.85);
    }
    for (const s of [-1, 1]) {
      planter(s * 18.21, 2, 9.66, 1.7);
      const x = s * 11.51;
      planter(x, -8.16, 4.69, 5.16);
      for (const t of [-1, 1]) {
        box(g, x + t * 2.317, 0.224, -8.16, 0.116, 0.347, 5.198, 0x9f7564);
        box(g, x, 0.224, -8.16 + 2.566 * t, 4.75, 0.347, 0.116, 0x9f7564);
        box(g, x + t * 2.28, 0.409, -8.16, 0.212, 0.074, 5.23, 0xc3bbae);
        box(g, x, 0.409, -8.16 + 2.526 * t, 4.362, 0.074, 0.204, 0xc3bbae);
      }
    }

    for (let j = 0; j < 8; j++) {
      plant(48.84 + j * 13, -65.96, rand(6.6, 10));
      plant(48 + j * 12.7, -124.88, rand(6, 8.7));
      plant(174, -161 + j * 16, rand(7.3, 9.9));
      plant(-102, j === 5 ? -34.58 : -102 + j * 13, rand(6.9, 8.9));
      if (j < 5) {
        plant(46.7, -76.5 - j * 12, rand(10.9, 14.6));
        plant(146.46, -77 - j * 12, rand(8.43, 11.7));
      }
    }

    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) plant(212 + s * 16.6, -142 + i * 9.73, rand(6.4, 9.22));
      for (let i = 0; i < 8; i++) plant(-136 + 4.22 * s, -80 + i * 7.7, rand(6.4, 8.5));
      for (let i = 0; i < 6; i++) plant(112 + 11.44 * i, -34 + s * 1.34, rand(5.49, 7.12));
    }
    for (const x of [-94, -81, -65, -46, -22, -3, 15, 34.45, 54, 77, 105, 123, 156])
      plant(x, -247.3, rand(6, 9.6));
    // Courts occupy z -144.1 to -131.1. Keep this row south of the baseline
    // and clear of the 翰英樓 5104 doorway at z -148.79.
    for (const x of [57, 91, 112, 144.51]) plant(x, -146.05, rand(6.8, 9.3));
    for (const x of [-32, -26, -19, -12, -5, 2, 9, 16, 23, 30]) plant(x, -138.9, rand(6.7, 8.9));
    // Low greenery behind the ball-stop screen. There is no second athletics field.
    for (let i = 0; i < 13; i++) {
      tree(g, -45.2 + i * 5.54, -172.78 - (i % 3) * 1.33, 6.55 + (i % 4) * 0.94);
    }
    for (const side of [-1, 1]) {
      box(g, side * 16.78, 0.104, 3.038, 10.2, 0.17, 0.26, 0xc9bcaa);
      for (let j = 0; j < 14; j++) {
        const x = side * (0.6 + j * 0.835);
        cyl(g, x, 0.052, 4.024, 0.075, 0.075, 0.032, 0xb3b6b0, 12);
      }
      for (let i = 0; i < 11; i++) {
        const x = side * (12.36 + i * 0.93);
        box(g, x, 0.123, 5.28, 0.926, 0.188, 0.284, 0xa34d43);
      }
    }
    for (const [x, z, w] of [
      [-31, 1.52, 19],
      [29.4, 1.52, 15.5],
      [68, 1.52, 34],
      [126, -37, 67],
      [-134, -42, 39],
    ]) {
      box(g, x, 0.36, z, w, 0.72, 0.37, 0xb2977f);
      obstacle(x, z, w, 0.43, 1.85);
      box(g, x, 1.9, z, w, 0.064, 0.16, 0x374f4a);
      for (let k = 0; k < w; k += 0.29) box(g, x - w * 0.5 + k, 1.31, z, 0.045, 1.18, 0.045, 0x485f55);
      for (let k = 0; k < w; k += 4.8) box(g, x - w * 0.5 + k, 1, z, 0.49, 2, 0.49, 0xb69b87);
    }
    for (const [x, z, n] of [
      [-145, -79, 18],
      [-145, -61, 18],
      [119, -23, 21],
      [146, -22, 16],
      [33, -233, 6],
    ]) {
      for (let j = 0; j < n; j++) scooter(g, x + j * 1.03, z, 0.13);
      obstacle(x + n * 0.51, z, n * 1.03, 1.9, 1.14);
      box(g, x + n * 0.51, 2.83, z, n * 1.09, 0.15, 3.03, 0x8d9490).rotation.x = 0.076;
      for (let j = 0; j < n; j += 4) cyl(g, x + j * 1.03, 1.42, z - 0.98, 0.068, 0.068, 2.84, 0x545755);
    }
  });
  batch(
    '太平路與中華路側街廓',
    (g) => {
      for (const [x, z, w, d] of [
        [-108, -230, 73, 16],
        [-150, -185, 15, 108],
        [-92, -182, 13, 104],
        [-119, -119, 44, 17],
        [-160, -13, 29, 26],
        [127, -199, 55, 53],
        [106, -236, 16, 16],
      ]) {
        box(g, x, 6, z, w, 12, d, 0xd0b99b);
        obstacle(x, z, w, d, 12);
        for (let i = 0; i < 3; i++) {
          for (const s of [-1, 1]) {
            box(g, x, 2.3 + 3.9 * i, z + s * d * 0.5, w - 0.62, 2, 0.11, 0x47616b);
            box(g, x + s * w * 0.5, 2.3 + 3.9 * i, z, 0.11, 2, d - 0.62, 0x47616b);
          }
          box(g, x, 3.84 + 3.9 * i, z, w + 0.9, 0.39, d + 0.87, 0xefe1c7);
        }
        for (const s of [-1, 1]) {
          for (let i = 0; i < w; i += 3.9)
            box(g, x - w / 2 + i, 6, z + s * d * 0.5, 0.39, 12, 0.35, 0xd7c9b2);
          for (let i = 0; i < d; i += 3.9)
            box(g, x + s * w * 0.5, 6, z - d / 2 + i, 0.35, 12, 0.39, 0xdbc7b5);
        }
      }
    },
    false
  );
  batch('三民路三段與育才街口', (g) => sanmin(g, obstacle));
  batch('新育才門市', (g) => groceryInterior(g, obstacle), false);
  batch('遠景街廓', city);
  batch('中商廣場與校內道路植栽', (g) => routePlanting(g, obstacle));
  const levels = buildLibrary(root, obstacle);
  const storeys = new Map();
  // Keep ground floors and library stacks. Teaching levels share a bounded cache.
  const recentlyVisited = new Set();
  function obtain(f) {
    if (f.i !== 1 && Number.isFinite(maxUpperFloors)) {
      recentlyVisited.delete(f);
      recentlyVisited.add(f);
      if (recentlyVisited.size > maxUpperFloors) {
        const oldest = recentlyVisited.values().next().value;
        const stale = storeys.get(oldest);
        stale.dispose();
        if (oldest.b.id === 'zs') delete levels[oldest.i];
        storeys.delete(oldest);
        recentlyVisited.delete(oldest);
      }
    }
    if (!storeys.has(f)) {
      const data = buildFloor(root, f, f.i === 1 ? obstacle : null);
      data.g.position.y += deckOffset[f.b.id] || 0;
      storeys.set(f, data);
      if (f.b.id === 'zs') levels[f.i] = data;
    }
    return storeys.get(f);
  }
  for (const f of floors) {
    if (f.i === 1 && (f.rooms.length || ['gym', 'student'].includes(f.b.id))) obtain(f);
    if (!Number.isFinite(maxUpperFloors) && f.b.id === 'zs' && f.i >= 2 && f.i <= 9) obtain(f);
  }
  batch('一樓入口台階與坡道', (g) => entranceSteps(g, obstacle), false);
  recessBlocks(blocks);
  const stairs = stairModels(root);
  return { root, blocks, ground, levels, storeys, obtain, stairs, city: root.getObjectByName('遠景街廓') };
}
