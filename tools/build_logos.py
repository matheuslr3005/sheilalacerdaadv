#!/usr/bin/env python3
"""
Gera os 3 logotipos da Sheila Lacerda – Advocacia como SVG vetorial
(texto convertido em curvas, sem depender de fontes instaladas).

Saídas:
  assets/logos/logo-{a,b,c}-{horizontal,horizontal-reverse,mark,mark-reverse,favicon}.svg
  assets/js/logos.js   (versões inline para o site, com cores via CSS vars)

Uso:
  pip install fonttools
  FONT_DIR=/caminho/para/woff python3 tools/build_logos.py

FONT_DIR precisa conter (formato .woff, do pacote @fontsource):
  cormorant-garamond-latin-600-normal.woff
  cormorant-garamond-latin-500-italic.woff
  manrope-latin-500-normal.woff
  manrope-latin-700-normal.woff
"""
import json
import math
import os
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = Path(os.environ.get("FONT_DIR", ROOT / "tools" / "fonts"))
OUT_LOGOS = ROOT / "assets" / "logos"
OUT_JS = ROOT / "assets" / "js" / "logos.js"
OUT_LOGOS.mkdir(parents=True, exist_ok=True)

# ----------------------------------------------------------------------------
# Paletas
# ----------------------------------------------------------------------------
PALETTES = {
    "a": {"name": "Arco", "p": "#0E1B2F", "a": "#C8A24A", "bg": "#F6EFE0"},
    "b": {"name": "Selo", "p": "#4A1423", "a": "#D2A98B", "bg": "#F7EFE9"},
    "c": {"name": "Equilíbrio", "p": "#103A34", "a": "#B8975A", "bg": "#F2EEE4"},
}

# ----------------------------------------------------------------------------
# Fontes
# ----------------------------------------------------------------------------
class Font:
    def __init__(self, filename):
        self.f = TTFont(FONT_DIR / filename)
        self.gs = self.f.getGlyphSet()
        self.cmap = self.f.getBestCmap()
        self.upm = self.f["head"].unitsPerEm
        self.hmtx = self.f["hmtx"]

    def adv(self, ch):
        return self.hmtx[self.cmap[ord(ch)]][0]

    def glyph(self, ch, matrix):
        pen = SVGPathPen(self.gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        self.gs[self.cmap[ord(ch)]].draw(TransformPen(pen, matrix))
        return pen.getCommands()

    def width(self, text, size, tracking=0.0):
        s = size / self.upm
        return sum(self.adv(c) * s for c in text) + tracking * (len(text) - 1)

    def fit_tracking(self, text, size, target):
        s = size / self.upm
        raw = sum(self.adv(c) * s for c in text)
        return (target - raw) / (len(text) - 1)

    def line(self, text, size, x, y, tracking=0.0, anchor="start"):
        """Texto em linha reta, convertido em um único path 'd'. Retorna (d, largura)."""
        s = size / self.upm
        w = self.width(text, size, tracking)
        cx = x - (w / 2 if anchor == "middle" else w if anchor == "end" else 0)
        parts = []
        for ch in text:
            if ch != " ":
                parts.append(self.glyph(ch, (s, 0, 0, -s, cx, y)))
            cx += self.adv(ch) * s + tracking
        return " ".join(p for p in parts if p), w

    def circle(self, text, size, cx, cy, r):
        """Texto em círculo completo (sentido horário, topo para fora), ajustado ao perímetro."""
        s = size / self.upm
        raw = sum(self.adv(c) * s for c in text)
        t = (2 * math.pi * r - raw) / len(text)
        parts, pos = [], 0.0
        for ch in text:
            a = self.adv(ch) * s
            if ch != " ":
                phi = (pos + a / 2) / r
                px, py = cx + r * math.sin(phi), cy - r * math.cos(phi)
                c, sn = math.cos(phi), math.sin(phi)
                matrix = (s * c, s * sn, s * sn, -s * c,
                          px - s * c * self.adv(ch) / 2,
                          py - s * sn * self.adv(ch) / 2)
                parts.append(self.glyph(ch, matrix))
            pos += a + t
        return " ".join(parts)


SERIF = Font("cormorant-garamond-latin-600-normal.woff")
SERIF_IT = Font("cormorant-garamond-latin-500-italic.woff")
SANS = Font("manrope-latin-500-normal.woff")
SANS_B = Font("manrope-latin-700-normal.woff")

# ----------------------------------------------------------------------------
# Helpers de SVG  (sempre via style="" para aceitar var(--x) no site e hex nos arquivos)
# ----------------------------------------------------------------------------
def fill(c):
    return f'style="fill:{c}"'


def stroke(c, w, extra=""):
    return f'style="fill:none;stroke:{c};stroke-width:{w}" {extra}'.strip()


def svg(viewbox, body, title, extra=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}" role="img" '
            f'aria-label="{title}"{extra}>{body}</svg>')


# ----------------------------------------------------------------------------
# LOGO A — ARCO  (monograma SL sob um arco: amparo / proteção)
# ----------------------------------------------------------------------------
def mark_a(P, A, BG):
    s_d, s_w = SERIF.line("S", 64, 0, 0)
    l_d, l_w = SERIF.line("L", 64, 0, 0)
    gap = -3.0
    total = s_w + gap + l_w
    x0 = 50 - total / 2
    sx = SERIF.line("S", 64, x0, 92)[0]
    lx = SERIF.line("L", 64, x0 + s_w + gap, 92)[0]
    return (
        f'<path {stroke(A, 2.8, "stroke-linecap=\"butt\"")} d="M8 122V52A42 42 0 0 1 92 52V122"/>'
        f'<path {stroke(A, 0.9)} d="M16 122V52A34 34 0 0 1 84 52V122"/>'
        f'<path {fill(P)} d="{sx}"/><path {fill(P)} d="{lx}"/>'
        f'<path {stroke(A, 1.2)} d="M38 101H62"/>'
        f'<circle cx="50" cy="19" r="1.7" {fill(A)}/>'
    ), "0 0 100 124"


def lockup_a(P, A, BG):
    mark, _ = mark_a(P, A, BG)
    name_size, name_track = 30, 5.6
    name_d, name_w = SERIF.line("SHEILA LACERDA", name_size, 104, 44, name_track)
    tag = "ADVOCACIA PREVIDENCIÁRIA E TRABALHISTA"
    tag_t = SANS.fit_tracking(tag, 8.4, name_w)
    tag_d, _ = SANS.line(tag, 8.4, 104, 71, tag_t)
    W = 104 + name_w + 2
    body = (
        f'<g transform="translate(0 6) scale(.74)">{mark}</g>'
        f'<path {fill(P)} d="{name_d}"/>'
        f'<path {stroke(A, 0.9)} d="M104 55.5H{104 + name_w:.1f}"/>'
        f'<path {fill(P)} d="{tag_d}"/>'
    )
    return body, f"0 0 {W:.1f} 100"


# ----------------------------------------------------------------------------
# LOGO B — SELO  (selo circular com balança)
# ----------------------------------------------------------------------------
def mark_b(P, A, BG):
    ring_text = SERIF.circle("SHEILA LACERDA · ADVOCACIA · ", 9.6, 50, 50, 35.2)
    return (
        f'<circle cx="50" cy="50" r="49" {stroke(P, 2)}/>'
        f'<circle cx="50" cy="50" r="45.6" {stroke(A, 0.7)}/>'
        f'<path {fill(P)} d="{ring_text}"/>'
        f'<circle cx="50" cy="50" r="30.4" {stroke(A, 0.7)}/>'
        # balança
        f'<circle cx="50" cy="29.6" r="2.3" {fill(A)}/>'
        f'<path {stroke(P, 1.7, "stroke-linecap=\"round\"")} d="M50 32V68"/>'
        f'<path {stroke(P, 1.7, "stroke-linecap=\"round\"")} d="M31 38.5H69"/>'
        f'<path {stroke(P, 0.8)} d="M31 38.5L24.5 55M31 38.5L37.5 55M69 38.5L62.5 55M69 38.5L75.5 55"/>'
        f'<path {fill(A)} d="M23 55H40A8.5 5.6 0 0 1 23 55ZM60 55H77A8.5 5.6 0 0 1 60 55Z"/>'
        f'<path {fill(P)} d="M43.5 67.5H56.5L58.6 71.5H41.4Z"/>'
    ), "0 0 100 100"


def lockup_b(P, A, BG):
    mark, _ = mark_b(P, A, BG)
    sh_d, sh_w = SERIF.line("Sheila", 42, 108, 44, 0.4)
    la_d, la_w = SERIF_IT.line("Lacerda", 42, 108 + sh_w + 9, 44, 0.4)
    name_w = sh_w + 9 + la_w
    tag = "DIREITO PREVIDENCIÁRIO E TRABALHISTA"
    tag_t = SANS.fit_tracking(tag, 8.4, name_w)
    tag_d, _ = SANS.line(tag, 8.4, 108, 70, tag_t)
    W = 108 + name_w + 2
    body = (
        f'<g transform="translate(0 4) scale(.92)">{mark}</g>'
        f'<path {fill(P)} d="{sh_d}"/><path {fill(P)} d="{la_d}"/>'
        f'<path {stroke(A, 0.9)} d="M108 55.5H{108 + name_w:.1f}"/>'
        f'<path {fill(P)} d="{tag_d}"/>'
    )
    return body, f"0 0 {W:.1f} 100"


# ----------------------------------------------------------------------------
# LOGO C — EQUILÍBRIO  (S geométrico + travessa; app-icon)
# ----------------------------------------------------------------------------
def mark_c(P, A, BG):
    # S geométrico feito de dois arcos de cores diferentes (sem travessa, para não lembrar um "$")
    return (
        f'<rect width="100" height="100" rx="24" {fill(P)}/>'
        f'<path {stroke(BG, 10, "stroke-linecap=\"butt\"")} d="M66 34.5A16 16 0 1 0 50 50.5"/>'
        f'<path {stroke(A, 10, "stroke-linecap=\"butt\"")} d="M50 49.5A16 16 0 1 1 34 65.5"/>'
    ), "0 0 100 100"


def lockup_c(P, A, BG):
    mark, _ = mark_c(P, A, BG)
    name_d, name_w = SANS_B.line("Sheila Lacerda", 33, 100, 44, -0.2)
    tag = "ADVOCACIA PREVIDENCIÁRIA E TRABALHISTA"
    tag_t = SANS.fit_tracking(tag, 8.2, name_w)
    tag_d, _ = SANS.line(tag, 8.2, 100, 66, tag_t)
    W = 100 + name_w + 2
    body = (
        f'<g transform="translate(0 6) scale(.8)">{mark}</g>'
        f'<path {fill(P)} d="{name_d}"/>'
        f'<path {stroke(A, 2.2, "stroke-linecap=\"round\"")} d="M101 53H113"/>'
        f'<path {fill(P)} d="{tag_d}"/>'
    )
    return body, f"0 0 {W:.1f} 92"



# ----------------------------------------------------------------------------
# Variantes COMPACTAS (marca + nome, sem tagline) — usadas no cabeçalho do site
# ----------------------------------------------------------------------------
def compact_a(P, A, BG):
    mark, _ = mark_a(P, A, BG)
    name_d, name_w = SERIF.line("SHEILA LACERDA", 32, 94, 60, 5.6)
    W = 94 + name_w + 2
    return (f'<g transform="translate(0 4) scale(.74)">{mark}</g>'
            f'<path {fill(P)} d="{name_d}"/>'
            f'<path {stroke(A, 0.9)} d="M94 69H{94 + name_w:.1f}"/>'), f"0 0 {W:.1f} 100"


def compact_b(P, A, BG):
    mark, _ = mark_b(P, A, BG)
    sh_d, sh_w = SERIF.line("Sheila", 42, 108, 63, 0.4)
    la_d, la_w = SERIF_IT.line("Lacerda", 42, 108 + sh_w + 9, 63, 0.4)
    W = 108 + sh_w + 9 + la_w + 2
    return (f'<g transform="translate(0 4) scale(.92)">{mark}</g>'
            f'<path {fill(P)} d="{sh_d}"/><path {fill(P)} d="{la_d}"/>'), f"0 0 {W:.1f} 100"


def compact_c(P, A, BG):
    mark, _ = mark_c(P, A, BG)
    name_d, name_w = SANS_B.line("Sheila Lacerda", 33, 100, 58, -0.2)
    W = 100 + name_w + 2
    return (f'<g transform="translate(0 6) scale(.8)">{mark}</g>'
            f'<path {fill(P)} d="{name_d}"/>'), f"0 0 {W:.1f} 92"


COMPACT = {"a": compact_a, "b": compact_b, "c": compact_c}

BUILDERS = {"a": (mark_a, lockup_a), "b": (mark_b, lockup_b), "c": (mark_c, lockup_c)}

# Para C, o "reverse" inverte o quadrado: fundo claro, S escuro.
def colors(key, reverse):
    pal = PALETTES[key]
    if key == "c":
        return (pal["bg"], pal["a"], pal["p"]) if reverse else (pal["p"], pal["a"], pal["bg"])
    return (pal["bg"], pal["a"], pal["p"]) if reverse else (pal["p"], pal["a"], pal["bg"])


def build_static():
    for key, (mk, lk) in BUILDERS.items():
        pal = PALETTES[key]
        for rev in (False, True):
            suffix = "-reverse" if rev else ""
            P, A, BG = colors(key, rev)
            title = f"Sheila Lacerda – Advocacia ({pal['name']})"
            body, vb = lk(P, A, BG)
            (OUT_LOGOS / f"logo-{key}-horizontal{suffix}.svg").write_text(svg(vb, body, title), encoding="utf-8")
            body, vb = mk(P, A, BG)
            (OUT_LOGOS / f"logo-{key}-mark{suffix}.svg").write_text(svg(vb, body, title), encoding="utf-8")
        # favicon: marca em quadrado de cor sólida
        P, A, BG = colors(key, True)
        body, vb = mk(P, A, BG)
        if key == "c":
            P, A, BG = colors(key, False)
            fav_body, _ = mk(P, A, BG)
            fav = svg("0 0 100 100", fav_body, "Sheila Lacerda")
        else:
            inner = f'<g transform="translate(17 9) scale(.66)">{body}</g>' if key == "a" else f'<g transform="translate(12 12) scale(.76)">{body}</g>'
            fav = svg("0 0 100 100", f'<rect width="100" height="100" rx="22" {fill(PALETTES[key]["p"])}/>{inner}', "Sheila Lacerda")
        (OUT_LOGOS / f"logo-{key}-favicon.svg").write_text(fav, encoding="utf-8")


def build_web_js():
    """Versão inline: cores vêm das CSS vars --lg-p, --lg-a, --lg-bg."""
    out = {}
    for key, (mk, lk) in BUILDERS.items():
        P, A, BG = "var(--lg-p)", "var(--lg-a)", "var(--lg-bg)"
        title = f"Sheila Lacerda – Advocacia ({PALETTES[key]['name']})"
        body, vb = lk(P, A, BG)
        lockup = svg(vb, body, title, ' class="lg lg-lockup" focusable="false"')
        body, vb = mk(P, A, BG)
        mark = svg(vb, body, title, ' class="lg lg-mark" focusable="false"')
        body, vb = COMPACT[key](P, A, BG)
        compact = svg(vb, body, title, ' class="lg lg-compact" focusable="false"')
        out[key] = {"name": PALETTES[key]["name"], "lockup": lockup, "compact": compact, "mark": mark}
    js = ("/* Gerado por tools/build_logos.py — não editar à mão. */\n"
          "window.SL_LOGOS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    OUT_JS.write_text(js, encoding="utf-8")


if __name__ == "__main__":
    build_static()
    build_web_js()
    print("ok:", sorted(p.name for p in OUT_LOGOS.glob("*.svg")))
