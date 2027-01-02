import {
  T,
  PI,
  TAU,
  canvas,
  grain,
  rand,
  pick,
  withSeed,
  mesh,
  mat,
  mapped,
  flat,
  blob,
  box,
  cyl,
  group,
  panel,
  label,
} from './kit.js';

// Repeating interlock, one horizontal and one vertical unit per four cells.
// The course continues across both kerbs and stops at the service lane drains.
export function pavers(red) {
  const colors = red
    ? ['#ae7d67', '#aa745e', '#b37d66', '#a67762', '#af7b62', '#9d705f']
    : ['#9f9887', '#9a9486', '#a19b8c', '#adaa98', '#a49d90', '#a39e8b'];
  return canvas(512, 512, (c, w, h) => {
    c.fillStyle = red ? '#674f44' : '#716e64';
    c.fillRect(0, 0, w, h);
    for (let j = -1; j < 16; j++)
      for (let i = -1; i < 16; i++) {
        const k = (i - j + 16) % 4;
        if (k !== 0 && k !== 3) continue;
        const x = i * 32 + 1,
          y = j * 32 + 1,
          a = k === 0 ? 62 : 30,
          b = k === 0 ? 30 : 62;
        c.fillStyle = pick(colors);
        c.fillRect(x, y, a, b);
        c.strokeStyle = '#ede3d567';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x, y + b - 1);
        c.lineTo(x, y);
        c.lineTo(x + a - 1, y);
        c.stroke();
      }
    grain(c, w, h, 47);
  });
}

// The aerial view resolves the disc and an interior lozenge, but not the
// exact joints of the inlay. Draw the courses on one surface to avoid flicker.
function medallion() {
  return canvas(768, 768, (c, w, h) => {
    c.fillStyle = '#67645e';
    c.fillRect(0, 0, w, h);
    c.translate(384, 384);
    for (let i = 0; i < 18; i++) {
      const n = 6 * (i + 1),
        radius = 10 + i * 22;
      c.lineWidth = 21;
      for (let j = 0; j < n; j++) {
        c.strokeStyle = pick(['#716e6b', '#686965', '#726f68', '#777169', '#6d6a65']);
        c.beginPath();
        c.arc(0, 0, radius, (TAU * j) / n + 0.002, (TAU * (j + 1)) / n);
        c.stroke();
      }
    }
    for (const [r, width, col] of [
      [378, 13, '#585952'],
      [344, 5, '#918476'],
      [216, 6, '#58544d'],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 0.38;
    c.rotate(PI / 4);
    for (const [a, col] of [
      [454, '#534e49'],
      [425, '#897765'],
      [292, '#585852'],
    ]) {
      c.lineWidth = 5;
      c.strokeStyle = col;
      c.strokeRect(-a / 2, -a / 2, a, a);
    }
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 2);
      c.fillStyle = '#89756770';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(136, 136);
      c.lineTo(0, 77);
      c.fill();
      c.fillStyle = '#4d514f58';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(136, 136);
      c.lineTo(77, 0);
      c.fill();
    }
    grain(c, w, h, 62);
  });
}

function crossingBoard(g, obstacle) {
  // Keep the plaza board off the I ❤ NTCUST landmark. The 2019 photos show
  // stone planters and hedges beside the letters, not this sign.
  // 2019 and 2022 photos keep the landmark clear. The plaza board sits further
  // into the garden, past the first mosaic bay.
  const x = 9.4,
    z = -36.8;
  const b = group(g, x, 0, z);
  for (const side of [-1, 1]) {
    box(b, side * 2.02, 1.05, 0, 0.07, 2.1, 0.067, 0x85877e);
    box(b, side * 2.02, 0.098, 0, 0.27, 0.12, 0.72, 0x9d998f);
  }
  box(b, 0, 1.41, 0, 4.28, 1.48, 0.092, 0xb8b8b0);
  panel(
    b,
    0,
    1.41,
    0.049,
    4.19,
    1.395,
    label('花園廣場', '#f4f2e9', '#245082', 3, {
      scale: 0.34,
    })
  );
  box(b, 0, 0.78, 0.052, 4.19, 0.067, 0.01, 0x6cabb5);
  obstacle(x, z, 4.28, 0.42, 2.15);
  blob(g, x, z, 6.2, 1.48, 0.58, 0.074);
}

export function gatePaving(g, obstacle) {
  withSeed(1291919, () => {
    const grey = pavers(false),
      red = pavers(true);
    const surface = (x, z, w, d, y, t) => flat(g, x, y, z, w, d, mapped(t, w / 2.56, d / 2.56));
    // Keep the side roads open all the way to the west and east arcades.
    surface(-1.3, -12.2, 54.34, 5.52, 0.052, grey);
    surface(0, -5.67, 19.16, 7.54, 0.052, grey);
    // 2019 landmark photos show irregular mosaic stone under the I ❤ NTCUST letters.
    const mosaic = canvas(512, 512, (c, w, h) => {
      c.fillStyle = '#b7b1a8';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const x = rand(0, w),
          y = rand(0, h),
          rw = rand(10, 28),
          rh = rand(8, 22);
        c.fillStyle = pick(['#cfc8be', '#b3aca3', '#d8d1c6', '#a79f96', '#c2bbb1']);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + rw, y + rand(-3, 3));
        c.lineTo(x + rw + rand(-4, 4), y + rh);
        c.lineTo(x + rand(-3, 3), y + rh);
        c.closePath();
        c.fill();
      }
      grain(c, w, h, 28);
    });
    flat(g, 0.15, 0.060, -10.6, 12.4, 8.4, mapped(mosaic, 4.2, 2.8));
    // 2019 landmark photos show stone planters and clipped shrubs on both sides.
    for (const s of [-1, 1]) {
      const px = 0.15 + s * 5.15;
      cyl(g, px, 0.34, -11.55, 0.62, 0.68, 0.68, 0x9a958c, 16);
      cyl(g, px, 0.70, -11.55, 0.66, 0.66, 0.08, 0x3f3c38, 16);
      cyl(g, px, 0.08, -11.55, 0.70, 0.72, 0.16, 0x3f3c38, 16);
      blob(g, px, -11.55, 0.52, 0.52, 0.46, 0x1d4328);
      blob(g, px + 0.18, -11.42, 0.34, 0.32, 0.30, 0x24532e);
      blob(g, px - 0.16, -11.68, 0.30, 0.28, 0.26, 0x173820);
      obstacle(px, -11.55, 1.36, 1.36, 1.42);
    }
    surface(0, -19.975, 8.68, 10.03, 0.056, red);
    for (const s of [-1, 1]) {
      flat(g, s * 4.29, 0.062, -19.975, 0.1, 10.03, 0x786255);
      flat(g, s * 4.16, 0.062, -19.975, 0.155, 10.03, 0xbaa289);
      flat(g, 0, 0.062, -19.975 + s * 4.97, 8.12, 0.09, 0x776557);
      flat(g, s * 15.15, 0.058, -14.944, 21.54, 0.102, 0xcac0ac);
      flat(g, s * 15.15, 0.058, -9.49, 21.54, 0.1, 0xc2b9a7);
      flat(g, 0, 0.06, -0.79 + s * 0.068, 18.94, 0.027, 0x635f55);
      blob(g, 11.53 * s, -8.24, 8.68, 8.72, 0.5, 0.079);
    }
    const circle = mesh(
      g,
      new T.CircleGeometry(3.455, 96),
      mat(0xffffff, { map: medallion() }),
      0,
      0.063,
      -19.93
    );
    circle.rotation.x = -PI / 2;
    const grate = canvas(512, 64, (c, w, h) => {
      c.fillStyle = '#797770';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 24; j++) {
        const x = (j * w) / 24;
        c.fillStyle = '#b4aea1';
        c.fillRect(x, 4, 13, 56);
        c.fillStyle = '#403e39';
        c.fillRect(x, 4, 11, 54);
      }
      c.fillStyle = '#6f706a';
      c.fillRect(0, 29, w, 5);
      c.fillStyle = '#464645';
      c.fillRect(0, 0, 3, h);
      grain(c, w, h, 21);
    });
    flat(g, 0, 0.063, -1.933, 19.16, 0.235, mapped(grate, 13, 1));
    for (const z of [-2.077, -1.787]) flat(g, 0, 0.063, z, 19.16, 0.053, 0xa8a79e);
    // The uphill and lateral walks meet on the pale side of the brick joint.
    for (const side of [-1, 1]) {
      const x = side * 16.44;
      flat(g, x, 0.064, -14.854, 23.96, 0.084, 0xede7d6);
      flat(g, x, 0.062, -9.58, 23.8, 0.052, 0x827a6b);
      const branch = side < 0 ? -28.3 : 25.65;
      flat(g, branch, 0.071, -12.184, 5.34, 0.237, mapped(grate, 4.6, 1), PI / 2);
      for (const t of [-1, 1]) flat(g, branch + t * 0.142, 0.071, -12.184, 0.037, 5.34, 0xb6ac99);
    }
    crossingBoard(g, obstacle);
  });
}
