"""Planches « Affûter » et « Recoudre » : gros plans avec les mains. LISTE = (nom, svg). Trois largeurs : 330 x 290, 500 x 350, 1008 x 430."""
import math
P, O, S = '#e9b48a', '#4a2a16', '#c98c62'   # peau, contour, ombre
N = '#16352a'
def g(x, y, a, s, e=1): return f'<g transform="translate({x} {y}) rotate({a}) scale({e})">{s}</g>'
def ch(d, c, w, o=O, b=4): return f'<path d="{d}" fill="none" stroke="{o}" stroke-width="{w+2*b}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def fl(d, w=8): return f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w+7}" stroke-linecap="round" opacity=".75"/><path d="{d}" fill="none" stroke="#e0741e" stroke-width="{w}" stroke-linecap="round" marker-end="url(#f)"/>'
def t(x, y, s, k=34, c=N, a='middle'): return f'<text x="{x}" y="{y}" font-family="C" font-weight="700" font-size="{k}" fill="{c}" text-anchor="{a}">{s}</text>'
def eti(x, y, s, k=34, c='#a8330f'): l = len(s)*k*.41+22; return f'<rect x="{x-l/2:.0f}" y="{y-k*.66:.0f}" width="{l:.0f}" height="{k*1.28:.0f}" rx="8" fill="{c}"/>' + t(x, y+k*.34, s, k, '#fff')
def rond(x, y, n, r=19, c='#16352a'): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' + t(x, y+r*.55, n, r*1.6, '#ffd166')
def fond(w, h, c='#e6dcbd'): return f'<rect width="{w}" height="{h}" fill="{c}"/>'
def svg(w, h, s): return f'<svg viewBox="0 0 {w} {h}">{s}</svg>'
def oui(x, y, e=1): return f'<circle cx="{x}" cy="{y}" r="{24*e}" fill="#2f8f4e"/><path d="M{x-11*e} {y}l{8*e} {9*e}l{14*e} {-17*e}" fill="none" stroke="#fff" stroke-width="{6*e}" stroke-linecap="round" stroke-linejoin="round"/>'
def non(x, y, e=1): return f'<circle cx="{x}" cy="{y}" r="{24*e}" fill="#c22f1f"/><path d="M{x-9*e} {y-9*e}L{x+9*e} {y+9*e}M{x+9*e} {y-9*e}L{x-9*e} {y+9*e}" stroke="#fff" stroke-width="{6*e}" stroke-linecap="round"/>'
def doigt(L, w=34, ongle=True):
    """Doigt vu de dessus : la base en 0,0, le bout vers le haut."""
    r = w/2; s = f'<path d="M{-r} 0V{-L+r}A{r} {r} 0 0 1 {r} {-L+r}V0" fill="{P}" stroke="{O}" stroke-width="4"/>'
    if ongle: s += f'<path d="M{-r*.52} {-L+r*1.35}V{-L+r*.8}Q0 {-L+r*.1} {r*.52} {-L+r*.8}V{-L+r*1.35}Q0 {-L+r*1.75} {-r*.52} {-L+r*1.35}z" fill="#f8dcc6" stroke="{S}" stroke-width="2.5"/>'
    if L > 80: s += f'<path d="M{-r*.55} {-L*.42}q{r*.55} 5 {r*1.1} 0" fill="none" stroke="{S}" stroke-width="3"/>'
    return s
def manche_bras(x, y, a, L=200): return g(x, y, a, f'<path d="M-34 0L-40 {L}H40L34 0z" fill="{P}" stroke="{O}" stroke-width="4"/><path d="M-50 {L*.42}H50V{L+60}H-50z" fill="#3a81a5" stroke="{N}" stroke-width="4"/>')
def poing(x, y, a, e=1):
    """Main qui serre un manche horizontal, vue de dessus. Le bras part vers le bas."""
    s = manche_bras(4, 52, -6, 190)
    s += f'<path d="M-62 -14Q-66 62 -22 74H34Q72 60 66 -10z" fill="{P}" stroke="{O}" stroke-width="4"/>'
    for i, h in enumerate((44, 50, 48, 40)): s += f'<rect x="{-64+i*33}" y="{-h}" width="33" height="{h+24}" rx="16" fill="{P}" stroke="{O}" stroke-width="4"/><path d="M{-55+i*33} {-h+22}q8 5 15 0" fill="none" stroke="{S}" stroke-width="3"/>'
    return g(x, y, a, s, e)
def paume(x, y, a, e=1, n=3, L=(96, 108, 98)):
    """Doigts à plat qui appuient, vus de dessus, bouts vers le haut."""
    s = manche_bras(0, 86, 0, 190) + f'<path d="M-58 0Q-66 84 -34 104H36Q64 84 58 0z" fill="{P}" stroke="{O}" stroke-width="4"/>' + g(-54, 52, -50, doigt(78, 34))
    for i in range(n): s += g(-36+i*36, 8, (i-1)*3, doigt(L[i], 34))
    s += f'<path d="M-50 6H50V24H-50z" fill="{P}"/>'
    return g(x, y, a, s, e)
def pince(x, y, a, e=1):
    """Pouce et index qui pincent en 0,0; la main vient du bas."""
    s = f'<path d="M-66 172Q-86 100 -40 74L40 66Q84 96 74 172z" fill="{P}" stroke="{O}" stroke-width="4"/><path d="M-72 164H82V260H-72z" fill="#3a81a5" stroke="{N}" stroke-width="4"/>'
    s += f'<path d="M34 128Q66 86 44 52L20 6Q8 -14 -4 -2Q-10 10 0 24L10 66" fill="{P}" stroke="{O}" stroke-width="4" stroke-linejoin="round"/>'
    s += f'<path d="M-52 134Q-72 86 -48 50L-22 8Q-10 -10 2 0Q10 10 2 26L-12 68Q-14 86 0 100" fill="{P}" stroke="{O}" stroke-width="4" stroke-linejoin="round"/><path d="M-22 14Q-14 2 -4 6L-10 24Q-20 28 -26 22z" fill="#f8dcc6" stroke="{S}" stroke-width="2.5"/>'
    return g(x, y, a, s, e)
# ---------- Affûter
AC, AC2, FIL = '#cfd8dc', '#8d9aa1', '#eef4f6'
def pierre_c(w, y=250, x=0): return f'<path d="M{x} {y}H{x+w}V{y+44}H{x}z" fill="#8f979b" stroke="{N}" stroke-width="5"/><path d="M{x} {y+44}H{x+w}V{y+60}H{x}z" fill="#b8553a" stroke="{N}" stroke-width="5"/>'
def coin(L=300, e=34, bord=True):
    """Lame en coupe : tranchant en 0,0, dos à droite. Le biseau du bas est sur 0."""
    return f'<path d="M0 0L46 -17L{L} {-e-4}Q{L+14} {-e/2-2} {L} 2L46 1z" fill="{AC}" stroke="{N}" stroke-width="5" stroke-linejoin="round"/>'
def angle():
    y = 288; a = math.radians(-20); s = fond(1008, 430) + pierre_c(860, y, 60)
    s += f'<path d="M150 {y}L{150+560*math.cos(a):.0f} {y+560*math.sin(a):.0f}L{150+572*math.cos(a)-34*math.sin(a)*-1:.0f} {y+572*math.sin(a)+38:.0f}L196 {y-1}z" fill="{AC}" stroke="{N}" stroke-width="6" stroke-linejoin="round"/>'
    x2, y2 = 150+560*math.cos(a), y+560*math.sin(a)
    s += f'<path d="M{x2+30:.0f} {y2+30:.0f}V{y}" stroke="#a8330f" stroke-width="6" stroke-dasharray="12 8"/><path d="M{x2+16:.0f} {y2+30:.0f}h28M{x2+16:.0f} {y}h28" stroke="#a8330f" stroke-width="6"/>' + eti(x2+136, (y2+y)/2+12, '1/3 de la lame', 36)
    s += f'<path d="M400 {y}A250 250 0 0 0 {150+250*math.cos(a):.0f} {y+250*math.sin(a):.0f}" fill="none" stroke="#e0741e" stroke-width="8"/>' + t(462, y-24, '20°', 62, '#a8330f')
    s += f'<path d="M172 {y-26}L{x2-20:.0f} {y2-22:.0f}" stroke="{N}" stroke-width="4" stroke-dasharray="4 8"/>' + g((172+x2)/2, (y+y2)/2-44, -20, t(0, 0, 'largeur de la lame', 36))
    return s + t(120, y-26, 'tranchant', 36) + t(770, y2-14, 'dos', 36) + t(490, y+42, 'pierre mouillée', 32, '#fff')
def feutre(zone, bon, fleche):
    """Gros plan du biseau, vu de face : le tranchant est en bas."""
    s = fond(330, 290) + f'<path d="M-5 30H335V120H-5z" fill="{AC}"/><path d="M-5 120H335V216H-5z" fill="#33424a"/>'
    y0, y1 = zone; s += f'<path d="M-5 {y0}H335V{y1}H-5z" fill="{FIL}"/>' + ''.join(f'<path d="M{x} {y1-3}l14 {-(y1-y0)+6}" stroke="{AC2}" stroke-width="3"/>' for x in range(6, 330, 22))
    s += f'<path d="M-5 30H335M-5 120H335M-5 216H335" stroke="{N}" stroke-width="5"/>' + t(165, 86, 'lame', 30) + t(165, 250, 'tranchant', 32)
    return s + (oui(290, 72, 1.1) if bon else non(290, 72, 1.1))
def couteau(L=300, m=130):
    """Vu de dessus : tranchant vers le haut, manche à droite, pointe à gauche."""
    return f'<path d="M0 8Q30 -34 96 -38H{L}V26H60Q20 26 0 8z" fill="{AC}" stroke="{N}" stroke-width="5" stroke-linejoin="round"/><path d="M12 0Q40 -26 98 -28H{L}" fill="none" stroke="{AC2}" stroke-width="4"/><rect x="{L-6}" y="-32" width="{m}" height="56" rx="14" fill="#7a4d2a" stroke="{N}" stroke-width="5"/>'
def passe(fin):
    s = fond(500, 350) + '<rect x="150" y="-10" width="150" height="372" fill="#8f979b" stroke="#16352a" stroke-width="5"/>'
    if not fin:
        x, y = 72, 254; s += g(x, y, 0, couteau(232, 120)) + poing(x+296, y+2, 0, .82) + g(206, 336, 0, doigt(92, 34)) + g(244, 342, 0, doigt(96, 34)) + fl('M226 176V58') + eti(74, 60, 'talon', 34)
    else:
        x, y = 206, 120; s += g(x, y, 0, couteau(232, 90)) + poing(x+278, y+2, 0, .82) + g(246, 226, 0, doigt(98, 34)) + g(284, 236, 0, doigt(98, 34)) + f'<path d="M150 236H300V360H150z" fill="none"/>' + fl('M106 300L122 128') + eti(74, 60, 'pointe', 34)
    return s
def morfil():
    s = fond(330, 290); L = '<path d="M60 150L300 84V216z" fill="#cfd8dc" stroke="#16352a" stroke-width="5" stroke-linejoin="round"/>'
    return s + L + '<path d="M64 150Q42 146 40 116" fill="none" stroke="#c22f1f" stroke-width="9" stroke-linecap="round"/><circle cx="56" cy="136" r="44" fill="none" stroke="#a8330f" stroke-width="5" stroke-dasharray="9 7"/>' + t(150, 58, 'morfil', 40, '#a8330f') + '<path d="M-5 236H335V300H-5z" fill="#8f979b" stroke="#16352a" stroke-width="5"/>' + t(165, 278, 'côté affûté', 30, '#fff')
def sentir(bien):
    s = fond(330, 290) + '<path d="M-10 60H340V150H-10z" fill="#cfd8dc" stroke="#16352a" stroke-width="5"/><path d="M-10 128H340" stroke="#8d9aa1" stroke-width="4"/>' + t(60, 100, 'lame', 30)
    if bien: s += g(166, 270, 0, doigt(150, 54)) + fl('M236 118V216') + t(272, 256, 'vers le vide', 26) + oui(290, 36)
    else: s += g(330, 176, -78, doigt(190, 54)) + fl('M240 236H90') + non(290, 36)
    return s
def coups():
    s = fond(330, 290)
    for i, n in enumerate((10, 5, 3, 1)):
        y = 58+i*58; s += t(84, y+16, f'{n}', 50, '#a8330f') + t(246, y+16, f'{n}', 50, '#a8330f') + fl(f'M124 {y}H202', 7)
    return s + t(84, 24, 'un côté', 26) + t(246, 24, 'l’autre', 26)
def cuir():
    s = fond(330, 290) + '<path d="M-10 206H340V240H-10z" fill="#8a5a32" stroke="#16352a" stroke-width="5"/>' + t(165, 270, 'ceinture de cuir', 30)
    s += g(70, 204, -18, '<path d="M0 0L30 -12L190 -30Q200 -16 190 0L30 1z" fill="#cfd8dc" stroke="#16352a" stroke-width="5" stroke-linejoin="round"/>')
    return s + fl('M100 88H262') + t(180, 62, 'dos devant', 34) + t(62, 178, 'tranchant', 26)
def papier():
    s = fond(330, 290) + '<path d="M70 20H262V250L166 236L150 120L140 236L70 226z" fill="#fff" stroke="#16352a" stroke-width="5" stroke-linejoin="round"/>'
    s += g(150, 118, -118, '<path d="M0 0Q30 -30 90 -32H200V22H50Q16 20 0 0z" fill="#cfd8dc" stroke="#16352a" stroke-width="5"/>') if False else g(60, 124, 8, '<path d="M196 4Q170 -26 110 -28H-80V24H140Q178 24 196 4z" fill="#cfd8dc" stroke="#16352a" stroke-width="5"/>')
    return s + pince(196, 44, 176, .62) + oui(292, 252)
def hachet(): # tête vue de côté, tranchant à gauche
    return '<path d="M0 -96Q-26 0 0 96Q56 62 110 44H236V-44H110Q56 -62 0 -96z" fill="#cfd8dc" stroke="#16352a" stroke-width="6" stroke-linejoin="round"/><path d="M34 -78Q14 0 34 78" fill="none" stroke="#8d9aa1" stroke-width="5"/>'
def lime_hache():
    s = fond(1008, 430) + '<path d="M560 60H1010V400H560z" fill="#a8743c" stroke="#16352a" stroke-width="5"/><path d="M560 150H1010M560 250H1010M560 340H1010" stroke="#7b5226" stroke-width="4"/>'
    s += g(330, 226, 0, hachet(), 1.35) + '<path d="M596 128H676V324H596z" fill="#5d6a70" stroke="#16352a" stroke-width="5"/><circle cx="636" cy="226" r="24" fill="#8d9aa1" stroke="#16352a" stroke-width="5"/>' + t(850, 212, 'tête serrée,', 38, '#fff') + t(850, 256, 'tranchant dehors', 38, '#fff')
    s += ''.join(fl(f'M{a} {b}L{c} {d}') for a, b, c, d in ((352, 124, 452, 176), (326, 226, 470, 226), (352, 330, 452, 276)))
    s += g(300, 300, -28, '<rect x="-250" y="-17" width="236" height="34" rx="3" fill="#5d6a70" stroke="#16352a" stroke-width="5"/>' + ''.join(f'<path d="M{x} -15l14 30" stroke="#a6b1b6" stroke-width="3"/>' for x in range(-242, -30, 14)) + '<rect x="-360" y="-24" width="112" height="48" rx="16" fill="#c2572b" stroke="#16352a" stroke-width="5"/>') if False else ''
    s += g(306, 216, -8, '<rect x="-214" y="-17" width="210" height="34" rx="3" fill="#5d6a70" stroke="#16352a" stroke-width="5"/>' + ''.join(f'<path d="M{x} -15l12 30" stroke="#a6b1b6" stroke-width="3"/>' for x in range(-206, -20, 14)) + '<rect x="-318" y="-24" width="108" height="48" rx="16" fill="#c2572b" stroke="#16352a" stroke-width="5"/>') + poing(30, 252, 4, .9)
    return s + eti(230, 52, 'du tranchant vers la tête', 38)
def biseau():
    s = fond(500, 350) + '<path d="M60 176L330 112Q470 96 520 96V256Q470 256 330 240z" fill="#cfd8dc" stroke="#16352a" stroke-width="6" stroke-linejoin="round"/>'
    return s + '<path d="M190 146A132 132 0 0 1 190 206" fill="none" stroke="#e0741e" stroke-width="8"/>' + t(262, 198, '18°', 60, '#a8330f') + t(400, 190, 'hache', 36) + t(120, 260, 'tranchant', 34) + t(200, 60, 'pareil des deux côtés', 34)
def cercles():
    s = fond(500, 350) + g(130, 176, 0, hachet(), 1.45) + '<circle cx="196" cy="180" r="56" fill="#6f777b" stroke="#16352a" stroke-width="5"/>' + g(300, 330, -34, doigt(150, 40)) + g(262, 340, -24, doigt(150, 40))
    return s + fl('M206 74A104 104 0 1 0 292 128') + eti(400, 60, 'gants', 34)
def anneau(y=170, x=165, r=118):
    return f'<path d="M{x-r} {y}Q{x-r} {y+96} {x-r+26} {y+112}H{x+r-26}Q{x+r} {y+96} {x+r} {y}z" fill="#4f8fae" stroke="#16352a" stroke-width="5"/><ellipse cx="{x}" cy="{y}" rx="{r}" ry="36" fill="#4f8fae" stroke="#16352a" stroke-width="5"/><ellipse cx="{x}" cy="{y-5}" rx="{r-20}" ry="27" fill="#f6ead0" stroke="#16352a" stroke-width="4"/><ellipse cx="{x}" cy="{y-2}" rx="{r-42}" ry="17" fill="#4f8fae" stroke="#16352a" stroke-width="4"/>'
def tasse1():
    s = fond(330, 290) + anneau(156, 142, 104) + '<path d="M246 186Q318 176 306 226Q290 262 238 252" fill="none" stroke="#16352a" stroke-width="26"/><path d="M246 186Q318 176 306 226Q290 262 238 252" fill="none" stroke="#4f8fae" stroke-width="16"/>'
    return s + fl('M200 84L182 124') + eti(196, 52, 'anneau rugueux', 32)
def tasse2():
    y = 214; a = math.radians(-20); c, d = math.cos(a), math.sin(a)
    s = fond(330, 290) + f'<path d="M20 {y+22}Q20 {y+14} 30 {y+14}H66V{y}Q82 {y-8} 98 {y}V{y+14}H330V300H20z" fill="#4f8fae" stroke="#16352a" stroke-width="5"/><path d="M66 {y+3}V{y}Q82 {y-8} 98 {y}V{y+3}z" fill="#f6ead0"/>'
    s += f'<path d="M66 {y+2}L{66+240*c:.0f} {y+2+240*d:.0f}l10 26L98 {y+1}z" fill="#cfd8dc" stroke="#16352a" stroke-width="5" stroke-linejoin="round"/>'
    s += f'<path d="M98 {y-2}H290" stroke="#a8330f" stroke-width="4" stroke-dasharray="8 7"/><path d="M226 {y-4}A150 150 0 0 0 214 {y-42}" fill="none" stroke="#e0741e" stroke-width="7"/>' + t(290, y-12, '20°', 40, '#a8330f')
    return s + t(60, y-26, 'tranchant', 28) + t(262, 92, 'dos', 32) + t(170, y+62, 'tasse à l’envers', 28, '#fff')
def tasse3():
    s = fond(330, 290) + '<circle cx="118" cy="150" r="106" fill="#4f8fae" stroke="#16352a" stroke-width="5"/><circle cx="118" cy="150" r="84" fill="#f6ead0" stroke="#16352a" stroke-width="4"/><circle cx="118" cy="150" r="58" fill="#4f8fae" stroke="#16352a" stroke-width="4"/>'
    return s + g(34, 214, 0, couteau(180, 100), .92) + poing(262, 216, 0, .68) + fl('M112 162Q104 100 176 40') + eti(262, 60, 'talon à pointe', 25)
def gants(s): return s.replace(P, '#e0b13c').replace('#f8dcc6', '#e0b13c').replace(S, '#a5801c')
AFFUTER = [('tasse-1', 330, 290, tasse1()), ('tasse-2', 330, 290, tasse2()), ('tasse-3', 330, 290, tasse3()), ('coups', 330, 290, coups()), ('angle', 1008, 430, angle()), ('feutre-bon', 330, 290, feutre((120, 216), True, 0)), ('feutre-plat', 330, 290, feutre((120, 152), False, 0)), ('feutre-haut', 330, 290, feutre((188, 216), False, 0)),
  ('passe-1', 500, 350, passe(False)), ('passe-2', 500, 350, passe(True)), ('morfil', 330, 290, morfil()), ('sentir', 330, 290, sentir(True)), ('sentir-non', 330, 290, sentir(False)),
  ('cuir', 330, 290, cuir()), ('papier', 330, 290, papier()), ('hache-lime', 1008, 430, gants(lime_hache())), ('hache-angle', 500, 350, biseau()), ('hache-pierre', 500, 350, gants(cercles()))]
# ---------- Recoudre
T1, T2, RF = '#5e8f63', '#3f6b49', '#d8342a'
def fil(d, w=7): return ch(d, RF, w, '#6d120c', 2.5)
def dessous(d): return f'<path d="{d}" fill="none" stroke="#7a1a12" stroke-width="6" stroke-dasharray="3 11" stroke-linecap="round"/>'
def aig(x, y, a, L=130): return g(x, y, a, f'<path d="M0 0L{L} -7Q{L+16} 0 {L} 7z" fill="#eef3f5" stroke="{N}" stroke-width="4" stroke-linejoin="round"/><path d="M{L-22} 0H{L-6}" stroke="{N}" stroke-width="4" stroke-linecap="round"/>')
def trou(x, y): return f'<circle cx="{x}" cy="{y}" r="6" fill="#12291d"/>'
def tissu(w, h, x=0, y=0, c=T1): return f'<path d="M{x} {y}H{x+w}V{y+h}H{x}z" fill="{c}"/>' + ''.join(f'<path d="M{x} {y+k}H{x+w}" stroke="#12291d" stroke-opacity=".09" stroke-width="3"/>' for k in range(10, h, 14))
def depart(i):
    s = fond(330, 290)
    if i == 1: return s + aig(20, 120, 0, 236) + pince(108, 122, 4, .74) + fil('M262 120Q312 130 300 60T200 40Q80 30 62 84Q56 108 96 112H190') + eti(214, 158, 'bout du fil', 28)
    if i == 2: return s + aig(20, 120, 0, 250) + pince(100, 122, 4, .74) + fil('M276 120Q320 120 306 62T230 34') + ''.join(fil(f'M{x} 142Q{x-10} 120 {x+8} 98') for x in (158, 176, 194)) + fil('M202 98Q222 50 230 34') + rond(290, 210, '3', 26) + t(290, 262, 'tours', 30)
    return s + aig(300, 60, 154, 140) + pince(84, 178, 10, .74) + fil('M176 120Q130 142 88 172') + fil('M60 196Q40 220 34 252') + '<circle cx="66" cy="190" r="12" fill="#d8342a" stroke="#6d120c" stroke-width="4"/>' + fl('M200 60L262 28')
def arriere(i):
    y = 128; A, B, C, D = 262, 192, 122, 52; s = tissu(330, 290) + f'<path d="M0 {y}H330" stroke="#dce8d6" stroke-width="3" stroke-dasharray="4 10"/>'
    if i == 1: s += fil(f'M330 {y-0}H{A}') + dessous(f'M{A} {y+16}H{C}') + trou(C, y) + trou(B, y) + fil(f'M{C} {y}Q110 60 60 40') + aig(60, 40, 196, 0.1) + eti(B, 214, 'ressors 2 pas plus loin', 28) + rond(C, y-34, '1') if False else ''
    if i == 1: return s + fil(f'M330 {y}H{B+4}') + dessous(f'M{B} {y+18}H{C}') + trou(B, y) + trou(C, y) + fil(f'M{C} {y}Q104 90 92 74') + aig(92, 74, 218, 92) + rond(B, y+52, 'A') + rond(C, y+52, 'B') + eti(165, 246, 'ressors un pas plus loin', 28)
    if i == 2: return s + fil(f'M330 {y}H{B+4}') + fil(f'M{C} {y}Q{(B+C)/2} {y-54} {B-4} {y-6}') + trou(B, y) + trou(C, y) + aig(B-2, y+2, -52, 116) + rond(B, y+52, 'A') + rond(C, y+52, 'B') + eti(165, 246, 'reviens piquer en A', 28) + pince(270, 34, 232, .5)
    return s + ''.join(fil(f'M{x} {y}H{x-52}') for x in (322, 256, 190, 124)) + ''.join(trou(x, y) for x in (326, 260, 194, 128, 66)) + dessous(f'M260 {y+18}H66') + fil(f'M66 {y}Q44 100 34 70') + eti(165, 210, 'aucun vide', 32) + t(165, 260, 'le plus solide à la main', 28, '#fff')
def lace(i):
    s = tissu(330, 290); O_ = {1: 26, 2: 26, 3: 5}[i]; y = 146
    s += f'<path d="M20 {y}Q165 {y-O_*2} 330 {y-O_*2+8}V{y+O_*2-8}Q165 {y+O_*2} 20 {y}z" fill="#22302a" stroke="{T2}" stroke-width="6"/>'
    if i == 1: return s + trou(96, y-52) + fil(f'M96 {y-52}Q80 46 130 30') + aig(130, 30, -8, 120) + dessous(f'M70 {y-4}L96 {y-52}') + eti(170, 240, 'ressors à 5 mm du bord', 28) + rond(56, y-60, '1')
    if i == 2: return s + trou(96, y-52) + trou(128, y+56) + fil(f'M96 {y-52}L112 {y-4}') + dessous(f'M112 {y}L128 {y+56}') + fil(f'M128 {y+56}Q160 236 210 232') + aig(206, 232, -10, 100) + rond(56, y-60, '1') + rond(88, y+72, '2') + eti(180, 34, 'par la fente, dessous', 28)
    s += ''.join(fil(f'M{x} {y-40}L{x+14} {y+2}') + trou(x, y-40) + fil(f'M{x+22} {y+40}L{x+34} {y-2}') + trou(x+22, y+40) for x in range(40, 290, 46))
    return s + fl('M165 40V84') + fl('M165 256V210')
def piece(i):
    s = tissu(330, 290); tr = '<path d="M130 130L168 112L196 142L186 172L150 168z" fill="#22302a"/>'
    if i == 1: return s + tr + f'<path d="M50 74Q50 52 72 52H258Q280 52 280 74V214Q280 236 258 236H72Q50 236 50 214z" fill="#c58a3c" fill-opacity=".78" stroke="#5c3a12" stroke-width="5"/>' + '<path d="M130 130L168 112L196 142L186 172L150 168z" fill="none" stroke="#22302a" stroke-width="4" stroke-dasharray="8 6"/><path d="M198 142H278" stroke="#fff" stroke-width="5"/><path d="M198 132V152M278 132V152" stroke="#fff" stroke-width="5"/>' + eti(238, 178, '5 cm', 32)
    if i == 2: return s + '<path d="M40 70H250V250H40z" fill="#c58a3c" stroke="#5c3a12" stroke-width="5"/><path d="M250 70L210 100V222L250 250z" fill="#a06a24" stroke="#5c3a12" stroke-width="5"/><path d="M40 70L80 100H210L250 70z" fill="#a06a24" stroke="#5c3a12" stroke-width="5"/>' + pince(262, 116, 120, .62).replace('rotate(120)', 'rotate(-62)') + fl('M130 40V88')
    s += '<path d="M46 40H340V190H76Q46 190 46 160z" fill="#c58a3c" stroke="#5c3a12" stroke-width="5"/>'
    s += ''.join(fil(f'M{x} 176L{x-10} 202', 6) for x in range(104, 330, 26)) + ''.join(fil(f'M60 {y}L34 {y+10}', 6) for y in (60, 86, 112, 138)) + fil('M66 168L48 188', 6)
    return s + eti(200, 118, 'à 3 mm du bord', 30) + eti(190, 246, '2 ou 3 points par cm', 28)
def fin(i):
    y = 170; s = tissu(330, 290) + ''.join(fil(f'M{x} {y}H{x-46}') for x in (326, 268, 210)); b = 164
    if i == 1: return s + aig(187, y-74, 90, 136) + fil(f'M210 {y}H{b}') + fil(f'M{b} {y}Q96 158 72 196Q66 256 126 262Q176 262 187 238') + eti(150, 46, 'sous le dernier point', 28)
    if i == 2: return s + fil(f'M{b} {y}Q60 190 56 112T140 52Q206 60 180 {y-6}') + aig(40, 96, 8, 150) + fil('M190 118Q250 110 300 60') + eti(165, 250, '2 fois dans la boucle', 28) + rond(292, 34, '2', 22)
    return s + f'<circle cx="{b-4}" cy="{y}" r="13" fill="{RF}" stroke="#6d120c" stroke-width="4"/>' + dessous(f'M{b-14} {y+4}Q110 190 70 {y}') + fil(f'M70 {y}Q56 140 60 110') + trou(70, y) + '<path d="M20 60L96 124M20 124L96 62" stroke="#5d6a70" stroke-width="10" stroke-linecap="round"/><circle cx="12" cy="54" r="16" fill="none" stroke="#c2572b" stroke-width="9"/><circle cx="12" cy="132" r="16" fill="none" stroke="#c2572b" stroke-width="9"/>' + eti(170, 246, 'cache le bout, coupe', 28)
def sangle():
    s = fond(500, 350) + '<path d="M-10 120H330V230H-10z" fill="#39505c" stroke="#12291d" stroke-width="5"/><path d="M150 126H510V236H150z" fill="#4d6a79" stroke="#12291d" stroke-width="5"/>'
    s += '<path d="M164 140H318V222H164zM202 140V222M241 140V222M280 140V222" fill="none" stroke="#ff8d7e" stroke-width="7" stroke-dasharray="15 6"/><path d="M150 268H330M150 256V280M330 256V280" stroke="#a8330f" stroke-width="6"/>' + eti(240, 306, 'au moins 5 cm', 34)
    return s + t(250, 70, 'le tour, puis trois lignes', 38)
def bris(i):
    if i == 1: return tissu(330, 290) + '<path d="M40 60Q110 110 160 150T290 236Q220 216 150 166T40 60z" fill="#22302a" stroke="#3f6b49" stroke-width="5"/>'
    if i == 2: return tissu(330, 140) + tissu(330, 150, 0, 140, '#4d7c55') + '<path d="M0 140H96M236 140H330" stroke="#dce8d6" stroke-width="6" stroke-dasharray="14 7"/><path d="M96 140Q166 100 236 140Q166 182 96 140z" fill="#22302a" stroke="#3f6b49" stroke-width="5"/>'
    return tissu(330, 290) + '<path d="M96 104L150 76L214 92L246 146L212 208L140 216L88 172z" fill="#22302a" stroke="#3f6b49" stroke-width="6" stroke-linejoin="round"/><path d="M96 104l-14 -10M150 76l-2 -18M214 92l14 -14M246 146l20 2M212 208l12 14M140 216l-6 18M88 172l-18 6" stroke="#a9c7a2" stroke-width="4"/>'
def dents(x0, x1, y, ouv=0, bas=True): return ''.join(f'<rect x="{x}" y="{y-15-ouv}" width="9" height="18" rx="2" fill="#e8c65a" stroke="#6a5210" stroke-width="2"/><rect x="{x+7}" y="{y-3+ouv}" width="9" height="18" rx="2" fill="#e8c65a" stroke="#6a5210" stroke-width="2"/>' for x in range(x0, x1, 15))
def zip_(i):
    if i == 1:
        s = tissu(500, 350) + '<path d="M260 175L-10 110V240z" fill="#22302a"/><path d="M-10 110L260 172M-10 240L260 178" stroke="#e8c65a" stroke-width="14" stroke-dasharray="9 6"/>' + dents(330, 500, 175)
        return s + '<path d="M250 132H330Q346 132 346 150V200Q346 218 330 218H250Q236 175 250 132z" fill="#9aa6ab" stroke="#16352a" stroke-width="6"/><path d="M286 160H400Q412 160 412 175T400 190H286z" fill="#cfd8dc" stroke="#16352a" stroke-width="5"/>' + eti(140, 300, 'il rouvre derrière', 34) + non(456, 56, 1.2)
    s = fond(500, 350) + '<path d="M170 132H300M170 216H300" stroke="#16352a" stroke-width="40" stroke-linecap="round"/><path d="M170 132H300M170 216H300" stroke="#9aa6ab" stroke-width="28" stroke-linecap="round"/><path d="M286 124H326V226H286z" fill="#9aa6ab" stroke="#16352a" stroke-width="5"/><path d="M-10 160H176V188H-10z" fill="#4d7c55"/><path d="M130 174H190" stroke="#e8c65a" stroke-width="18" stroke-dasharray="8 5"/>'
    s += '<path d="M176 4L206 106H236L250 4z" fill="#5d6a70" stroke="#16352a" stroke-width="5"/><path d="M176 346L206 242H236L250 346z" fill="#5d6a70" stroke="#16352a" stroke-width="5"/>'
    return s + fl('M140 40V104') + fl('M140 310V248') + t(416, 120, 'un petit', 32) + t(416, 156, 'coup de pince', 32) + t(416, 222, 'puis essaie', 32, '#a8330f')
def cire():
    s = fond(330, 290) + '<rect x="108" y="96" width="88" height="200" rx="8" fill="#f4ead0" stroke="#16352a" stroke-width="5"/><path d="M152 96V70" stroke="#16352a" stroke-width="6"/>'
    return s + fil('M20 60Q90 150 156 160T320 90') + fl('M226 176Q280 160 312 124') + t(262, 230, 'chandelle', 30)
COUDRE = [('bris-dechirure', 330, 290, bris(1)), ('bris-couture', 330, 290, bris(2)), ('bris-trou', 330, 290, bris(3))] + [(f'{n}-{i}', 330, 290, f(i)) for n, f in (('depart', depart), ('arriere', arriere), ('lace', lace), ('piece', piece), ('fin', fin)) for i in (1, 2, 3)] + [('cire', 330, 290, cire()), ('sangle', 500, 350, sangle()), ('zip-1', 500, 350, zip_(1)), ('zip-2', 500, 350, zip_(2))]
