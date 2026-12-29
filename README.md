# Survie

App Android personnelle pour les pannes prolongées et les évacuations. Tout marche sans réseau.

- Guides de premiers soins, d'eau, de chaleur, d'énergie et de réparation, dont certains illustrés.
- Carte et GPS hors ligne, avec les trous entre les zones téléchargées.
- Coffre chiffré (AES-256-GCM, phrase secrète) pour les papiers importants, avec copie de secours chiffrée.
- Inventaire par sacs et par lieux, selon la famille (âges, besoins particuliers) : ce qu’il y a, où, combien de jours ça dure à la maison et avec les sacs seuls, ce qui manque. Rappel hors ligne pour vérifier les sacs aux 6 mois.
- Lieux utiles tirés des cartes, trajet enregistré pour revenir sur ses pas, plan familial à partager.
- Trajets à pied, à vélo ou en auto calculés sans réseau (petites routes ou sentiers), guidage à voix haute, routes bloquées contournées, trajets gardés. Sud du Québec seulement, d'environ Montréal à Mont-Joli.
- Images de la personne ajoutées aux guides, gardées sur son téléphone seulement.
- Messages par radio MeshCore (Bluetooth) et de proche en proche avec bitchat.
- Livres Kiwix, fréquences radio et prévisions gardées.

Les guides résument des sources officielles et ne remplacent pas une formation.

## Fabriquer

Il faut Node 24, un JDK 21 et le SDK Android 37.

```
npm ci
npm test
SURVIE_CLE=cle.jks SURVIE_CLE_MDP=… ./construire-apk.sh -Pdepot=simonviel/Survie_app
```

L'app cherche ses mises à jour dans la branche `apk` : `version.json` et l'APK qu'il nomme. `./publier.sh "Ce qui change"` la remplace. `survie.apk` y est la même version sous un nom fixe : c'est le lien du bouton « Partager l'app ». La clé de signature ne doit jamais entrer dans ce dépôt.

## Version web (iPhone)

Le même code, sans Bluetooth ni livres Kiwix, gardé sur l'appareil par `src/sw.js`. `./publier-web.sh "Ce qui change"` la met dans la branche `web`, que GitHub Pages sert (Settings, Pages, Deploy from a branch, `web`, `/ (root)`). `node test/web.mjs` l'essaie après `npx vite build`, dans Chrome et non dans Safari.

## Licence

Calories des aliments : Fichier canadien sur les éléments nutritifs, 2015, Santé Canada. Reproduction non officielle.

Lecture des étiquettes : Tesseract.js (Apache-2.0) et son modèle français. Rien ne sort du téléphone.

Codes QR : jsQR (Apache-2.0) et qrcode-generator (MIT).

Relief : Terrain Tiles sur AWS (Mapzen, USGS, Ressources naturelles Canada). Courbes : maplibre-contour (BSD-3).

Maisons et numéros civiques : thèmes `buildings` et `addresses` d'[Overture Maps](https://overturemaps.org) (© contributeurs OpenStreetMap, Microsoft ML Buildings, sous ODbL; Adresses Québec, CC BY 4.0), lus à la demande par [PMTiles](https://github.com/protomaps/PMTiles) (BSD-3), allégés par `src/lib/maisons.ts` et gardés avec les zones.

Trajets : `public/routes-qc.bin` (auto), `public/sentiers-qc.bin` (à pied et à vélo) et `public/lieux-qc.json` viennent d'[Overture Maps](https://overturemaps.org), © contributeurs OpenStreetMap, sous licence ODbL. `outils/routes/LISEZMOI.md` dit comment les refaire. `node test/routes-ecrans.mjs` simule une conduite réseau coupé, après `npx vite build`.

Pictogrammes : [game-icons.net](https://game-icons.net) (Lorc, Delapouite et autres, CC BY 3.0, modifiés), Health Icons (MIT), Material Design Icons (Apache-2.0). Composés par `outils/pictos.py` à partir de `outils/pictos.txt`.

Images des guides : voir src/content/images-guides.ts pour les auteurs et les licences.

GPL-3.0, à cause de [libkiwix](https://github.com/kiwix/java-libkiwix). `android/bitchat-mesh` et `android/bitchat-domain` viennent de [bitchat-android](https://github.com/permissionlesstech/bitchat-android) sous licence MIT (voir `android/BITCHAT.md`). Cartes : OpenFreeMap, © OpenMapTiles, © OpenStreetMap.

Symboles des intentions : MIL-STD-2525 et APP-6, redessinés d’après le rendu de [mil-sym-ts](https://github.com/missioncommand/mil-sym-ts) (Apache-2.0).
