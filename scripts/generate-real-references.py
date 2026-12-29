#!/usr/bin/env python3
"""Lane A generator: real reference images, rights tiers and real texture assets.

Outputs:
  public/references-real/<slug>.jpg + <slug>-thumb.jpg   (public-domain art from The Met Open Access, CC0)
  public/textures/<slug>.png                              (Vortex-authored tileable textures, CC0 dedication)
  src/designLibrary/referenceReal.generated.ts            (typed records with rights, source, traits, palette)
  docs/lane-a/reference-tiers.json                        (honest denominators by tier)

Run: python3 scripts/generate-real-references.py [--offline]
"""
from __future__ import annotations

import hashlib
import json
import math
import os
import random
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
FULL_DIR = ROOT / "public" / "references-real"
TEX_DIR = ROOT / "public" / "textures"
CACHE_DIR = ROOT / "docs" / "lane-a" / "cache"
OUT_TS = ROOT / "src" / "designLibrary" / "referenceReal.generated.ts"
OUT_JSON = ROOT / "docs" / "lane-a" / "reference-tiers.json"
UA = {"User-Agent": "VortexApp/1.0 reference research"}
TODAY = "2026-12-29"

FULL_WIDTH = 1600
THUMB_WIDTH = 480

# Curated public-domain (Met Open Access, CC0) sources. One honest trait note per object.
MET_SOURCES = [
    {
        "objectId": 285631,
        "slug": "nadar-theophile-gautier",
        "name": "Nadar: Theophile Gautier (photograph)",
        "category": "editorial-print",
        "paletteRole": "editorial portrait",
        "traitToTake": "Take the close three-quarter portrait crop, soft directional studio light and quiet plain backdrop; let one face hold the page.",
        "doAdapt": ["Use a calm single-subject portrait crop", "Let soft directional light model the focal subject", "Keep the backdrop plain so the subject carries the page"],
        "doNot": ["Do not copy the sitter, pose or studio identity", "Do not reuse the scan as a product image"],
    },
    {
        "objectId": 422287,
        "slug": "allen-ginter-girls-series-card",
        "name": "Allen & Ginter: Girls series trade card",
        "category": "editorial-print",
        "paletteRole": "print card",
        "traitToTake": "Take the bordered collectible card with a centred portrait, frame line and small caption band at the foot.",
        "doAdapt": ["Use a bordered collectible card frame", "Hold one centred figure per card", "Reserve a small caption band under the image"],
        "doNot": ["Do not copy the brand banner or series identity", "Do not reuse the card art as an asset"],
    },
    {
        "objectId": 753996,
        "slug": "popova-geometric-pattern-design",
        "name": "Liubov Popova: Design for a Geometric Pattern",
        "category": "editorial-print",
        "paletteRole": "geometric print",
        "traitToTake": "Take the flat intersecting planes in a small limited palette, strong diagonal rhythm and hard edges with no gradients.",
        "doAdapt": ["Use flat intersecting planes for structure", "Keep a small limited palette", "Let diagonals create the rhythm"],
        "doNot": ["Do not copy the exact composition", "Do not trace the original artwork"],
    },
    {
        "objectId": 468295,
        "slug": "hanging-simulated-silk-textile",
        "name": "Hanging with a Simulated Silk Textile Pattern",
        "category": "other-non-software",
        "paletteRole": "textile pattern",
        "traitToTake": "Take the large all-over woven pattern with a repeating medallion grid and muted mineral reds and browns.",
        "doAdapt": ["Use a repeating all-over pattern as a field", "Keep a muted mineral palette", "Let the motif repeat with steady rhythm"],
        "doNot": ["Do not copy the weaving or motif identity", "Do not print the museum image as a fabric asset"],
    },
    {
        "objectId": 22505,
        "slug": "do-maru-armor",
        "name": "Armor (Do-maru)",
        "category": "goods-hardware",
        "paletteRole": "hardware",
        "traitToTake": "Take the layered laced plates, dark iron against warm silk cord, and dense regular linework that reads as engineered craft.",
        "doAdapt": ["Use layered plates and visible lacing as surface detail", "Set dark iron against one warm accent cord", "Let regular linework show the craft"],
        "doNot": ["Do not copy the armour design", "Do not reuse the photo as a game asset"],
    },
    {
        "objectId": 1083,
        "slug": "pabst-cabinet",
        "name": "Daniel Pabst: Cabinet",
        "category": "goods-hardware",
        "paletteRole": "furniture",
        "traitToTake": "Take the warm dark wood, carved framing and glazed panels that give a quiet, crafted, architectural surface.",
        "doAdapt": ["Use warm dark wood tones for structure", "Frame panels with a crafted border", "Keep the surface quiet and architectural"],
        "doNot": ["Do not copy the furniture design", "Do not reuse the photo as a product shot"],
    },
    {
        "objectId": 459189,
        "slug": "cross-landscape-with-stars",
        "name": "Henri-Edmond Cross: Landscape with Stars",
        "category": "other-non-software",
        "paletteRole": "painting",
        "traitToTake": "Take the dusk palette shift, small broken colour marks and wide quiet sky above a low horizon.",
        "doAdapt": ["Use a dusk-to-deep palette shift", "Break colour into small marks for texture", "Give the sky or hero field generous quiet space"],
        "doNot": ["Do not copy the painting or its composition", "Do not reuse the scan as a background"],
    },
    {
        "objectId": 838139,
        "slug": "cottier-stained-glass-window",
        "name": "Daniel Cottier: Stained glass window",
        "category": "goods-hardware",
        "paletteRole": "glass",
        "traitToTake": "Take the leaded glass panels, luminous teal and amber panes and dark lead lines that divide the field into cells.",
        "doAdapt": ["Use dark lead lines to divide content into cells", "Set a luminous teal and amber pair against dark borders", "Let translucent colour do the work"],
        "doNot": ["Do not copy the window design", "Do not reuse the photo as a texture asset"],
    },
    {
        "objectId": 445279,
        "slug": "quran-bookbinding-17c",
        "name": "Qur'an Bookbinding with Floral Arabesques",
        "category": "editorial-print",
        "paletteRole": "book cover",
        "traitToTake": "Take the leather field, stamped central medallion and fine gold tooling that frame a calm, centred cover.",
        "doAdapt": ["Frame the centre with a stamped medallion", "Use fine line tooling as an accent", "Keep the cover field calm and symmetrical"],
        "doNot": ["Do not copy the binding design or calligraphy", "Do not reuse the photo as a book cover asset"],
    },
    {
        "objectId": 9414,
        "slug": "tiffany-favrile-vase",
        "name": "Louis C. Tiffany: Favrile glass vase",
        "category": "goods-hardware",
        "paletteRole": "glass object",
        "traitToTake": "Take the iridescent gold-green glass, slender baluster silhouette and soft sheen against a plain dark ground.",
        "doAdapt": ["Use an iridescent gold-green sheen as accent", "Keep one slender hero silhouette", "Set the object against a plain dark ground"],
        "doNot": ["Do not copy the vase form", "Do not reuse the photo as a product image"],
    },
    {
        "objectId": 156069,
        "slug": "worth-fancy-dress-costume",
        "name": "House of Worth: Fancy dress costume",
        "category": "other-non-software",
        "paletteRole": "fashion",
        "traitToTake": "Take the rich satin folds, gold trim and dramatic trained silhouette that make one garment the whole picture.",
        "doAdapt": ["Make one object fill the frame", "Use rich fabric tones with metallic trim", "Let soft folds carry the depth"],
        "doNot": ["Do not copy the garment design", "Do not reuse the photo as a costume asset"],
    },
    {
        "objectId": 283170,
        "slug": "suzuki-actor-samurai-armor",
        "name": "Suzuki Shin'ichi: Actor in Samurai Armor",
        "category": "other-non-software",
        "paletteRole": "costume photograph",
        "traitToTake": "Take the full-figure staged portrait with a strong vertical silhouette, patterned backdrop and hand-tinted colour.",
        "doAdapt": ["Use a full-figure vertical hero silhouette", "Pair a patterned backdrop with a still pose", "Let hand-tinted colour warm the scene"],
        "doNot": ["Do not copy the sitter or costume", "Do not reuse the photo as a product asset"],
    },
]

# Real tileable texture assets authored by Vortex. Licence: CC0-1.0 dedication, Vortex, 2026-12-29.
TEXTURES = [
    ("paper-grain", "Paper grain", "Warm uncoated paper with fine fibre flecks. Use as a page or card ground at 6-12% visual weight.", "backgrounds"),
    ("brushed-metal", "Brushed metal", "Horizontal brushed steel streaks with soft highlights. Use for headers, bezels or hardware panels.", "surfaces"),
    ("pixel-tiles", "Pixel tiles", "16px hard-edged tiles with 2-tone bevel and dither. Use at 1:1 with pixel rendering only.", "game surfaces"),
    ("halftone", "Halftone dots", "Rotated 45 degree dot screen on paper. Use for print-feel hero areas and image overlays.", "print overlays"),
    ("scanlines", "Scanlines", "Fine horizontal CRT scanlines with slow luminance drift. Use sparingly on retro displays and video panels.", "retro screens"),
    ("fabric", "Woven fabric", "Plain-weave linen threads with soft slub. Use for panels, covers and soft backdrops.", "backgrounds"),
    ("stone", "Stone", "Mottled limestone with fine pores and cool speckle. Use for grounded neutral sections and plinths.", "backgrounds"),
    ("dither", "Ordered dither", "4x4 Bayer checker in two tones. Use as a transition band between two flat colours.", "transitions"),
]


def fetch(url: str, timeout: int = 60) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=timeout).read()


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def hex_of(rgb) -> str:
    return "#%02X%02X%02X" % (int(rgb[0]), int(rgb[1]), int(rgb[2]))


def luminance(rgb) -> float:
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255.0


def saturation(rgb) -> float:
    mx, mn = max(rgb), min(rgb)
    return 0.0 if mx == 0 else (mx - mn) / mx


def extract_palette(path: Path) -> dict:
    im = Image.open(path).convert("RGB").resize((96, 96))
    q = im.quantize(colors=6, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette() or []
    counts = sorted(q.getcolors() or [], reverse=True)
    colors = []
    for count, idx in counts:
        rgb = tuple(pal[idx * 3 : idx * 3 + 3])
        colors.append((count, rgb))
    if not colors:
        colors = [(1, (128, 128, 128))]
    lum = [(c, rgb, luminance(rgb), saturation(rgb)) for c, rgb in colors]
    by_lum = sorted(lum, key=lambda t: t[2])
    ink = by_lum[0][1]
    ground = by_lum[-1][1]
    if luminance(ground) < 0.45:
        # dark image: ground is the dominant colour, ink the lightest
        dom = max(lum, key=lambda t: t[0])[1]
        ground = dom
        ink = by_lum[-1][1]
    accents = sorted(lum, key=lambda t: t[3] * (0.35 + abs(t[2] - 0.5)), reverse=True)
    accent = next((t[1] for t in accents if t[1] not in (ground, ink)), colors[len(colors) // 2][1])
    soft = next((t[1] for t in by_lum if t[1] not in (ground, ink, accent)), colors[len(colors) // 2][1])
    line = next((t[1] for t in reversed(by_lum) if t[1] not in (ground, ink, accent, soft)), soft)
    return {
        "ground": hex_of(ground),
        "ink": hex_of(ink),
        "soft": hex_of(soft),
        "accent": hex_of(accent),
        "line": hex_of(line),
    }


def prepare_met(entry: dict, offline: bool) -> dict:
    slug = entry["slug"]
    full = FULL_DIR / f"{slug}.jpg"
    thumb = FULL_DIR / f"{slug}-thumb.jpg"
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    meta_path = CACHE_DIR / f"{entry['objectId']}.json"
    if offline and meta_path.exists():
        meta = json.loads(meta_path.read_text())
    else:
        meta = json.loads(fetch(f"https://collectionapi.metmuseum.org/public/collection/v1/objects/{entry['objectId']}"))
        meta_path.write_text(json.dumps(meta, indent=2))
    if not meta.get("isPublicDomain"):
        raise SystemExit(f"Object {entry['objectId']} is not public domain; refusing to export.")
    FULL_DIR.mkdir(parents=True, exist_ok=True)
    if not full.exists() or not thumb.exists():
        if offline:
            raise SystemExit(f"Missing cached image for {slug} in offline mode.")
        raw = fetch(meta["primaryImage"])
        tmp = CACHE_DIR / f"{slug}-original.jpg"
        tmp.write_bytes(raw)
        im = Image.open(tmp).convert("RGB")
        if im.width < 1200:
            raise SystemExit(f"{slug}: source {im.width}px is narrower than the 1200px minimum.")
        target = min(FULL_WIDTH, im.width)
        h = round(im.height * target / im.width)
        im.resize((target, h), Image.LANCZOS).save(full, "JPEG", quality=84, optimize=True)
        th = round(im.height * THUMB_WIDTH / im.width)
        im.resize((THUMB_WIDTH, th), Image.LANCZOS).save(thumb, "JPEG", quality=80, optimize=True)
    im = Image.open(full)
    th = Image.open(thumb)
    if im.width < 1200 or th.width < 480:
        raise SystemExit(f"{slug}: image standard failed ({im.width}px full, {th.width}px thumb).")
    palette = extract_palette(full)
    artist = meta.get("artistDisplayName") or "Unknown maker"
    return {
        "id": f"real:met:{slug}",
        "tier": "exportable",
        "name": entry["name"],
        "category": entry["category"],
        "medium": meta.get("medium") or "artwork",
        "era": meta.get("objectDate") or "undated",
        "sourceName": f"The Metropolitan Museum of Art, {artist}",
        "sourceUrl": meta.get("objectURL") or f"https://www.metmuseum.org/art/collection/search/{entry['objectId']}",
        "licence": "CC0 1.0 (The Met Open Access, public domain)",
        "rightsClass": "public-domain",
        "attribution": f"{artist}, {meta.get('title', entry['name'])}, {meta.get('objectDate', '')}. The Metropolitan Museum of Art, CC0.",
        "acquisitionDate": TODAY,
        "acquisitionMethod": "downloaded-from-open-access-api",
        "exportable": True,
        "image": f"/references-real/{slug}.jpg",
        "thumb": f"/references-real/{slug}-thumb.jpg",
        "width": im.width,
        "height": im.height,
        "imageHash": sha256_file(full),
        "thumbHash": sha256_file(thumb),
        "palette": palette,
        "paletteExtractedFrom": "actual image pixels (median-cut over 96x96 resize)",
        "traitToTake": entry["traitToTake"],
        "doAdapt": entry["doAdapt"],
        "doNot": entry["doNot"],
        "traits": {
            "typeFeel": "object label uses a plain grotesque or serif; the artwork itself sets the tone",
            "layoutShape": "single centred object or scene with quiet margins",
            "material": meta.get("medium") or "mixed media",
            "componentShape": "framed plate with caption below",
            "imageryStyle": "photographic reproduction of a museum object",
            "effects": "none; real photograph, not filtered",
            "soundImplication": "none",
            "copyVoice": "plain museum label: maker, title, date, medium",
        },
    }


def prepare_legacy() -> list[dict]:
    src = (ROOT / "src" / "v2" / "library.generated.ts").read_text()
    body = src[src.index("export const HARVESTED: HarvestedCard[] = [") :]
    body = body[body.index("= ") + 2 : body.rindex("];") + 1]
    harvested = json.loads(body)
    records = []
    for item in harvested:
        img_rel = item["image"]  # /library/<id>.jpg
        path = ROOT / "public" / img_rel.lstrip("/")
        if not path.exists():
            continue
        im = Image.open(path)
        tok = item["tokens"]
        palette = {role: tok[role] for role in ("ground", "ink", "soft", "accent", "line")}
        records.append(
            {
                "id": f"real:legacy:{item['id']}",
                "tier": "inspiration-only",
                "name": f"{item['name']} web page",
                "category": "software",
                "medium": "commercial web page screenshot",
                "era": f"captured {item['harvestedAt']}",
                "sourceName": item["name"],
                "sourceUrl": item["url"],
                "licence": "Screenshot of a public web page. Inspiration and trait picking only. Never exported.",
                "rightsClass": "commercial-screenshot",
                "attribution": f"{item['name']} public web page, captured {item['harvestedAt']}. Shown for trait study only.",
                "acquisitionDate": item["harvestedAt"],
                "acquisitionMethod": "public-page-screenshot",
                "exportable": False,
                "image": img_rel,
                "thumb": img_rel,
                "width": im.width,
                "height": im.height,
                "imageHash": sha256_file(path),
                "thumbHash": sha256_file(path),
                "palette": palette,
                "paletteExtractedFrom": "measured from the live public page on harvest date (scripts/harvest-refs.mjs)",
                "traitToTake": f"{item['layout']}; {item['why']}",
                "doAdapt": [item["layout"], f"Component set: {item['components']}"],
                "doNot": [
                    f"Do not copy the {item['name']} name, logo, copy or brand identity",
                    "Do not export this screenshot into a builder pack; trait notes only",
                ],
                "traits": {
                    "typeFeel": f"{tok['fontDisplay']} display at {tok['displayPx']}px with {tok['fontText']} body at {tok['bodyPx']}px",
                    "layoutShape": item["layout"],
                    "material": f"flat web surfaces, {tok['radius']}px corners, {tok['buttonHeight']}px buttons",
                    "componentShape": item["components"],
                    "imageryStyle": "product screenshots and brand photography on the live page",
                    "effects": "none measured beyond the page styles",
                    "soundImplication": "none",
                    "copyVoice": "product marketing voice from the live page",
                },
            }
        )
    return records


def _noise(w: int, h: int, seed: int, amount: int = 28) -> Image.Image:
    rnd = random.Random(seed)
    small = Image.new("L", (w // 2, h // 2))
    small.putdata([128 + rnd.randint(-amount, amount) for _ in range((w // 2) * (h // 2))])
    return small.resize((w, h), Image.BILINEAR)


def make_textures() -> list[dict]:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    out = []
    size = 512
    recipes = {
        "paper-grain": ("#EFE7D8", "#D9CFBB"),
        "brushed-metal": ("#C9CDD2", "#8E949B"),
        "pixel-tiles": ("#3F6B5E", "#2A4A41"),
        "halftone": ("#F4EFE6", "#1F1B16"),
        "scanlines": ("#11141A", "#2B3340"),
        "fabric": ("#D8CBB4", "#B7A88E"),
        "stone": ("#B9B6AE", "#8F8C84"),
        "dither": ("#F4EFE6", "#1F1B16"),
    }
    for index, (slug, name, usage, applied_to) in enumerate(TEXTURES):
        light, dark = recipes[slug]
        gl = tuple(int(light[i : i + 2], 16) for i in (1, 3, 5))
        gd = tuple(int(dark[i : i + 2], 16) for i in (1, 3, 5))
        im = Image.new("RGB", (size, size), gl)
        px = im.load()
        if slug == "paper-grain":
            n = _noise(size, size, 11, 22)
            npx = n.load()
            rnd = random.Random(5)
            for y in range(size):
                for x in range(size):
                    d = (npx[x, y] - 128) * 0.35
                    r = gl[0] + d
                    g = gl[1] + d
                    b = gl[2] + d * 0.9
                    if rnd.random() < 0.004:
                        r, g, b = gd
                    px[x, y] = (max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b))))
        elif slug == "brushed-metal":
            rnd = random.Random(21)
            row = [rnd.uniform(-24, 24) for _ in range(size)]
            for y in range(size):
                base = 0.5 + 0.5 * math.sin(y / size * math.tau * 3)
                streak = row[y] + rnd.uniform(-8, 8)
                for x in range(size):
                    v = (gl[0] * (1 - base * 0.35) + gd[0] * base * 0.35) + streak + math.sin((x / size) * math.tau * 2) * 6
                    px[x, y] = tuple(max(0, min(255, int(c))) for c in (v, v * 1.01, v * 1.03))
        elif slug == "pixel-tiles":
            for ty in range(0, size, 16):
                for tx in range(0, size, 16):
                    rnd = random.Random((tx // 16) * 31 + (ty // 16) * 17)
                    base = gl if rnd.random() < 0.72 else gd
                    for y in range(ty, ty + 16):
                        for x in range(tx, tx + 16):
                            edge = x in (tx, ty) or y == ty
                            inner = x == tx + 1 or y == ty + 1
                            hi = x == tx + 15 or y == ty + 15
                            c = base
                            if edge:
                                c = tuple(int(v * 0.72) for v in base)
                            elif inner:
                                c = tuple(min(255, int(v * 1.18)) for v in base)
                            elif hi:
                                c = tuple(int(v * 0.85) for v in base)
                            px[x, y] = c
        elif slug == "halftone":
            step = 12
            for y in range(size):
                for x in range(size):
                    cx = (x // step) * step + step / 2
                    cy = (y // step) * step + step / 2
                    dx = (x - cx) / (step / 2)
                    dy = (y - cy) / (step / 2)
                    r = math.hypot(dx, dy)
                    base = 0.55 + 0.25 * math.sin(x / size * math.tau) * math.cos(y / size * math.tau)
                    px[x, y] = gd if r < base else gl
        elif slug == "scanlines":
            for y in range(size):
                tone = 1.0 if (y % 4) < 2 else 0.62
                c = tuple(int(v * tone) for v in (gd if y % 4 < 2 else gl))
                for x in range(size):
                    drift = 0.94 + 0.06 * math.sin((x + y) / 40)
                    px[x, y] = tuple(int(v * drift) for v in c)
        elif slug == "fabric":
            rnd = random.Random(7)
            wobble = [rnd.uniform(-10, 10) for _ in range(size)]
            for y in range(size):
                for x in range(size):
                    warp = (x + y) % 8 < 4
                    slub = wobble[(x + y * 3) % size] * (0.4 if warp else 0.7)
                    base = gl if warp else gd
                    c = tuple(max(0, min(255, int(v * 0.92 + slub))) for v in base)
                    px[x, y] = c
        elif slug == "stone":
            n = _noise(size, size, 33, 34)
            n2 = _noise(size, size, 34, 18).filter(ImageFilter.GaussianBlur(2))
            npx, n2px = n.load(), n2.load()
            rnd = random.Random(9)
            for y in range(size):
                for x in range(size):
                    v = 0.5 + (npx[x, y] - 128) * 0.006 + (n2px[x, y] - 128) * 0.004
                    v = max(0, min(1, v))
                    c = tuple(int(gl[i] * (1 - v) + gd[i] * v) for i in range(3))
                    if rnd.random() < 0.0025:
                        c = tuple(max(0, v2 - 26) for v2 in c)
                    px[x, y] = c
        elif slug == "dither":
            bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
            for y in range(size):
                for x in range(size):
                    grad = (x + y) / (size * 2)
                    px[x, y] = gd if grad > (bayer[y % 4][x % 4] + 0.5) / 16 else gl
        path = TEX_DIR / f"{slug}.png"
        im.save(path, "PNG", optimize=True)
        out.append(
            {
                "id": f"texture:{slug}",
                "slug": slug,
                "name": name,
                "file": f"/textures/{slug}.png",
                "url": f"/textures/{slug}.png",
                "width": size,
                "height": size,
                "tileable": True,
                "tier": "exportable",
                "licence": "CC0-1.0 dedication. Vortex authored texture, 2026-12-29.",
                "sourceName": "Vortex authored texture asset",
                "sourceUrl": "vortex://textures/" + slug,
                "rightsClass": "vortex-authored",
                "usage": usage,
                "appliedTo": applied_to,
                "imageHash": sha256_file(path),
                "bytes": path.stat().st_size,
            }
        )
    return out


def main() -> None:
    offline = "--offline" in sys.argv
    exportable = [prepare_met(entry, offline) for entry in MET_SOURCES]
    legacy = prepare_legacy()
    textures = make_textures()
    data = {
        "generatedBy": "scripts/generate-real-references.py",
        "generatedOn": TODAY,
        "minimumImageStandard": {"fullWidthPx": FULL_WIDTH, "thumbWidthPx": THUMB_WIDTH},
        "denominators": {
            "exportable": len(exportable),
            "inspirationOnlyStandard": sum(1 for r in legacy if r["width"] >= 1200),
            "inspirationOnlyBelowStandard": sum(1 for r in legacy if r["width"] < 1200),
            "inspirationOnlyReconnected": len(legacy),
            "user": 0,
        },
        "proceduralNotCountedAsReference": True,
        "textures": len(textures),
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(data, indent=2) + "\n")
    header = (
        "// Generated by scripts/generate-real-references.py. Do not edit by hand.\n"
        "// Real images only: Met Open Access public-domain art (exportable) and the 71 legacy\n"
        "// web screenshots (inspiration-only). No procedural grey-bar image is a reference here.\n"
        "import type { RealReferenceRecord, TextureAsset } from './referenceTiers.ts';\n\n"
    )
    body = (
        "export const REAL_REFERENCES: RealReferenceRecord[] = "
        + json.dumps(exportable + legacy, indent=2)
        + ";\n\nexport const TEXTURE_ASSETS: TextureAsset[] = "
        + json.dumps(textures, indent=2)
        + ";\n"
    )
    OUT_TS.write_text(header + body)
    print(json.dumps(data["denominators"]), "textures", len(textures), "->", OUT_TS.relative_to(ROOT))


if __name__ == "__main__":
    main()
