"""Bake plaque, cover, paper, stone, wood, and basketball textures."""

from __future__ import annotations

import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_PATH = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_TC_INDEX = 3


def font(size):
    return ImageFont.truetype(FONT_PATH, int(size), index=FONT_TC_INDEX)


def bake_library_sign(path):
    """Orange 圖書館 LIBRARY header matching the Zhongshang 1F entrance photo."""
    image = Image.new("RGB", (2048, 280), (214, 92, 28))
    draw = ImageDraw.Draw(image)
    serif_path = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
    cjk = ImageFont.truetype(serif_path, 138, index=FONT_TC_INDEX) if os.path.exists(serif_path) else font(138)
    latin = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf", 118)
    # The 2013 entrance photo spaces the three Chinese characters across the left half.
    for index, char in enumerate("圖書館"):
        draw.text((120 + index * 210, 140), char, font=cjk, fill=(42, 28, 22), anchor="mm")
    draw.text((1928, 140), "LIBRARY", font=latin, fill=(42, 28, 22), anchor="rm")
    image.save(path)
    print("baked", path, image.size)


def bake_mark100(path):
    """Centenary 100 mark from the 2019 landmark photos.

    Thick 1, two overlapping rings, blue-to-cyan fill, white rim, diamond badge.
    """
    w, h = 2048, 1180
    image = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    pix = image.load()
    # 2019 photos: the two zeros overlap into an infinity-like 00, and the
    # campus diamond sits in the join. The 1 is a thick bar with a short flag.
    cy, r_out, r_in = 590, 418, 196
    cx1, cx2 = 980, 1568
    one_x0, one_x1 = 286, 452
    one_y0, one_y1 = 214, 1036
    flag = [(96, 214), (452, 214), (452, 328), (286, 328), (96, 498)]

    def gradient(x):
        t = max(0.0, min(1.0, (x - 120) / 1580.0))
        # Left ring stays deep blue; the right ring turns cyan, matching the photos.
        return (int(8 + 22 * t), int(42 + 168 * t), int(158 + 42 * t), 255)

    def in_poly(x, y, pts):
        n = len(pts)
        inside = False
        j = n - 1
        for i in range(n):
            xi, yi = pts[i]
            xj, yj = pts[j]
            if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi):
                inside = not inside
            j = i
        return inside

    def in_one(x, y, grow=0):
        body = one_x0 - grow <= x <= one_x1 + grow and one_y0 - grow <= y <= one_y1 + grow
        grown_flag = [
            (flag[0][0] - grow, flag[0][1] - grow),
            (flag[1][0] + grow, flag[1][1] - grow),
            (flag[2][0] + grow, flag[2][1] + grow),
            (flag[3][0], flag[3][1] + grow),
            (flag[4][0] - grow, flag[4][1] + grow),
        ]
        return body or in_poly(x, y, grown_flag if grow else flag)

    def dist(x, y, cx):
        return math.hypot(x - cx, y - cy)

    rim_w = 28
    for y in range(h):
        for x in range(w):
            d1, d2 = dist(x, y, cx1), dist(x, y, cx2)
            hole = d1 <= r_in or d2 <= r_in
            fill = (not hole) and (in_one(x, y) or d1 <= r_out or d2 <= r_out)
            rim = (not fill) and (
                ((not hole) and (in_one(x, y, rim_w) or r_out < d1 <= r_out + rim_w or r_out < d2 <= r_out + rim_w))
                or (hole and (r_in - rim_w <= d1 < r_in or r_in - rim_w <= d2 < r_in))
            )
            if fill:
                pix[x, y] = gradient(x)
            elif rim:
                pix[x, y] = (248, 248, 246, 255)

    draw = ImageDraw.Draw(image)
    dx, dy, s = 1368, 590, 156
    draw.polygon([(dx, dy - s), (dx + s, dy), (dx, dy + s), (dx - s, dy)], fill=(248, 248, 246, 255))
    inner = 112
    draw.polygon([(dx, dy - inner), (dx + inner, dy), (dx, dy + inner), (dx - inner, dy)], fill=(18, 52, 124, 255))
    core = 58
    draw.polygon([(dx, dy - core), (dx + core, dy), (dx, dy + core), (dx - core, dy)], fill=(248, 248, 246, 255))
    draw.rectangle((dx - 28, dy - 8, dx + 28, dy + 8), fill=(18, 52, 124, 255))
    draw.rectangle((dx - 8, dy - 28, dx + 8, dy + 28), fill=(18, 52, 124, 255))
    image.save(path)
    print("baked", path, image.size)


def bake_sign(path, text, size, fill, background, padding):
    face = font(size)
    fill_rgb = tuple(int(v) for v in fill.split(","))
    bg_rgb = tuple(int(v) for v in background.split(","))
    pad = int(padding)
    dummy = Image.new("RGB", (8, 8))
    box = ImageDraw.Draw(dummy).textbbox((0, 0), text, font=face)
    image = Image.new("RGB", (box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2), bg_rgb)
    draw = ImageDraw.Draw(image)
    x = pad - box[0]
    y = pad - box[1]
    draw.text((x, y), text, font=face, fill=fill_rgb)
    image.save(path)
    print("baked", path, image.size)


def bake_plaque(path, text, size, fill, background, padding):
    face = font(size)
    fill_rgb = tuple(int(v) for v in fill.split(","))
    bg_rgb = tuple(int(v) for v in background.split(","))
    pad = int(padding)
    dummy = Image.new("RGB", (8, 8))
    box = ImageDraw.Draw(dummy).textbbox((0, 0), text, font=face)
    image = Image.new("RGB", (box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2), bg_rgb)
    draw = ImageDraw.Draw(image)
    x = pad - box[0]
    y = pad - box[1]
    draw.rectangle((4, 4, image.size[0] - 5, image.size[1] - 5), outline=(168, 128, 46), width=2)
    draw.rectangle((8, 8, image.size[0] - 9, image.size[1] - 9), outline=(214, 176, 78), width=3)
    draw.text((x + 2, y + 3), text, font=face, fill=(6, 10, 18))
    draw.text((x - 1, y - 1), text, font=face, fill=(255, 230, 150))
    draw.text((x, y), text, font=face, fill=fill_rgb)
    image.save(path)
    print("baked", path, image.size)


def bake_basketball(path):
    width, height = 1024, 512
    image = Image.new("RGB", (width, height), (214, 92, 28))
    pix = image.load()
    rng = random.Random(7)
    for y in range(height):
        for x in range(width):
            pebble = 22 if ((x * 13 + y * 7) % 11) < 3 else 0
            grain = int(8 * math.sin(x * 0.41 + y * 0.23) + 5 * math.sin(y * 0.57))
            n = rng.randint(-8, 8) - pebble + grain
            pix[x, y] = (
                max(0, min(255, 214 + n)),
                max(0, min(255, 92 + n // 2)),
                max(0, min(255, 28 + n // 3)),
            )
    draw = ImageDraw.Draw(image)
    seam = (22, 14, 10)
    highlight = (168, 78, 28)

    def stroke(points, width_px):
        draw.line(points, fill=highlight, width=width_px + 4)
        draw.line(points, fill=seam, width=width_px)

    stroke([(0, height // 2), (width, height // 2)], 10)
    stroke([(width // 2, 0), (width // 2, height)], 10)
    stroke([(0, 0), (0, height)], 10)
    stroke([(width - 1, 0), (width - 1, height)], 10)
    for sign in (-1, 1):
        points = []
        for x in range(width):
            t = x / width * math.tau
            y = height / 2 + sign * math.sin(t) * height * 0.30
            points.append((x, y))
        stroke(points, 9)
    image.save(path)
    print("baked", path, image.size)


def bake_basketball_normal(path, source):
    color = Image.open(source).convert("RGB")
    width, height = color.size
    pix = color.load()
    height_map = [[0.0] * width for _ in range(height)]
    for y in range(height):
        for x in range(width):
            r, g, b = pix[x, y]
            # Dark seams sit in a groove; the pebble grain stays shallow.
            height_map[y][x] = (r * 0.45 + g * 0.35 + b * 0.20) / 255.0
    normal = Image.new("RGB", (width, height))
    out = normal.load()
    strength = 9.2
    for y in range(height):
        for x in range(width):
            left = height_map[y][(x - 1) % width]
            right = height_map[y][(x + 1) % width]
            up = height_map[(y - 1) % height][x]
            down = height_map[(y + 1) % height][x]
            dx = (left - right) * strength
            dy = (up - down) * strength
            dz = 1.0
            length = math.sqrt(dx * dx + dy * dy + dz * dz)
            out[x, y] = (
                int((dx / length * 0.5 + 0.5) * 255),
                int((dy / length * 0.5 + 0.5) * 255),
                int((dz / length * 0.5 + 0.5) * 255),
            )
    normal = normal.resize((512, 256), Image.Resampling.LANCZOS)
    normal.save(path, optimize=True)
    print("baked", path, normal.size)


def _hash_noise(x, y, seed):
    n = math.sin(x * 127.1 + y * 311.7 + seed * 19.19) * 43758.5453
    return n - math.floor(n)


def _value_noise(x, y, seed):
    x0, y0 = math.floor(x), math.floor(y)
    fx, fy = x - x0, y - y0
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    n00 = _hash_noise(x0, y0, seed)
    n10 = _hash_noise(x0 + 1, y0, seed)
    n01 = _hash_noise(x0, y0 + 1, seed)
    n11 = _hash_noise(x0 + 1, y0 + 1, seed)
    nx0 = n00 * (1.0 - fx) + n10 * fx
    nx1 = n01 * (1.0 - fx) + n11 * fx
    return nx0 * (1.0 - fy) + nx1 * fy


def bake_stone(path, dark=False):
    """Mottled gray granite: irregular blotches and pits, without repeating waves."""
    rng = random.Random(11 if not dark else 23)
    base = (50, 48, 45) if dark else (86, 84, 80)
    size = 512
    image = Image.new("RGB", (size, size), base)
    pix = image.load()
    seed = 4.2 if not dark else 9.7
    for y in range(size):
        for x in range(size):
            coarse = _value_noise(x / 38.0, y / 38.0, seed)
            mid = _value_noise(x / 14.0, y / 14.0, seed + 2.0)
            fine = _value_noise(x / 4.8, y / 4.8, seed + 5.0)
            speck = rng.randint(-7, 7)
            pit = -16 if rng.random() < 0.014 else 0
            fleck = 12 if rng.random() < 0.012 else 0
            delta = int((coarse - 0.5) * 22 + (mid - 0.5) * 14 + (fine - 0.5) * 10) + speck + pit + fleck
            pix[x, y] = (
                max(0, min(255, base[0] + delta)),
                max(0, min(255, base[1] + delta - 1)),
                max(0, min(255, base[2] + delta - 2)),
            )
    image.save(path, optimize=True)
    print("baked", path, image.size)


def bake_wood(path, dark=False):
    """Quiet oak: long fibers and pores, without repeating barcode stripes."""
    rng = random.Random(19 if not dark else 29)
    size = 512
    base = (92, 54, 28) if dark else (148, 92, 48)
    image = Image.new("RGB", (size, size), base)
    pix = image.load()
    seed = 3.1 if not dark else 6.4
    for y in range(size):
        for x in range(size):
            wander = (_value_noise(x / 54.0, y / 140.0, seed) - 0.5) * 10.0
            fiber = _value_noise((x + wander) / 7.5, y / 86.0, seed + 1.7)
            fine = _value_noise((x + wander * 0.4) / 2.8, y / 42.0, seed + 4.2)
            pore = -10 if rng.random() < 0.018 else 0
            n = rng.randint(-3, 3)
            delta = int((fiber - 0.5) * 16 + (fine - 0.5) * 7) + pore + n
            pix[x, y] = (
                max(0, min(255, base[0] + delta)),
                max(0, min(255, base[1] + delta // 2)),
                max(0, min(255, base[2] + delta // 3)),
            )
    image.save(path, optimize=True)
    print("baked", path, image.size)


def bake_page(path, lines, footer):
    image = Image.new("RGB", (1024, 1280), (232, 220, 196))
    draw = ImageDraw.Draw(image)
    title = font(92)
    body = font(76)
    small = font(58)
    draw.rectangle((36, 36, 988, 1244), outline=(112, 84, 48), width=6)
    draw.rectangle((52, 52, 972, 1228), outline=(176, 146, 96), width=2)
    draw.text((88, 72), "國立臺中科技大學圖書館", font=small, fill=(48, 32, 16))
    draw.line([(88, 140), (936, 140)], fill=(148, 112, 62), width=3)
    y = 176
    for index, line in enumerate(lines):
        face = title if index == 0 else body
        draw.text((92, y), line, font=face, fill=(2, 2, 2), stroke_width=2, stroke_fill=(2, 2, 2))
        y += 122 if index == 0 else 112
        draw.line([(92, y - 22), (930, y - 22)], fill=(156, 128, 88), width=2)
    for extra in range(4):
        draw.line([(120, y), (860 - extra * 36, y)], fill=(196, 176, 146), width=3)
        y += 58
    draw.text((88, 1168), footer, font=small, fill=(92, 68, 40))
    image.save(path)
    print("baked", path, image.size)


def bake_page_edge(path):
    image = Image.new("RGB", (256, 256), (246, 236, 214))
    draw = ImageDraw.Draw(image)
    for y in range(0, 256, 6):
        shade = 118 if (y // 6) % 2 == 0 else 232
        draw.rectangle((0, y, 255, y + 2), fill=(shade, shade - 16, shade - 36))
        draw.rectangle((0, y + 3, 255, y + 5), fill=(250, 242, 222))
    image.save(path, optimize=True)
    print("baked", path, image.size)


def bake_cover(path, title, color):
    image = Image.new("RGB", (512, 512), color)
    pix = image.load()
    rng = random.Random(sum(color) + len(title))
    for y in range(512):
        for x in range(512):
            n = rng.randint(-7, 7)
            pix[x, y] = tuple(max(0, min(255, c + n)) for c in color)
    draw = ImageDraw.Draw(image)
    gold = (242, 206, 104)
    cream = (255, 236, 186)
    draw.rectangle((16, 16, 496, 496), outline=(92, 64, 22), width=4)
    draw.rectangle((22, 22, 490, 490), outline=gold, width=14)
    draw.rectangle((42, 42, 470, 470), outline=cream, width=4)
    draw.rectangle((50, 50, 462, 462), outline=(gold[0] - 28, gold[1] - 36, gold[2] - 18), width=2)
    face = font(108)
    box = draw.textbbox((0, 0), title, font=face)
    x = (512 - (box[2] - box[0])) / 2
    y = 188
    for dx, dy in ((-4, 0), (4, 0), (0, -4), (0, 4), (4, 4), (-3, 3)):
        draw.text((x + dx, y + dy), title, font=face, fill=(18, 12, 8))
    draw.text((x - 2, y - 3), title, font=face, fill=(255, 244, 210))
    draw.text((x, y), title, font=face, fill=cream)
    image.save(path, optimize=True)
    print("baked", path, image.size)


def bake_leaf(path, mid=False):
    width, height = 256, 256
    image = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    pix = image.load()
    rng = random.Random(41 if mid else 19)
    base = (40, 98, 42) if mid else (52, 118, 46)
    tip = (68, 132, 54) if mid else (86, 150, 62)
    vein = (20, 58, 26) if mid else (24, 68, 28)
    for y in range(height):
        v = 1.0 - (y + 0.5) / height
        half = 0.06 + 0.42 * (math.sin(max(0.0, min(1.0, v)) * math.pi) ** 0.78)
        if v < 0.08:
            half *= v / 0.08
        if v > 0.92:
            half *= (1.0 - v) / 0.08
        for x in range(width):
            u = (x + 0.5) / width * 2.0 - 1.0
            edge = abs(u) / max(half, 1e-4)
            if edge > 1.06:
                continue
            shade = 0.62 + 0.38 * (1.0 - edge * edge)
            lift = 0.22 * v
            noise = rng.randint(-4, 4)
            color = [
                int(base[i] * (1.0 - lift) + tip[i] * lift) for i in range(3)
            ]
            if abs(u) < 0.028:
                color = list(vein)
            elif abs(u) < 0.055:
                color = [int(c * 0.78 + vein[i] * 0.22) for i, c in enumerate(color)]
            else:
                # Side veins make each card read as a leaf instead of a green blob.
                vein_wave = abs(((v * 7.0) % 1.0) - 0.5)
                if vein_wave < 0.045 and edge < 0.82 and abs(u) > 0.08:
                    color = [int(c * 0.82 + vein[i] * 0.18) for i, c in enumerate(color)]
            rgb = tuple(max(0, min(255, int(c * shade) + noise)) for c in color)
            alpha = 255 if edge < 0.92 else int(255 * max(0.0, (1.06 - edge) / 0.14))
            pix[x, y] = (*rgb, alpha)
    image.save(path)
    print("baked", path, image.size)


def _leaf_sprite(length, width, color, rng):
    pad = 4
    image = Image.new("RGBA", (width + pad * 2, length + pad * 2), (0, 0, 0, 0))
    pix = image.load()
    vein = (max(0, color[0] - 28), max(0, color[1] - 46), max(0, color[2] - 18))
    tip = tuple(min(255, c + 22) for c in color)
    cx = (width + pad * 2) * 0.5
    for y in range(length + pad * 2):
        v = (y - pad) / max(length - 1, 1)
        if v < 0.0 or v > 1.0:
            continue
        half = width * 0.48 * (math.sin(max(0.0, min(1.0, v)) * math.pi) ** 0.70)
        if v < 0.10:
            half *= v / 0.10
        if v > 0.90:
            half *= (1.0 - v) / 0.10
        for x in range(width + pad * 2):
            u = abs(x + 0.5 - cx)
            if u > half:
                continue
            edge = u / max(half, 1e-4)
            shade = 0.70 + 0.30 * (1.0 - edge * edge)
            lift = 0.18 * v
            rgb = [int(color[i] * (1.0 - lift) + tip[i] * lift) for i in range(3)]
            if u < 1.15:
                rgb = list(vein)
            elif abs(((v * 6.0) % 1.0) - 0.5) < 0.05 and edge < 0.78 and u > 2.0:
                rgb = [int(rgb[i] * 0.84 + vein[i] * 0.16) for i in range(3)]
            noise = rng.randint(-3, 3)
            pix[x, y] = tuple(max(0, min(255, int(c * shade) + noise)) for c in rgb) + (255,)
    return image


def _boxwood_sprite(length, width, color, rng):
    """Small oval boxwood leaf with a pale midrib and darker rim."""
    pad = 3
    image = Image.new("RGBA", (width + pad * 2, length + pad * 2), (0, 0, 0, 0))
    pix = image.load()
    vein = (max(0, color[0] - 18), max(0, color[1] - 28), max(0, color[2] - 12))
    rim = (max(0, color[0] - 10), max(0, color[1] - 16), max(0, color[2] - 8))
    cx = (width + pad * 2) * 0.5
    cy = (length + pad * 2) * 0.5
    rx = width * 0.48
    ry = length * 0.48
    for y in range(length + pad * 2):
        for x in range(width + pad * 2):
            nx = (x + 0.5 - cx) / max(rx, 1e-4)
            ny = (y + 0.5 - cy) / max(ry, 1e-4)
            radial = nx * nx + ny * ny
            if radial > 1.0:
                continue
            shade = 0.78 + 0.22 * (1.0 - radial)
            rgb = [int(c * shade) for c in color]
            if abs(nx) < 0.16 and abs(ny) < 0.72:
                rgb = list(vein)
            elif radial > 0.72:
                rgb = [int(rgb[i] * 0.72 + rim[i] * 0.28) for i in range(3)]
            noise = rng.randint(-4, 4)
            pix[x, y] = tuple(max(0, min(255, c + noise)) for c in rgb) + (255,)
    return image


def bake_foliage(path):
    """Dense clipped-boxwood texture of small oval leaves, with a matching bump map."""
    size = 1024
    image = Image.new("RGB", (size, size), (22, 58, 28))
    rng = random.Random(41)
    stamps = []
    for _ in range(5200):
        stamps.append(
            (
                rng.randrange(size),
                rng.randrange(size),
                rng.randint(16, 28),
                rng.randint(10, 18),
                rng.uniform(0, math.tau),
                (
                    rng.randint(28, 52),
                    rng.randint(86, 138),
                    rng.randint(26, 48),
                ),
            )
        )
    for _ in range(2800):
        stamps.append(
            (
                rng.randrange(size),
                rng.randrange(size),
                rng.randint(10, 18),
                rng.randint(7, 12),
                rng.uniform(0, math.tau),
                (
                    rng.randint(24, 46),
                    rng.randint(74, 122),
                    rng.randint(22, 42),
                ),
            )
        )
    for x, y, length, width, angle, color in stamps:
        sprite = _boxwood_sprite(length, width, color, rng).rotate(
            math.degrees(angle), expand=True, resample=Image.Resampling.BICUBIC
        )
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                cx, cy = x + ox, y + oy
                if cx < -60 or cy < -60 or cx > size + 60 or cy > size + 60:
                    continue
                image.paste(sprite, (int(cx - sprite.size[0] / 2), int(cy - sprite.size[1] / 2)), sprite)
    image.save(path, optimize=True)
    bump = path.replace("foliage.png", "foliage-normal.png")
    if bump != path:
        bake_foliage_normal(bump, path)
    print("baked", path, image.size)


def bake_foliage_normal(path, source):
    color = Image.open(source).convert("RGB")
    width, height = color.size
    pix = color.load()
    height_map = [[(pix[x, y][1] * 0.7 + pix[x, y][0] * 0.2) / 255.0 for x in range(width)] for y in range(height)]
    normal = Image.new("RGB", (width, height))
    out = normal.load()
    strength = 6.4
    for y in range(height):
        for x in range(width):
            left = height_map[y][(x - 1) % width]
            right = height_map[y][(x + 1) % width]
            up = height_map[(y - 1) % height][x]
            down = height_map[(y + 1) % height][x]
            dx = (left - right) * strength
            dy = (up - down) * strength
            dz = 1.0
            length = math.sqrt(dx * dx + dy * dy + dz * dz)
            out[x, y] = (
                int((dx / length * 0.5 + 0.5) * 255),
                int((dy / length * 0.5 + 0.5) * 255),
                int((dz / length * 0.5 + 0.5) * 255),
            )
    normal = normal.resize((512, 512), Image.Resampling.LANCZOS)
    normal.save(path, optimize=True)
    print("baked", path, normal.size)


def main():
    cmd = sys.argv[1]
    if cmd == "--ball":
        bake_basketball(sys.argv[2])
    elif cmd == "--ball-normal":
        bake_basketball_normal(sys.argv[2], sys.argv[3])
    elif cmd == "--stone":
        bake_stone(sys.argv[2], dark=False)
    elif cmd == "--stone-dark":
        bake_stone(sys.argv[2], dark=True)
    elif cmd == "--wood":
        bake_wood(sys.argv[2])
    elif cmd == "--wood-dark":
        bake_wood(sys.argv[2], dark=True)
    elif cmd == "--page":
        side = sys.argv[3] if len(sys.argv) > 3 else "left"
        if side == "right":
            bake_page(
                sys.argv[2],
                ["閱覽區開放時間", "平日　08:10–17:00", "請保持安靜", "愛護館藏書冊", "本頁為線索展示"],
                "右頁　2",
            )
        else:
            bake_page(
                sys.argv[2],
                ["館藏目錄", "三民校區", "中商大樓一樓", "閱覽區書冊", "線索展示用內頁"],
                "左頁　1",
            )
    elif cmd == "--page-edge":
        bake_page_edge(sys.argv[2])
    elif cmd == "--leaf":
        bake_leaf(sys.argv[2], mid=len(sys.argv) > 3 and sys.argv[3] == "mid")
    elif cmd == "--foliage":
        bake_foliage(sys.argv[2])
    elif cmd == "--foliage-normal":
        bake_foliage_normal(sys.argv[2], sys.argv[3])
    elif cmd == "--cover":
        color = tuple(int(v) for v in sys.argv[4].split(","))
        bake_cover(sys.argv[2], sys.argv[3], color)
    elif cmd == "--sign":
        bake_sign(*sys.argv[2:8])
    elif cmd == "--library-sign":
        bake_library_sign(sys.argv[2])
    elif cmd == "--mark100":
        bake_mark100(sys.argv[2])
    else:
        bake_plaque(*sys.argv[1:7])


if __name__ == "__main__":
    main()
