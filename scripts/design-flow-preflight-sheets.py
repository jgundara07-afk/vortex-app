"""Build labelled preflight contact sheets for the 71 legacy software pictures.

Each tile shows the picture, slug, surface class, eligibility and campaign flag.
Writes docs/design-flow/contact-sheets/preflight-01..06.jpg and preflight-eligible.jpg.
Usage: python3 scripts/design-flow-preflight-sheets.py
"""
import json
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
DATA = json.load(open(os.path.join(ROOT, 'docs/design-flow/preflight-asset-truth.json')))
OUT = os.path.join(ROOT, 'docs/design-flow/contact-sheets')
os.makedirs(OUT, exist_ok=True)

FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT = ImageFont.truetype(FONT_PATH, 17) if os.path.exists(FONT_PATH) else ImageFont.load_default()
SMALL = ImageFont.truetype(FONT_PATH, 14) if os.path.exists(FONT_PATH) else ImageFont.load_default()

COLORS = {
    'close application screen': '#1B7F3B',
    'public catalogue': '#1B5E9C',
    'marketing landing page': '#B3261E',
    'store page': '#8A5A00',
    'brand page': '#6B3FA0',
    'logged out product page': '#444444',
}


def tile(rec, box_w=470, box_h=340):
    path = os.path.join(ROOT, 'public', rec['picture'].lstrip('/'))
    im = Image.open(path).convert('RGB')
    im.thumbnail((box_w, 290))
    card = Image.new('RGB', (box_w, box_h), '#FFFFFF')
    card.paste(im, ((box_w - im.size[0]) // 2, 0))
    d = ImageDraw.Draw(card)
    color = COLORS.get(rec['surfaceClass'], '#333333')
    d.rectangle([0, 294, box_w, box_h], fill='#F4F4F4')
    d.rectangle([0, 294, 6, box_h], fill=color)
    d.text((12, 297), f"{rec['slug']}  {rec['width']}x{rec['height']}  {'CAMPAIGN' if rec['seasonalOrCampaign'] else ''}", fill='#111111', font=FONT)
    d.text((12, 318), f"{rec['surfaceClass']} · {rec['recommendationEligibility']}", fill=color, font=SMALL)
    return card


def sheet(records, name, cols=4, title=None):
    per = 12
    for s in range(0, len(records), per):
        chunk = records[s:s + per]
        rows = (len(chunk) + cols - 1) // cols
        header = 34 if title else 0
        canvas = Image.new('RGB', (cols * 480, header + rows * 350 + 10), '#FFFFFF')
        d = ImageDraw.Draw(canvas)
        if title:
            d.text((10, 8), title, fill='#111111', font=FONT)
        for j, rec in enumerate(chunk):
            canvas.paste(tile(rec), ((j % cols) * 480 + 5, header + (j // cols) * 350))
        suffix = f"-{s // per + 1}" if len(records) > per else ''
        out = os.path.join(OUT, f"{name}{suffix}.jpg")
        canvas.save(out, quality=88)
        print(out, canvas.size, len(chunk))


all_records = DATA['records']
sheet(all_records, 'preflight', cols=4, title='All 71 legacy software pictures classified from the pictures (2026-12-30)')
eligible = [r for r in all_records if r['recommendationEligibility'] == 'eligible-main-slot']
sheet(eligible, 'preflight-eligible', cols=4, title='Eligible main-slot evidence: 10 of 71 (4 close application screens + 6 public catalogues)')
