#!/usr/bin/env python3
"""Art for the BladeRunner-2099 layout ("sunshine noir": Los Angeles 2099 as faded glory, built
from scarred shipping containers and torn cloth).

    uv run --with pillow --with numpy art/make_art.py <mods/bladerunner2099-header>

Writes into <dir>/art:
  stack.png           the window background: a stack of shipping containers, sun-faded and scarred,
                     in hard sun and long shadow, with torn tarps and awnings strung across them
  corrug.png         a container side's corrugation, as light and shade to lay over a flat paint
  scar-0..7.png      rust, bare steel and scrapes to lay over a panel (one per panel)
  rail.png           a dark scuffed steel rail (pane headers)
  bay-<name>.png     the bays' own walls: dark container steel (oxide: records, teal: memory,
                     slate: the sign), with a bar of sun through a grating
  banner.png         a worn red cloth hung over a dark steel plate (the alert)
  bauble-base.png    the memory bauble: dark glass sphere with rim light
  glow-<tone>-<a|b|c>.png   the light inside it, three swirls per tone (amber, red, teal, dim)
  bauble-sheen.png   the reflections on its glass
  mini-bauble-<tone>.png    the bauble as a small lamp for list rows
  niche.png          the alcove it sits in: an open container with torn curtains drawn back
and into <dir>/tex: lamps, drawer pull, reel, fan and its guard, screw, and the soft light behind neon
lettering (neon-*.svg) and behind the bauble (halo-*.svg), all SVG.
The stencilled markings use fonts/SairaStencilOne-Regular.ttf.
Reload the layout (layout.switch to itself) after regenerating.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
ART = OUT / "art"
TEX = OUT / "tex"
ART.mkdir(parents=True, exist_ok=True)
TEX.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(2099)


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255.0


def noise(w, h, cell, seed):
    """Smooth value noise in 0..1: a random grid blown up with bicubic sampling."""
    r = np.random.default_rng(seed)
    gw, gh = max(2, w // cell + 2), max(2, h // cell + 2)
    g = (r.random((gh, gw)) * 255).astype(np.uint8)
    im = Image.fromarray(g, "L").resize((w, h), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def fbm(w, h, cell, seed, octaves=5, gain=0.5):
    out = np.zeros((h, w), dtype=np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        out += amp * noise(w, h, max(2, cell >> o), seed + o * 17)
        total += amp
        amp *= gain
    return out / total


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def save_rgb(a, path):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), "RGB").save(path, optimize=True)


def save_rgba(rgb, alpha, path):
    a = np.dstack([np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)[..., None]])
    Image.fromarray((a * 255).astype(np.uint8), "RGBA").save(path, optimize=True)


# ---------------------------------------------------------------- scarred steel
PAINTS = {"teal": "#4f9a94", "oxide": "#b5533c", "ochre": "#d9a441", "sky": "#6f9cc0", "rust": "#d9773a", "white": "#d8cfb8", "olive": "#8a9458"}
STENCIL_TTF = None


def stencil(size):
    from PIL import ImageFont
    return ImageFont.truetype(str(OUT / "fonts" / "SairaStencilOne-Regular.ttf"), size)


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255.0


def ribs(w, h, period, phase=0.0):
    """Corrugation seen square on, lit from the upper left: the faces that turn to the sun are
    bright, the ones that turn away dark, the troughs a little dimmer than the crests."""
    x = ((np.arange(w) + phase) / period) % 1.0
    s = np.where(x < 0.38, 0.0, np.where(x < 0.50, -0.80, np.where(x < 0.88, -0.22, 0.85))).astype(np.float32)
    k = np.array([1, 2, 3, 2, 1], dtype=np.float32); k /= k.sum()
    s = np.convolve(np.pad(s, 2, mode="wrap"), k, mode="valid")
    return np.tile(s[None, :], (h, 1))


def streaks(w, h, seed, cell=7):
    """Noise drawn out downwards: what rain leaves under a rusting edge."""
    r = np.random.default_rng(seed)
    g = (r.random((max(2, h // 220 + 2), max(2, w // cell + 2))) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(g, "L").resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0


def scars(w, h, seed, amount=1.0, scratches=None):
    """Wear for a w x h steel panel. Returns (rust 0..1, rust colour, bare metal 0..1, scratch light
    0..1, dent shading -1..1)."""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = yy / h
    blot = fbm(w, h, max(8, h // 5), seed + 1, 5, 0.55)
    edge = 0.10 * smooth(v, 0.80, 1.0) + 0.07 * (1 - smooth(v, 0.0, 0.10))
    rust = smooth(blot + edge * amount, 0.705 - 0.03 * amount, 0.725 - 0.03 * amount)
    # Rust runs down from every patch and from the top rail.
    run = np.zeros_like(rust)
    st = smooth(streaks(w, h, seed + 2), 0.45, 0.8)
    reach = max(6, int(h * 0.45))
    for k in range(0, reach, max(1, reach // 30)):
        run = np.maximum(run, np.roll(rust, k, 0) * (1 - k / reach))
    run = run * st * 0.6
    top = (1 - smooth(v, 0.0, 0.5)) * smooth(streaks(w, h, seed + 3, 5), 0.66, 0.95) * 0.5 * amount
    rust_all = np.clip(np.maximum(rust, np.maximum(run, top)), 0, 1)
    tone = fbm(w, h, max(4, h // 10), seed + 4, 4)
    rc = hexc("#43200f")[None, None, :] * (1 - tone[..., None]) + hexc("#8f4c22")[None, None, :] * tone[..., None]
    # Paint gone to bare steel at the heart of a patch, and in small chips.
    bare = smooth(blot + edge, 0.77, 0.79) * 0.8 + smooth(fbm(w, h, max(3, h // 30), seed + 5, 3), 0.78, 0.80) * 0.7
    # Scrapes from handling: long, mostly level, some bright (fresh), drawn then softened.
    sc = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(sc)
    n = scratches if scratches is not None else int(w * h / 9000 * amount) + 3
    for _ in range(n):
        x, y = r.uniform(-0.1 * w, w), r.uniform(0, h)
        ln = r.uniform(0.05, 0.5) * max(w, 300)
        ang = r.normal(0, 0.10) + (math.pi / 2 if r.random() < 0.12 else 0)
        pts = [(x, y)]
        for _ in range(6):
            x += math.cos(ang) * ln / 6; y += math.sin(ang) * ln / 6 + r.normal(0, 0.8)
            pts.append((x, y))
        d.line(pts, fill=int(r.uniform(90, 255)), width=int(r.choice([1, 1, 1, 2, 3])))
    sc = np.asarray(sc.filter(ImageFilter.GaussianBlur(0.5)), dtype=np.float32) / 255.0
    # Dents: shallow bowls, light on the side that faces the sun.
    dent = np.zeros((h, w), dtype=np.float32)
    for _ in range(max(1, int(w * h / 60000 * amount))):
        cx, cy, rad = r.uniform(0, w), r.uniform(0, h), r.uniform(0.12, 0.5) * h
        g = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (rad * rad)))
        dent += ((xx - cx) + (yy - cy)) / rad * g * 0.5
    return rust_all, rc, np.clip(bare, 0, 1), sc, np.clip(dent, -1, 1)


def steel(w, h, color, seed, period=26, amount=1.0, marks=()):
    """A painted, corrugated container side, w x h, worn: its colour before the light falls on it."""
    base = hexc(color) * 0.86 + np.array([0.75, 0.72, 0.66], dtype=np.float32) * 0.14
    fade = fbm(w, h, max(30, h // 2), seed, 4)
    grime = fbm(w, h, 9, seed + 9, 3)
    yy = np.mgrid[0:h, 0:w][0].astype(np.float32) / h
    p = base[None, None, :] * (0.80 + 0.36 * fade[..., None]) * (0.95 + 0.10 * grime[..., None])
    # Sun-bleached toward the top, dirt-dark toward the foot.
    p = p * (1 - 0.16 * smooth(yy, 0.55, 1.0)[..., None]) + 0.07 * (1 - smooth(yy, 0.0, 0.5))[..., None]
    # Stencilled markings, worn through where the paint is.
    if marks:
        m = Image.new("L", (w, h), 0)
        d = ImageDraw.Draw(m)
        for (tx, ty, text, size) in marks:
            d.text((tx, ty), text, fill=255, font=stencil(size))
        m = np.asarray(m, dtype=np.float32) / 255.0
        m *= 1 - smooth(fbm(w, h, 14, seed + 21, 4), 0.58, 0.70) * 0.7
        ink = hexc("#efe6d0") if sum(base) < 1.9 else hexc("#1c1612")
        p = p * (1 - 0.82 * m[..., None]) + ink[None, None, :] * 0.82 * m[..., None]
    rust, rc, bare, sc, dent = scars(w, h, seed + 30, amount)
    p = p * (1 - rust[..., None]) + rc * rust[..., None]
    steel_c = hexc("#8d857c")[None, None, :] * (0.7 + 0.5 * grime[..., None])
    p = p * (1 - 0.7 * bare[..., None]) + steel_c * 0.7 * bare[..., None]
    p = p * (1 - 0.55 * sc[..., None]) + hexc("#e6dccb")[None, None, :] * 0.55 * sc[..., None]
    shade = 1 + 0.34 * ribs(w, h, period, seed % period) + 0.30 * dent
    return p * shade[..., None]


def cloth(W, H, x0, y0, w, h, stripes, seed, sag=40, tatter=1.0, stripe_w=52, body=True):
    """A hung, torn, sun-bleached cloth. Returns (colour, mask). body=False keeps the holes and tears to
    the hem (for a cloth that carries lettering)."""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    s = (xx - x0) / w
    top = y0 + sag * np.sin(np.clip(s, 0, 1) * math.pi)
    # The hem: ragged, with strips torn longer or shorter.
    xs = np.arange(W)
    rag = (noise(W, 4, 26, seed)[0] - 0.5) * 70 * tatter + (noise(W, 4, 7, seed + 1)[0] - 0.5) * 26 * tatter
    strip = np.zeros(W, dtype=np.float32)
    x = x0
    while x < x0 + w:
        wd = int(r.uniform(8, 46))
        strip[int(max(0, x)):int(min(W, x + wd))] = r.choice([0, 0, 0.3, 0.6, 1.0, -0.5, -0.9]) * r.uniform(30, 150) * tatter
        x += wd
    if not body:
        strip = np.maximum(strip, -18)
    hem = top + h + rag[None, :] + strip[None, :]
    inside = (s > 0) & (s < 1) & (yy >= top) & (yy <= hem)
    # Sides fray too.
    side = (noise(4, H, 20, seed + 2)[:, 0] - 0.5) * 30 * tatter
    inside &= (xx > x0 + side[:, None] + 6) & (xx < x0 + w + side[:, None] - 6)
    # Holes and tears: more toward the hem.
    depth = np.clip((yy - top) / np.maximum(hem - top, 1), 0, 1)
    holes = fbm(W, H, 46, seed + 3, 5, 0.6) + 0.12 * depth
    tears = fbm(W, H * 1, 30, seed + 4, 4, 0.6)
    tears = np.asarray(Image.fromarray((tears * 255).astype(np.uint8)).resize((W, H * 5)).crop((0, 0, W, H)), dtype=np.float32) / 255.0
    mask = inside & ~((holes > 0.765) & (body | (depth > 0.72))) & ~((tears > 0.70) & (depth > (0.5 if body else 0.74)))
    mask = blur(mask.astype(np.float32), 0.7)
    # Folds hang down it; the stripes follow the folds.
    fold = np.sin(xx / 34 + 5 * fbm(W, H, 260, seed + 5, 3) + (yy - y0) / 400)
    sx = xx + 9 * fold
    k = (np.floor(sx / stripe_w) % len(stripes)).astype(int)
    cols = np.array([hexc(c) for c in stripes])
    c = cols[k]
    c = c * (0.74 + 0.22 * fold[..., None]) * (0.82 + 0.34 * fbm(W, H, 130, seed + 6, 4)[..., None])
    weave = ((xx.astype(int) + yy.astype(int)) % 2) * 0.035
    c = c * (1 - weave[..., None])
    scorch = smooth(holes, 0.66, 0.765) * (1.0 if body else smooth(depth, 0.6, 0.76))
    c = c * (1 - 0.16 * scorch[..., None])          # scorched, dirty round the holes
    c = c * (1 - 0.25 * smooth(depth, 0.75, 1.0)[..., None])            # grime at the hem
    return c, mask


def wall(W=1920, H=1200):
    """The window background: a stack of shipping containers, their paint sun-faded and scarred, in
    hard sun and long shadow, with torn tarps and awnings strung across them."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = xx / W, yy / H
    alb = np.zeros((H, W, 3), dtype=np.float32) + hexc("#0b0806")[None, None, :]
    r = np.random.default_rng(99)
    names = list(PAINTS)
    rows = [(-70, 318), (326, 318), (652, 318), (978, 318)]
    codes = ["LAPU 209 904 2", "RCDU 451 077 6", "NXSU 730 118 0", "PRPU 664 201 9", "OFWU 118 352 4", "MEMU 902 660 1", "HDSU 377 045 8", "BBOU 520 913 3"]
    order = ["oxide", "teal", "ochre", "sky", "white", "rust", "olive", "teal", "oxide", "ochre", "sky", "rust"]
    i = 0
    for ri, (y0, hgt) in enumerate(rows):
        x = int(r.uniform(-520, -120))
        while x < W:
            wd = int(r.choice([640, 820, 980]))
            name = order[i % len(order)]
            marks = [(wd - 330, 34, codes[i % len(codes)], 30), (wd - 330, 72, "22G1", 22), (wd - 150, 112, "MAX GR 30480 KG", 12), (wd - 150, 130, "TARE   2250 KG", 12)]
            if i % 3 == 0:
                marks.append((60, hgt - 120, "L.A.P.D.", 64))
            pan = steel(wd, hgt, PAINTS[name], 500 + i * 13, period=25, amount=1.0 + 0.5 * r.random(), marks=marks)
            # Rails top and bottom, posts at the ends, corner castings.
            rail = np.ones((hgt, wd), dtype=np.float32)
            rail[:16, :] = 0.62; rail[16:18, :] = 1.25; rail[-18:, :] = 0.55; rail[-20:-18, :] = 1.2
            rail[:, :14] *= 0.7; rail[:, -14:] *= 0.6
            pan *= rail[..., None]
            for (cx, cy) in ((0, 0), (wd - 26, 0), (0, hgt - 30), (wd - 26, hgt - 30)):
                pan[cy:cy + 30, cx:cx + 26, :] = hexc("#2a2420")[None, None, :] * (0.8 + 0.5 * r.random())
                pan[cy + 9:cy + 21, cx + 8:cx + 18, :] = 0.02
            xa, xb = max(0, x), min(W, x + wd)
            ya, yb = max(0, y0), min(H, y0 + hgt)
            if xb > xa and yb > ya:
                alb[ya:yb, xa:xb, :] = pan[ya - y0:yb - y0, xa - x:xb - x, :]
            x += wd + 8
            i += 1
    alb += (rng.random((H, W)).astype(np.float32)[..., None] - 0.5) * 0.035

    # Cloth: an awning strung across the upper left, a tarp over the right-hand stack, rags below.
    pieces = [
        cloth(W, H, -80, -30, 760, 300, ["#d98f78", "#e6d5b4"], 11, sag=46, tatter=1.2),
        cloth(W, H, 1180, 250, 640, 380, ["#3f8f8a", "#4d9f98", "#d9b25a"], 23, sag=60, tatter=1.3, stripe_w=90),
        cloth(W, H, 560, 700, 420, 260, ["#c9a64e", "#c9a64e", "#a8483a"], 37, sag=30, tatter=1.5, stripe_w=70),
        cloth(W, H, 1500, 830, 520, 240, ["#d8cfb8", "#8fa3b8"], 41, sag=36, tatter=1.2, stripe_w=40),
    ]
    union = np.zeros((H, W), dtype=np.float32)
    for _, m in pieces:
        union = np.maximum(union, m)
    # What the cloth shades: its own shape thrown down and to the right.
    cast = np.zeros((H, W), dtype=np.float32)
    for dx, dy in ((70, 92),):
        cast = np.maximum(cast, np.roll(np.roll(union, dy, 0), dx, 1))
    cast = blur(cast, 5)

    # Light: a low hard sun from the upper left. A building out of frame shades the lower right; a
    # grating somewhere above lays bars across the left.
    edge = u * 0.62 - v * 1.0 + 0.52 + (fbm(W, H, 500, 61, 2) - 0.5) * 0.04
    sun = smooth(edge, -0.01, 0.012)
    s = (u - 0.10 - 0.42 * (v - 0.30)) / 0.20
    t = (v - 0.30) / 0.62
    bars = 1 - (smooth(s, 0, 0.04) * (1 - smooth(s, 0.96, 1)) * smooth(t, 0, 0.01) * (1 - smooth(t, 0.9, 1.0))
                * (1 - smooth(np.abs(((t * 0.62 * H + s * 20) / 34 % 1.0) - 0.5), 0.17, 0.25)) * 0.0)
    slat = smooth(np.abs(((t * 0.62 * H + s * 20) / 34 % 1.0) - 0.5), 0.14, 0.22)
    grate = smooth(s, 0, 0.03) * (1 - smooth(s, 0.97, 1)) * smooth(t, 0, 0.01) * (1 - smooth(t, 0.92, 1.0))
    sun = sun * (1 - grate * slat * 0.92) * bars
    sun_c = sun * (1 - 0.90 * cast)
    lum = blur(sun_c, 60)
    shade = hexc("#6a5a5e") * 0.52
    amb = shade[None, None, :] * (0.80 + 0.4 * (1 - v)[..., None]) + lum[..., None] * hexc("#ffb878")[None, None, :] * 0.22
    img = alb * (amb + sun_c[..., None] * hexc("#ffe2b0")[None, None, :] * 1.18)
    # The cloth itself: lit from behind where the sun is on it, so it glows.
    for c, m in pieces:
        lit = c * (amb * 1.25 + sun[..., None] * hexc("#fff0d0")[None, None, :] * 1.15)
        img = img * (1 - m[..., None]) + lit * m[..., None]
    bloom = blur(img.mean(axis=2), 10)
    img = img * 0.9 + bloom[..., None] * hexc("#ffd9a8")[None, None, :] * 0.16
    vg = 1 - 0.30 * (((u - 0.5) * 1.25) ** 2 + ((v - 0.5) * 1.35) ** 2)
    save_rgb(img * vg[..., None], ART / "stack.png")


def panels():
    """Wear for the mods' own container panels, as see-through overlays drawn over a flat paint:
    corrug.png (the corrugation's light and shade), scar-0..7.png (rust, bare steel, scrapes; one per
    panel, picked by name), rail.png (a dark scuffed steel rail for the pane headers)."""
    w, h = 1000, 96
    s = ribs(w, h, 28)
    rgb = np.where(s[..., None] > 0, 1.0, 0.0) * np.ones((h, w, 3), dtype=np.float32)
    a = np.abs(s) * 0.36
    a[:3, :] = 0.0; a[-3:, :] = 0.0
    # The rails along the top and bottom edges of a container side.
    rgb[:6, :, :] = 0; a[:6, :] = 0.30; rgb[6:8, :, :] = 1; a[6:8, :] = 0.28
    rgb[-7:, :, :] = 0; a[-7:, :] = 0.38
    save_rgba(rgb, a, ART / "corrug.png")
    for k in range(8):
        rust, rc, bare, sc, dent = scars(w, h, 900 + k * 7, amount=0.9, scratches=7)
        col = rc * rust[..., None]
        al = rust * 0.85
        steel_c = hexc("#9a9088")[None, None, :] * np.ones((h, w, 3), dtype=np.float32)
        col = col * (1 - 0.7 * bare[..., None]) + steel_c * 0.7 * bare[..., None]
        al = np.maximum(al, bare * 0.6)
        col = col * (1 - sc[..., None]) + hexc("#efe6d4")[None, None, :] * sc[..., None]
        al = np.maximum(al, sc * 0.55)
        save_rgba(col, al, ART / f"scar-{k}.png")
    w, h = 3600, 60
    base = steel(w, h, "#2a2019", 1234, period=3000, amount=0.3)
    rust, rc, bare, sc, dent = scars(w, h, 4321, amount=0.4, scratches=92)
    base = base * (1 - 0.22 * sc[..., None]) + hexc("#b8a684")[None, None, :] * 0.22 * sc[..., None]
    save_rgb(base, ART / "rail.png")


def bay(name, color, seed, W, H, shaft=None, marks=(), level=0.40):
    """A bay's own wall (bay-<name>.png, opaque): the inside face of a container in deep shade, its
    paint dark, rusted and scraped, seams where the next one is stacked, and (shaft = its top edge at
    the left, px) one bar of sun through a grating lying across it. The mods draw it full size from
    their top left corner and clip it."""
    p = steel(W, H, color, seed, period=30, amount=1.15, marks=marks)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for y in range(470, H - 60, 520):
        p[y - 11:y + 9] *= 0.42
        p[y + 9:y + 11] *= 1.35
    light = np.full((H, W), level, dtype=np.float32) * (1.06 - 0.16 * yy / H)
    if shaft is not None:
        t = yy - shaft - xx * 0.40
        band = smooth(t, 0, 3) * (1 - smooth(t, 176, 180))
        sl = 1 - smooth(np.abs(((t / 26.0) % 1.0) - 0.5), 0.16, 0.24)
        light = light + band * sl * 0.62 + blur(band * sl, 26) * 0.10
    img = p * light[..., None] * hexc("#fff0de")[None, None, :]
    save_rgb(img, ART / f"bay-{name}.png")


def bays():
    bay("oxide", "#a8452f", 2101, 560, 1900, shaft=470,
        marks=[(300, 900, "LAPU 209 904 2", 24), (300, 932, "22G1", 18), (40, 1380, "L.A.P.D.", 58), (40, 1450, "RECORDS", 30)])
    bay("teal", "#3f8f88", 2202, 600, 1900, shaft=800,
        marks=[(340, 1210, "MEMU 902 660 1", 24), (340, 1242, "45G1", 18), (40, 1560, "MEMORY", 58), (40, 1630, "HOUSE No. 7", 28)])
    bay("slate", "#4c6b86", 2303, 560, 200, level=0.34)


def banner():
    """The alert (banner.png, 1400 x 350, opaque): a dark scarred steel plate with a worn red cloth
    hung over it. The cloth is whole for its top 160 px or so (the mod's lettering goes there); below
    that it is holed and torn to a ragged hem, the plate showing through, the cloth's shadow on it."""
    W, H = 1400, 350
    plate = steel(W, H, "#3a2c22", 77, period=28, amount=1.2,
                  marks=[(40, H - 58, "L.A.P.D.  PROPERTY DIVISION", 26), (W - 330, H - 52, "DO NOT REMOVE", 22)]) * 0.62
    c, m = cloth(W, H, 6, -8, W - 12, 230, ["#b8402c", "#b8402c", "#a63826"], 71, sag=0, tatter=0.6, stripe_w=120, body=False)
    light = 0.82 + 0.30 * fbm(W, H, 300, 5, 2)
    sh = blur(np.roll(np.roll(m, 12, 0), 8, 1), 5)
    img = plate * (1 - 0.6 * sh)[..., None]
    img = img * (1 - m[..., None]) + c * light[..., None] * 1.08 * m[..., None]
    save_rgb(img, ART / "banner.png")


def niche(n=640):
    """The alcove: the inside of an open container, in shade, a bar of sun across its corrugated
    back wall, and two torn curtains drawn back from it."""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    u, v = xx / n, yy / n
    back = steel(n, n, "#3f8a84", 808, period=30, amount=1.3)
    floor = smooth(v, 0.855, 0.865)
    wood = hexc("#5a4632")[None, None, :] * (0.7 + 0.5 * fbm(n, n, 60, 3, 4)[..., None]) * (0.9 + 0.1 * (np.sin(xx / 46 * math.tau) > 0.96))[..., None]
    alb = back * (1 - floor[..., None]) + wood * floor[..., None]
    # Deep at the top and corners; one hard bar of sun, low, sheared.
    depth = 0.30 + 0.38 * smooth(v, 0.05, 0.75)
    t = v - 0.46 + (u - 0.5) * 0.34
    bar = smooth(t, 0.0, 0.012) * (1 - smooth(t, 0.30, 0.312))
    sl = 1 - smooth(np.abs(((t * n) / 26 % 1.0) - 0.5), 0.15, 0.23)
    sun = bar * sl * smooth(u + (v - 0.5) * 0.4, 0.14, 0.2)
    img = alb * (depth[..., None] * hexc("#8f86a0")[None, None, :] * 1.15 + sun[..., None] * hexc("#ffdca6")[None, None, :] * 1.35)
    # The frame: the container's door posts and header, rusted steel.
    fr = steel(n, n, "#4a2c20", 303, period=4000, amount=1.6)
    frame = np.clip(1 - smooth(u, 0.0, 0.045) * (1 - smooth(u, 0.955, 1.0)) * smooth(v, 0.0, 0.05), 0, 1)
    inner = np.roll(np.roll(1 - frame, 10, 0), 8, 1)
    img *= (0.55 + 0.45 * blur(inner, 12))[..., None]
    img = img * (1 - frame[..., None]) + fr * 0.55 * frame[..., None]
    # Curtains: one to each side, hung from the header, torn away toward the middle.
    for (x0, wd, hg, stripes, seed, sw) in ((-40, 250, 470, ["#d98f78", "#c97a66"], 5, 60), (430, 260, 430, ["#d9b25a", "#3f8f8a"], 9, 44)):
        c, m = cloth(n, n, x0, 14, wd, hg, stripes, seed, sag=10, tatter=1.25, stripe_w=sw)
        sh = blur(np.roll(np.roll(m, 14, 0), 10, 1), 6)
        img *= (1 - 0.5 * sh * (1 - m))[..., None]
        lit = c * (0.50 + 0.55 * smooth(v, 0.35, 0.8))[..., None]
        img = img * (1 - m[..., None]) + lit * m[..., None]
    alpha = np.ones((n, n), dtype=np.float32)
    save_rgba(img, alpha, ART / "niche.png")



# ---------------------------------------------------------------- the bauble
TONES = {"amber": ("#ffb23e", "#fff1c9"), "red": ("#ff4a36", "#ffd0c0"), "teal": ("#3fd1c1", "#d6fff6"), "dim": ("#8c7a62", "#cdbfa6")}


def disc(n):
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    x = (xx - n / 2 + 0.5) / (n / 2)
    y = (yy - n / 2 + 0.5) / (n / 2)
    return x, y, np.sqrt(x * x + y * y)


def bauble(n=400):
    x, y, r = disc(n)
    R = 0.94
    inside = 1 - smooth(r, R - 0.012, R + 0.004)
    z = np.sqrt(np.clip(1 - (r / R) ** 2, 0, 1))
    # Base: dark warm glass; fresnel rim, lit warm from the upper left and teal from below right.
    body = hexc("#1a120c")[None, None, :] * (0.55 + 0.65 * z[..., None])
    fres = (1 - z) ** 2.2
    warm = np.clip((-x * 0.7 - y * 0.7), 0, 1)
    cool = np.clip((x * 0.6 + y * 0.8), 0, 1)
    rim = fres[..., None] * (warm[..., None] * hexc("#ffcf8a")[None, None, :] * 1.1 + cool[..., None] * hexc("#3fa9a0")[None, None, :] * 0.8 + 0.10)
    save_rgba(body + rim, inside, ART / "bauble-base.png")

    # Glow: light held inside, brighter toward an off-centre core, veined with slow swirls.
    for ti, (tone, (c0, c1)) in enumerate(TONES.items()):
        for vi, var in enumerate("abc"):
            seed = 100 + vi * 31
            sw = fbm(n, n, 90, seed, 5, 0.55)
            # Warp the noise around the centre so the veins curl.
            ang = np.arctan2(y, x) + (1.4 + vi * 0.5) * (1 - r)
            rr = r * (0.85 + 0.3 * sw)
            wx = ((np.cos(ang) * rr * 0.5 + 0.5) * (n - 1)).clip(0, n - 1).astype(int)
            wy = ((np.sin(ang) * rr * 0.5 + 0.5) * (n - 1)).clip(0, n - 1).astype(int)
            veins = fbm(n, n, 46, seed + 7, 4, 0.6)[wy, wx]
            veins = smooth(veins, 0.42, 0.70)
            ox, oy = [(-0.12, 0.10), (0.14, -0.06), (0.02, 0.16)][vi]
            core = np.exp(-(((x - ox) ** 2 + (y - oy) ** 2) / 0.20))
            fall = np.clip(1 - (r / (R * 0.93)) ** 2, 0, 1) ** 0.8
            k = 0.35 if tone == "dim" else 1.0
            a = fall * (0.30 + 1.0 * core * (0.5 + 0.5 * veins) + 0.32 * veins) * k
            col = hexc(c0)[None, None, :] * (1 - core[..., None] * 0.75) + hexc(c1)[None, None, :] * core[..., None] * 0.75
            save_rgba(col, np.clip(a, 0, 1) * inside, ART / f"glow-{tone}-{var}.png")

    # Gloss: the louvred window mirrored on the glass. Traced, not drawn: each point of the sphere
    # (seen square on) reflects the view ray, and the point shows the window when the reflected
    # direction falls inside it. So its edges bow with the curve of the glass and it narrows toward
    # the rim, as a real reflection does. The window is up and to the left, behind the viewer.
    nx, ny = x / R, y / R
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    az = np.arctan2(rx, rz)                       # left of the viewer is negative
    el = np.arctan2(-ry, np.sqrt(rx * rx + rz * rz))  # up is positive
    A0, A1, E0, E1 = -1.50, -0.50, 0.30, 1.10      # the window's sides and its sill and head, radians
    u = (az - A0) / (A1 - A0)
    v = (el - E0) / (E1 - E0)
    win = (u > 0) & (u < 1) & (v > 0) & (v < 1) & (nz > 0.05)
    slat = np.abs(((v * 5.0) % 1.0) - 0.5) < 0.32
    stile = np.abs(u - 0.5) > 0.045
    w = (win & slat & stile).astype(np.float32)
    w = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), dtype=np.float32) / 255.0
    bounce = np.exp(-(((x - 0.42) / 0.30) ** 2 + ((y - 0.52) / 0.16) ** 2)) * 0.22
    sheen = np.exp(-(((x + 0.30) / 0.55) ** 2 + ((y + 0.42) / 0.40) ** 2)) * 0.13
    a = np.clip(w * 0.55 + bounce + sheen, 0, 1) * inside
    col = np.ones((n, n, 3), dtype=np.float32) * hexc("#fff4dc")[None, None, :]
    col = col * (1 - (bounce / 0.22)[..., None] * 0.5) + hexc("#7fe0d0")[None, None, :] * (bounce / 0.22)[..., None] * 0.5
    save_rgba(col, a, ART / "bauble-sheen.png")

    # Mini lamps for the rows: base + glow a + gloss, flattened.
    base = Image.open(ART / "bauble-base.png")
    gloss = Image.open(ART / "bauble-sheen.png")
    for tone in TONES:
        im = base.copy()
        im.alpha_composite(Image.open(ART / f"glow-{tone}-a.png"))
        im.alpha_composite(gloss)
        im.resize((96, 96), Image.LANCZOS).save(ART / f"mini-bauble-{tone}.png", optimize=True)


# ---------------------------------------------------------------- hardware (SVG)
def lamp(name, c, hot, deep, glow=True):
    halo = (f'<radialGradient id="g"><stop offset="0.28" stop-color="{c}" stop-opacity="0.55"/>'
            f'<stop offset="0.6" stop-color="{c}" stop-opacity="0.16"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient>') if glow else ""
    halo_c = '<circle cx="20" cy="20" r="20" fill="url(#g)"/>' if glow else ""
    (TEX / f"lamp-{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="160" height="160"><defs>{halo}'
        '<linearGradient id="b" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#f1dc9a"/><stop offset="0.5" stop-color="#a8843a"/><stop offset="1" stop-color="#3d2e12"/></linearGradient>'
        f'<radialGradient id="l" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="{hot}"/><stop offset="0.35" stop-color="{c}"/><stop offset="1" stop-color="{deep}"/></radialGradient></defs>'
        f'{halo_c}<circle cx="20" cy="20" r="10.4" fill="url(#b)" stroke="#1a120c" stroke-width="0.8"/>'
        '<circle cx="20" cy="20" r="8" fill="url(#l)" stroke="#000" stroke-opacity="0.5" stroke-width="0.6"/>'
        '<ellipse cx="17.2" cy="16.4" rx="3" ry="1.8" fill="#fff" fill-opacity="0.6" transform="rotate(-30 17.2 16.4)"/></svg>\n')


def frayed():
    """The torn end of a strip of cloth tape, pointing right: one flat shape the mods tint to match the
    strip it finishes (svg().text_color)."""
    r = np.random.default_rng(7)
    pts = ["M0 0"]
    x_of = lambda: 6 + r.random() * 16
    y = 0.0
    pts.append(f"L{x_of():.1f} 0")
    while y < 36:
        step = r.uniform(1.6, 4.2)
        y = min(36, y + step)
        pts.append(f"L{x_of():.1f} {y:.1f}")
    pts.append("L0 36Z")
    # A few loose threads.
    threads = "".join(f'<path d="M{8 + r.random() * 8:.1f} {yy:.1f}l{6 + r.random() * 8:.1f} {r.uniform(-1.5, 1.5):.1f}" stroke="#000" stroke-width="0.7" fill="none"/>' for yy in (5.5, 17.0, 24.5, 31.0))
    (TEX / "frayed.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 36"><path d="{" ".join(pts)}"/>{threads}</svg>\n')


def hardware():
    lamp("amber", "#ffb23e", "#fff6dc", "#7a4a10")
    lamp("red", "#ff4a36", "#ffe1d8", "#6a120a")
    lamp("teal", "#3fd1c1", "#e4fffa", "#0d5a52")
    lamp("white", "#ffe9bf", "#ffffff", "#8a6c3c")
    lamp("off", "#5a4a38", "#8c7a62", "#1e1610", glow=False)
    # A brass cup pull, seen from the front: the cup's lip throws a shadow under it.
    (TEX / "pull.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 28" width="240" height="112"><defs>'
        '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3a4"/><stop offset="0.35" stop-color="#c9a24a"/><stop offset="0.8" stop-color="#7d6126"/><stop offset="1" stop-color="#4a3814"/></linearGradient>'
        '<linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c140a"/><stop offset="1" stop-color="#4a3814"/></linearGradient></defs>'
        '<ellipse cx="30" cy="24.5" rx="25" ry="3" fill="#000" fill-opacity="0.35"/>'
        '<path d="M5 6h50v3c0 9-11 15-25 15S5 18 5 9z" fill="url(#b)" stroke="#2a1f0c" stroke-width="0.8"/>'
        '<path d="M9 8.5h42c0 6-9 11-21 11S9 14.5 9 8.5z" fill="url(#i)"/>'
        '<path d="M6 6.6h48" stroke="#fff6d0" stroke-opacity="0.75" stroke-width="0.9"/>'
        '<circle cx="9" cy="4" r="1.4" fill="#7d6126"/><circle cx="51" cy="4" r="1.4" fill="#7d6126"/></svg>\n')
    (TEX / "screw.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="80" height="80"><defs><radialGradient id="s" cx="40%" cy="35%"><stop offset="0" stop-color="#f1dc9a"/><stop offset="1" stop-color="#6a5220"/></radialGradient></defs>'
        '<circle cx="10" cy="10" r="9" fill="#1a120c"/><circle cx="10" cy="10" r="7.5" fill="url(#s)"/><path d="M5 10h10" stroke="#1a120c" stroke-width="2" stroke-linecap="round" transform="rotate(-28 10 10)"/></svg>\n')
    # One-colour masks for svg(): a tape reel and a three-blade fan.
    holes = "".join(f'M{50 + 27 * math.cos(a) + 13:.2f} {50 + 27 * math.sin(a):.2f}a13 13 0 1 0 -26 0a13 13 0 1 0 26 0z'
                    for a in (math.radians(d) for d in (30, 150, 270)))
    (TEX / "reel.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill-rule="evenodd" d="M50 2a48 48 0 1 0 0 96a48 48 0 1 0 0-96z'
        f'{holes}M56 50a6 6 0 1 0 -12 0a6 6 0 1 0 12 0z"/></svg>\n')
    blades = "".join(f'<path transform="rotate({d} 50 50)" d="M50 46 C62 30 80 22 90 30 C94 42 80 52 56 54 Z"/>' for d in (0, 120, 240))
    (TEX / "fan.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{blades}<circle cx="50" cy="50" r="8"/></svg>\n')
    # The guard behind the fan: concentric wire rings and radial ribs (full colour, drawn with image()).
    rings = "".join(f'<circle cx="50" cy="50" r="{r}" fill="none" stroke="#c9a24a" stroke-opacity="0.55" stroke-width="0.8"/>' for r in (14, 22, 30, 38, 46))
    ribs = "".join(f'<path d="M50 50 L{50 + 46 * math.cos(math.radians(d)):.2f} {50 + 46 * math.sin(math.radians(d)):.2f}" stroke="#c9a24a" stroke-opacity="0.35" stroke-width="0.7"/>' for d in range(0, 360, 30))
    (TEX / "guard.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><defs><radialGradient id="d"><stop offset="0" stop-color="#2a2018"/><stop offset="1" stop-color="#0e0a07"/></radialGradient></defs>'
        f'<circle cx="50" cy="50" r="48.5" fill="url(#d)" stroke="#c9a24a" stroke-width="2"/>{ribs}{rings}</svg>\n')


def glows():
    """Soft light for behind neon lettering (3:1) and behind the bauble (square), as SVG gradients."""
    for name, c in (("red", "#ff4a36"), ("teal", "#3fd1c1"), ("amber", "#ffb23e"), ("dim", "#8c7a62")):
        (TEX / f"neon-{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100" width="600" height="200"><defs><radialGradient id="g" gradientTransform="translate(0 33.33) scale(1 0.3333)" gradientUnits="userSpaceOnUse" cx="150" cy="50" r="150">'
            f'<stop offset="0" stop-color="{c}" stop-opacity="0.42"/><stop offset="0.55" stop-color="{c}" stop-opacity="0.14"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient></defs>'
            '<rect width="300" height="100" fill="url(#g)"/></svg>\n')
        (TEX / f"halo-{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><defs><radialGradient id="g">'
            f'<stop offset="0.25" stop-color="{c}" stop-opacity="0.55"/><stop offset="0.6" stop-color="{c}" stop-opacity="0.18"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></radialGradient></defs>'
            '<circle cx="50" cy="50" r="50" fill="url(#g)"/></svg>\n')


if __name__ == "__main__":
    wall()
    panels()
    bays()
    banner()
    bauble()
    niche()
    hardware()
    frayed()
    glows()
    print("art written to", ART, "and", TEX)
