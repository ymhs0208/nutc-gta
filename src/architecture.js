import { campusMark } from './campusMark.js';
import { groundBays, hongGround } from './groundHalls.js';
import { passageX, gymLinkZ, gymWestDoor } from './layout.js';
import {
  T,
  PI,
  TAU,
  withSeed,
  V,
  mesh,
  group,
  panel,
  flat,
  box,
  beam,
  ball,
  cyl,
  mat,
  label,
  blob,
  rand,
  pick,
  canvas,
  tile,
  mapped,
  grain,
  font,
} from './kit.js';
import { bush, litGlass, lights } from './scenery.js';
const ivory = 0xe1dcd0,
  dark = 0x403136,
  stone = 0xc8b3a3,
  bronze = 0x645850;
const stoneTile = tile('#8a5d4c', '#5a3c3278', 16, 24, 25);
const plaque = mat(0x342124);
// Street elevation. The recurved brackets project beyond the faces of the piers.
function corbel(g, x, side, stone) {
  const profile = new T.Shape();
  profile.moveTo(0.84, 6.51);
  profile.lineTo(1.41, 6.51);
  profile.bezierCurveTo(1.45, 7.09, 1.6, 7.46, 2.31, 7.5);
  profile.lineTo(2.67, 8.62);
  profile.lineTo(0.84, 8.62);
  profile.closePath();
  const sculpt = new T.ExtrudeGeometry(profile, {
    depth: 0.46,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const b = group(g, x, 0, 0, (-side * PI) / 2);
  mesh(b, sculpt, stone, 0, 0, -0.23);
}
function foldedGate(g, x, z, side) {
  const a = group(g, x, 0, z, (side * PI) / 2);
  const steel = 0x8c9392;
  for (let i = 0; i < 7; i++) {
    const dz = i * 0.087;
    for (const sign of [-1, 1]) {
      cyl(a, sign * 0.28, 1.02, dz, 0.023, 0.023, 1.64, steel);
      for (const y of [0.55, 1.21])
        beam(a, V(sign * 0.28, y, dz), V(-sign * 0.28, y + 0.48, dz), 0.019, 0x72777a);
      cyl(a, sign * 0.28, 0.135, dz, 0.075, 0.075, 0.07, dark).rotation.z = PI / 2;
    }
    box(a, 0, 1.845, dz, 0.61, 0.045, 0.05, steel);
  }
  box(a, 0, 0.883, 0.69, 0.565, 1.51, 0.29, 0x626564);
  for (const h of [0.23, 1.65]) box(a, 0, h, 0.69, 0.601, 0.102, 0.315, 0x303237);
  box(a, 0, 1.12, 0.84, 0.414, 0.34, 0.023, 0x958c74);
}
function bulletinInside() {
  return canvas(1024, 320, (c, w, h) => {
    c.fillStyle = '#ece8d8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#295369';
    c.fillRect(0, 0, w, 69);
    c.fillStyle = '#ffffff';
    c.font = 'bold 32px ' + font;
    c.fillText('三民校區    CAMPUS GUIDE', 36, 46);
    for (let j = 0; j < 3; j++) {
      const x = 38 + 335 * j;
      c.fillStyle = ['#51998d', '#ac7864', '#4e7d93'][j];
      c.fillRect(x, 102, 274, 97);
      c.fillStyle = '#faf4dc';
      c.font = 'bold 33px ' + font;
      c.fillText(['←  弘業樓', '花園廣場', '行政大樓  →'][j], x + 29, 163);
      c.fillStyle = '#675e51';
      c.font = '21px Arial';
      c.fillText(['Hongye Building', 'Garden Plaza', 'Administration'][j], x, 243);
      c.fillRect(x, 264, 274, 3);
    }
  });
}
function gateHouse(g, obstacle) {
  const facade = mapped(stoneTile, 3.8, 2.4);
  const b = group(g, -13.32, 0, -2.99);
  obstacle(-13.32, -2.99, 5.04, 5.51, 4.31);
  box(b, 0, 0.51, 0, 5.04, 1.02, 5.51, facade);
  box(b, -0.185, 2.03, 0.184, 4.67, 2.04, 5.142, facade);
  for (const side of [-1, 1]) {
    box(b, 2.303, 1.99, side * 2.46, 0.434, 2.04, 0.59, facade);
    box(b, side * 2.325, 1.99, -2.536, 0.39, 2.04, 0.438, facade);
  }
  const panes = withSeed(807, () =>
    mat(0xffffff, {
      map: canvas(960, 384, (c, w, h) => {
        const sky = c.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#31414a');
        sky.addColorStop(0.45, '#6c8285');
        sky.addColorStop(0.51, '#4b5e60');
        sky.addColorStop(1, '#26383b');
        c.fillStyle = sky;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 17; i++) {
          const x = rand(0, w),
            y = rand(133, 218);
          c.fillStyle = '#263c3494';
          c.fillRect(x, y, 6, 280);
          for (let j = 0; j < 36; j++) {
            c.beginPath();
            c.arc(x + rand(-57, 57), y + rand(-73, 18), rand(6, 30), 0, TAU);
            c.fillStyle = pick(['#25332825', '#38524635', '#97ac8025']);
            c.fill();
          }
        }
        for (let j = 0; j < 5; j++) {
          c.fillStyle = '#ddd9bb70';
          c.fillRect(37 + 185 * j, 54, 103, 6);
          c.fillStyle = '#dcd2b81a';
          c.fillRect(40 + 185 * j, 72, 38, 245);
        }
        grain(c, w, h, 15);
      }),
    })
  );
  blob(g, -13.32, -2.99, 9, 8, 0.67, 0.076);
  for (const [y, w, h, d, col] of [
    [0.26, 5.28, 0.47, 5.64, 0xbdb7a6],
    [3.18, 5.28, 0.37, 5.74, 0xc2bdb0],
    [3.49, 5.45, 0.18, 5.95, 0x79736d],
    [3.8, 5.68, 0.52, 6.18, ivory],
    [4.12, 5.73, 0.14, 6.26, 0xaca49a],
  ])
    box(b, 0, y, 0, w, h, d, col);
  for (const [x, z, angle] of [
    [2.53, 0, PI / 2],
    [0, -2.77, PI],
  ]) {
    const window = group(b, x, 0, z, angle);
    box(window, 0, 1.99, -0.249, 4.33, 1.973, 0.058, 0x342f29);
    panel(window, 0, 2, -0.207, 4.19, 1.859, panes);
    for (let j = 0; j <= 5; j++) {
      const xx = (j - 2.5) * 0.842;
      box(window, xx, 2, -0.117, 0.055, 1.942, 0.207, 0x4a4845);
      box(window, xx, 2, -0.007, 0.026, 1.917, 0.021, 0xb7b3a6);
      if (j < 5)
        for (let k = 0; k < (j % 2 ? 7 : 4); k++)
          box(window, xx + 0.42, 2.882 - k * 0.042, -0.174, 0.784, 0.031, 0.032, 0x888a81);
    }
    for (const y of [1.12, 2.534, 2.931]) box(window, 0, y, -0.11, 4.266, 0.062, 0.21, 0x4d4c49);
    box(window, 0, 1.043, 0.012, 4.54, 0.117, 0.621, 0xd2cbba);
    box(window, 0, 2.99, 0.108, 4.62, 0.126, 0.703, 0xc4bcac);
    box(window, 0, 2.906, 0.239, 1.291, 0.069, 0.108, lights);
    panel(
      window,
      1.688,
      1.759,
      -0.136,
      0.45,
      0.572,
      label('校園服務', '#f5f0da', '#214a63', 0.8, { scale: 0.159, sub: 'NUTC' })
    );
    for (let j = 0; j < 3; j++) box(window, -1.696, 1.336 + j * 0.079, -0.168, 0.49, 0.038, 0.017, 0xbbb9ae);
  }
  panel(b, 2.537, 0.768, 0, 1.892, 0.398, label('校 園 服 務', '#49362f', '#f4ddb5', 4.7), PI / 2);
  panel(b, 0, 0.754, -2.801, 1.96, 0.404, label('三 民 校 區', '#503c32', '#ecdfb0', 5), PI);
}
export function gate(root, obstacle) {
  root.name = '三民路正門';
  // Fit the horizontal fascia and three bays to the front elevation. Keep the
  // paving, retractable gates and walls at street level in the parent frame.
  const g = group(root);
  g.scale.y = 0.923;
  const pillar = mapped(stoneTile, 1, 3.1);
  const base = mapped(tile('#714d43', '#f5ded480', 13, 13, 27), 1, 1);
  const cladding = mapped(tile('#c3bfb5', '#57483e2d', 17, 1, 25), 1, 1);
  const crown = mapped(tile('#aba69b', '#38332c1a', 13, 1, 31), 1, 1);
  const patina = withSeed(2101, () =>
    mat(0xffffff, {
      map: canvas(1536, 108, (c, w, h) => {
        c.fillStyle = '#b5afa3';
        c.fillRect(0, 0, w, h);
        for (let j = 0; j < 410; j++) {
          const x = rand(0, w),
            len = rand(12, 140) * (0.58 + 0.26 * Math.sin(x / 46));
          const tint = c.createLinearGradient(x, 0, x, len);
          tint.addColorStop(0, '#5847373c');
          tint.addColorStop(1, '#50473500');
          c.fillStyle = tint;
          c.fillRect(x, 0, rand(1, 11), len);
        }
        grain(c, w, h, 34);
      }),
    })
  );
  const granite = mapped(tile('#d9d4cc', null, 0, 0, 35), 1, 1);
  const inner = 4.71,
    outer = 10.19;
  for (const x of [-outer, -inner, inner, outer]) {
    obstacle(x, 0, 1.65, 2.29, 8.4 * g.scale.y);
    box(g, x, 4.04, 0, 1.558, 8.08, 2.06, pillar);
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1]) {
        box(g, x + sign * 0.522, 4.815, 1.05 * side, 0.117, 6.462, 0.118, ivory);
        box(g, x + sign * 0.76, 4.815, 1.05 * side, 0.075, 6.462, 0.095, 0xcac3b6);
        box(g, x + sign * 0.78, 4.815, side * 0.709, 0.06, 6.462, 0.119, ivory);
      }
      box(g, x, 4.023, side * 1.045, 0.816, 4.82, 0.046, pillar);
      corbel(g, x, side, granite);
    }
    box(g, x, 0.849, 0, 1.615, 1.644, 2.24, base);
    box(g, x, 1.681, 0, 1.631, 0.14, 2.262, ivory);
    box(g, x, 0.095, 0, 1.653, 0.136, 2.285, 0x5c5049);
    blob(g, x, 0, 3.87, 4.21);
  }
  const title = label('國立臺中科技大學', null, '#ecc47b', 7.36, {
    family: '"BiauKai","Kaiti TC","Songti TC","PMingLiU",serif',
    weight: 900,
    width: 2048,
    spaced: true,
    scale: 0.789,
    shadow: true,
    glow: 0.22,
  });
  const wings = (outer + inner) / 2;
  for (const x of [0, wings, -wings]) {
    const w = x === 0 ? 2 * inner - 1.55 : outer - inner - 1.55;
    box(g, x, 7.38, 0, w + 0.04, 1.558, 1.93, 0xa7a195);
    for (const side of [-1, 1]) {
      box(g, x, 7.387, side * 0.977, w - 0.105, 1.412, 0.09, bronze);
      box(g, x, 7.387, side * 1.023, w - 0.224, 1.283, 0.058, plaque);
      for (const dy of [-0.644, 0.644])
        box(g, x, 7.382 + dy, side * 1.074, w - 0.136, 0.022, 0.049, 0x938676);
      if (!x) panel(g, 0, 7.354, side * 1.07, 7.74, 1.046, title, side < 0 ? PI : 0);
    }
  }
  // Deep soffit, slim shadow line, main fascia and overhanging cap.
  for (const [y, w, h, d, material] of [
    [8.136, 22.53, 0.365, 4.43, cladding],
    [8.35, 22.58, 0.078, 4.45, 0x4f4b4b],
    [8.928, 22.77, 1.105, 4.64, crown],
    [9.483, 22.97, 0.09, 4.814, 0x7c7972],
    [9.727, 23.16, 0.412, 4.986, cladding],
    [9.948, 23.244, 0.056, 5.022, 0xdfdad1],
  ])
    box(g, 0, y, 0, w, h, d, material);
  for (const s of [-1, 1]) {
    panel(g, 0, 8.925, s * 2.328, 22.764, 1.089, patina, s < 0 ? PI : 0);
    panel(
      g,
      s * inner,
      1.404,
      1.153,
      0.704,
      0.79,
      label('車輛慢行', '#ffdc70', '#9d2418', 0.9, { scale: 0.21, sub: 'SLOW' })
    );
    for (const x of [-wings, -2.31, 2.31, wings]) {
      box(g, x, 7.781, s * 1.86, 0.972, 0.344, 0.712, 0x231f24);
      box(g, x, 7.593, s * 1.86, 0.782, 0.036, 0.548, lights);
      for (const side of [-1, 1]) box(g, x + 0.439 * side, 7.812, s * 1.86, 0.047, 0.29, 0.769, 0x494340);
    }
    // Tile surrounds in the recess between the projecting brackets.
    for (const side of [-1, 1]) {
      for (const px of [inner, outer]) {
        const x = s * px;
        box(g, x, 6.481, side * 1.104, 1.161, 0.088, 0.139, 0x927b67);
        for (const dx of [-0.385, 0.385]) box(g, x + dx, 7.31, side * 1.098, 0.068, 1.58, 0.104, 0xad9681);
      }
      if (s === 1) box(g, 0, 8.443, side * 2.339, 22.73, 0.043, 0.043, 0x665a50);
    }
    for (const x of [inner - 0.84, outer - 0.84]) {
      foldedGate(root, s * x, -0.49, -s);
      obstacle(s * (x - 0.39), -0.49, 1.01, 0.663, 1.88);
    }
  }
  gateWings(root, obstacle);
}
function gateWings(g, obstacle) {
  // The west bay carries the round badge and narrow LED display. On the east
  // the continuous light-coloured cap wraps over a much wider notice recess.
  for (const s of [-1, 1]) {
    const x = s * 16.163;
    box(g, x, 1.77, 0, 10.39, 3.54, 1.7, mapped(stoneTile, 6.5, 1.49));
    obstacle(x, 0, 10.3, 1.79, 3.72);
    for (const [y, w, h, d, c] of [
      [0.36, 10.34, 0.72, 2, 0xae8267],
      [3.22, 10.45, 0.43, 1.95, ivory],
      [3.56, 10.72, 0.18, 2.14, stone],
    ])
      box(g, x, y, 0, w, h, d, c);
    if (s < 0) {
      box(g, s * 13.84, 1.809, 0.884, 2.65, 2.463, 0.13, 0xada491);
      campusMark(g, s * 13.84, 1.93, 1.052, 0.812);
      box(g, s * 13.84, 0.982, 1.041, 1.53, 0.27, 0.11, 0x372e29);
      panel(g, s * 13.84, 0.982, 1.105, 1.496, 0.24, label('三 民 校 區', null, '#e4be78', 6.2));
      box(g, s * 13.84, 2.936, 1.051, 3.88, 0.464, 0.107, 0x853633);
      panel(
        g,
        s * 13.84,
        2.936,
        1.11,
        3.84,
        0.401,
        label('校園全面禁菸', null, '#fff3df', 9.3, { spaced: true })
      );
    } else {
      box(g, 16.11, 3.918, 0, 10.286, 0.546, 2.084, 0xd3ccc0);
      box(g, 16.11, 4.226, 0, 10.43, 0.118, 2.15, 0xe4e0d7);
      box(g, 13.84, 1.839, 0.959, 3.79, 2.247, 0.23, 0xf3efe6);
      campusMark(g, 12.42, 1.92, 1.092, 0.62);
      panel(
        g,
        14.28,
        1.835,
        1.081,
        2.62,
        2.123,
        label('NTCUST 100th', '#fff8ee', '#c43b32', 1.72, { scale: 0.22, sub: 'ANNIVERSARY' })
      );
      for (const x of [12.02, 15.66]) box(g, x, 1.83, 1.092, 0.105, 2.217, 0.062, 0xb23434);
      box(g, 16.1, 1.831, -0.921, 6.82, 2.224, 0.163, 0x746d64);
      panel(g, 16.1, 1.831, -1.016, 6.68, 2.05, mat(0xffffff, { map: bulletinInside() }), PI);
      for (const at of [11.32, 12.51, 19.71, 21.12]) box(g, at, 1.854, -0.906, 0.192, 2.349, 0.175, ivory);
    }
    const X = s * 18.274;
    box(g, X, 1.844, 0.877, 5.72, 2.2, 0.21, ivory);
    const bulletin = canvas(768, 288, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#204468');
      grad.addColorStop(0.54, '#649493');
      grad.addColorStop(1, '#a1c9c1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f4e9c6';
      ctx.font = 'bold 48px ' + font;
      ctx.fillText(s > 0 ? '三民校區   校園導覽' : '國立臺中科技大學', 36, 82);
      ctx.font = 'bold 22px Arial';
      ctx.fillText('NATIONAL TAICHUNG UNIVERSITY OF SCIENCE AND TECHNOLOGY', 37, 129, 680);
      for (let i = 0; i < 13; i++) {
        const h = rand(18, 89);
        ctx.fillStyle = '#e7ede6ab';
        ctx.fillRect(26 + i * 56, 289 - h, 52, h);
        ctx.fillStyle = '#697f81';
        for (let j = 0; j < 4; j++) ctx.fillRect(31 + i * 56 + j * 11, 297 - h, 8, h - 14);
      }
      grain(ctx, w, h, 10);
    });
    panel(g, X, 1.845, 1, 5.52, 2.012, mat(0xffffff, { map: bulletin }));
    const led = label(
      s < 0 ? '歡迎蒞臨國立臺中科技大學' : '臺中科技大學　三民校區',
      '#1e161b',
      '#ff5743',
      7.78,
      { scale: 0.548, glow: 0.58 }
    );
    if (s < 0) {
      box(g, s * 13.8, 3.94, 0.811, 4.62, 0.756, 0.392, 0x463b35);
      panel(g, s * 13.8, 3.94, 1.017, 4.48, 0.65, led);
    }
    for (const offset of [11.862, 15.313, 21.202])
      box(g, s * offset, 1.844, 0.905, 0.107, 2.594, 0.093, ivory);
    for (const offset of [15.338, 21.19])
      for (const y of [0.925, 2.112]) box(g, s * offset, y, 0.926, 0.17, 0.04, 0.214, bronze);
    for (let i = 0; i < 3; i++) {
      const bx = s * (9.67 + 0.78 * i);
      cyl(g, bx, 0.445, 2.56, 0.044, 0.072, 0.89, 0x9c583f);
      for (const y of [0.553, 0.763]) cyl(g, bx, y, 2.56, 0.057, 0.057, 0.082, 0xe4d8b6);
    }
  }
  gateHouse(g, obstacle);
  panel(g, -11.593, 2.866, 0.964, 0.702, 0.399, label('129', '#163a69', '#eee9dc', 1.76));
}
const palettes = [
  [0xe1dcc8, 0x343334, 0xb29e8b, 0x7d523e],
  [0xd4d4c8, 0x393937, 0x9c9e9c, 0x385c67],
  [0xd3ac93, 0x4b4543, 0xad826d, 0x863f30],
  [0xb97255, 0x443d3b, 0xcda18a, 0x7e392b],
  [0xd9c6ad, 0x413c3b, 0xc9b197, 0x28546b],
  [0xb0afb1, 0x3f4348, 0xa09d99, 0x4b6e80],
];
const bayMaps = [];
function bay(n, story) {
  const key = n + '-' + story;
  if (bayMaps[key]) return bayMaps[key];
  const [wall, trim, pier] = palettes[n].map((t) => '#' + t.toString(16));
  const map = canvas(384, 384, (ctx, w, h) => {
    const fill = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    fill(0, 0, w, h, wall);
    for (let i = 0; i < 48; i++) {
      fill(0, i * 8, w, 1, '#0000000c');
      fill(i * 8, 0, 1, h, '#0000000c');
    }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#34263b88');
    grad.addColorStop(0.36, '#32223200');
    grad.addColorStop(1, '#33263026');
    fill(0, 0, w, h, grad);
    fill(29, 39, 333, 252, '#3d3533');
    fill(33, 44, 324, 242, trim);
    for (let k = 0; k < 4; k++) {
      const a = 39 + k * 79;
      const pane = ctx.createLinearGradient(0, 40, 0, 277);
      pane.addColorStop(0, '#243841');
      pane.addColorStop(0.36, pick(['#37546a', '#456573', '#405256']));
      pane.addColorStop(1, pick(['#8cb5c2', '#56778d', '#78a3b2']));
      fill(a, 51, 74, 227, pane);
      if (rand(0, 1) < 0.37) fill(a, 51, 74, rand(56, 207), '#eadfb864');
      fill(a, 53, 9, 223, '#17151c52');
      fill(a, 129, 76, 8, trim);
    }
    fill(20, 294, 351, 9, pier);
    fill(19, 303, 354, 12, '#2f202244');
    fill(0, 360, w, 24, trim);
    if (n === 3 || n === 5) {
      fill(0, 320, w, 40, pier);
      for (let i = 0; i < 22; i++) fill(i * 18, 320, 4, 40, '#533b3a4a');
    }
    grain(ctx, w, h, 14);
  });
  bayMaps[key] = map;
  return map;
}
const windowMats = new Map();
function bays(n, i, count) {
  const k = [n, i % 3, count].join();
  if (!windowMats.has(k)) {
    const m = mapped(bay(n, i % 3), count, 1);
    if (i % 3 !== 1) {
      const texture = canvas(64 * count, 64, (c, w, h) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, w, h);
        for (let j = 0; j < count; j++) {
          const v = Math.sin((j + 9) * 7.2 + n * 9.58 + i * 1.279);
          if (v < 0.26) continue;
          c.fillStyle = v < 0.8 ? '#eac590' : '#fff0c4';
          for (let a = 0; a < 4; a++) {
            c.fillRect(j * 64 + 6.5 + a * 13.2, 8.5, 12, 13);
            c.fillRect(j * 64 + 6.5 + a * 13.2, 23, 12, 23);
          }
        }
      });
      m.emissiveMap = texture;
      m.emissive.set(0xffffff);
      m.emissiveIntensity = 0;
    }
    windowMats.set(k, m);
  }
  return windowMats.get(k);
}
function arcade(g, x, y, z, w, h, c) {
  const r = w * 0.5;
  const sh = new T.Shape();
  sh.moveTo(-r, 0);
  sh.lineTo(-r, h);
  sh.lineTo(r, h);
  sh.lineTo(r, 0);
  for (let i = 0; i <= 16; i++)
    sh.lineTo(r * Math.cos((i * PI) / 16), Math.min(h * 0.89, r * 0.89) * Math.sin((i * PI) / 16));
  sh.closePath();
  const geo = new T.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false });
  mesh(g, geo, c, x, y, z);
}
// Narrow aluminium frames, mottled glass and a separate light mask for the evening.
const glazing = new Map();
function windows(panes = 4, style = 0) {
  const key = panes + 'glass' + style;
  if (glazing.has(key)) return glazing.get(key);
  const tex = canvas(512, 256, (ctx, w, h) => {
    const wood = style === 4 ? '#1e3235' : style === 2 ? '#8e8b80' : '#303033';
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < panes; j++) {
      const x = (j * w) / panes,
        cell = w / panes;
      const a = ctx.createLinearGradient(x, 0, x + 6, h);
      a.addColorStop(0, style === 4 ? '#122c32' : style === 1 ? '#8b999f' : '#27313c');
      a.addColorStop(
        0.58,
        style === 4
          ? pick(['#385456', '#354f56', '#426068'])
          : style === 1
            ? '#4b535e'
            : pick(['#647581', '#596168', '#75858a'])
      );
      a.addColorStop(1, style === 1 ? '#76777c' : '#363e42');
      ctx.fillStyle = a;
      ctx.fillRect(x + 3, 5, cell - 6, 246);
      if (style !== 4 && rand(0, 1) < 0.42) {
        const stop = rand(120, 246);
        ctx.fillStyle = style === 1 ? '#dad4be31' : '#d5c8ad9b';
        ctx.fillRect(x + 4, 6, cell - 8, stop - 6);
        ctx.fillStyle = '#4d535324';
        for (let n = 12; n < stop; n += 5) ctx.fillRect(x + 4, n, cell - 8, 1.8);
      }
      ctx.fillStyle = '#190f1754';
      ctx.fillRect(x + 2, 3, 7, 242);
    }
    ctx.fillStyle = wood;
    if (style === 1) for (const y of [81, 113, 199]) ctx.fillRect(0, y, w, 4);
    else if (style !== 3) ctx.fillRect(0, 60, w, 8);
    grain(ctx, w, h, 12);
  });
  const m = mat(0xffffff, { map: tex, emissive: 0xffe1aa, emissiveMap: tex, emissiveIntensity: 0 });
  windowMats.set(key, m);
  glazing.set(key, m);
  return m;
}
function inscription(g, text, x, top, z, size) {
  for (let i = 0; i < text.length; i++) {
    panel(
      g,
      x,
      top - i * size * 1.58,
      z,
      size,
      size,
      label(text[i], null, '#e5b961', 1, {
        width: 128,
        scale: 0.9,
        shadow: true,
        family: '"Kaiti TC","Songti TC",serif',
        glow: 0.32,
      })
    );
  }
}
const condenser = mat(0xffffff, {
  map: canvas(128, 90, (c, w, h) => {
    c.fillStyle = '#c0bdb4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#43494b';
    for (let r = 1; r < 38; r += 2) {
      c.beginPath();
      c.arc(45, 45, r, 0, TAU);
      c.stroke();
    }
    c.fillStyle = '#696a65';
    for (let i = 0; i < 8; i++) c.fillRect(90, 26 + i * 5, 29, 2);
    c.fillStyle = '#44577e';
    c.fillRect(87, 9, 32, 8);
  }),
});
function air(g, x, y, z) {
  box(g, x, y, z, 0.9, 0.621, 0.41, 0xd2d1c5);
  panel(g, x, y, z + 0.211, 0.89, 0.62, condenser);
  box(g, x, y - 0.35, z, 0.948, 0.058, 0.492, 0x646561);
}
function pediment(g, h, c) {
  const s = new T.Shape();
  s.moveTo(-4.68, 0);
  s.lineTo(-4.68, 0.81);
  s.lineTo(-3.28, 0.81);
  s.lineTo(-3.28, 1.69);
  s.lineTo(3.28, 1.69);
  s.lineTo(3.28, 0.81);
  s.lineTo(4.68, 0.81);
  s.lineTo(4.68, 0);
  s.lineTo(4.68, -1.45);
  s.lineTo(-4.68, -1.45);
  s.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0.135, 0.88, 0, TAU);
  s.holes.push(hole);
  mesh(g, new T.ExtrudeGeometry(s, { depth: 0.729, bevelEnabled: false }), c, 0, h, 0.22);
  for (const x of [-3.97, 3.97]) box(g, x, h + 0.835, 0.56, 1.46, 0.12, 0.91, 0x736862);
  box(g, 0, h + 1.74, 0.56, 6.72, 0.15, 0.91, 0x736862);
  cyl(g, 0, h + 0.135, 0.094, 0.891, 0.891, 0.12, 0x96aebb, 36).rotation.x = PI / 2;
  for (let i = -3; i <= 3; i++) box(g, 0, h + 0.135 + 0.19 * i, 0.175, 1.72, 0.039, 0.046, 0x6e6f6a);
}
// The two arcaded facades overlooking the historic garden.
function arches(g, w, h, f, isHong, front, open) {
  const clay = isHong ? 0xd2c2aa : 0xc1aa9d,
    edge = isHong ? 0x98887e : 0xa28578,
    cream = 0xe4e1d1;
  const sill = mapped(tile(isHong ? '#e9e6d7' : '#d68561', '#8e7e6834', 24, 8, 18));
  const pillar = mapped(tile(isHong ? '#c7b299' : '#ccc8bd', '#66534540', 6, 32, 21), 1, 6);
  const side = isHong ? 6.9 : 1.5;
  const split = isHong ? [1, 1, 1, 1, 0.52, 1, 0.52, 1, 1, 1, 1] : [1, 1, 1, 1, 1.68, 1, 1, 1, 1];
  const unit = (w - side * 2) / split.reduce((a, b) => a + b);
  const story = h / f,
    lintel = h - story;
  let x = -w / 2 + side;
  for (const [k, n] of split.entries()) {
    const span = n * unit,
      xx = x + span / 2;
    const start = isHong && Math.abs(x) < 3.7 ? story : 0;
    box(g, x, (lintel + start) / 2, 0.18, 0.62, lintel - start, 0.78, pillar);
    box(g, x - 0.274, (lintel + start) / 2, 0.579, 0.04, lintel - start, 0.031, edge);
    box(g, x, lintel - 2.02, 0.36, 0.77, 0.154, 0.75, edge);
    for (let i = 1; i < f - 1; i++) {
      const y = i * story;
      if (isHong && i === 1) continue;
      panel(
        g,
        xx,
        y + story * 0.61,
        0.061,
        span - 0.43,
        story * 0.477,
        windows(n < 1 ? 3 : n > 1.1 ? 10 : 6)
      );
      box(g, xx, y + story * 0.365, 0.083, span - 0.55, 0.09, 0.144, edge);
      box(g, xx, y + 0.605, 0.043, span - 0.44, 1.423, 0.032, sill);
      box(g, xx, y + story * 0.859, 0.126, span - 0.54, 0.123, 0.203, edge);
      if (isHong) {
        // Visible bands of light tile wrap the windows. Compress the frames
        // into the reveal and turn the AC pipes back towards the piers.
        box(g, xx, y + 1.266, 0.158, span - 0.5, 0.064, 0.235, 0xaaa392);
        box(g, xx, y + 3.039, 0.099, span - 0.48, 0.047, 0.172, 0xb1ac98);
        const hand = k % 2 === 0 ? -1 : 1;
        if ((k + i) % 8 !== 0) {
          const pipeX = xx + hand * (span / 2 - 0.422);
          box(g, pipeX, y + 1.715, 0.288, 0.046, 0.97, 0.047, 0x9a9285);
          box(g, pipeX - hand * 0.186, y + 1.241, 0.289, 0.389, 0.053, 0.049, 0x969689);
        }
        if (n >= 1 && (k + i) % 6 === 3)
          air(g, xx - (k % 2 === 0 ? -1 : 1) * (span * 0.5 - 0.91), y + story * 0.46, 0.38);
      }
      if ((isHong && i >= 1 && (k + i) % 8 !== 0) || (!isHong && i >= 3 && (k + i) % 4 !== 0))
        air(g, xx + (k % 2 === 0 ? -1 : 1) * Math.max(0, span * 0.5 - 0.87), y + story * 0.496, 0.292);
    }
    arcade(g, xx, lintel - 2.12, 0.321, span, 2.14, clay);
    if (isHong) {
      // The lower arch row is glazed above an open arcade. Keep the through route at grade.
      if (Math.abs(xx) > 4.28) {
        panel(g, xx, story * 1.46, 0.089, span - 0.463, story * 0.96, windows(5, 4));
        box(g, xx, story + 0.448, 0.183, span, 0.91, 0.42, sill);
        arcade(g, xx, story + 1.63, 0.201, span, story - 1.63, clay);
        box(g, xx, story + 1.666, 0.135, span - 0.53, 0.099, 0.102, 0x34383a);
        for (const a of [-1, 1])
          box(g, xx + a * span * 0.319, story + 1.706, 0.135, 0.074, 1.654, 0.13, 0x3b3c3a);
        box(g, x, 0.41, 0.16, 0.781, 0.822, 0.9, edge);
      }
    } else if (!open || Math.abs(xx) > 5.8) {
      panel(g, xx, 1.88, 0.061, span - 0.34, 3.54, windows(5));
      arcade(g, xx, 1.83, 0.201, span, 2.14, clay);
      box(g, xx, 0.52, 0.18, span, 0.99, 0.36, edge);
    }
    x += span;
  }
  box(g, x, lintel * 0.5, 0.18, 0.62, lintel, 0.78, clay);
  const width = w - side * 2;
  box(g, 0, lintel + story / 2, 0.184, width, story, 0.51, clay);
  box(g, 0, lintel, 0.375, width + 0.48, 0.25, 0.86, edge);
  box(g, 0, story, 0.35, width, 0.35, 0.89, edge);
  for (let j = 0; j < 10; j++) {
    const xx = (width / 10) * (j - 4.5);
    panel(g, xx, lintel + story * 0.433, 0.454, width / 10 - 0.77, story * 0.51, windows(4));
    box(g, xx, lintel + story * 0.158, 0.561, width / 10 - 0.55, 0.13, 0.27, edge);
  }
  box(g, 0, h + 0.109, 0.064, width + 0.44, 0.25, 1.03, edge);
  if (front) pediment(g, h, clay);
  for (const s of [-1, 1]) {
    const xx = s * (w - side) * 0.5;
    if (isHong) {
      box(g, xx, h / 2 + 1.9, 0.12, side, h + 3.8, 1.36, cream);
      box(g, xx, h + 3.86, 0.196, side + 0.33, 0.21, 1.57, 0x797670);
      box(g, xx, h + 1.36, 0.893, side * 0.62, 2.54, 0.271, 0xcabea7);
      for (let i = 0; i < f; i++) panel(g, xx, i * story + 1.72, 0.823, side * 0.51, 0.596, windows(5, 3));
    } else box(g, xx, h / 2, 0.113, side, h, 0.473, clay);
  }
  if (isHong) {
    for (const [dy, z, hh, d, c] of [
      [0, 0.653, 0.4, 0.827, edge],
      [0.329, 0.656, 0.36, 0.743, clay],
      [0.542, 0.825, 0.103, 0.595, cream],
    ]) {
      box(g, 0, 2 * story + dy, z, width + 0.497, hh, d, c);
    }
    // A shallow shadow course separates the arched gallery from the upper facade.
    for (const side of [-1, 1]) {
      box(g, side * 12.92, 2 * story - 0.268, 0.9, 16.932, 0.086, 0.178, 0x786e61);
      for (let k = 0; k < 4; k++) {
        const xx = side * (6.41 + 4.193 * k);
        box(g, xx, story + 0.886, 0.343, 3.716, 0.074, 0.207, 0xc2b8aa);
        for (const u of [-1, 1]) box(g, xx + u * 1.746, story + 1.258, 0.331, 0.107, 0.709, 0.218, 0xe1d7bf);
      }
    }
    box(g, 0, story * 1.5, 0.209, 8.386, story, 0.286, clay);
    gardenGlass(g, 0, story + 1.375, 0.381, 7.514, 2.766, 8, 0x424143, 4);
    for (const s of [-1, 1]) {
      const mid = s * (w - side) * 0.5;
      for (let j = 0; j < f; j++) {
        box(g, mid, 1.363 + j * story, 0.841, side * 0.541, 0.099, 0.168, 0xaaa59a);
        box(g, mid, 1.725 + j * story, 0.866, side * 0.51, 0.041, 0.078, 0x615f57);
      }
      for (const u of [-1, 1]) box(g, mid + u * 2.945, h / 2 + 1.87, 0.853, 0.087, h + 3.67, 0.088, 0xcfcab9);
    }
    for (let j = 0; j < 10; j++) {
      const x = (width / 10) * (j - 4.5);
      air(g, x + (j % 2 ? 1 : -1), lintel + 1.177, 0.731);
      if (j % 3 === 1) air(g, x - 1, lintel + 1.177, 0.731);
    }
    for (const side of [-1, 1])
      for (let j = -5; j <= 5; j++)
        box(g, side * (w / 2 - 3.45) + j * 0.341, h + 1.32, 1.056, 0.09, 2.538, 0.116, 0x9e8777);
  }
  if (isHong && front) inscription(g, '弘業樓', w / 2 - side + 0.81, h - 10.8, 0.85, 1.31);
  if (!isHong && front) inscription(g, '中科大樓', w / 2 - 0.81, h - 5, 0.646, 1.25);
  if (front) {
    const frame = isHong ? 7.74 : 8.9;
    const spring = isHong ? 4.379 : 1.54;
    const cap = isHong ? 7.109 : 4.11;
    for (const s of [-1, 1]) {
      const x = (s * frame) / 2;
      box(g, x, cap / 2, 0.73, 0.94, cap, 1.06, clay);
      for (let i = 0; i < (isHong ? 12 : 7); i++) box(g, x, 0.41 + i * 0.54, 0.77, 1, 0.07, 1.11, edge);
      if (isHong) {
        box(g, x, 0.53, 0.75, 1.089, 1.074, 1.157, edge);
        box(g, x, spring, 0.793, 1.146, 0.203, 1.299, 0xb7aa9b);
      }
    }
    box(g, 0, cap, 0.94, frame + 1.32, 0.68, 1.571, clay);
    box(g, 0, cap + 0.43, 0.94, frame + 1.47, 0.19, 1.751, edge);
    if (isHong) {
      arcade(g, 0, spring, 0.785, frame - 0.82, 2.47, 0xb3a495);
      // The stone joints follow the local normal of the elliptical intrados.
      for (let j = -7; j <= 7; j++) {
        const a = (j * PI) / 16;
        const r = 3.46,
          dy = 2.47 * 0.89;
        const ang = Math.atan2(dy * Math.sin(a), r * Math.cos(a));
        box(
          g,
          r * Math.sin(a) + 0.226 * Math.sin(ang),
          spring + dy * Math.cos(a) + 0.226 * Math.cos(ang),
          1.251,
          0.047,
          0.447,
          0.049,
          0x877969
        ).rotation.z = -ang;
      }
      box(g, 0, cap - 0.23, 1.433, 0.62, 0.696, 0.502, 0xc3b4a0);
      box(g, 0, story + 0.123, 0.52, 6.971, 0.361, 0.88, edge);
      box(g, 0, story - 0.112, 0.53, 6.959, 0.106, 0.921, 0xe4ded2);
    }
  }
}
function solar(g, x, y, z, w, d) {
  const n = Math.floor(w / 2.14),
    m = Math.floor(d / 3.7);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const xx = x + (i - (n - 1) / 2) * 2.14,
        zz = z + (j - (m - 1) / 2) * 3.7;
      box(g, xx, y + 0.769, zz, 2.1, 0.097, 3.51, 0xb0b2ae).rotation.x = 0.209;
      box(g, xx, y + 0.82, zz, 2.02, 0.03, 3.44, 0x31435a).rotation.x = 0.209;
      box(g, xx, y + 0.851, zz, 0.025, 0.022, 3.439, 0x8b949c).rotation.x = 0.209;
    }
}
const lobbyFloor = tile('#d4cbb9', '#82735d7a', 8, 8, 18);
// 61H1 gallery: small square tiles with terracotta bands, clerestory and timber soffit.
const hongTiles = canvas(512, 512, (c, w, h) => {
  for (let z = 0; z < 32; z++)
    for (let x = 0; x < 32; x++) {
      const red = z < 4 || (x % 16 >= 5 && x % 16 < 10 && z % 16 >= 7 && z % 16 < 12);
      c.fillStyle = red ? '#b47563' : '#cbc5b9';
      c.fillRect(x * 16, z * 16, 16, 16);
      c.strokeStyle = '#6755486b';
      c.lineWidth = 1;
      c.strokeRect(x * 16, z * 16, 16, 16);
    }
  grain(c, w, h, 13);
});
const adminTile = tile('#dfc69f', '#7c665146', 36, 10, 12);
// Garden-facing elevations. Offsets in each facade's local positive Z point towards the garden.
function gardenGlass(g, x, y, z, w, h, n, color = 0xadb0a6, style = 2) {
  box(g, x, y, z, w + 0.118, h + 0.122, 0.046, 0x625f56);
  panel(g, x, y, z + 0.025, w, h, windows(n, style));
  for (let i = 0; i <= n; i++) box(g, x + w * (i / n - 0.5), y, z + 0.049, 0.052, h, 0.064, color);
  box(g, x, y + 0.253 * h, z + 0.053, w, 0.054, 0.064, color);
  box(g, x, y - h * 0.5 - 0.029, z + 0.062, w + 0.199, 0.087, 0.245, color);
}
function adminGarden(g, h) {
  const story = h / 4;
  const facing = tile('#dfc9ad', '#82725f89', 24, 34, 23);
  const tileWing = mapped(facing, 1.12, 3.69);
  const lip = 0xc3ae96;
  // Left stair and offices. The opposite wing is mostly opaque, with one slit at the outer edge.
  for (const [cx, w, depth] of [
    [-8.017, 3.014, 0.187],
    [-4.926, 3.17, 0.396],
    [6.435, 6.178, 0.354],
  ]) {
    box(g, cx, h / 2 + 0.61, depth / 2, w, h + 1.22, depth, w > 4 ? tileWing : mapped(facing, 0.542, 3.69));
    box(g, cx, h + 1.229, depth / 2, w + 0.025, 0.089, depth + 0.135, lip);
    box(g, cx, 0.241, depth, w, 0.48, 0.11, 0xa58e74);
  }
  box(g, 0, (story + h) / 2, 0.012, 6.72, h - story, 0.107, mapped(facing, 1.22, 2.53));
  box(g, 0, h - 0.132, 0.147, 6.82, 0.42, 0.426, lip);
  for (let i = 0; i < 4; i++) {
    const y = i * story + 2.038;
    gardenGlass(g, -8.074, y, 0.196, 1.49, 2.015, 2, 0x646566);
    gardenGlass(g, -4.851, y, 0.414, 2.46, 2.075, 3);
    gardenGlass(g, 8.926, y - 0.41, 0.374, 0.881, 1.91, 1, 0x989b96, 3);
    for (let k = 0; k < 6; k++) box(g, 8.926, y - 1.206 + k * 0.143, 0.431, 0.85, 0.075, 0.081, 0x757670);
    if (i > 0) {
      gardenGlass(g, 0, y, 0.082, 6.408, 2.126, 8);
      box(g, 0, y + 1.169, 0.112, 6.678, 0.137, 0.199, lip);
    }
  }
  // Shaded transoms, deep reveals and a slim metal head above each office.
  for (const [x, w, z] of [
    [-8.074, 1.49, 0.196],
    [-4.851, 2.46, 0.414],
    [0, 6.408, 0.082],
  ]) {
    for (let i = x === 0 ? 1 : 0; i < 4; i++) {
      const y = i * story + 2.038;
      box(g, x, y + 1.016, z + 0.093, w + 0.206, 0.132, 0.248, 0xbca583);
      box(g, x, y + 0.93, z + 0.049, w, 0.058, 0.132, 0x675e52);
      for (const s of [-1, 1]) box(g, x + s * (w / 2 + 0.045), y, z + 0.069, 0.094, 2.116, 0.136, 0xe3cdae);
      for (let k = 0; k < 3; k++) box(g, x, y + 0.672 + 0.095 * k, z + 0.066, w, 0.025, 0.044, 0x857e70);
    }
  }
  // Central vertical fins run across the spandrels between floors.
  for (let k = -2; k <= 2; k++) {
    box(g, k * 1.616, (h + story) / 2, 0.21, 0.13, h - story - 0.44, 0.321, 0xd6c8ac);
    box(g, k * 1.616 - 0.069, (h + story) / 2, 0.187, 0.031, h - story - 0.44, 0.266, 0x968b76);
  }
  for (const x of [-6.52, 7.996]) {
    cyl(g, x, 8.22, 0.452, 0.057, 0.057, 16.434, 0xa49b8f, 8);
    for (let k = 0; k < 8; k++) cyl(g, x, 0.863 + k * 2, 0.452, 0.076, 0.076, 0.075, 0x756c62, 8);
  }
  // Glazed opening above the last slit and a screened roof plant set back from the parapet.
  gardenGlass(g, 8.917, h - 0.092, 0.377, 0.914, 2.06, 1, 0x988e80, 3);
  box(g, -0.78, h + 0.648, -3.878, 9.66, 1.28, 6.415, 0xbab4a5);
  box(g, -0.78, h + 0.682, -0.652, 9.66, 1.149, 0.093, 0x737674);
  for (let i = 0; i < 49; i++) box(g, -5.53 + i * 0.198, h + 0.673, -0.562, 0.068, 1.213, 0.089, 0xece3cf);
  for (const x of [-3.186, 3.186]) box(g, x, story / 2, 0.265, 0.354, story, 0.54, 0xcab799);
  box(g, 0, story + 0.039, 1.167, 7.816, 0.295, 2.56, 0xe0d6bf);
  box(g, 0, story + 0.193, 1.167, 7.916, 0.09, 2.632, 0x8e897f);
  for (const x of [-2, 0, 2]) box(g, x, story - 0.131, 1.124, 0.324, 0.049, 1.022, lights);
  inscription(g, '行政大樓', 5.879, h - 1.361, 0.397, 0.902);
}
function informationGarden(g, w, h, f) {
  const pitch = h / f,
    strip = w - 3.79,
    axis = w / 2 - 1.895,
    center = -1.895;
  const concrete = mapped(tile('#dddcd0', '#9d9e9255', 17, 5, 12), 1.5, 1);
  const frame = 0x303c40;
  for (let i = 1; i < f; i++) {
    const y = (i + 0.5) * pitch;
    gardenGlass(g, center, y, 0.171, strip - 0.056, pitch * 0.534, 9, frame, 4);
    for (const s of [-1, 1]) {
      box(g, center, y + s * 0.38 * pitch, 0.222, strip, pitch * 0.24, 0.472, concrete);
      box(g, center, y + s * 0.26 * pitch, 0.252, strip, 0.093, 0.498, 0x858b84);
    }
  }
  box(g, center, h + 0.271, 0.18, strip, 0.542, 0.568, 0xd1d7cb);
  box(g, center, h + 0.553, 0.177, strip, 0.082, 0.641, 0x868f87);
  // Two vertical ribbons of dark glazing continue above the curved curtain wall.
  const top = h + 4.953;
  box(g, axis, top / 2, 0.285, 3.79, top, 0.664, 0xe1e3d6);
  box(g, axis, h + 2.429, -3.444, 3.79, 4.858, 6.891, 0xe2e2d8);
  for (const s of [-1, 1]) {
    const x = axis + s * 1.011;
    box(g, x, top / 2, 0.655, 0.64, top, 0.155, frame);
    for (let k = 0; k <= f; k++) {
      panel(g, x, pitch * (k + 0.5), 0.742, 0.571, pitch - 0.048, windows(1, 4));
      for (const t of [0, 0.5]) box(g, x, pitch * (k + t) + 0.076, 0.752, 0.622, 0.068, 0.059, 0x8f948b);
    }
    box(g, axis + s * 1.628, top / 2 + 0.188, 0.697, 0.545, top + 0.376, 0.5, 0xe2e4d9);
  }
  box(g, axis, top / 2 + 0.269, 0.78, 1.406, top + 0.538, 0.449, 0xe4e5d9);
  inscription(g, '資訊館', axis, h * 0.659, 1.027, 1.223);
  const mouth = 0.271;
  for (const s of [-1, 1]) {
    const x = (center + s * strip * 0.5 + mouth + s * 1.367) / 2;
    const ww = Math.abs(center + s * strip * 0.5 - (mouth + s * 1.367));
    if (ww > 0.265) gardenGlass(g, x, 1.716, 0.035, ww - 0.147, 2.888, Math.ceil(ww / 0.93), 0x28463f, 4);
    box(g, mouth + s * 1.367, 1.608, 0.132, 0.141, 3.216, 0.218, 0x34443e);
    const leaf = group(g, mouth + s * 1.291, 0, 0, s * -1.31);
    box(leaf, -s * 0.526, 1.489, 0, 1.052, 2.967, 0.091, 0x253e38);
    panel(leaf, -s * 0.526, 1.659, 0.055, 0.931, 2.459, windows(1, 4));
    cyl(leaf, -s * 0.898, 1.153, 0.106, 0.025, 0.025, 0.69, 0xbcbeb5);
  }
  box(g, center, 3.567, 0.613, strip, 0.339, 1.996, 0xc8cbbd);
  box(g, center, 3.279, 0.548, strip, 0.372, 1.692, 0x58634f);
  box(g, center, 3.732, 0.619, strip, 0.129, 2.074, 0xe5e5d9);
  box(g, axis - 1.579, 1.661, 0.916, 0.617, 3.321, 0.265, 0xa4ad77);
  for (let i = 0; i < 4; i++) {
    const hh = 0.062 + i * 0.052;
    box(g, center, hh * 0.5, 1.248 - i * 0.324, strip, hh, 0.328, 0xbcb8ad);
    box(g, center, hh, 1.383 - i * 0.324, strip, 0.009, 0.043, 0x777569);
  }
}
function administration(root, X, Z, w, d, h, obstacle) {
  const b = group(root, X, 0, Z);
  const wall = mapped(adminTile, 2.7, 3.9);
  const story = h / 4;
  flat(b, 0, 0.052, 0, w + 1, d, mapped(lobbyFloor, 8, 5));
  for (const [cx, span, wide, gap] of [
    [0, 19.85, 16.5, 2.65],
    [12.5, 5.15, d, 6.75],
    [-12.5, 5.15, d, 6.75],
  ]) {
    box(b, cx, (story + h) / 2, 0, span, h - story, wide, 0xd7c5a5);
    for (const s of [-1, 1]) {
      const z = (s * (wide + gap)) / 4;
      if (cx !== 0 && !(cx > 0 && s > 0)) {
        box(b, cx, story / 2, z, span, story, (wide - gap) / 2, 0xf2e3ce);
        obstacle(X + cx, Z + z, span, (wide - gap) / 2, h);
        if (s > 0) box(b, cx, 0.313, s * (gap / 2 + 0.019), span, 0.526, 0.095, 0x97866d);
        if (s > 0) box(b, cx, 1.183, (s * gap) / 2, span, 0.059, 0.066, 0xb19069);
      }
      const side = group(b, cx, 0, (s * wide) / 2, s > 0 ? 0 : PI);
      panel(side, 0, h / 2, 0.016, span, h, wall);
      const n = span > 6 ? 5 : 2;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < n; j++) {
          const xx = ((j - (n - 1) / 2) * span) / n,
            ww = (span / n) * 0.62;
          box(side, xx, i * story + 2, 0.04, ww + 0.194, 1.941, 0.11, 0x8e7f6b);
          panel(side, xx, i * story + 2, 0.108, ww, 1.81, windows(3, 2));
          box(side, xx, i * story + 1.015, 0.097, ww + 0.23, 0.087, 0.33, 0xcac6b9);
        }
      box(side, 0, h + 0.31, 0, span, 0.64, 0.55, 0xe1cca6);
      for (const x of [-span * 0.46, span * 0.46]) cyl(side, x, h / 2, 0.144, 0.086, 0.086, h, 0x9e9992);
    }
  }
  for (let k = -3; k <= 3; k++) box(b, 4.2 * k, story - 0.07, 0, 1.365, 0.119, 0.346, lights);
  for (const s of [-1, 1]) {
    const front = group(b, (s * w) / 2, 0, 0, (s * PI) / 2);
    if (s > 0) {
      adminGarden(front, h);
      continue;
    }
    const cladding = mapped(adminTile, 1.1, 3.2);
    for (const j of [-1, 1]) {
      box(front, j * 6.476, h / 2 + 0.592, 0, 6.19, h + 1.184, 0.32, cladding);
      for (let i = 0; i < 4; i++) {
        panel(front, j * 7.77, story * i + 2.12, 0.189, 1.07, 2.035, windows(2, 2));
        panel(front, j * 4.92, story * i + 2.12, 0.189, 1.68, 2.035, windows(2, 2));
      }
      box(front, j * 3.23, story / 2, 0, 0.27, story, 0.53, 0xa68c6d);
    }
    for (let i = 1; i < 4; i++) panel(front, 0, story * i + 2, 0.026, 5.74, 1.912, windows(8, 2));
    box(front, 0, story + 0.098, 0.917, 7.762, 0.355, 2.139, 0xddd2b7);
    box(front, 0, h + 0.21, 0, 7.11, 0.42, 0.33, 0xe3cbaa);
  }
  box(b, 0, h + 0.081, 0, 19.77, 0.153, 15.9, 0xa3a39a);
}
function curvedCorner(b, w, d, f, story) {
  // Outside corner of the Information Building at the main street.
  const r = 3.4,
    x = w * 0.5 - r,
    z = d * 0.5 - r;
  const arc = (r, y, h, material) =>
    mesh(b, new T.CylinderGeometry(r, r, h, 20, 1, false, 0, PI * 0.5), material, x, y, z);
  for (let i = 0; i < f; i++) {
    const y = i * story;
    arc(r + 0.19, y + story * 0.5, story, 0x394651);
    for (let j = 0; j <= 5; j++) {
      const a = PI * 0.1 * j;
      box(
        b,
        x + Math.sin(a) * (r + 0.185),
        y + story * 0.5,
        z + Math.cos(a) * (r + 0.185),
        0.064,
        story,
        0.067,
        0x272933,
        a
      );
    }
    for (const s of [-1, 1]) {
      arc(r + 0.46, y + story * (0.5 + 0.38 * s), story * 0.24, 0xd7dbcb);
      arc(r + 0.5, y + story * (0.5 + 0.26 * s), 0.086, 0x939992);
    }
  }
  arc(r + 0.46, f * story + 0.28, 0.56, 0xd7dbcb);
}
function infoFace(g, width, h, f, edge, lobby) {
  if (edge) return informationGarden(g, width, h, f);
  const n = Math.ceil(width / 5.63),
    pitch = width / n;
  for (let i = 0; i < f; i++) {
    if (lobby && i === 0) continue;
    const y = (i * h) / f;
    for (let j = 0; j < n; j++)
      panel(g, (j - (n - 1) / 2) * pitch, y + (h / f) * 0.5, 0.188, pitch, 2.39, windows(6, 3));
    for (const s of [-1, 1]) {
      box(g, 0, y + (h / f) * (0.5 + s * 0.38), 0.206, width, (h / f) * 0.24, 0.5, 0xd7dbcb);
      box(g, 0, y + (h / f) * (0.5 + s * 0.26), 0.25, width, 0.081, 0.507, 0x959e99);
    }
  }
  box(g, 0, h + 0.314, 0, width, 0.64, 0.9, 0xd2dbd2);
  if (lobby) {
    panel(g, 2.82, 1.897, 0.186, 15.52, 2.55, windows(12, 3));
    box(g, -5, 3.724, 0.674, 7.17, 0.25, 1.71, 0xd5dbcf);
  }
}
function studentFace(g, w, h, story) {
  const pier = 0xc8ab96;
  for (const s of [-1, 1]) panel(g, (s * (w + 5.4)) / 4, 1.79, 0.081, (w - 5.4) / 2, 3.5, windows(6, 1));
  box(g, 0, story, 0.673, w, 0.36, 1.65, 0xd3bdad);
  const pitch = (w - 4.5) / 6;
  box(g, -w / 2 + 1.79, h / 2, 0.423, 3.66, h, 1.37, pier);
  for (let k = 0; k <= 6; k++) {
    const x = -w / 2 + 3.71 + k * pitch;
    box(g, x, (h + story) / 2, 0.73, 0.83, h - story, 1.17, pier);
    for (const s of [-1, 1]) box(g, x + s * 0.345, (h + story) / 2, 1.36, 0.094, h - story, 0.154, 0x8d7262);
    if (k < 6)
      for (let i = 1; i < 6; i++) {
        panel(g, x + pitch / 2, story * (i + 0.5), 0.864, pitch - 0.715, story, windows(5, 1));
        if ((k + 3 * i) % 7 === 2)
          box(g, x + 1.41, story * (i + 0.5), 1.026, 0.71, 1.11, 0.057, 0x7f9192, -0.39);
      }
  }
  inscription(g, '學生活動中心', -w / 2 + 1.84, h - 6, 1.15, 0.99);
}
function dormBays(g, w, h, f) {
  const n = 7,
    pitch = w / n,
    run = Math.hypot(pitch / 2, 1.17);
  for (let j = 0; j < n; j++)
    for (const s of [-1, 1]) {
      const u = group(
        g,
        (j - (n - 1) / 2) * pitch + (s * pitch) / 4,
        0,
        0.585,
        s * Math.atan2(1.17, pitch / 2)
      );
      box(u, 0, h / 2 + 0.637, -0.194, run + 0.09, h + 1.274, 0.416, 0xb5b1a3);
      for (let i = 0; i < f; i++) {
        panel(u, 0, ((i + 0.56) * h) / f, 0.037, run, 1.862, windows(4));
        box(u, 0, (i * h) / f + 0.37, 0.043, run + 0.12, 0.196, 0.35, 0xe3decb);
      }
      box(u, 0, h + 0.2, 0.047, run + 0.15, 0.31, 0.33, 0xe6e4d9);
    }
}
function portal(g, name, open, span) {
  const w = Math.min(span - 1.1, open ? 10.8 : 8.9);
  if (!open) {
    box(g, 0, 1.78, 0.455, w, 3.52, 0.38, 0x3f423e);
    panel(g, 0, 1.765, 0.663, w - 0.18, 3.363, windows(8, 1));
    for (let j = -3; j < 4; j++) box(g, (j * w) / 8, 1.78, 0.699, 0.062, 3.41, 0.076, 0xc8bfb2);
  }
  if (name === '昌明樓' && open) {
    // Recessed entrance with a deep projecting, panelled brown fascia.
    const width = w + 2.24;
    box(g, 0, 3.743, 1.915, width, 0.342, 4.25, 0xd1c9b8);
    box(g, 0, 3.538, 2.019, width - 0.21, 0.076, 3.76, 0x766354);
    for (let j = -14; j <= 14; j++) box(g, j * 0.426, 3.49, 2.06, 0.032, 0.05, 3.85, 0x4a3b32);
    for (const x of [-4.2, 0, 4.2]) box(g, x, 3.443, 2.538, 1.47, 0.055, 0.24, lights);
    box(g, 0, 4.024, 3.971, width, 1.171, 0.213, 0x412e2a);
    for (let i = -5; i <= 5; i++)
      box(g, (i * width) / 11, 4.044, 4.083, width / 11 - 0.014, 1.033, 0.046, i % 3 ? 0x69443a : 0x704b40);
    for (const s of [-1, 1]) {
      box(g, s * (width / 2 - 0.066), 4.024, 1.91, 0.13, 1.175, 4.179, 0x69443a);
      box(g, s * (width / 2 - 0.126), 4.049, 4.137, 0.12, 1.156, 0.069, 0xd8cdb9);
    }
    box(g, 0, 4.62, 1.94, width + 0.11, 0.071, 4.49, 0xc7bba6);
    panel(
      g,
      0,
      4.04,
      4.124,
      7.68,
      1.024,
      label(name, null, '#e8c57c', 7.5, {
        scale: 0.792,
        spaced: true,
        shadow: true,
        family: '"BiauKai","Kaiti TC","Songti TC",serif',
      })
    );
    blob(g, 0, 1.88, width * 1.4, 8.71, 0.39, 0.076);
    return;
  }
  box(g, 0, 3.774, 1.14, w + 0.44, 0.342, 2.83, 0xdbceb9);
  box(g, 0, 3.618, 1.32, w + 0.25, 0.108, 2.66, 0x806d5f);
  for (const x of [-1.9, 1.9]) box(g, x, 3.545, 1.47, 1.26, 0.056, 0.276, lights);
  box(g, 0, 4.168, 2.51, w, 0.91, 0.203, 0x67574c);
  panel(
    g,
    0,
    4.174,
    2.626,
    w * 0.81,
    0.875,
    label(name, null, '#ffdf99', (w * 0.81) / 0.875, { scale: 0.818, spaced: true, shadow: true, glow: 0.33 })
  );
}
const sandy = tile('#c3ac93', '#8f806d73', 27, 24, 26);
const terracotta = tile('#ae7260', '#6e483765', 25, 34, 34, true);
function changFace(g, w, h) {
  const stone = mapped(sandy, 3.2, 3.1);
  box(g, 0, h * 0.5 + 0.33, 0.07, w, h + 0.66, 0.24, stone);
  panel(g, 0, h * 0.349, 0.205, w - 2.8, h * 0.684, mapped(terracotta, 4.7, 4));
  for (const s of [-1, 1]) box(g, s * (w * 0.5 - 0.667), h * 0.5, 0.238, 1.334, h, 0.39, stone);
  for (let i = -2; i <= 2; i++) {
    const wide = i === 0 ? 1.67 : 3.268,
      x = i === 0 ? 0 : Math.sign(i) * (2.835 + (Math.abs(i) - 1) * 3.79);
    panel(g, x, h - 1.817, 0.219, wide, 1.587, windows(i === 0 ? 3 : 4, 3));
    panel(g, x, h - 3.746, 0.219, wide, i === 0 ? 1.415 : 0.88, windows(i === 0 ? 3 : 4, 3));
    for (const s of [-1, 1]) {
      box(g, x + s * (wide * 0.5 + 0.12), h - 1.81, 0.357, 0.205, 2.053, 0.454, 0xc0a48a);
      box(g, x, h - 1.81 + s * 0.914, 0.357, wide + 0.45, 0.191, 0.479, 0xd0b69b);
    }
  }
  box(g, 0, h + 0.663, 0.3, w + 0.19, 0.137, 0.73, 0xb7a28b);
  box(g, 0, h + 1.347, -1.174, w - 1.343, 1.304, 0.201, 0x807e73);
  for (let k = 0; k <= 55; k++)
    box(g, (k / 55 - 0.5) * (w - 1.293), h + 1.373, -1.025, 0.149, 1.438, 0.212, 0xcfc9ba);
  box(g, 0, h + 2.098, -1.072, w - 1.076, 0.081, 0.294, 0xc5bcb0);
  box(g, 0, 0.342, 0.251, w, 0.677, 0.452, 0x937562);
}
function infoStreet(g, w, h) {
  const margin = 4.47,
    n = 5,
    p = (w - margin * 2) / n;
  box(g, 0, h / 2 + 0.482, 0.5, w, h + 0.96, 1.14, 0xbda994);
  for (let j = 0; j < 5; j++) box(g, 0, 3.37 + j * 6.89, 1.098, w, 3.29, 0.136, 0xdccbb6);
  for (let k = 0; k < n; k++) {
    const x = p * (k - 2);
    box(g, x, h / 2 - 0.215, 1.207, p - 0.3, h - 4.75, 0.336, 0x584b44);
    for (let i = 0; i < 8; i++)
      panel(g, x, 2.424 + ((i + 0.5) * (h - 5.02)) / 8, 1.39, p - 0.696, (h - 5.02) / 8, windows(6, 1));
    for (const s of [-1, 1])
      box(g, x + s * (p / 2 - 0.13), h / 2 + 0.034, 1.515, 0.297, h - 3.93, 0.792, 0xc9b19a);
  }
  box(g, 0, 2.47, 1.46, w - margin * 1.75, 0.414, 0.736, 0x7a6755);
}
function campusTower(g, w, h, story, j) {
  const cool = 0xb0aea8,
    seam = 0x85898a,
    coquina = 0xe6d5b9;
  const side = j % 2 ? 8.4 : 7.37,
    W = w - side * 2;
  // Eight gold-beige bands sit in front of the grey, gridded upper library.
  for (const s of [-1, 1]) {
    const x = (s * (w - side)) / 2;
    box(g, x, h / 2 + 0.861, 0.501, side, h + 1.72, 1.123, cool);
    for (let i = 0; i <= 12; i++) {
      box(g, x, i * story + 0.269, 1.181, side, 0.092, 0.436, 0xd3d3cc);
      if (i > 0 && i < 11)
        panel(g, x - s * side * 0.33, i * story + 1.685, 1.074, 0.792, 1.629, windows(2, 3));
      if (i > 1 && i < 11)
        box(g, x + s * (side / 2 - 0.614), story * (i + 0.565), 1.094, 1.24, story - 0.084, 0.156, 0x879b93);
    }
    for (let k = 1; k <= 4; k++)
      box(g, x + ((k - 2.5) * side) / 4, h / 2 + 0.84, 1.064, 0.045, h + 1.66, 0.063, seam);
    for (let k = 0; k < 3; k++)
      box(g, x + s * side * 0.217, h + 0.636 - k * 0.693, 1.206, side * 0.57, 0.133, 0.52, seam);
  }
  const n = Math.round(W / 2.81),
    p = W / n;
  for (let i = 0; i < 12; i++) {
    const y = i * story;
    if (!i && j % 2 === 0) {
      // Leave the eight-metre opening and its transom to the 1F assembly.
      const centre = j === 0 ? -9.06 : 9.06;
      for(const side of [-1,1]){
        const span=W/2-4.12-side*centre, x=centre+side*(4.12+span/2);
        panel(g,x,story*.506,.148,span,story*.949,windows(Math.round(span/1.26),2));
        for(const y of [.278,2.82,3.745])box(g,x,y,.198,span,.113,.238,0x858982);
        for(let i=0;i<=Math.round(span/2.48);i++){
          box(g,x+span*(i/Math.round(span/2.48)-.5),1.982,.216,.071,3.832,.192,0x929795);
        }
      }
      continue;
    }
    const gold = i > 0 && i <= 8,
      C = gold ? coquina : cool,
      Z = gold ? 0.851 : 0.28;
    box(g, 0, y + story / 2, Z * 0.5, W, story, Z, C);
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * p;
      panel(
        g,
        x,
        y + 1.68,
        Z + 0.031,
        gold ? p * 0.6 : p * 0.77,
        gold ? 1.713 : 2.044,
        windows(gold ? 2 : 3, 3)
      );
      if (gold) panel(g, x, y + 2.967, Z + 0.038, p * 0.499, 0.463, windows(2, 3));
      box(g, x - p * 0.38, y + 1.73, Z + 0.09, 0.192, 2.17, 0.318, 0xc2c2b7);
      box(g, x + p * 0.47, y + story * 0.5, Z + 0.026, 0.026, story, 0.081, gold ? 0xb8ad99 : seam);
    }
    for (const dy of [0.088, 1.396, 2.638])
      box(g, 0, y + dy, Z + 0.04, W, 0.028, 0.057, gold ? 0xc8b898 : seam);
    box(g, 0, y + 2.606, Z + 0.11, W, 0.118, 0.442, gold ? 0xe0dcc8 : 0x929597);
  }
  box(g, 0, h + 0.53, 0, W, 1.16, 0.56, cool);
  for (let k = 0; k <= n; k++) box(g, -W / 2 + k * p, h + 0.879, 0.881, 0.147, 0.167, 2.31, seam);
  box(g, 0, h + 0.879, 1.994, W, 0.149, 0.093, seam);
  if (j === 0 || j === 3) inscription(g, '中商大樓', -w / 2 + side * 0.491, h - 5, 1.399, 1.337);
}
function dormitory(g, w, h, f, bay) {
  const pitch = h / f;
  let core = bay ? w * 0.358 : w * 0.48;
  // Paired blocks have banks of condensers at the outer ends, recessed stair shafts and a folded middle bay.
  const s = bay ? 1 : -1;
  const middle = -s * (w - core) * 0.5;
  const coreFace = group(g, middle);
  if (bay) dormBays(coreFace, core, h, f);
  else
    for (let i = 0; i < f; i++) {
      panel(coreFace, 0, (i + 0.603) * pitch, 0.201, core, 1.965, windows(14));
      box(coreFace, 0, i * pitch + 0.429, 0.21, core, 0.843, 0.837, 0xa89c93);
    }
  const stair = (-s * w) / 2 + s * (core + 2.113);
  box(g, stair, h / 2, 0.287, 4.19, h, 0.687, 0xa09b90);
  for (let i = 0; i < f; i++) panel(g, stair, i * pitch + 1.987, 0.656, 2.57, 1.537, windows(4));
  const span = w - core - 4.2,
    mid = (s * (core + 4.2)) / 2;
  const count = Math.round(span / 3.83),
    wide = span / count;
  for (let i = 0; i < f; i++) {
    const y = pitch * i;
    box(g, mid, y + pitch / 2, 0.239, span, pitch, 0.594, 0x9c8d84);
    for (let j = 0; j < count; j++) {
      const x = mid + (j - (count - 1) / 2) * wide;
      panel(g, x, y + 2.08, 0.552, wide - 0.605, 1.768, windows(4));
      if (i > 0) air(g, x, y + 1.354, 0.78);
    }
  }
  for (let j = 0; j <= count; j++)
    box(g, mid + (j - count * 0.5) * wide, h / 2, 0.794, 0.565, h + 0.909, 1.36, 0xe4dccc);
  box(g, mid, h + 0.31, 1, span, 0.696, 1.07, 0xdad0c4);
}
function hongLobby(b, X, Z, w, d, story, block, obstacle) {
  const link = gymLinkZ - Z;
  hongGround(b, story, link);
  const cream = 0xd4c4af,
    steel = 0x565853;
  for (const s of [-1, 1]) {
    block(0, s * (d / 2 - 3.534), w, 7.068, 0.08);
    for (const z of [-17.1, -12.83, -8.58, -4.36, 4.36, 8.58, 12.83, 17.1]) {
      const px = s * (w / 2 - 0.39);
      box(b, px, story / 2, z, 0.77, story, 0.776, 0xa7a39a);
      for (const [y, h, c] of [
        [0.27, 0.498, 0x736e65],
        [0.779, 0.066, 0xd9d2c2],
        [1.935, 0.15, 0xb85a3c],
        [2.035, 0.048, 0xefdfcf],
      ])
        box(b, px, y, z, 0.789, h, 0.794, c);
      if (s < 0) {
        const f = group(b, px + 0.388, 0, z, PI / 2);
        box(f, 0, 2.391, 0.129, 0.038, 0.062, 0.255, 0x252424);
        box(f, 0, 2.589, 0.223, 0.171, 0.292, 0.169, lights);
        for (const k of [-1, 1]) {
          box(f, k * 0.088, 2.589, 0.31, 0.017, 0.317, 0.024, 0x342d2a);
          box(f, 0, 2.589 + k * 0.157, 0.223, 0.238, 0.037, 0.239, 0x342d2a);
        }
        cyl(f, 0, 2.819, 0.221, 0.026, 0.168, 0.13, 0x342d2a, 4);
      }
      obstacle(X + s * (w / 2 - 0.39), Z + z, 0.9, 0.88, story);
    }
    const face = group(b, 0, 0, s * (d / 2 - 7.068), s === 1 ? PI : 0);
    box(face, 0, 1.79, 0.064, w, 3.58, 0.113, cream);
    if (s === -1) {
      // Lift doors face the open hall. The gym is to the right on approaching the lifts.
      for (const x of [-1.46, 1.46]) {
        box(face, x, 1.347, 0.156, 2.335, 2.694, 0.203, 0x444746);
        for (const j of [-1, 1]) {
          box(face, x + j * 0.511, 1.29, 0.285, 1.007, 2.503, 0.077, 0xacb2af);
          box(face, x + j * 0.974, 1.29, 0.336, 0.029, 2.511, 0.038, 0xd6dad4);
        }
        box(face, x, 2.847, 0.149, 0.672, 0.284, 0.087, steel);
        panel(face, x, 2.85, 0.198, 0.61, 0.227, label('▲  1', '#202625', '#ffb862', 2.7, { width: 128 }));
      }
      box(face, 0, 1.279, 0.208, 0.205, 0.61, 0.105, steel);
      cyl(face, 0, 1.313, 0.284, 0.058, 0.058, 0.055, lights, 14).rotation.x = PI / 2;
      panel(face, 0, 3.307, 0.149, 4.26, 0.477, label('弘業樓　1F　電梯', '#434c49', '#fff4dd', 8.9));
      panel(face, 3.92, 1.936, 0.15, 2.17, 0.524, label('體育館 →', '#1e544a', '#fffae4', 4.14));
      obstacle(X, Z - 20.75, 5.31, 0.39, 3);
    }
    for (let j = 0; j < 4; j++) {
      const z = s * (6.341 + 4.157 * j);
      box(b, 0, story - 0.13, z, 2.517, 0.061, 0.35, lights);
      box(b, 0, story - 0.169, z + 1.936, w, 0.335, 0.292, cream);
    }
  }
  flat(b, 0, 0.054, 0, w + 1.31, d - 14, mapped(hongTiles, 3, 10));
  box(b, 0, story - 0.042, 0, w, 0.059, d - 14, 0xb99167);
  for (let i = 0; i < 38; i++) box(b, 0, story - 0.075, -20.35 + i * 1.1, w, 0.009, 0.012, 0x876444);
  // Leave the centre of the west arcade open. The opposite wall has one opening, beside the lifts.
  for (const [start, end] of [
    [-20.936, link - 1.84],
    [link + 1.84, 20.936],
  ]) {
    const z = (start + end) * 0.5,
      len = end - start;
    box(b, 5.49, story / 2, z, 0.27, story, len, cream);
    box(b, 5.335, 0.348, z, 0.096, 0.63, len, 0x988272);
    box(b, 5.331, 1.074, z, 0.076, 0.183, len, 0xb29b81);
    box(b, 5.341, 2.16, z, 0.067, 1.966, len, 0xe9e4d7);
    obstacle(X + 5.442, Z + z, 0.376, len, story);
    const n = Math.floor(len / 4.12);
    for (let i = 0; i < n; i++) {
      const q = start + (len * (i + 0.5)) / n;
      const f = group(b, 5.306, 0, q, -PI / 2);
      box(f, 0, 2.952, 0, 3.281, 0.753, 0.144, steel);
      for (let j = -1; j <= 1; j++) {
        box(f, j * 1.058, 2.94, 0.081, 1.005, 0.66, 0.039, litGlass);
        box(f, j * 1.058, 2.596, 0.11, 1.055, 0.061, 0.043, steel);
      }
      box(f, 0, 2.533, 0.071, 3.423, 0.102, 0.207, 0xd4cdbc);
    }
  }
  // A sign above the visitor's sightline gives the turn without placing furniture in the hall.
  const direction = group(b, 1.3, 0, 0, -PI / 2);
  box(direction, 0, 3.094, 0, 4.19, 0.538, 0.14, 0x24423d);
  for (const a of [-1, 1]) box(direction, a * 1.813, 3.512, 0, 0.034, 0.388, 0.041, steel);
  panel(direction, 0, 3.095, 0.076, 4.14, 0.49, label('←　電梯　｜　體育館', '#24574f', '#fffce4', 8.39));
  flat(b, 6.48, 0.061, link, 4.61, 3.82, mapped(lobbyFloor, 1, 1.1));
  box(b, 7.16, 3.606, link, 4.72, 0.182, 5.41, 0xbcb6a9);
  for (let j = 0; j < 5; j++) box(b, 7.203, 3.517, link + j * 1.24 - 2.48, 4.81, 0.128, 0.122, 0x717572);
}

// Ground-floor solids are also the source of the collision rectangles.
export function building(g, def, obstacle) {
  const [name, X, Z, w, d, f, kind, door, part] = def;
  g.name = name;
  const b = group(g, X, 0, Z);
  const story = kind === 'gym' ? 5.62 : kind === 'admin' ? 3.88 : kind === 'library' ? 3.98 : 3.73;
  const h = f * story;
  const n = {
    admin: 4,
    info: 1,
    zhongke: 0,
    chang: 2,
    student: 4,
    han: 3,
    hong: 0,
    gym: 2,
    qi: 4,
    dorm: 5,
    library: 4,
    tech: 1,
  }[kind];
  const [wall, , pier] = palettes[n];
  const trim = [0xd2bdab, 0xd5d8ce, 0xe1c1a7, 0xe0b69b, 0xe9d7be, 0xc6c4b8][n];
  const zk = kind === 'zhongke',
    library = kind === 'library',
    han = kind === 'han',
    info = kind === 'info',
    hong = kind === 'hong',
    gym = kind === 'gym';
  const court = zk || library;
  const innerW = 24,
    innerD = 24;
  const centre = han ? passageX - X : 0;
  const passage = han || court || (part === 'link' && kind === 'chang');
  if (kind === 'admin') {
    administration(g, X, Z, w, d, h, obstacle);
    return;
  }
  function block(x, z, width, depth, margin = 0.235) {
    box(b, x, story / 2, z, width, story, depth, wall);
    obstacle(X + x, Z + z, width + margin * 2, depth + margin * 2, h);
  }
  function upper(x, z, width, depth) {
    box(b, x, (h + story) / 2, z, width, h - story, depth, wall);
    box(b, x, h + 0.046, z, width - 0.081, 0.1, depth - 0.081, kind === 'han' ? 0x99aeb3 : 0x999b92);
  }
  if (library) {
    // Only the shell is built here. The individual floor meshes live in library.js.
  } else if (zk) {
    for (const sign of [-1, 1]) {
      upper(((w + innerW) * sign) / 4, 0, (w - innerW) / 2, d);
      upper(0, ((d + innerD) * sign) / 4, innerW, (d - innerD) / 2);
      if (sign > 0) for (const a of [-1, 1]) block(a * 24.55, 19.5, 7.9, 15, 0.03);
      for (const j of [-1, 1])
        block((sign * (w + innerW)) / 4, (j * (innerD + 8)) / 4, (w - innerW) / 2, (innerD - 8) / 2);
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      const bc = group(b, (Math.sin(a) * innerW) / 2, 0, (Math.cos(a) * innerD) / 2, a + PI);
      const span = j % 2 ? innerD : innerW;
      // Ground-level walls and doors are provided by the rooms on both sides of the courtyard.
      for (let i = 1; i < f; i++) {
        panel(bc, 0, story * (i + 0.5), 0.042, span, story, bays(n, i, Math.floor(span / 4.1)));
        box(bc, 0, story * (i + 0.12), 0.326, span, 0.997, 0.762, trim);
        if (i > 0 && !(j % 2))
          for (let k = 0; k < 10; k++)
            box(
              bc,
              (k - 4.5) * 2.22,
              story * i + 1.049,
              0.399,
              1.91,
              rand(0.25, 0.44),
              0.57,
              pick([0x426d46, 0x507d43, 0x6c8949])
            );
      }
      for (let k = -1; k <= 1; k++)
        box(bc, (k * span) / 3, (h + story) / 2, 0.097, 0.45, h - story, 0.72, trim);
    }
    flat(b, 0, 0.057, 0, w, d, mapped(lobbyFloor, w / 6, d / 6));
    flat(b, 0, 0.061, 0, 23.3, 18.8, mapped(tile('#98735b', '#382e2ba0', 38, 3, 14, true), 4, 3));
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        const h = group(b, 12 * s, 0, 8 * j, (-s * PI) / 2);
        panel(h, 0, 1.64, 0.045, 6.03, 2.39, windows(8));
        box(h, 0, 0.55, 0.19, 6.37, 1.02, 0.38, 0xc6b19c);
      }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const dist = innerW / 2 + 2 + i * 3.47;
        box(b, s * dist, story - 0.09, 0, 0.34, 0.106, 2.7, lights);
      }
      {
        for (let k = 0; k < 14; k++)
          ball(
            b,
            -7 + k * 1.063,
            1.22 + rand(-0.05, 0.14),
            s * 10.916,
            0.638,
            0.33,
            0.553,
            pick([0x406c39, 0x60904b, 0x375532]),
            6
          );
        for (let j = 0; j < 3; j++)
          box(b, 0, 0.175 + j * 0.282, s * (9.3 + j * 0.81), 16, 0.35 + j * 0.538, 0.8, 0xb4a494);
        box(b, 0, 1, s * 11.5, 15, 0.34, 1.29, 0x554635);
        withSeed(s + 1174, () => {
          for (let k = 0; k < 27; k++)
            bush(
              b,
              -7.23 + k * 0.553,
              1.368 + rand(-0.064, 0.111),
              s * (10.807 + rand(-0.142, 0.158)),
              0.58,
              0.46,
              0.541
            );
          for (let k = 0; k < 19; k++)
            bush(b, -7.372 + k * 0.819, 0.757 + rand(-0.026, 0.093), s * 10.011, 0.409, 0.267, 0.329);
        });
        for (let k = 0; k < 3; k++) {
          const z = s * (9.3 + k * 0.81),
            y = 0.35 + k * 0.551;
          box(b, 0, y + 0.016, z, 16.046, 0.06, 0.831, 0xd0c1a8);
          for (let j = -9; j <= 9; j++)
            box(b, j * 0.841, y - 0.15, z - s * 0.404, 0.013, 0.278, 0.016, 0x817466);
        }
        obstacle(X, Z + s * 10.43, 16.3, 3.27, 1.16);
      }
    }
  } else if (hong) {
    upper(0, 0, w, d);
    hongLobby(b, X, Z, w, d, story, block, obstacle);
  } else if (gym) {
    // The playing court and upper gallery share one continuous volume.
  } else if (
    han ||
    kind === 'student' ||
    kind === 'tech' ||
    kind === 'dorm' ||
    kind === 'chang' ||
    (kind === 'qi' && !part)
  ) {
    upper(0, 0, w, d);
  } else if (passage) {
    upper(0, 0, w, d);
    for (const s of [-1, 1]) block((s * (w + 9.6)) / 4 + centre * 0.5, 0, (w - 9.6) / 2 - centre * s, d);
    flat(b, centre, 0.041, 0, 9.6, d + 0.6, mapped(lobbyFloor, 2, 4));
    for (const s of [-1, 1]) box(b, centre, story - 0.124, s * 3.1, 2.44, 0.153, 0.37, lights);
  } else if (info && part === 'long') {
    // Information Building. Main classroom bar with lobby and a central corridor.
    // Open the dogleg to the west lobby. Doorways and collisions now
    // come from the same partitions as their room numbers.
    block(-27.875, 0, 7.75, d, 0.012);
    block(-22.775, 2.242, 2.45, 10.636, 0.012);
    block(-10.4175, -5.318, 15.925, 4.484, 0.012);
    block(20.25, -5.318, 7.5, 4.484, 0.012);
    block(27.875, -6.02, 7.75, 3.08, 0.018);
    block(26.175, 5.26, 4.35, 4.6, 0.018);
    flat(b, 0, 0.046, -0.95, w, d - 2.76, mapped(lobbyFloor, 16, 3));
    for (let i = -4; i < 7; i++) box(b, i * 4.8, story - 0.08, -2.061, 1.41, 0.086, 0.32, lights);
    for (let i = 0; i < 3; i++) box(b, 27.57, story - 0.074, -2.22 + i * 1.78, 2.46, 0.139, 0.356, lights);
    upper(-1.7, 0, w - 3.4, d);
    upper((w - 3.4) / 2, -1.7, 3.4, d - 3.4);
    curvedCorner(b, w, d, f, story);
    // Solid return beside the two glazed ribbons, visible over the administration roof.
    const returnWall = group(b, w / 2 - 3.447, 0, -d / 2, PI);
    box(returnWall, 0, (h + story) / 2 + 2.426, 0.296, 6.887, h - story + 4.852, 0.524, 0xe1e1d2);
    for (let i = 1; i < f; i++) {
      gardenGlass(returnWall, 1.337, i * story + 1.917, 0.579, 2.867, 0.707, 4, 0x878881, 4);
    }
    for (const x of [-3.246, 3.313])
      cyl(returnWall, x, h / 2 + 2.397, 0.628, 0.061, 0.061, h + 4.794, 0xbfbfb7);
    obstacle(X + w * 0.5 - 2.13, Z + d * 0.5 - 2.13, 4.07, 4.07, h);
  } else if (info) {
    upper(0, 0, w, d);
    block(-w / 2 + 3.88, 0, 7.76, d, 0.09);
    block(-5.964, -4.375, 2.473, 12.45, 0.012);
    // Return wing local X is offset by -16.79 from the main corridor.
    block(6.6875, 9.325, 16.555, 2.55, 0.012);
    block(-7.193, 9.325, 0.236, 2.55, 0.012);
    flat(b, 3.88, 0.043, 4.95, w - 7.76, 6.2, mapped(lobbyFloor, 5, 2));
    for (let j = 0; j < 4; j++) box(b, j * 5.43 - 4.3, story - 0.08, 4.95, 1.6, 0.114, 0.473, lights);
  } else {
    block(0, 0, w, d, kind === 'dorm' ? 0.67 : hong ? 0.77 : 0.39);
    upper(0, 0, w, d);
  }
  for (let j = 0; j < 4; j++) {
    if (kind === 'chang' && part === 'link' && j % 2) continue;
    if (info && part === 'return' && j === 0) continue;
    const a = (j * PI) / 2;
    const plane = group(b, Math.sin(a) * w * 0.5, 0, Math.cos(a) * d * 0.5, a);
    const width = j % 2 ? d : w;
    const front = j === door,
      open =
        (passage && j % 2 === +zk && (!library || j === 0)) ||
        (gym && (j === 0 || j === 3)) ||
        ((kind === 'tech' || kind === 'qi' || kind === 'dorm') && front);
    const axis = gym && j === 3 ? gymWestDoor : centre * (j === 2 ? -1 : 1);
    if (gym && j === 3) {
      const entry = group(plane, gymWestDoor, 0, 0.852);
      for (const s of [-1, 1]) {
        box(entry, s * 3.33, 1.721, 0, 0.411, 3.44, 1.63, 0xb3a290);
        for (let i = 2; i < 3; i++) {
          const x = s * (i + 0.5) * 1.033;
          box(entry, x, 1.51, 0.188, 1.032, 3.02, 0.42, 0x555858);
          panel(entry, x, 1.761, 0.424, 0.934, 2.332, litGlass);
          box(entry, x, 1.124, 0.487, 1.051, 0.084, 0.117, 0xb7bcc1);
        }
      }
      box(entry, 0, 3.349, 0.796, 7.512, 0.658, 3.41, 0xe2d9c8);
      panel(entry, 0, 3.355, 2.524, 5.44, 0.546, label('體 育 館　GYMNASIUM', '#465960', '#fff1cd', 10));
      flat(entry, 0, 0.072, 1.12, 6.3, 5.167, mapped(lobbyFloor, 1, 1.32));
      for (const s of [-1, 1]) obstacle(X - w / 2 - 0.72, gymLinkZ + s * 2.933, 1.55, 1.681, 3.6);
    }
    if (kind === 'chang' && part === 'wing' && ((X < 0 && j === 1) || (X > 0 && j === 3))) {
      for (let i = 1; i < f; i++) panel(plane, 0, (i + 0.5) * story, 0.064, width, story, bays(n, i, 11));
      const center = j === 1 ? -3 : 3;
      for (const s of [-1, 1]) {
        const end = (s * width) / 2,
          edge = center + 8.5 * s;
        groundBays(plane, Math.min(edge, end), Math.max(edge, end), kind, story);
      }
      continue;
    }
    if (library) {
      campusTower(plane, width, h, story, j);
      continue;
    }
    if (kind === 'chang' && part === 'wing' && j === 0) {
      changFace(plane, width, h);
      continue;
    }
    if (hong && j === 1) {
      for (let i = 1; i < f; i++) {
        panel(plane, 0, story * (i + 0.5), 0.04, width, story, bays(2, i, 13));
        box(plane, 0, story * i + 0.32, 0.73, width, 0.85, 1.722, 0xbe826b);
        for (let k = -5; k <= 5; k++)
          box(plane, k * 4.269, i * story + 0.331, 1.531, 1.404, 0.99, 0.241, 0xe0c4a7);
      }
      continue;
    }
    if (info && part === 'long' && j === 0) {
      infoFace(group(plane, -1.7), width - 3.4, h, f, false, false);
      infoStreet(group(plane, 1), width * 0.612, h);
      continue;
    }
    if (info) {
      const cut = part === 'long' && (j === 0 || j === 1);
      const extra = part === 'long' && j === 2 ? 29.925 : 0;
      infoFace(
        group(plane, cut ? (j === 0 ? -1.7 : 1.7) : -extra / 2),
        width - (cut ? 3.4 : 0) - extra,
        h,
        f,
        front,
        part === 'return' && j === 1
      );
      continue;
    }
    if ((hong && j === 3) || (zk && (j === 1 || j === 0))) {
      arches(plane, width, h, f, hong, front, open || hong);
      continue;
    }
    if (kind === 'student' && front) {
      studentFace(plane, w, h, story);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++)
          box(
            plane,
            (s * (width + 5.44)) / 4,
            0.071 + 0.071 * i,
            3.24 - i * 0.45,
            (width - 5.44) / 2,
            0.142 + 0.142 * i,
            0.479,
            0xbeb4a7
          );
        obstacle(X + (s * (width + 5.44)) / 4, Z + d / 2 + 2.172, (width - 5.44) / 2, 2.691, 0.945);
      }
      portal(plane, '音 樂 廳', true, width);
      cyl(plane, -w * 0.5 + 1.637, h / 2, 0.444, 2.31, 2.31, h + 0.88, 0xc0a692, 22);
      inscription(plane, '學生活動中心', -w * 0.5 + 1.648, h - 6, 2.79, 1.073);
      continue;
    }
    if (kind === 'dorm' && front) {
      dormitory(group(plane, 0, story), width, h - story, f - 1, part === 'bay');
      groundBays(plane, -width / 2, -2.52, kind, story);
      groundBays(plane, 2.52, width / 2, kind, story);
      portal(plane, name, true, width);
      continue;
    }

    const gap = han || passage ? 9.6 : gym ? (j === 3 ? 4.08 : 6.15) : 5.04;
    const count = Math.max(2, Math.round(width / (han ? 4.69 : 4.18)));
    const pitch = width / count;
    for (let i = 0; i < f; i++) {
      if (i === 0 && ((han && j === 0) || ((kind === 'qi' || kind === 'tech') && front))) {
        groundBays(plane, -width / 2, axis - gap / 2, kind, story);
        groundBays(plane, axis + gap / 2, width / 2, kind, story);
        continue;
      }
      if (i === 0 && open) {
        const half = (width - gap) / 2;
        for (const s of [-1, 1])
          panel(
            plane,
            (s * (half + gap)) / 2 + axis * 0.5,
            story / 2,
            0.041,
            half - s * axis,
            story,
            bays(n, 0, Math.max(1, Math.round((half - s * axis) / pitch)))
          );
      } else panel(plane, 0, story * (i + 0.5), 0.041, width, story, bays(n, i, count));
      if (open && !i) continue;
      box(plane, 0, story * i + 0.19, 0.114, width, 0.41, 0.491, trim);
      if (han || kind === 'chang' || library) {
        const wide = han && j === 0 ? 0.79 : 0.45;
        box(plane, 0, story * i + 0.56, 0.357, width, 0.94, wide, pier);
        box(plane, 0, story * i + 1.065, 0.365, width, 0.112, wide + 0.173, trim);
      }
      if (!gym && i > 0)
        for (let k = 0; k < count; k++)
          if ((i * 3 + k + j) % 5 === 0)
            air(plane, -width / 2 + pitch * (k + 0.257), story * i + 1.29, 0.523);
    }
    for (let k = 0; k <= count; k++) {
      const xx = -width * 0.5 + k * pitch;
      const y0 = open && Math.abs(xx - axis) < 5.5 ? story : 0;
      box(plane, xx, (h + y0) / 2, 0.205, 0.407, h - y0, 0.549, k % 3 === 0 ? trim : pier);
    }

    if (!gym) {
      box(plane, 0, h + 0.391, 0.05, width + 0.341, 0.88, 0.51, wall);
      box(plane, 0, h + 0.891, 0.062, width + 0.541, 0.157, 0.681, trim);
    }
    if (front && kind === 'chang' && part === 'link') {
      // End of the sightline through the gate. Pale posts and paired rows of
      // dark transoms flank a single entrance canopy.
      const brick = mapped(terracotta, 2.9, 0.55);
      for (let i = 1; i < f; i++) {
        const y = story * i;
        for (let k = 0; k < count; k++) {
          const x = pitch * (k + 0.5) - width / 2;
          panel(plane, x, y + 0.557, 0.59, pitch - 0.354, 0.906, brick);
          box(plane, x, y + 2.683, 0.185, pitch - 0.353, 0.073, 0.235, 0x584a40);
          for (let m = -1; m <= 1; m++)
            box(plane, x + m * 0.897, y + 2.096, 0.155, 0.055, 1.913, 0.222, 0x584c43);
        }
      }
      for (let k = 0; k <= count; k++) {
        const x = -width / 2 + k * pitch;
        box(plane, x, (h + story) / 2, 0.579, 0.41, h - story, 0.131, 0xddc8b3);
      }
    }
    if (front) portal(group(plane, axis), name, open, width);
    if (front && (library || kind === 'tech'))
      inscription(plane, name, -width * 0.5 + 2.24, h - 4, 0.888, 1.48);
    if (!open) box(plane, 0, 0.235, 0.215, width, 0.45, 0.502, 0x8d7a6f);
  }
  if (gym) {
    panel(b, 0, 4.35, d / 2 + 0.08, 6.4, 0.72, label('體育館', '#f4efe4', '#1e3d38', 8.8, { spaced: true }));
    for (let i = 0; i <= 11; i++) {
      const roof = cyl(
        b,
        0,
        h - 0.08,
        i === 0 ? 0 : -d / 2 + ((i - 1) * d) / 10,
        1,
        1,
        i === 0 ? d + 0.96 : 0.189,
        i === 0 ? 0x655247 : 0x847064,
        40
      );
      roof.scale.set(w / 2 + (i === 0 ? 0.56 : 0.61), 1, i === 0 ? 3.963 : 4.06);
      roof.rotation.x = PI / 2;
    }
  } else if (court) {
    if (zk) {
      for (const s of [-1, 1]) solar(b, s * 20.35, h, 0, 15.41, 46);
      solar(b, 0, h, -20, 23, 13.5);
    }
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 5.8),
        z = -s * (d / 2 - 6.2);
      box(b, x, h + 1.68, z, 9.66, 3.36, 9.73, pier);
      box(b, x, h + 3.45, z, 9.94, 0.28, 10, trim);
      for (let j = 0; j < 3; j++) cyl(b, x + (j - 1) * 2.77, h + 4.496, z, 1.12, 1.12, 2.04, 0xa5b2b2, 14);
    }
  } else if (hong || kind === 'chang') solar(b, 0, h, 0, w - 1.58, d - 4.29);
  else if (han) {
    for (let k = 0; k < 32; k++) box(b, k * 4.25 - 66, h + 0.167, 0, 0.123, 0.148, d - 0.62, 0xc3d5d6);
  } else {
    const width = Math.min(w * 0.6, 10.7),
      depth = Math.min(d * 0.42, 8.13);
    box(b, 0, h + 1.236, 0, width, 2.472, depth, pier);
    box(b, 0, h + 2.52, 0, width + 0.6, 0.253, depth + 0.5, trim);
    for (const s of [-1, 1]) {
      cyl(b, s * 1.34, h + 3.62, 0, 1.07, 1.08, 1.973, 0x9caaa9, 12);
      cyl(b, s * 1.34, h + 4.607, 0, 0.276, 1.1, 0.192, 0xe1e4dc, 12);
    }
  }
}
export function windowLighting(n) {
  for (const m of windowMats.values()) if (m.emissiveMap) m.emissiveIntensity = [0, 0.24, 0.74][n];
}
