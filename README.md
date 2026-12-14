# Vie au hasard

Un jeu de simulation de vie gratuit, en français et jouable dans un navigateur. À travers 12 chapitres pleins de choix improbables, fais évoluer cinq facettes de ta vie : la joie, l'énergie, le savoir, la fortune et les liens.

## Jouer

Le jeu est publié sur [GitHub Pages](https://titg1.github.io/vie-au-hasard/). Aucun compte ni installation n'est nécessaire.

- **Solo** : lance une partie immédiatement. La progression et les jauges sont conservées dans le navigateur pendant la partie.
- **Entre amis** : crée un salon, partage son code ou son lien, puis lancez vos vies. Jusqu'à six personnes peuvent comparer leur score final.

Le multijoueur utilise PeerJS pour établir une connexion directe entre les navigateurs. L'hôte doit garder l'onglet ouvert jusqu'à la fin de la partie. Les salons ne sont pas persistants et aucune progression n'est envoyée à un serveur de jeu.

## Développement

Le jeu est un site statique sans compilation ni dépendances à installer. Ouvre `index.html` dans un navigateur ou sers le dépôt avec un serveur HTTP local. Le script PeerJS est chargé depuis un CDN et n'est nécessaire qu'au multijoueur ; le mode solo ne dépend pas de ce service.

Le workflow `.github/workflows/pages.yml` publie le site sur GitHub Pages après une mise à jour de `main` ou de la branche de travail actuelle, et peut aussi être lancé manuellement depuis l'onglet Actions.
