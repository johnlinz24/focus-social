"""Render Focus Social's icon set from one SVG motif: a note to self on night paper.

Usage: python scripts/make_icons.py assets/images   (needs Python Playwright + Pillow)
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1])
PAPER = "#1F1E1B"


def note(scale: float, ink: str = "#2F4FC4", card: str = "#EFEAE0", rule: str = "#D8D0BF", pencil: str = "#E07A6A", mono: bool = False) -> str:
    """The note, centred in a 1024 box, `scale` = card size as a share of 1024."""
    s = 1024 * scale
    x = (1024 - s) / 2
    u = s / 100  # card units
    if mono:
        ink = rule = pencil = "#000"
    lines = "".join(
        f'<line x1="{x + 8*u}" y1="{x + y*u}" x2="{x + 92*u}" y2="{x + y*u}" stroke="{rule}" stroke-width="{1.6*u}" />'
        for y in (36, 58, 80)
    ) if not mono else ""
    # Handwriting: loose loops sitting on the rules, then the signature pen underline.
    hand = [
        f"M{x+26*u} {x+33*u} c {4*u} {-9*u} {8*u} {-9*u} {9*u} 0 s {5*u} {-10*u} {9*u} {-2*u} s {6*u} {-8*u} {9*u} 0 s {6*u} {-9*u} {10*u} {-1*u} s {7*u} {-7*u} {11*u} {-1*u} s {6*u} {-6*u} {10*u} 0",
        f"M{x+26*u} {x+55*u} c {4*u} {-9*u} {8*u} {-9*u} {9*u} 0 s {5*u} {-10*u} {9*u} {-2*u} s {6*u} {-8*u} {10*u} 0 s {5*u} {-8*u} {9*u} {-1*u}",
        f"M{x+24*u} {x+79*u} C {x+40*u} {x+75*u}, {x+56*u} {x+82*u}, {x+72*u} {x+77*u} S {x+86*u} {x+76*u}, {x+90*u} {x+78*u}",
    ]
    strokes = "".join(
        f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="{(4.2 if i < 2 else 4.8)*u}" stroke-linecap="round" stroke-linejoin="round" />'
        for i, d in enumerate(hand)
    )
    margin = f'<line x1="{x + 18*u}" y1="{x + 10*u}" x2="{x + 18*u}" y2="{x + 92*u}" stroke="{pencil}" stroke-width="{2.6*u}" stroke-linecap="round" />'
    outline = f'stroke="#000" stroke-width="{5*u}"' if mono else ""
    fill = "none" if mono else card
    body = f'<rect x="{x}" y="{x}" width="{s}" height="{s}" rx="{9*u}" fill="{fill}" {outline} />'
    return f'<g transform="rotate(-6 512 512)">{body}{lines}{margin}{strokes}</g>'


def svg(content: str, bg: str | None) -> str:
    back = f'<rect width="1024" height="1024" fill="{bg}" />' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{back}{content}</svg>'


FILES = {
    # Legacy / store icon: full square, note fills most of it.
    "icon.png": (svg(note(0.62), PAPER), 1024),
    # Adaptive icon: launcher masks to a circle or squircle; keep the note inside the 66% safe zone.
    "android-icon-foreground.png": (svg(note(0.50), None), 1024),
    "android-icon-background.png": (svg("", PAPER), 1024),
    "android-icon-monochrome.png": (svg(note(0.50, mono=True), None), 1024),
    # Splash: the note alone on the splash background colour.
    "splash-icon.png": (svg(note(0.80), None), 1024),
    "favicon.png": (svg(note(0.70), PAPER), 64),
}

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, (markup, size) in FILES.items():
        page = browser.new_page(viewport={"width": 1024, "height": 1024})
        page.set_content(f'<html><body style="margin:0;background:transparent">{markup}</body></html>')
        target = OUT / name
        page.locator("svg").screenshot(path=str(target), omit_background=True)
        if size != 1024:
            from PIL import Image
            Image.open(target).resize((size, size), Image.LANCZOS).save(target)
        page.close()
    # Preview: the icon as a launcher would show it (circle mask) next to the full square.
    page = browser.new_page(viewport={"width": 760, "height": 300})
    fg = note(0.50)
    def sized(markup, px):
        return markup.replace('width="1024" height="1024"', f'width="{px}" height="{px}"', 1)
    page.set_content(
        '<html><body style="margin:0;background:#E8E4DC;display:flex;gap:40px;align-items:center;justify-content:center;height:300px">'
        f'<div style="width:220px;height:220px">{sized(svg(note(0.62), PAPER), 220)}</div>'
        f'<div style="width:220px;height:220px;border-radius:50%;overflow:hidden">{sized(svg(fg, PAPER), 220)}</div>'
        f'<div style="width:96px;height:96px;border-radius:28px;overflow:hidden">{sized(svg(fg, PAPER), 96)}</div>'
        "</body></html>"
    )
    page.screenshot(path=str(OUT.parent.parent / ".impeccable" / "review" / "icon-preview.png"))
    browser.close()
print("ok")
