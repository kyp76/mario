# Opération Mica

Quatre jeux d’arcade pour quatre salles. Sacha traverse le royaume des Champignons-Cloches pour libérer Mica, retenu par la princesse Élyre. Les personnages et les décors ont été créés pour cette aventure.

## Jouer

Ouvrir `index.html` dans Chromium ou un navigateur de bureau récent. Tous les fichiers du dossier doivent rester ensemble. Le jeu fonctionne depuis le disque, sans téléchargement, Wi-Fi, serveur ni installation JavaScript. Le son est coupé au départ.

| Salle | Épreuve | But de l’équipe | Indice animateur |
| --- | --- | --- | --- |
| 1 | Circuit des comètes | Rejoindre la grille à pied, puis franchir l’arrivée en kart | Saute sur les plateformes pour prendre des pièces. Près du conduit turquoise, appuie sur ↓ pour ouvrir le passage secret. En piste, attrape les étoiles pour accélérer. Les bananes, les bombes et les carambolages ralentissent le kart. Espace déclenche le turbo. L (X sur Xbox, carré sur PlayStation) lance une carapace droit devant. Un concurrent touché ralentit brièvement. |
| 2 | Château des ombres | Trouver la clé et ouvrir la porte violette dans un labyrinthe en vue subjective | Au départ, suivre le mur gauche. Après la clé, la sortie est au coin supérieur droit du plan. Vise les ombres et appuie sur Espace pour les dissiper. Les murs arrêtent le faisceau. |
| 3 | Le bourg des lucioles | Rallumer la tour, faire une livraison à bord d’un véhicule, reproduire le signal du poste | Parler aux habitants avec Espace ou monter sur le toit-terrasse grâce à l’échelle. Les missions se font dans l’ordre choisi par le groupe. |
| 4 | Duel contre la princesse | Gagner deux manches pour libérer Mica | Maintenir ↓ quand « PARE ! » apparaît, relâcher après le ruban puis riposter à la lampe avec Espace. |

Clavier avec flèches et Espace, ou manette à disposition standard avec croix ou stick gauche, bouton principal A / Croix et Start pour la pause. Sur la manette, appuyer sur un bouton pour que le navigateur la détecte. En mode salle, le bouton principal lance et relance les parties. Un clavier ou une souris reste utile à l’animateur.

## Préparer les quatre postes

À la maison ou en salle, tester d’abord le parcours entier depuis le lanceur. Sur place, copier le dossier sur chaque Raspberry Pi et utiliser un poste par salle. Pour choisir le matériel, privilégier les Pi 4 ou 5 disponibles avec Raspberry Pi OS Desktop et Chromium. Chaque poste a besoin d’un écran et d’un clavier ou d’une manette. [Guide officiel du mode kiosque Raspberry Pi](https://www.raspberrypi.com/tutorials/how-to-use-a-raspberry-pi-in-kiosk-mode/)

Dans un terminal ouvert depuis le dossier copié sur chaque Pi, exécuter la commande correspondant à la salle.

```bash
bash kiosque.sh 1
bash kiosque.sh 2
bash kiosque.sh 3
bash kiosque.sh 4
```

Utiliser une seule de ces lignes par poste. `Alt+F4` ferme normalement la fenêtre kiosque depuis le bureau Raspberry Pi. Si le script est indisponible, ouvrir le fichier local dans Chromium et ajouter `?salle=1`, `?salle=2`, `?salle=3` ou `?salle=4` après `index.html`, puis activer le plein écran. Les postes fonctionnent indépendamment et n’ont aucun état à synchroniser.

Avant l’événement, essayer sur chaque poste le plein écran, la manette réelle, l’entrée et la sortie d’une partie, la reprise après une pause et le lancement Wi-Fi coupé. Faire au moins une répétition chronométrée sur le matériel prévu.

## Animer une séance de 70 minutes

Le déroulé suppose un groupe qui suit Sacha dans l’ordre des salles. Pour plusieurs groupes qui démarrent en parallèle, présenter les trois premières salles comme des pistes à rassembler dans l’ordre disponible, puis réserver l’arène pour la conclusion de chaque équipe. Ce scénario exige des créneaux décalés ou un poste final supplémentaire si les équipes doivent toutes terminer ensemble.

| Minute | Action |
| --- | --- |
| 00–08 | Raconter la disparition de Mica, expliquer les commandes et désigner un premier pilote. |
| 08–20 | Salle 1. Faire passer la manette après une course ou après 2 à 3 minutes. |
| 20–23 | Transmission de l’indice et déplacement. |
| 23–35 | Salle 2. Confier le plan et les directions aux enfants qui observent. |
| 35–38 | Transmission de l’indice et déplacement. |
| 38–50 | Salle 3. Faire tourner les rôles entre les missions. |
| 50–53 | Transmission du laissez-passer et déplacement. |
| 53–65 | Salle 4. Changer de pilote entre les essais. |
| 65–70 | Conclure avec le retour de Mica et faire raconter à chaque enfant un moment de l’aventure. |

Le chrono de 12 minutes commence à la première partie de chaque salle. Il sert de repère et la partie reste jouable à zéro. Pour une séance de 60 minutes, viser 10 minutes par salle et resserrer les transitions. Pour aller jusqu’à 90 minutes, garder du temps pour des tentatives et des changements de pilote supplémentaires.

Chaque salle dispose d’un bouton **Animateur** pour activer le **mode découverte**, recommencer, relancer le chrono ou valider l’épreuve. Le mode découverte s’applique au prochain lancement ou redémarrage. Pour débloquer un groupe, donner l’indice à l’oral, le laisser essayer une fois, puis utiliser **Valider la salle** si le créneau se termine. Sur un poste dédié, **Équipe suivante** réinitialise la salle et le chrono. Le mode découverte reste disponible pour la prochaine équipe jusqu’à ce que l’animateur le décoche.

Les indices de victoire affichés à l’écran servent de transition. L’animateur peut les faire lire à voix haute avant le déplacement.
