# SILEX — La dernière extraction

Un jeu de tir et d’extraction original, entièrement en 3D à la première personne, jouable directement dans le navigateur. Traverse un avant-poste de recherche abandonné dans les glaces, récupère les quatre noyaux de données, échappe aux drones de sécurité et atteins la zone d’évacuation avant le blizzard.

**Jouer : https://titg1.github.io/vie-au-hasard/**

## Une expédition, plusieurs façons de jouer

- **Solo** : une mission complète avec les mêmes objectifs, des munitions limitées et des drones autonomes.
- **Coopération en ligne** : crée un salon et partage son code ou son lien. Jusqu’à quatre joueurs peuvent fouiller, se couvrir et s’extraire ensemble.
- **Déplacements** : WASD ou ZQSD, souris pour regarder, Maj pour sprinter, clic pour tirer, R pour recharger, E pour récupérer un noyau ou évacuer.
- **Mobile** : joystick tactile, rotation par glissement, boutons de tir, sprint et interaction.

Les éléments 3D, l’avant-poste, l’éclairage, les effets de blizzard et les personnages sont construits dans le navigateur. La connexion entre coéquipiers est directe, via PeerJS ; l’hôte garde son onglet ouvert pendant la partie. Les dépendances Three.js et PeerJS sont chargées depuis des CDN publics ; le multijoueur nécessite une connexion Internet.

Le site ne nécessite ni installation ni compte. GitHub Pages publie automatiquement les fichiers statiques depuis la branche `titg1-jeu-navigateur`.
