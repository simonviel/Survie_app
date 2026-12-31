"""Planches visuelles : python3 planches.py <dossier> écrit les trois affiches (1080 de large) et cases.html, d’où images.cjs tire public/guides/planches/*.webp."""
import sys, os, math, base64
sys.path.insert(0, os.path.dirname(__file__))
from noeuds import *
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../node_modules/@fontsource/')
def police(f, n, g): return f"@font-face{{font-family:{n};font-weight:{g};src:url(data:font/woff2;base64,{base64.b64encode(open(R+f,'rb').read()).decode()})}}"
CSS = ''.join(police(f'barlow{c}/files/barlow{c}-latin-{g}-normal.woff2', n, g) for c, n in (('', 'B'), ('-condensed', 'C')) for g in (500, 700)) + '''
*{box-sizing:border-box;margin:0}body{width:1080px;background:#efe3c6;font:500 37px/1.22 B;color:#22302a}svg{display:block}
h1{font:700 104px/.95 C;color:#fdf3d8}.tete{position:relative;height:330px;overflow:hidden}.tete>svg{position:absolute;inset:0}.tete div{position:absolute;left:44px;top:40px}
.tete p{font:500 42px/1.15 C;color:#ffe3a3;margin-top:12px}h2{font:700 60px/1 C;color:#16352a}b{font-weight:700;color:#a8330f}
section{padding:34px 36px 36px;border-bottom:5px solid #16352a}section>p{margin:6px 0 20px}
.trois{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.case{background:#fbf4e1;border:4px solid #16352a;border-radius:14px;overflow:hidden}
.case p{font:500 34px/1.12 C;padding:10px 12px 14px;border-top:4px solid #16352a;background:#e2efe4}.case{display:flex;flex-direction:column}.case p{flex:1}.non{background:#a8330f;color:#fff4dc;padding:14px 20px;border-radius:12px;margin-top:18px;font-weight:700;font-size:35px}
.pied{background:#16352a;color:#fdf3d8;padding:30px 40px 40px}.pied b{color:#ffd166}'''
DEFS = '<svg width="0" height="0" style="position:absolute"><defs><marker id="f" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e0741e"/></marker></defs></svg>'
def sapin(x, y, h, c): return ''.join(f'<path d="M{x} {y-h+h*k*.24:.0f}L{x-h*(.12+k*.07):.0f} {y-h*.62+h*k*.22:.0f}H{x+h*(.12+k*.07):.0f}z" fill="{c}"/>' for k in range(3)) + f'<path d="M{x-h*.03:.0f} {y-h*.2:.0f}h{h*.06:.0f}v{h*.2:.0f}h-{h*.06:.0f}z" fill="#3a2716"/>'
def tete(titre, sous, soir=False):
    a, b = ('#d9622b', '#f4b04f') if soir else ('#1d4a5e', '#5e9aa0')
    s = f'<svg viewBox="0 0 1080 330" width="1080" height="330"><defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="1080" height="330" fill="url(#c)"/>'
    s += '<path d="M0 270L170 190 300 250 470 160 640 250 800 140 960 230 1080 180V330H0z" fill="#23505a" opacity=".75"/><path d="M0 300Q260 250 540 290T1080 270V330H0z" fill="#16352a"/>'
    for x, h in ((1040,200),(960,150),(900,110),(845,80)): s += sapin(x, 322, h, '#0f2a20')
    return f'<div class="tete">{s}</svg><div><h1>{titre}</h1><p>{sous}</p></div></div>'
def page(c): return f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>{DEFS}{c}'
# ---------- 1. Nœuds
def n(cordes, mots, fonds=(), dessus='', vb='0 0 330 290'): return f'<div class="case"><svg viewBox="{vb}">{rendre(*cordes, fonds)}{dessus}</svg><p>{mots}</p></div>'
B = lambda p, **k: corde(p, 'bleu', bout='fin', **k); r = lambda p, l=20: corde(p, 'rouge', l, bout='fin'); G = lambda: corde(EG, 'bleu', 26, bout='debut')
FICHES = [
 ('Nœud de chaise', 'Une boucle qui ne serre jamais : <b>autour de quelqu’un</b>, d’un arbre, d’une poignée.', [
  n([B(CH1)], 'Petite boucle, brin <b>par-dessus</b>. Le bout arrive de dessous.', dessus=fl('M262 170Q276 110 210 102')),
  n([B(CH2)], 'Le bout <b>monte</b> dans la boucle.', dessus=fl('M130 14Q84 30 100 70')),
  n([B(CH3)], 'Il passe <b>derrière</b> la corde et <b>redescend</b>. Serre.')], 'Garde un bout libre de 15 cm.'),
 ('Nœud d’écoute', 'Rallonger une corde avec une autre, <b>même de grosseur différente</b>.', [
  n([G(), r(E1,15)], 'La grosse fait un U. La mince entre par <b>dessous</b>.'),
  n([G(), r(E2,15)], 'Elle fait le tour <b>derrière</b> les deux brins.'),
  n([G(), r(E3,15)], 'Elle se coince sous <b>elle-même</b>. Serre.')], ''),
 ('Nœud plat', 'Attacher un paquet ou un bandage. <b>Jamais</b> pour tenir quelqu’un.', [
  n([B(P1b), r(P1r)], 'Un premier tour.'), n([B(P2b), r(P2r)], 'Le deuxième tour <b>dans l’autre sens</b>.'),
  n([B(P3b), r(P3r)], 'Chaque corde ressort <b>du même côté</b>.', vb='0 0 330 290')], 'Les bouts sortent en croix ? C’est l’autre nœud, il glisse. Recommence.'),
 ('Cabestan', 'Partir une corde sur un poteau, en <b>quelques secondes</b>.', [
  n([B(C1)], 'Un tour, puis on <b>croise</b> par-dessus.', poteau(105,110)), n([B(C2)], 'Un autre tour <b>derrière</b>, plus haut.', poteau(105,110)),
  n([B(C3)], 'Le bout passe <b>sous la croix</b>. Serre.', poteau(105,110))], 'Seul, il finit par glisser. Ajoute deux demi-clés.'),
 ('Tour mort et demi-clés', 'Attacher <b>une charge</b> : les tours tiennent le poids, pas le nœud.', [
  n([B(T1)], '<b>Deux tours</b> sur le poteau.', poteau(248,50)), n([B(T2)], 'Une clé autour de la corde tendue.', poteau(248,50)),
  n([B(T3)], 'Une <b>deuxième</b> pareille. Serre.', poteau(248,50))], ''),
 ('Nœud tendeur', 'La corde de bâche qu’on <b>retend sans défaire</b> le nœud.', [
  n([B(D0+[(170,182,0),(120,190,0)])], 'Passe derrière l’arbre ou le piquet.', poteau(248,50)), n([B(D1)], '<b>Deux tours</b> en allant vers le piquet.', poteau(248,50)),
  n([B(D2)], '<b>Un tour</b> de l’autre côté. Serre.', poteau(248,50), fl('M60 262H150')+fl('M150 262H60'))], 'Glisse le nœud à la main pour tendre. Sous la charge, il bloque.')]
NOEUDS = tete('Six nœuds<br>qui suffisent', 'Le bout jaune est celui qui bouge') + ''.join(f'<section><h2>{t}</h2><p>{u}</p><div class="trois">{"".join(c)}</div>{f"<div class=non>{w}</div>" if w else ""}</section>' for t, u, c, w in FICHES) + '<div class="pied">Mouille ou serre le nœud à la main, puis <b>tire fort avant de t’y fier</b>. Aucun de ces montages ne sert à grimper.</div>'
# ---------- 2. Bâche : petite caméra 3D, en mètres
def cam(yaw=-32, pit=17, ech=92, cx=250, cy=262):
    a, p = math.radians(yaw), math.radians(pit)
    def f(x, y, z=0):
        X = x*math.cos(a)-y*math.sin(a); Y = x*math.sin(a)+y*math.cos(a); k = 9/(9+Y*math.cos(p)); return cx+X*ech*k, cy-(z*math.cos(p)+Y*math.sin(p))*ech*k
    return f
pt = lambda p: f'{p[0]:.1f} {p[1]:.1f}'
def poly(f, P, col, op=1, tr='#12291d', w=4): return f'<path d="M{"L".join(pt(f(*p)) for p in P)}z" fill="{col}" fill-opacity="{op}" stroke="{tr}" stroke-width="{w}" stroke-linejoin="round"/>'
def lig(f, P, col='#e9dcb4', w=4, bord='#4b3b20'): d = 'M'+'L'.join(pt(f(*p)) for p in P); return f'<path d="{d}" stroke="{bord}" stroke-width="{w+3}" fill="none"/><path d="{d}" stroke="{col}" stroke-width="{w}" fill="none"/>'
def piquet(f, x, y): a, b = f(x, y, .16), f(x, y, -.03); return f'<path d="M{pt(a)}L{pt(b)}" stroke="#2b1c0e" stroke-width="10" stroke-linecap="round"/><path d="M{pt(a)}L{pt(b)}" stroke="#d99a4e" stroke-width="5" stroke-linecap="round"/>'
def arbre(f, x, y, h=6, l=.13):
    (a, b), (c, d) = f(x, y, 0), f(x, y, h); e = l*92; return f'<path d="M{a-e*1.35:.0f} {b:.0f}Q{a-e} {b-20:.0f} {c-e*.8:.0f} {d:.0f}H{c+e*.8:.0f}Q{a+e} {b-20:.0f} {a+e*1.35:.0f} {b:.0f}z" fill="#7a5433" stroke="#2f1d0f" stroke-width="4"/><path d="M{a-e*.3:.0f} {b-8:.0f}L{c-e*.2:.0f} {d+6:.0f}M{a+e*.4:.0f} {b-20:.0f}L{c+e*.3:.0f} {d+16:.0f}" stroke="#4b3019" stroke-width="3" fill="none"/>'
def sol(f): x, y = f(0, .2); return f'<rect width="500" height="350" fill="#d5e4dc"/><path d="M0 172Q120 150 250 168T500 160V350H0z" fill="#9db57f"/><ellipse cx="{x:.0f}" cy="{y+8:.0f}" rx="235" ry="70" fill="#87a169"/>'
def dormeur(f, x0, y0, x1, y1):
    P = lambda t, z=.13: f(x0+(x1-x0)*t, y0+(y1-y0)*t, z); a, b, c, d = P(.2), P(1), P(.04), P(.5)
    return f'<path d="M{pt(a)}L{pt(b)}" stroke="#5a2413" stroke-width="36" stroke-linecap="round"/><path d="M{pt(a)}L{pt(b)}" stroke="#d3592f" stroke-width="29" stroke-linecap="round"/><circle cx="{c[0]:.0f}" cy="{c[1]:.0f}" r="13" fill="#f0c39a" stroke="#4a2a16" stroke-width="4"/>'
def cote(f, a, b, t, dx=0, dy=0):
    p, q = f(*a), f(*b); x, y = (p[0]+q[0])/2+dx, (p[1]+q[1])/2+dy; l = len(t)*13.5+20
    return f'<path d="M{pt(p)}L{pt(q)}" stroke="#a8330f" stroke-width="5" stroke-dasharray="10 6"/><rect x="{x-l/2:.0f}" y="{y-19:.0f}" width="{l:.0f}" height="38" rx="8" fill="#a8330f"/><text x="{x:.0f}" y="{y+10:.0f}" font-family="C" font-weight="700" font-size="30" fill="#fff" text-anchor="middle">{t}</text>'
V1, V2, V3 = '#4f8a55', '#3b6f45', '#2b5636'
def oeil(f, *P): return ''.join(f'<circle cx="{f(*p)[0]:.0f}" cy="{f(*p)[1]:.0f}" r="5" fill="#e8d9a8" stroke="#12291d" stroke-width="2.5"/>' for p in P)
def toit():
    f = cam(-47, 17, 82, 235, 262); h = .9; w = 1.2; L = 1.5
    return sol(f)+arbre(f,2.6,0)+poly(f,[(-L,w,0),(L,w,0),(L,0,h),(-L,0,h)],V3)+piquet(f,-L,w)+dormeur(f,-1.05,.42,.8,.42)+dormeur(f,-1.05,-.35,.8,-.35)+poly(f,[(-L,-w,0),(L,-w,0),(L,0,h),(-L,0,h)],V1)+lig(f,[(-2.4,0,h),(2.6,0,h)])+oeil(f,(-L,-w,.03),(L,-w,.03),(0,-w,.03))+piquet(f,-L,-w)+piquet(f,L,-w)+arbre(f,-2.4,0)+cote(f,(2.05,0,0),(2.05,0,h),'90 cm',44,-4)
def appentis():
    f = cam(24, 15, 82, 240, 285); h = 1.5; y = -1.3
    return sol(f)+arbre(f,-2.1,y)+arbre(f,2.1,y)+poly(f,[(-1.5,1.3,0),(1.5,1.3,0),(1.5,y,h),(-1.5,y,h)],V2)+f'<path d="M{pt(f(-1.5,0,.75))}L{pt(f(1.5,0,.75))}" stroke="{V3}" stroke-width="3"/>'+dormeur(f,-1,.3,.85,.3)+lig(f,[(-2.1,y,h),(2.1,y,h)])+oeil(f,(-1.5,y,h),(0,y,h),(1.5,y,h))+cote(f,(1.62,y,0),(1.62,y,h),'1,5 m',-46,10)
def losange():
    f = cam(152, 15, 80, 262, 250); A=(-1.95,0,1.5); C=(2.02,0,0); Bb=(-.25,1.95,0); D=(-.25,-1.95,0)
    return sol(f)+poly(f,[A,D,C],V3)+dormeur(f,-.7,-.05,1.0,-.05)+poly(f,[A,Bb,C],V1)+oeil(f,Bb,D)+piquet(f,-.25,1.98)+piquet(f,-.25,-1.98)+piquet(f,2.05,0)+arbre(f,-2.1,0)+cote(f,(-2.5,0,0),(-2.5,0,1.5),'1,5 m',-34)
def plancher():
    f = cam(-47, 17, 82, 235, 262); L=1.5; h=.87
    return sol(f)+arbre(f,2.6,0)+poly(f,[(-L,.5,0),(L,.5,0),(L,0,h),(-L,0,h)],V3)+piquet(f,-L,.52)+poly(f,[(-L,-.5,0),(L,-.5,0),(L,.5,0),(-L,.5,0)],'#6aa56c')+dormeur(f,-1.15,.0,.7,.0)+poly(f,[(-L,-.5,0),(L,-.5,0),(L,0,h),(-L,0,h)],V1)+lig(f,[(-2.4,0,h),(2.6,0,h)])+piquet(f,-L,-.52)+piquet(f,L,-.52)+arbre(f,-2.4,0)+cote(f,(1.62,-.5,0),(1.62,.5,0),'1 m',36,24)
def pluie():
    f = cam(20, 14, 74, 235, 292); P=[(-1.45,1,1.8),(1.45,1,1.8),(1.45,-1.2,1.35),(0,-1.45,.95),(-1.45,-1.2,1.35)]
    g = ''.join(f'<path d="M{x} {y}l-7 24" stroke="#3f86b5" stroke-width="5" stroke-linecap="round"/>' for x, y in ((60,26),(120,60),(180,22),(250,50),(310,18),(370,56),(440,28),(90,100),(420,96)))
    a, b = f(0,-1.45,.95), f(0,-1.45,.42); q = f(0,-1.45,0)
    s = f'<path d="M{pt(a)}L{pt(b)}" stroke="#3f86b5" stroke-width="9"/><path d="M{q[0]-34:.0f} {q[1]-44:.0f}h68l-9 56h-50z" fill="#c9d3d6" stroke="#22302a" stroke-width="4"/><ellipse cx="{q[0]:.0f}" cy="{q[1]-44:.0f}" rx="34" ry="9" fill="#4f9ccc" stroke="#22302a" stroke-width="4"/>'
    fil = lambda p, q: lig(f, [p, q]); M = f(0, 1, 1.8)
    return sol(f)+arbre(f,-2.1,1.1)+arbre(f,2.1,1.1)+fil((-2.1,1.1,1.9),P[0])+fil((2.1,1.1,1.9),P[1])+poly(f,P,V1)+f'<path d="M{pt(M)}L{pt(a)}" stroke="{V3}" stroke-width="5"/>'+fil(P[4],(-2.2,-2,0))+fil(P[2],(2.1,-2,0))+oeil(f,*P[:3],P[4])+s+g
CARTES = [(toit(), 'Toit à deux pentes', 'Abrite <b>2,4 m sur 3 m</b>. Bords au sol face au vent.'), (appentis(), 'Appentis', 'Le plus rapide. <b>Dos au vent</b>, sinon il se gonfle.'),
 (losange(), 'Losange', '<b>Un seul arbre</b>, trois piquets. Gros vent : la <b>pointe basse</b> face au vent.'), (plancher(), 'Tente avec plancher', 'Sol mouillé ou neige. <b>1 personne</b>. Laisse les bouts ouverts.'),
 (pluie(), 'Récolte de pluie', '10 mm de pluie donnent <b>jusqu’à 90 litres</b>. Jette les premiers, traite le reste.'), (None, 'Œillet déchiré', 'Un <b>caillou</b> dans la toile, un <b>cabestan</b> autour. La corde tient sans œillet.')]
def oeillet2():
    # La toile descend, enveloppe le caillou, la corde l’étrangle au-dessus.
    s = '<rect width="500" height="350" fill="#e6dcbd"/>'
    s += f'<path d="M20 0H480Q380 70 290 128Q276 140 276 158H224Q224 140 210 128Q120 70 20 0z" fill="{V2}" stroke="#12291d" stroke-width="5" stroke-linejoin="round"/><path d="M130 6Q200 80 238 140M250 0V140M372 6Q300 80 262 140" stroke="{V3}" stroke-width="5" fill="none"/>'
    s += f'<path d="M224 164Q160 190 160 246Q168 318 250 322Q332 318 340 246Q340 190 276 164z" fill="{V1}" stroke="#12291d" stroke-width="5"/><path d="M234 172Q196 200 190 250M266 172Q304 200 312 246" stroke="{V3}" stroke-width="4" fill="none"/>'
    s += '<path d="M206 236Q212 204 252 204Q296 206 298 244Q292 288 250 290Q206 284 206 236z" fill="#9a9c98" fill-opacity=".55" stroke="#f4ecd2" stroke-width="4" stroke-dasharray="9 7"/><text x="250" y="258" font-family="C" font-weight="700" font-size="32" fill="#fff" text-anchor="middle">caillou</text>'
    c = [(505,176,2),(400,172,2),(276,168,2),(226,150,2),(208,140,0),(226,132,-2),(276,134,-2),(294,144,0),(276,152,3),(226,168,3),(206,178,0),(226,186,-2),(276,184,-2),(292,176,0),(276,160,1.2),(226,158,1.2),(150,160,1),(110,166,1)]
    return s, c
def cou():
    s, _ = oeillet2(); y = 150; k = lambda P: [((x-160)*.62+151, (Y-140)*.62+146, z) for x, Y, z in P]
    # Même tracé que le cabestan de la planche des nœuds, tourné sur le cou de la toile.
    C = [(-60,150,2)]+[p for p in C3[1:-1]]+[(330,146,1.5)]
    C = [((x-160)*.72+250, (Y-140)*.6+150, z) for x, Y, z in C]
    C[0] = (-10, C[0][1]+6, 2); return s + rendre(corde(C, 'rouge', 13, bout='fin'))
CARTES[5] = (cou(), *CARTES[5][1:])
BACHE = tete('Une bâche,<br>six montages', 'Mesures pour une bâche de 3 m sur 3 m') + '<section style="display:grid;grid-template-columns:1fr 1fr;gap:26px 20px;padding:32px 24px">' + ''.join(f'<div class="case"><svg viewBox="0 0 500 350">{d}</svg><p style="font-size:37px"><span style="font:700 48px/1.1 C;color:#16352a;display:block">{t}</span>{m}</p></div>' for d, t, m in CARTES) + '</section><div class="pied">Attache <b>une ficelle qui pend</b> sur chaque corde, juste avant la bâche : l’eau y tombe au lieu de couler dedans. <b>Aucun réchaud ni feu dessous</b> : monoxyde, et la toile fond.</div>'
# ---------- 3. Lumière avec la main
def soleil(x, y, r=44): return ''.join(f'<path d="M{x+math.cos(a)*(r+12):.0f} {y+math.sin(a)*(r+12):.0f}L{x+math.cos(a)*(r+34):.0f} {y+math.sin(a)*(r+34):.0f}" stroke="#e8871e" stroke-width="9" stroke-linecap="round"/>' for a in [k*math.pi/6 for k in range(12)]) + f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffd04a" stroke="#e8871e" stroke-width="6"/>'
def main_(x, y, h=52, sens=1, pouce=True):
    """Main à plat, paume vers soi, doigts à l’horizontale. x, y : bout de l’index, dessus. h : épaisseur d’un doigt."""
    p = '#e9b48a'; o = '#4a2a16'; L = [300, 330, 312, 250]; dx = [26, 0, 14, 62]; s = f'<g transform="translate({x} {y}) scale({sens} 1)" stroke="{o}" stroke-width="6" stroke-linejoin="round">'
    s += f'<path d="M640 {h*.5}L900 {h*.9}V{h*3.4}L640 {h*3.7}z" fill="#2f6f8f"/><path d="M640 {h*.42}V{h*3.8}" stroke-width="22" stroke="#1d4a5e"/>'
    s += f'<path d="M300 0H470Q600 {h*.1} 640 {h*.55}V{h*3.6}Q560 {h*4} 460 {h*4}H300z" fill="{p}"/>'
    for i in range(4):
        a = dx[i]; s += f'<path d="M330 {i*h}H{a+h*.5}A{h*.5} {h*.5} 0 0 0 {a+h*.5} {i*h+h}H330" fill="{p}"/><path d="M{a+110} {i*h+8}q-6 {h*.5-8} 0 {h-16}M{a+205} {i*h+8}q-6 {h*.5-8} 0 {h-16}" stroke-width="3" fill="none" opacity=".5"/>'
    s += f'<path d="M345 {h*3.7}Q400 {h*2.6} 380 {h*.4}" fill="none" stroke-width="3.5" opacity=".55"/><path d="M352 {h*1.1}Q430 {h*1.5} 520 {h*1.1}" fill="none" stroke-width="3.5" opacity=".5"/>'
    if pouce: s += f'<path d="M600 {h*.55}Q520 {h*.35} 440 {h*.95}Q396 {h*1.35} 424 {h*1.75}Q452 {h*1.95} 500 {h*1.62}Q560 {h*1.5} 620 {h*2.2}" fill="{p}"/>'
    return s + '</g>'
def eti(x, y, t, l=None): l = l or len(t)*21+34; return f'<rect x="{x}" y="{y-29}" width="{l}" height="58" rx="10" fill="#16352a"/><text x="{x+l/2}" y="{y+16}" font-family="C" font-weight="700" font-size="46" fill="#ffd166" text-anchor="middle">{t}</text>'
def fond(h, hor): return f'<defs><linearGradient id="s{h}" x2="0" y2="1"><stop stop-color="#f7d79a"/><stop offset="1" stop-color="#f3a860"/></linearGradient></defs><rect width="1008" height="{h}" fill="url(#s{h})"/><path d="M0 {hor}H1008V{h}H0z" fill="#3e6b4a"/><path d="M0 {hor}H1008" stroke="#16352a" stroke-width="7"/>'
def scene():
    s = fond(430, 350) + soleil(180, 120, 40)
    s += '<path d="M640 430Q640 300 700 262Q750 236 810 262Q866 296 872 430z" fill="#2f6f8f" stroke="#16352a" stroke-width="6"/><path d="M836 250Q930 250 930 340V430H862Q872 330 826 282z" fill="#c2572b" stroke="#16352a" stroke-width="6"/>'
    s += '<path d="M716 292L470 214" stroke="#16352a" stroke-width="56" stroke-linecap="round"/><path d="M716 292L470 214" stroke="#3a81a5" stroke-width="44" stroke-linecap="round"/><path d="M458 172q-34 -4 -36 12v44q2 18 36 16q24 -4 24 -36t-24 -36z" fill="#e9b48a" stroke="#4a2a16" stroke-width="6"/><path d="M424 194h40M424 208h40M424 222h40" stroke="#4a2a16" stroke-width="3"/>'
    s += '<path d="M716 226h52v40q-26 14 -52 0z" fill="#d79f75" stroke="#4a2a16" stroke-width="6"/><path d="M690 150Q700 118 748 118Q806 122 804 184Q802 240 752 246Q706 248 698 226L694 208 678 202 690 180z" fill="#e9b48a" stroke="#4a2a16" stroke-width="6" stroke-linejoin="round"/><path d="M684 154Q690 92 756 96Q826 104 818 186Q814 222 790 236Q786 200 772 176Q752 160 740 150Q712 158 684 154z" fill="#4a2e1b"/><circle cx="708" cy="176" r="5" fill="#22130a"/><path d="M766 182q16 -4 14 14t-16 14" fill="#e9b48a" stroke="#4a2a16" stroke-width="4"/><path d="M704 218q10 4 18 0" stroke="#4a2a16" stroke-width="4" fill="none"/>'
    return s + '<path d="M424 172L226 128M424 236L30 350" stroke="#a8330f" stroke-width="5" stroke-dasharray="14 10"/>'
def compte():
    H = 62; y = 178; hor = y+H*4; s = fond(520, hor) + soleil(330, y-46, 44) + main_(250, y, H)
    for i, t in enumerate(('45 min', '35 min', '25 min', '15 min')): s += eti(56, y+H*i+H/2, t, 170)
    return s
def deux():
    H = 44; y = 130; s = fond(560, y+H*8) + soleil(400, y-42, 40) + main_(330, y, H) + f'<g transform="translate(0 0)">{main_(690, y+H*4, H, -1, True)}</g>'
    return s + eti(50, y+H*2, '1re main') + eti(780, y+H*6, '2e main') + eti(770, 60, '1 h 25', 190)
LUMIERE = tete('Combien de<br>lumière reste-t-il ?', 'Sans montre et sans cell, avec ta main', True) + f'''
<section><h2>1. Tends le bras vers le soleil</h2><p>Bras <b>complètement tendu</b>, paume vers toi, doigts à plat.</p><div class="case"><svg viewBox="0 0 1008 430">{scene()}</svg></div></section>
<section><h2>2. Compte les doigts jusqu’à l’horizon</h2><p>Pose l’index <b>juste sous le soleil</b>. Chaque doigt compte.</p><div class="case"><svg viewBox="0 0 1008 520">{compte()}</svg></div></section>
<section><h2>3. Encore de la place ? Ajoute l’autre main</h2><p>Mets-la dessous, puis continue de compter.</p><div class="case"><svg viewBox="0 0 1008 560">{deux()}</svg></div></section>
<section><h2>Ce que ça ne dit pas</h2><p>Ce sont les temps <b>prudents pour le Québec</b>, ceux de mars et de septembre. En décembre et en juin, une main donne plutôt une heure.</p><div class="non">Une colline ou des arbres cachent le soleil plus tôt. Compte jusqu’à leur sommet, pas jusqu’au sol.</div></section>
<div class="pied">Après le coucher, il reste <b>environ 30 minutes</b> pour voir où tu marches, moins sous les arbres. <b>Ne fixe pas le soleil</b> : regarde tes doigts.</div>'''
if __name__ == '__main__':
    d = sys.argv[1]; NOMS = [f'{a}-{i}' for a in ('chaise', 'ecoute', 'plat', 'cabestan', 'tour', 'tendeur') for i in (1, 2, 3)] + ['toit', 'appentis', 'losange', 'plancher', 'pluie', 'caillou', 'soleil-1', 'soleil-2', 'soleil-3']
    import re
    L = [m for p in (NOEUDS, BACHE, LUMIERE) for m in re.findall(r'<div class="case">(<svg.*?</svg>)', p, re.S)]; assert len(L) == len(NOMS)
    l = lambda s: 660 if '330 290' in s else 750 if '500 350' in s else 1008
    from mains import AFFUTER, COUDRE
    M = [(n, w if w > 900 else w*2 if w == 330 else 750, f'<svg viewBox="0 0 {w} {h}">{s}</svg>') for n, w, h, s in AFFUTER + COUDRE]
    open(f'{d}/cases.html', 'w').write(page(''.join(f'<div id="{n}" style="width:{w}px;background:#fbf4e1">{s}</div>' for n, w, s in [(n, l(s), s) for n, s in zip(NOMS, L)] + M)))
    for k, v in (('noeuds', NOEUDS), ('bache', BACHE), ('lumiere', LUMIERE)): open(f'{d}/{k}.html', 'w').write(page(v))
