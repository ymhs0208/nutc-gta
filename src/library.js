import { concourse, entranceDoors } from './zhongshang.js';
import { cutStairs } from './stairModels.js';
import { libraryGround } from './groundHalls.js';
import {
  PI,
  T,
  withSeed,
  group,
  box,
  panel,
  flat,
  label,
  mat,
  canvas,
  mapped,
  tile,
  grain,
  pick,
  rand,
  bake,
} from './kit.js';
import { libraryPlan as plan } from './layout.js';
import { lights, litGlass } from './scenery.js';
const floorTile = tile('#dfddd1', '#8c898566', 10, 10, 13);
const ceilingTile = tile('#f7f5ef', '#bdb7b388', 8, 8, 9);
const books = mat(0xffffff, {
  map: canvas(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#2a2326';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      for (let i = 1; i < w - 26;) {
        const width = Math.floor(rand(6, 19)),
          height = Math.floor(rand(33, 57));
        ctx.fillStyle = pick([
          '#92614b',
          '#645c49',
          '#b7c3a5',
          '#3e796a',
          '#a54532',
          '#d9b571',
          '#456781',
          '#f7f1e6',
        ]);
        ctx.fillRect(i, y + 60 - height, width - 1, height);
        ctx.fillStyle = '#f8f1d3';
        ctx.fillRect(i, y + 50, width - 1, 6);
        ctx.fillStyle = '#222e48a8';
        ctx.fillRect(i + 1, y + 65 - height, width - 3, 2);
        i += width;
      }
      ctx.fillStyle = '#bd9673';
      ctx.fillRect(0, y + 59, w, 5);
    }
    grain(ctx, w, h, 17);
  }),
});
const neutral = 0xeddfcd,
  walnut = 0x966647;
const signs = new Map();
function tag(g, x, y, z, w, h, text, bg = '#2e5755', fg = '#fffae7', yaw = 0) {
  const k = text + bg + w + h;
  if (!signs.has(k))
    signs.set(k, label(text, bg, fg, w / h, { width: text.length < 6 ? 256 : 768, scale: 0.63, glow: 0.32 }));
  panel(g, x, y, z, w, h, signs.get(k), yaw);
}
function booth(g, x, z, id) {
  box(g, x, 1.165, z, 1.51, 2.33, 0.16, 0x514443);
  box(g, x, 1.14, z + 0.084, 1.396, 2.27, 0.058, walnut);
  panel(g, x, 1.63, z + 0.135, 0.763, 0.61, litGlass);
  box(g, x + 0.485, 1.07, z + 0.137, 0.18, 0.06, 0.11, 0xd0c6af);
  tag(g, x, 2.672, z + 0.096, 1.43, 0.42, id);
}
function readingTable(b, x, z) {
  box(b, x, 0.805, z, 3.41, 0.087, 1.178, 0xb98759);
  box(b, x, 0.975, z, 3.4, 0.34, 0.066, 0xd4c7ae);
  for (const s of [-1, 1]) {
    box(b, x + s * 1.53, 0.431, z, 0.082, 0.765, 1.03, 0x755342);
    for (const n of [-1, 1]) {
      box(b, x + n * 0.78, 0.49, z + s * 0.876, 0.56, 0.105, 0.523, 0x3f6467);
      box(b, x + n * 0.78, 0.746, z + s * 1.093, 0.56, 0.64, 0.092, 0x43665f);
      box(b, x + n * 0.78, 0.275, z + s * 0.876, 0.089, 0.481, 0.124, 0x535458);
    }
  }
}
function stacks(b, x, z) {
  box(b, x, 1.05, z, 3.17, 2.08, 0.811, walnut);
  for (const s of [-1, 1]) panel(b, x, 1.07, z + 0.412 * s, 3.04, 1.96, books, s === 1 ? 0 : PI);
}

function libraryLift(g, block, i) {
  const x = i === 1 ? 2 : 0;
  box(g, x, 1.93, 12.36, 5.86, 3.86, 1.71, 0xcbba9e);
  block(x, 12.36, 5.91, 1.96);
  const face = group(g, x, 0, 13.22);
  for (const a of [-1.32, 1.32]) {
    box(face, a, 1.32, 0.012, 2.21, 2.641, 0.128, 0x4d4948);
    for (const k of [-1, 1]) box(face, a + k * 0.486, 1.25, 0.092, 0.955, 2.5, 0.083, 0xb9b9b3);
    tag(face, a, 2.85, 0.103, 0.601, 0.249, i + ' F', '#253634', '#f8bc69');
  }
  box(face, 0, 1.27, 0.095, 0.204, 0.413, 0.081, 0x444344);
  box(face, 0, 1.326, 0.154, 0.061, 0.068, 0.052, lights);
  tag(face, 0, 3.324, 0.06, 5.64, 0.44, '圖書館專用　 1・10・11・12 F', '#294b4b');
}
function computer(g, x, z) {
  box(g, x, 1.079, z, 0.075, 0.5, 0.11, 0x423d3c);
  box(g, x, 1.34, z, 0.865, 0.52, 0.11, 0x383b3f);
  panel(g, x, 1.34, z + 0.067, 0.785, 0.44, litGlass);
  box(g, x, 0.888, z + 0.35, 0.671, 0.055, 0.249, 0x595452);
}
// Low double-sided periodical displays, visible through the entrance. Keep
// the central approach to the dedicated lift free, including the return trip.
function magazines(g, block, x, z, heading) {
  const rack = group(g, x, 0, z, -PI / 2);
  box(rack, 0, 0.702, 0, 3.031, 1.291, 0.603, 0xae784b);
  box(rack, 0, 1.375, 0, 3.204, 0.079, 0.926, 0xe4bc86);
  box(rack, 0, 0.148, 0, 2.92, 0.169, 0.793, 0x594639);
  const covers = [0xe4b963, 0xa3bcab, 0xb03930, 0x4b6882, 0xb7b9bc, 0xd6d0ab];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const shelf = group(rack, 0, 0.439 + k * 0.346, 0.339 * s, s === 1 ? 0 : PI);
      for (let j = -5; j <= 5; j++) {
        const u = j * 0.261,
          v = (j + 5 + 3 * k + (s + 1)) % 6;
        box(shelf, u, 0, 0.022, 0.237, 0.303, 0.031, covers[v]).rotation.x = -0.183;
        box(shelf, u, 0.098, 0.026, 0.168, 0.028, 0.026, v % 2 ? 0xf8ebd6 : 0x4c463d);
        box(shelf, u, -0.022, 0.049, 0.149, 0.105, 0.018, covers[(v + k + 1) % 6]).rotation.x = -0.183;
      }
      box(shelf, 0, -0.15, 0.046, 3.094, 0.049, 0.184, 0xe2b683);
    }
    box(rack, s * 1.516, 0.799, 0, 0.079, 1.149, 0.859, 0xc19a6b);
  }
  box(rack, 0, 1.537, 0, 1.492, 0.308, 0.072, walnut);
  tag(rack, 0, 1.537, 0.039, 1.448, 0.27, heading, '#53483b');
  block(x, z, 1.014, 3.228, 1.694);
}
function libraryEntry(g, block, b) {
  // Translucent glazing behind the white grilles. The orange 圖書館 LIBRARY
  // header and glass doors are the collectible Clue_B portal.
  for (const side of [-1, 1]) {
    box(b, side * 2.735, 0.138, 0.451, 2.429, 0.154, 0.118, 0x6a6e69);
  }
  // Leave the collectible orange 圖書館 LIBRARY header unobstructed.
  const panelFloor = withSeed(143, () =>
    canvas(512, 512, (c, w, h) => {
      c.fillStyle = '#f3eddf';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 5; i++) {
          c.fillStyle = (j + 2 * i) % 3 === 0 ? '#e5dfd1' : '#f0eee1';
          c.fillRect(i * 102.4, j * 102.4, 102, 102);
          c.strokeStyle = '#99978b88';
          c.lineWidth = 1.7;
          c.strokeRect(i * 102.4, j * 102.4, 102.4, 102.4);
        }
      c.shadowBlur = 16;
      c.fillStyle = '#ffffffa0';
      c.shadowColor = '#ffffff';
      for (let i = 0; i < 3; i++) c.fillRect(163, 219 + i * 26, 185, 16);
      grain(c, w, h, 12);
    })
  );
  const reflection = mapped(panelFloor, 9, 11);
  reflection.emissive.setHex(0x3b3427);
  reflection.emissiveMap = reflection.map;
  flat(g, 8.691, 0.068, 10.603, 26.6, 34.188, reflection);
  // The 2013 Commons entrance photo shows darker polished stone. Later official
  // photos are lighter; the entrance floor follows the Commons reference used for comparison.
  const lobbyStone = mapped(
    canvas(512, 512, (c, w, h) => {
      // 2013 Commons entrance photo: darker polished grey-brown stone with visible joints.
      c.fillStyle = '#6f6a64';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#58534e';
      c.lineWidth = 2;
      for (let i = 0; i <= 8; i++) {
        c.beginPath();
        c.moveTo(i * 64, 0);
        c.lineTo(i * 64, h);
        c.stroke();
        c.beginPath();
        c.moveTo(0, i * 64);
        c.lineTo(w, i * 64);
        c.stroke();
      }
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          c.fillStyle = (i + j) % 2 ? '#7a756e' : '#66615b';
          c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        }
      grain(c, w, h, 8);
    }),
    1.2,
    1.2
  );
  lobbyStone.roughness = 0.28;
  lobbyStone.metalness = 0.04;
  flat(g, 1.6, 0.078, 17.6, 16.8, 14.6, lobbyStone);
  flat(g, -2.4, 0.080, 17.6, 9.4, 12.2, lobbyStone);
  const light = new T.MeshBasicMaterial({ color: 0xfffef9 });
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 10; j++) {
      const x = -3.085 + i * 3.24,
        z = -4.415 + j * 3.249;
      if (z > 21 && x > 11) continue;
      box(g, x, 3.812, z, 1.487, 0.063, 0.523, 0x918c80);
      for (const gap of [-0.169, 0, 0.169]) box(g, x, 3.765, z + gap, 1.416, 0.043, 0.131, light);
      if ((i + 2 * j) % 5 === 1) box(g, x + 1.214, 3.826, z, 0.596, 0.04, 0.594, 0xbdb9b1);
    }
  magazines(g, block, 8.115, 13.145, '新 書 展 示');
  magazines(g, block, 11.153, 13.145, '現 期 期 刊');
  magazines(g, block, 15.324, 17.739, '期 刊 選 讀');
  for (const x of [6.189, 14.641]) {
    box(g, x, 1.954, 9.843, 0.722, 3.809, 0.722, 0xd8d4c9);
    box(g, x, 0.184, 9.843, 0.747, 0.25, 0.747, 0x826e58);
    block(x, 9.843, 0.744, 0.744);
  }
  for (let j = 0; j < 4; j++) {
    const z = 12.493 + j * 3.057;
    box(g, 21.667, 1.122, z, 0.688, 2.136, 2.961, walnut);
    panel(g, 21.31, 1.11, z, 2.842, 1.99, books, -PI / 2);
    block(21.667, z, 0.698, 2.971, 2.184);
  }
  // Directional signs hang above the two service points, not in the walking path.
  for (const [x, z, name] of [
    [3.327, 21.492, '借 還 書 櫃 檯'],
    [9.512, 16.397, '← 期刊區　　資訊檢索 ↑'],
  ]) {
    const counter = z > 20;
    const f = group(g, x, 0, z, counter ? PI : -PI / 2);
    box(f, 0, 2.961, 0, 3.391, 0.496, 0.116, 0x503e31);
    tag(f, 0, 2.966, 0.068, 3.344, 0.446, name, counter ? '#94512a' : '#3f6360');
    for (const s of [-1, 1]) box(f, s * 1.06, 3.527, 0, 0.021, 0.698, 0.021, 0x514c47);
  }
  for (const x of [-1.816, 1.853, 6.212]) {
    for (let j = 0; j < 5; j++)
      box(
        g,
        x,
        1.231 + 0.059 * j,
        22.46,
        0.408,
        0.056,
        0.287,
        [0x607d83, 0xd9c7a8, 0xb07a64][j % 3],
        j * 0.091
      );
    box(g, x + 1.14, 1.464, 22.429, 0.361, 0.493, 0.067, 0x574740);
    tag(g, x + 1.14, 1.495, 22.387, 0.324, 0.349, ' i ', '#ede8dc', '#70422d', PI);
  }
}

function groundFloor(g, block, solid) {
  libraryGround({ g, block, sign: tag, story: 3.98 });
  // Full-length public passage. The entrance to the reading rooms is on its east side.
  for (const s of [-1, 1]) {
    solid(s * 22.27, 0, 0.46, 56);
    solid(-17.84, s * 27.83, 9.32, 0.33);
    solid(8.78, s * 27.83, 27.44, 0.33);
  }
  concourse(g, block, tag);
  // 2013 Commons entrance photo: dark polished stone continues in front of the doors.
  const entranceStone = mapped(
    canvas(512, 512, (c, w, h) => {
      c.fillStyle = '#6a6560';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#534e49';
      c.lineWidth = 2;
      for (let i = 0; i <= 8; i++) {
        c.beginPath();
        c.moveTo(i * 64, 0);
        c.lineTo(i * 64, h);
        c.stroke();
        c.beginPath();
        c.moveTo(0, i * 64);
        c.lineTo(w, i * 64);
        c.stroke();
      }
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          c.fillStyle = (i + j) % 2 ? '#746f68' : '#615c56';
          c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        }
      grain(c, w, h, 8);
    }),
    1.2,
    1.2
  );
  entranceStone.roughness = 0.22;
  entranceStone.metalness = 0.06;
  flat(g, -8.35, 0.074, 17.6, 11.4, 13.6, entranceStone);
  solid(-4.81, -6.68, 0.304, 42.64);
  solid(-4.81, 24.28, 0.304, 7.44);
  const b = group(g, -4.813, 0, 17.6, -PI / 2);
  libraryEntry(g, block, b);
  // The collectible Clue_B portal replaces the glass doors and orange header.
  // Keep the turnstiles, side walls and collision so the lobby still works.
  for (const s of [-1, 1]) {
    box(b, s * 1.79, 1.167, 0.459, 0.636, 0.079, 0.101, 0x383534);
    // Local +Z faces the concourse. The 2013 photo shows the cabinets behind the glass.
    box(b, s * 1.15, 0.52, -1.22, 0.42, 1.04, 0.72, 0x4a4744);
    box(b, s * 1.15, 1.08, -1.22, 0.46, 0.06, 0.76, 0xc5c2ba);
    for (const arm of [-1, 0, 1])
      box(b, s * 1.15, 0.92, -1.22 + arm * 0.16, 0.62, 0.035, 0.035, 0xb7b4ac);
    block(-4.814, 17.6 + s * 1.744, 0.604, 0.666);
    box(b, 4.563 * s, 1.912, 0.293, 1.03, 3.818, 0.683, 0x8e8a84);
    for (const y of [0.281, 2.662]) box(b, 4.563 * s, y, 0.647, 1.036, 0.137, 0.059, 0x5d5146);
    block(-4.83, 17.6 + 3.001 * s, 0.46, 1.881);
    block(-3.499, 17.6 + s * 1.325, 0.999, 0.124, 1.05);
  }
  tag(b, 0, 3.39, -0.045, 4.47, 0.51, '出 口　EXIT', '#355b59', '#ffffff', PI);
  tag(g, -5.067, 2.43, 5, 4.052, 0.644, '展示區　 EXHIBITION', '#7a523d', '#fcf5e7', -PI / 2);
  libraryLift(g, block, 1);
  solid(8.744, -21.68, 26.37, 12.64);
  solid(8.744, -10.83, 26.37, 9.062, 0xd9c09b);
  booth(g, 8.79, -6.259, '校史室');
  for (const x of [1, 4.9, 12.64, 16.54, 20]) {
    panel(g, x, 1.875, -6.24, 2.894, 1.38, litGlass);
    box(g, x, 1.871, -6.17, 0.079, 1.392, 0.086, 0xd2c3ac);
  }
  for (const x of [-1.46, 4.08, 9.64]) {
    for (const z of [-2.98, 2.82]) {
      readingTable(g, x, z);
      block(x, z, 3.47, 2.39, 1.31);
    }
    stacks(g, x, 8.32);
    block(x, 8.32, 3.21, 0.908, 2.154);
    tag(g, x, 2.244, 8.626, 2.832, 0.333, x < 0 ? '閱報區' : x < 9 ? '新書展示區' : '現期期刊區');
    box(g, x, 2.214, 8.32, 3.17, 0.399, 0.577, walnut);
  }
  for (const z of [1.3, 6.13, 10.96]) {
    readingTable(g, 17.456, z);
    block(17.456, z, 3.51, 2.4, 1.382);
    for (const x of [16.68, 18.23]) computer(g, x, z + 0.11);
  }
  tag(g, 21.986, 2.58, 5.688, 5.4, 0.7, '資訊檢索區', '#436768', '#fff6e4', -PI / 2);
  solid(16.72, 24.917, 10.341, 6.124);
  booth(group(g, 16.66, 0, 21.826, PI), 0, 0, '閱覽典藏組');
  box(g, 3.591, 0.572, 22.967, 12.5, 1.144, 1.745, walnut);
  box(g, 3.591, 1.138, 22.967, 12.696, 0.135, 1.858, 0xe8ccb0);
  block(3.591, 22.967, 12.7, 1.881, 1.25);
  for (const x of [-0.92, 3.48, 7.66]) computer(group(g, x, 0.325, 22.866), 0, 0);
  tag(g, 2.71, 0.63, 22.046, 5.381, 0.55, '借還書櫃檯　 Circulation', '#935633', '#fff4dc', PI);
  tag(g, 3.45, 2.628, 27.611, 8.63, 0.9, '國立臺中科技大學圖書館', '#735442', '#fff5e1', PI);
}
function upperLibrary(g, i, block, solid) {
  libraryLift(g, block, i);
  const section = (x, z, name, color, yaw = 0, w = 3.68) => {
    const b = group(g, x, 0, z, yaw);
    box(b, 0, 3.077, 0, w, 0.58, 0.1, 0x443b36);
    for (const a of [-1, 1]) {
      box(b, a * w * 0.407, 3.597, 0, 0.021, 0.596, 0.022, 0x52524e);
      tag(b, 0, 3.076, a * 0.059, w - 0.02, 0.572, name, color, '#fff5dc', a === 1 ? 0 : PI);
    }
  };
  const shelf = (x, z) => {
    stacks(g, x, z);
    block(x, z, 3.19, 0.871, 2.13);
  };
  function room(x, z, w, d, id, face = 0) {
    solid(x, z, w, d, 0xddcdb7);
    booth(group(g, x, 0, z + ((face === 0 ? 1 : -1) * d) / 2, face), 0, 0, id);
  }
  for (const a of [-1, 1]) {
    solid(a * 22.16, 0, 0.69, 56);
    solid(0, 27.73 * a, 44.3, 0.54);
    for (let j = -3; j <= 3; j++) {
      const win = group(g, a * 21.78, 0, j * 4.121, (-a * PI) / 2);
      panel(win, 0, 2.02, 0.088, 3.22, 1.91, litGlass);
      for (const x of [-0.77, 0, 0.77]) box(win, x, 2.03, 0.14, 0.086, 2.03, 0.071, 0x666969);
      box(win, 0, 1.036, 0.058, 3.46, 0.134, 0.373, 0xbda486);
      box(g, a * 17.398, 3.78, j * 4.121, 2.258, 0.12, 0.434, lights);
    }
    for (const z of [-22.33, 22.33])
      for (const x of [3.56, 10.6, 17]) box(g, x * a, 3.788, z, 2.39, 0.122, 0.51, lights);
    solid(17.51 * a, -22.92, 8.54, 9.1);
    if (i === 12 && a === -1) {
      for (let j = -2; j <= 2; j++) {
        const z = j * 4.588;
        const pod = group(g, -17.006, 0, z, -PI / 2);
        readingTable(pod, 0, 0);
        for (const x of [-0.78, 0.78]) computer(pod, x, 0.26);
        block(-17.006, z, 2.41, 3.51, 1.48);
      }
      section(-16.87, 13.34, '視聽欣賞區', '#963d49');
      room(-18, 21.61, 7.67, 11.55, '大團體放映室', PI);
    } else {
      for (let j = 0; j < 10; j++) for (const x of [14.82, 18.07]) shelf(a * x, j * 2.913 - 14.56);
      if (i === 12) {
        for (const [k, id] of ['西文過刊區', '日文過刊區', '大學學報區'].entries())
          section(16.49, -6.61 + 10.08 * k, id, ['#4b6494', '#993f7e', '#407262'][k]);
      } else
        section(
          a * 16.49,
          13.494,
          a < 0 && i === 10 ? '西文圖書區' : '中文圖書區',
          a < 0 && i === 10 ? '#557539' : '#22647c'
        );
      room(
        a * 18.39,
        23.134,
        6.837,
        8.61,
        i === 10
          ? a > 0
            ? '團體討論室'
            : '書庫'
          : i === 11
            ? a > 0
              ? '會議室'
              : '電腦主機房'
            : '小團體放映室',
        PI
      );
    }
    for (const x of [1.701, 4.942, 8.183, 11.424])
      for (const z of [-25.907, -22.594, -19.281]) shelf(x * a, z);
    section(
      a * 6.641,
      -17.192,
      i === 12 ? (a > 0 ? '過期報紙區' : '中文過刊區') : i === 10 && a < 0 ? '日文圖書區' : '中文圖書區',
      i === 12 ? '#995577' : a < 0 && i === 10 ? '#99631c' : '#21677e'
    );
    if (i === 10) {
      for (const x of [1.77, 5.01, 8.25, 11.49]) for (const z of [20.1, 23.063, 26.026]) shelf(a * x, z);
      section(a * 7.61, 18.591, '中文圖書區', '#22647c');
      room(a * 4.573, -12.825, 9.142, 2.074, '研究小間', PI);
    }
  }
  if (i === 10) section(0, 17.946, '主題展示區', '#97405b');
  if (i === 11) {
    room(-6.482, 23.03, 8.676, 8.801, '讀者服務組', PI);
    room(4.146, 23.03, 12.477, 8.801, '採編組', PI);
  }
  if (i === 12) {
    room(-10.1, 23.589, 4.43, 7.702, '小團體放映室', PI);
    room(-5.66, 23.589, 4.43, 7.702, '館長室', PI);
    section(1.091, 19.122, '休閒閱讀區', '#985d42');
    for (const a of [-1, 1]) {
      const couch = group(g, 1.3 + a * 2.461, 0, 23.487, (-a * PI) / 2);
      box(couch, 0, 0.306, 0, 3.55, 0.589, 1.103, 0x818265);
      box(couch, 0, 0.762, -0.497, 3.55, 0.903, 0.241, 0x788063);
      block(1.3 + a * 2.461, 23.487, 1.23, 3.561, 1.218);
    }
    box(g, 1.3, 0.346, 23.487, 1.385, 0.118, 2.5, walnut);
    block(1.3, 23.487, 1.385, 2.5, 0.415);
    for (const x of [7.93, 11.19]) for (const z of [20.492, 23.325, 26.158]) shelf(x, z);
    section(9.51, 18.951, '學位論文與教師著作', '#444574', 0, 5.23);
  }
}
// Circulation is built in the same coordinates as the shell, with independent bounds per storey.
export function buildLibrary(root, obstacle) {
  const levels = [null];
  for (const i of [1, 10, 11, 12]) {
    const g = group(root, plan.x, (i - 1) * plan.step, plan.z);
    g.name = '中商大樓 ' + i + 'F ' + plan.floors[i - 1];
    const blocks = [];
    function block(x, z, w, d, h = 3.98) {
      x += plan.x;
      z += plan.z;
      if (i === 1) return obstacle(x, z, w, d, h);
      blocks.push({ x, z, w, d, h, left: x - w / 2, right: x + w / 2, back: z - d / 2, front: z + d / 2 });
    }
    function solid(x, z, w, d, c = neutral) {
      box(g, x, 1.989, z, w, 3.978, d, c);
      block(x, z, w, d);
    }
    function slab(x, z, w, d) {
      flat(g, x, 0.049, z, w, d, mapped(floorTile, w / 6, d / 6));
      box(g, x, 3.936, z, w, 0.136, d, 0xe9e7dc);
      panel(g, x, 3.854, z, w, d, mapped(ceilingTile, w / 5, d / 5)).rotation.x = PI / 2;
    }
    if (i < 4) slab(0, 0, 45, 56);
    else
      for (const s of [-1, 1]) {
        slab(0, 19.75 * s, 45, 16.5);
        slab(15.75 * s, 0, 13.5, 23);
        box(g, 0, 0.56, s * 11.58, 18.55, 1.12, 0.187, 0xd3c0a3);
        box(g, s * 9.08, 0.56, 0, 0.186, 1.12, 23.36, 0xd3c0a3);
        box(g, 0, 1.157, s * 11.58, 18.6, 0.093, 0.27, walnut);
        box(g, s * 9.08, 1.157, 0, 0.27, 0.093, 23.37, walnut);
        for (const j of [-1, 0, 1]) box(g, 8.96 * j, 1.943, s * 11.55, 0.39, 3.9, 0.39, 0xead4b4);
      }
    if (i >= 4) block(0, 0, 18.4, 23.4);
    if (i !== 1)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) {
          box(g, s * 11.91, 3.797, k * 8 - 14.7, 0.53, 0.113, 2.32, lights);
          box(g, k * 5 - 10, 3.797, s * 14.5, 1.99, 0.113, 0.496, lights);
        }
        box(g, s * 8, 3.797, 22, 2.8, 0.113, 0.585, lights);
      }
    if (i === 1) groundFloor(g, block, solid);
    if (i >= 10) upperLibrary(g, i, block, solid);
    cutStairs(g, 'zs', i, block);
    bake(g, false);
    levels[i] = { g, blocks };
    if (i === 1) levels[i].openDoors = entranceDoors(g);
  }
  return levels;
}
