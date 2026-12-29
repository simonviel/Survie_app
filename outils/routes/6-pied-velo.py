"""Rues, chemins, sentiers et pistes cyclables, pour les trajets à pied et à vélo : seg.parquet et qc.parquet vers p.pkl.
Ensuite : python 4-compacter.py p.pkl ../../public/sentiers-qc.bin
"""
import pickle, time, collections
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, numpy as np, shapely
from shapely import wkb
t0 = time.time()
# Classe : 0 voie rapide, 1 principale, 2 secondaire, 3 collectrice ou rang, 4 rue, 5 piste cyclable, 6 sentier à pied, 7 chemin.
V = {'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'unclassified': 3, 'residential': 4, 'living_street': 4, 'service': 4, 'cycleway': 5, 'footway': 6, 'pedestrian': 6, 'steps': 6, 'path': 7, 'track': 7, 'bridleway': 7}
T = pq.read_table('seg.parquet')
T = T.filter(pc.is_in(T['class'], pa.array(list(V))))
# Trottoirs, entrées de cour et allées de stationnement : la rue à côté suffit.
T = T.filter(pc.invert(pc.fill_null(pc.is_in(T['subclass'], pa.array(['sidewalk', 'driveway', 'parking_aisle'])), False)))
P = shapely.simplify(shapely.unary_union([wkb.loads(b) for b in pq.read_table('qc.parquet')['geometry'].to_pylist()]), 0.0005); shapely.prepare(P)
G = shapely.from_wkb(T['geometry'].to_numpy(zero_copy_only=False))
ok = shapely.contains(P, shapely.line_interpolate_point(G, .5, normalized=True)); T = T.filter(pa.array(ok)); G = G[ok]
co, ix = shapely.get_coordinates(G, return_index=True)
d = np.hypot(np.diff(co[:, 0]) * np.cos(np.radians(co[:-1, 1])), np.diff(co[:, 1])) * np.pi / 180 * 6371000; same = ix[1:] == ix[:-1]
L = np.bincount(ix[1:][same], d[same], len(G))
D = {k: T[k].to_pylist() for k in ('class', 'subclass', 'connectors', 'road_flags', 'road_surface', 'names', 'routes', 'access_restrictions')}
def permis(regles, moi):
    """Sens permis pour ce mode : la règle qui le nomme passe avant celle qui vise tout le monde."""
    r = {'f': None, 'b': None}
    for precis in (False, True):
        for a in regles or []:
            w = a['when'] or {}; md = w.get('mode'); h = w.get('heading')
            if w.get('during') or w.get('vehicle') or a.get('between') or bool(md) != precis or (md and not set(md) & moi): continue
            if (w.get('using') or w.get('recognized')) and a['access_type'] == 'denied': continue
            if h and 'bicycle' not in moi and not precis: continue  # un sens unique ne vise pas les piétons
            v = a['access_type'] != 'denied'
            if h != 'backward': r['f'] = v
            if h != 'forward': r['b'] = v
    return r['f'] is not False, r['b'] is not False, bool(r['f'])
nid = {}; E = []; vu = collections.Counter()
for i in range(len(G)):
    c = D['class'][i]; k = V[c]; R = D['access_restrictions'][i]
    pf, pb, _ = permis(R, {'foot'}); vf, vb, oui = permis(R, {'vehicle', 'bicycle'})
    pied = pf or pb
    if c == 'steps': vf = vb = False
    if k == 6 and c != 'steps' and oui: k = 5
    if not (pied or vf or vb): vu['interdit'] += 1; continue
    br = [(f['between'] or [0, 1]) for f in D['road_flags'][i] or [] if 'is_bridge' in (f['values'] or [])]
    un = [(f['between'] or [0, 1]) for f in D['road_surface'][i] or [] if f['value'] in ('unpaved', 'gravel', 'dirt')]
    ref = next((r['ref'] for r in D['routes'][i] or [] if r['ref'] and (r['network'] or '').startswith('CA')), None) if k < 4 else None
    nm = (D['names'][i] or {}).get('primary'); C = D['connectors'][i]
    for a, b in zip(C, C[1:]):
        x, y = a['at'], b['at']
        if y <= x: continue
        mid = (x + y) / 2; B = sum(max(0, min(y, v) - max(x, u)) for u, v in br) * L[i]; U = any(u <= mid <= v for u, v in un)
        E.append((nid.setdefault(a['connector_id'], len(nid)), nid.setdefault(b['connector_id'], len(nid)), (y - x) * L[i], k | pied << 6 | (c == 'steps') << 7, vf, vb, B, U, 0, False, i, x, y, ref, nm))
# Bouts sans issue de moins de 150 m et sans nom : ils pèsent et ne mènent nulle part.
deg = collections.Counter(); inc = collections.defaultdict(list); vit = [True] * len(E)
for j, e in enumerate(E):
    for n in e[:2]: deg[n] += 1; inc[n].append(j)
pile = [n for n in deg if deg[n] == 1]
while pile:
    n = pile.pop()
    for j in inc[n]:
        e = E[j]
        if vit[j] and deg[n] == 1 and e[2] < 150 and not e[14] and ((e[3] & 7) >= 5 or D['class'][e[10]] == 'service'):
            vit[j] = False; o = e[1] if e[0] == n else e[0]; deg[n] -= 1; deg[o] -= 1
            if deg[o] == 1: pile.append(o)
E = [e for e, v in zip(E, vit) if v]
km = collections.Counter()
for e in E: km[e[3] & 7] += e[2] / 1000
print({k: round(v) for k, v in sorted(km.items())}, dict(vu))
pickle.dump((V, G, E, len(nid), []), open('p.pkl', 'wb')); print(len(E), 'tronçons', time.time() - t0)
