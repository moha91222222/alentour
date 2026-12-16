# Spec : « Alentour » — ce qu'il y a autour de moi à Paris (V1)

Status: validée (16/12), V1 construite

## Objectif
Ouvrir le site sur son téléphone n'importe où dans Paris et voir en quelques secondes les endroits utiles autour de soi, filtrés par type, avec la distance à pied et un bouton pour y aller.

## Fonctionnalités V1
1. **Carte de Paris** centrée sur ma position (GPS du téléphone). Si je refuse la localisation : je touche un point sur la carte ou je tape une adresse.
2. **Rayon réglable** : 250 m, 500 m (par défaut), 1 km, 2 km, affiché en cercle sur la carte.
3. **Filtres par catégorie** (puces à cocher, plusieurs à la fois) :
   - Manger : restaurants, fast-foods, boulangeries
   - Boire un verre : cafés, bars
   - Courses : supermarchés, épiceries
   - Santé : pharmacies, médecins, hôpitaux
   - Culture : musées, cinémas, théâtres, monuments
   - Nature : parcs et jardins
   - Pratique : toilettes publiques, fontaines à eau, distributeurs, stations Vélib, métro/RER
4. **Résultats** : marqueurs colorés par catégorie sur la carte + liste triée du plus proche au plus loin (nom, type, distance, minutes à pied).
5. **Fiche d'un lieu** : nom, adresse, horaires si connus, téléphone/site si connus, bouton « Y aller » qui ouvre l'itinéraire dans Google Maps ou Plans.
6. **Avis** : sur la fiche d'un lieu, je mets une note de 1 à 5 étoiles et un petit commentaire (300 caractères max) avec mon pseudo. Tout le monde voit les avis et la note moyenne, aussi dans la liste des résultats (« ★ 4,2 · 12 avis »). Un seul avis par personne et par lieu : je peux le modifier ou le supprimer.
7. **Favoris** : une étoile pour garder un lieu, mémorisé sur l'appareil.
8. Marche sur téléphone et ordi, en français.

## Données (gratuites, sans clé)
- **OpenStreetMap** via l'API Overpass : tous les lieux (restos, pharmacies, musées…).
- **Fond de carte** OpenStreetMap, bibliothèque Leaflet.
- **Recherche d'adresse** : API Adresse de l'État (api-adresse.data.gouv.fr).
- **Open Data Paris / Vélib** : stations Vélib (vélos dispo en temps réel), toilettes publiques, fontaines.

## Hébergement et base
Projet séparé de Papote : son propre dépôt GitHub (`alentour`, GitHub Pages) et son propre projet Firebase (Firestore + connexion anonyme) pour les avis.
Données : `lieux/{idOSM}` {nom, nb, total} et `lieux/{idOSM}/avis/{uid}` {note, texte, pseudo, t}.
Lieux en direct via l'instance Overpass private.coffee (overpass-api.de en secours). Si le trafic grandit : fichier de lieux pré-généré chaque semaine par une GitHub Action.

## Critères de réussite
- Dans Paris, j'ouvre le site, j'accepte la localisation, je coche « Santé » : les pharmacies à moins de 500 m apparaissent en moins de 5 s, la plus proche en haut.
- Changer le rayon ou les filtres met à jour la carte et la liste.
- « Y aller » ouvre l'itinéraire vers le bon endroit.
- Sans localisation, toucher la carte ou taper « Tour Eiffel » marche aussi.
- Je mets 4 étoiles et un commentaire sur une boulangerie : depuis un autre téléphone, on voit l'avis et la moyenne. Je ne peux pas mettre un 2e avis sur le même lieu, ni modifier celui d'un autre.

## Hors périmètre (V2 / V3 possibles)
- Filtre « ouvert maintenant » (lire les horaires OSM).
- Photos dans les avis, signaler un avis abusif, modération.
- Lien avec Papote : un salon de discussion par quartier ou par lieu.
- Autres villes que Paris, appli installable sur l'écran d'accueil.

## Limites
- Les infos viennent d'OpenStreetMap : très complètes à Paris, mais horaires parfois absents ou pas à jour.
- Les avis sont ceux des utilisateurs d'Alentour seulement (pas ceux de Google) : au début il y en aura peu.
- Connexion anonyme : une personne qui change de téléphone ou vide son navigateur peut remettre un avis.
