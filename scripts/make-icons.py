"""Draws the app icons in public/icons from the same shapes as public/icon.svg.

Run once after changing the icon: python3 scripts/make-icons.py (needs Pillow). The PNGs are
committed, so building the app never needs Python.
"""
from PIL import Image, ImageDraw

BG = (63, 125, 86)
INK = (245, 247, 242)
BARS = [(14, 14, 24, 50, 1.0), (27, 20, 37, 50, 0.85), (40, 27, 50, 50, 0.7)]


def draw(size, full_bleed, scale_in=1.0, path=''):
    s = 8  # supersample for smooth edges
    big = size * s
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if full_bleed:
        d.rectangle([0, 0, big, big], fill=BG + (255,))
    else:
        d.rounded_rectangle([0, 0, big - 1, big - 1], radius=big * 14 / 64, fill=BG + (255,))
    u = big / 64 * scale_in
    off = big * (1 - scale_in) / 2
    for x0, y0, x1, y1, a in BARS:
        col = tuple(round(INK[i] * a + BG[i] * (1 - a)) for i in range(3)) + (255,)
        d.rounded_rectangle([off + x0 * u, off + y0 * u, off + x1 * u, off + y1 * u], radius=2 * u, fill=col)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)


draw(192, False, path='public/icons/icon-192.png')
draw(512, False, path='public/icons/icon-512.png')
# Maskable: full bleed, artwork kept inside the 80% safe circle.
draw(512, True, scale_in=0.8, path='public/icons/maskable-512.png')
# iOS rounds the corners itself and wants no transparency.
draw(180, True, path='public/icons/apple-touch-icon.png')
