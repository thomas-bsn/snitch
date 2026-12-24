# Version mobile (#284)

Une seule application : mêmes adresses, composants, données et droits que sur ordinateur. Sous la largeur `md` et sur un téléphone couché, la navigation et la mise en page changent. Tablette et ordinateur restent comme avant. Ni PWA, ni application native, ni dépendance, ni changement d'API.

Direction retenue : variante A, « Cinq onglets » (prototype jetable de la branche des chantiers, référence visuelle seulement).

## Navigation

- **Barre d'onglets** en bas : Clips, Recherche, Personnes, File, Plus. La File est réservée aux Administrateurs : un membre a quatre onglets. Le nombre de voix à trancher reste sur Personnes.
- **Plus** (`/more`) mène à Importer, Notifications, Administration (Administrateurs) et Paramètres du compte ; il porte aussi le thème, la langue et la déconnexion, que le menu du profil donne sur ordinateur.
- **En-tête compact** : retour sur les écrans intérieurs, titre de l'écran, cloche. Il reste en haut pendant le défilement.
- **Chaque onglet garde sa place** : adresse (dossier, filtres, page), provenance et défilement. Toucher un autre onglet y revient ; toucher l'onglet courant ramène à sa racine, et en haut de l'écran s'il y est déjà.
- **Retour** suit la pile de l'onglet, sinon l'écran parent (un lien ouvert directement a donc toujours un retour). Changer un filtre ne crée pas d'étape de retour, « Vidéo suivante » non plus. Quand l'écran visé est dans l'historique du navigateur, le bouton y recule : le bouton natif et celui de l'en-tête disent la même chose.
- Une fiche de clip appartient à l'onglet d'où elle est ouverte (Clips, Recherche, Personnes, File ou Plus).
- **Recherche et Bibliothèque ne partagent rien** (#272) : chaque onglet a sa propre adresse, aucun filtre ne passe de l'une à l'autre.
- La recherche a son écran : champ, historique du compte (ADR 0069) affiché dès l'ouverture, puis résultats.
- `/admin` est la liste des écrans ; chaque écran a un retour vers elle. Le sélecteur replié reste celui des tablettes.
- Les places sont gardées en mémoire : recharger la page repart de l'adresse affichée, et une déconnexion les oublie.

## Connexion perdue

- Au premier chargement seulement, un écran entier dit que Snitch est injoignable.
- Ensuite, à toutes les tailles, les écrans restent en place avec ce qui est en cours d'écriture, la vidéo et les places des onglets. Un avis reste visible avec « Réessayer » ; Snitch réessaie aussi toutes les 10 secondes et dès que le navigateur annonce le retour du réseau.
- Un enregistrement qui échoue le dit à côté du formulaire et garde le texte ; rien n'est mis en attente ni renvoyé tout seul. Il n'y a pas de mode hors ligne.
- Au retour, la session est relue : si elle a expiré, l'écran de connexion s'ouvre et le brouillon est perdu. Les écrans dont le chargement avait échoué se rechargent. Exceptions, à rouvrir à la main : l'arborescence de la Bibliothèque sur ordinateur, l'historique de recherche et l'assistant de configuration.

## Règles de mise en page

| Sujet | Règle |
| --- | --- |
| Téléphone | Largeur inférieure à 768 px, ou écran tactile de moins de 480 px de haut (téléphone couché). Défini une fois en CSS (`md`, `max-md`) et une fois en TypeScript (`usePhone`). |
| Zones sûres | `viewport-fit=cover` ; l'en-tête, la barre, le contenu, les fenêtres et les écrans sans coque ajoutent `env(safe-area-inset-*)`. |
| Hauteurs | `dvh`, jamais `vh`. Une fenêtre ne dépasse pas l'écran et défile à l'intérieur. |
| Champs | Texte de 16 px au moins, sinon iOS agrandit la page. |
| Cibles | 44 px de haut au moins, zone sensible comprise. Exception : un lien dans une phrase garde la hauteur de sa ligne. |
| Texte agrandi à 200 % | Pas de défilement horizontal de la page ; les libellés reviennent à la ligne. |
| Mouvement | Rien ne bouge avec `prefers-reduced-motion: reduce`. |
| Tableaux | Une liste sur téléphone. Exception : les mesures comparées colonne à colonne, dans une zone qui défile seule. |

## Matrice d'audit

Relevés sur des instances synthétiques. Débordement mesuré à 320, 375, 390, 430 px et en paysage (844 × 390) sur chaque adresse ; captures relues à 375 px, et à 320, 768 px et en paysage pour les écrans principaux. « Partout » : toutes les largeurs de téléphone.

| Écran | Adresse | Largeurs | Problème | Correction | État |
| --- | --- | --- | --- | --- | --- |
| Coque et navigation | toutes | Partout, paysage | Barre du bas à quatre entrées sans Recherche ni compte, repère sur le libellé, position perdue au retour ; couché, la barre latérale écrasait le contenu | Cinq onglets qui gardent leur place, en-tête compact avec retour, zones sûres ; un téléphone couché garde cette coque | Corrigé |
| Bannière « Finir la configuration » | écrans racines | 320 à 430 | Texte comprimé à côté du bouton | Bouton sous le texte, sur toute la largeur ; masquée sur les écrans intérieurs | Corrigé |
| Bibliothèque, liste | `/library` | Partout | Tableau de 640 à 832 px à faire glisser, arborescence au-dessus | Liste : miniature, nom, durée, date, état, menu de 44 px ; ni tableau ni arborescence. Le propriétaire et la taille ne sont pas sur la ligne : ils se lisent dans Propriétés | Corrigé |
| Bibliothèque, dossier et icônes | `/library?folder=…`, `?view=icons` | Partout | Fil d'Ariane et bouton parent en double avec le retour | Nom du dossier et retour dans l'en-tête | Corrigé |
| Bibliothèque, filtres et menus | `/library` | Partout | Champs de 14 px, agrandis par iOS | Champs de 16 px, deux colonnes | Corrigé |
| Recherche | `/search` | Partout | Pas d'écran propre, historique caché tant que le champ n'a pas le focus | Écran à part, historique dès l'ouverture, filtres repliés avant les résultats | Corrigé |
| Résultats de recherche | `/search?q=…` | Partout | Liens du titre et du moment trop petits | Cibles de 44 px, passage à 16 px | Corrigé |
| Clip, lecteur | `/clips/:id` | Partout | La vidéo sortait de l'écran pendant la lecture du texte ; plein écran forcé sur iPhone | Vidéo collée en haut, `playsinline`, volume laissé au téléphone (le niveau réglé sur ordinateur ne s'y applique pas) | Corrigé |
| Clip, transcription et corrections | `/clips/:id` | Partout | Zone de 70vh qui défile dans la page, moments de 48 × 32, texte de 14 px | Défilement de la page ; le texte suit la lecture tant que la ligne lue est à l'écran, s'arrête quand on défile ailleurs et reprend avec « Suivre la lecture » ; 44 px, 16 px | Corrigé |
| Clip couché | `/clips/:id` | Paysage | Titre réduit à une lettre par ligne | Vidéo à gauche, texte à droite | Corrigé |
| Clip, titre | `/clips/:id` | 768 | Titre réduit à une lettre par ligne à côté des boutons | Les boutons passent dessous | Corrigé |
| Clip, voix | `/clips/:id` | Partout | Pistes de 24 px | Pistes de 44 px | Corrigé |
| Clip, analyse, relance, métadonnées | fenêtres de `/clips/:id` | Partout | Fenêtre sous l'encoche, lien de 32 px | Zones sûres, défilement interne, 44 px | Corrigé |
| Clip, choix de la piste audio | panneau d'analyse de `/clips/:id` | Partout | Case de 13 px devant le nom de la piste | Le nom est une cible de 44 px | Corrigé |
| Personnes, annuaire | `/people` | Partout | Une carte haute par Personne | Une ligne par Personne | Corrigé |
| Personne, fiche | `/people/:id` | Partout | Liens et badges de 20 px, retour en double | Cibles de 44 px, retour dans l'en-tête | Corrigé |
| À traiter | `/people/verification` | Partout | Aucun défaut bloquant | Titre en double retiré | Corrigé |
| Traiter un clip | `/people/verification?clip=…` | Partout, 768 | En-tête où les textes se chevauchaient, pistes de 24 px, indices de clavier | Titre sur sa ligne, pistes de 44 px, indices masqués, réponses sous le nom proposé | Corrigé |
| Voix inconnues, doublons | `/people/groups` | Partout | Aucun défaut bloquant | Titre en double retiré | Corrigé |
| Notifications | `/notifications`, cloche | Partout | Boutons de 36 px | 44 px | Corrigé |
| Importer | `/import` | Partout | « Depuis mon ordinateur » et « Glissez » sans objet, cases de 20 px | « Depuis ce téléphone », « Choisir des vidéos », cases dans une cible de 44 px | Corrigé |
| File de tâches | `/queue` | Partout | Cause et dernière activité cachées : il fallait ouvrir chaque clip | Les deux sur la ligne ; les sections défilent dans leur barre | Corrigé |
| Administration, menu | `/admin` | Partout | Sélecteur replié au-dessus de chaque écran | Liste des écrans, puis un écran avec retour | Corrigé |
| Workers, mises à jour | `/admin/workers…`, `/admin/worker-updates` | Partout | Titre en double, listes déroulantes de 14 px | Titre dans l'en-tête, 16 px | Corrigé |
| Analyse : Transcription, Vocabulaire, Voix, Benchmark, Résultats, Recherche sémantique | `/admin/transcription…`, `/admin/voice`, `/admin/benchmark…`, `/admin/semantic` | Partout | Listes déroulantes de 14 px, champ « Dépôt » écrasé par son bouton, faits qui débordaient à 200 % | 16 px, bouton sous le champ, valeur sous son nom quand la place manque | Corrigé |
| Benchmark avec mesures, calibration | `/admin/benchmark/results`, `/admin/voice` | Partout | Tableaux de mesures plus larges que l'écran | Défilent seuls (voir [refonte-admin](refonte-admin.md)), la page ne bouge pas | Accepté |
| Dossiers, dates, exports, Discord | `/admin/folders`, `/admin/metadata`, `/admin/exports`, `/admin/notifications` | Partout | Chemin et cases trop petits, champ qui débordait à 200 % | 44 px, champs à la largeur de l'écran | Corrigé |
| Membres, inscriptions, liens | `/admin/users…` | Partout | Aucun défaut bloquant | Titre en double retiré | Corrigé |
| Compte et ma voix | `/account`, `/account/voice` | Partout | L'onglet courant n'était pas marqué (à toutes les tailles), photo qui débordait à 200 % | Onglet marqué, retour à la ligne | Corrigé |
| Connexion, inscription | `/login`, `/register` | Partout | Langue de 36 px, rien sous l'encoche | 44 px, zones sûres | Corrigé |
| Assistant de configuration | `/setup` | Partout, paysage | Zones sûres absentes, listes déroulantes de 14 px | Zones sûres, 16 px | Corrigé |
| Chargement, vide, erreur, reconnexion | tous | Partout | Message d'adresse : fermeture de 24 px | 44 px ; connexion perdue : voir plus haut | Corrigé |
| Tablette | tous | 768 | Volume sur deux lignes, titres écrasés (clip, traitement) | Corrigés ; le reste est celui de l'ordinateur | Corrigé |

## Performance

- Miniatures chargées à l'approche de l'écran (`loading="lazy"`) ; la Bibliothèque en liste, les Personnes et la file ne dessinent que les lignes visibles (`content-visibility`).
- Sans `content-visibility` : la vue en icônes et les résultats de recherche, paginés par le serveur ; la transcription, dessinée en entier, parce que des hauteurs estimées fausseraient le suivi de la lecture. Une très longue transcription n'a pas été mesurée.
- Aucun flux d'événements de plus : la cloche, l'écran Notifications et les repères de l'administration partagent toujours le même.
- Sur téléphone, l'arborescence des dossiers et le tableau ne sont pas montés : leurs requêtes ne partent pas.

## Vérifications

- `web/e2e/mobile-navigation.spec.ts` : onglets, places gardées, retour, recherche, coupure et reconnexion, déconnexion, onglets du Super-administrateur et d'un membre.
- `web/e2e/mobile-screens.spec.ts` : chaque adresse à 320, 375, 390, 430 px et en paysage, texte à 200 %, texte plus large (polices d'un autre système), cibles, champs, mouvement réduit, axe clair et sombre, fiche de clip. Les adresses sont parcourues en Super-administrateur, avec des Workers, des benchmarks et une inscription synthétiques ; les écrans d'administration le sont aussi par un Administrateur simple (320 px, débordement et cibles). Un membre n'est vérifié que pour ses onglets, ses entrées de « Plus » et le refus de la file.
- Les fenêtres et les menus ne sont pas tous parcourus : un menu de ligne, les Propriétés et l'édition des métadonnées le sont ici.
- `web/e2e/shell-auth.spec.ts` : la coupure sur ordinateur et la session expirée.
- Les deux tournent dans Chromium (émulation Android) puis dans WebKit (émulation iPhone). La CI installe WebKit (`.github/workflows/verify.yml`) ; sur un poste sans lui, les parcours iPhone sont sautés avec un avertissement.
- Reste à faire par une personne : iPhone et téléphone Android réels (clavier virtuel, encoche, zoom de texte du système, lecteur d'écran).
