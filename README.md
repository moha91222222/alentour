# Alentours

Ce qu'il y a autour de toi en Île-de-France : carte, filtres par type d'endroit, distance à pied, favoris et avis.
Site statique (GitHub Pages). Lieux : OpenStreetMap (Overpass). Adresses : Géoplateforme IGN. Vélib : open data Vélib' Métropole. Avis : Firebase (Firestore + connexion anonyme).

## Mise en route
1. GitHub : Settings > Pages > Source « GitHub Actions ». Le workflow `.github/workflows/pages.yml` télécharge l'extrait OpenStreetMap d'Île-de-France (Geofabrik), garde les lieux utiles avec osmium et les découpe en tuiles JSON (`scripts/lieux.mjs`, dossier `data/`) et publie le site à chaque modification de `main` et chaque lundi.
2. Firebase : créer un projet « alentour », activer Firestore (europe-west1) et Authentication > Anonyme, ajouter une appli Web.
3. Coller le `firebaseConfig` dans `config.js`.
4. Firestore > Règles : coller le contenu de `firestore.rules` et publier.

Sans étape 2 à 4, la carte marche déjà ; seuls les avis sont désactivés.
