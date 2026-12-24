# 0069 — Historique de recherche conservé par compte sur le serveur

Date : 2026-12-24. Statut : proposé, à relire par l'utilisateur. Ticket #278. S'appuie sur les comptes et sessions (ADR 0005).

## Contexte

Le champ de recherche de paroles doit proposer les cinq dernières recherches, à relancer ou à retirer. Ces termes sont privés : ils disent ce qu'une personne cherche dans la parole des autres. Un même navigateur peut servir à plusieurs comptes, et un même compte à plusieurs appareils.

## Décision

- **Une table PostgreSQL `search_history`, une ligne par recherche et par compte.** L'API (`/api/account/searches`) lit le compte dans la session ; aucune route n'accepte ni ne donne celui d'un autre, même à un Administrateur. Retirer une recherche d'un autre compte ne change rien et répond comme pour une recherche absente.
- **Seule une recherche soumise compte** : l'interface l'enregistre à l'envoi du champ ou à la réutilisation d'une entrée, pas `GET /api/search`. Pagination, filtres, rechargement et retour arrière n'ajoutent donc rien.
- **Cinq recherches distinctes, garanties par le serveur.** Le texte est débarrassé de ses espaces de bord et limité à 200 caractères ; un index unique sur `(compte, texte en minuscules)` évite les doublons. Une recherche reprise remonte en tête avec sa dernière graphie et garde son identifiant. L'enregistrement verrouille la ligne du compte, puis efface au-delà de cinq.
- **Les termes disparaissent avec le compte.** Un compte retiré garde sa ligne dans `users` : ses recherches sont effacées dans la même transaction, en plus de la cascade sur la clé étrangère. Le même verrou empêche une recherche tardive de revenir après la fermeture.
- **Aucun terme dans le journal applicatif** : le texte voyage dans le corps de la requête et les erreurs sont journalisées sans lui.
- **L'interface oublie la liste dès qu'elle se ferme** et la relit à chaque ouverture : un changement de compte dans un autre onglet ne montre jamais les termes du précédent. Une panne de l'historique ne bloque pas la recherche et ne déclare pas le serveur injoignable.

## Alternatives écartées

- **`localStorage`** : les termes resteraient lisibles dans un navigateur partagé après la déconnexion et ne suivraient pas le compte sur un autre appareil.
- **`localStorage` avec une clé par compte** : même lecture possible sur la machine, sans effacement à la fermeture du compte.
- **Enregistrer dans `GET /api/search`** : une lecture qui écrit, incapable de distinguer une recherche soumise d'une page suivante.
- **Un tableau JSON dans `users`** : l'unicité, l'ordre et le retrait par identifiant seraient à réécrire dans le code.
- **Un mode incognito** : il n'en existe pas dans Snitch ; retirer une entrée ou vider l'historique suffit.

## Conséquences

- L'exploitant qui a accès à la base ou à une sauvegarde peut lire ces termes ; une sauvegarde antérieure garde les recherches retirées depuis.
- Une recherche dont l'enregistrement échoue manque simplement dans l'historique.
- Accents et ponctuation distinguent deux entrées (« joué » et « joue »), alors que la recherche les confond.
