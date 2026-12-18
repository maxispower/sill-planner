"""Draws the Sill app icon (terracotta pot with a sprout on linen) at the sizes a PWA needs."""
import sys
from PIL import Image, ImageDraw

BG, POT, RIM, SOIL, LEAF, LEAF2, WIN = "#f5ede3", "#c46f55", "#ad5f48", "#6b4a36", "#5f8f5e", "#8cb37f", "#dcebf2"

def icon(size, maskable=False):
    S = 4 * size  # draw big, then shrink for smooth edges
    im = Image.new("RGBA", (S, S), BG)
    d = ImageDraw.Draw(im)
    pad = 0.18 * S if maskable else 0.06 * S
    u = (S - 2 * pad) / 100.0
    X = lambda v: pad + v * u
    # window arch behind
    d.rounded_rectangle([X(20), X(10), X(80), X(70)], radius=30 * u, fill=WIN)
    d.rectangle([X(20), X(40), X(80), X(70)], fill=WIN)
    d.line([X(50), X(10), X(50), X(70)], fill=BG, width=int(3 * u))
    d.line([X(20), X(42), X(80), X(42)], fill=BG, width=int(3 * u))
    # leaves
    d.ellipse([X(30), X(38), X(50), X(50)], fill=LEAF)
    d.ellipse([X(50), X(33), X(72), X(46)], fill=LEAF2)
    d.line([X(50), X(62), X(50), X(42)], fill=LEAF, width=int(3.2 * u))
    # pot
    d.polygon([(X(31), X(66)), (X(69), X(66)), (X(64), X(92)), (X(36), X(92))], fill=POT)
    d.rounded_rectangle([X(27), X(58), X(73), X(68)], radius=3 * u, fill=RIM)
    d.ellipse([X(31), X(56), X(69), X(61)], fill=SOIL)
    return im.resize((size, size), Image.LANCZOS)

out = sys.argv[1]
icon(192).save(f"{out}/icon-192.png")
icon(512).save(f"{out}/icon-512.png")
icon(512, True).save(f"{out}/icon-maskable-512.png")
icon(180).convert("RGB").save(f"{out}/apple-touch-icon.png")
icon(64).save(f"{out}/favicon.png")
