# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools>=4.50", "uharfbuzz>=0.39"]
# ///
"""Render the profile artwork: the hero, and the keycaps shown beside each project.

Text is converted to outlines, because SVGs shown through <img> cannot load web
fonts and Vietnamese diacritics would otherwise depend on the visitor's machine.

    uv run scripts/render_profile.py
"""
from dataclasses import dataclass
from html import escape
from pathlib import Path
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
import uharfbuzz as hb

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "profile"

# The accent is the aquarium water in the avatar; light mode uses a darker cut of it.
THEMES = {
    "light": dict(ink="#1f2328", muted="#59636e", line="#d1d9e0", edge="#818b98",
                  accent="#0b6b7a", accent_edge="#07444e", on_accent="#ffffff", face="#ffffff"),
    "dark": dict(ink="#f0f6fc", muted="#9198a1", line="#3d444d", edge="#6b747f",
                 accent="#85d2df", accent_edge="#4c96a3", on_accent="#0d1117", face="#0d1117"),
}


class Face:
    def __init__(self, file):
        path = ROOT / "fonts" / file
        self.tt = TTFont(path)
        self.glyphs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.upem = self.tt["head"].unitsPerEm
        self.hb = hb.Font(hb.Face(hb.Blob.from_file_path(str(path))))

    def shape(self, value):
        buffer = hb.Buffer()
        buffer.add_str(value)
        buffer.guess_segment_properties()
        hb.shape(self.hb, buffer, {"kern": True, "liga": True})
        missing = [i for i in buffer.glyph_infos if i.codepoint == 0]
        if missing:
            raise ValueError(f"Font has no glyph for part of {value!r}")
        return list(zip(buffer.glyph_infos, buffer.glyph_positions))

    def width(self, value, size):
        return sum(p.x_advance for _, p in self.shape(value)) * size / self.upem

    def draw(self, value, x, y, size, color):
        scale, pen_x, pen = size / self.upem, x, SVGPathPen(self.glyphs, lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        for info, pos in self.shape(value):
            place = (scale, 0, 0, -scale, pen_x + pos.x_offset * scale, y - pos.y_offset * scale)
            self.glyphs[self.order[info.codepoint]].draw(TransformPen(pen, place))
            pen_x += pos.x_advance * scale
        return f'<path fill="{color}" d="{pen.getCommands()}"/>'


BOLD, TEXT = Face("BeVietnamPro-SemiBold.ttf"), Face("BeVietnamPro-Medium.ttf")


@dataclass
class Key:
    label: str
    primary: bool = False


# Every label is a control that exists in that project (see docs/DESIGN.md).
KEYS = {
    "cuunan": [Key("Phê duyệt 3 lệnh", True)],
    "stockai": [Key("Duyệt & Đăng", True)],
    "bekane": [Key("ok", True), Key("thôi")],
    "vocaverse": [Key("Nghe câu mẫu", True)],
    "memebooth": [Key("Bắt đầu", True)],
    "danhbai": [Key("Bỏ lượt"), Key("Đánh", True)],
}

PRESS = """<style>
.press{animation:press .32s cubic-bezier(.2,0,.2,1) 1.3s 1 both}
@keyframes press{0%,100%{transform:translateY(0)}45%{transform:translateY(var(--travel))}}
@media(prefers-reduced-motion:reduce){.press{animation:none}}
</style>"""


def key_width(key, size, pad):
    return BOLD.width(key.label, size) + pad * 2


def draw_key(key, x, y, w, h, size, depth, radius, theme, press=False):
    """A keycap: a static base with a face that can travel down onto it."""
    c = THEMES[theme]
    edge, fill, ink = ((c["accent_edge"], c["accent"], c["on_accent"]) if key.primary
                       else (c["edge"], c["face"], c["ink"]))
    base = f'<rect x="{x:.1f}" y="{y + depth}" width="{w:.1f}" height="{h}" rx="{radius}" fill="{edge}"/>'
    if key.primary:
        face = f'<rect x="{x:.1f}" y="{y}" width="{w:.1f}" height="{h}" rx="{radius}" fill="{fill}"/>'
    else:
        face = (f'<rect x="{x + .75:.2f}" y="{y + .75}" width="{w - 1.5:.2f}" height="{h - 1.5}" '
                f'rx="{radius - .75}" fill="{fill}" stroke="{edge}" stroke-width="1.5"/>')
    # Lowercase labels are centred on the x-height so "ok" and "thôi" share a baseline.
    baseline = y + h / 2 + size * .33
    face += BOLD.draw(key.label, x + (w - BOLD.width(key.label, size)) / 2, baseline, size, ink)
    motion = f' class="press" style="--travel:{depth - 1}px"' if press else ""
    return base + f"<g{motion}>{face}</g>"


def document(w, h, title, body, style=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            f'role="img" aria-label="{escape(title, quote=True)}">{style}{body}</svg>\n')


def hero(theme):
    """Name and two keys only, all large: the README shrinks to about 308 px on phones."""
    w, h, kw, kh, size, depth, gap, top = 846, 164, 138, 112, 48, 9, 14, 20
    left = w - kw * 2 - gap
    body = BOLD.draw("Phùng Hữu Luân", -3, top + 82, 65, THEMES[theme]["ink"])
    body += draw_key(Key("ok", True), left, top, kw, kh, size, depth, 16, theme, press=True)
    body += draw_key(Key("thôi"), left + kw + gap, top, kw, kh, size, depth, 16, theme)
    return document(w, h, "Phùng Hữu Luân, cạnh hai phím ok và thôi", body, PRESS)


def key_row(keys, theme):
    size, pad, kh, depth, gap = 14.5, 13, 29, 3, 6
    x, body = 0, ""
    for key in keys:
        kw = round(key_width(key, size, pad))
        body += draw_key(key, x, 0, kw, kh, size, depth, 7, theme)
        x += kw + gap
    return document(x - gap, kh + depth, " / ".join(k.label for k in keys), body)


def main():
    art = {}
    for theme in THEMES:
        art[f"hero-{theme}.svg"] = hero(theme)
        for slug, keys in KEYS.items():
            art[f"key-{slug}-{theme}.svg"] = key_row(keys, theme)
    for content in art.values():
        ET.fromstring(content)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, content in art.items():
        (OUT / name).write_text(content, encoding="utf-8", newline="\n")
    print(f"{len(art)} files, {sum(map(len, art.values())) // 1024} KB in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
