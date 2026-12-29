"""Réseau routier du sud du Québec pour les trajets hors ligne , vers public/routes-qc.bin.
Source : Overture Maps (données OpenStreetMap, ODbL). Entrée : g.pkl, voir LISEZMOI.md.
Usage : python 4-compacter.py g.pkl ../../public/routes-qc.bin
Pour les sentiers : p.pkl, vers public/sentiers-qc.bin (voir 6-pied-velo.py).
"""
import pickle, sys, gzip, struct, json
import numpy as np, shapely
from shapely.ops import substring
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
V, G, E, N, X = pickle.load(open(sys.argv[1], 'rb'))
S0 = [100, 90, 75, 72, 65, 55, 35, 0]
a = np.array([e[0] for e in E]); b = np.array([e[1] for e in E])
_, comp = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (N, N)), directed=False)
garde = comp == np.bincount(comp).argmax()
A = []  # arêtes de travail : [u, v, long., attributs, pont, liste de morceaux (segment, de, à, inversé)]
for u, v, L, k, fw, bw, B, U, sp, ln, i, x, y, ref, nm in E:
    if not garde[u] or u == v: continue
    s = min(sp, S0[k & 7] + 15) if sp > 0 else S0[k & 7]
    A.append([u, v, L, (k, fw, bw, U, int(s), nm or ref or ''), B if B >= 40 else 0, [(i, x, y, False)]])
inc = [[] for _ in range(N)]
for j, e in enumerate(A): inc[e[0]].append(j); inc[e[1]].append(j)
def tourne(e):
    k, fw, bw, U, s, n = e[3]
    return [e[1], e[0], e[2], (k, bw, fw, U, s, n), e[4], [(i, x, y, not r) for i, x, y, r in reversed(e[5])]]
coins = {x[2] for x in X}
for n in range(N):  # fusionne les bouts de même route; les ponts de 40 m et plus restent à part
    if len(inc[n]) != 2 or n in coins: continue
    p, q = inc[n]
    if p == q: continue
    e, f = A[p], A[q]
    if e[4] or f[4]: continue
    if e[1] != n: e = tourne(e)
    if f[0] != n: f = tourne(f)
    if e[3] != f[3] or e[0] == f[1]: continue
    A[p] = [e[0], f[1], e[2] + f[2], e[3], 0, e[5] + f[5]]; A[q] = None
    inc[n] = []; w = inc[f[1]]; w[w.index(q)] = p
A = [e for e in A if e]
ids = {}; pts = []; noms = {'': 0}; geo = []; debut = [0]
for e in A:
    c = []
    for i, x, y, r in e[5]:
        g = shapely.get_coordinates(substring(G[i], x, y, normalized=True)); g = g[::-1] if r else g
        c.append(g if not c else g[1:])
    c = np.vstack(c); c = shapely.get_coordinates(shapely.simplify(shapely.linestrings(c), 6e-5)) if len(c) > 2 else c
    c = np.round(c * 1e5).astype(np.int32)
    for n, z in ((e[0], c[0]), (e[1], c[-1])):
        if n not in ids: ids[n] = len(pts); pts.append(z)
    geo.append(c[1:-1]); debut.append(debut[-1] + len(c) - 2); noms.setdefault(e[3][5], len(noms))
# Virages interdits, en paires d'arcs (2 × tronçon + sens).
bouts = {}
for j, e in enumerate(A):
    p, q = e[5][0], e[5][-1]
    # sens du segment d'origine quand on part de u (arc 0) ou de v (arc 1)
    bouts.setdefault((e[0], p[0]), []).append((j * 2, j * 2 + 1, 'backward' if p[3] else 'forward'))
    bouts.setdefault((e[1], q[0]), []).append((j * 2 + 1, j * 2, 'forward' if q[3] else 'backward'))
inter = set()
for i, h, n, j, fh in X:
    for sort, entre, s in bouts.get((n, i), []):
        if h and h == s: continue  # on arrive dans le sens inverse de celui du départ
        for sort2, _, s2 in bouts.get((n, j), []):
            if s2 == fh and sort2 >> 1 != entre >> 1: inter.add((entre, sort2))
I = np.array(sorted(inter), np.uint32).reshape(-1, 2)
m = len(A); P = np.array(pts, np.int32); Q = np.vstack(geo).astype(np.int32)
col = [P[:, 0], P[:, 1], np.array([ids[e[0]] for e in A], np.uint32), np.array([ids[e[1]] for e in A], np.uint32),
       np.array([round(e[2]) for e in A], np.uint32), np.array([noms[e[3][5]] for e in A], np.uint32), np.array(debut, np.uint32),
       Q[:, 0], Q[:, 1],
       np.array([e[3][0] | e[3][1] << 3 | e[3][2] << 4 | e[3][3] << 5 for e in A], np.uint8), np.array([e[3][4] for e in A], np.uint8),
       np.array([min(255, round(e[4] / 10)) for e in A], np.uint8), I[:, 0], I[:, 1]]
def ecart(x): return np.diff(x.astype(np.int32), prepend=np.int32(0)).astype('<i4')  # se compresse mieux
nm = '\n'.join(s.replace('\n', ' ') for s in noms).encode()
out = struct.pack('<4sIIIII', b'RTE2', len(P), m, len(Q), len(nm), len(I))
for x in col: out += ecart(x).tobytes() if x.dtype != np.uint8 else x.tobytes()
out += nm
open(sys.argv[2], 'wb').write(gzip.compress(out, 9, mtime=0))
print(len(P), 'nœuds', m, 'tronçons', len(Q), 'points', len(noms), 'noms', len(I), 'virages interdits', round(len(gzip.compress(out, 9)) / 1e6, 1), 'Mo')
