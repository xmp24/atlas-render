import json, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
TILES = [('A1', -180, 0), ('B1', -90, 0), ('A2', -180, -90), ('B2', -90, -90)]
needs = [json.loads(l) for l in open('needs.jsonl')]
canv = {}
for d in needs:
    W = round((d['lon1'] - d['lon0']) * d['res']); H = round((d['lat1'] - d['lat0']) * d['res'])
    canv[d['name']] = (Image.new('RGB', (W, H), (8, 14, 24)), d)
def paste(src, spp, L, B, name):
    img, d = canv[name]; r = d['res']
    for k in (-1, 0, 1):
        LL = L + 360 * k; span = src.size[0] / spp
        o0, o1 = max(d['lon0'], LL), min(d['lon1'], LL + span)
        a0, a1 = max(d['lat0'], B), min(d['lat1'], B + src.size[1] / spp)
        if o1 <= o0 or a1 <= a0: continue
        box = (round((o0 - LL) * spp), round((B + src.size[1] / spp - a1) * spp), round((o1 - LL) * spp), round((B + src.size[1] / spp - a0) * spp))
        piece = src.crop(box).resize((max(1, round((o1 - o0) * r)), max(1, round((a1 - a0) * r))), Image.LANCZOS)
        img.paste(piece, (round((o0 - d['lon0']) * r), round((d['lat1'] - a1) * r)))
w = Image.open('world.jpg').convert('RGB')
for n in canv: paste(w, 60, -180, -90, n)
del w
hi = [n for n, (_, d) in canv.items() if d['res'] > 60]
for t, L, B in TILES:
    need = [n for n in hi if any(max(canv[n][1]['lon0'], L + 360 * k) < min(canv[n][1]['lon1'], L + 90 + 360 * k) for k in (-1, 0, 1)) and max(canv[n][1]['lat0'], B) < min(canv[n][1]['lat1'], B + 90)]
    if not need: continue
    p = f'tile.{t}.jpg'
    if not os.path.exists(p): print('MISSING', t); continue
    im = Image.open(p).convert('RGB')
    for n in need: paste(im, 240, L, B, n)
    print('tile', t, len(need), flush=True); del im
os.makedirs('out', exist_ok=True)
for n, (img, d) in canv.items():
    img.save(f'out/{n}', quality=88)
    json.dump(dict(lon0=d['lon0'], lon1=d['lon1'], lat0=d['lat0'], lat1=d['lat1']), open(f'out/{n}.json', 'w'))
print('done', len(canv))
