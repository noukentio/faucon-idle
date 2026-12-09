# Faucon Idle

Petit idle game de chasse au faucon, en HTML / CSS / JS sans aucune dépendance.
Ouvrir `jeu.html` dans un navigateur suffit (ou le servir via GitHub Pages).

## Structure — un fichier = un rôle

| Fichier | Rôle |
|---|---|
| `jeu.html` | Squelette : structure de la page + chargement des modules, dans l'ordre |
| `style.css` | Toute la mise en forme (thème sombre, responsive) |
| `js/config.js` | Constantes de réglage : équilibrage, clé de sauvegarde |
| `js/data.js` | Données : zones, quêtes, passifs, réserve du marchand, objectif long terme |
| `js/state.js` | État mutable : run en cours + progression permanente |
| `js/save.js` | Sauvegarde `localStorage`, export / import |
| `js/calculations.js` | Durées, prix, XP, coûts, limites — que des nombres, aucun affichage |
| `js/actions.js` | Boutons : chasser, cuisiner, vendre, manger, fabriquer, voyager, automatismes |
| `js/merchant.js` | Marchand roguelite : stock aléatoire par run |
| `js/lifecycle.js` | Quêtes réclamées, déblocages, mort, réincarnation, fin de run |
| `js/game.js` | Boucle de jeu (`tick`, 1/s) + affichage (`render`, redessine les panneaux) |
| `js/main.js` | Point d'entrée : chargement de la sauvegarde, premier affichage, boucle |

Les scripts sont des scripts classiques chargés dans l'ordre : ils partagent
les mêmes variables globales (`config` → `données` → `état` → `logique` →
`affichage`). Aucun outil de build n'est nécessaire.

## Modifier le jeu

- **Équilibrage** (prix, durées, XP, PV) → `js/config.js` uniquement.
- **Ajouter une zone** → tableau `zones` dans `js/data.js`.
- **Ajouter une quête** → `createQuests()` dans `js/data.js`.
- **Ajouter un passif** → `PASSIVE_DEFS` dans `js/data.js`.
- **Ajouter un objet du marchand** → `MERCHANT_POOL` dans `js/data.js`.
- **Ajouter une étape à l'objectif long terme** → `getLongTermMilestones()` dans `js/data.js`.
- **Changer l'affichage d'un panneau** → `render()` dans `js/game.js` (il ne
  doit jamais modifier l'état du jeu, seulement le lire).
- **Changer une règle du jeu** → `js/calculations.js` (nombres) ou
  `js/actions.js` / `js/lifecycle.js` (comportement).

## Sauvegarde — ne pas casser les parties existantes

- Ne jamais renommer `SAVE_KEY` dans `js/config.js` : les sauvegardes
  existantes sont stockées sous ce nom dans `localStorage`.
- À chaque nouvelle donnée : ajouter `?? <valeur par défaut>` dans
  `applySave()` (`js/save.js`), l'ajouter à `getSaveData()`, puis incrémenter
  `version` dans `getSaveData()`.
- Une modification ne doit jamais toucher qu'un seul module : si un changement
  déborde sur plusieurs fichiers, c'est le signe qu'une responsabilité est mal
  placée.

## Principe du jeu

Chasser la proie de chaque zone, la cuisiner, la vendre, fabriquer des
outils et progresser de zone en zone (Forêt → Cratère volcanique). Chaque
zone a sa propre proie, de plus en plus dangereuse : Faucon, Loup, Serpent,
Ours, Dragon — une proie plus dangereuse rapporte plus d'or à la vente.
La progression entre zones est à sens unique : une fois une zone quittée, on
ne peut plus y retourner chasser — ses proies, déjà dans l'inventaire, restent
vendables, mangeables et utilisables en artisanat.

## Difficulté (v37 — lot validé après calibration)
Le départ est volontairement dur : les PV fondent vite (perte passive toutes
les 8 s, −4 PV par chasse en Forêt) et manger ne compense plus la chasse
(repas plafonné à 10 PV). Le drain passif monte avec la durée de la run
(+1 PV toutes les 90 s) : aucune run ne peut durer indéfiniment, même en
mangeant régulièrement. Une première run dure environ 2 minutes, puis la mort
rapporte des instincts (+PV max, +vitesse, +or, +XP, +charbon de départ) qui
rendent la run suivante plus solide. Les zones exigent beaucoup d'instincts
cumulés (30 / 70 / 130 / 200) : il faut plusieurs morts pour avancer
(Collines en 3-4 morts, Marais en 5-7), et mourir plus loin rapporte plus de
PV max. Les passifs (Peau dure, Survivant), les rations du marchand et les
améliorations d'outils sont les leviers pour tenir plus longtemps.
Point de vigilance mesuré : vers les runs 6 à 8, les parties s'allongent de
nouveau une fois les instincts accumulés — si le jeu réel le confirme, le pas
suivant est de resserrer le drain à un palier toutes les 60 s. Mourir ou finir la
run rapporte des instincts permanents ; l'objectif à long terme est de devenir
la Légende du Faucon.
