#!/usr/bin/env python3
"""Infographic: the two paths of the "Pregunta a tu blog" RAG assistant, ingesting posts and answering a question.

Writes public/img/diagrams/10-ask-your-blog-{light,dark}.svg with the blog colors.
Usage: python3 diagrams/infographics/10-ask-your-blog.py

The SVG carries its own styles and uses system fonts, so it works inside an <img>.
Numbers are the order of the steps in each path.
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parents[2] / "public" / "img" / "diagrams"
NAME = "10-ask-your-blog"

W = 1200
MARGIN, GAP = 24, 24
LANE_W = (W - 2 * MARGIN - GAP) // 2
LANE_Y = 92
STEP_H, STEP_GAP = 90, 18
STEPS_Y = 150

SANS = "'Geist', 'Segoe UI', system-ui, -apple-system, sans-serif"
MONO = "'Geist Mono', 'Cascadia Code', Consolas, ui-monospace, monospace"

PALETTES = {
    "dark": dict(
        surface="#0B0E14", box="#141925", border="#232B3B", text="#E6EDF3", muted="#8B96A5",
        accents=["#5CC8FF", "#B8F25B"], on_accent="#0B0E14",
    ),
    "light": dict(
        surface="#FFFFFF", box="#ECEFF3", border="#D9DEE5", text="#0B0E14", muted="#556070",
        accents=["#0B6FB8", "#3B7A00"], on_accent="#FFFFFF",
    ),
}

# Each step: number in the post, interface, when it runs, what it is good for.
# repeat=True marks an interceptor already shown in full in the other lane.
LANES = [
    dict(
        title="Ingestar",
        call="POST /api/v1/ingest",
        steps=[
            dict(n=1, name="PostReader", when="Lee los .md y .mdx de src/content/posts", use="Solo published y sin noindex"),
            dict(n=2, name="MarkdownChunker", when="Parte por ## y ### sin cortar bloques de código", use="Trozos de hasta 2000 caracteres"),
            dict(n=3, name="nomic-embed-text (Ollama)", when="Un vector de 768 dimensiones por trozo", use="Se embebe «Título > sección» y el texto"),
            dict(n=4, name="pgvector (PostgreSQL)", when="Guarda el trozo y su vector", use="Salta los posts cuyo hash no cambió"),
        ],
    ),
    dict(
        title="Preguntar",
        call="POST /api/v1/ask",
        steps=[
            dict(n=1, name="Retriever", when="Embebe la pregunta y busca los 5 trozos más cercanos", use="Similitud coseno"),
            dict(n=2, name="MinScore 0,5", when="Si el mejor trozo no llega, no se llama al modelo", use="Responde «No lo sé»"),
            dict(n=3, name="Groq, con Ollama de reserva", when="Pide JSON con found, answer y citationIds", use="Si el proveedor falla, pasa al siguiente"),
            dict(n=4, name="Validación de citas", when="Descarta los ids que no estaban en el contexto", use="Sin ninguna cita válida: «No lo sé»"),
            dict(n=5, name="Respuesta", when="Las URLs salen de los metadatos, no del modelo", use="Texto y enlaces a los posts"),
        ],
    ),
]

H = STEPS_Y + 5 * STEP_H + 4 * STEP_GAP + 64


def text(x, y, content, size, fill, family=SANS, weight=400, anchor="start", spacing=None):
    extra = f' letter-spacing="{spacing}"' if spacing else ""
    return (
        f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}"{extra}>{escape(content)}</text>'
    )


def step(x, y, data, p, accent):
    repeat = data["use"] is None
    stroke = p["border"] if repeat else accent
    dash = ' stroke-dasharray="5 4"' if repeat else ""
    parts = [
        f'<rect x="{x}" y="{y}" width="{LANE_W - 32}" height="{STEP_H}" rx="10" fill="{p["box"]}" '
        f'stroke="{stroke}" stroke-width="1.5"{dash}/>',
    ]
    cx, cy = x + 30, y + 30
    if repeat:
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="none" stroke="{accent}" stroke-width="1.5"/>')
        parts.append(text(cx, cy + 5, str(data["n"]), 14, accent, MONO, 700, "middle"))
    else:
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="{accent}"/>')
        parts.append(text(cx, cy + 5, str(data["n"]), 14, p["on_accent"], MONO, 700, "middle"))
    tx = x + 56
    parts.append(text(tx, y + 34, data["name"], 17, p["text"], MONO, 600))
    parts.append(text(tx, y + 58, data["when"], 14, p["muted"]))
    if not repeat:
        parts.append(text(tx, y + 79, data["use"], 14, accent, SANS, 500))
    return "".join(parts)


def lane(index, data, p):
    x0 = MARGIN + index * (LANE_W + GAP)
    accent = p["accents"][index]
    lane_h = H - LANE_Y - 40
    parts = [
        f'<rect x="{x0}" y="{LANE_Y}" width="{LANE_W}" height="{lane_h}" rx="14" fill="{p["surface"]}" stroke="{p["border"]}"/>',
        f'<rect x="{x0}" y="{LANE_Y}" width="{LANE_W}" height="5" rx="2.5" fill="{accent}"/>',
        text(x0 + 16, LANE_Y + 36, data["title"].upper(), 13, accent, MONO, 600, spacing="1.4"),
        text(x0 + LANE_W - 16, LANE_Y + 36, data["call"], 13, p["muted"], MONO, 400, "end"),
    ]
    for i, s in enumerate(data["steps"]):
        y = STEPS_Y + i * (STEP_H + STEP_GAP)
        parts.append(step(x0 + 16, y, s, p, accent))
        if i < len(data["steps"]) - 1:
            ax = x0 + 16 + 30
            parts.append(
                f'<line x1="{ax}" y1="{y + STEP_H + 2}" x2="{ax}" y2="{y + STEP_H + STEP_GAP - 3}" '
                f'stroke="{p["muted"]}" stroke-width="1.5" marker-end="url(#arrow)"/>'
            )
    return "".join(parts)


def build(theme):
    p = PALETTES[theme]
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img">',
        f'<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
        f'<path d="M0 0L10 5L0 10z" fill="{p["muted"]}"/></marker></defs>',
        text(MARGIN, 44, "Cómo responde «Pregunta a tu blog»", 28, p["text"], SANS, 700),
        text(MARGIN, 68, "Dos caminos: indexar los posts una vez y responder cada pregunta con sus trozos.", 15, p["muted"]),
    ]
    parts += [lane(i, data, p) for i, data in enumerate(LANES)]
    parts.append(text(W - MARGIN, H - 12, "mookiefumi.com", 13, p["muted"], MONO, 500, "end"))
    parts.append("</svg>")
    return "".join(parts)


for theme in PALETTES:
    (OUT / f"{NAME}-{theme}.svg").write_text(build(theme) + "\n", encoding="utf-8")
