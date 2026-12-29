"""Compose les pictogrammes de l'app. python3 -I pictos.py <dossier des jeux Iconify> <liste.txt> <sortie.ts> [planche.html]
Une ligne : clé = base, puis +x (en bas à droite), ^x (en haut à droite), a|b (côte à côte). a@x (x dans la loupe), a*x (x en creux dans a). « / » à la fin d'un élément le barre."""
import json, re, sys
J = {}
def corps(q):
    k, n = q.split(':'); k = {'h': 'healthicons', 'm': 'mdi', 'g': 'game-icons'}[k]
    if k not in J: J[k] = json.load(open(f'{sys.argv[1]}/{k}/icons.json'))
    d = J[k]; al = d.get('aliases', {}).get(n)
    i = d['icons'].get(n) or (al and d['icons'][al['parent']])
    if not i: raise SystemExit(f'ABSENT {q}')
    return i['body'], i.get('width', d.get('width', 16))
MAISON = {
 's:gorge': ('<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="11" r="7.500" fill="currentColor" stroke="none"/><path d="M6 45c1-11 5-15 14-21M42 45c-1-11-5-15-14-21"/><path d="M16 45V34M32 45V34" /></g>', 48),
 's:couche': ('<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="31" r="5.500" fill="currentColor" stroke="none"/><path d="M18 33h14l12 2M20 33l5 6h6"/><path d="M4 43h40" stroke-width="3"/></g>', 48),
 's:tremble': ('<g fill="none" stroke="currentColor" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="30" r="5.500" fill="currentColor" stroke="none"/><path d="M18 33h12l5-6 6 6"/><path d="M20 33l3-7 5 2"/><path d="M4 43h40M8 15l3-5 3 5 3-5M30 14l3-5 3 5 3-5" stroke-width="3"/></g>', 48),
}
def pose(q, x, y, t):
    barre = q.endswith('/'); q = q.rstrip('/')
    c, w = MAISON.get(q) or corps(q)
    e = t / w; s = f'<g transform="translate({x:g} {y:g}) scale({e:.4g})">{c}</g>'
    if barre:
        a, b = x + t * .08, x + t * .92; h, k = y + t * .08, y + t * .92
        g = max(3, t * .085)
        s += f'<path d="M{a:.3g} {h:.3g} {b:.3g} {k:.3g}" stroke="var(--pf)" stroke-width="{g*1.7:.3g}"/><path d="M{a:.3g} {h:.3g} {b:.3g} {k:.3g}" stroke="currentColor" stroke-width="{g:.3g}" stroke-linecap="round"/>'
    return s
def compose(spec):
    spec = spec.strip()
    if '|' in spec:
        a, b = spec.split('|'); return pose(a, -5, 3, 43) + pose(b, 20, 4, 32)
    if '@' in spec:
        a, b = spec.split('@'); return pose(a, -4, -4, 58) + pose(b, 8.5, 8.5, 21)
    if '*' in spec:
        a, b = spec.split('*'); return pose(a, -2, -3, 52) + f'<g color="var(--pf)">{pose(b, 12, 18, 24)}</g>'
    m = re.split(r'([+^])', spec); s = pose(m[0], 0, 0, 48) if len(m) == 1 else pose(m[0], -3, 5 if '^' in m else -3, 46)
    for o, q in zip(m[1::2], m[2::2]):
        y = 25 if o == '+' else -2
        s += f'<circle cx="37" cy="{y+12}" r="12.5" fill="var(--pf)"/>' + pose(q, 25.5, y + .5, 23)
    return s
P = {}
for l in open(sys.argv[2]):
    l = l.split('#')[0].strip()
    if l: k, v = l.split('='); P[k.strip()] = compose(v)
tasser = lambda s: re.sub(r'(\d+\.\d\d)\d+', r'\1', s)
open(sys.argv[3], 'w').write('// Produit par outils/pictos.py à partir de outils/pictos.txt. Ne pas modifier à la main.\n// Material Design Icons (Apache-2.0), Health Icons (MIT), game-icons.net (CC BY 3.0) : voir README.\nexport const PICTOS = {\n' + ''.join(f"  {json.dumps(k)}: {json.dumps(tasser(v), ensure_ascii=False)},\n" for k, v in P.items()) + '} as const;\nexport type Picto = keyof typeof PICTOS;\n')
if len(sys.argv) > 4:
    open(sys.argv[4], 'w').write('<body style="margin:8px;background:#12232b;color:#fff;font:11px sans-serif;display:flex;flex-wrap:wrap;gap:7px;width:1300px">' + ''.join(f'<div style="width:86px;text-align:center"><div style="--pf:#1d6fa3;background:#1d6fa3;border-radius:50%;width:78px;height:78px;margin:auto;display:grid;place-items:center"><svg viewBox="0 0 48 48" width="46" height="46" style="overflow:visible">{v}</svg></div>{k}</div>' for k, v in P.items()))
