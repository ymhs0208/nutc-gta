import {
  T,
  PI,
  TAU,
  box,
  flat,
  mesh,
  panel,
  cyl,
  group,
  mat,
  canvas,
  grain,
  label,
  ring,
  beam,
  V,
  blob,
} from './kit.js';
import { track, courts, northCourts, courtBoundary } from './layout.js';
import { tree } from './scenery.js';

function oval(c, x, z, r, length, color, width) {
  c.beginPath();
  c.arc(x - length / 2, z, r, PI / 2, PI * 1.5);
  c.arc(x + length / 2, z, r, -PI / 2, PI / 2);
  c.closePath();
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function mainSurface() {
  return canvas(2048, 1280, (c, w, h) => {
    c.scale(w / 96, h / 60);
    c.fillStyle = '#586f9b';
    c.fillRect(0, 0, 96, 60);
    const ox = 48,
      oz = 30;
    oval(c, ox, oz, track.r + 6.1, track.straight, '#697ea1');
    oval(c, ox, oz, track.r, track.straight, '#bc5247');
    for (let i = 0; i <= 5; i++) oval(c, ox, oz, track.r + i * 1.22, track.straight, '#fbf4e2', 0.089);
    c.fillStyle = '#fff';
    c.fillRect(27.86, 4.9, 0.09, 6.12);
    c.font = 'bold .78px Arial';
    c.fillStyle = '#ecf3ed';
    for (let i = 0; i < 5; i++) c.fillText(i + 1, 27.05, 10.64 - i * 1.22);
    // The doubles rectangles are 10.97 x 23.77 metres.
    for (const x of courts) {
      const xx = x - track.x + ox;
      c.fillStyle = '#4a938a';
      c.fillRect(xx - 5.74, oz - 12.17, 11.48, 24.34);
      c.strokeStyle = '#f7f6da';
      c.lineWidth = 0.078;
      for (const wd of [10.97, 8.23]) c.strokeRect(xx - wd / 2, oz - 11.885, wd, 23.77);
      c.strokeRect(xx - 4.115, oz - 6.4, 8.23, 12.8);
      c.fillStyle = '#faf9e7';
      c.fillRect(xx - 0.039, oz - 6.4, 0.078, 12.8);
    }
    c.resetTransform();
    grain(c, w, h, 28);
  });
}
const woven = mat(0xffffff, {
  map: canvas(512, 64, (c, w, h) => {
    c.fillStyle = '#143544';
    for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 0.9, h);
    for (let i = 0; i < h; i += 4) c.fillRect(0, i, w, 0.85);
  }),
  transparent: true,
  alphaTest: 0.18,
  side: T.DoubleSide,
  depthWrite: false,
});
function net(g, x, z, w, h, yaw = 0) {
  const b = group(g, x, 0, z, yaw);
  panel(b, 0, h / 2 + 0.08, 0, w, h - 0.09, woven);
  box(b, 0, h, 0, w, 0.054, 0.038, 0xeee8d7);
  for (const s of [-1, 1]) cyl(b, (s * w) / 2, h / 2, 0, 0.046, 0.054, h + 0.08, 0x254447);
}
function ballCourt(g, x, z, type, w, d, shared = false, skipWestHoop = false) {
  // 5X02 basketball photo: outdoor grey stone tiles, yellow lines, dark hoop.
  const basketPaint = shared && type;
  const tex = canvas(512, 320, (c, W, H) => {
    c.scale(W / w, H / d);
    // Volleyball stays green with white lines, matching the 5X01 photos.
    // 5X02 basketball photo: large light-grey stone slabs, yellow lines, same slab under the key.
    c.fillStyle = basketPaint ? '#b7b4aa' : shared ? (type ? '#839378' : '#508965') : type ? '#436f84' : '#56896a';
    c.fillRect(0, 0, w, d);
    if (basketPaint) {
      const tones = ['#c2bfb6', '#b4b1a8', '#cbc7bd', '#aaa79f', '#beb9b0'];
      const slab = 1.15;
      let row = 0;
      for (let z0 = 0; z0 < d; z0 += slab, row++) {
        let col = 0;
        for (let x0 = 0; x0 < w; x0 += slab, col++) {
          c.fillStyle = tones[(row * 3 + col) % tones.length];
          c.fillRect(x0 + 0.015, z0 + 0.015, slab - 0.03, slab - 0.03);
        }
      }
      c.strokeStyle = '#8f8c84';
      c.lineWidth = 0.035;
      for (let x = 0; x <= w + 0.01; x += slab) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, d);
        c.stroke();
      }
      for (let z = 0; z <= d + 0.01; z += slab) {
        c.beginPath();
        c.moveTo(0, z);
        c.lineTo(w, z);
        c.stroke();
      }
    }
    c.strokeStyle = basketPaint ? '#d2c15a' : '#fff3d1';
    c.lineWidth = basketPaint ? 0.11 : 0.095;
    c.strokeRect(0.4, 0.4, w - 0.8, d - 0.8);
    c.fillStyle = basketPaint ? '#d2c15a' : '#fff3d1';
    c.fillRect(w / 2 - 0.04, 0.4, 0.08, d - 0.8);
    if (type) {
      c.beginPath();
      c.arc(w / 2, d / 2, 1.8, 0, TAU);
      c.stroke();
      for (const s of [0, 1]) {
        if (!basketPaint) {
          c.fillStyle = shared ? '#778968' : '#b75f4d';
          c.fillRect(s ? w - 5.68 : 0.4, d / 2 - 2.45, 5.28, 4.9);
        }
        c.strokeRect(s ? w - 5.68 : 0.4, d / 2 - 2.45, 5.28, 4.9);
        c.beginPath();
        c.arc(s ? w - 1.8 : 1.8, d / 2, 6.2, PI * (s ? 0.5 : -0.5), PI * (s ? 1.5 : 0.5));
        c.stroke();
      }
    } else {
      c.fillStyle = shared ? '#478763' : '#b46653';
      c.fillRect(0.52, 0.51, w / 2 - 0.6, d - 1.02);
      c.fillRect(w / 2 + 0.08, 0.51, w / 2 - 0.6, d - 1.02);
      c.strokeRect(w / 2 - 3, 0.4, 6, d - 0.8);
    }
    c.resetTransform();
    grain(c, W, H, 22);
  });
  flat(g, x, 0.044, z, w, d, mat(0xffffff, { map: tex }));
  if (type)
    for (const sign of [-1, 1]) {
      if (skipWestHoop && sign < 0) continue;
      const xx = x + sign * (w / 2 - 0.25);
      const pole = basketPaint ? 0x2c3130 : 0x396452;
      const arm = basketPaint ? 0x343a38 : 0x416151;
      box(g, xx, 1.7, z, 0.14, 3.4, 0.17, pole);
      box(g, xx - 0.61 * sign, 3.5, z, 1.29, 0.09, 0.09, arm);
      box(g, xx - 1.25 * sign, 3.54, z, 0.094, 1.15, 1.85, 0xe9edd9);
      const hoopX = xx - 1.56 * sign;
      ring(g, hoopX, 3.1, z, 0.26, 0.04, 0xfa5b29, 20);
      box(g, xx - 1.307 * sign, 3.3, z, 0.017, 0.039, 0.62, 0xd05b3a);
      box(g, xx - 1.307 * sign, 3.736, z, 0.017, 0.039, 0.62, 0xd05b3a);
      for (const side of [-1, 1])
        box(g, xx - 1.307 * sign, 3.52, z + 0.294 * side, 0.017, 0.449, 0.039, 0xd05b3a);
      for (let k = 0; k < 10; k++) {
        const a = (k * TAU) / 10;
        for (const side of [-1, 1])
          beam(
            g,
            V(hoopX + 0.231 * Math.sin(a), 3.092, z + 0.231 * Math.cos(a)),
            V(hoopX + 0.149 * Math.sin(a + side * 0.66), 2.695, z + 0.149 * Math.cos(a + side * 0.66)),
            0.009,
            0xf2e9db,
            0.006,
            4
          );
      }
    }
  else {
    const v = group(g, x, 0, z, PI / 2);
    // Leave the area below the volleyball net open.
    panel(v, 0, 1.925, 0, d - 0.47, 0.973, woven);
    for (const y of [1.438, 2.419]) box(v, 0, y, 0, d - 0.47, 0.052, 0.044, 0xf8f7ee);
    for (const side of [-1, 1]) {
      const a = side * (d - 0.5) * 0.5;
      cyl(v, a, 1.295, 0, 0.049, 0.061, 2.52, 0x525b62);
      cyl(v, a, 0.882, 0, 0.118, 0.122, 1.673, 0x284e7b);
      for (let n = 0; n < 6; n++)
        cyl(v, a, 2.454 + 0.119 * n, 0, 0.014, 0.014, 0.12, n % 2 ? 0xeee8d7 : 0xba3824, 6);
    }
  }
}
export function sport(g, obstacle) {
  const { x, z } = track;
  flat(g, x, 0.042, z, 96, 60, mat(0xffffff, { map: mainSurface() }));
  for (const xx of courts) {
    net(g, xx, z, 12.8, 1.045);
    obstacle(xx, z, 12.8, 0.13, 1.05);
  }
  for (const s of [-1, 1]) {
    const zz = z + s * 17.17;
    // Keep both ends inside the curved inner lane.
    for (let i = -3; i <= 3; i++) {
      const xx = x + 7.7 * i;
      net(g, xx, zz, 7.62, 2.81);
      for (const k of [-1, 1]) {
        box(g, xx + k * 3.73, 0.087, zz, 0.085, 0.14, 1.25, 0x26384c);
        for (const side of [-1, 1]) {
          beam(g, V(xx + k * 3.79, 0.849, zz), V(xx + k * 3.733, 0.128, zz + side * 0.587), 0.031, 0x293f44);
          cyl(g, xx + k * 3.73, 0.083, zz + side * 0.497, 0.074, 0.074, 0.091, 0x3a3c3a, 8).rotation.z = PI / 2;
        }
      }
    }
    obstacle(x, zz, 53.82, 0.19, 2.81);
    for (const xx of [53, 142]) cyl(g, xx, 6.1, z + s * 27, 0.11, 0.19, 12.2, 0x667675);
  }
  for (const xx of [66, 79, 92, 120, 133]) {
    for (let i = 0; i < 4; i++) {
      const cy = 0.421 + 0.303 * i,
        z = -128.83 - i * 0.61;
      for (const a of [-1, 1]) box(g, xx, cy, z + a * 0.101, 11.9, 0.089, 0.19, 0xdadbd5);
      for (let j = -3; j <= 3; j++) {
        box(g, xx + 1.908 * j, cy * 0.5, z, 0.075, cy, 0.113, 0x777b7b);
        box(g, xx + 1.908 * j, cy - 0.086, z, 0.079, 0.088, 0.413, 0x8c908b);
      }
    }
    for (let j = -3; j <= 3; j++) {
      box(g, xx + j * 1.908, 1.055, -130.93, 0.057, 2.11, 0.064, 0x8d9193);
      beam(g, V(xx + j * 1.908, 0.097, -128.74), V(xx + j * 1.908, 1.203, -130.93), 0.049, 0x939c9e);
    }
    for (const h of [1.518, 1.84, 2.108]) box(g, xx, h, -130.93, 11.49, 0.052, 0.073, 0xbdbfbe);
    obstacle(xx, -129.8, 11.9, 2.42, 2.11);
  }
  // The courts behind Changming share a single apron with a boundary at the back.
  flat(g, -16.57, 0.038, -158.81, 45.71, 17.846, 0x897e6e);
  for (const { x, z, w, d, basket } of northCourts) {
    // West hoop on the basketball court is the collectible Clue_C, facing the court.
    ballCourt(g, x, z, basket, w, d, true, basket);
    if (!basket) obstacle(x, z, 0.117, d - 0.5, 2.42);
    else for (const s of [-1, 1]) obstacle(x + s * (w / 2 - 0.25), z, 0.14, 0.17, 3.42);
  }
  // Short aluminium bleachers at the volleyball sideline (VRPlace, 5X01).
  for (let j = 0; j < 3; j++) {
    const z = -165.12 - j * 0.601;
    for (const x of [-34.42, -24.46]) {
      box(g, x, 0.415 + j * 0.363, z, 7.462, 0.089, 0.412, 0xb3b8b7);
      box(g, x, 0.25 + j * 0.363, z + 0.298, 7.462, 0.058, 0.221, 0x84898b);
      for (const a of [-3.5, -1.76, 0, 1.76, 3.5])
        box(g, x + a, 0.221 + j * 0.182, z, 0.063, 0.413 + j * 0.364, 0.071, 0x505555);
      if (!j) obstacle(x, z - 0.571, 7.493, 1.949, 1.4);
    }
  }
  // Admission map and accessibility plan: the outdoor basketball court sits
  // between 昌明樓 and 翰英樓. Trees close the east edge toward 翰英樓.
  for (const [x, z, h] of [
    [11.6, -152.6, 7.2],
    [12.2, -158.8, 7.8],
    [11.8, -165.1, 7.0],
  ]) {
    tree(g, x, z, h);
    obstacle(x, z, 0.7, 0.7, h);
  }
  const { left, right, z: rear } = courtBoundary;
  // A low curb and netting separate the playing surface from the scenery beyond.
  function perimeter(x, z, w, a, height) {
    const f = group(g, x, 0, z, a);
    box(f, 0, 0.384, 0, w, 0.769, 0.351, 0xb39d86);
    box(f, 0, 0.771, 0, w, 0.11, 0.431, 0x86847c);
    const n = Math.ceil(w / 4.81);
    for (let j = 0; j <= n; j++) {
      const xx = w * (j / n - 0.5);
      cyl(f, xx, height / 2, 0, 0.061, 0.072, height, 0x325349);
      if (j < n) panel(f, xx + w / (2 * n), 0.781 + (height - 0.79) / 2, 0, w / n, height - 0.79, woven);
    }
    for (const y of [1.97, height]) box(f, 0, y, 0, w, 0.073, 0.061, 0x315b50);
    obstacle(x, z, a ? 0.431 : w, a ? w : 0.431, height);
  }
  perimeter((left + right) / 2, rear, right - left, 0, 4.6);
  perimeter(right, (rear - 249) / 2, 249 + rear, PI / 2, 2.66);
  perimeter(left, (rear - 163.41) / 2, -163.41 - rear, PI / 2, 2.66);
}
