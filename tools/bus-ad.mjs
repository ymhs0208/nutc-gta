// Generate the three local advertising textures and a full-size poster.
// Illustrated campus artwork only: no photographs and no cutout portraits.
import { writeFileSync, mkdirSync } from 'node:fs';
import { browser } from './browser.mjs';
const b = await browser();
try {
  const page = await b.newPage({ offline: true });
  const artwork = await page.evaluate(async () => {
    const ink = '#091844',
      ivory = '#fffcef',
      sun = '#ffdf24',
      aqua = '#46ebec';
    const font = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
    const make = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c.getContext('2d');
    };
    function art(w, h, type) {
      const c = make(w * 2, h * 2);
      c.scale(2, 2);
      c.imageSmoothingQuality = 'high';
      const poster = type === 'rear',
        long = type === 'street';
      const PI = Math.PI;
      function poly(pts, color) {
        c.beginPath();
        for (const p of pts) c.lineTo(...p);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      }
      function circle(x, y, r, color) {
        c.beginPath();
        c.arc(x, y, r, 0, 2 * PI);
        c.fillStyle = color;
        c.fill();
      }
      function line(x, y, x2, y2, width, color) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x2, y2);
        c.stroke();
      }
      function burst(x, y, size, color) {
        c.save();
        c.translate(x, y);
        c.transform(1, 0, -0.2, 1, 0, 0);
        poly(
          [
            [0, -size],
            [size * 0.19, -size * 0.19],
            [size * 0.83, 0],
            [size * 0.19, size * 0.19],
            [0, size],
            [-size * 0.19, size * 0.19],
            [-size * 0.83, 0],
            [-size * 0.19, -size * 0.19],
          ],
          color
        );
        c.restore();
      }
      function text(t, x, y, px, color, face = font, weight = 900, align = 'left', edge = 0) {
        c.font = weight + ' ' + px + 'px ' + face;
        c.textAlign = align;
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.fillStyle = color;
        if (edge) {
          c.lineWidth = edge;
          c.strokeStyle = color;
          c.strokeText(t, x, y);
        }
        c.fillText(t, x, y);
      }
      // Layered display lettering. Narrow the full-width punctuation optically.
      function headline(t, x, y, width, size, tilt) {
        const a = [...t];
        const total = a.reduce((v, ch) => v + (ch === '，' ? 0.43 : ch === '！' ? 0.46 : 1), 0);
        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        c.transform(width / (size * total), 0, -0.152, 1, 0, 0);
        for (const [dy, stroke, col] of [
          [size * 0.072, 0.105, ink],
          [0, 0.101, ink],
          [0, 0.023, null],
        ]) {
          let pos = 0;
          for (const ch of a) {
            const step = ch === '，' ? 0.43 : ch === '！' ? 0.46 : 1;
            const color = col ?? ('同學，'.includes(ch) ? ivory : sun);
            const px = (pos + step / 2) * size;
            if (ch === '，') {
              c.save();
              c.translate(px, dy + size * 0.265);
              c.rotate(0.18);
              const r = size * (0.101 + stroke / 2);
              circle(0, 0, r, color);
              poly(
                [
                  [-r * 0.87, -r * 0.17],
                  [r * 0.98, 0],
                  [-r * 0.05, r * 1.48],
                  [-r * 0.73, r * 1.48],
                ],
                color
              );
              c.restore();
            } else if (ch === '！') {
              const d = size * (0.086 + stroke * 0.5);
              poly(
                [
                  [px - d, dy - size * (0.43 + stroke / 2)],
                  [px + d, dy - size * (0.43 + stroke / 2)],
                  [px + d * 0.71, dy + size * (0.114 + stroke / 2)],
                  [px - d * 0.71, dy + size * (0.114 + stroke / 2)],
                ],
                color
              );
              circle(px, dy + size * 0.3, d, color);
            } else text(ch, px, dy, size, color, font, 900, 'center', size * stroke);
            pos += step;
          }
        }
        c.restore();
      }
      // Flat campus scene inside the yellow disc. No people and no photographs.
      function illustrated() {
        const curb = !poster && !long;
        const left = Math.max(16, cx - rad + 28);
        const right = Math.min(w - 20, cx + rad - 20, poster ? 740 : curb ? 400 : 470);
        const ground = poster ? h * 0.66 : h * 0.74;
        const bh = poster ? 220 : curb ? h * 0.38 : h * 0.42;
        const bw = Math.min((right - left) * 0.78, bh * 2.55);
        const bx = left + 8;
        const by = ground - bh;
        const u = bh / 28;
        c.save();
        c.beginPath();
        c.arc(cx, cy, rad - 4, 0, PI * 2);
        c.clip();
        circle(cx + rad * 0.22, cy - rad * 0.55, u * 5.4, '#fff6c4');
        circle(cx + rad * 0.22, cy - rad * 0.55, u * 3.2, sun);
        function tower(x, tw, th, color) {
          const top = ground - th;
          c.fillStyle = color;
          c.fillRect(x, top, tw, th);
          c.fillStyle = ink;
          c.fillRect(x - u * 0.35, top, tw + u * 0.7, u * 0.7);
          const cols = tw > u * 16 ? 3 : 2;
          const rows = Math.max(2, Math.round(th / (u * 7)));
          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              c.globalAlpha = (row + col) % 2 ? 0.95 : 0.5;
              c.fillStyle = (row + col) % 2 ? '#d8fffb' : aqua;
              c.fillRect(
                x + tw * (0.14 + (col * 0.72) / cols),
                top + u * 1.8 + row * (th * 0.72 / rows),
                tw * 0.16,
                Math.min(u * 1.7, th * 0.16)
              );
            }
          }
          c.globalAlpha = 1;
        }
        const skyline = poster
          ? [
              [left + 20, 150, 390, '#123ea8'],
              [left + 170, 120, 500, '#0b2d86'],
              [left + 300, 180, 300, '#1a52d4'],
              [left + 490, 130, 420, '#0e348f'],
            ]
          : [
              [left + 4, u * 12, u * 20, '#123ea8'],
              [left + u * 13, u * 9, u * 28, '#0b2d86'],
              [left + u * 24, u * 14, u * 16, '#1a52d4'],
            ];
        for (const [x, tw, th, color] of skyline) tower(x, tw, th, color);
        const gx = bx + bw * (poster ? 0.06 : 0.16);
        const gateTop = by - u * (poster ? 8 : 2);
        c.fillStyle = ivory;
        c.fillRect(gx, gateTop, u * 1.5, ground - gateTop);
        c.fillRect(gx + u * 10, gateTop, u * 1.5, ground - gateTop);
        c.fillStyle = sun;
        c.fillRect(gx - u * 0.8, gateTop, u * 13.1, u * 1.8);
        c.fillStyle = ink;
        c.fillRect(gx - u * 0.8, gateTop + u * 1.6, u * 13.1, u * 0.7);
        function tree(x, s) {
          c.fillStyle = '#0b5b3a';
          c.fillRect(x - u * 0.55 * s, ground - u * 8 * s, u * 1.1 * s, u * 8 * s);
          circle(x, ground - u * 10 * s, u * 4.4 * s, '#129a62');
          circle(x - u * 2.6 * s, ground - u * 12 * s, u * 3.1 * s, '#1ec98a');
          circle(x + u * 2.2 * s, ground - u * 8.6 * s, u * 2.6 * s, '#0c7a48');
        }
        tree(bx + u * 6, 0.85);
        tree(bx + bw * 0.48, 0.7);
        c.fillStyle = '#f3e2a2';
        c.fillRect(left - 40, ground - u * 0.8, right - left + 80, u * 2.2);
        c.fillStyle = '#10245c';
        c.fillRect(left - 40, ground + u * 1.1, right - left + 80, u * 8);
        c.fillStyle = aqua;
        for (let x = left; x < right; x += u * 10) c.fillRect(x, ground + u * 4.4, u * 4.6, u * 0.7);
        c.fillStyle = '#08143355';
        c.beginPath();
        c.ellipse(bx + bw * 0.52, ground + u * 1.6, bw * 0.42, u * 1.1, 0, 0, PI * 2);
        c.fill();
        c.beginPath();
        const rr = u * 2.4;
        c.moveTo(bx + rr, by);
        c.lineTo(bx + bw - rr * 1.5, by);
        c.quadraticCurveTo(bx + bw, by, bx + bw, by + rr * 1.4);
        c.lineTo(bx + bw, by + bh - rr);
        c.quadraticCurveTo(bx + bw, by + bh, bx + bw - rr, by + bh);
        c.lineTo(bx + rr, by + bh);
        c.quadraticCurveTo(bx, by + bh, bx, by + bh - rr);
        c.lineTo(bx, by + rr);
        c.quadraticCurveTo(bx, by, bx + rr, by);
        c.closePath();
        c.fillStyle = ivory;
        c.fill();
        c.lineWidth = Math.max(1.6, u * 0.45);
        c.strokeStyle = ink;
        c.lineJoin = 'round';
        c.stroke();
        c.fillStyle = '#d5e2f2';
        c.fillRect(bx + u * 1.1, by + bh * 0.7, bw - u * 2.2, bh * 0.18);
        c.fillStyle = '#10245c';
        c.fillRect(bx + u * 2, by + u * 2.6, bw - u * 16, u * 8.4);
        for (let i = 0; i < 4; i++) {
          c.fillStyle = i % 2 ? '#bffaf4' : aqua;
          c.fillRect(bx + u * (3.4 + i * 9.4), by + u * 3.5, u * 7, u * 6.4);
        }
        c.fillStyle = '#d7fffb';
        c.fillRect(bx + bw - u * 13.2, by + u * 2.8, u * 7.2, bh - u * 6.4);
        c.fillStyle = aqua;
        c.fillRect(bx + bw - u * 9.8, by + u * 2.8, u * 0.55, bh - u * 6.4);
        c.fillStyle = ink;
        c.fillRect(bx + bw - u * 14.4, by + u * 0.9, u * 11, u * 2.1);
        text('6', bx + bw - u * 8.8, by + u * 2, u * 1.8, sun, 'Arial', 900, 'center');
        for (const wx of [bx + u * 8, bx + bw - u * 14]) {
          circle(wx, by + bh - u * 0.4, u * 4.3, ink);
          circle(wx, by + bh - u * 0.4, u * 2.5, '#dfe7f1');
          circle(wx, by + bh - u * 0.4, u * 1.05, sun);
        }
        circle(bx + bw - u * 1.3, by + bh * 0.6, u * 1.15, sun);
        circle(bx + u * 1.4, by + bh * 0.56, u * 1, '#ff5a4a');
        circle(bx + bw * 0.42, by + bh * 0.78, u * 3.3, ink);
        circle(bx + bw * 0.42, by + bh * 0.78, u * 2.55, sun);
        text('6', bx + bw * 0.42, by + bh * 0.78 + u * 0.25, u * 3.8, ink, 'Arial', 900, 'center');
        if (!poster) {
          for (let i = 0; i < 3; i++) {
            const x0 = bx + bw + u * (1.6 + i * 3.6);
            const y0 = by + bh * 0.42;
            poly(
              [
                [x0, y0 - u * 1.5],
                [x0 + u * 3.4, y0],
                [x0, y0 + u * 1.5],
                [x0 + u * 1, y0],
              ],
              i === 1 ? ivory : aqua
            );
          }
        }
        c.restore();
      }
      function brand(x, y, s) {
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        c.transform(1, 0, -0.18, 1, 0, 0);
        for (let j = 0; j < 3; j++)
          poly(
            [
              [j * 17, -14],
              [j * 17 + 11, -14],
              [j * 17 + 19, 0],
              [j * 17 + 11, 14],
              [j * 17, 14],
              [j * 17 + 8, 0],
            ],
            j === 2 ? sun : aqua
          );
        text('NUTC DRIVE', 68, 2, 34, ivory, 'Arial', 900, 'left', 1.1);
        c.restore();
      }
      function route(x, y, s) {
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        const track = [102, 339, 578];
        line(101, 0, 579, 0, 8, aqua);
        for (let i = 0; i < 3; i++) {
          const xx = track[i];
          circle(xx, 0, i === 1 ? 20 : 15, ink);
          circle(xx, 0, i === 1 ? 13 : 9, i === 1 ? sun : ivory);
          text(
            ['臺中公園', '臺中科大', '中友百貨'][i],
            xx,
            50,
            39,
            i === 1 ? sun : ivory,
            font,
            800,
            'center',
            1
          );
        }
        c.restore();
      }
      function badge(x, y, r) {
        c.save();
        c.translate(x, y);
        c.scale(r / 100, r / 100);
        c.rotate(-0.062);
        circle(3, 6, 103, ink);
        circle(0, 0, 100, ivory);
        circle(0, 0, 91, ink);
        circle(0, 0, 83, sun);
        text('6', 0, 9, 157, ink, 'Arial', 900, 'center', 4);
        c.restore();
      }
      const bg = c.createLinearGradient(0, h, w * 0.38, 0);
      bg.addColorStop(0, '#0d2589');
      bg.addColorStop(0.65, '#063bce');
      bg.addColorStop(1, '#1555ef');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      // Halftone, rushing lines, and a warm circle behind the campus illustration.
      const cx = poster ? 306 : 166,
        cy = h * 0.48,
        rad = poster ? 560 : 292;
      for (let j = 0; j < 18; j++) {
        const a = (j * PI) / 9;
        const ray = (d) => [cx + Math.cos(d) * w * 2, cy + Math.sin(d) * w * 2];
        poly([[cx, cy], ray(a), ray(a + 0.129)], '#071daf47');
      }
      const cell = poster ? 23 : 13;
      for (let x = 0; x < w; x += cell)
        for (let y = 0; y < h; y += cell) {
          const rr = Math.hypot((x - w) / h, (y - h * 0.05) / h);
          if (rr < 1.3) circle(x, y, cell * (1.32 - rr) * 0.31, '#03259785');
        }
      circle(cx, cy, rad + 26, ink);
      circle(cx, cy, rad + 17, ivory);
      circle(cx, cy, rad, sun);
      c.save();
      c.beginPath();
      c.arc(cx, cy, rad, 0, PI * 2);
      c.clip();
      for (let x = 0; x < cx + rad; x += cell)
        for (let y = 0; y < h; y += cell) {
          const d = Math.hypot(x - cx, y - cy) / rad;
          if (d > 0.5) circle(x, y, (d - 0.5) * cell * 0.69, '#ff9d23');
        }
      c.restore();
      const q = poster ? 1 : 0.49;
      for (const [at, len, thick, color] of [
        [0.18, 0.43, 14, aqua],
        [0.21, 0.36, 6, ivory],
        [0.765, 0.38, 10, aqua],
        [0.8, 0.32, 22, aqua],
        [0.836, 0.42, 8, ivory],
      ]) {
        poly(
          [
            [w - w * len, at * h],
            [w, at * h - 81 * q],
            [w, at * h - 81 * q + q * thick],
          ],
          color
        );
      }
      if (poster) {
        // 16:9 rear panel. The finger lands just before the gold second line.
        poly(
          [
            [0, 977],
            [w, 792],
            [w, h],
            [0, h],
          ],
          ink
        );
        poly(
          [
            [0, 944],
            [w, 769],
            [w, 795],
            [0, 980],
          ],
          aqua
        );
        brand(1498, 107, 1.21);
        burst(844, 102, 57, ivory);
        burst(912, 46, 26, aqua);
        burst(1786, 345, 76, ivory);
        burst(1844, 255, 33, sun);
        illustrated();
        headline('同學，', 819, 334, 641, 273, -0.095);
        headline('這班啦！', 979, 640, 884, 269, -0.088);
        badge(840, 902, 128);
        route(1035, 898, 1.21);
        for (let j = 0; j < 3; j++) {
          const a = 4.9 + j * 0.445;
          const f = (k) => [589 + Math.cos(a) * k, 401 + Math.sin(a) * k];
          line(...f(62), ...f(124 - j * 6), 19, ink);
        }
      } else {
        const edge = long ? 1884 : w + 20;
        if (long) {
          poly(
            [
              [edge + 67, 0],
              [w, 0],
              [w, h],
              [edge - 80, h],
            ],
            ink
          );
          poly(
            [
              [edge + 22, 0],
              [edge + 42, 0],
              [edge - 103, h],
              [edge - 123, h],
            ],
            aqua
          );
          badge(2048, 201, 135);
          brand(2216, 100, 1.26);
          text('臺中科大', 2392, 215, 88, ivory, font, 900, 'center', 2);
          text('SANMIN    /    TAICHUNG', 2390, 309, 29, aqua, 'Arial', 800, 'center');
        }
        illustrated();
        burst(350, 68, 49, ivory);
        burst(420, 103, 22, sun);
        const total = long ? 1284 : 1090;
        headline('同學，這班啦！', 536, long ? 220 : 204, total, long ? 224 : 192, -0.046);
        if (!long) {
          brand(1305, 327, 1.04);
          badge(445, 92, 66);
          poly(
            [
              [564, 355],
              [1271, 327],
              [1260, 345],
              [553, 372],
            ],
            aqua
          );
        } else {
          poly(
            [
              [631, 365],
              [1721, 324],
              [1702, 348],
              [606, 379],
            ],
            aqua
          );
          burst(539, 70, 43, ivory);
          burst(600, 44, 21, aqua);
        }
      }
      return c.canvas;
    }
    const result = {};
    for (const [type, w, h, tw, th] of [
      ['rear', 1920, 1080, 1280, 720],
      ['street', 2640, 400, 1980, 300],
      ['curb', 1680, 400, 1512, 360],
    ]) {
      const raw = art(w, h, type);
      const mount = make(tw, th);
      mount.imageSmoothingEnabled = true;
      mount.imageSmoothingQuality = 'high';
      mount.drawImage(raw, 0, 0, tw, th);
      result[type] = mount.canvas.toDataURL('image/jpeg', 0.946).split(',')[1];
      result[type + 'Full'] = raw.toDataURL('image/png').split(',')[1];
    }
    return result;
  });
  mkdirSync('src/bus-ad', { recursive: true });
  for (const type of ['rear', 'street', 'curb']) {
    writeFileSync('src/bus-ad/' + type + '.jpg', Buffer.from(artwork[type], 'base64'));
    writeFileSync('NUTC-Ad-' + type + '.png', Buffer.from(artwork[type + 'Full'], 'base64'));
  }
} finally {
  await b.close();
}
