"""Corde dessinée en volume : une ligne (x, y, z), z dit ce qui passe par-dessus. Sert aux planches de nœuds."""
import math
def courbe(pts, pas=2.0):
    P = [pts[0], *pts, pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i-1], P[i], P[i+1], P[i+2]; n = max(2, int(math.dist(b[:2], c[:2]) / pas))
        # Catmull-Rom centripète : pas de boucles parasites quand les points sont inégaux.
        t0 = 0; t1 = t0 + max(1e-3, math.dist(a[:2], b[:2])) ** .5; t2 = t1 + max(1e-3, math.dist(b[:2], c[:2])) ** .5; t3 = t2 + max(1e-3, math.dist(c[:2], d[:2])) ** .5
        for k in range(n):
            t = t1 + (t2 - t1) * k / n; r = []
            for e in (0, 1):
                A1 = (t1-t)/(t1-t0)*a[e] + (t-t0)/(t1-t0)*b[e]; A2 = (t2-t)/(t2-t1)*b[e] + (t-t1)/(t2-t1)*c[e]; A3 = (t3-t)/(t3-t2)*c[e] + (t-t2)/(t3-t2)*d[e]
                B1 = (t2-t)/(t2-t0)*A1 + (t-t0)/(t2-t0)*A2; B2 = (t3-t)/(t3-t1)*A2 + (t-t1)/(t3-t1)*A3
                r.append((t2-t)/(t2-t1)*B1 + (t-t1)/(t2-t1)*B2)
            u = k / n; u = u*u*(3-2*u); r.append(b[2] + (c[2]-b[2]) * u); out.append(r)
    out.append(list(pts[-1])); return out
TONS = {'rouge': ('#5d1509', '#c8432a', '#ef8d6f'), 'bleu': ('#0d2b47', '#2f73ae', '#86bde6'), 'vert': ('#12361f', '#3b8753', '#93cfa3')}
def corde(pts, ton='bleu', l=20, bout=None):
    """Liste de (z, svg). bout : 'fin' ou 'debut', pour marquer le bout libre."""
    enc, corps, clair = TONS[ton]; c = courbe(pts); s = []
    d = [0]
    for i in range(len(c)-1): d.append(d[-1] + math.dist(c[i][:2], c[i+1][:2]))
    # Le bout libre est marqué en jaune : c'est lui qu'on suit d'un dessin à l'autre.
    cle = lambda i: (round((c[i][2]+c[i+1][2])/2*4)/4, bool(bout) and (d[-1]-d[i] < l*.95 if bout == 'fin' else d[i+1] < l*.95))
    n = len(c)-1; i = 0; ch = lambda p: 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in p)
    def norm(k):
        a, b = c[max(0, k-1)], c[min(n, k+1)]; m = math.dist(a[:2], b[:2]) or 1; return -(b[1]-a[1])/m, (b[0]-a[0])/m
    while i < n:
        j = i
        while j < n and cle(j) == cle(i): j += 1
        z, jaune = cle(i); P = [c[k][:2] for k in range(max(0, i-1), min(n, j+1)+1)]; Q = [c[k][:2] for k in range(i, j+1)]
        col, cl = ('#f0c23c', '#ffe699') if jaune else (corps, clair); J = 'stroke-linejoin="round"'
        s.append((z-.01, f'<path d="{ch(Q)}" stroke="#0b1a14" stroke-width="{l+13}" opacity=".13" {J}/>'))
        s.append((z, f'<path d="{ch(P)}" stroke="{enc}" stroke-width="{l+5}" {J}/>')); s.append((z+.001, f'<path d="{ch(P)}" stroke="{col}" stroke-width="{l}" {J}/>'))
        R = []; 
        for k in range(max(0, i-1), min(n, j+1)+1):
            nx, ny = norm(k); f = -(nx*.4 + ny*.9); f = max(-1, min(1, f*2.2)); R.append((c[k][0]+nx*l*.2*f, c[k][1]+ny*l*.2*f))
        s.append((z+.002, f'<path d="{ch(R)}" stroke="{cl}" stroke-width="{l*.24:.1f}" opacity=".75" {J}/>'))
        if not jaune:
            t = ''
            for k in range(i+1, j):
                if int(d[k]/(l*.62)) != int(d[k-1]/(l*.62)):
                    nx, ny = norm(k); ux, uy = ny, -nx; h = l*.5; a = l*.3; x, y = c[k][:2]
                    t += f'M{x+nx*h-ux*a:.1f} {y+ny*h-uy*a:.1f}Q{x:.1f} {y:.1f} {x-nx*h+ux*a:.1f} {y-ny*h+uy*a:.1f}'
            if t: s.append((z+.003, f'<path d="{t}" stroke="{enc}" stroke-width="{l*.1:.1f}" opacity=".6"/>'))
        i = j
    return s
def rendre(*l): return '<g fill="none" stroke-linecap="butt">' + ''.join(x for _, x in sorted([y for m in l for y in m], key=lambda t: t[0])) + '</g>'
def croisements(pts, fermer=None):
    c = courbe(pts + (fermer or []), 3); n = len(c); r = []
    for i in range(n-1):
        for j in range(i+2, n-1):
            (x1, y1, a), (x2, y2, b), (x3, y3, e), (x4, y4, f) = c[i], c[i+1], c[j], c[j+1]; D = (x2-x1)*(y4-y3) - (y2-y1)*(x4-x3)
            if abs(D) < 1e-9: continue
            t = ((x3-x1)*(y4-y3) - (y3-y1)*(x4-x3))/D; u = ((x3-x1)*(y2-y1) - (y3-y1)*(x2-x1))/D
            if 0 <= t < 1 and 0 <= u < 1: r.append((i+t, j+u, a+(b-a)*t > e+(f-e)*u, round(x1+(x2-x1)*t), round(y1+(y2-y1)*t)))
    return r
def determinant(pts, fermer):
    """|Δ(-1)| du nœud obtenu en rejoignant les deux bouts : 1 si ça se défait."""
    from fractions import Fraction as F
    r = croisements(pts, fermer); ev = sorted([(a, k, h) for k, (a, b, h, *_ ) in enumerate(r)] + [(b, k, not h) for k, (a, b, h, *_) in enumerate(r)])
    arc = 0; des = {}; sous = {}
    for _, k, h in ev:
        if h: des[k] = arc
        else: sous[k] = (arc, arc+1); arc += 1
    n = arc; M = [[F(0)]*n for _ in r]
    for k in des:
        M[k][des[k] % n] += 2; M[k][sous[k][0] % n] -= 1; M[k][sous[k][1] % n] -= 1
    M = [l[:-1] for l in M[:-1]]; d = F(1); m = len(M)
    for i in range(m):
        p = next((q for q in range(i, m) if M[q][i]), None)
        if p is None: return 0, len(r)
        if p != i: M[i], M[p] = M[p], M[i]; d = -d
        d *= M[i][i]
        for q in range(i+1, m):
            f = M[q][i]/M[i][i]
            if f: M[q] = [a - f*b for a, b in zip(M[q], M[i])]
    return abs(int(d)), len(r)
