import { gymWestDoor } from './layout.js';
import {
  T,
  PI,
  TAU,
  group,
  box,
  beam,
  flat,
  mesh,
  panel,
  mat,
  canvas,
  grain,
  blob,
  V,
  cyl,
  ring,
  label,
} from './kit.js';
import { lights } from './scenery.js';
const H = PI / 2,
  cream = 0xe4dac4,
  blue = 0x25497e,
  steel = 0x494b4b,
  white = 0xe8e8dd;
const glow = mat(0xfffada, { emissive: 0xfff2cf, emissiveIntensity: 1.05 });
const court = mat(0xffffff, {
  map: canvas(1536, 2560, (c, w, h) => {
    let n = 919;
    const r = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let x = 0; x < w; x += 8) {
      for (let y = -r() * 98; y < h;) {
        const size = 68 + r() * 69;
        c.fillStyle = 'hsl(' + (32 + r() * 7) + ' 52% ' + (57 + r() * 14) + '%)';
        c.fillRect(x, y, 8, size + 1);
        c.fillStyle = '#56391b24';
        c.fillRect(x, y, 1, size);
        c.fillRect(x, y, 8, 1);
        for (let j = 0; j < 4; j++) {
          c.fillStyle = '#7a441814';
          c.fillRect(x + r() * 8, y, 1, r() * size);
        }
        y += size;
      }
    }
    c.translate(w / 2, h / 2);
    c.scale(w / 23.8, h / 38);
    c.strokeStyle = '#232f78';
    c.lineWidth = 0.044;
    for (const z of [-10.446, -3.482, 3.482, 10.446]) {
      c.strokeRect(-6.7, z - 3.05, 13.4, 6.1);
      c.strokeRect(-6.7, z - 2.59, 13.4, 5.18);
      for (const s of [-1, 1]) {
        c.strokeRect(1.98 * s, z - 3.05, 3.95 * s, 6.1);
        c.beginPath();
        c.moveTo(1.98 * s, z);
        c.lineTo(6.7 * s, z);
        c.stroke();
      }
    }
    c.strokeStyle = '#fefef2';
    c.lineWidth = 0.086;
    c.strokeRect(-7.5, -14, 15, 28);
    c.beginPath();
    c.moveTo(-7.5, 0);
    c.lineTo(7.5, 0);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 1.8, 0, TAU);
    c.stroke();
    for (const s of [0, 1]) {
      c.save();
      c.rotate(PI * s);
      c.strokeRect(-2.45, -14, 4.9, 5.8);
      c.beginPath();
      c.arc(0, -8.2, 1.8, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(-6.6, -14);
      c.lineTo(-6.6, -10.96);
      c.arc(0, -12.425, 6.75, PI - 0.212, 0.212, true);
      c.lineTo(6.6, -14);
      c.stroke();
      c.beginPath();
      c.arc(0, -12.425, 1.26, 0, PI);
      c.stroke();
      c.restore();
    }
    // Official gym photos show a plain wood floor and painted court lines.
    c.resetTransform();
    // Soft overhead light pools and lengthwise reflections in the varnished boards.
    for (const x of [0.106, 0.367, 0.633, 0.894])
      for (const y of [0.144, 0.5, 0.856]) {
        c.save();
        c.translate(x * w, y * h);
        c.scale(0.66, 1);
        const l = c.createRadialGradient(0, 0, 1, 0, 0, 293);
        l.addColorStop(0, '#fff9dd79');
        l.addColorStop(0.21, '#ffe9ae45');
        l.addColorStop(1, '#ffea9100');
        c.fillStyle = l;
        c.fillRect(-293, -293, 586, 586);
        c.restore();
      }
    const shadow = c.createLinearGradient(0, 0, w, 0);
    for (const [s, col] of [
      [0, '#30251988'],
      [0.17, '#382f2400'],
      [0.83, '#382f2400'],
      [1, '#30251988'],
    ])
      shadow.addColorStop(s, col);
    c.fillStyle = shadow;
    c.fillRect(0, 0, w, h);
    grain(c, w, h, 13);
  }),
});
function basket(g, z, rot) {
  const b = group(g, 0, 0, z, rot);
  box(b, 0, 0.571, -1.376, 1.774, 1.121, 2.69, blue);
  for (const s of [-1, 1]) {
    beam(b, V(0.51 * s, 0.72, -1.009), V(s * 0.36, 3.25, 1.61), 0.082, white);
    beam(b, V(s * 0.54, 0.9, -2.2), V(s * 0.54, 3.371, -0.47), 0.068, white);
    beam(b, V(s * 0.54, 3.371, -0.47), V(s * 0.32, 3.371, 1.68), 0.068, white);
  }
  box(b, 0, 1.49, -0.053, 0.994, 2.12, 0.464, blue).rotation.x = 0.342;
  const glass = mat(0x88b2be, { transparent: true, opacity: 0.28, depthWrite: false });
  box(b, 0, 3.567, 1.728, 1.837, 1.094, 0.051, glass);
  for (const s of [-1, 1]) {
    box(b, s * 0.918, 3.567, 1.734, 0.067, 1.131, 0.082, white);
    box(b, 0, 3.567 + s * 0.544, 1.734, 1.846, 0.064, 0.081, white);
    box(b, s * 0.301, 3.321, 1.782, 0.044, 0.465, 0.051, white);
    box(b, 0, 3.321 + s * 0.228, 1.782, 0.635, 0.036, 0.051, white);
  }
  box(b, 0, 3.097, 1.854, 0.138, 0.067, 0.246, 0xbe441c);
  mesh(b, new T.TorusGeometry(0.232, 0.017, 8, 30), 0xec6326, 0, 3.097, 2.124).rotation.x = H;
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    for (const s of [-1, 1])
      beam(
        b,
        V(0.221 * Math.cos(a), 3.084, 2.124 + 0.221 * Math.sin(a)),
        V(0.148 * Math.cos(a + s * 0.623), 2.697, 2.124 + 0.148 * Math.sin(a + s * 0.623)),
        0.0061,
        0xe9e5d3,
        0.006,
        4
      );
  }
}
function tier(g, put, block, sign, x, z, angle, w, base) {
  const b = group(g, x, 0, z, angle),
    vertical = Math.abs(angle) === H;
  function bar(z, y, h, wid, d, c) {
    box(b, 0, y, z, wid, h, d, c);
  }
  bar(-1.656, 4.472, 0.316, w, 3.326, 0xd6cdb7);
  bar(0.078, 5.737, 0.074, w, 0.069, cream);
  bar(0.078, 5.058, 0.047, w, 0.055, cream);
  for (let j = 0; j < w / 0.272; j++) box(b, j * 0.272 - w / 2, 5.149, 0.075, 0.037, 1.135, 0.048, white);
  // Official gym photos show a plain balcony fascia, without repeating school-name banners.
  void sign;
  void vertical;
}
export function sportsHall(ctx) {
  const { g, i, block, put, edge, wall, sign } = ctx;
  if (i === 2) {
    // Geometry is shared with the court so that the player can look back down.
    block(0, 0, 21.9, 34.5, 2.2);
    for (const s of [-1, 1]) {
      block(s * 13.95, 0, 0.753, 51, 13);
      if (s < 0) block(0, s * 20.36, 29, 0.711, 12);
      else {
        block(-5.76, 20.36, 17.49, 0.711, 12);
        block(9.76, 20.36, 9.5, 0.711, 12);
        block(4.1, 23.67, 2.67, 0.28, 12);
      }
    }
    return;
  }
  edge(-14.29, -25.3, 14.29, -25.3);
  edge(14.29, -25.3, 14.29, 25.3);
  edge(-14.29, 25.3, 14.29, 25.3, 6.15);
  edge(-14.29, -25.3, -14.29, 25.3, 4.06, gymWestDoor);
  flat(g, 0, 0.059, 0, 28.83, 50.97, 0x867260);
  flat(g, 0, 0.067, 0, 23.8, 38, court);
  box(g, 0, 12.63, 0, 28.94, 0.23, 50.92, 0x202829);
  for (let i = -5; i <= 5; i++) {
    const z = i * 4.585;
    for (const y of [11.484, 12.569]) box(g, 0, y, z, 28.848, 0.141, 0.153, steel);
    for (let k = -7; k < 7; k++)
      beam(
        g,
        V(k * 2, 11.505 + (k % 2 === 0 ? 1.067 : 0), z),
        V(k * 2 + 2, 11.505 + (k % 2 === 0 ? 0 : 1.36), z),
        0.061,
        steel,
        0.061,
        5
      );
    if (i % 2 === 0)
      for (const x of [-9.46, -3.16, 3.16, 9.46]) {
        cyl(g, x, 11.109, z, 0.038, 0.038, 0.817, steel);
        cyl(g, x, 10.611, z, 0.183, 0.502, 0.292, 0x94978d, 12);
        cyl(g, x, 10.45, z, 0.468, 0.468, 0.057, glow, 16);
      }
    for (const x of [-10, -5, 0, 5, 10]) if (!i) box(g, x, 11.976, 0, 0.099, 0.113, 50.5, steel);
  }
  for (const s of [-1, 1]) {
    const face = group(g, 14.22 * s, 0, 0, -s * H);
    box(face, 0, 10.46, 0, 50.67, 11.84, 0.235, cream);
    for (let j = -5; j <= 5; j++) {
      const b = group(face, j * 4.525);
      box(b, -2.191, 10.466, 0.207, 0.248, 11.8, 0.416, 0xc0b8a6);
      for (const k of [-1, 1]) {
        box(b, k * 0.883, 9.32, 0.139, 1.18, 4.365, 0.13, 0x313c40);
        for (let n = 0; n < 4; n++) box(b, k * 0.883, 7.68 + n * 1.11, 0.241, 1.208, 0.066, 0.079, ash);
      }
      for (let k = 0; k < 16; k++) {
        const a = (PI * (k + 0.5)) / 16;
        box(
          b,
          1.804 * Math.cos(a),
          10.6 + 1.804 * Math.sin(a),
          0.21,
          0.136,
          0.377,
          0.199,
          0xc5bca7
        ).rotation.z = a;
      }
      box(b, 0, 10.43, 0.28, 3.36, 0.111, 0.411, 0xb6a995);
    }
    const end = group(g, 0, 0, s * 25.22, s < 0 ? 0 : PI);
    box(end, 0, 10.465, 0, 28.689, 11.92, 0.312, 0xd1c7af);
    for (let k = -6; k <= 6; k++) box(end, k * 1.93, 11.184, 0.172, 1.067, 1.973, 0.156, 0x343d40);
    for (let j = 0; j < 8; j++) {
      const z = s * (20.427 + 0.612 * j);
      if (s > 0 && j < 6) {
        for (const [l, r] of [
          [-13.4815, 2.99],
          [10.82, 13.4815],
        ])
          box(g, (l + r) / 2, 4.652 + j * 0.192, z, r - l, 0.381 + j * 0.382, 0.612, 0x776860);
      } else box(g, 0, 4.652 + j * 0.192, z, 26.963, 0.381 + j * 0.382, 0.612, 0x776860);
      for (let k = -18; k <= 18; k++)
        if (Math.abs(k) > 1 && !(s > 0 && j < 6 && k >= 4 && k <= 16))
          put('stand', k * 0.667, z, s > 0 ? 0 : PI, 4.809 + j * 0.383);
    }
    tier(g, put, block, sign, 10.98 * s, 0, -s * H, 34.37, s + 1);
    box(g, s * 12.62, 4.46, 0, 3.367, 0.32, 50.72, 0xc9c2af);
    tier(g, put, block, sign, 0, 17.22 * s, s > 0 ? PI : 0, 21.84, 3 + s);
    box(g, 0, 4.462, 21.257 * s, 22.01, 0.312, 8.08, 0xdccfbb);
    for (let k = -3; k <= 3; k++) {
      const z = 4.05 * k;
      if (s < 0 && Math.abs(z - gymWestDoor) < 4.02) continue;
      box(g, 13.51 * s, 1.928, z, 1.112, 3.764, 3.97, 0x222734);
      block(13.51 * s, z, 1.112, 3.97, 3.8);
      for (let j = 0; j < 7; j++) box(g, s * 12.927, 0.41 + j * 0.474, z, 0.116, 0.071, 3.867, 0x454849);
    }
    if (s === -1) {
      // Official gym photos: wooden stage, red side curtains, blue projection screen.
      const stage = group(g, 0, 0, -21.354);
      box(stage, 0, 9.468, 0, 8.4, 4.2, 0.08, 0x2a2422);
      box(stage, -3.15, 9.35, 0.08, 2.05, 3.7, 0.06, 0x8d1f28);
      box(stage, 3.15, 9.35, 0.08, 2.05, 3.7, 0.06, 0x8d1f28);
      box(stage, 0, 9.55, 0.10, 3.6, 2.15, 0.04, 0x1d4f9a);
      box(stage, 0, 7.55, 0.06, 8.6, 0.18, 0.16, 0x8a8174);
    }
    blob(g, 0, s * 17.8, 5.3, 6.19, 0.74, 0.082);
    basket(g, 16.55 * s, s > 0 ? PI : 0);
    block(0, s * 17.836, 1.91, 2.89, 2.832);
    for (const x of [-7, 7]) {
      box(g, x, 2.039, s * 24.6, 6.69, 4.065, 0.936, 0x464541);
      block(x, s * 24.6, 6.69, 0.936, 4.07);
    }
  }
  // White gallery spindles and a timber handrail line the upper walking deck.
  for (const s of [-1, 1])
    for (let j = -4; j <= 4; j++) {
      const bay = group(g, 11.147 * s, 4.655, j * 3.79, H);
      box(bay, 0, 0.927, 0, 3.786, 0.073, 0.106, 0xa28a66);
      for (let i = -5; i <= 5; i++) box(bay, i * 0.321, 0.466, 0, 0.036, 0.876, 0.048, 0xe6e1cd);
    }
  const score = group(g, 11.175, 0, 0.074, -H);
  box(score, 0, 6.968, 0, 4.857, 2.464, 0.192, 0x191e23);
  sign(score, 0, 7.698, 0.109, 3.949, 0.523, 'HOME       GUEST', '#191e23', '#f3eee1');
  sign(score, 0, 6.984, 0.109, 4.188, 0.869, '00    10:00    00', '#191e23', '#ff6241');
  sign(score, 0, 6.269, 0.109, 3.596, 0.436, 'PERIOD    1', '#191e23', '#ffe599');
}
const ash = 0x807e72;
export function tableTennis({ g, b, put, block, rim, deck, sign }) {
  const n = b.id === 'gym' ? 3 : 2;
  // Basement table tennis reference A001: rectangular ceiling beams, low pipes and white columns.
  if (b.id === 'gym') {
    for (const s of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        const x = (s * b.w) / 6,
          z = j * 8.59;
        box(g, x, b.step * 0.5, z, 0.646, b.step, 0.642, 0xe5e4dc);
        block(x, z, 0.646, 0.642);
        if (s === 1) box(g, 0, b.step - 0.317, z, b.w - 0.32, 0.451, 0.699, 0xd8d8d2);
        box(g, x, 0.231, z, 0.676, 0.379, 0.673, 0xb6b6ac);
      }
      for (let k = 0; k < 3; k++)
        cyl(
          g,
          s * (b.w / 2 - 1.271 - k * 0.204),
          b.step - 0.673,
          0,
          0.062,
          0.062,
          b.d - 0.21,
          k === 0 ? 0xb05d48 : 0x999899,
          9
        ).rotation.x = H;
    }
  }
  deck(0, 0, b.w, b.d);
  rim(0, 0, b.w - 0.35, b.d - 0.35);
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) * 0.5) * (b.w / n);
    for (let j = -2; j <= 2; j++) {
      const z = j * (b.d / 5.93);
      blob(g, x, z, 3.251, 4.936, 0.611, 0.079);
      box(g, x, 0.821, z, 1.525, 0.065, 2.74, 0x14698b);
      block(x, z, 1.58, 2.82, 1.167);
      for (const a of [-1, 1]) {
        box(g, x, 0.862, z + a * 1.346, 1.507, 0.014, 0.025, white);
        box(g, x + a * 0.744, 0.862, z, 0.023, 0.014, 2.722, white);
        for (const t of [-1, 1]) box(g, x + a * 0.622, 0.422, z + t * 1.011, 0.084, 0.761, 0.084, steel);
      }
      box(g, x, 0.863, z, 0.014, 0.012, 2.714, white);
      box(g, x, 0.942, z, 1.788, 0.163, 0.014, 0x293844);
      box(g, x, 1.036, z, 1.81, 0.021, 0.021, white);
      for (const a of [-1, 1]) box(g, x, b.step - 0.178, z + a * 1.692, 2.563, 0.118, 0.526, lights);
    }
  }
  sign(g, 0, 2.427, -b.d / 2 + 0.292, 6.244, 0.726, '桌 球 教 室　TABLE TENNIS');
}
export function auditorium({ g, b, block, rim, deck, put, sign }) {
  deck(0, 0, 30.96, 46.98);
  rim(0, 0, 30.57, 46.68, 5.46);
  flat(g, 0, 0.068, 0, 28.96, 46.44, 0x704543);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const z = j * 2.966 - 19.9;
      box(g, s * 15.02, 1.85, z, 0.28, 3.679, 2.84, j % 2 ? 0xa57654 : 0x965d42);
      box(g, s * 14.789, 2.56, z, 0.166, 0.544, 0.392, glow);
    }
    for (let i = 0; i < 20; i++) {
      const z = -11.194 + i * 1.382;
      for (let k = 0; k < 10; k++) put('theater', s * (1.45 + k * 0.89 + (k >= 5 ? 1.922 : 0)), z);
      for (const a of [3.22, 9.59]) {
        block(s * a, z, 4.204, 0.667, 1.219);
        blob(g, s * a, z, 7.18, 1.94, 0.667, 0.079);
      }
      box(g, s * 7.877, b.step - 0.132, z, 2.521, 0.117, 0.316, lights);
    }
    for (let k = 0; k < 21; k++)
      cyl(g, s * (6.66 + 0.379 * k), 1.884, -17.316, 0.256, 0.256, 3.662, k % 2 ? 0x792135 : 0x9a3641, 9);
  }
  box(g, 0, 0.347, -19.314, 29.764, 0.662, 7.82, 0x986f4d);
  block(0, -19.314, 29.764, 7.82, 1.08);
  box(g, 0, 2.051, -21, 15.66, 3.201, 0.173, 0x4e2522);
  sign(g, 0, 2.523, -20.891, 9.327, 0.898, '國立臺中科技大學　音樂廳', '#4e2522', '#f0cf91');
  box(g, -4, 1.212, -16.6, 1.166, 1.131, 0.752, 0x77462d);
  box(g, 1.94, 1.397, -17.338, 2.933, 0.407, 1.572, 0x20212a);
  for (const x of [0.82, 3.11])
    for (const z of [-17.9, -16.84]) box(g, x, 1.012, z, 0.118, 0.701, 0.116, 0x222429);
  for (let j = 0; j < 42; j++)
    box(g, 0.765 + j * 0.056, 1.428, -16.441, 0.05, 0.058, 0.184, j % 3 ? white : ink);
}
const ink = 0x363333;
