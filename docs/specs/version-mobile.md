# Version mobile (#284)

Une seule application : mêmes adresses, composants, données et droits que sur ordinateur. Sous la largeur `md` et sur un téléphone couché, la navigation et la mise en page changent. Tablette et ordinateur restent comme avant. Ni PWA, ni application native, ni dépendance, ni changement d'API.

Direction retenue : variante A, « Cinq onglets » (prototype jetable de la branche des chantiers, référence visuelle seulement).

## Navigation

- **Barre d'onglets** en bas : Clips, Recherche, Personnes, File, Plus. La File est réservée aux Administrateurs : un membre a quatre onglets. Le nombre de voix à trancher reste sur Personnes.
- **Plus** (`/more`) mène à Importer, Notifications, Administration (Administrateurs) et Paramètres du compte ; il porte aussi le thème, la langue et la déconnexion, que le menu du profil donne sur ordinateur.
- **En-tête compact** : retour sur les écrans intérieurs, titre de l'écran, cloche. Il reste en haut pendant le défilement.
- **Chaque onglet garde sa place** : adresse (dossier, filtres, page), provenance et défilement. Toucher un autre onglet y revient ; toucher l'onglet courant ramène à sa racine.
- **Retour** suit la pile de l'onglet, sinon l'écran parent (un lien ouvert directement a donc toujours un retour). Changer un filtre ne crée pas d'étape de retour. Quand l'écran visé est dans l'historique du navigateur, le bouton y recule : le bouton natif et celui de l'en-tête disent la même chose.
- Une fiche de clip appartient à l'onglet d'où elle est ouverte (Clips, Recherche, Personnes, File ou Plus).
- **Recherche et Bibliothèque ne partagent rien** (#272) : chaque onglet a sa propre adresse, aucun filtre ne passe de l'une à l'autre.
- La recherche a son écran : champ, historique du compte (ADR 0069) affiché dès l'ouverture, puis résultats.
- `/admin` est la liste des écrans ; chaque écran a un retour vers elle. Le sélecteur replié reste celui des tablettes.
- Les places sont gardées en mémoire : recharger la page repart de l'adresse affichée, et une déconnexion les oublie.

## Règles de mise en page

| Sujet | Règle |
| --- | --- |
| Téléphone | Largeur inférieure à 768 px, ou écran tactile de moins de 480 px de haut (téléphone couché). Défini une fois en CSS (`md`, `max-md`) et une fois en TypeScript (`usePhone`). |
| Zones sûres | `viewport-fit=cover` ; l'en-tête, la barre, le contenu, les fenêtres et les écrans sans coque ajoutent `env(safe-area-inset-*)`. |
| Hauteurs | `dvh`, jamais `vh`. Une fenêtre ne dépasse pas l'écran et défile à l'intérieur. |
| Champs | Texte de 16 px au moins, sinon iOS agrandit la page. |
| Cibles | 44 px au moins. |
| Texte agrandi à 200 % | Pas de défilement horizontal de la page ; les libellés reviennent à la ligne. |
| Mouvement | Rien ne bouge avec `prefers-reduced-motion: reduce`. |
| Tableaux | Une liste sur téléphone ; jamais un tableau à faire glisser. |

## Matrice d'audit

Mesures faites sur une instance synthétique, à 320, 375, 390, 430 et 768 px et en paysage (844 × 390), thèmes clair et sombre. « Partout » : toutes les largeurs de téléphone.

@@TABLE@@

## Performance

- Miniatures chargées à l'approche de l'écran (`loading="lazy"`) ; les longues listes ne dessinent que les lignes visibles (`content-visibility`) et restent paginées par le serveur.
- Aucun flux d'événements de plus : la cloche, l'écran Notifications et les repères de l'administration partagent toujours le même.
- Sur téléphone, l'arborescence des dossiers et le tableau ne sont pas montés : leurs requêtes ne partent pas.

## Vérifications

- `web/e2e/mobile-navigation.spec.ts` : onglets, places gardées, retour, recherche, Administrateur et membre.
- `web/e2e/mobile-screens.spec.ts` : chaque adresse à 320, 375, 390, 430 px et en paysage, texte à 200 %, cibles, champs, axe clair et sombre, fiche de clip.
- Les deux tournent dans Chromium (émulation Android) puis dans WebKit (émulation iPhone) quand il est installé.
- Reste à faire par une personne : iPhone et téléphone Android réels (clavier virtuel, encoche, zoom de texte du système, lecteur d'écran).
