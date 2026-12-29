"""Banque d'autos : cotes de consommation de Ressources naturelles Canada, Licence du gouvernement ouvert – Canada.
https://ouvert.canada.ca/data/fr/dataset/98f1a129-f628-4ce4-b24d-6f16bf24dd64 (fichiers CSV en anglais, cinq cycles)
python3 -I outils/autos/faire.py dossier-des-csv public/autos.json   (essence : a b c25 c26 c27, électriques : ev, rechargeables : ph)"""
import collections, csv, json, re, sys
d, sortie = sys.argv[1:3]
lire = lambda f: list(csv.DictReader(open(f'{d}/{f}.csv', encoding='latin-1')))
def nom(m):
    m = m.replace(' #', ' (haute puissance)').replace('4-Door', '4 portes').replace('5-Door', '5 portes').replace('Hatchback', 'à hayon').replace('Wagon', 'familiale')
    return re.sub(r'\s+', ' ', m.replace('Hybrid', 'hybride').replace('Without Stop-Start', 'sans arrêt-démarrage')).strip()
# Marque, modèle, moteur : une ligne. Les boîtes de vitesses changent peu le chiffre, on fait la moyenne.
g = collections.defaultdict(list)
for f in ('a', 'b', 'c25', 'c26', 'c27'):
    for r in lire(f):
        if r['Fuel type'] in 'XZD': g[r['Make'], nom(r['Model']), r['Fuel type'], float(r['Engine size (L)']), int(r['Cylinders']), int(r['Model year'])].append([float(r[f'{k} (L/100 km)']) for k in ('City', 'Highway', 'Combined')])
for r in lire('ph'):
    c = r['Fuel type 2'].strip(); a = re.match(r'\d+', r['Range 1 (km)'])
    g[r['Make'], nom(r['Model']), 'H' + c, float(r['Engine size (L)']), int(r['Cylinders']), int(r['Model year'])].append([float(r[f'{k} (L/100 km)']) for k in ('City', 'Highway', 'Combined')] + [int(a[0]), int(r['Range 2 (km)'])])
for r in lire('ev'):
    g[r['Make'], nom(r['Model']), 'B', 0, 0, int(r['Model year'])].append([float(r[f'{k} (kWh/100 km)']) for k in ('City', 'Highway', 'Combined')] + [int(r['Range (km)'])])
s = collections.defaultdict(lambda: collections.defaultdict(list)); n = 0
for (marque, m, c, l, cyl, an), v in sorted(g.items()):
    x = [round(sum(t) / len(v), 1) for t in zip(*v)]; x[3:] = [round(t) for t in x[3:]]
    e = s[marque][m]
    # Mêmes chiffres l'année d'après : la même ligne continue.
    p = next((q for q in e if q[2:5] == [c, l, cyl] and q[1] == an - 1 and q[5:] == x), None)
    if p: p[1] = an
    else: e.append([an, an, c, l, cyl, *x]); n += 1
json.dump(s, open(sortie, 'w'), ensure_ascii=False, separators=(',', ':'))
print(n, 'lignes', sum(len(x) for x in s.values()), 'modèles')
