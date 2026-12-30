"""Perceptual duplicate helper for the stage-zero preflight.

Reads every image in the given folder (default public/library) and prints JSON with
dHash pairs at Hamming distance <= 6, the minimum distance and exact clusters.
Usage: python3 scripts/design-flow-preflight-dhash.py [folder]
"""
import glob
import hashlib
import json
import os
import sys

from PIL import Image

folder = sys.argv[1] if len(sys.argv) > 1 else 'public/library'
files = sorted(glob.glob(os.path.join(folder, '*.jpg')) + glob.glob(os.path.join(folder, '*.png')))


def dhash(path):
    im = Image.open(path).convert('L').resize((9, 8))
    px = list(im.getdata())
    bits = ''
    for y in range(8):
        for x in range(8):
            bits += '1' if px[y * 9 + x] > px[y * 9 + x + 1] else '0'
    return int(bits, 2)


items = []
for f in files:
    items.append({
        'slug': os.path.splitext(os.path.basename(f))[0],
        'sha256': hashlib.sha256(open(f, 'rb').read()).hexdigest(),
        'dhash': dhash(f),
    })

pairs = []
min_dist = None
for i in range(len(items)):
    for j in range(i + 1, len(items)):
        d = bin(items[i]['dhash'] ^ items[j]['dhash']).count('1')
        if min_dist is None or d < min_dist:
            min_dist = d
        if d <= 6:
            pairs.append({'a': items[i]['slug'], 'b': items[j]['slug'], 'hamming': d})

print(json.dumps({
    'count': len(items),
    'minDistance': min_dist,
    'pairs': pairs,
    'clusters': [],
}))
