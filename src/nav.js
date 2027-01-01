import { platforms, roadMin, roadMax, extraCrossings } from './transitPlan.js';
import { lanes, laneAt } from './lanes.js';
import { crossings, frontage, medians, yucaiX, yizhongZ, laneSides } from './streetPlan.js';
import {
  libraryPlan,
  passageX,
  gymLinkZ,
  northCourts,
  courtBoundary,
  buildings,
  goals,
  avenues,
  limits,
  circuit,
  roads,
  bounds,
  northAngle,
  courts,
  track,
} from './layout.js';
import { TAU, clamp } from './kit.js';
import { grove, beds, recent } from './grove.js';
const canopy = [...Object.values(grove).flat(), ...recent];

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Buckets belong to immutable floor colliders. Include neighbours out to the largest probe radius.
// This avoids scanning the entire campus at each sample of a walking route.
const indexes = new WeakMap(),
  empty = [];
function nearby(blocks, x, z, r) {
  if (blocks.length < 96 || r > 1.2) return blocks;
  let idx = indexes.get(blocks);
  if (!idx || idx.count !== blocks.length) {
    const cells = new Map();
    for (const b of blocks)
      for (let i = Math.floor((b.left - 1.2) / 8); i <= Math.floor((b.right + 1.2) / 8); i++)
        for (let j = Math.floor((b.back - 1.2) / 8); j <= Math.floor((b.front + 1.2) / 8); j++) {
          const k = i + 1024 * j;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(b);
        }
    idx = { cells, count: blocks.length };
    indexes.set(blocks, idx);
  }
  return idx.cells.get(Math.floor(x / 8) + 1024 * Math.floor(z / 8)) ?? empty;
}
// The camera can cross several 8 m cells. Sample every 2 m or less so that each
// point of the segment, plus its 20 cm margin, fits in a sample's 1.2 m halo.
export function cameraWalls(blocks, x, z, dx, dz, found) {
  if (blocks.length < 96) return blocks;
  const pieces = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 2));
  found.clear();
  let last;
  for (let i = 0; i < pieces; i++) {
    const k = (i + 0.5) / pieces;
    const cell = nearby(blocks, x + k * dx, z + k * dz, 1.2);
    if (cell !== last) for (const b of cell) found.add(b);
    last = cell;
  }
  return found;
}

export function hit(blocks, x, z, r, y = 0) {
  if (x - r < limits[0] || x + r > limits[1] || z - r < limits[2] || z + r > limits[3]) return true;
  if ((x - r < -199 || x + r > 228) && (z - r < -0.5 || z + r > 34.41)) return true;
  // Only the Yucai strip extends beyond the Sanmin row of shops.
  if (z + r > 43.5 && Math.abs(x - yucaiX) + r > (z > 123 ? 11.7 : 5.95)) return true;
  for (const b of nearby(blocks, x, z, r)) {
    if (y > b.h || x + r < b.left || x - r > b.right || z + r < b.back || z - r > b.front) continue;
    if (
      Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w * 0.5), Math.max(0, Math.abs(z - b.z) - b.d * 0.5)) <= r
    )
      return true;
  }
  return false;
}
// Inflated cells keep the navigation line away from the facades and tree beds.
// Free exploration doesn't need to allocate or rasterize the route grid.
export function navigator(blocks, parkedCar) {
  let routes;
  const get = () => (routes ??= buildRoutes(blocks, parkedCar));
  return { path: (a, b) => get().path(a, b), snap: (p) => get().snap(p) };
}
function buildRoutes(blocks, parkedCar) {
  const w = Math.ceil((limits[1] - limits[0]) / 2) + 1,
    h = Math.ceil((limits[3] - limits[2]) / 2) + 1,
    total = w * h,
    grid = new Uint8Array(total);
  const pos = (i) => ({ x: (i % w) * 2 + limits[0], z: Math.floor(i / w) * 2 + limits[2] });
  for (let i = 0; i < total; i++) {
    const p = pos(i);
    grid[i] = +hit(blocks, p.x, p.z, p.x < -40 && p.x > -107 && p.z > -34 && p.z < -5 ? 0.825 : 1.015);
  }
  function closest(p, cells = grid) {
    let win = Infinity,
      idx = 0;
    for (let i = 0; i < total; i++) {
      if (cells[i]) continue;
      const d = (p.x - (i % w) * 2 - limits[0]) ** 2 + (p.z - Math.floor(i / w) * 2 - limits[2]) ** 2;
      if (d < win) {
        idx = i;
        win = d;
      }
    }
    return idx;
  }
  const scratch = new Uint8Array(total),
    queue = new Int32Array(total),
    prev = new Int32Array(total);
  const steps = [-w, 1, -1, w, -w - 1, -w + 1, w - 1, w + 1];
  function path(start, end) {
    if (!end) return [];
    // Cover only nearby cells for a parked vehicle. Checking the same
    // rectangle in the line-of-sight pass prevents shortcuts through the car.
    const car = parkedCar?.(),
      cells = car ? scratch : grid;
    if (car) scratch.set(grid);
    const c = car && Math.cos(car.yaw),
      s = car && Math.sin(car.yaw);
    function nearCar(x, z) {
      if (!car) return false;
      const dx = x - car.x,
        dz = z - car.z;
      return Math.abs(dx * c - dz * s) < 1.88 && Math.abs(dx * s + dz * c) < 3.08;
    }
    if (car) {
      const col = Math.round((car.x - limits[0]) / 2),
        row = Math.round((car.z - limits[2]) / 2);
      for (let i = Math.max(0, col - 2); i <= Math.min(w - 1, col + 2); i++)
        for (let j = Math.max(0, row - 2); j <= Math.min(h - 1, row + 2); j++) {
          const q = pos(i + j * w);
          if (nearCar(q.x, q.z)) cells[i + j * w] = 1;
        }
    }
    const a = closest(start, cells),
      b = closest(end, cells);
    prev.fill(-1);
    let head = 0,
      tail = 1;
    queue[0] = a;
    prev[a] = a;
    while (head < tail) {
      const i = queue[head++];
      if (i === b) break;
      for (const off of steps) {
        const j = i + off;
        if (prev[j] !== -1 || cells[j] || Math.abs((j % w) - (i % w)) > 1) continue;
        if (
          Math.abs(off) !== w &&
          Math.abs(off) !== 1 &&
          (cells[i + Math.sign(off) * w] || cells[j - Math.sign(off) * w])
        )
          continue;
        prev[j] = i;
        queue[tail++] = j;
      }
    }
    if (prev[b] === -1) return [start, end];
    const raw = [end];
    for (let i = b; i !== a; i = prev[i]) raw.push(pos(i));
    raw.push({ ...start });
    raw.reverse();
    const clean = [raw[0]];
    for (let i = 0; i < raw.length - 1;) {
      let j = raw.length - 1;
      for (; j > i + 1; j--) {
        const dx = raw[j].x - raw[i].x,
          dz = raw[j].z - raw[i].z,
          n = Math.ceil(Math.hypot(dx, dz));
        let ok = true;
        for (let k = 1; k < n; k++)
          if (
            nearCar(raw[i].x + (k * dx) / n, raw[i].z + (k * dz) / n) ||
            hit(blocks, raw[i].x + (k * dx) / n, raw[i].z + (k * dz) / n, 0.83)
          ) {
            ok = false;
            break;
          }
        if (ok) break;
      }
      clean.push(raw[j]);
      i = j;
    }
    return clean;
  }
  return { path, snap: (p) => pos(closest(p)) };
}
export function locationAt(p) {
  if(p.x>3&&p.x<11.24&&p.z>34.63&&p.z<43.25)return ['新育才門市','CONVENIENCE STORE'];
  for (const { x, z, name } of platforms)
    if (Math.abs(x - p.x) < 8 && Math.abs(z - p.z) < 2.65) return [name + '站', 'BUS STOP'];
  if (p.deck) return ['三民路人行天橋', 'FOOTBRIDGE'];
  if (p.x > 196 && p.z > 0) return ['中友百貨街區', 'CHUNGYO'];
  if (p.x < -475) return ['臺中公園周邊', 'TAICHUNG PARK'];
  if (p.z >= 122.5) return ['育才街・一中街口', 'YIZHONG ST.'];
  if (p.z > 97 && p.z < 104) return ['育才街 6 巷口', 'YUCAI LN. 6'];
  if (p.z > 43.5) return ['育才街', 'YUCAI ST.'];
  if (p.z > 27 && p.x > -16.13 && p.x < -4.18) return ['育才街口', 'YUCAI STREET'];
  if (p.z > 27) return ['三民路騎樓', 'SANMIN ARCADE'];
  if (p.z > 3 && p.z < 7.6 && p.x > -82 && p.x < -60) return ['國立臺中科技大學站', 'BUS STOP'];
  if (Math.abs(p.x) < 25 && p.z > -5) return ['三民路正門', 'SANMIN GATE'];
  if (p.z >= 3) return ['三民路三段', 'SANMIN ROAD'];
  if (p.x >= 181 && p.x <= 193) return ['錦平街', 'JINPING STREET'];
  if (p.z < -250) return ['中華路二段', 'ZHONGHUA ROAD'];
  if (p.x < -182) return ['太平路', 'TAIPING ROAD'];
  if (Math.abs(p.x + 56.575) < 15.14 && Math.abs(p.z + 23.7) < 9.53) return ['行政大樓 1F', 'ADMINISTRATION'];
  if (p.x < -42 && p.x > -105.5 && p.z > -13.43 && p.z < 1.73) return ['資訊館 1F', 'INFORMATION BUILDING'];
  const lane = laneAt(p.x, p.z);
  if (lane) return [lane.name, lane.kind === 'asphalt' ? 'CAMPUS DRIVE' : 'CAMPUS WALK'];
  if (p.x > 48 && p.x < 147 && p.z > -128 && p.z < -65) return ['田徑場與網球場', 'ATHLETIC FIELD'];
  if (p.x > -40 && p.x < 34 && p.z > -83) return ['花園廣場', 'SQUARE GARDEN'];
  if (p.x > -39 && p.x < 6.6 && p.z > courtBoundary.z && p.z < -149)
    return p.x < -17.9 ? ['排球場', 'VOLLEYBALL'] : ['籃球場', 'BASKETBALL'];
  let best = Infinity,
    chosen;
  for (const [name, x, z, w, d] of buildings) {
    const dist = Math.hypot(Math.max(0, Math.abs(p.x - x) - w / 2), Math.max(0, Math.abs(p.z - z) - d / 2));
    if (dist < best) {
      chosen = name;
      best = dist;
    }
  }
  return [chosen, 'SANMIN CAMPUS'];
}
export function maps(mini, big) {
  let frame = bounds;
  const full = { x: (roadMin + roadMax) / 2, z: -65, w: roadMax - roadMin + 24, d: 434 };
  function draw(canvas, s, large) {
    const c = canvas.getContext('2d'),
      W = canvas.width,
      H = canvas.height;
    const { p, car, driving, camYaw, goal, custom, index, path, race } = s;
    const indoor = !large && s.level !== 1;
    if (large) frame = [p, goal].some((q) => q && (q.x < -196 || q.x > 195)) ? full : bounds;
    const mid = large ? frame : p,
      scale = large ? Math.min(W / (frame.w + 4), H / (frame.d + 8)) : W / (indoor ? 47 : driving ? 114 : 78),
      angle = large ? 0 : camYaw;
    const screen = ({ x, z }) => {
      const a = x - mid.x,
        b = z - mid.z;
      return [
        W / 2 + (a * Math.cos(angle) - b * Math.sin(angle)) * scale,
        H / 2 + (b * Math.cos(angle) + a * Math.sin(angle)) * scale,
      ];
    };
    const rect = (x, z, w, d, color) => {
      c.fillStyle = color;
      c.fillRect(x - w / 2, z - d / 2, w, d);
    };
    function disk(x, y, r, col, border) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (border) {
        c.lineWidth = large ? 3 : 4;
        c.strokeStyle = border;
        c.stroke();
      }
    }
    function text(t, x, y, size, col = '#f0f5fc') {
      c.font = '700 ' + size + 'px Arial,"PingFang TC","Microsoft JhengHei",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.strokeStyle = '#0d1b2edb';
      c.lineWidth = 4;
      c.strokeText(t, x, y);
      c.fillStyle = col;
      c.fillText(t, x, y);
    }
    c.save();
    c.clearRect(0, 0, W, H);
    c.translate(W / 2, H / 2);
    c.rotate(angle);
    c.scale(scale, scale);
    c.translate(-mid.x, -mid.z);
    rect(0, -80, 2050, 1510, '#192738');
    rect(31, -125, 298, 252, '#374856');
    rect(-1, -45, 69, 80, '#456650');
    rect(-62, -161, 54, 150, '#344352');
    for (const [x, z, w, d] of avenues) rect(x, z, w, d, '#879297');
    c.save();
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    for (const { kind, pts, width } of lanes) {
      c.beginPath();
      for (const [i, [x, z]] of pts.entries())
        if (!i) c.moveTo(x, z);
        else c.lineTo(x, z);
      c.lineWidth = width;
      c.strokeStyle = ['paver', 'brick', 'existing'].includes(kind)
        ? '#b8b39f'
        : kind === 'asphalt'
          ? '#879297'
          : '#c79776';
      c.stroke();
    }
    c.restore();
    for (let i = -201; i < 235; i += 20) {
      rect(i, -284, 18.4, 17, '#36475b');
      rect(i, 73, 18, 12, '#2d3d50');
    }
    rect(0, 31, 414, 6.37, '#a89a82');
    rect(yucaiX, 78.25, 11.95, 102.5, '#879297');
    rect(yucaiX, yizhongZ, 73, 13.18, '#879297');
    for (const [s, a, b] of laneSides) rect(yucaiX + s * 11.48, (a + b) / 2, 12, b - a - 0.13, '#36475b');
    for (let z = 36; z < 120; z += 6) rect(yucaiX, z, 0.218, 3, '#f9ce58');
    for (let j = -3; j <= 3; j++) rect(yucaiX + j * 1.39, 121.3, 0.651, 2.94, '#f1f0e7');
    for (const x of crossings.slice(1, 3)) rect(x, 17, 4.13, 20.42, '#3a947c');
    for (const [a, b] of frontage) rect((a + b) / 2, 42, b - a - 0.28, 15, '#36475b');
    for (const [a, b] of medians) rect((a + b) / 2, 17, b - a, 0.85, '#4d5b5c');
    for (const x of crossings) for (let i = 0; i < 9; i++) rect(x, 7.8 + i * 2.262, 4.19, 1.084, '#cfcfc2');
    for (const [a, b] of [
      [roadMin, -197],
      [196, roadMax],
    ]) {
      rect((a + b) / 2, 17, b - a, 32, '#a89a82');
      rect((a + b) / 2, 17, b - a, 21, '#879297');
      rect((a + b) / 2, 17, b - a, 0.85, '#475665');
    }
    rect(264, -13, 134, 29, '#634751');
    rect(-569, 48, 183, 31, '#466f50');
    rect(-107.6, 17, 2.41, 26.5, '#3167a4');
    for (const x of extraCrossings) rect(x, 17, 4.19, 20.41, '#d3e9da');
    for (const { x, z } of platforms) rect(x, z, 6.4, 2.016, '#197974');
    for (const z of [-27.5, -61.5, -72]) rect(-2, z, 77, 5, '#aaa398');
    for (const x of [-32, 0, 32]) rect(x, -47, 8.3, 94, '#969b93');
    for (const s of [-1, 1]) {
      rect(s * 14.2, -45.8, 21, 16, '#b3ae9f');
      for (const x of [6.6, 21.8]) for (const z of [-39.54, -52.06]) disk(s * x, z, 2.15, '#617459');
    }
    // Match the approach on foot, including the clear crossing in front of the arcade.
    if (!indoor && (large || (Math.abs(p.x) < 105 && Math.abs(p.z + 42) < 102))) {
      for (const s of [-1, 1]) {
        rect(s * 15.1, -19.45, 21.3, 8.78, '#607f58');
        rect(s * 15.1, -34.24, 20, 7.79, '#607f58');
        rect(s * 17, -66.78, 24, 5.38, '#607f58');
      }
      for (const [x, d, h] of canopy) {
        if (h >= 3.2) disk(x, -d, Math.min(2.19, 0.273 * h), '#375d49');
      }
      for (const [x, d, w, h] of beds.泰國仙丹花) rect(x, -d, w, h, '#cd8452');
      for (const [x, d, w, h] of beds.杜鵑) rect(x, -d, w, h, '#a17470');
    }
    rect(-1.3, -12.2, 54.34, 5.52, '#aaa998');
    rect(0, -19.975, 8.68, 10.03, '#ae755f');
    disk(0, -19.93, 3.455, '#6a6358');
    rect(0, -33.46, 3.03, 1.15, '#4164bf');
    for (let j = 0; j < 8; j++) rect(0.847 - j * 0.268, -36.81 - j * 0.799, 0.72, 0.82, '#426578');
    disk(14.2, -45.8, 0.85, '#91c8cb');
    for (const [n, x, z, w, d] of buildings) {
      rect(x, z, w + 0.9, d + 0.9, '#acbbc4');
      rect(x, z, w, d, '#40556a');
      if (n === '中商大樓' || n === '中科大樓') rect(x, z, w * 0.39, d * 0.37, '#222f3b');
    }
    for (const [x, z, w, d] of [
      [-56.57, -23.7, 31, 2.65],
      [-68, -7.92, 52, 2.04],
      [-86.45, -19.12, 22, 6.2],
      [-71.5, -72, 58, 7.8],
      [43.34, -28, 10.23, 41.57],
      [50.1, gymLinkZ, 6.21, 3.48],
      [passageX, -153, 9.6, 12.5],
      [-1, -109, 9, 18],
      [58.44, -215.5, 5.9, 56],
    ])
      rect(x, z, w, d, '#829a9e');
    if (indoor || (!large && Math.abs(p.x - libraryPlan.x) < 23 && Math.abs(p.z - libraryPlan.z) < 29)) {
      rect(libraryPlan.x, libraryPlan.z, 45, 56, '#77959c');
      for (const item of s.levelWalls)
        if (Math.abs(item.x - libraryPlan.x) < 22.51 && Math.abs(item.z - libraryPlan.z) < 28.02)
          rect(item.x, item.z, item.w, item.d, '#293f56');
      const lifts =
        s.level === 1
          ? [
              [-14.2, 22],
              [-14.2, -22],
              [2, 15.67],
            ]
          : s.level >= 10
            ? [[0, 15.67]]
            : [
                [-14.2, 22],
                [14.2, 22],
              ];
      for (const [x, z] of lifts)
        rect(
          libraryPlan.x + x,
          libraryPlan.z + z,
          z === 15.67 ? 5.2 : 3.09,
          z === 15.67 ? 3.5 : 6.88,
          '#ffcc4a'
        );
    }
    for (const a of [-1, 1]) rect(14 * a, 0, 7, 2.66, '#b7b39e');
    rect(97.5, -96, 94, 55, '#537a89');
    function oval(x, z, l, r, col) {
      c.beginPath();
      c.roundRect(x - l / 2 - r, z - r, l + r * 2, r * 2, r);
      c.fillStyle = col;
      c.fill();
    }
    const fence = courtBoundary;
    rect((fence.left + fence.right) / 2, fence.z, fence.right - fence.left, 0.69, '#253942');
    rect(fence.right, (fence.z - 249) / 2, 0.69, 249 + fence.z, '#253942');
    rect(43.7, -48.11, 5.15, 1.462, '#ffcc4a');
    oval(track.x, track.z, track.straight, track.r, '#af6155');
    for (const xx of courts) rect(xx, track.z, 11, 24, '#53918b');
    for (const { x, z, w, d, basket } of northCourts) {
      rect(x, z, w, d, basket ? '#849776' : '#559876');
      rect(x, z, 0.217, d, '#ede1ce');
    }
    for (const x of [76, 129]) rect(x, -137.6, 24, 13, '#4c8197');
    if (race && large) {
      c.beginPath();
      c.moveTo(0, roads.raceFront);
      for (const pt of circuit) {
        if (pt.corner) c.lineTo(pt.corner.x, pt.corner.z);
        c.lineTo(pt.x, pt.z);
      }
      c.strokeStyle = '#d5e2e4aa';
      c.setLineDash([2, 2]);
      c.lineWidth = 1.5;
      c.stroke();
      c.setLineDash([]);
    }
    if (!large && s.floorPlan && s.floorPlan.b.id !== 'zs') {
      const { b, rooms, point } = s.floorPlan;
      const { x, z, w, d } = b;
      if (indoor) rect(x, z, 345, 345, '#192738');
      rect(x, z, w, d, '#899d9c');
      if (b.id === 'hong' && s.level === 1) {
        rect(43.7, -48.11, 5.13, 1.46, '#ffcc4a');
        rect(50.1, gymLinkZ, 6.21, 3.48, '#bdd9c5');
      }
      if (b.id === 'info') rect(x - 16.78, z - 18.16, 29.94, 21.2, '#899d9c');
      for (const r of rooms)
        rect(
          x + r.centerX,
          z + r.centerZ,
          r.cos ? r.w : r.d,
          r.cos ? r.d : r.w,
          r.type === 'class' ? '#356d6c' : '#587584'
        );
      for (const o of s.levelWalls)
        if (Math.abs(o.x - x) < w / 2 + 0.5 && Math.abs(o.z - z) < d / 2 + 22 && o.h >= 1)
          rect(o.x, o.z, Math.max(0.225, o.w), Math.max(0.225, o.d), '#2b3c52');
      if (!indoor) disk(x + point[0], z + point[1], 0.75, '#ffcb45');
    }
    if (!indoor && goal && path.length) {
      c.beginPath();
      c.moveTo(p.x, p.z);
      for (const t of path.slice(1)) c.lineTo(t.x, t.z);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = '#1f263599';
      c.lineWidth = (large ? 10 : 15) / scale;
      c.stroke();
      c.strokeStyle = '#ffcf37';
      c.lineWidth = (large ? 6 : 8) / scale;
      c.stroke();
    }
    c.restore();
    if (!indoor)
      for (const stop of platforms) {
        const [x, y] = screen(stop);
        disk(x, y, large ? 12 : 14, '#096453', '#acffdb');
        text('6', x, y + 1, large ? 16 : 18);
      }
    if (large && frame === full) {
      for (const [label, x, z] of [
        ['中友百貨', 275, -22],
        ['臺中公園', -535, 60],
        ['臺中科大', -59, -28],
        ['育才街', -12, 76],
      ])
        text(label, ...screen({ x, z }), 21);
    } else if (large) {
      for (const [n, x, z, w, d] of buildings) {
        if (n.includes('翼')) continue;
        const [a, b] = screen({ x, z });
        if (d > w * 2) [...n].forEach((ch, i) => text(ch, a, b + (i - (n.length - 1) / 2) * 21, 19));
        else text(n, a, b, Math.min(24, ((w * scale) / n.length) * 0.93));
      }
      for (const [n, x, z] of [
        ['三民路三段', -75, 17],
        ['育才街口', yucaiX, 37],
        ['育才街', yucaiX, 76],
        ['育才街 6 巷', yucaiX + 21.8, 100.7],
        ['一中街', yucaiX, 129.7],
        ['中華路二段', 64, -261],
        ['網球場', 97.5, -96],
        ['花園廣場', -7, -46],
        ['正門', 0, -5],
        ['排球場', -28.1, -158.81],
        ['籃球場', -5.85, -158.81],
        ['太平國小', -122, -180],
        ['太平路', -191, -116],
        ['錦平街', 186, -68],
      ])
        text(n, ...screen({ x, z }), 18);
      for (const [i, t] of (race ? circuit : goals).entries()) {
        const [x, y] = screen(t);
        disk(
          x,
          y,
          16,
          i < (race?.stage ?? index) ? '#278468' : i === (race?.stage ?? index) ? '#f7c63a' : '#102032',
          '#e9f4ff'
        );
        text(i < (race?.stage ?? index) ? '✓' : String(i + 1), x, y + 1, 19);
      }
    }
    function fromEdge(point, r, min = 0) {
      let [x, y] = screen(point),
        dx = x - W / 2,
        dy = y - H / 2;
      if (large) return [x, y];
      const d = Math.hypot(dx, dy) || 1,
        f = clamp(d, min, W / 2 - r) / d;
      return [W / 2 + dx * f, H / 2 + dy * f];
    }
    if (!indoor && s.clues)
      for (const clue of s.clues) {
        const [x, y] = fromEdge(clue, large ? 18 : 22, 48);
        disk(x, y, large ? 11 : 13, clue.found ? '#278468' : '#1d4f8f', clue.color || '#ffe08a');
        text(clue.found ? '✓' : clue.short, x, y + 1, large ? 14 : 15);
      }
    if (!indoor && goal && (!large || custom || goal.fare)) {
      const [x, y] = fromEdge(goal, 80, 53);
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillStyle = '#ffcf37';
      c.strokeStyle = '#233044';
      c.lineWidth = 4;
      c.fillRect(-14, -14, 28, 28);
      c.strokeRect(-14, -14, 28, 28);
      c.fillStyle = '#263445';
      c.fillRect(-5, -5, 10, 10);
      c.restore();
    }
    if (!indoor && !driving) {
      let [x, y] = fromEdge(car, 33, 55);
      if (large && Math.hypot(x - screen(p)[0], y - screen(p)[1]) < 32) x += 22;
      disk(x, y, large ? 14 : 20, '#258ed7', '#effbff');
      c.save();
      c.translate(x, y);
      c.scale(large ? 0.69 : 1, large ? 0.69 : 1);
      c.fillStyle = '#fff';
      c.beginPath();
      c.roundRect(-12, -5, 24, 13, 3);
      c.fill();
      c.fillRect(-8, -10, 16, 8);
      c.fillStyle = '#288dcc';
      c.fillRect(-6, -8, 12, 5);
      c.fillRect(-9, 0, 4, 3);
      c.fillRect(5, 0, 4, 3);
      c.restore();
    }
    const [xx, yy] = screen(p);
    c.save();
    c.translate(xx, yy);
    c.rotate(angle - p.yaw);
    const f = large ? 0.7 : 1;
    c.scale(f, f);
    c.beginPath();
    c.moveTo(0, -26);
    c.lineTo(19, 18);
    c.lineTo(0, 11);
    c.lineTo(-19, 18);
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 8;
    c.strokeStyle = '#112235';
    c.stroke();
    c.fillStyle = '#fff';
    c.fill();
    c.restore();
    const X = large ? W - 55 : W / 2 + Math.sin(angle + northAngle) * 182,
      Y = large ? 45 : H / 2 - Math.cos(angle + northAngle) * 182;
    disk(X, Y, large ? 20 : 23, '#0b1529de');
    text('N', X, Y + 1, large ? 21 : 26);
    if (large) {
      c.save();
      c.translate(X, Y);
      c.rotate(northAngle);
      c.fillStyle = '#f8fbff';
      c.beginPath();
      c.moveTo(0, -45);
      c.lineTo(-9, -21);
      c.lineTo(9, -21);
      c.fill();
      c.restore();
    }
  }
  return {
    mini: (s) => draw(mini, s, false),
    big: (s) => draw(big, s, true),
    coords: (u, v) => ({
      x: (u - 0.5) * Math.max(frame.w + 4, ((frame.d + 8) * big.width) / big.height) + frame.x,
      z: (v - 0.5) * Math.max(frame.d + 8, ((frame.w + 4) * big.height) / big.width) + frame.z,
    }),
  };
}
