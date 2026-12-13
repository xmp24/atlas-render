# Director del short vertical "¿Cuánto del planeta sigue vacío?" -> src/num/shortvac.json + mcd2/audio_svac.json
import json, math, os, re, shutil, sys
sys.path.insert(0, '/home/claude/atlas-render/mcd2'); sys.path.insert(0, '/home/claude/atlas-render/mcd')
import videos_g as VG
from data import ORDER
R = '/home/claude/atlas-render/'
T = json.load(open(R + 'src/num/vac.json'))
ROW = {c['c']: c for c in T['C']}
G = json.load(open(R + 'src/mcd/geo.json'))
WD = json.load(open('/tmp/svac_words.json'))['svac.wav']
RD = VG.R

# ---- orden: del más lleno al más vacío (pequeños retoques para seguir el orden de la narración)
L = sorted(ORDER, key=lambda c: (VG.pct(c), c))
for c in ('VA', 'SM', 'MC'): L.remove(c); L.insert(0, c)
for c in ('BD',): L.remove(c); L.insert(L.index('BE'), c)
tot = sum(RD[c]['land'] for c in ORDER)

# ---- palabras de Whisper
words = [[w[0], w[1], w[2].strip()] for w in WD]
def wt(txt, after=0.0):
    for w in words:
        if w[0] >= after and re.sub(r'[^\wáéíóúñ%]', '', w[2].lower()).startswith(txt): return w[0]
    raise SystemExit('no encuentro ' + txt)
A = {'MC': wt('mónaco'), 'SM': wt('san'), 'VA': wt('vaticano'), 'BD': wt('bangladesh'), 'BE': wt('bélgica'), 'NL': wt('países', 8),
     'IN': wt('india'), 'JP': wt('japón'), 'ES': wt('españa'), 'US': wt('estados'), 'CN': wt('china'), 'BR': wt('brasil'),
     'PE': wt('perú'), 'AR': wt('argentina'), 'EG': wt('egipto'), 'CA': wt('canadá'), 'AU': wt('australia'), 'RU': wt('rusia'), 'MN': wt('mongolia')}
t_quarter = wt('cuarto'); t_half = wt('medio'); t_end = wt('casi', 33); t_title = wt('del', 1.5) - 0.06
cum = 0; cumL = []
for c in L: cum += RD[c]['zero']; cumL.append(cum)
k25 = next(i for i, v in enumerate(cumL) if v / tot >= 0.25)
anchors = sorted([(L.index(c), t) for c, t in A.items()] + [(k25, t_quarter)])
idx = [a for a, _ in anchors]; assert idx == sorted(idx) and len(set(idx)) == len(idx), anchors
times = [None] * len(L)
for k, (i, t) in enumerate(anchors):
    times[i] = t
    if k + 1 < len(anchors):
        j, tb = anchors[k + 1]; n = j - i - 1
        if n <= 0: continue
        hold = max(min(0.6, (tb - t) * 0.45), (tb - t) - n * 0.14 - 0.05) if L[i] in A else 0.04
        a, b = t + hold, tb - 0.05
        for q in range(n): times[i + 1 + q] = a + (b - a) * (q + 0.5) / n
assert all(x is not None for x in times[:len(L)]), [L[i] for i, x in enumerate(times) if x is None]
cats = T['cfg']['cats']
items = []
for i, c in enumerate(L):
    r = ROW[c]; t = times[i]; t1 = times[i + 1] if i + 1 < len(L) else t_end
    items.append(dict(c=c, n=r['n'], st=r['st'], p=int(round(VG.pct(c))), sub=r['sub'], t=round(t, 3), td=round(t + min(0.12, (t1 - t) * 0.5), 3), t1=round(t1, 3),
                      ax=r['ax'], ay=r['ay'], r=r['r'], cum=round(100 * cumL[i] / tot, 2), kmc=round(cumL[i])))
total = round(100 * cumL[-1] / tot, 1)
DUR = round(WD[-1][1] + 1.6, 2)

# ---- subtítulos: frases cortadas por la puntuación de Whisper
SPLIT_BEFORE = {('y', 30.0), ('casi', 33.0)}
caps = []; cur = []
named = {'mónaco', 'san', 'marino', 'vaticano', 'bangladés', 'bélgica', 'países', 'bajos', 'india', 'japón', 'españa', 'estados', 'unidos', 'china', 'brasil', 'perú', 'argentina', 'egipto', 'canadá', 'australia', 'rusia', 'mongolia'}
for w in words:
    txt = w[2].replace('Bangladesh', 'Bangladés')
    if txt in ('Rusia', 'Mongolia'): txt += ':'
    m = re.match(r'^(\d+)([.,]?)$', txt)
    if m and m.group(1) in ('63', '92', '94'): txt = m.group(1) + ' %' + m.group(2)
    if cur and any(txt.lower() == a and w[0] > b for a, b in SPLIT_BEFORE): caps.append(cur); cur = []
    base = re.sub(r'[^\wáéíóúñ]', '', txt.lower())
    hi = bool(re.search(r'\d', txt)) or base in named or base in ('cero', 'llenos', 'tercio', 'mitad', 'cuarto', 'medio', 'nadie')
    cur.append([round(w[0], 2), txt, hi])
    if txt.endswith(('.', '?', '!')): caps.append(cur); cur = []
if cur: caps.append(cur)
CAPS = []
for k, cw in enumerate(caps):
    t0 = cw[0][0] - 0.08; t1 = caps[k + 1][0][0] - 0.08 if k + 1 < len(caps) else DUR
    CAPS.append(dict(t0=round(t0, 2), t1=round(t1, 2), w=cw))

# ---- avisos
miles = [dict(t=wt('cero'), d=0.9, text='¡CERO!', col='#2fbf63'), dict(t=wt('llenos'), d=0.9, text='¡LLENOS!', col='#2fbf63'),
         dict(t=t_quarter, d=1.5, text='¡UN CUARTO VACÍO!', col='#ff8c2e'), dict(t=t_half, d=1.6, text='¡MEDIO PLANETA VACÍO!', col='#ee4646'),
         dict(t=t_end, d=DUR - t_end + 0.1, text=f'¡{str(total).replace(".", ",")} % SIN NADIE!', col='#9b5de5', fs=80, y=330)]

# ---- cámara (muestras a 30 fps)
def bbox(c):
    b = G[c]['bb'] if c in G else ROW[c]['bb']
    if b[2] - b[0] > 1500: x, y = ROW[c]['ax'], ROW[c]['ay']; rr = 520; return [x - rr, y - rr * 0.6, x + rr, y + rr * 0.6]
    return b
WORLD = (2750.0, 1180.0, 0.19)
ANC = sorted([(t, c) for c, t in A.items()])
def fit(c):
    x0, y0, x1, y1 = bbox(c); bw = max(x1 - x0, 140); bh = max(y1 - y0, 100)
    return ((x0 + x1) / 2, (y0 + y1) / 2, max(0.26, min(1.5, 640 / bw, 470 / bh)))
wide = [(t_quarter - 0.1, t_quarter + 1.3), (t_half - 0.1, t_half + 1.0)]
tgt = []
N = int(DUR * 30) + 2
for q in range(N):
    t = q / 30
    if t < t_title or t >= t_end - 0.1 or any(a0 <= t < a1 for a0, a1 in wide): tgt.append(WORLD); continue
    if t < ANC[0][0] - 0.2: tgt.append(fit('MC')[:2] + (0.55,)); continue
    c = [cc for tt, cc in ANC if tt <= t + 0.2][-1]
    tgt.append(fit(c))
cam = []; cx, cy, ls = WORLD[0], WORLD[1], math.log(WORLD[2]); vx = vy = vs = 0
k = 1 - math.exp(-1 / 30 / 0.2)
for q in range(N):
    tx, ty, ts = tgt[q]
    cx += (tx - cx) * k; cy += (ty - cy) * k; ls += (math.log(ts) - ls) * k
    cam.append([round(cx, 1), round(cy, 1), round(math.exp(ls), 4)])
# segunda pasada para suavizar más
for _ in range(2):
    sm = []
    for q in range(N):
        a = cam[max(0, q - 3):q + 4]
        sm.append([round(sum(x[0] for x in a) / len(a), 1), round(sum(x[1] for x in a) / len(a), 1), round(math.exp(sum(math.log(x[2]) for x in a) / len(a)), 4)])
    cam = sm

out = dict(dur=DUR, title=[0, round(t_title, 2)], end=round(t_end, 2), total=total, items=items, caps=CAPS, miles=miles, cam=cam, cats=cats)
json.dump(out, open(R + 'src/num/shortvac.json', 'w'), ensure_ascii=False)

# ---- audio
os.makedirs(R + 'mcd2/voice/svac', exist_ok=True)
shutil.copy(os.path.expanduser('~/el2/svac_fast.wav'), R + 'mcd2/voice/svac/N.wav')
sfx = [[0.02, 'whoosh', 0.5], [t_title, 'whoosh', 0.45]]
last = -1
for it in items:
    if it['c'] in A: sfx.append([it['t'], 'pop', 0.75]); last = it['t']
    elif it['t'] - last > 0.11: sfx.append([it['t'], 'pop', 0.22]); last = it['t']
for m in miles: sfx.append([m['t'], 'reveal' if m['t'] >= t_quarter else 'ding', 0.6])
music = [[0, t_half, 'chase'], [t_half, DUR, 'drive']]
json.dump(dict(dur=DUR, music=music, sfx=sfx, voices=[[0.0, 'svac/N']]), open(R + 'mcd2/audio_svac.json', 'w'))
print('dur', DUR, 'items', len(items), 'title', round(t_title, 2), 'end', round(t_end, 2), 'total', total, 'k25', k25, L[k25])
print('anclas', [(L[i], round(t, 2)) for i, t in anchors])
print('caps', [' '.join(w[1] for w in c['w']) for c in CAPS])
