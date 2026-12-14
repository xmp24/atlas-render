import json, os, io, urllib.request, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
LAYER = os.environ.get('LAYER', 'BlueMarble_ShadedRelief_Bathymetry')
U = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS={l}&STYLES=&CRS=EPSG:4326&BBOX={b}&WIDTH={w}&HEIGHT={h}&FORMAT=image/jpeg'
def get(lon0, lat0, lon1, lat1, w, h, layer=LAYER):
    # wrap longitudes beyond 180 are not needed for the Americas
    url = U.format(l=layer, b=f'{lat0},{lon0},{lat1},{lon1}', w=w, h=h)
    for t in range(6):
        try:
            d = urllib.request.urlopen(url, timeout=120).read(); return Image.open(io.BytesIO(d)).convert('RGB')
        except Exception as e:
            print('retry', e, flush=True); time.sleep(5 + 5 * t)
    raise SystemExit('fail ' + url)
os.makedirs('out', exist_ok=True)
needs = [d for d in (json.loads(l) for l in open('needs.jsonl')) if d['name'] in ('lttv1_title.jpg', 'lttv2_title.jpg')]
T = 4000
def one(d):
    r = d['res']; W = round((d['lon1'] - d['lon0']) * r); H = round((d['lat1'] - d['lat0']) * r)
    img = Image.new('RGB', (W, H))
    for y0 in range(0, H, T):
        for x0 in range(0, W, T):
            w = min(T, W - x0); h = min(T, H - y0)
            lo0 = d['lon0'] + x0 / r; lo1 = d['lon0'] + (x0 + w) / r
            la1 = d['lat1'] - y0 / r; la0 = d['lat1'] - (y0 + h) / r
            if lo0 >= 180: lo0 -= 360; lo1 -= 360
            if lo1 > 180:  # split at the antimeridian
                wa = max(1, round((180 - lo0) * r)); img.paste(get(lo0, max(-90, la0), 180, min(90, la1), wa, h), (x0, y0))
                if w - wa > 0: img.paste(get(-180, max(-90, la0), lo1 - 360, min(90, la1), w - wa, h), (x0 + wa, y0))
            else:
                img.paste(get(lo0, max(-90, la0), lo1, min(90, la1), w, h), (x0, y0))
    img.save(f"out/{d['name']}", quality=88)
    json.dump(dict(lon0=d['lon0'], lon1=d['lon1'], lat0=d['lat0'], lat1=d['lat1']), open(f"out/{d['name']}.json", 'w'))
    print('ok', d['name'], W, H, flush=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, needs))
print('done', len(needs))
