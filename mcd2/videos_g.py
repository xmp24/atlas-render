# vac = ¿Cuánto territorio del planeta sigue sin habitar? (% de superficie con 0 habitantes en celdas de 1 km², GHS-POP 2025, JRC)
import sys, json
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from videos_b import cat, nm, V, NARR, GREEN, YEL, ORA, RED, GRAY, PUR
sys.path.insert(0, '/home/claude/atlas-render/mcd'); from data import ORDER
from num2words import num2words
R = json.load(open('/home/claude/atlas-render/mcd2/vac_raw.json'))
for a, b in (('SOL', 'SO'), ('CYN', 'CY')):
    for k in ('land', 'zero', 'pop'): R[b][k] += R[a][k]
R['VA'] = dict(land=0.44, zero=0.0, pop=800)
def w(n): return num2words(int(n), lang='es')
def pct(c): return 100 * R[c]['zero'] / R[c]['land']
def km(c): return R[c]['zero']
def mil(x):
    if x >= 1e6: return f'{x/1e6:.1f}'.replace('.', ',').replace(',0', '') + ' millones de km²'
    if x >= 1000: return f'{int(round(x, -3)):,}'.replace(',', '.') + ' km²'
    return f'{int(round(x))} km²'
NV = {'IS': 'tJDFCHyviItsYF1qqToS'}

def vac():
    def st(c):
        p = pct(c)
        return 'A' if p >= 90 else 'B' if p >= 75 else 'C' if p >= 50 else 'D' if p >= 25 else 'E'
    cats = [cat('A', 'CASI VACÍO (+90 %)', '+90 %', PUR, '#5e2ca5', 'sad'),
            cat('B', 'MÁS DE 75 % VACÍO', '+75 %', RED, '#a51f1f', 'sad'),
            cat('C', 'MÁS DE LA MITAD VACÍO', '+50 %', ORA, '#b35a0c', 'angry'),
            cat('D', 'MENOS DE LA MITAD', '-50 %', YEL, '#b38e00', 'happy'),
            cat('E', 'CASI LLENO (-25 %)', '-25 %', GREEN, '#17803d', 'happy')]
    phr = {'A': ['¡un {p} por ciento vacío!', 'el {p} por ciento, sin nadie.', '¡un {p} por ciento!'],
           'B': ['un {p} por ciento vacío.', 'el {p} por ciento, sin nadie.', '{p} por ciento.'],
           'C': ['un {p} por ciento vacío.', 'el {p} por ciento.', '{p} por ciento sin nadie.'],
           'D': ['solo un {p} por ciento vacío.', 'un {p} por ciento.', 'el {p} por ciento.'],
           'E': ['¡solo un {p} por ciento!', 'apenas un {p} por ciento.', '¡un {p} por ciento nada más!']}
    X = {'MN': '¡El país más vacío del mundo! Y la mitad de su gente vive en una sola ciudad.',
         'RU': '¡Dieciséis millones de kilómetros cuadrados sin nadie! ¡Más que toda Europa!',
         'CA': 'Casi todos viven pegados a la frontera con Estados Unidos.',
         'AU': 'Todo el interior es el outback: desierto sin nadie.',
         'US': 'Y eso que son más de trescientos millones.',
         'BR': 'Y casi todo es selva amazónica.',
         'CN': 'La mitad del oeste, el Tíbet y el desierto, está vacía.',
         'IN': 'Mil cuatrocientos millones de personas... ¡y aún queda casi un tercio vacío!',
         'BD': '¡Uno de los países más llenos del planeta!',
         'EG': 'Casi todos viven pegados al río Nilo.',
         'LY': '¡Prácticamente todo es Sáhara!', 'DZ': 'El país más grande de África... y casi todo, Sáhara.',
         'MR': 'Casi todo, Sáhara.', 'SA': 'Y aquí está el mayor desierto de arena del mundo.',
         'IS': 'Casi todo, volcanes y glaciares.', 'NO': 'Montañas, fiordos... y nadie.',
         'KZ': 'El noveno país más grande del mundo... y casi vacío.',
         'GY': 'Casi todo, selva.', 'SR': 'Casi todo, selva.', 'GA': '¡Casi todo es selva!',
         'ES': '¡La España vaciada! Casi la mitad del país.',
         'FR': 'Mucho menos vacío que España.', 'PT': 'Menos vacío que España.',
         'NL': '¡De los más llenos de Europa! Aquí no queda ni un hueco.', 'BE': '¡El país grande más lleno de Europa!',
         'DK': 'Y lo que hay es, sobre todo, campo.',
         'MC': '¡Cero! No queda ni un metro libre.', 'SM': '¡Cero! Ni un kilómetro vacío.', 'MT': '¡Casi lleno del todo!',
         'SG': 'Y ese hueco es, sobre todo, selva protegida y embalses.',
         'JP': 'Y eso que son ciento veinte millones: ¡las montañas no se pueden habitar!',
         'KR': 'De los más llenos de Asia.',
         'KP': '', 'AR': 'Casi todos viven en Buenos Aires.', 'CL': 'El desierto de Atacama y la Patagonia.',
         'MX': 'Desiertos en el norte, y casi todos en el centro.',
         'PE': 'La Amazonía peruana, casi vacía.', 'BO': 'El altiplano y la selva... casi vacíos.',
         'VE': '', 'CD': 'La segunda selva más grande del mundo.',
         'NZ': 'Más ovejas que personas.', 'FI': 'Bosques y lagos.', 'SE': 'Bosques y bosques.',
         'IR': 'Dos desiertos enormes en el centro.', 'TM': 'Casi todo, el desierto de Karakum.',
         'RW': 'De los más llenos de África.', 'BI': '¡El país más lleno de África!',
         'VA': '¡Cero! El país más pequeño del mundo, y no tiene ni un hueco.',
         'GB': 'Casi todo, ocupado.', 'DE': 'Solo una cuarta parte vacía.', 'IT': 'Mucho menos que España.',
         'CU': '', 'UA': '', 'TR': ''}
    BIG = {'RU': ['16,3', 'MILLONES DE KM² VACÍOS'], 'CA': ['9,2', 'MILLONES DE KM² VACÍOS'], 'AU': ['7,3', 'MILLONES DE KM² VACÍOS'],
           'US': ['6', 'MILLONES DE KM² VACÍOS'], 'CN': ['6,6', 'MILLONES DE KM² VACÍOS'], 'BR': ['6,1', 'MILLONES DE KM² VACÍOS']}
    T = {'MN': (V['RU'], '¿Vecinos? ¡El más cercano vive a cuarenta kilómetros!'),
         'RU': (V['RU'], '¿Sitio libre? Tenemos Siberia entera. ¡Venid, que hace fresquito!'),
         'CA': (V['CA'], 'Sí, sí, tenemos mucho sitio... ¡pero a cuarenta bajo cero!'),
         'AU': (V['AU'], '¿Vivir en el outback? Mate, ¡ahí solo viven canguros y arañas!'),
         'US': (V['US'], '¿Sesenta por ciento vacío? ¡Eso es Alaska y Nevada, bro!'),
         'ES': (V['ES'], 'Pueblos con tres vecinos... ¡y los tres se llaman Paco!'),
         'MX': (V['MX'], '¡Todos en la capital, güey! El desierto pa’ los coyotes.'),
         'AR': (V['AR'], '¡Ochenta y cinco por ciento vacío, che! Y la Patagonia, para los pingüinos.'),
         'BR': (V['BR'], '¡La Amazonía no es para vivir, es para respirar!'),
         'CN': (V['CN'], 'Mil cuatrocientos millones... ¡y todos en la misma mitad!'),
         'IN': (V['IN'], '¿Hueco libre? En la India no queda ni en el tren.'),
         'JP': (V['JP'], 'Las montañas, vacías. Y el metro de Tokio... ¡lleno!'),
         'NL': (V['DE'], '¿Vacío? ¡Si hasta le robamos tierra al mar para tener sitio!'),
         'IS': (NV['IS'], 'Aquí hay más volcanes que pueblos. ¡Y más ovejas que personas!'),
         'VA': (V['VA'], 'Cero por ciento vacío. Somos pocos... ¡pero no cabemos!')}
    C = []; rot = {}
    for c in ORDER:
        s = st(c); p = pct(c); n = nm(c)
        pi = int(round(p))
        if pi == 0 and p > 0: pi = 0
        i = rot.get(s, 0); rot[s] = i + 1
        if c in ('MC', 'SM', 'VA'): say = f'{n}:'
        elif c == 'MT': say = f'{n}: ¡apenas el uno por ciento!'
        else: say = f'{n}: ' + phr[s][i % 3].replace('{p}', w(pi))
        x = X.get(c, '')
        if x: say += ' ' + x
        v = f'{pi} %'; sub = (mil(km(c)) + ' sin nadie') if km(c) >= 1 else 'Ni un km² vacío'
        row = dict(c=c, st=s, val=round(p, 1), v=v, vs=v, sub=sub, say=say)
        if c in BIG: row['big'] = BIG[c]
        C.append(row)
    cfg = dict(title='¿CUÁNTO TERRITORIO SIGUE SIN HABITAR?', icon='flag', t1='¿CUÁNTO TERRITORIO', t2='SIGUE VACÍO?', badge='197 PAÍSES', cats=cats,
               balls=['MN', 'RU', 'CA', 'AU', 'MC', 'BD'], ballMoods=['sad', 'sad', 'sad', 'sad', 'happy', 'happy'],
               best=['MN', '98 %', 'VACÍO'], worst=['MC', '0 %', 'LLENO'], ask='¿Y TU PUEBLO, ESTÁ VACÍO? ¡COMENTA!', head='TERRITORIO VACÍO')
    intro = ['Somos más de ocho mil millones de personas... y aun así, el ochenta por ciento de la tierra del planeta no tiene ni un solo habitante. Ni uno.',
             'Lo ha medido un satélite, kilómetro cuadrado a kilómetro cuadrado. Hoy vemos qué parte de cada país sigue vacía.',
             'Morado: más del noventa por ciento vacío.', 'Rojo: más del setenta y cinco.', 'Naranja: más de la mitad.',
             'Amarillo: menos de la mitad.', 'Y verde: casi lleno. ¡Vamos!']
    outro = ['¿Y tu pueblo, está vacío? ¡Comenta!']
    return dict(key='vac', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

if __name__ == '__main__':
    S = vac(); from collections import Counter
    print(Counter(c['st'] for c in S['C']))
    n = sum(len(c['say']) + 1 for c in S['C']) + sum(len(x) + 1 for x in S['intro'] + S['outro'])
    t = sum(len(x[1]) + 1 for x in S['T'].values())
    print('narrador', n, 'voces', t, 'total', n + t)
    for c in S['C']:
        if c['c'] in ('MN', 'RU', 'ES', 'MC', 'VA', 'BD', 'US', 'SG'): print(c['v'], '|', c['sub'], '|', c['say'], '|', c.get('big'))
