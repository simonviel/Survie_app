# Routes hors ligne

`public/routes-qc.bin` (4,3 Mo) contient les routes carrossables du Québec entre 45,0 et 48,75 °N et entre 74,0 et 67,9 °O.
Source : Overture Maps, version 2026-12-16.0, données © contributeurs OpenStreetMap, licence ODbL (à nommer dans l'app).

Pour le refaire (Python avec pyarrow, numpy, shapely, scipy), dans un dossier de travail vide, lancer les cinq scripts dans l’ordre. Le dernier écrit lieux-qc.json (villes et villages), à copier dans `public`.
La version des données est écrite dans les scripts 1, 2 et 5.

Pas dans les données : routes non déneigées ou fermées, chantiers, interdictions de virage.
