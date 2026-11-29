# 0068 — Serveur de transcription choisi dans le wizard, testé par Snitch, clé centrale

Date : 2026-11-29. Statut : proposé, à relire par l'utilisateur. Ticket #285. S'appuie sur la Configuration de transcription centrale (#123) et sur sa diffusion versionnée aux Workers.

## Contexte

Le Worker n'héberge pas le modèle de transcription : il appelle un serveur compatible OpenAI (`/v1/audio/transcriptions`). Jusqu'ici, l'adresse se saisissait sans aucun test côté Snitch : seul un Worker installé pouvait dire si le serveur répondait, et seulement en lisant `/v1/models`. Une clé de serveur ne pouvait venir que de `TRANSCRIPTION_API_KEY`, sur chaque machine. Le ticket demande un choix guidé dès l'installation (serveur existant, Speaches, plus tard), un test qui distingue « joignable » de « modèle opérationnel », une clé conservée de manière sûre et aucune adresse à ressaisir au Worker.

## Décision

- **Une étape facultative `transcription` du wizard, avant le premier Worker**, avec trois choix. « Plus tard » n'enregistre rien : la transcription reste non configurée et le premier Worker garde son ancien amorçage. L'étape est faite dès qu'une configuration `enabled` existe ; une configuration déjà présente est affichée et conservée, jamais réécrite par le wizard.
- **Snitch teste lui-même l'adresse** (`POST /api/admin/transcription-settings/test`), en trois niveaux affichés séparément : le serveur répond (`GET /v1/models`, 5 s), il liste ou non ses modèles, puis le modèle choisi transcrit une seconde de silence synthétique (20 s, sous le délai d'écriture de 30 s du serveur HTTP). La réponse doit contenir `segments`, le contrat exigé par le Worker. Un modèle absent de la liste du serveur ne reçoit jamais d'échantillon, pour qu'un test ne déclenche aucun téléchargement de poids. Un serveur qui ne liste rien est jugé sur l'échantillon.
- **Politique réseau du test** : adresses du réseau local et loopback admises, parce qu'un serveur auto-hébergé est presque toujours sur le LAN ou sur la même machine ; link-local (métadonnées cloud), multicast et non spécifiées refusées après résolution DNS ; aucun proxy, aucune redirection suivie ; seulement deux chemins fixes ; aucun corps de réponse renvoyé, seulement des identifiants de modèle validés (200 au plus). Réservé aux Administrateurs, avec jeton CSRF.
- **Une clé centrale facultative**, scellée par la clé maître dans `settings` (`transcription_api_key`), écrite dans la même transaction que la configuration. Elle n'est jamais renvoyée à un navigateur (`has_api_key` seulement) ; elle part avec la configuration vers un Worker authentifié. Absente d'une sauvegarde, elle est gardée ; vide, supprimée ; désactiver la transcription la garde sans l'envoyer à aucun Worker. Un Worker qui a sa propre adresse ne la reçoit pas : c'est un autre hôte. Sa révision entre dans la version de configuration : une nouvelle clé fait retester chaque Worker. Le Worker la préfère à `TRANSCRIPTION_API_KEY` et l'utilise aussi pour son test et sa sonde de joignabilité.
- **La clé enregistrée ne sert au test que pour l'adresse enregistrée.** Tester une autre adresse sans saisir de clé envoie la requête sans clé ; une clé vide teste sans clé.
- **Politique réseau non réglable** : le ticket évoque une politique propre au déploiement ; elle n'est pas configurable ici, la règle fixe ci-dessus s'applique partout.
- **Speaches est un guide, pas un installateur** : commandes officielles copiables (CPU, CUDA, vérifications, clé passée par nom de variable, téléchargement explicite d'un modèle), sources et date de lecture affichées. Snitch n'exécute rien sur une autre machine.

## Alternatives écartées

- **Tester seulement depuis les Workers** : impossible avant le premier Worker, qui est justement l'étape suivante.
- **Refuser les adresses privées comme l'inspecteur Hugging Face** : rendrait le test inutile pour l'usage visé (Speaches sur le PC du LAN).
- **Échantillon sur tout modèle saisi** : Speaches peut télécharger un modèle demandé ; un test ne doit jamais le provoquer.
- **Lier la clé à l'hôte et la supprimer quand l'adresse change** : une suppression silencieuse ; l'Administrateur qui change d'adresse voit que la clé est gardée et peut la retirer.
- **Installer Speaches depuis Snitch (SSH, conteneur sur le NAS)** : hors périmètre du ticket, et contraire au consentement explicite demandé.

## Conséquences

- Un serveur joignable seulement depuis le Worker (et pas depuis Snitch) échoue au test de Snitch ; l'enregistrement reste possible, et chaque Worker reteste avant tout job (les réclamations exigent la version active).
- Remplacer le serveur ne casse pas les jobs en cours : ils finissent avec la configuration active du Worker ; les nouveaux attendent son test réussi.
- Le délai de 20 s de l'échantillon peut être trop court pour un premier chargement de modèle lent : l'interface invite à retester.
- Un Administrateur peut faire émettre par Snitch des requêtes `GET /v1/models` et `POST /v1/audio/transcriptions` vers le réseau local ; c'est accepté pour un rôle qui configure déjà l'instance.
