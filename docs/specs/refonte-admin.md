# Refonte de l'administration (#281)

Refonte d'interface seulement : adresses, rôles, appels d'API, direct et masquage des secrets ne changent pas. Direction retenue : un menu latéral groupé, un écran à la fois, le même gabarit partout. La File de tâches (`/queue`) relève du ticket #280 ; `/admin/queue` y redirige toujours.

## Lots

1. Navigation, gabarit commun et groupe Machines.
2. Groupe Analyse.
3. Groupes Bibliothèque et Accès et sorties.

## Matrice des écrans montés

Source : les routes de `web/src/app/App.tsx`. Toute l'administration demande le rôle Administrateur ou Super-administrateur ; la colonne Rôles ne note que ce qui est réservé au Super-administrateur (SA) dans l'écran. États : C chargement, V vide, E erreur.

| Groupe | Écran | Adresse | Rôles | États présents | Problèmes relevés | Lot | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Machines | Workers, liste | `/admin/workers` | — | C, V, E avec nouvel essai | Tableau à défilement horizontal sur téléphone ; rien ne disait quelle machine regarder ni pourquoi | 1 | Refait |
| Machines | Workers, fiche | `/admin/workers/:id` | — | C, introuvable, E avec nouvel essai, révoqué, hors ligne, ne réclame plus, installation en échec | Onze cartes de même poids ; diagnostic sous l'installation | 1 | Refait |
| Machines | Workers, ajout et installation | `/admin/workers/new` | — | C, E avec nouvel essai, HTTP non chiffré, commande affichée une fois | Avertissement HTTP au milieu du formulaire, loin de son choix | 1 | Refait |
| Machines | Mises à jour | `/admin/worker-updates` | — | C, V, E avec nouvel essai, registre injoignable, catalogue absent | Aucun titre d'écran ; états sans symbole ; tableau à défilement horizontal | 1 | Refait |
| Analyse | Transcription | `/admin/transcription` | — | C, E | Titre différent du menu ; formulaire long sans hiérarchie ; tableau des Workers à neuf colonnes ; pas de nouvel essai | 2 | Refait |
| Analyse | Vocabulaire | `/admin/transcription/vocabulary` | — | C, V, E | Formulaire d'ajout avant la liste ; version technique en tête ; pas de nouvel essai | 2 | Refait |
| Analyse | Voix | `/admin/voice` | Modification : SA | C, V, E | Titre « Modèles vocaux » ; feuille de style à part (`voice-workspace.css`) ; tableau à défilement horizontal | 2 | Refait |
| Analyse | Benchmark | `/admin/benchmark` | — | C, V, E | Aucun titre d'écran, première section au même niveau | 2 | Refait |
| Analyse | Résultats du benchmark | `/admin/benchmark/results` (et `?run=`) | — | C, V, E, benchmark en échec | Aucun titre d'écran dans la liste | 2 | Refait |
| Analyse | Recherche sémantique | `/admin/semantic` | — | C, E, non validé, test expiré | État écrit en texte simple, sans symbole ; pas de nouvel essai | 2 | Refait |
| Bibliothèque | Dossiers et Racine | `/admin/folders` | — | C, V, E | Trois sujets de même poids ; titre différent du menu ; largeurs de cartes différentes | 3 | Refait |
| Bibliothèque | Dates et fuseau | `/admin/metadata` | — | E après une action | Pas de chargement ni d'erreur de lecture ; erreurs annoncées comme une réussite ; confirmation native du navigateur ; titre différent du menu | 3 | Refait |
| Accès et sorties | Membres | `/admin/users` | Selon le membre visé | C, E | Tableau à défilement horizontal ; pas de nouvel essai | 3 | Refait |
| Accès et sorties | Inscriptions | `/admin/users/signups` | Réglages Discord et bot : SA | C, V, E | Quatre sujets sur un écran ; boutons à deux lignes qui débordent sur fenêtre étroite | 3 | Refait |
| Accès et sorties | Liens compte et personne | `/admin/users/person-links` | — | C, V, E | Titre différent du menu ; pas de nouvel essai | 3 | Refait |
| Accès et sorties | Notifications Discord | `/admin/notifications` | Webhook : SA | C, V, E | Titre « Webhook Discord » ; pas de nouvel essai | 3 | Refait |
| Accès et sorties | Exports | `/admin/exports` | Clé maître : SA | E | Deux sujets sans rapport de sensibilité visible | 3 | Refait |

L'écran Voix montre toujours ce qui demande une action et la production, puis un onglet par sujet (`?view=`) : Workers, Catalogue, Engines, Identification et seuils, Accès Hugging Face, Historique.

## Navigation

- `web/src/app/admin/screens.ts` est la seule liste du menu. Un écran monté dans `App.tsx` y figure, dans un groupe, sous un libellé court.
- L'écran courant est l'adresse la plus proche : la fiche d'un Worker appartient à Workers.
- Sous la largeur `lg`, le même menu se replie sous un bouton qui nomme l'écran courant. Échap le ferme et rend le focus au bouton. Sur téléphone, `/admin` est la liste des écrans et chaque écran a un retour vers elle (voir [version-mobile](version-mobile.md)).
- Le repère « À regarder » vient des notifications actives déjà chargées en direct pour la cloche, et marque l'écran où elles mènent. Il n'ajoute aucune requête. Aucun repère ne veut pas dire que tout va bien : un état que Snitch ne connaît pas à cet endroit ne s'affiche pas.

## Gabarit

Les pièces sont dans `web/src/app/admin/AdminPage.tsx` et s'appuient sur `web/src/app/components`.

| Pièce | Règle |
| --- | --- |
| `AdminPage` | Un titre, une phrase qui dit à quoi sert l'écran, au plus une action principale. Un écran de détail donne le lien de retour et l'état à côté du nom. |
| `DiagnosticNotice` | Juste sous le titre : ce qui demande une action et laquelle. Ambre pour un point à regarder, rouge pour un échec. Rien quand tout va bien. |
| `AdminSection` | Une partie titrée, séparée par une ligne, sans carte. |
| `SettingRow`, `ToggleRow` | Un réglage par ligne : nom et aide à gauche, contrôle à droite, dessous sur téléphone. |
| `ItemList`, `ItemRow` | Une chose par ligne : nom, faits, état, action. Remplace les tableaux qui défilent sur téléphone. Exception : les mesures que l'on compare colonne à colonne (résultats de benchmark, calibration) restent des tableaux, dans une zone qui défile seule et s'atteint au clavier. |
| `Facts`, `Fact` | Des valeurs que l'on ne modifie pas. |
| `AdvancedSettings` | Replié, en fin d'écran ou de section, pour ce que presque personne ne change. Jamais pour un avertissement. |
| `Loaded`, `EmptyState` | Chargement annoncé, erreur avec un nouvel essai (une relecture en échec garde les dernières données et le dit), vide qui dit pourquoi et quoi faire. |

- Titres : `h1` Administration, `h2` écran, `h3` section.
- Un état est toujours un symbole et un texte (`StatusPill`), jamais une couleur seule. Le ton `warn` signale un état à regarder, `bad` un échec.
- Cibles de 44 px sur téléphone, aucun défilement horizontal de la page à 320 px.
- Une action destructive reste dans sa section, en fin d'écran, avec sa confirmation.
