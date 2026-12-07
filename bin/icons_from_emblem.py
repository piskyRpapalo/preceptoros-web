#!/usr/bin/env python3
"""icons_from_emblem.py · favicon, PWA icons, social card and the Preceptor's speaking frames, generated from the emblem.

    python3 bin/icons_from_emblem.py              # says what would change, touches nothing
    python3 bin/icons_from_emblem.py --escribir   # writes the files
    python3 bin/icons_from_emblem.py --comprobar  # exits 1 if what is published is not what this generates

WHY. Signature F2-8 (Sovereign, 2026-10-10) set the rule that still holds: these files are never
painted by hand, one generator makes all of them from one source, and what is published must be
exactly what the generator produces.

Order of the Sovereign, 2026-12-06: the marble and violet face retires from the main icon and from the app's logo;
the emblem is our blue crab. The source is the crab you walk with on the map, public/game/crab_body.js, recorded
by atlas/emblem/crab_strokes.mjs as flat polygons and strokes and painted here with Pillow (no font, no browser),
so the same Pillow gives the same bytes. The crab stands on a round light pool (a tide pool seen from above), so its
ink outline and legs read on the dark tile and on dark panels alike. The speaking frames (assets/caras/preceptor-
habla0..2-180.webp) are the same crab: claws closed, half open, open and raised, as the head that talks in the game.
"""
import argparse
import hashlib
import io
import json
import pathlib
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
A = RAIZ / "public" / "assets"
TRAZOS = RAIZ / "atlas" / "emblem" / "crab_strokes.mjs"
FONDO = (0x1E, 0x18, 0x26)          # background_color of the manifest (NEUTRAL.ink)
S = 4                               # drawn at 4x and reduced

# The poses (crab_body.pose fields): the emblem greets with its claws up; the three speaking frames open in turn.
POSES = {
    "emblema": {"raise": 0.75, "open": 0.85},
    "habla0": {"raise": 0.15, "open": 0.08},
    "habla1": {"raise": 0.35, "open": 0.5},
    "habla2": {"raise": 0.6, "open": 1.0},
}


def rgb(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def mezcla(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


_cache = {}


def trazos():
    """The crab, one drawing per pose, from the game's own body. Node is required: without it there is no emblem."""
    if not _cache:
        nombres = list(POSES)
        r = subprocess.run(["node", str(TRAZOS), json.dumps([POSES[n] for n in nombres])],
                           cwd=RAIZ, capture_output=True, text=True, timeout=60, check=True)
        d = json.loads(r.stdout)
        _cache.update(d)
        _cache["por_pose"] = dict(zip(nombres, d.pop("drawings")))
    return _cache


def charca():
    """The pool under the crab: the light sea band toward paper (FRONT_DOOR.cyan → NEUTRAL.paper), and its rim."""
    t = trazos()
    luz = mezcla(rgb(t["cyan"]), rgb(t["paper"]), 0.55)
    return luz, mezcla(rgb(t["sea"]), rgb(t["ink"]), 0.35)


def pinta(d, ops, ox, oy, k):
    """Replays the recorded body: fills as polygons, strokes as wide polylines with round joins and caps."""
    for o in ops:
        c = rgb(o["color"])
        for sub in o["subs"]:
            pts = [(ox + x * k, oy + y * k) for x, y in sub["pts"]]
            if o["op"] == "fill":
                if len(pts) > 2:
                    d.polygon(pts, fill=c)
                continue
            w = max(1.0, o["width"] * k)
            if sub["closed"]:
                pts = pts + [pts[0]]
            d.line(pts, fill=c, width=round(w), joint="curve")
            r = w / 2
            for x, y in ((pts[0], pts[-1]) if not sub["closed"] else ()):
                d.ellipse([x - r, y - r, x + r, y + r], fill=c)


def caja(ops):
    xs = [p[0] for o in ops for s in o["subs"] for p in s["pts"]]
    ys = [p[1] for o in ops for s in o["subs"] for p in s["pts"]]
    return min(xs), min(ys), max(xs), max(ys)


def lienzo(ancho, alto, frac, pose="emblema", fondo=FONDO, cx=None):
    """The crab on its pool, centred in a tile. frac: the pool's diameter as a share of the shorter side."""
    from PIL import Image, ImageDraw
    t = trazos()
    ops = t["por_pose"][pose]
    luz, borde = charca()
    W, H = ancho * S, alto * S
    im = Image.new("RGBA", (W, H), fondo + (255,) if fondo else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    diam = min(W, H) * frac
    px = W / 2 if cx is None else cx * S
    py = H / 2
    d.ellipse([px - diam / 2, py - diam / 2, px + diam / 2, py + diam / 2], fill=luz, outline=borde, width=max(1, round(diam * 0.035)))
    x0, y0, x1, y1 = caja(trazos()["por_pose"]["habla2"] if pose.startswith("habla") else ops)
    # The crab fills 78 % of the pool's width; its own box is centred in the pool, a touch low (it stands, it does not float).
    k = diam * 0.78 / (x1 - x0)
    ox = px - (x0 + x1) / 2 * k
    oy = py - (y0 + y1) / 2 * k + diam * 0.03
    pinta(d, ops, ox, oy, k)
    return im.resize((ancho, alto), Image.LANCZOS)


def png(ancho, alto, frac, cx=None):
    b = io.BytesIO()
    from PIL import Image
    # 64 colours without dither: the edges keep their smoothing and the file is about a quarter lighter.
    lienzo(ancho, alto, frac, cx=cx).convert("RGB").quantize(colors=64, method=Image.Quantize.MEDIANCUT,
                                                            dither=Image.Dither.NONE).save(b, "PNG", optimize=True)
    return b.getvalue()


def ico():
    """/favicon.ico (2026-11-14): crawlers ask for it first; the same crab at 16, 32 and 48 px (48 is Google's unit)."""
    b = io.BytesIO()
    lienzo(256, 256, 0.96).convert("RGB").save(b, "ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    return b.getvalue()


def cara(pose):
    """A speaking frame: 180 px, transparent around the pool, as the old pixel frames were."""
    b = io.BytesIO()
    lienzo(180, 180, 0.98, pose=pose, fondo=None).save(b, "WEBP", lossless=True, quality=100, method=6)
    return b.getvalue()


def ficheros():
    return {
        "icon-192.png": png(192, 192, 0.86),
        "icon-512.png": png(512, 512, 0.86),
        # maskable: Android crops to a circle of radius 0.40 * side; the pool stays inside it.
        "icon-512-maskable.png": png(512, 512, 0.74),
        "og-card.png": png(1200, 630, 0.86),
        "../favicon.ico": ico(),   # served at the site root, where crawlers look
        "caras/preceptor-habla0-180.webp": cara("habla0"),
        "caras/preceptor-habla1-180.webp": cara("habla1"),
        "caras/preceptor-habla2-180.webp": cara("habla2"),
    }


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--escribir", action="store_true")
    ap.add_argument("--comprobar", action="store_true")
    a = ap.parse_args(argv)
    distintos = []
    for nombre, datos in ficheros().items():
        ruta = A / nombre
        igual = ruta.is_file() and ruta.read_bytes() == datos
        if not igual:
            distintos.append(nombre)
        print("%-34s %7d B  %s  %s" % (nombre, len(datos), hashlib.sha256(datos).hexdigest()[:12],
                                      "IGUAL" if igual else "CAMBIA"))
        if a.escribir and not igual:
            ruta.write_bytes(datos)
    if a.comprobar:
        return 1 if distintos else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
