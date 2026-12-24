// Textes français. Mêmes clés que en.ts, vérifiées par le compilateur.

import type { Messages } from "./messages";
import { errorsFr } from "./errors.fr";

export const fr: Messages = {
  voiceEngines: {
    title: "Moteurs approuvés",
    lead: "Importez une version signée par un éditeur de confiance, puis sélectionnez-la lors de l’installation d’un modèle sur les Workers. L’import ne télécharge et n’active rien.",
    empty:
      "Aucune version signée enregistrée. Les moteurs embarqués restent disponibles.",
    envelope: "Version signée (JSON : key_id, payload, signature)",
    import: "Importer une version approuvée",
    revoke: "Révoquer la version",
    revoked: "Révoquée",
    cancel: "Annuler",
    revokeHint:
      "Bloquer les nouvelles installations et annuler les ordres en attente de cette version. Les moteurs installés et les jobs en cours sont conservés.",
    constraints:
      "Budget disque : {disk} Mio · VRAM minimum : {vram} Mio · {license}",
    select: "Version du moteur",
    bundled: "Moteur embarqué (legacy)",
    unavailable: "Aucune version approuvée disponible pour ce moteur.",
    loading: "Chargement des moteurs approuvés…",
  },
  workerEngines: {
    workers: "Workers",
    search: "Rechercher un Worker",
    noWorkers: "Aucun Worker ne correspond.",
    include: "Inclure {worker} dans l’application en lot",
    filter: { all: "Tous", todo: "À traiter", offline: "Hors ligne" },
    add: "Ajouter un engine",
    tab: { installed: "Installés", todo: "À traiter", running: "En cours" },
    none: "Aucun engine commandé ou installé sur ce Worker.",
    emptyTab: "Rien dans cet onglet.",
    offlineNote: "Worker hors ligne : les ordres sont livrés à sa reconnexion.",
    select: "Sélectionner {engine}",
    orderedBy: "Ordre de {name}",
    generation: "ordre {generation}",
    revoked:
      "Version révoquée : elle continue de servir, aucune nouvelle installation.",
    history: "Historique",
    ignored: "rapport tardif ignoré ({reason})",
    delivery: "Livré quand le Worker récupère ses ordres.",
    state: {
      requested: "Demandé",
      downloading_runtime: "Téléchargement du runtime",
      installing: "Installation",
      verifying: "Vérification",
      ready: "Prêt",
      failed: "Échec",
      removing: "Retrait en cours",
      removed: "Retiré",
      uninstall_failed: "Retrait refusé",
    },
    cause: {
      disk_full: "Le disque du Worker est plein.",
      runtime_incompatible:
        "Cet engine n’est pas compatible avec l’environnement du Worker.",
      hf_network:
        "Les paquets du runtime n’ont pas pu être téléchargés depuis ce Worker.",
      invalid_order: "Le Worker a refusé l’ordre.",
      runtime_missing: "Le runtime n’est plus sur le volume du Worker.",
      platform_incompatible:
        "Python ou la plateforme du Worker ne correspond pas à cet engine.",
      cuda_incompatible:
        "La version de CUDA du Worker ne correspond pas à cet engine.",
      insufficient_ram: "Mémoire vive insuffisante sur le Worker.",
      insufficient_vram: "Mémoire vidéo (VRAM) insuffisante sur le Worker.",
      package_not_found:
        "L’index de paquets ne connaît pas cette bibliothèque ou cette version pour cet engine.",
      resolution_failed:
        "Les dépendances de la bibliothèque n’ont pas pu être résolues ensemble.",
      build_failed:
        "Un paquet de la bibliothèque n’a pas pu être compilé sur le Worker.",
      cancelled: "L’installation a été annulée.",
      runtime_in_use:
        "Un modèle du Worker utilise encore ce runtime : il n’a pas été retiré.",
    },
    action: {
      retry: "Réessayer",
      replace: "Remplacer",
      cancel: "Annuler",
      cleanup: "Nettoyer",
      retryLabel: "Réessayer l’installation de {engine}",
      replaceLabel: "Remplacer {engine} par une autre version",
      cancelLabel: "Annuler l’installation de {engine}",
      cleanupLabel: "Nettoyer les fichiers incomplets de {engine}",
      cancelling:
        "Annulation demandée : le Worker s’arrête à son prochain point sûr.",
      cleanupRequested: "Nettoyage demandé : livré à la reconnexion du Worker.",
      cleanupDone: "Fichiers incomplets supprimés.",
      keepsPrevious: "Une version fonctionnelle reste en service.",
      replaceLead:
        "Versions compatibles de {engine}. Une version en échec n’empêche jamais ce choix.",
    },
    refusal: {
      engine_release_unavailable: "version révoquée",
      engine_already_installed: "déjà installé",
      engine_order_in_progress: "un ordre est déjà en cours",
      platform_incompatible: "Python ou plateforme incompatible",
      cuda_incompatible: "CUDA incompatible ou absent",
      insufficient_ram: "RAM insuffisante",
      insufficient_vram: "VRAM insuffisante",
      insufficient_disk: "disque insuffisant",
    },
    refusalDetail: "requis {required} Mio, disponible {available} Mio",
    refusalCuda:
      "Aucun repli sur le CPU : un runtime CPU est une release approuvée distincte, à installer volontairement.",
    hardware: {
      title: "Machine",
      python: "Python {value}",
      platform: "{value}",
      cuda: "CUDA {value}",
      noCuda: "pas de CUDA",
      ram: "RAM {value} Gio",
      vram: "VRAM {value} Gio",
      disk: "disque libre {value} Gio",
      reserved: "dont {value} Gio déjà réservés par des ordres en cours",
      unknown:
        "Matériel non déclaré par ce Worker : il vérifiera lui-même avant d’installer.",
    },
    uninstall: {
      action: "Désinstaller",
      title: "Désinstaller {engine} de {worker}",
      lead: "Seule cette version est retirée du Worker. Aucun modèle n’est supprimé et aucun job n’est interrompu.",
      checking: "Vérification des dépendances…",
      removable:
        "Rien n’utilise cette version : le Worker peut la retirer à sa prochaine récupération d’ordres.",
      blocked:
        "Cette version ne peut pas être retirée : un modèle du Worker en dépend. Changez ou retirez d’abord ce modèle.",
      models: "Modèles liés",
      role: {
        bound: "utilisée",
        previous: "version de retour arrière",
      },
      busy: "job en cours",
      transition: "transition d’empreintes ouverte",
      openOrder: "Une installation de cette version est encore en cours.",
      confirm: "Désinstaller",
      waiting:
        "Retrait enregistré, en attente de la libération de : {models}. Il sera livré au Worker dès que plus rien ne l’utilise.",
      waitingOrder: "Retrait enregistré, en attente de livraison au Worker.",
      done: "Retiré du Worker.",
      refused:
        "Le Worker a refusé le retrait (cause : {cause}). Le runtime reste en place.",
      author: "Retrait ordonné par {name}",
    },
    scope: "Appliquer à",
    scopeOn: "Sur",
    scopeThis: "Ce Worker",
    scopeChecked: "Workers cochés ({count})",
    plan: "{count} ordre(s) · {disk} Mio de disque",
    refused: "{count} refusé(s) : {reason}",
    someRefused: "Certains ordres ont été refusés :",
    apply: "Appliquer ({count})",
    addTitle: "Ajouter un engine à {worker}",
    addLead:
      "Engines approuvés (versions signées). Rien ne démarre avant votre confirmation et aucun poids n’est téléchargé ici.",
    addSearch: "Rechercher un engine",
    registryEmpty: "Aucune version approuvée ne correspond.",
    constraints: "{kind} · disque {disk} Mio · VRAM {vram} Mio · CUDA {cuda}",
    install: "Installer {count} engine(s)",
    family: {
      lead: "Engines que Snitch sait installer sur un Worker depuis leur bibliothèque. Choisissez une famille ; la version est préremplie et modifiable. Rien ne démarre avant votre confirmation.",
      choose: "Famille d’engine",
      version: "Version",
      recent: "Dernières versions :",
      source: "Installer depuis",
      sourceOfficial: "Version officielle",
      sourceGit: "Commit Git",
      commit: "Commit (40 caractères)",
      commitHint:
        "Commit épinglé de {repository}. Le Worker l’installe avec pip et le git de son image ; un commit n’est pas une version publiée et rien ne garantit qu’il fonctionne.",
      commitInvalid: "Saisissez le commit complet : 40 caractères, 0-9 et a-f.",
      versionHint:
        "Version par défaut : {version}. Le Worker l’installe avec pip dans un environnement isolé.",
      meta: "{kinds} · environ {disk} Gio de disque · environ {minutes} min",
      loading: "Chargement des engines supportés…",
      none: "Aucune famille d’engine n’est disponible sur ce serveur.",
      planLoading: "Calcul du plan…",
      plan: "{count} Worker(s) accepté(s) · {disk} Gio de disque au total · environ {minutes} min",
      refusedWorker: "{worker} : {reason}",
      refusedDetail: "demande {required} Gio, {available} Gio disponibles",
      noWorker: "Sélectionnez au moins un Worker.",
      invalidVersion: "Cette version n’est pas valide.",
    },
    advanced: {
      title: "Avancé",
      lead: "Versions signées et clé de confiance. Réservé au propriétaire ; le chemin habituel pour ajouter un engine est le bouton ci-dessus.",
    },
    cancel: "Annuler",
    models: {
      title: "Modèles liés",
      lead: "Mettre à jour le runtime d’un modèle prêt, ou revenir à la version précédente. Les poids déjà installés sont réutilisés, rien n’est retéléchargé, et le modèle continue de servir tant que le nouveau runtime n’a pas réussi une inférence de test.",
      none: "Aucun modèle prêt sur un engine approuvé pour ce Worker.",
      bound: "Runtime lié : {version}",
      unknown: "Runtime lié : non suivi",
      update: "Mettre à jour",
      target: "Version cible de {model}",
      choose: "Choisir une version",
      chooseVersion: "Version de la famille",
      planFamily:
        "Mise à jour vers la version {version} : l’engine est d’abord installé si ce Worker ne l’a pas, les poids sont réutilisés, le modèle continue de servir sur sa version actuelle et la liaison est publiée après une inférence de test réussie.",
      noTarget: "Aucune autre version approuvée.",
      plan: "Mise à jour vers {version} : {disk} Mio de disque pour le runtime, poids réutilisés, liaison publiée après une inférence de test réussie.",
      confirm: "Confirmer la mise à jour",
      rollback: "Revenir à {version}",
      rollbackPlan:
        "Retour à {version} : version déjà installée, sans téléchargement.",
      rollbackBlocked:
        "La version précédente ({version}) est révoquée : aucun retour arrière.",
      pending: "{intent} vers {version} : {status}",
      intent: { update: "Mise à jour", rollback: "Retour arrière" },
      status: { pending: "en attente du Worker", acknowledged: "en cours" },
      state: {
        requested: "Demandé",
        downloading: "Installation du runtime",
        verifying: "Inférence de test",
        published: "Liaison publiée",
        failed: "Échec, liaison précédente conservée",
      },
      cause: {
        disk_full: "Le disque du Worker est plein.",
        runtime_incompatible:
          "Ce runtime n’est pas utilisable avec ce modèle sur ce Worker.",
        inference_failed: "L’inférence de test a échoué avec ce runtime.",
        invalid_order: "Le Worker a refusé l’ordre.",
        hf_network:
          "Les paquets du runtime n’ont pas pu être téléchargés depuis ce Worker.",
      },
      notHeld: "Cette version n’est pas installée sur ce Worker.",
      revoked:
        "Version révoquée : elle continue de servir, aucune nouvelle installation.",
      history: "Historique des mises à jour",
      ignored: "rapport tardif ignoré ({reason})",
    },
  },
  voiceWorkspace: {
    engines: "Engines",
    online: "En ligne",
    offline: "Hors ligne",
    volumeUnit: "Mo",
    lead: "Les modèles qui distinguent les voix, les Workers qui les détiennent, et l’attribution d’une voix à une personne.",
    workers: "Workers",
    catalogue: "Catalogue",
    history: "Historique",
    production: "Production",
    unavailable: "Pas encore disponible",
    desiredHint:
      "Un modèle désiré par type et par Worker. Les ordres sont explicites.",
    separationHint:
      "Un modèle de séparation s’installe comme les autres, sur ordre explicite et après une inférence de test. Aucun travail de la bibliothèque ne l’utilise : l’analyse d’un clip ne sépare jamais les voix.",
    separationNoProduction: "Non utilisé par la bibliothèque",
    separationLimits: "{voices} voix · {rate} kHz",
    separatedVoices: "Voix séparées",
    sampleRate: "Fréquence d’échantillonnage",
    sampleRateValue: "{rate} kHz",
    reserve: "En réserve",
    settings: "Identification et seuils",
    access: "Accès Hugging Face",
    all: "Tous",
    search: "Rechercher une référence",
    searchPlaceholder: "Chercher un modèle…",
    noMatch: "Aucune référence ne correspond à ce filtre.",
    noWorkers:
      "Aucun Worker pour le moment. Ajoutez-en un dans Administration → Workers pour installer un modèle.",
    selectWorker: "Sélectionner {worker}",
    details: "Détails",
    detailsOf: "Détails de {model}",
    deploy: "Déployer",
    install: "Installer",
    unsupported: "Non pris en charge",
    disabled: "Désactivé",
    supported: "Compatible",
    restricted: "Accès HF restreint",
    openAccess: "Accès libre",
    notPresent: "Aucun Worker ne détient ce modèle.",
    workerCount:
      "{count} Worker(s) · prêt ne signifie pas actif en production.",
    licence: "Licence",
    engine: "Moteur compatible",
    revision: "Révision épinglée",
    size: "Taille (Mo)",
    vram: "VRAM nécessaire (Mo)",
    label: "Nom affiché",
    enabled: "Disponible à l’installation",
    edit: "Modifier la référence",
    family: "Famille d’engine à la demande",
    familyNone: "Aucune (engine embarqué ou signé)",
    familyHint:
      "Avec une famille, le modèle demande l’engine de cette famille, installé à la demande, au lieu d’un engine embarqué ou signé. Impossible tant qu’un ordre de ce modèle est ouvert.",
    save: "Enregistrer la référence",
    editHint:
      "Le dépôt, la révision, le type et le moteur proviennent de l’inspection. Pour les changer, ajoutez une autre référence.",
    unknown: "Inconnu",
    selected: "{count} Worker(s) sélectionné(s)",
    noOrders:
      "Aucun ordre pour le moment. Un Worker neuf n’installe rien de lui-même.",
    allWorkers: "Tous les Workers",
    orderId: "Ordre {id}",
    acknowledge:
      "Je confirme l’envoi d’un ordre à chacun des Workers affichés.",
    alreadyReady: "Déjà installé et vérifié : aucun nouvel ordre.",
    occupied: "Ce type est occupé. Utilisez Changer sur le Worker.",
    busyWorker: "Une opération est déjà en cours.",
    replacementLine:
      "Remplacer {old} par {model} sur {worker} ; conserver l’ancien jusqu’à la bascule.",
    transition: "Changer le modèle d’empreinte",
    transitionHint:
      "Les empreintes de deux modèles ne sont pas comparables. La production continue sur l’ancien modèle pendant le recalcul des références.",
    referencesImpact: "Références à recalculer",
    clipsImpact: "Clips concernés",
    personsImpact: "Personnes concernées",
    othersImpact: "Autres empreintes ensuite",
    validatedImpact: "Validations humaines conservées",
    readyImpact: "{count} Worker(s) avec la cible prête",
    transitionConfirm:
      "Je confirme le recalcul des {count} références affichées.",
    startTransition: "Démarrer la transition",
    prepareWorkers: "Préparer sur des Workers",
    transitionPreparing:
      "Préparation des Workers. L’ancien modèle reste actif.",
    transitionRecomputing:
      "{done} / {total} références recalculées hors production.",
    transitionSwitched:
      "Bascule effectuée. {count} empreintes restent à rattraper.",
    transitionCancelled: "Transition annulée.",
    viewTransition: "Voir la transition",
    resume: "Reprendre la transition",
    cancelTransition: "Annuler la transition",
    waitingTarget:
      "Sans Worker prêt, la transition attend. Aucun téléchargement ne démarre sans ordre d’installation.",
    transitionFailed: "{count} tâches en échec",
    refresh: "Actualiser",
    catalogueHint:
      "Une référence de modèle n’est pas une installation sur un Worker.",
  },
  app: {
    name: "Snitch",
    skipToContent: "Aller au contenu",
    loading: "Chargement…",
  },
  queue: {
    title: "File de tâches",
    thumbnail: {
      title: "Miniatures",
      none: "Aucune",
      small: "Petite",
      large: "Grande",
      missing: "Original introuvable",
    },
    live: {
      on: "Mises à jour en direct activées",
      off: "Reconnexion…",
      forbidden:
        "L’accès à cette vue en direct a été perdu. Rechargez la page pour vous reconnecter.",
    },
    controls: {
      running: "Tâches en cours : {n} sur {max}",
      pause: "Mettre en pause",
      resume: "Reprendre",
      paused:
        "La file est en pause : les tâches en cours se terminent, rien de nouveau ne démarre.",
      concurrency: "Tâches simultanées",
    },
    tabs: {
      label: "Sections de la file",
      running: "En cours",
      waiting: "En attente",
      errors: "Erreurs",
      review: "À vérifier",
      done: "Terminé",
      history: "Historique",
    },
    empty: {
      running: "Rien n’est en cours.",
      waiting: "Aucun clip n’attend.",
      errors: "Aucune erreur.",
      review: "Aucune décision ne vous attend.",
      done: "Aucun clip n’est encore terminé.",
    },
    doneHint: "Seuls les derniers clips terminés sont listés ici.",
    allHistory: "Ouvrir l’historique",
    shown: "{n} clips affichés sur {total}",
    showMore: "Afficher {n} de plus",
    moved: {
      to: "Passé dans {tab}",
      gone: "Sorti de la file",
      many: "{n} clips ont changé de section.",
    },
    state: {
      running: "En cours",
      waiting: "En attente",
      retry: "Nouvel essai prévu",
      blocked: "Bloqué",
      human: "À décider",
      failed: "Échec",
      cancelled: "Annulé",
      done: "Terminé",
    },
    stepsDone: "{n} étapes finies sur {total}",
    clipNumber: "nº {id}",
    unnamed: "Clip nº {id}",
    stillRunning: "Encore en cours : {what}",
    alsoFailed: "Aussi en échec : {what}",
    time: {
      step: "Étape {time}",
      total: "Total {time}",
    },
    privateFolder: "Dossier privé",
    unknownStep:
      "Étape inconnue : {step}. Elle est affichée telle que le serveur la rapporte ; vérifiez que l’interface et le serveur sont à jour.",
    voicesToCheck: "Voix à vérifier ({n})",
    partiallyIdentified: "Partiellement identifié",
    identified: "Voix identifiées",
    attempt: "Tentative {n}",
    scope: {
      transcription: "Transcription",
      voice: "Voix",
      full: "Analyse complète",
    },
    run: {
      active: "En cours",
      failed: "Échec partiel",
      completed: "Terminée",
      cancelled: "Annulée",
    },
    panel: {
      close: "Fermer",
      lastActivity: "Dernière activité :",
      steps: "Étapes de l’analyse de {clip}",
      duration: "Durée {time}",
      openClip: "Ouvrir le clip",
      decide: "Décider sur la page du clip",
      reviewVoices: "Vérifier les voix",
      planAgain: "Replanifier",
      cancelled:
        "Annulée : cette analyse ne se terminera pas. Replanifiez-la pour continuer ; les résultats valides sont conservés.",
      gone: "Ce clip est sorti de la file. Voici son dernier état connu.",
      tasks: "Tâches hors analyse",
      taskNotFollowed: "Aucune analyse ne suit cette tâche.",
      taskUnknown:
        "Tâche inconnue : {step}. Elle est conservée ici pour ne pas être perdue.",
      journal: "Journal : {step}",
    },
    location: {
      title: "Fichier d’origine",
      unavailable: "Chemin indisponible",
      private: "Dossier privé : chemin non affiché",
      copy: "Copier le chemin",
      copied: "Chemin copié",
    },
    timeline: {
      label: "Événements de l’étape {step}",
      worker: "Worker {name}",
      model: "Modèle {model}",
      cycle: "Cycle {n}",
    },
    plan: {
      open: "Planifier une tâche",
      clip: "Numéro du clip",
      what: "À faire",
      full: "Analyse complète",
      steps: "Relancer des étapes",
      single: "Une étape isolée, sans analyse",
      again: "Tout refaire, même là où un résultat valide existe",
      fullHint:
        "Transcription, recherche et voix, dans l’ordre. Les résultats valides sont réutilisés. Les étapes qui demandent un Worker attendent qu’un Worker soit prêt.",
      againHint:
        "Les résultats existants sont remplacés une fois les nouveaux réussis. Si le clip a des corrections ou des voix validées, une confirmation est demandée avant.",
      stepsHint:
        "Les étapes choisies et celles qui en dépendent sont refaites ; le reste est conservé. Si des corrections ou des voix validées deviennent obsolètes, une confirmation est demandée avant.",
      singleHint:
        "Lance cette seule étape. Le clip ne doit avoir aucune analyse en cours, et un Worker connecté doit prendre en charge l’étape.",
      stepRequired: "Choisissez au moins une étape à relancer.",
      step: "Étape",
      choose: "Choisir…",
      voice: "Analyse des voix",
      noWorker:
        "Aucun Worker n’a déclaré d’étape compatible. Démarrez un Worker : ce formulaire se met à jour seul.",
      start: "Planifier",
      started: "Analyse lancée.",
      scheduled: "Tâche planifiée.",
    },
    history: {
      search: "Rechercher un clip",
      submit: "Rechercher",
      failed: "Impossible de charger l’historique.",
      empty: "Aucune analyse terminée.",
      details: "Étapes et événements",
      total: "{n} analyses",
    },
    failure: {
      cause: "Cause :",
      code: "Code",
      action: "Action conseillée :",
      unknownCause: "Cause inconnue",
      noAction: "Aucune action conseillée.",
      causes: {
        worker_failed: "Échec du Worker",
        provider_unavailable: "Service de transcription indisponible",
        invalid_input: "Média invalide",
        audio_preparation_failed: "Préparation de l’audio impossible",
        lease_expired: "Bail expiré",
        max_attempts_exhausted: "Essais épuisés",
        cancelled_by_admin: "Annulé par un administrateur",
        input_version_superseded: "Remplacé par une version plus récente",
        worker_revoked: "Worker révoqué",
        whisper_network: "Réseau Whisper injoignable",
        whisper_timeout: "Délai Whisper dépassé",
        whisper_http_error: "Erreur HTTP de Whisper",
        whisper_model_missing: "Modèle de transcription manquant",
        whisper_invalid_response: "Réponse Whisper invalide",
        pyannote_model_missing: "Modèle vocal manquant",
        pyannote_access_denied: "Accès au modèle vocal refusé",
        gpu_unavailable: "GPU indisponible",
        gpu_out_of_memory: "GPU saturé",
        diarization_inference_failed: "Échec de la diarisation",
        hf_auth_required: "Authentification Hugging Face requise",
        hf_not_found: "Modèle Hugging Face introuvable",
        hf_network: "Réseau Hugging Face injoignable",
        models_volume_unwritable: "Volume des modèles non inscriptible",
        hf_cache_error: "Cache de modèles en erreur",
      },
      actions: {
        check_worker_logs: "Consulter les logs du Worker.",
        check_transcription_service:
          "Vérifier le service de transcription et le réseau.",
        check_clip_media: "Vérifier le média du clip.",
        check_worker_connection: "Vérifier la connexion du Worker au serveur.",
        relaunch_job: "Relancer la tâche.",
        none: "Aucune action : une version plus récente la remplace.",
        install_transcription_model: "Installer le modèle de transcription.",
        install_voice_model: "Installer le modèle vocal sur le Worker.",
        check_huggingface_token:
          "Vérifier le jeton Hugging Face et les conditions du modèle.",
        check_gpu: "Vérifier le GPU (pilote, WSL2, mémoire).",
        check_voice_model_repository: "Vérifier le dépôt du modèle.",
        check_worker_network: "Vérifier le réseau du Worker.",
        check_models_volume:
          "Vérifier les droits et le contenu du volume des modèles.",
        start_worker:
          "Aucun Worker récent ne peut prendre cette étape : installer ou démarrer un Worker.",
        reschedule: "Replanifier le clip.",
      },
    },
    status: {
      pending: "En attente",
      leased: "Louée",
      done: "Terminée",
      failed: "Échouée",
      retry_wait: "Nouvel essai différé",
      dead: "Épuisée",
      cancelled: "Annulée",
    },
    event: {
      attempt_started: "Tentative démarrée",
      retry_scheduled: "Nouvel essai prévu",
      marked_dead: "Tentatives épuisées",
      admin_relaunched: "Relancée par un administrateur",
      cancelled: "Annulée",
      completed: "Terminée",
      lease_expired: "Bail expiré",
      worker_revoked: "Worker supprimé, tâche remise en file",
    },
    cancel: "Annuler",
    previous: "Précédent",
    next: "Suivant",
    page: "Page {page}",
    confirmTitle: "Remplacer les corrections ?",
    confirm: "Relancer quand même",
    confirmBody:
      "Cette opération remplacera {texts} corrections de texte et {speakers} de locuteur, par {authors}. Elles resteront obsolètes dans l’historique.",
    retry: "Relancer",
  },
  folders: {
    autoAnalysis: {
      title: "Analyse automatique",
      label: "Analyse complète automatique",
      help: "Activée, chaque vidéo ajoutée à la bibliothèque (trouvée dans la Racine vidéo, publiée depuis un téléversement ou choisie depuis un import) démarre son analyse complète : transcription, voix et indexation. Désactivée, seule la transcription est planifiée et l’analyse se lance à la main.",
    },
    correctedSkipped:
      "{count} clip(s) corrigé(s) n’ont pas été retranscrits ; une confirmation explicite est nécessaire.",
    health: {
      ready: "Disponible",
      unavailable: "Indisponible",
      warning: "Avertissement",
    },
    invalidSelection:
      "Choisissez une Personne et une piste détectée avec un titre si vous utilisez le titre.",
    newPerson: "Nouvelle Personne",
    matchBy: "Reconnaître la piste par",
    match: {
      index: "Son numéro",
      title: "Son titre",
      both: "Son numéro et son titre",
    },
    lead: "Où Snitch trouve les vidéos, et ce qu’il fait de celles qui arrivent.",
    noRoot:
      "Aucune racine vidéo n’est configurée. Indiquez son dossier ci-dessous : l’indexation de toute la racine sera ensuite proposée ici.",
    addTitle: "Ajouter un dossier surveillé",
    title: "Dossiers surveillés",
    legacyHint:
      "Le dossier vidéo ci-dessus est la source principale. Des dossiers supplémentaires en lecture seule peuvent encore être surveillés ci-dessous.",
    roots:
      "Racines autorisées : {roots}. Les originaux restent en lecture seule.",
    name: "Nom du dossier",
    path: "Chemin du dossier",
    add: "Ajouter le dossier",
    empty: "Aucun dossier surveillé configuré.",
    disabled: "Désactivé",
    lastScan: "Dernier scan : {date}",
    never: "Jamais",
    scan: "Scanner",
    disable: "Désactiver",
    saved: "Enregistré.",
    audio: "Règle de piste audio",
    trackTitle: "Titre exact de la piste",
    language: "Langue exacte",
    layout: "Disposition des canaux",
    channels: "Nombre de canaux",
    fallback: "Index de la piste audio de repli",
    saveRule: "Enregistrer la règle",
    microphone: "Piste micro",
    designated: "Attribuée à {person}.",
    noMicrophone: "Aucune piste micro désignée.",
    noTracks: "Aucune piste audio détectée sur les clips prêts.",
    track: "Piste détectée",
    person: "Personne",
    choose: "Choisir",
    remove: "Retirer la désignation",
  },
  videoStorage: {
    title: "Racine vidéo",
    browsing: "Dossier affiché",
    rootLabel: "Dossier racine accessible à Snitch",
    rootHint:
      "Le dossier doit déjà être monté dans le conteneur et accessible en lecture et en écriture. Enregistrer ce chemin ne lance aucun scan.",
    saveRoot: "Enregistrer le dossier",
    rootSaved: "Dossier enregistré. Aucun scan lancé.",
    rootChanged:
      "Racine modifiée. Les fichiers indexés sous l’ancienne racine sont conservés avec leurs résultats mais marqués manquants jusqu’au scan de la nouvelle racine.",
    confirmRootTitle: "Changer la racine vidéo ?",
    confirmRoot: "Changer la racine",
    confirmRootChange:
      "Les fichiers indexés sous l’ancienne racine seront marqués manquants. Leurs clips et résultats sont conservés.",
    workerOnline:
      "Un Worker est connecté : les fichiers demandés peuvent être indexés.",
    workerOffline:
      "Aucun Worker n’est connecté : les fichiers demandés attendent dans la file.",
    lastScan: "Dernier scan",
    never: "jamais",
    parent: "Dossier parent",
    scanRoot: "Scanner toute la racine",
    scanSelection: "Préparer le scan de la sélection ({count})",
    scanHint:
      "Sélectionner un dossier inclut ses sous-dossiers. Rien n’est analysé avant confirmation. Sans Worker disponible, les fichiers restent en attente.",
    empty: "Aucun dossier ou fichier vidéo ici.",
    filterLabel: "Filtrer les dossiers et vidéos",
    entriesLabel: "Dossiers et vidéos",
    noMatches: "Aucun dossier ni vidéo ne correspond.",
    newFolder: "Nouveau sous-dossier",
    createFolder: "Créer le dossier",
    folderCreated: "Dossier créé.",
    confirmTitle: "Confirmer les fichiers à scanner ({count})",
    addToQueue: "Ajouter à la file",
    cancel: "Annuler",
    queued: "Fichiers ajoutés à la file.",
    queueTitle: "File des fichiers demandés",
    queueMore: "… et {count} autres fichiers demandés.",
    rootScan: {
      confirmTitle: "Scanner toute la racine ?",
      confirmBody:
        "Les vidéos non indexées sont indexées, puis analysées selon les réglages de traitement, comme un nouveau clip. Un clip déjà analysé n’est pas réanalysé. Les Dossiers privés, les fichiers et dossiers masqués, les dossiers système et les clips privés sont laissés de côté. Le scan continue en arrière-plan, même si vous quittez la page ou si le serveur redémarre.",
      confirm: "Mettre {count} vidéos en file",
      started: "Scan de la racine lancé. Il continue en arrière-plan.",
      title: "Scan de toute la racine",
      walking:
        "Parcours de la racine en cours : {seen} vidéos trouvées, {queued} mises en file.",
      queueing: "{done} / {queued} vidéos mises en file prises en charge.",
      progressLabel: "Progression du scan de la racine",
      completed: "Scan terminé.",
      cancelled: "Scan annulé.",
      waitingForWorker:
        "Aucun Worker n’est en ligne : les vidéos attendent et reprennent seules dès qu’un Worker se connecte.",
      queued: "Mises en file",
      upToDate: "Déjà à jour",
      privateFolders: "Exclus : Dossiers privés",
      hidden: "Exclus : masqués",
      system: "Exclus : dossiers système",
      privateClips: "Exclus : clips privés",
      unreadable: "Dossiers illisibles, sautés",
      unreadablePaths: "Dossiers illisibles : {paths}",
      rootItself: "la racine elle-même",
      failed: "Vidéos en erreur : {count}",
      cancel: "Annuler le scan",
      cancelTitle: "Annuler le scan ?",
      confirmCancel:
        "Les vidéos pas encore prises ne sont plus demandées ; ce qui est déjà indexé est conservé.",
    },
    select: "Sélectionner {path}",
    status: {
      indexed: "Indexé",
      waiting: "En attente d’un Worker",
      pending: "En attente de configuration",
      missing: "Manquant",
      attention: "À vérifier",
    },
  },
  transServer: {
    test: "Tester la connexion",
    testing: "Test en cours…",
    reachable: "Serveur joignable depuis Snitch ({ms} ms).",
    failure: {
      address_refused:
        "Adresse refusée : les adresses link-local, multicast et non spécifiées ne sont jamais testées.",
      timeout:
        "Aucune réponse en 5 s : vérifiez l’adresse, le port et le pare-feu.",
      connection:
        "Connexion impossible : rien ne répond à cette adresse depuis Snitch.",
      unauthorized: "Le serveur refuse la clé : saisissez la bonne.",
    },
    listed: "{count} modèles listés par le serveur.",
    notListed:
      "Joignable, mais ce serveur ne liste pas ses modèles : la compatibilité n’est confirmée que lorsqu’un modèle transcrit l’échantillon. Saisissez le nom de modèle qu’il attend.",
    model: {
      listed: "Le modèle est listé par le serveur.",
      not_listed:
        "Le modèle n’est pas sur ce serveur : téléchargez-le d’abord sur le serveur (aucun échantillon envoyé, donc rien n’est téléchargé).",
      unlisted_server:
        "Le serveur ne liste pas ses modèles : l’échantillon ci-dessous tranche.",
    },
    sampleOk:
      "Le modèle a transcrit un échantillon de test d’une seconde ({ms} ms).",
    sampleFailure: {
      address_refused: "L’échantillon a été refusé avant l’envoi.",
      timeout:
        "Le modèle n’a pas répondu en 20 s. Un premier chargement peut être lent : retestez dans une minute.",
      connection: "L’échantillon n’a pas pu être envoyé.",
      unauthorized: "Le serveur refuse la clé pour la transcription.",
      http_status:
        "Le serveur a répondu HTTP {status} à l’échantillon : ce modèle ne transcrit pas ici.",
      invalid_response:
        "La réponse n’est pas une transcription compatible OpenAI (pas de segments).",
    },
    chooseModel:
      "Choisissez un modèle, puis retestez pour vérifier qu’il transcrit vraiment.",
    model_field: "Modèle",
    modelHint:
      "Un identifiant proposé par le serveur connecté. La liste vient du serveur ; vous pouvez aussi saisir un nom.",
    key: "Clé d’API (facultative)",
    keyHint:
      "Seulement si le serveur en exige une. Chiffrée, transmise uniquement à vos Workers, jamais réaffichée.",
    keyKept:
      "Une clé est enregistrée. Laissez vide pour la garder, ou saisissez-en une nouvelle.",
    keyRemove: "Supprimer la clé enregistrée",
    untestedWarning:
      "Enregistrer sans test réussi de ce modèle : les Workers le testent à nouveau avant tout job.",
    network: {
      title: "Aide réseau",
      localhost:
        "localhost désigne le conteneur lui-même : depuis Snitch ou un Worker dans Docker, ce n’est pas l’hôte. Utilisez l’adresse locale de l’hôte, par exemple http://192.168.1.20:8000.",
      workers:
        "Snitch teste depuis le serveur qui l’héberge ; chaque Worker reteste la même adresse (liste des Workers).",
      nas: "Lancez le serveur de transcription sur le PC équipé de la carte graphique plutôt que sur le NAS. Le NAS doit seulement le joindre sur le réseau local.",
      remote:
        "Hors de votre réseau local, utilisez HTTPS et une clé. N’exposez jamais le port 8000 sur Internet sans authentification.",
      roles:
        "Serveur : Speaches ou toute implémentation compatible. Modèle : un identifiant proposé par ce serveur. Worker : appelle le serveur pour chaque job ; ses propres modèles vocaux se gèrent dans Administration, Voix.",
    },
    speaches: {
      title: "Installer Speaches",
      lead: "Speaches est un serveur de référence compatible OpenAI, alimenté par faster-whisper ; il ne fait pas tourner tous les modèles de reconnaissance vocale. Vous exécutez ces commandes vous-même, sur la machine de votre choix : Snitch ne les exécute jamais.",
      host: "Machine",
      cpu: "Linux, Docker, CPU",
      gpu: "Linux, Docker, GPU NVIDIA (CUDA)",
      windows:
        "Sous Windows, installez WSL2 et Docker Desktop avec le moteur WSL2, puis lancez les commandes dans le terminal Linux :",
      checks:
        "1. Vérifier Docker, Compose, la mémoire, le disque et le port 8000",
      checksHint:
        "Docker et Docker Compose doivent répondre. Rien ne doit s’afficher après l’occupation du disque : si une ligne apparaît, le port 8000 est pris.",
      gpuCheck: "2. Vérifier que Docker voit la carte graphique",
      gpuCheckHint:
        "Doit lister votre GPU et sa mémoire (VRAM). En cas d’échec, installez d’abord le NVIDIA Container Toolkit.",
      resources:
        "Mémoire, VRAM et disque dépendent du modèle, de sa précision, du runtime et du nombre de jobs en parallèle : il n’existe pas de minimum officiel. Commencez par un petit modèle et vérifiez l’occupation avec les commandes ci-dessus.",
      key: "3. Choisir une clé pour le serveur",
      keyHint:
        "Tapez la clé (rien ne s’affiche), puis Entrée. Elle reste dans ce terminal ; saisissez la même clé dans le champ ci-dessous.",
      run: "4. Démarrer Speaches",
      runHint:
        "Port 8000 ; les modèles téléchargés restent dans le volume Docker hf-hub-cache. Pour le relancer plus tard, définissez la clé et relancez cette commande.",
      registry: "5. Lister les modèles que Speaches peut télécharger",
      registryHint:
        "Choisissez un modèle de reconnaissance vocale dans la réponse, puis tapez MODEL_ID=son-identifiant dans le terminal.",
      download: "6. Télécharger le modèle choisi",
      downloadHint:
        "Seul ce modèle est téléchargé, à votre demande. Snitch n’en télécharge jamais.",
      installed: "7. Vérifier les modèles installés",
      installedHint:
        "Le modèle doit maintenant être listé ; c’est la liste que lit le test ci-dessous.",
      stop: "Arrêter Speaches",
      stopHint:
        "Le conteneur est supprimé à l’arrêt ; les modèles restent dans le volume.",
      update: "Mettre à jour Speaches",
      updateHint:
        "Récupérez la nouvelle image, arrêtez le conteneur, puis relancez-le avec la commande 4. Les tags latest suivent les versions de Speaches : épinglez un tag de version pour maîtriser les mises à jour.",
      internet:
        "Ne publiez pas un serveur de transcription sans authentification sur Internet : gardez-le sur le réseau local, ou derrière HTTPS avec une clé.",
      sources:
        "Commandes tirées de la documentation officielle, lue en novembre 2026 (images latest-cpu et latest-cuda) :",
    },
  },
  transAdmin: {
    lead: "Le serveur Whisper, le modèle et la langue que chaque Worker utilise pour écrire ce qui est dit.",
    server: "Serveur",
    modelAndLanguage: "Modèle et langue",
    workerModel: "Modèle du Worker",
    versions: "Reçue : {received} · Testée : {tested} · Active : {active}",
    configureBeforeWorker:
      "Réglez la transcription ici avant d'ajouter votre premier Worker.",
    transcriptionMode: "Transcription",
    enabled: "Activée",
    disabled: "Désactivée volontairement",
    endpoint: "URL du serveur Whisper/Speaches",
    settingsStatus: {
      unconfigured: "La transcription reste à configurer.",
      untested: "Enregistrée, pas encore testée depuis un Worker.",
      disabled: "La transcription est désactivée volontairement.",
    },
    empty: "Créez un Worker pour définir le profil de transcription.",
    create: "Créer un Worker",
    version:
      "Version {version}. Les résultats existants restent inchangés ; le retraitement se fait à la demande.",
    model: "Modèle de la bibliothèque",
    language: "Langue",
    languageSearch: "Rechercher par nom ou code",
    languageShowAll: "Afficher toutes les langues",
    languageEmpty: "Aucune langue trouvée.",
    vad: "Détection de parole",
    mode: "Mode de détection",
    off: "Désactivée",
    energy: "Détection par énergie",
    threshold: "Seuil d’énergie",
    speech: "Parole minimale (ms)",
    silence: "Silence minimal (ms)",
    padding: "Marge (ms)",
    save: "Enregistrer et versionner",
    saved: "Réglages enregistrés pour les prochaines transcriptions.",
    workers: "Workers",
    columns: {
      server: "Serveur Whisper",
      reachability: "Joignabilité",
    },
    undeclared: "Non déclaré",
    close: "Fermer",
    overrideHint:
      "Laissez vide pour utiliser le modèle de la bibliothèque. Ce nom est envoyé uniquement au serveur de ce Worker.",
    override: "Nom du modèle du Worker",
    saveSimple: "Enregistrer",
    testFromWorker: "Tester depuis le Worker",
    testing: "Test en cours…",
    statusReceived: "Configuration reçue",
    statusAwaitingTest: "En attente d'un test réussi",
    statusActive: "Active",
    statusError: "Test échoué",
    errorConnectionFailed:
      "Connexion échouée — vérifiez l'adresse et le réseau",
    errorModelMissing: "Modèle indisponible sur le serveur",
    reach: {
      reachable: "Joignable",
      unreachable: "Injoignable",
      unknown: "Non testé",
      lastFailure: "Dernier échec",
      method: "Méthode",
      url: "URL",
      status: "Statut HTTP",
      latency: "Latence",
      errorType: "Type d'erreur",
      excerpt: "Extrait de réponse",
      failedAt: "Heure",
      checkedAt: "Dernier test",
      none: "aucun",
      errorTypes: {
        timeout: "délai dépassé",
        connection: "connexion impossible",
        http_status: "réponse HTTP en erreur",
        invalid_body: "réponse inattendue",
      },
    },
    removeOverride: "Retirer l'adresse propre",
  },
  vocabAdmin: {
    lead: "Les noms et termes envoyés lors des prochaines transcriptions, pour qu’ils soient bien écrits.",
    version: "Version {version} du vocabulaire",
    term: "Terme",
    variants: "Variantes",
    variantsHint: "Séparez les variantes par des virgules.",
    preferred: "Graphie préférée",
    active: "Actif",
    inactive: "Inactif",
    save: "Enregistrer le terme",
    add: "Ajouter un terme",
    cancel: "Annuler",
    edit: "Modifier",
    remove: "Supprimer",
    removeTitle: "Supprimer {term} ?",
    removeBody:
      "Les prochaines transcriptions ne recevront plus ce terme. Les transcriptions existantes ne changent pas.",
    empty:
      "Aucun terme enregistré. Ajoutez les noms et expressions que vos transcriptions écrivent mal.",
  },
  voiceInventory: {
    title: "Modèles vocaux des Workers",
    hint: "Ce que chaque Worker détient réellement, déclaré par le Worker lui-même.",
    ready: "Workers Voix prête",
    empty:
      "Aucun Worker pour l'instant. Installez-en un pour analyser les voix.",
    offline: "Hors ligne",
    none: "Non installé",
    diarization: "Modèle de diarisation",
    fingerprint: "Modèle d'empreinte",
    missing:
      "Ce Worker ne détient pas le modèle actif {model} : il ne prend aucun travail vocal.",
    cause: "Cause : {code}",
    state: {
      ready: "Voix prête",
      untested: "Non testé",
      unavailable: "Indisponible",
      models_missing: "Modèle actif absent",
    },
  },
  voiceModels: {
    add: {
      open: "Ajouter un modèle",
      title: "Ajouter un modèle au catalogue",
      source: "Dépôt Hugging Face",
      sourceHint:
        "Collez propriétaire/nom ou une adresse huggingface.co. Snitch lit uniquement les métadonnées publiques : rien n’est téléchargé ni exécuté.",
      inspect: "Inspecter",
      inspecting: "Inspection…",
      proposed: "Type proposé : {kind}. Confirmez-le ci-dessous.",
      uncertain:
        "Le dépôt n’indique pas son type de façon fiable. Choisissez l’un des trois types.",
      unsupported:
        "Non pris en charge : {reason}. Il ne peut pas être installé.",
      kindUnsupported:
        "Le moteur de ce dépôt ne sait pas exécuter un modèle de type {kind}. Il ne peut pas être installé.",
      existing: "Déjà dans le catalogue : {ids}.",
      typeLabel: "Type",
      recap: "Récapitulatif",
      model: "Modèle",
      type: "Type",
      typeToChoose: "À choisir",
      engine: "Moteur compatible",
      engineNone: "Aucun",
      revision: "Révision",
      license: "Licence",
      licenseNone: "Non indiquée",
      gated: "Gated",
      gatedYes: "Oui, jeton requis",
      gatedNo: "Non",
      submit: "Ajouter au catalogue",
      cancel: "Annuler",
      close: "Fermer",
      added: "{model} a été ajouté au catalogue.",
      kind: {
        diarization: "Diarisation",
        fingerprint: "Fingerprint",
        separation: "Séparation",
      },
      engines: {
        nemo: "NVIDIA NeMo",
        pyannote: "pyannote",
      },
    },
    active: "Actif",
    candidate: "Candidat",
    progress: "{received} / {total} Mo",
    choose: "Choisir comme candidat",
    activate: "Activer",
    cancel: "Annuler le candidat",
    cancelDialog: "Annuler",
    confirmTitle: "Activer {model} ?",
    confirmActivate: "Activer pour tous les Workers",
    effectVersion:
      "Une nouvelle version du pipeline vocal est créée : les nouveaux travaux vocaux l'utilisent.",
    effectRunning: "Les travaux en cours gardent leur version.",
    effectClips:
      "Les clips déjà traités ne sont jamais rediarisés automatiquement.",
    effectReady: "Workers prêts : {names}.",
    effectNotReady:
      "Ces Workers n'ont pas le modèle prêt et ne prendront plus de travaux vocaux : {names}.",
    byWorker: {
      title: "Modèles par Worker",
      type: {
        diarization: "Diarisation",
        fingerprint: "Empreinte",
        separation: "Séparation",
        vad: "Détecteur de parole",
      },
      retry: "Réessayer",
      volume: "{size} Mo sur disque",
      confirmTitle: "Installer {model} sur {worker} ?",
      confirmText:
        "{worker} va télécharger {model}, le charger et lancer une inférence de test. Il n’est prêt qu’une fois ce test réussi.",
      confirmGated:
        "Ce modèle est à accès restreint : le jeton Hugging Face central est envoyé à ce Worker avec cet ordre seulement.",
      confirmAction: "Ordonner l’installation",
      cancelDialog: "Annuler",
      replace: "Changer",
      choosePrompt: "Choisir un modèle",
      chooseFor: "Choisir un modèle pour {type} sur {worker}",
      chooseTitle: "Choisir un modèle pour {type} sur {worker}",
      removingOld: "Retrait de {model} sur ordre de Snitch.",
      removingStandalone: "Retrait ordonné par Snitch.",
      viewOrder: "Voir l’ordre",
      uninstall: "Désinstaller",
      uninstallTitle: "Désinstaller {model} de {worker} ?",
      uninstallText:
        "{worker} va supprimer {model} de son volume, sur ordre de Snitch. Snitch refuse tant qu’un travail en cours l’utilise.",
      uninstallNoActive:
        "Aucun modèle actif ne restera pour ce type sur {worker} tant que vous n’en installez pas un autre.",
      uninstallAction: "Ordonner le retrait",
      modelsOf: "Modèles de {worker}",
      historyOf: "Historique des ordres de {worker}",
      historyTitle: "Historique des ordres",
      historyWorker: "Worker",
      historyBy: "par {author}",
      historyAction: { install: "Installation", remove: "Retrait" },
      historyStatus: {
        pending: "En attente du Worker",
        acknowledged: "En cours",
        done: "Terminé",
        failed: "Échec",
        refused: "Refusé par le Worker",
        cancelled: "Annulé",
      },
      close: "Fermer",
      applyMany: "Appliquer à plusieurs Workers",
      applyTitle: "Appliquer un modèle à plusieurs Workers",
      applyType: "Type",
      applyModel: "Modèle",
      applyWorkers: "Workers sans modèle de ce type",
      applyNone: "Chaque Worker porte déjà un modèle de ce type.",
      applyPrepare: "Préparer les ordres",
      applyPreview: "Ordres à envoyer ({count})",
      applyLine: "Installer {model} sur {worker}",
      applyBack: "Retour",
      applySend: "Envoyer {count} ordres",
      applySent: "Ordre envoyé",
      applyFailed: "Refusé : {reason}",
      applyEngineMissing:
        "{engine} {version} est installé d’abord sur {worker} : environ {disk} Gio de disque et {minutes} min, puis le modèle. Une seule confirmation commande les deux.",
      applyEngineProgress:
        "{engine} {version} est déjà en cours d’installation sur {worker} ; il est réutilisé et rien de plus n’est installé.",
      applyEngineReady:
        "{engine} {version} est déjà installé sur {worker} ; il est réutilisé et rien de plus n’est installé.",
      applyEnginePlan:
        "Deux ordres liés par Worker : engine {version} (budget disque {disk} Mio), puis modèle (poids {weights} Mio). Un engine déjà prêt ou en cours d’installation est réutilisé. Si l’engine échoue, le modèle reste en attente ; réessayez l’engine depuis l’onglet Engines.",
      applyHint:
        "Une installation est demandée par Worker coché. Rien n’est envoyé avant que vous confirmiez la liste.",
      replaceWith: "Modèle qui remplace l’actuel sur {worker}",
      replacing: "Remplace {model} : il reste actif jusqu’à la bascule.",
      waitingJobs:
        "Bascule faite. L’ancien modèle sera retiré à la fin de ses travaux en cours.",
      cancelReplacement: "Annuler le remplacement",
      confirmReplaceText:
        "{worker} va télécharger {model} et le tester pendant que {old} reste actif. Snitch bascule ensuite le modèle actif et ordonne le retrait de {old}, quand plus aucun travail en cours ne l’utilise. En cas d’échec, {old} est conservé.",
    },
    state: {
      not_installed: "Non installé",
      requested: "Demandé",
      downloading: "Téléchargement",
      verifying: "Vérification",
      ready: "Prêt",
      switching: "Bascule",
      removing: "Retrait",
      failed: "Échec",
    },
    blocked: {
      worker_offline:
        "L’ordre attend : ce Worker n’est pas connecté. Il l’exécutera dès sa reconnexion, ou utilisez Réessayer pour recommander.",
      order_stalled:
        "L’ordre n’avance plus alors que le Worker est connecté : consultez ses journaux, puis utilisez Réessayer pour recommander.",
    },
    cause: {
      invalid_order:
        "Le Worker a refusé l’ordre après ses contrôles : réessayez, et signalez-le si cela se répète.",
      hf_token_missing:
        "Jeton Hugging Face absent sur ce Worker. Enregistrez-le depuis la machine du Worker avec la commande store-token (voir docs/real-voice-worker.md), puis réessayez.",
      hf_access_denied:
        "Accès Hugging Face refusé : acceptez les conditions du modèle avec le compte du jeton.",
      hf_token_invalid:
        "Hugging Face n’a pas accepté le jeton : vérifiez-le (accès en lecture), puis relancez la commande.",
      hf_gated_denied:
        "Le compte propriétaire du jeton n’a pas accepté les conditions des modèles : acceptez-les sur Hugging Face, puis relancez.",
      hf_repo_invalid:
        "Un dépôt ou une révision de modèle est introuvable sur Hugging Face : signalez-le, la version de Snitch ne correspond peut-être pas.",
      disk_full: "Disque plein sur la machine du Worker.",
      hf_auth_required:
        "Hugging Face a refusé le jeton : vérifiez-le et acceptez les conditions du modèle avec son compte.",
      hf_not_found: "Modèle ou révision introuvable sur Hugging Face.",
      hf_network: "Hugging Face est injoignable depuis ce Worker.",
      models_volume_unwritable:
        "Le volume des modèles du Worker n'est pas inscriptible.",
      hf_cache_error:
        "Le cache Hugging Face (Xet) du Worker n'est pas utilisable.",
      runtime_incompatible:
        "Ce Worker ne peut pas exécuter ce modèle : son engine (le runtime qui l'exécute) est absent ou ne correspond pas au Worker. Ouvrez l'onglet Engines, ajoutez un engine approuvé pour ce modèle, puis réessayez. Si la liste d'engines est vide, le propriétaire doit d'abord importer une release d'engine signée dans l'administration Voix.",
      inference_failed: "L'inférence de test a échoué.",
    },
  },
  voiceAdmin: {
    hf: {
      title: "Token Hugging Face central",
      lead: "Saisissez le token une seule fois ici. Snitch le garde chiffré et ne le réaffiche jamais. Les Workers autorisés le reçoivent eux-mêmes et le rangent en privé : un Worker neuf ou recréé peut télécharger les modèles vocaux sans commande sur sa machine.",
      configured:
        "Configuré. La valeur est gardée chiffrée et ne peut pas être relue.",
      absent:
        "Non configuré. Les Workers gardent le token qu’ils ont déjà, le cas échéant.",
      unreadable:
        "Le token enregistré ne peut pas être lu avec la clé maître actuelle. Saisissez-le à nouveau.",
      field: "Token Hugging Face",
      hint: "Commence par hf_. Affiché une seule fois, puis masqué définitivement.",
      save: "Enregistrer le token",
      replace: "Remplacer le token",
      remove: "Supprimer le token",
      cancelRemove: "Garder",
      removeHint:
        "Les Workers purgent leur copie centrale à leur prochain contact. Un token qu’un Worker garde localement reste.",
      owner: "Seul le Super-administrateur peut modifier le token.",
      savedNotice:
        "Token enregistré. Les Workers le reçoivent à leur prochain contact.",
      removedNotice:
        "Token supprimé. Les Workers purgent leur copie centrale à leur prochain contact.",
      workersTitle: "Workers",
      workersLead:
        "Chaque Worker indique le token qu’il garde. Non synchronisé : le Worker est hors ligne ou n’a pas encore accusé réception de cette version.",
      state: {
        synced: "Synchronisé",
        pending: "Non synchronisé",
        error: "Erreur",
      },
      source: {
        central: "Copie Snitch",
        local: "Token local conservé",
        none: "Aucun token",
        unknown: "Pas encore signalé",
      },
    },
    saved: "Réglages enregistrés.",
    eligibility: {
      comparableMin: "Parole nette d’une empreinte comparable (secondes)",
      comparableHint:
        "À partir de cette durée, une voix est rapprochée seule des références.",
      contributiveMin: "Parole nette d’une empreinte contributive (secondes)",
      contributiveHint:
        "À partir de cette durée, une voix validée est contributive : elle peut entrer dans la Référence de sa Personne. Au plus la durée comparable.",
      maxClipped: "Part maximale d’échantillons écrêtés",
      maxClippedHint:
        "Au-delà, un son saturé fait rejeter l’empreinte (0,01 = 1 %).",
      provisional:
        "Règle {version} : valeurs provisoires fixées par Snitch, à confirmer par un administrateur.",
      rule: "Règle {version}, fixée par {author} le {date}.",
      summary:
        "Empreintes vocales : {comparable} comparables, {contributive} seulement contributives, {tooShort} trop courtes, {overlap} chevauchées, {clipped} écrêtées, {lowQuality} rejetées avant la règle.",
      stale:
        "{count} empreintes relèvent encore d’une règle antérieure. Enregistrer la règle les requalifie.",
      save: "Enregistrer et requalifier",
      requalified: "{count} empreintes ont changé d’éligibilité.",
      history: "Versions précédentes de la règle",
      historyItem:
        "Règle {version} : comparable {comparable} s, contributive {contributive} s, écrêtage au plus {clipped} · {author} · {date}",
      snitch: "Snitch",
      preview: "Voir l’aperçu chiffré",
      previewTitle:
        "Aperçu des empreintes enregistrées sous cette règle (comparable {comparable}, contributive {contributive}). Rien n’est encore modifié.",
      previewEmpty: "Aucune empreinte de production n’est encore enregistrée.",
      groupLabel: "Groupe d’empreintes {name}",
      previewFacts:
        "{present} empreintes de Locuteur local : {missing} sans source audio connue, {estimated} à Parole nette estimée, {original} gardant leur vecteur d’origine.",
      overlapShare: "Les Chevauchements retirent {value} de la parole.",
      overlapUnknown:
        "La part de parole retirée par les Chevauchements est inconnue.",
      personsReference:
        "{count} des {total} personnes ayant des échantillons validés auraient une Référence.",
      scenarios: "Effet par durée minimale",
      scenariosHint:
        "Chaque durée s’applique aux deux usages. +n : empreintes gagnées, −n : empreintes perdues, par rapport à aujourd’hui.",
      ruleColumn: "Règle",
      comparableColumn: "Comparables",
      contributiveColumn: "Contributives",
      rejectedColumn: "Rejetées",
      referenceColumn: "Personnes avec une Référence",
      current: "Aujourd’hui",
      examined: "Règle examinée ({comparable} / {contributive})",
      duration: "Minimum {value}",
      rejected:
        "{tooShort} trop courtes, {overlap} chevauchées, {clipped} écrêtées",
      rejectedBefore: ", {count} rejetées avant la règle",
      perPerson: "Par personne, sous la règle examinée",
      personColumn: "Personne",
      presentColumn: "Empreintes",
      missingColumn: "Sans source",
      referenceKept: "Oui",
      referenceGained: "Oui (nouvelle)",
      referenceLost: "Non (perdue)",
      referenceNone: "Non",
      requalifyHint:
        "Requalifier applique cette règle en base : aucun Worker, aucune lecture audio, vecteurs inchangés. Aucune personne, validation ni échantillon validé n’est modifié.",
      requalify: "Requalifier avec cette règle",
      reportTitle:
        "Dernière requalification : règle {version}, par {author} le {date}. {count} empreintes ont changé d’éligibilité.",
      reportBefore: "Avant :",
      reportAfter: "Après :",
      reportOutcome:
        "{comparable} comparables, {contributive} contributives, {tooShort} trop courtes, {overlap} chevauchées, {clipped} écrêtées, {lowQuality} rejetées avant la règle ; {persons} personnes avec une Référence.",
      reportFacts:
        "{missing} requalifiées sans source audio connue, {estimated} à Parole nette estimée, {original} gardant leur vecteur d’origine.",
    },
    recompute: {
      title: "Recalculer les empreintes sur la Parole nette",
      hint: "Des tâches d’empreinte recalculent les vecteurs enregistrés avant la Parole nette, à partir des diarisations déjà faites. Rien n’est rediarisé ; aucune Personne, validation ni Échantillon vocal validé ne change. Chaque ancienne empreinte reste en service jusqu’au succès de la nouvelle.",
      preview: "Voir l’ampleur du recalcul",
      fingerprints: "Empreintes au vecteur d’origine",
      recomputable: "Recalculables",
      jobs: "Tâches d’empreinte",
      clips: "Clips",
      missing: "Sources audio absentes",
      archived: "Voix archivées, non recalculables",
      references: "Échantillons validés concernés",
      transitionOpen:
        "Un changement du modèle d’empreinte est en cours : le recalcul attend sa fin.",
      confirm: "Je recalcule ces {count} empreintes",
      start: "Lancer le recalcul",
      started: "Lancé par {author} le {date}, {count} empreintes confirmées.",
      running:
        "Recalcul en cours : {done} empreintes traitées sur {total}, {pending} en attente.",
      completed: "Recalcul terminé le {date}.",
      cancelled: "Recalcul annulé le {date}.",
      rematched: "Toute la bibliothèque a été rapprochée de nouveau le {date}.",
      rematching: "Toute la bibliothèque est en cours de rapprochement.",
      report:
        "{recomputed} recalculées : {recovered} récupérées (désormais comparables), {recoveredContributive} devenues contributives, {stillRejected} toujours rejetées, {lost} qui ne sont plus comparables.",
      reportKept:
        "Restées en service : {errors} en erreur, {cancelled} annulées, {missing} sans source audio, {archived} voix archivées, {obsolete} remplacées par ailleurs.",
      resume: "Reprendre",
      cancel: "Annuler le recalcul",
      cancelText:
        "Seules les tâches du recalcul sont annulées ; les empreintes déjà recalculées restent.",
      keep: "Le laisser continuer",
    },
    score: {
      title: "Score d’une voix",
      hint: "La façon de comparer une voix aux échantillons validés d’une personne. Le changer rapproche de nouveau toutes les voix enregistrées.",
      legend: "Mode de score",
      cumulative: "Référence cumulative (par défaut)",
      cumulativeHint:
        "Les échantillons validés d’une personne se cumulent, pondérés par leur parole nette : plusieurs extraits brefs reconnaissent une voix qu’aucun ne reconnaît seul.",
      bestSample: "Meilleur échantillon",
      bestSampleHint:
        "Chaque échantillon comparable est comparé seul et le plus proche compte. Les échantillons brefs sont écartés.",
      defaultMode: "Mode {version} : mode par défaut de Snitch.",
      current: "Mode {version}, choisi par {author} le {date}.",
      save: "Enregistrer le mode de score",
      history: "Modes de score précédents",
      historyItem: "Mode {version} : {mode} · {author} · {date}",
    },
    thresholds: {
      group:
        "Seuils du modèle d’empreinte {model} · {version} · {dimensions} dimensions",
      noGroup:
        "Aucun modèle d’empreinte n’a encore produit d’empreinte : ces valeurs sont provisoires. Un modèle s’en sert pour ses suggestions tant que des seuils ne lui sont pas appliqués.",
      applied:
        "Seuils version {version} pour le mode {mode}, {source}, par {author} le {date}.",
      none: "Aucun seuil appliqué à ce modèle pour le mode de score actif : il ne produit que des suggestions, jamais d’attribution automatique. Appliquez des seuils après la mesure ci-dessous.",
      migration: "repris de l’installation",
      administrator: "saisis",
      proposal: "issus de la proposition de la mesure",
      history: "Seuils précédents de ce modèle",
      historyItem:
        "Version {version} ({mode}) : automatique {automatic}, suggestion {suggestion}, marge {margin} · {source} · {author} · {date}",
      scoreNote:
        "Un score est une similarité cosinus entre −1 et 1 dont l’échelle dépend du modèle d’empreinte : ce n’est pas une probabilité.",
    },
    calibration: {
      title: "Calibration des seuils",
      hint: "Rejoue le rapprochement sur les échantillons validés du modèle actif, références et tests sur des clips distincts. Chaque test est aussi rejoué sans la Référence de sa personne, comme une voix inconnue : il doit être refusé. Rien n’est appliqué sans votre action.",
      noGroup: "Aucune empreinte : rien à mesurer.",
      activeMode: "{mode} (mode actif)",
      figures:
        "{tests} tests, {persons} personnes mesurées ; {same} scores même personne, {other} scores autre personne.",
      distribution: "Distribution des scores",
      scoreColumn: "Score",
      sameColumn: "Même personne",
      otherColumn: "Autre personne",
      sweep: "Balayage du seuil automatique",
      thresholdColumn: "Seuil automatique",
      automaticColumn: "Automatiques",
      errorsColumn: "Erreurs",
      toVerifyColumn: "À vérifier",
      unknownColumn: "Inconnus reconnus à tort",
      current:
        "Aux seuils appliqués : {automatic} automatiques, {errors} erreurs, {toVerify} à vérifier ; {unknown} inconnus simulés sur {tests} reconnus à tort ({rate}).",
      noCurrent:
        "Aucun seuil appliqué pour ce mode : pas de chiffres aux seuils appliqués.",
      applied:
        "Appliqués pour ce mode : suggestion {suggestion}, automatique {automatic}, marge {margin}.",
      noneApplied:
        "Aucun seuil appliqué pour ce mode : dans ce mode, le modèle ne fait que des suggestions.",
      proposal:
        "Proposition : suggestion {suggestion}, automatique {automatic}, marge {margin}. Sur la mesure : {automaticCount} automatiques, {errors} erreurs, {toVerify} à vérifier, {unknown} inconnus simulés sur {tests} reconnus à tort ({rate}).",
      rule: "Seuil automatique : le plus bas qui garde la précision minimale des critères d’activation sans reconnaître aucun inconnu simulé. Suggestion : 95 % des scores même personne au-dessus. Marge : couvre 95 % des confusions mesurées.",
      tooFew:
        "Effectifs trop faibles pour proposer des seuils : {tests} tests et {persons} personnes, il en faut au moins {minTests} et {minPersons}.",
      noSafe:
        "Aucun seuil ne garde la précision minimale sans reconnaître d’inconnu simulé : pas de proposition.",
      apply: "Appliquer cette proposition au modèle",
      applyInactive: "Appliquer cette proposition au mode {mode}",
      otherMode:
        "Mode non actif : les seuils appliqués pour lui ne prennent effet que lorsqu’il devient le mode de score actif.",
    },
    matching: "Rapprochement vocal",
    matchingHint:
      "Seuls les échantillons validés par un humain servent de références. Les seuils appartiennent à un modèle d’empreinte et à un mode de score, et ne changent que par l’action d’un administrateur.",
    autoThreshold: "Seuil d’attribution automatique",
    suggestionThreshold: "Seuil de suggestion",
    margin: "Marge d’ambiguïté",
    candidates: "Nombre maximal de candidates",
    saveThresholds: "Enregistrer les seuils",
    rematch: "Rapprocher de nouveau les voix",
    rematched:
      "{count} voix examinées : {automatic} automatiques, {suggestion} suggestions, {ambiguous} ambiguës, {unknown} inconnues.",
    automation: "Attribution automatique des voix",
    enabled: "Activée",
    disabled: "Désactivée",
    measureHint:
      "La mesure utilise des clips distincts des références et ne garantit pas la qualité d’identification.",
    notMeasured: "Non mesurée",
    precision: "Précision mesurée : {value}",
    confirmed: "Confirmations : {value}",
    tests: "Tests : {test} ; références : {reference} ; écartés : {excluded}",
    coverage: "Couverture simulée : {value}",
    library:
      "Bibliothèque : {automatic} automatiques ou éligibles, {pending} à vérifier, {validated} validées, {microphone} pistes micro.",
    perPerson: "Précision par Personne",
    references: "Références",
    testsColumn: "Tests",
    predictions: "Attributions automatiques simulées",
    precisionColumn: "Précision",
    proposed:
      "Les critères sont atteints ; vous pouvez activer l’attribution automatique.",
    minPrecision: "Précision minimale",
    minConfirmations: "Confirmations minimales",
    saveCriteria: "Enregistrer les critères d’activation",
    force: "Activer malgré des critères non atteints",
    enable: "Activer l’attribution automatique",
    enabledEvent: "Activation",
    disabledEvent: "Désactivation",
    forcedEvent: "Critères non atteints",
  },
  voiceScreen: {
    measured: "Précision mesurée",
    autoHint:
      "Jamais activée d’elle-même : vous seul·e l’activez, après confirmation. Les validations humaines ne sont jamais écrasées.",
    autoSuspended:
      "L’attribution automatique est suspendue pour le modèle d’empreinte actif : aucun seuil ne lui a été appliqué, il ne produit que des suggestions. Mesurez et appliquez ses seuils dans les réglages avancés.",
    enableTitle: "Activer l’attribution automatique ?",
    enableText:
      "Les voix reconnues avec assez de confiance seront attribuées sans vous demander. Vous pouvez la désactiver à tout moment.",
    enableMeasure: "Précision mesurée : {value}.",
    failedOn:
      "{worker} : l’installation de {model} a échoué. La cause et la reprise sont dans l’onglet Workers.",
    blockedOn:
      "{worker} : l’ordre pour {model} n’avance pas. L’onglet Workers dit quoi faire.",
    noWorker: "Aucun Worker : installez-en un pour analyser les voix.",
    noneReady: "Aucun Worker n’a la voix prête : les travaux vocaux attendent.",
    offline: "{count} Worker(s) hors ligne.",
    pending: "{count} travail(aux) vocal(aux) en attente d’un Worker prêt.",
    autoThresholdHint:
      "Similarité au-dessus de laquelle une voix est attribuée automatiquement (si activée).",
    suggestionHint:
      "Similarité au-dessus de laquelle une personne vous est suggérée à confirmer.",
    marginHint:
      "Écart minimal avec le deuxième candidat, sinon la voix est ambiguë.",
    candidatesHint: "Nombre de personnes proposées pour une voix.",
    fingerprintSettings: "Empreintes vocales",
    fingerprintHint:
      "Snitch décide des empreintes utilisées d’après leur Parole nette, la parole qu’aucune autre voix ne recouvre. Enregistrer la règle requalifie toutes les empreintes déjà stockées, sans rien réanalyser, puis rapproche de nouveau les voix.",
    automationSettings: "Critères d’automatisation",
    precisionHint:
      "Précision mesurée requise avant que l’activation soit proposée.",
    confirmationsHint: "Confirmations humaines requises avant l’activation.",
    reset: "Rétablir les valeurs par défaut",
    resetTitle: "Rétablir ces réglages ?",
    resetText:
      "Les seuils de rapprochement, les réglages d’empreinte et les critères d’activation reviennent aux valeurs de l’installation. L’attribution automatique reste telle quelle.",
    resetConfirm: "Rétablir",
  },
  members: {
    lead: "Les comptes de cette installation, leur rôle et leurs clips.",
    delete: "Supprimer le membre",
    deleteTitle: "Supprimer ce membre ?",
    cancel: "Annuler",
    deleteConfirm: "Supprimer",
    deleteBody:
      "Supprimer {name} ? Son compte et ses sessions sont désactivés. Ses clips et l’historique des corrections sont conservés.",
    hide: "Masquer ses clips",
    edit: {
      action: "Modifier",
      title: "Modifier {name}",
      close: "Fermer",
      joined: "Inscrit le {date}",
      identity: "Identité",
      access: "Accès",
      security: "Connexion et sécurité",
      username: "Identifiant",
      usernameHint:
        "Sert à se connecter. Unique, sans distinction de casse, de 3 à 64 caractères.",
      displayName: "Nom affiché",
      displayNameHint:
        "Laisser vide pour utiliser le nom Discord ou l'identifiant.",
      language: "Langue",
      languageDefault: "Celle du navigateur",
      role: "Rôle",
      approved: "Compte approuvé",
      approvedHint:
        "Désactiver déconnecte le membre et remet le compte dans les inscriptions.",
      discordLinked: "Lié à Discord{name}",
      discordNone: "Aucun compte Discord lié.",
      unlinkDiscord: "Délier Discord",
      unlinkTitle: "Délier Discord ?",
      unlinkBody:
        "{name} ne se connectera plus avec Discord et devra utiliser son identifiant et son mot de passe.",
      noPassword:
        "Ce compte n'a pas encore de mot de passe : définissez-en un avant de délier Discord.",
      resetPassword: "Définir un mot de passe temporaire",
      resetTitle: "Définir un mot de passe temporaire ?",
      resetBody:
        "Un nouveau mot de passe est généré pour {name} et affiché une seule fois. Son mot de passe actuel cesse de fonctionner et ses sessions sont fermées.",
      resetConfirm: "Générer",
      temporaryPassword: "Mot de passe temporaire de {name}",
      temporaryHint:
        "Affiché une seule fois. Transmettez-le au membre, qui devrait le changer depuis son compte.",
      copy: "Copier",
      copied: "Copié",
      revokeSessions: "Déconnecter partout ({count})",
      sessionsClosed: "Sessions fermées.",
      dangerTitle: "Supprimer le compte",
      dangerBody:
        "Désactive le compte et conserve ses clips et l'historique des corrections.",
      saved: "Modifications enregistrées.",
      save: "Enregistrer",
      noChanges: "Aucune modification à enregistrer.",
      readOnly: "Vous ne pouvez pas modifier ce compte.",
      selfNote:
        "C'est votre compte : votre rôle et votre approbation ne se changent pas ici.",
      subtitle: "{count} clips",
    },
    signupsLead:
      "Les demandes qui attendent une décision, puis les réglages d’accès.",
    pending: "Inscriptions en attente",
    settings: "Réglages",
    saved: "Modifications enregistrées.",
    approve: "Approuver {name}",
    refuse: "Refuser {name}",
    refuseTitle: "Refuser la demande d'accès de {name} ?",
    refuseBody:
      "Le compte en attente est supprimé et son nom redevient disponible. Cette action est définitive.",
    refuseCancel: "Annuler",
    noPending: "Aucune inscription en attente.",
    folderRequests: "Demandes de création de dossier",
    folderRequest: "{name} demande le dossier « {path} ».",
    folderApprove: "Approuver le dossier {path}",
    folderRefuse: "Refuser le dossier {path}",
    noFolderRequests: "Aucune demande de dossier en attente de décision.",
    accessSettings: "Paramètres des inscriptions et Discord",
    ownerOnly: "Seul le Super-administrateur peut modifier ces réglages.",
    requireApproval: "Exiger une approbation des inscriptions",
    discordId: "Identifiant de l’application Discord",
    discordSecret: "Secret de l’application Discord",
    secretKept: "Laissez vide pour conserver le secret actuel.",
    callback: "Adresse de retour Discord",
    bot: {
      title: "Bot Discord — Photos de profil",
      explain:
        "Un bot permet à Snitch de lire les photos de profil Discord des membres et de les actualiser toutes les 24 heures. Il ne lit que les profils publics. Une photo importée par un membre n’est jamais remplacée. Le token est indépendant des identifiants de connexion ci-dessus.",
      broken:
        "Le bot Discord ne fonctionne plus : les photos de profil ne sont plus actualisées. {cause}",
      state: "État",
      statusConnected: "Connecté",
      statusNotConfigured: "Non configuré",
      statusError: "Erreur",
      name: "Bot",
      lastSync: "Dernière synchronisation",
      lastSyncResult: "{date} : {refreshed} actualisés, {failed} en échec",
      running: "En cours…",
      never: "Jamais",
      token: "Token du bot",
      tokenKept:
        "Laissez vide pour conserver le token actuel. Il n’est jamais réaffiché.",
      connect: "Connecter le bot",
      replace: "Enregistrer le nouveau token",
      test: "Tester la connexion",
      disconnect: "Déconnecter",
      cancel: "Annuler",
      disconnectTitle: "Déconnecter le bot ?",
      disconnectBody:
        "La synchronisation automatique s’arrête. Les photos déjà téléchargées sont conservées.",
      sync: "Synchroniser maintenant",
      syncStarted: "Synchronisation lancée.",
      connected: "Bot connecté.",
      disconnected: "Bot déconnecté.",
      testOk: "La connexion fonctionne.",
      ownerOnly: "Seul le Super-administrateur peut configurer le bot.",
    },
    unreadable: "Secrets à ressaisir : {names}",
    saveSettings: "Enregistrer les réglages",
    exportsLead: "Les données à sortir de Snitch.",
    correctedSegments: "Segments corrigés",
    secret: "Secret",
    masterSensitive:
      "Cette clé déchiffre tous les secrets enregistrés par Snitch. Ne l’affichez que pour la sauvegarder, à l’abri des regards.",
    masterShown: "La clé est affichée ci-dessous.",
    exportHint:
      "Télécharger les segments actuellement corrigés au format NDJSON.",
    exportSegments: "Télécharger les segments corrigés",
    masterKey: "Clé maître",
    masterWarning:
      "Conservez cette clé séparément de la sauvegarde de la base. Elle ne récupère pas les secrets chiffrés avec une autre clé.",
    exportKey: "Exporter la clé maître",
  },
  personLinks: {
    intro:
      "Un utilisateur demande à lier son compte à une Personne ; approuver lie ce compte, en remplaçant toute liaison existante pour cette Personne.",
    empty: "Aucune demande en attente.",
    approve: "Approuver",
    approving: "Approbation…",
    refuse: "Refuser",
    refusing: "Refus…",
    approved: "Demande approuvée.",
    refused: "Demande refusée.",
  },
  closeAccount: {
    zone: "Zone sensible",
    title: "Supprimer mon compte",
    explanation:
      "Vos sessions seront fermées et vos clips deviendront privés. Les clips, corrections et leur historique restent conservés. La suppression du profil vocal est une action séparée.",
    protected: "Le Super-administrateur ne peut pas fermer ce compte.",
    open: "Supprimer mon compte",
    cancel: "Annuler",
    confirm: "Supprimer le compte",
    confirmHint:
      "Cette action désactive votre compte et ne peut pas être annulée depuis cette interface.",
    type: "Saisissez delete ou supprimer",
  },
  segmentEdit: {
    obsolete: "Corrections obsolètes ({count})",
    obsoleteHint:
      "Ces corrections appartiennent à une transcription remplacée. Elles ne s’appliquent plus et ne peuvent pas être restaurées.",
    obsoleteSegment: "Segment {index}, obsolète depuis le {date}",

    speakerBy: "Locuteur corrigé par {author} le {date}.",
    editText: "Modifier le texte",
    editSpeaker: "Modifier le locuteur",
    text: "Texte du segment",
    reason: "Motif (facultatif)",
    speaker: "Locuteur",
    inferred: "Locuteur déduit des tours de parole",
    speakerParts:
      "Ce segment est lu en {count} parts : la correction s’applique au segment entier, qui n’aura plus qu’une part.",
    textParts:
      "Ce segment est lu en {count} parts : un texte corrigé ne garde qu’une part, à la voix qui y parle le plus.",
    saveText: "Enregistrer le texte",
    saveSpeaker: "Enregistrer le locuteur",
    cancel: "Annuler",
    conflict: "Correction simultanée",
    conflictText: "Modifié par {author}. Texte actuel : {text}",
    unknown: "un autre utilisateur",
    keepDraft: "Conserver mon brouillon",
    discard: "Abandonner mon brouillon",
    original: "Original : {text}",
    restoreOriginal: "Restaurer l’original",
    restoreVersion: "Restaurer la version {version}",
    retranscribe: "Retranscrire",
    scheduled: "Transcription planifiée.",
    retranscribeTitle: "Remplacer les corrections ?",
    confirmRetranscribe: "Confirmer la retranscription",
    retranscribeWarning:
      "Cette opération remplacera {texts} correction(s) de texte et {speakers} de locuteur par {authors}. Elles resteront obsolètes dans l’historique.",
  },
  nav: {
    label: "Navigation principale",
    library: "Bibliothèque",
    search: "Recherche",
    people: "Personnes",
    peopleToProcess: "{count} voix à trancher",
    import: "Importer",
    queue: "File de tâches",
    back: "Retour",
    clip: "Clip",
    tabClips: "Clips",
    tabQueue: "File",
    more: "Plus",
  },
  notifications: {
    bell: "Notifications",
    bellUnread: "Notifications, {count} non lues",
    title: "Notifications",
    pending: "{count} à traiter",
    empty: "Aucune notification.",
    loadFailed: "Impossible de charger les notifications.",
    speakerReview: "{count} voix à vérifier dans {clip}",
    speakerReviewOne: "1 voix à vérifier dans {clip}",
    speakerReviewResolved: "Voix vérifiées dans {clip}",
    resolved: "Résolue",
    unread: "Non lue",
    markRead: "Marquer comme lue",
    markUnread: "Marquer comme non lue",
    markAllRead: "Tout marquer comme lu",
    remove: "Retirer de l’historique",
    history: "Historique",
    actions: "Actions",
    removeFailed: "Cette notification n’a pas pu être retirée.",
    viewAll: "Voir toutes les notifications",
    filters: "Filtrer les notifications",
    filterAll: "Toutes",
    filterUnread: "Non lues",
    filterActions: "Actions à traiter",
    filterErrors: "Erreurs",
    unreadCount: "{count} non lues",
    actionsCount: "{count} actions à traiter",
    actionVerify: "Vérifier les voix",
    removeResolved: "Retirer les notifications résolues",
    showMore: "Afficher plus ({shown} sur {total})",
    emptyFiltered: "Aucune notification ne correspond à ce filtre.",
    activeList: "Notifications actives",
    historyList: "Notifications résolues",
    live: "Mises à jour en direct",
    polling:
      "Les mises à jour en direct sont suspendues, actualisation régulière.",
    forbidden: "Votre accès aux notifications a pris fin. Reconnectez-vous.",
    incidentWorker:
      "Aucun worker compatible n’est disponible : {count} jobs attendent",
    incidentProvider:
      "Le service de traitement est indisponible ({count} jobs concernés)",
    incidentModel:
      "Un modèle requis est absent du worker ({count} jobs concernés)",
    incidentJob: "{count} jobs en échec à l’étape {step}",
    incidentBlockedMismatch:
      "{count} jobs ne peuvent pas démarrer : aucun worker n’a validé la configuration de transcription actuelle",
    incidentBlockedNotValidated:
      "{count} jobs ne peuvent pas démarrer : la configuration de transcription a échoué à son test sur les workers",
    incidentBlockedNotClaiming:
      "{count} jobs ne peuvent pas démarrer : un worker est en ligne mais ne réclame plus de tâches",
    incidentGeneric:
      "Un incident technique ralentit le traitement. Les administrateurs ont été prévenus.",
    incidentResolved: "Incident technique résolu",
    folderApproved: "Votre demande de dossier « {path} » a été approuvée.",
    folderRefused: "Votre demande de dossier « {path} » a été refusée.",
    accountRequest: "Nouvelle demande d'accès de {name}",
    accountApproved: "Demande d'accès de {name} approuvée",
    accountRefused: "Demande d'accès refusée",
    accountRequestAction: "Examiner la demande",
    incidentWorkerAction: "Vérifier le worker",
    incidentJobAction: "Voir les jobs",
  },
  notificationWebhook: {
    settings: "Webhook",
    broken:
      "La dernière livraison vers Discord a échoué. Envoyez un message de test ; s'il échoue aussi, remplacez l'adresse du webhook.",
    brokenAdmin:
      "La dernière livraison vers Discord a échoué. Prévenez le Super-administrateur, qui peut tester ou remplacer le webhook.",
    explain:
      "Snitch peut publier un court résumé de certaines notifications dans un salon Discord.",
    state: "État",
    notConfigured: "Non configuré",
    enabledHint: "Activé (webhook …{hint})",
    disabledHint: "Désactivé (webhook …{hint})",
    lastStatus: "Dernière livraison",
    status: {
      never: "Aucune pour l'instant",
      sent: "Envoyée",
      failed: "En échec",
      rate_limited: "Limitée par Discord, nouvel essai prévu",
    },
    queue: "File",
    queueCounts: "{pending} en attente, {failed} en échec sur 7 jours",
    ownerOnly: "Seul le Super-administrateur peut configurer le webhook.",
    url: "Adresse du webhook",
    urlHint:
      "À copier dans les paramètres du salon Discord (Intégrations > Webhooks). Elle est chiffrée et n'est plus jamais affichée.",
    urlKept:
      "Laisser vide pour conserver l'adresse actuelle ; en coller une nouvelle pour la remplacer.",
    enabled: "Envoyer les notifications sur Discord",
    categories: "Notifications à relayer",
    category: {
      access_requests: "Demandes d'accès",
      human_actions: "Voix à vérifier",
      worker_offline: "Worker hors ligne",
      job_failures: "Traitement en échec (job, service ou modèle)",
      job_blocked: "Traitement bloqué",
    },
    privacy:
      "Discord n'est qu'un relais : il ne donne jamais accès à Snitch, et chaque lien mène à une page qui demande une session. Seul un résumé expurgé est publié : jamais de nom, de clip, de transcription, de texte d'erreur, de média ni de jeton. Les décisions sur les dossiers ne sont jamais relayées.",
    save: "Enregistrer",
    saved: "Webhook enregistré.",
    test: "Envoyer un message de test",
    testOk: "Le message de test a été envoyé.",
    remove: "Supprimer le webhook",
    removeTitle: "Supprimer le webhook Discord ?",
    removeBody:
      "L'adresse est oubliée et les livraisons en attente sont abandonnées. Les notifications dans Snitch ne changent pas.",
    removed: "Webhook supprimé.",
    cancel: "Annuler",
    deliveries: "Livraisons récentes",
    noDeliveries: "Aucune livraison pour l'instant.",
    attempts: "Essais",
    delivery: {
      pending: "En attente",
      sent: "Envoyée",
      failed: "En échec",
      skipped: "Abandonnée",
    },
    audit: "Modifications",
    noAudit: "Aucune modification pour l'instant.",
    action: {
      created: "Webhook ajouté",
      rotated: "Adresse remplacée",
      updated: "Réglages modifiés",
      deleted: "Webhook supprimé",
      tested: "Message de test",
      auto_disabled: "Désactivé : Discord ne connaît plus ce webhook",
    },
  },
  header: {
    searchLabel: "Rechercher dans les transcriptions",
    searchPlaceholder: "Rechercher ce qui a été dit…",
    import: "Importer",
    accountMenu: "Menu du compte",
    history: {
      title: "Recherches récentes",
      available: "Recherches récentes : {count}. Flèche bas pour y accéder.",
      remove: "Retirer « {query} » des recherches récentes",
      clear: "Vider l’historique",
      confirm: "Retirer toutes vos recherches récentes ?",
      cancel: "Annuler",
      confirmClear: "Vider",
      failed: "Vos recherches récentes n’ont pas pu être modifiées. Réessayez.",
    },
  },
  menu: {
    account: "Paramètres du compte",
    administration: "Administration",
    theme: "Thème",
    themeLight: "Clair",
    themeDark: "Sombre",
    themeSystem: "Système",
    language: "Langue",
    signOut: "Se déconnecter",
  },
  roles: {
    superAdmin: "Super-administrateur",
    admin: "Administrateur",
    user: "Utilisateur",
  },
  language: {
    en: "English",
    fr: "Français",
  },
  auth: {
    username: "Nom d’utilisateur",
    password: "Mot de passe",
    passwordHint: "12 à 256 caractères.",
    usernameHint: "3 à 64 caractères.",
    login: {
      title: "Connexion",
      lead: "Utilisez votre compte Snitch.",
      submit: "Se connecter",
      submitting: "Connexion…",
      toRegister: "Créer un compte",
    },
    register: {
      title: "Demander un compte",
      lead: "Choisissez un nom d’utilisateur et un mot de passe.",
      submit: "Demander l’accès",
      submitting: "Envoi…",
      toLogin: "Retour à la connexion",
    },
    discord: {
      button: "Continuer avec Discord",
      hint: "Vous serez redirigé vers Discord. Seule votre identité publique est demandée.",
    },
    languageChoice: "Langue",
  },
  notices: {
    registeredPending:
      "Votre demande est envoyée. Un administrateur doit l’approuver avant que vous puissiez vous connecter.",
    registeredActive: "Compte créé. Vous pouvez vous connecter.",
    pending:
      "Votre inscription Discord attend l’approbation d’un administrateur.",
    discordLinked: "Votre identité Discord est liée à votre compte.",
    dismiss: "Fermer ce message",
  },
  connection: {
    title: "Snitch est injoignable",
    body: "Le serveur ne répond pas. Vérifiez qu’il fonctionne, puis réessayez.",
    notice:
      "Rien ne peut être enregistré pour l’instant. Ce que vous écrivez reste ici, et Snitch continue d’essayer.",
    retry: "Réessayer",
  },
  setup: {
    title: "Configurer Snitch",
    huggingface: {
      title: "Token Hugging Face (facultatif)",
      lead: "Utile seulement pour télécharger les modèles vocaux. Enregistré une fois, chiffré, puis transmis à vos Workers autorisés. Vous pouvez aussi l’ajouter plus tard dans Administration, Voix.",
      field: "Token Hugging Face",
      hint: "Commence par hf_. Affiché une seule fois, puis masqué définitivement.",
      ownerOnly: "Seul le Super-administrateur peut enregistrer le token.",
      saved:
        "Token enregistré. Les Workers le reçoivent à leur prochain contact.",
    },
    lead: "Créez d’abord le compte Super-administrateur. Le reste est facultatif, et rien ne démarre sans votre accord.",
    stepOf: "Étape {step} sur {total}",
    stepsLabel: "Étapes de la configuration",
    steps: {
      code: "Code d’installation",
      admin: "Super-administrateur",
      discord: "Discord",
      semantic: "Recherche sémantique",
      transcription: "Serveur de transcription",
      worker: "Premier Worker",
      huggingface: "Token Hugging Face",
      import: "Import de vidéos",
      summary: "Récapitulatif",
    },
    tags: {
      optional: "Facultatif",
      skipped: "Passée",
      done: "Faite",
      todo: "À faire",
    },
    where: {
      discord: "Administration, Inscriptions",
      semantic: "Administration, Recherche sémantique",
      huggingface: "Administration, Voix",
      worker: "Administration, Workers",
      transcription: "Administration, Transcription",
      import: "la page Importer",
    },
    back: "Retour",
    continue: "Continuer",
    skip: "Passer pour l’instant",
    saveContinue: "Enregistrer et continuer",
    saving: "Enregistrement…",
    completed: "Cette étape est terminée. Elle ne sera pas rejouée.",
    code: {
      title: "Saisissez le code d’installation",
      lead: "Il prouve que vous gérez le serveur. Le code n’est jamais affiché dans cette interface.",
      where: "Lisez-le dans les journaux du serveur",
      whereHint:
        "Lancez cette commande et copiez le code de la ligne qui donne l’adresse et le code. Il est valable 15 minutes et ne sert qu’une fois.",
      label: "Code d’installation",
      invalid:
        "Ce code est faux ou a expiré. Relisez les journaux et copiez le code de la dernière ligne. Si 15 minutes sont passées, redémarrez l’application (docker compose restart app) pour en obtenir un nouveau.",
      checking: "Vérification…",
    },
    admin: {
      title: "Créez le Super-administrateur",
      lead: "Ce compte est le propriétaire de l’installation : il ne peut être ni rétrogradé, ni supprimé, ni fermé. Vous pourrez ajouter d’autres administrateurs plus tard.",
      confirm: "Confirmer le mot de passe",
      mismatch: "Les deux mots de passe ne correspondent pas.",
      submit: "Créer le compte",
      submitting: "Création…",
      codeLost:
        "Le code d’installation n’est plus valide. Revenez en arrière, relisez les journaux et saisissez le nouveau code : ce que vous avez saisi ici est conservé.",
    },
    discord: {
      title: "Connexion avec Discord",
      lead: "Permettez la connexion avec Discord. Vous utilisez votre propre application Discord : rien n’est partagé avec personne. Les comptes locaux fonctionnent dans tous les cas.",
      appId: "Identifiant de l’application",
      secret: "Secret de l’application",
      secretHint: "Conservé chiffré. Il n’est plus jamais affiché.",
      secretKept: "Laissez vide pour garder le secret actuel.",
      returnUrl: "Adresse de retour à enregistrer dans Discord",
      returnUrlHint:
        "Ajoutez cette adresse aux redirections de votre application Discord.",
      already: "Discord est déjà configuré.",
      ownerOnly:
        "Seul le Super-administrateur peut configurer Discord. Passez cette étape et demandez-lui de le faire depuis l’administration.",
    },
    semantic: {
      title: "Recherche sémantique",
      lead: "Cherchez par le sens, pas seulement par les mots exacts. La recherche plein texte fonctionne sans, et rien n’est indexé tant que vous ne le demandez pas.",
      status: "État",
      url: "Adresse du service d’embeddings",
      model: "Modèle d’embeddings",
      test: "Tester",
      testing: "Test en cours…",
      save: "Enregistrer",
      notValidated: "Non validé",
      validated: "Validé",
      tested:
        "Service joignable, vecteurs de {dimensions} dimensions reçus. Rien n’est encore enregistré : appuyez sur Enregistrer pour appliquer.",
      expired: "La validation a expiré. Testez à nouveau avant d’enregistrer.",
      saved: "Réglages de la recherche sémantique enregistrés.",
      environment:
        "Cette valeur est définie par le déploiement et reste prioritaire.",
      ownerOnly: "Seul le Super-administrateur peut modifier ces réglages.",
      counts:
        "Segments indexés : {done} · tâches en attente : {pending} · segments corrigés à réindexer : {reindex}",
      candidate:
        "Construction de l’index pour {model} : {pending} tâches en attente.",

      active: "Active · {model}",
      inactive: "Non configurée",
      howTo:
        "Le service d’embeddings fait partie du déploiement, mais son modèle se choisit dans les variables du déploiement. Pour l’activer, indiquez le modèle, rendez-le disponible, puis redémarrez l’application.",
      howToHint:
        "Remplacez le modèle par celui de votre choix. Vous pouvez aussi le faire plus tard.",
    },
    transcription: {
      title: "Serveur de transcription (facultatif)",
      lead: "Snitch n’héberge pas le modèle de transcription : chaque Worker appelle un serveur compatible. Choisissez-le maintenant, ou plus tard dans Administration, Transcription.",
      choice: "Votre serveur de transcription",
      existing: "Utiliser un serveur existant",
      existingHint:
        "Recommandé si vous avez déjà Speaches ou un autre serveur compatible OpenAI.",
      install: "Installer mon serveur de transcription",
      installHint:
        "Un guide pour Speaches, avec des commandes que vous exécutez vous-même.",
      later: "Configurer plus tard",
      laterHint:
        "Rien n’est installé ni simulé : la transcription reste non configurée jusqu’au choix d’un serveur.",
      address: "Adresse du serveur",
      addressHint:
        "URL de base, par exemple http://192.168.1.20:8000. Snitch ajoute /v1/….",
      configured:
        "Un serveur de transcription est déjà configuré : {endpoint}, modèle {model}. Il est conservé ; modifiez-le dans Administration, Transcription.",
    },
    worker: {
      title: "Créez votre premier Worker",
      lead: "Un Worker transcrit les clips et analyse les voix sur votre propre machine. Indiquez son serveur Whisper et votre jeton Hugging Face : Snitch prépare ses fichiers de déploiement.",
    },
    import: {
      title: "Importez vos premières vidéos",
      lead: "Envoyez des clips depuis le navigateur, ou indexez toutes les vidéos déjà présentes dans votre racine vidéo. Un transfert interrompu peut être repris.",
      nothing:
        "Rien n’est scanné ni traité sans votre demande. Vous pourrez importer des vidéos plus tard depuis la page Importer.",
    },
    summary: {
      title: "Récapitulatif",
      lead: "Voici où en est l’installation. Ce que vous avez passé peut être terminé plus tard.",
      leadDone: "Tout est configuré.",
      caption: "État de chaque étape de la configuration",
      finishIn: "À terminer dans {where}",
      banner:
        "Un bandeau « Finir la configuration » vous rappellera ce qui reste, jusqu’à ce que vous le fermiez.",
      open: "Ouvrir la bibliothèque",
    },
    banner: {
      label: "Configuration",
      title: "Finir la configuration",
      body: "Des étapes facultatives restent à faire ({count}). Reprenez là où vous vous étiez arrêté.",
      resume: "Reprendre la configuration",
      dismiss: "Masquer ce bandeau définitivement",
    },
  },
  account: {
    tabsLabel: "Paramètres du compte",
    tabs: { profile: "Profil", voice: "Ma voix" },
    profile: {
      displayName: "Pseudo affiché",
      displayNameHint: "Le nom affiché dans votre profil et le menu du compte.",
      loginHint:
        "Cet identifiant permet de vous connecter avec un mot de passe. 3 à 64 caractères.",
      identitySaved: "Profil enregistré.",
      saveIdentity: "Enregistrer le profil",
      saving: "Enregistrement…",
      securityTitle: "Mot de passe et connexion",
      passwordHint:
        "Saisissez votre mot de passe actuel pour en choisir un nouveau. Les autres sessions seront fermées.",
      firstPasswordHint:
        "Ajoutez un mot de passe pour vous connecter sans Discord. Vous pourrez ensuite délier Discord si vous le souhaitez.",
      currentPassword: "Mot de passe actuel",
      newPassword: "Nouveau mot de passe",
      confirmPassword: "Confirmer le nouveau mot de passe",
      passwordLength:
        "12 à 256 caractères. Vous pouvez coller un mot de passe ou utiliser votre gestionnaire.",
      passwordMismatch: "Les mots de passe ne correspondent pas.",
      passwordSaved:
        "Mot de passe enregistré. Les autres sessions ont été fermées.",
      changePassword: "Changer le mot de passe",
      setPassword: "Créer un mot de passe",

      identityTitle: "Compte",
      username: "Nom d’utilisateur",
      role: "Rôle",
      discordTitle: "Discord",
      discordBody:
        "Liez votre identité Discord à ce compte pour pouvoir vous connecter avec Discord. Le lien se fait avec ce compte uniquement, jamais par correspondance de pseudo. Cette action ouvre Discord.",
      discordLink: "Lier Discord",
      discordLinking: "Ouverture de Discord…",
      discordBadgeLinked: "Lié",
      discordBadgeNotLinked: "Non lié",
      discordIdentity: "Compte Discord : {name}",
      discordLinkedNoName: "Discord est lié à ce compte.",
      discordLinkFailedState:
        "Discord n’a pas été lié. Votre compte est inchangé.",
      discordUnlinkFailedState:
        "Discord est toujours lié : la déliaison a échoué.",
      discordUnlink: "Délier Discord",
      discordUnlinkConfirmTitle: "Délier Discord ?",
      discordUnlinkConfirmBody:
        "Vous ne pourrez plus vous connecter à ce compte avec Discord. Votre compte Snitch et vos clips seront conservés.",
      discordUnlinkConfirm: "Délier Discord",
      discordUnlinking: "Déliaison…",
      discordUnlinkBlocked:
        "Définissez un mot de passe local avant de délier Discord. C’est votre seul moyen de connexion actuellement.",
      discordUnlinked: "Discord a été délié.",
      discordDisabled:
        "La connexion Discord n’est pas activée sur cette instance. Un administrateur peut l’activer.",
      preferencesTitle: "Préférences",
      language: "Langue",
      languageHint:
        "Conservée dans votre compte : elle vous suit sur vos autres appareils.",
      languageSaved: "Langue enregistrée.",
      languageNotSaved:
        "Langue changée ici, mais votre compte n’a pas pu la conserver.",
      avatar: {
        title: "Photo de profil",
        choose: "Choisir une photo (JPEG ou PNG)",
        hint: "L’image sera recadrée au centre en carré.",
        remove: "Retirer la photo",
        updated: "Photo de profil mise à jour.",
        refreshed: "Photo Discord actualisée.",
        working: "En cours…",
        current: "Affichée : {source}.",
        sourceLegend: "Source de la photo",
        sourceDiscord: "votre photo Discord",
        sourceCustom: "votre propre photo",
        sourceNone: "vos initiales",
        optionDiscord: "Discord",
        optionCustom: "Ma photo",
        autoOn: "La synchronisation automatique avec Discord est activée.",
        autoOff: "La synchronisation automatique est désactivée.",
        refresh: "Actualiser la photo Discord",
        noBot:
          "Un administrateur n’a pas encore connecté le bot Discord : la photo Discord ne peut pas être récupérée.",
        noDiscordPicture:
          "Pas encore de photo Discord : vos initiales s’affichent.",
        customWins:
          "Une photo importée est toujours prioritaire : Discord ne la remplace jamais. Choisissez Discord pour y revenir.",
        tooLarge: "La limite est de 5 Mo.",
        failed:
          "Impossible de modifier la photo. Choisissez une image JPEG ou PNG (5 Mo et 16 mégapixels maximum).",
      },
    },
    voice: {
      title: "Ma voix",
      loading: "Chargement de votre voix…",
      noPersonTitle: "Pas de profil vocal",
      noPerson:
        "Aucune Personne n’est encore liée à votre compte. Vous pouvez demander à lier votre compte à une Personne existante ; un administrateur approuve ou refuse la demande.",
      identity: "Vous êtes la Personne {name}.",
      deleted:
        "Votre profil vocal est supprimé : Snitch ne vous reconnaît plus.",
      countsLabel: "Ma voix en chiffres",
      countSamples: "Échantillons vocaux validés",
      countVoices: "Voix",
      countClips: "Clips",
      clipsLink: "Voir mes clips",
      clipsHint: "Les clips où vous êtes identifié(e), dans la bibliothèque.",
      impactFailed:
        "Les chiffres de ce qui serait effacé n’ont pas pu être lus : la suppression est indisponible pour le moment. Rechargez la page pour réessayer.",
      deleteTitle: "Supprimer mon profil vocal",
      deleteEffects:
        "Supprimer votre profil vocal efface {samples} échantillon(s) vocal(aux) validé(s), {fingerprints} empreinte(s) vocale(s) et {attributions} attribution(s) faite(s) à votre nom. Vos voix redeviennent inconnues et plus personne ne peut vous attribuer une voix ensuite. Vos clips restent en place. Cette action est définitive.",
      deleteButton: "Supprimer mon profil vocal",
      confirmTitle: "Supprimer votre profil vocal ?",
      confirmBody:
        "Cela efface {samples} échantillon(s) vocal(aux) validé(s), {fingerprints} empreinte(s) vocale(s) et {attributions} attribution(s). Vos voix redeviennent inconnues. Vos clips restent en place. Cette action est définitive.",
      confirm: "Supprimer mon profil vocal",
      deleting: "Suppression…",
      keep: "Garder mon profil",
      done: "Profil vocal supprimé : {samples} échantillon(s), {fingerprints} empreinte(s) et {attributions} attribution(s) effacé(s).",
      linkTitle: "Lier mon compte à une Personne",
      linkSearch: "Rechercher une Personne",
      linkSearching: "Recherche…",
      linkNoMatches: "Aucune Personne ne correspond à cette recherche.",
      linkMore:
        "{shown} Personnes affichées sur {total}. Tapez davantage du nom pour affiner la recherche.",
      linkMessage: "Message (facultatif)",
      linkMessageHint:
        "Expliquez à l’administrateur pourquoi cette Personne est bien vous.",
      linkButton: "Demander la liaison",
      linkRequesting: "Envoi…",
      linkPending:
        "Votre demande pour {name} attend la décision d’un administrateur.",
      progressLabel: "Avancement de votre demande",
      stepSent: "Demande envoyée",
      stepReview: "Validation par un administrateur",
      stepIdentified: "Voix identifiée",
      stepDone: "terminée",
      stepCurrent: "en cours",
      stepTodo: "à venir",
      linkCancel: "Annuler la demande",
      linkCancelling: "Annulation…",
      linkCancelled: "Demande annulée.",
      linkRefused:
        "Votre demande pour {name} a été refusée par un administrateur. Rien n’a été lié. Vous pouvez en refaire une, pour cette Personne ou une autre.",
      unlinkTitle: "Délier mon compte de cette Personne",
      unlinkBody:
        "Le déliement retire uniquement l’association. La Personne, ses voix et ses clips ne sont pas supprimés. Vous perdez les chiffres de cet onglet et la suppression du profil vocal ; un administrateur peut lier un autre compte.",
      unlinkButton: "Délier mon compte de cette Personne",
      unlinking: "Déliement…",
      unlinkConfirmTitle: "Délier {name} ?",
      unlinkLoseTitle: "Ce que vous perdez",
      unlinkLose:
        "Votre compte ne sera plus la Personne {name} : plus de chiffres ni de clips « Ma voix » ici, et plus le droit de supprimer vous-même le profil vocal.",
      unlinkKeepTitle: "Ce qui reste",
      unlinkKeep:
        "La Personne {name}, ses {voices} voix et vos {clips} clip(s) ne sont pas supprimés, ni les attributions.",
      unlinkConfirm: "Délier",
      unlinked: "Compte délié.",
    },
  },
  pages: {
    comingSoon: "Cet écran est indisponible.",
    library: {
      title: "Bibliothèque",
    },
    search: { title: "Recherche" },
    people: { title: "Personnes" },
    import: { title: "Importer" },
    account: { title: "Paramètres du compte" },
    admin: { title: "Administration" },
    forbidden: {
      title: "Réservé aux administrateurs",
      body: "Votre compte ne peut pas ouvrir cet écran.",
    },
    notFound: {
      title: "Page introuvable",
      body: "Cette adresse ne correspond à aucun écran.",
      back: "Retour à la bibliothèque",
    },
  },
  benchmark: {
    run: {
      lead: "Comparez des modèles sur vos propres clips avant de choisir celui utilisé en production.",
      corpusTitle: "1 · Corpus de clips annotés",
      corpusLead:
        "Des clips qu’un humain a validés ou relus. Le même corpus sert à toutes les étapes et il est figé à sa création.",
      corpusNone:
        "Aucun corpus pour l’instant. Créez-en un à partir de clips qui ont des voix validées ou une transcription relue.",
      corpusClips: "{test} clips de test · {reference} clips de référence",
      corpusPersons: "{persons} Personnes · {minutes} min",
      corpusCertified: "{count} certifiés relus en entier",
      corpusSourcesProduction: "Référence : production, corrigée",
      corpusSourcesImport: "Référence : importée (STM/RTTM)",
      corpusLabel: "Corpus",
      createCorpus: "Créer un corpus",
      stageTitle: "2 · Étape à mesurer",
      stageLabel: "Étape",
      stageSoon: "Bientôt",
      stageNotInCorpus: "Ce corpus ne permet pas de mesurer cette étape.",
      modelsLead:
        "Choisissez 2 à 4 modèles. Chacun tourne sur les mêmes clips.",
      modelsLabel: "Modèles à comparer",
      modelReady: "Prêt sur {ready} Worker(s) sur {total}",
      modelNowhere:
        "Prêt sur aucun Worker : installez-le d’abord dans Administration, Voix.",
      modelActive: "Actif",
      modelUnchecked: "Vérifié par un Worker au démarrage de la tâche.",
      modelServiceReady:
        "Transcription configurée sur {ready} Worker(s) sur {total}",
      addModel: "Ajouter un modèle par son nom",
      addModelHelp:
        "Seul un Worker joint le service de transcription : ses modèles ne peuvent pas être listés ici. Saisissez le nom tel que le service le liste ; un nom inconnu échoue sur le Worker.",
      addModelButton: "Ajouter",
      modelsEmpty:
        "Aucun modèle de cette étape n’est disponible dans le catalogue.",
      launchTitle: "3 · Lancer",
      launchSummary: "{models} modèles sur {clips} clips",
      noProduction:
        "Aucune modification de la production, des corrections humaines, des validations ni du modèle actif.",
      launch: "Lancer le benchmark",
      launching: "Lancement…",
      needCorpus: "Choisissez un corpus.",
      needModels: "Choisissez au moins 2 modèles.",
      alreadyRunning:
        "Un benchmark est déjà en cours : attendez sa fin ou annulez-le d’abord.",
      runningTitle: "Benchmark en cours · {corpus}",
      progress: "{done} tâches terminées sur {total}",
      progressLabel: "Progression du benchmark",
      failedTasks: "{count} tâches en échec",
      taskErrors: "Erreurs des tâches",
      workersWork:
        "Les tâches sont traitées par les Workers. La production n’est pas modifiée.",
      cancel: "Annuler le benchmark",
      cancelTitle: "Annuler le benchmark ?",
      cancelBody:
        "Les tâches non terminées sont annulées. Aucun résultat ne sera enregistré pour ce run. La production n’est pas touchée.",
      cancelKeep: "Le laisser tourner",
      cancelling: "Annulation…",
      loadFailed: "Les données du benchmark n’ont pas pu être chargées.",
      retry: "Réessayer",
      loading: "Chargement…",
      started: "Benchmark lancé.",
      chainsLead:
        "Composez 2 à 4 chaînes. Une chaîne associe un modèle de diarisation (qui parle quand) et un modèle de transcription (ce qui est dit) : le benchmark mesure qui a dit quoi.",
      chainLabel: "Chaîne {n}",
      chainDiarization: "Modèle de diarisation",
      chainTranscription: "Modèle de transcription",
      chainPick: "Choisir un modèle",
      chainProduction: "production",
      chainAdd: "Ajouter une chaîne",
      chainRemove: "Retirer la chaîne {n}",
      chainRemoveShort: "Retirer",
      chainsRange: "{min} à {max} chaînes, toutes différentes.",
      chainDuplicate:
        "Même paire que la chaîne {n} : une paire n’est mesurée qu’une fois.",
      modelNowhereShort: "prêt sur aucun Worker",
      needCompleteChains:
        "Choisissez pour chaque chaîne un modèle de diarisation prêt sur un Worker et un modèle de transcription.",
      needDistinctChains:
        "Deux chaînes sont la même paire : modifiez-en une ou retirez-la.",
      launchSummaryChains: "{chains} chaînes sur {clips} clips",
      stageNames: {
        fingerprint: "Empreinte vocale",
        transcription: "Transcription",
        diarization: "Diarisation",
        e2e: "Bout en bout",
      },
      stageHints: {
        fingerprint: "Reconnaître la bonne Personne à partir de sa voix.",
        transcription: "Mots mal transcrits, comparés au texte relu.",
        diarization: "Qui parle quand.",
        e2e: "La chaîne complète : qui a dit quoi, correctement ?",
      },
    },
    corpus: {
      title: "Créer un corpus de clips annotés",
      lead: "Seuls les clips partagés ayant une transcription ou une voix validée par un humain sont proposés. Rien n’est annoté en double : vos corrections et validations sont réutilisées.",
      name: "Nom",
      clip: "Clip",
      segments: "Segments corrigés",
      voices: "Voix validées",
      role: "Rôle",
      roleTest: "Test",
      roleReference: "Référence",
      roleNone: "Exclure",
      roleHelp:
        "Un clip de test est ce que l’on mesure ; un clip de référence enrôle les Personnes pour l’empreinte vocale. Un clip n’est jamais les deux.",
      reviewed: "Relu en entier",
      reviewedHelp:
        "Atteste qu’un humain a relu toute la transcription et les locuteurs de ce clip. Sans cela, le clip ne sert qu’à l’empreinte vocale.",
      stagesTitle: "Étapes que ce corpus permet de mesurer",
      stagesNote: "Indicatif : le serveur tranche à la création du corpus.",
      stageOk: "Mesurable",
      stageNo: "Non mesurable",
      needFingerprint:
        "Demande deux Personnes avec un clip de référence, chaque Personne testée étant enrôlée.",
      needTranscription:
        "Demande un clip de test certifié relu en entier, avec une transcription.",
      needDiarization:
        "Demande un clip de test certifié avec une voix validée.",
      needE2e: "Demande les trois étapes ci-dessus.",
      bias: "Le texte de référence et les bornes des locuteurs viennent du pipeline de production, corrigé par des humains : le modèle de production est avantagé dans les résultats de transcription et de diarisation.",
      importTitle: "Importer une référence",
      importHelp:
        "Remplace la référence de production de ce clip par des fichiers écrits à la main ; le clip compte alors comme certifié. Les locuteurs sont des noms libres, pas des Personnes. La piste est celle de la transcription du clip.",
      importStm: "Fichier STM (texte)",
      importRttm: "Fichier RTTM (tours de parole)",
      importRemove: "Retirer {file}",
      importSize: "{kb} Ko",
      importUnreadable: "Ce fichier n’a pas pu être lu.",
      importTooBig: "Les fichiers importés dépassent 2 Mo au total.",
      empty: "Aucun clip n’a encore de transcription ou de voix validée.",
      create: "Créer le corpus",
      creating: "Création…",
      cancel: "Annuler",
      close: "Fermer",
      none: "aucune",
      created: "Corpus créé.",
      loadFailed: "Les clips n’ont pas pu être chargés.",
    },
    activation: {
      title: "Utiliser {model} en production ?",
      current: "Modèle en production",
      target: "Nouveau modèle",
      none: "aucun",
      already: "Ce modèle est déjà celui de la production.",
      newWorkOnly: "Seul le travail à venir utilise le nouveau modèle.",
      noReanalysis:
        "Rien n’est réanalysé et rien n’est planifié : les clips déjà analysés gardent leur résultat.",
      humanWork:
        "{clips} clips ont été analysés avec l’ancien modèle ; {human} portent des corrections ou validations humaines.",
      workers: "Prêt sur {count} Worker(s).",
      noWorker:
        "Aucun Worker ne détient ce modèle : il ne peut pas encore être activé.",
      understood:
        "Je comprends que cela change le modèle pour le travail à venir seulement, et que rien n’est réanalysé.",
      confirm: "Utiliser en production",
      confirming: "Changement…",
      done: "Le modèle de production a changé.",
      reanalysisLater:
        "Pour refaire les clips déjà analysés, la réanalyse est une action à part : elle demande sa propre confirmation.",
      openReanalysis: "Ouvrir l’écran de réanalyse",
      button: "Utiliser en production…",
      fingerprintNote:
        "Le modèle d’empreinte change par sa propre transition dans Administration, Voix : elle montre l’impact et conserve les Personnes et validations.",
    },
    results: {
      lead: "Ce que chaque benchmark a mesuré, et la place des meilleurs modèles face à la production.",
      derChart: "Taux d’erreur de diarisation (plus bas = meilleur)",
      cpwerChart:
        "Taux d’erreur de mots avec attribution des locuteurs, cpWER (plus bas = meilleur)",
      noteE2e:
        "Chaque segment transcrit prend le locuteur dont les tours le recouvrent le plus, puis, pour le cpWER au mot, chaque mot ; les mots de chaque locuteur sont ensuite comparés au texte relu, les locuteurs étant associés à ceux de la référence de façon à minimiser les erreurs. Le cpWER voit ce que le WER ne voit pas : un bon texte donné au mauvais locuteur. Ces chiffres décrivent ce corpus, pas une garantie.",
      noteDiarization:
        "Les locuteurs du modèle sont anonymes : on les associe aux locuteurs de référence par l’affectation qui maximise leur temps de parole commun. Une tolérance de 0,25 s est accordée autour de chaque borne de référence. Les taux sont cumulés sur les clips. Ces chiffres décrivent ce corpus, pas une garantie.",
      werChart: "Taux d’erreur de mots (plus bas = meilleur)",
      noteTranscription:
        "Le WER et le CER sont calculés après passage en minuscules et retrait de la ponctuation ; les accents comptent. Les taux sont cumulés sur les clips : un long clip pèse plus. Ces chiffres décrivent ce corpus, pas une garantie.",
      summaryTitle: "Meilleur modèle par étape",
      summaryLead:
        "D’après le dernier benchmark terminé de chaque étape. Le meilleur modèle d’une étape n’est pas forcément la meilleure chaîne : vérifiez une combinaison avec un benchmark bout en bout.",
      noBenchmark: "Aucun benchmark pour l’instant.",
      run: "Lancer un benchmark",
      inProduction: "Déjà en production",
      differs: "Différent de la production ({model})",
      ahead: "{gap} points devant {other}.",
      history: "Historique",
      historyLead: "Les 100 derniers benchmarks.",
      empty: "Aucun benchmark n’a encore été lancé.",
      detail: "Détail",
      back: "Retour à l’historique",
      partial: "Partiel",
      states: {
        running: "En cours",
        completed: "Terminé",
        failed: "Échec",
        cancelled: "Annulé",
      },
      partialNote:
        "{model} : {scored} mesurées sur {total}. Ses chiffres ne sont pas comparables aux autres.",
      failedNote: "Aucun résultat n’a été produit.",
      taskErrors: "Erreurs des tâches",
      waiting:
        "Le benchmark est encore en cours : cette page se met à jour toute seule.",
      comparison: "Comparaison",
      model: "Modèle",
      bestMark: "▲ meilleure valeur de la colonne.",
      note: "Chaque modèle a son propre seuil : les scores bruts de modèles différents ne se comparent pas. Ces chiffres décrivent ce corpus, pas une garantie.",
      tableNote:
        "Les faux positifs et faux négatifs sont pris au seuil EER propre au modèle ; une mauvaise Personne acceptée compte pour les deux. Le temps écoulé inclut l’attente en file ; la durée des tâches et la mémoire GPU de chaque modèle sont dans « Coût par modèle ».",
      voiceSeparation: {
        title: "Séparation des voix",
        lead: "Sur les clips certifiés dont la référence contient un Chevauchement, la même chaîne sans puis avec les mots que la séparation ajoute.",
        tooFew:
          "Effectifs trop faibles pour conclure : {clips} clips avec Chevauchement mesurés, il en faut au moins {min}.",
        verdict:
          "La séparation rend des paroles à {recovered} Locuteurs locaux sur {silent} restés sans paroles ; cpWER {before} → {after}, au prix de {added} mots ajoutés dont {absent} absents de la référence.",
        measure: "Mesure",
        without: "Sans séparation",
        with: "Avec séparation",
        silent: "Locuteurs locaux sans paroles",
        counts:
          "{clips} clips, {zones} zones séparées. Mots ajoutés : {added}, dont {absent} absents de la référence. Mots dupliqués entre deux sources : {duplicated}. Sources restées sans locuteur : {unattributed} sur {sources}.",
      },
      costs: {
        title: "Coût par modèle",
        tasks: "Tâches",
        inference: "Durée de la tâche",
        gpu: "Pic mémoire GPU",
        absent: "non remonté",
        note: "Remontés par le Worker pour ses tâches terminées de ce run : durée cumulée des tâches (hors téléchargement et préparation de l’audio ; pour une séparation, la transcription et l’empreinte des sources comprises) et pic de mémoire GPU allouée par PyTorch. « Non remonté » : un Worker plus ancien, une machine sans CUDA, ou une transcription faite par le service externe.",
      },
      eerChart: "Taux d’égale erreur (plus bas = meilleur)",
      separation: "Séparation des scores moyens",
      separationLead:
        "Score moyen d’une voix avec sa propre Personne (genuine) et avec les autres (impostor). Plus l’écart est grand, mieux le modèle sépare. Chaque modèle a sa propre échelle.",
      chartText: "Le tableau ci-dessus donne les mêmes valeurs en texte.",
      next: "Et ensuite ?",
      nextBody:
        "Tester n’active rien. Pour changer le modèle de production, utilisez le changement du modèle d’empreinte dans Administration, Voix : il montre l’impact et conserve les Personnes et validations.",
      openVoice: "Ouvrir Voix",
      loading: "Chargement…",
      notFound: "Ce benchmark n’existe pas.",
      infoLabel: "Définition : {metric}",
      genuine: "genuine",
      impostor: "impostor",
      scoring: {
        title: "Score :",
        modes: {
          cumulative: "Référence cumulative",
          best_sample: "Meilleur échantillon",
          centroid: "Centroïde (ancien)",
        },
        current:
          "{mode} (version {modeVersion}, un échantillon pèse au plus {cap}), règle d’éligibilité version {ruleVersion} : comparable dès {comparable}, contributive dès {contributive}, saturation au plus {clipped}. Noté comme la production : un seuil lu ici vaut pour la production sous ce mode et cette règle.",
        legacy:
          "{mode} : moyenne non pondérée des empreintes de référence, retenues par les seuils du pipeline épinglé. Ses seuils ne valent pas pour le score de production actuel.",
      },
    },
    metrics: {
      cpwer: {
        name: "cpWER",
        help: "Taux d’erreur de mots avec attribution des locuteurs : part des mots faux, manquants ou donnés au mauvais locuteur, après association des locuteurs du modèle à ceux de la référence. Chaque segment va en entier au locuteur qui le recouvre le plus (règle par segment). 0 % est parfait. Plus bas = mieux.",
      },
      cpwerWord: {
        name: "cpWER au mot",
        help: "Le même cpWER avec la règle au mot de la production : chaque mot va au locuteur dont les tours le recouvrent le plus. Plus bas que le cpWER par segment, la règle au mot rend mieux qui a dit quoi. « – » pour un run mesuré avant cette mesure. Plus bas = mieux.",
      },
      der: {
        name: "DER",
        help: "Diarization Error Rate : part de la parole de référence manquée, attribuée au mauvais locuteur ou inventée. Plus bas = mieux.",
      },
      missed: {
        name: "Parole manquée",
        help: "Parole de référence que le modèle n’a pas détectée. Plus bas = mieux.",
      },
      falseAlarm: {
        name: "Fausse alarme",
        help: "Parole détectée là où personne ne parle. Plus bas = mieux.",
      },
      confusion: {
        name: "Confusion",
        help: "Parole détectée mais attribuée au mauvais locuteur. Plus bas = mieux.",
      },
      wer: {
        name: "WER",
        help: "Word Error Rate : part des mots faux, ajoutés ou manquants par rapport au texte relu. 0 % = parfait. Plus bas = mieux.",
      },
      cer: {
        name: "CER",
        help: "Character Error Rate : comme le WER, mais par caractère. Plus fin pour les noms propres et les accents. Plus bas = mieux.",
      },
      eer: {
        name: "EER",
        help: "Equal Error Rate : le point où le modèle accepte à tort aussi souvent qu’il refuse à tort. Plus bas = mieux.",
      },
      thr: {
        name: "Seuil EER",
        help: "Score de ressemblance à partir duquel ce modèle accepte une voix. Propre à chaque modèle : il ne se compare pas d’un modèle à l’autre.",
      },
      top1: {
        name: "Top-1",
        help: "Part des voix dont la Personne la plus proche est la bonne. Plus haut = mieux.",
      },
      precision: {
        name: "Précision",
        help: "Quand le modèle nomme une Personne, part des fois où c’est la bonne. Plus haut = mieux.",
      },
      recall: {
        name: "Rappel",
        help: "Part des voix du test que le modèle reconnaît correctement. Plus haut = mieux.",
      },
      fp: {
        name: "FP",
        help: "Faux positifs : voix attribuées à la mauvaise Personne. Moins = mieux.",
      },
      fn: {
        name: "FN",
        help: "Faux négatifs : voix non reconnues ou mal nommées. Moins = mieux.",
      },
      coverage: {
        name: "Mesurées",
        help: "Voix réellement mesurées sur le total. Moins que le total = résultat partiel, non comparable.",
      },
      elapsed: {
        name: "Temps écoulé",
        help: "Durée entre la création et la fin des tâches, file d’attente comprise. Ce n’est pas une latence d’inférence.",
      },
    },
  },
  admin: {
    title: "Administration",
    menuLabel: "Sections de l’administration",
    attention: "À regarder",
    advanced: "Réglages avancés",
    retry: "Réessayer",
    fact: "{label} : {value}",
    stale:
      "Cet écran n’a pas pu être actualisé : ce qu’il montre n’est peut-être plus à jour.",
    groups: {
      machines: "Machines",
      analysis: "Analyse",
      library: "Bibliothèque",
      access: "Accès et sorties",
    },
    screens: {
      workers: "Workers",
      workerUpdates: "Mises à jour",
      transcription: "Transcription",
      vocabulary: "Vocabulaire",
      voice: "Voix",
      benchmark: "Benchmark",
      benchmarkResults: "Résultats du benchmark",
      semantic: "Recherche sémantique",
      folders: "Dossiers et Racine",
      metadata: "Dates et fuseau",
      members: "Membres",
      signups: "Inscriptions",
      personLinks: "Liens compte et personne",
      notifications: "Notifications Discord",
      exports: "Exports",
    },
  },
  renderFailure: {
    message:
      "Cet écran n’a pas pu s’afficher. Rechargez la page ; si cela persiste, signalez le message ci-dessous.",
  },
  workerUpdates: {
    lead: "Choisissez la version que chaque Worker doit faire tourner. Chaque Worker vérifie environ toutes les 10 minutes et se met à jour lui-même. Ne choisir aucune version désactive les mises à jour automatiques ; revenir à une version plus ancienne est un retour arrière.",
    strategyLegend: "Stratégie de mise à jour",
    strategy: {
      pinned: "Version fixe",
      latest: "Dernière version",
    },
    latestHelp:
      "Snitch suit la dernière version stable publiée du Worker et l’applique seule dès qu’une nouvelle apparaît. Jamais de retour en arrière automatique ; un Worker occupé attend la fin de ses jobs, et une version qui échoue est restaurée puis ignorée pendant 24 h.",
    latestDetected: "Dernière version stable détectée",
    effectiveVersion: "Version appliquée aux Workers",
    lastCheck: "Dernière vérification",
    neverChecked: "pas encore",
    checkFailed:
      "La dernière vérification du registre a échoué ; la dernière version valide est conservée.",
    disabledHelp: "Aucune mise à jour automatique.",
    targetLabel: "Version cible",
    none: "Aucune version",
    save: "Enregistrer la version cible",
    saved: "Version cible enregistrée.",
    imageLabel: "Image transmise aux Workers",
    catalogUnavailable:
      "La liste des versions publiées est indisponible. Saisissez la version à la main, par exemple v1.2.3.",
    noVersions:
      "Aucune version n’est encore publiée. Saisissez une version à la main dès qu’une existe.",
    compatibility:
      "Vérifiez que cette version fonctionne avec la version de Snitch que vous faites tourner. Snitch ne bloque pas une version.",
    empty: "Aucun Worker pour l’instant.",
    reports: "Dernier rapport de chaque Worker",
    version: "Version",
    states: {
      none: "Aucun rapport",
      idle: "À jour",
      pulling: "Téléchargement",
      restarting: "Redémarrage",
      updated: "Mis à jour",
      rolled_back: "Restauré",
      failed: "Échec",
    },
    causes: {
      image_pull_failed: "L’image n’a pas pu être téléchargée.",
      digest_unknown:
        "L’empreinte de l’image est inconnue ; elle n’a pas été lancée.",
      target_mismatch:
        "La cible n’est pas une image du dépôt de ce Worker. Si le dépôt est correct, ce Worker exécute un updater obsolète : générez une nouvelle commande d’installation et lancez-la une fois sur la machine du Worker (modèles et jeton conservés).",
      updater_update_failed:
        "L’updater n’a pas pu se mettre à jour ; il continue avec sa version actuelle.",
      unhealthy:
        "La nouvelle version a redémarré ou s’est arrêtée ; la précédente a été restaurée.",
      rollback_failed:
        "La nouvelle version a échoué et la précédente ne démarre pas. Vérifiez le Worker.",
    },
  },
  libraryIndex: {
    title: "Indexer toute la racine vidéo",
    lead: "Donnez à chaque vidéo de la racine sa fiche clip en une seule action, sans ouvrir les dossiers un par un. Les vidéos qui ont déjà un clip ne sont jamais retraitées. Rien ne démarre sans votre confirmation, et le travail continue si vous quittez cette page.",
    modeLegend: "Ce qu’il faut créer",
    mode: {
      cards: "Fiches clip seulement",
      full: "Fiches clip et analyse complète",
    },
    modeHelp: {
      cards:
        "Chaque vidéo reçoit sa fiche et peut être ouverte et recherchée par son nom. Aucune transcription ni analyse des voix n’est lancée.",
      full: "Chaque nouveau clip est aussi transcrit, indexé pour la recherche et analysé pour ses voix via la file de tâches. Les étapes qui demandent un Worker attendent avec leur raison qu’un Worker soit prêt.",
    },
    start: "Indexer les vidéos…",
    confirmTitle: "Indexer la racine vidéo ?",
    estimate:
      "{detected} vidéos détectées : {known} ont déjà un clip et restent intactes, {fresh} sont nouvelles.",
    safety:
      "Les dossiers privés et cachés ne sont pas touchés sans le droit de les voir. Vous pouvez mettre en pause ou annuler à tout moment ; les clips déjà créés sont conservés.",
    confirm: "Indexer {count} vidéos",
    status: {
      running: "En cours",
      paused: "En pause",
      completed: "Terminée",
      cancelled: "Annulée",
    },
    progress: "{done} / {total} vidéos indexées",
    progressLabel: "Progression de l’indexation",
    analysisStarted: "{count} analyses mises en file pour l’instant.",
    waitingForWorker:
      "Aucun Worker n’est en ligne : les vidéos attendent et reprennent seules dès qu’un Worker se connecte.",
    failures: "{count} vidéos n’ont pas pu être indexées",
    failuresTitle: "Vidéos en erreur",
    failureCode: {
      missing: "le fichier a disparu",
      unreadable: "le fichier est illisible",
      video_missing: "le fichier a disparu",
      video_unreadable: "le fichier est illisible",
      transcription_scheduling_failed:
        "la transcription n’a pas encore pu être planifiée",
      other: "l’indexation a échoué",
    },
    pause: "Mettre en pause",
    resume: "Reprendre",
    cancel: "Annuler l’indexation",
    keep: "Continuer",
    cancelTitle: "Annuler l’indexation ?",
    cancelBody:
      "Les vidéos pas encore indexées ne sont plus demandées. Les clips déjà créés sont conservés.",
  },
  workers: {
    machine: {
      title: "Machine",
      name: "Nom de la machine",
      system: "Système du conteneur",
      processor: "Processeur",
      memory: "Mémoire",
      gpu: "GPU",
      gpuMemory: "Mémoire GPU",
      driver: "Pilote GPU",
      version: "Version du Worker",
      address: "Adresse vue par Snitch",
      systemHint:
        "Le système et le nom par défaut décrivent le conteneur, pas nécessairement son hôte.",
    },
    title: "Workers",
    lead: "Un Worker est une machine qui transcrit et traite les voix de la bibliothèque.",
    add: "Ajouter un Worker",
    loading: "Chargement des Workers…",
    empty:
      "Aucun Worker pour l’instant. Ajoutez votre premier Worker pour commencer à transcrire.",
    open: "Ouvrir {name}",
    openShort: "Ouvrir",
    diagnose: "Diagnostiquer {name}",
    diagnoseShort: "Diagnostiquer",
    revokedOn: "Révoqué le {date}",
    attention: {
      installFailed:
        "{name} : l’installation a échoué. Ouvrez la machine pour voir l’étape et l’action de reprise.",
      claimStalled: "{name} : en ligne, mais ne réclame plus de tâches.",
      offline:
        "{name} : l’installation est terminée, mais la machine ne répond plus depuis le {date}.",
    },
    columns: {
      lastPulse: "Dernier pouls",
    },
    connection: {
      hint: "Connexion : le Worker a-t-il envoyé un pouls dans les 30 dernières secondes. Elle est indépendante de l’installation, qui reste terminée une fois le premier pouls reçu.",
    },
    diagnostics: {
      title: "Connexion et reprise",
      open: "Diagnostiquer / Reconnecter",
      offlineLead:
        "Ce Worker est installé mais actuellement hors ligne. Ouvrez le diagnostic pour des pistes et des commandes locales.",
      claimStalledLead:
        "Ce Worker est en ligne et libre, mais ne demande plus de tâches depuis plus de 2 minutes. Ouvrez le diagnostic : ses journaux (événements claim_poll_failed) indiquent l’étape qui échoue ; en dernier recours, redémarrez-le.",
      lastPulse: "Dernier pouls",
      installation: "Installation",
      noRemote:
        "Snitch ne peut redémarrer cette machine qu’avec son superviseur local facultatif. Lancez les commandes ci-dessous sur la machine du Worker si le redémarrage géré est indisponible.",
      managedTitle: "Redémarrage géré",
      supervisorOnline:
        "Le superviseur de la machine est connecté (dernier contact : {date}).",
      supervisorOffline:
        "Le superviseur de la machine est injoignable. Il fonctionne seulement si la machine et Docker tournent ; après un arrêt ou une veille, WSL2 doit être relancé manuellement.",
      managedRestart: "Demander un redémarrage géré",
      restartConfirmTitle: "Redémarrer ce Worker ?",
      restartConfirmBody:
        "Le Worker cessera de prendre de nouvelles tâches, terminera les tâches en cours puis redémarrera son conteneur nommé. Snitch ne l’affichera en ligne qu’après réception d’un nouveau pouls.",
      restartReason: "Motif (obligatoire)",
      restartHistory: "Demandes de redémarrage récentes",
      restartState: {
        requested: "demandé",
        accepted: "accepté",
        stopping: "arrêt en cours",
        starting: "démarrage en cours",
        online: "en ligne",
        failed: "échec",
        expired: "expiré",
      },
      hints: "À vérifier",
      hint: {
        docker_daemon: "Le démon Docker ne tourne pas sur la machine.",
        wsl_stopped:
          "WSL2 (ou Docker Desktop) est arrêté ou la machine est en veille.",
        container_stopped:
          "Le conteneur du Worker s’est arrêté : vérifiez docker ps -a et ses journaux.",
        presence_thread:
          "Le Worker tourne mais son fil de présence a planté : redémarrez le conteneur.",
        token_rejected:
          "Snitch refuse le jeton du Worker (révoqué ou remplacé) : régénérez le jeton sur cette page.",
        unreachable:
          "Snitch ou le serveur de transcription est injoignable depuis la machine.",
        installer_missing:
          "Le lanceur est absent de la machine : refaites l’installation du Worker (générez une nouvelle commande depuis cette page si l’ancienne était à usage unique).",
        no_pulse_after_restart:
          "Après un redémarrage, comptez environ 30 secondes avant le prochain pouls.",
      },
      commands: "Commandes locales",
      commandsLead:
        "À lancer sur la machine du Worker. Elles ne contiennent aucun jeton et conservent l’identité du Worker.",
      restart: "Redémarrer le conteneur",
      restartHint: "Option légère pour un incident temporaire.",
      logs: "Lire les derniers journaux",
      logsHint: "Pour voir pourquoi le Worker ne répond plus.",
      launcher: "Relancer le lanceur",
      launcherHint: "Plus invasif : il peut recréer le conteneur.",
      copy: "Copier la commande : {command}",
      copyShort: "Copier",
      copied: "Copié",
      copyFailed:
        "La copie n’est pas disponible ici : sélectionnez la commande et copiez-la.",
      waiting:
        "En attente d’un nouveau pouls. Snitch n’a rien redémarré ; le Worker n’est affiché de retour en ligne qu’à son prochain pouls.",
      waitingClaims:
        "Le Worker répond mais ne demande toujours aucune tâche. Il n’est affiché de retour en ligne qu’une fois qu’il en demande une.",
      returned:
        "Le Worker est de nouveau en ligne : nouveau pouls reçu {date}.",
    },
    status: {
      online: "En ligne",
      notClaiming: "En ligne, ne réclame plus de tâches",
      offline: "Hors ligne",
      revoked: "Révoqué",
    },
    never: "Jamais",
    install: {
      title: "Installation",
      column: "Installation",
      state: {
        installing: "Installation en cours",
        connected: "Terminée",
        voice_ready: "Voix prête",
        failed: "Échec",
        never_connected: "Jamais connecté",
      },
      stateHint: {
        installing: "En attente du premier pouls du Worker.",
        connected:
          "Installation terminée : le premier pouls a été reçu. Cela ne dit pas si le Worker est joignable maintenant.",
        voice_ready: "Le Worker a réussi un test vocal synthétique.",
        failed:
          "L’installation s’est arrêtée à une étape. Voir l’action de reprise en haut de la page.",
        never_connected:
          "Aucun pouls depuis plus de 24 heures après la création. Supprimez ce Worker et générez une nouvelle commande.",
      },
      phase: {
        prerequisites: "Prérequis",
        registration: "Enregistrement",
        image: "Image",
        permissions: "Permissions",
        gpu: "GPU",
        "voice-models": "Modèles vocaux",
        "voice-test": "Test vocal",
        service: "Service",
      },
      status: {
        started: "démarré",
        succeeded: "réussi",
        failed: "échec",
      },
      cause: {
        unsupported_platform: "Système non pris en charge",
        docker_unavailable: "Docker indisponible",
        registration_rejected: "Jeton refusé",
        network_unreachable: "Snitch injoignable",
        image_pull_failed: "Téléchargement de l’image impossible",
        volume_not_writable: "Volume de modèles non inscriptible",
        hf_cache_not_writable: "Cache Hugging Face non inscriptible",
        gpu_unavailable: "GPU inaccessible à Docker",
        service_start_failed: "Le service ne démarre pas",
        hf_access_denied: "Accès Hugging Face refusé",
        hf_token_invalid: "Jeton Hugging Face refusé",
        hf_gated_denied: "Conditions du modèle non acceptées",
        hf_repo_invalid: "Dépôt de modèle introuvable",
        unknown: "Cause inconnue",
      },
      recovery: {
        unsupported_platform: "Lancez la commande sur une machine Linux.",
        docker_unavailable:
          "Installez et démarrez Docker Engine, donnez accès à cet utilisateur, puis relancez la commande.",
        registration_rejected:
          "Générez une nouvelle commande d’installation : ce jeton a été révoqué ou remplacé.",
        network_unreachable:
          "Vérifiez le réseau et l’adresse de Snitch depuis la machine, puis relancez la commande.",
        image_pull_failed:
          "Vérifiez le réseau et l’accès au registre, puis relancez la commande.",
        volume_not_writable:
          "Vérifiez les droits du stockage Docker pour l’UID 10001, puis relancez la commande.",
        hf_cache_not_writable:
          "Supprimez le volume de modèles seulement s’il ne contient aucun modèle utile, puis relancez la commande.",
        gpu_unavailable:
          "Installez NVIDIA Container Toolkit pour Docker, redémarrez Docker, puis relancez la commande.",
        service_start_failed:
          "Consultez les journaux Docker sur la machine, puis relancez la commande.",
        hf_access_denied:
          "Vérifiez le jeton Hugging Face et les conditions du modèle, puis relancez la commande. La transcription n’est pas touchée.",
        hf_token_invalid:
          "Vérifiez le jeton Hugging Face (accès en lecture), puis relancez la commande. La transcription n’est pas touchée.",
        hf_gated_denied:
          "Acceptez les conditions des deux modèles avec le compte du jeton, puis relancez la commande. La transcription n’est pas touchée.",
        hf_repo_invalid:
          "Signalez-le à votre administrateur : un dépôt ou une révision de modèle est introuvable. La transcription n’est pas touchée.",
        unknown:
          "Consultez la sortie du terminal sur la machine, puis relancez la commande.",
      },
      failedAt: "Échec à l’étape {phase} : {cause}",
      recovery_label: "Action de reprise",
      lastEvent: "Dernier événement",
      lastEventValue: "{phase}, {status}",
      occurredAt: "survenu {date}",
      receivedLater: "reçu plus tard",
      noEvent: "Aucun événement d’installation reçu pour l’instant.",
      noNews: "Pas de nouvelles depuis {date}",
      noNewsNever: "Pas de nouvelles depuis la création du Worker",
      newsOk: "Des nouvelles ont été reçues récemment",
      news: "Nouvelles",
      history: "Historique des événements",
      transcription: "Transcription",
      transcriptionState: {
        active: "Configuration active",
        error: "Test de configuration en échec",
        waiting: "Pas encore validée (cela ne bloque pas l’installation)",
      },
      transcriptionError: {
        connection_failed:
          "Le Worker ne joint pas le service de transcription.",
        model_missing: "Le modèle de transcription est absent.",
      },
      voice: "Voix",
      voiceState: {
        ready: "Prête (inférence synthétique réussie)",
        unavailable: "Indisponible : {cause}",
        pending: "Pas encore prête (aucun test synthétique réussi)",
      },
    },
    notDeclared: "Non déclaré",
    models: {
      transcription: "Transcription",
      diarization: "Diarisation",
      fingerprint: "Empreinte vocale",
    },
    logs: {
      title: "Logs",
      lead: "Ce que le Worker a écrit depuis son dernier démarrage. Les lignes sont nettoyées des jetons, adresses signées et chemins de fichiers avant de quitter la machine.",
      session: "Exécution en cours",
      live: "En direct",
      liveHint: "Suivre les nouvelles lignes à mesure qu’elles arrivent",
      older: "Charger les lignes plus anciennes",
      loadingOlder: "Chargement…",
      empty:
        "Aucun log reçu pour l’instant. Un Worker envoie son journal pendant qu’il tourne ; démarrez-le pour voir des lignes ici.",
      loading: "Chargement des logs…",
      region: "Lignes de log du Worker",
      kept: "Seules les {count} dernières lignes sont gardées dans cette page.",
      level: {
        DEBUG: "Debug",
        INFO: "Info",
        WARN: "Avertissement",
        ERROR: "Erreur",
      },
    },
    control: {
      title: "Pause et reprise",
      lead: "La pause empêche tout nouveau job de démarrer ; les jobs déjà en cours se terminent. Ce n’est pas un arrêt du conteneur : le Worker reste connecté et continue d’envoyer son journal.",
      stateLabel: "État",
      state: {
        running: "En marche",
        pausing: "Mise en pause…",
        paused: "En pause",
        resuming: "Reprise…",
      },
      pending: "La consigne attend le prochain relevé du Worker.",
      pause: "Mettre en pause",
      resume: "Reprendre",
      pauseTitle: "Mettre ce Worker en pause ?",
      pauseBody:
        "Il ne démarrera plus de nouveau job tant que vous ne l’aurez pas repris. Les jobs déjà en cours se terminent normalement.",
      pauseConfirm: "Mettre en pause",
      restartManaged:
        "Pour redémarrer le Worker, ou arrêter puis démarrer son conteneur, utilisez le redémarrage géré dans « Connexion et reprise » sur cette page.",
      restartNotManaged:
        "Redémarrer, arrêter ou démarrer le conteneur depuis Snitch demande le redémarrage géré, activé à la création du Worker (voir le guide d’installation). D’ici là, utilisez les commandes de « Connexion et reprise » sur la machine.",
    },
    detail: {
      back: "Tous les Workers",
      notFound: "Ce Worker n’existe pas.",
      activity: "Activité",
      lastPulse: "Dernier pouls",
      concurrency: "Concurrence",
      concurrencyValue: "{count} à la fois",
      created: "Créé le",
      recentTasks: "Tâches récentes",
      noTasks: "Ce Worker n’a encore fait aucune tâche.",
      clip: "Clip",
      taskKinds: {
        transcription: "Transcription",
        diarization: "Diarisation",
        fingerprint: "Empreintes vocales",
        other: "Autre",
      },
      outcomes: {
        started: "Démarrée",
        completed: "Terminée",
        retry: "Nouvel essai prévu",
        failed: "Échouée",
      },
      models: "Modèles utilisés",
      modelsNone: "Non déclarés. Démarrez le Worker pour voir ses modèles.",
      oneCommand: "Installation en une commande",
      oneCommandLead:
        "La commande en une ligne s’affiche une seule fois, à la création ou au remplacement d’un Worker. Elle n’est plus affichée ensuite : elle contient une invitation à usage unique, jamais le jeton du Worker.",
      alreadyInstalledTitle: "Cette machine est déjà installée",
      alreadyInstalledBody:
        "Relancez le lanceur local sur la machine du Worker. Il réutilise l’identité du Worker et ne demande aucune nouvelle commande. Si le lanceur est absent, générez une nouvelle commande ci-dessous.",
      newMachineTitle: "Nouvelle machine, ou lanceur perdu",
      newMachineBody:
        "Générez une nouvelle commande d’installation. Cela remplace le Worker par une nouvelle identité ; l’actuelle est révoquée.",
      deployment: "Fichiers de déploiement",
      deploymentLead:
        "Placez les deux fichiers dans un même dossier de la machine, puis lancez docker compose up -d.",
      tokenHidden:
        "Le jeton n’est jamais réaffiché. Les fichiers ci-dessous contiennent un emplacement : générez un nouveau jeton pour obtenir des fichiers utilisables.",
      regenerate: "Jeton perdu : remplacer ce Worker…",
      regenerateTitle: "Remplacer ce Worker ?",
      regenerateBody:
        "Un jeton perdu est irrécupérable. Ce Worker est révoqué maintenant (ses tâches en cours reviennent dans la file, son historique est supprimé) et un nouveau Worker, avec une nouvelle identité et une commande d’installation à usage unique, est créé.",
      regenerateConfirm: "Remplacer",
      replacedTitle: "Worker de remplacement",
      openReplacement: "Ouvrir le nouveau Worker",
      newToken:
        "Nouveau Worker créé. Copiez la commande maintenant : elle ne fonctionne qu’une fois et ne sera plus affichée.",
      revoke: "Suppression",
      revokeBody:
        "Supprimer un Worker le retire de la liste tout de suite et définitivement : son jeton cesse de fonctionner, ses tâches en cours retournent dans la file et ses résultats tardifs sont refusés. L’historique des tâches qu’il a exécutées est conservé, sans le nom du Worker. Snitch ne prévient pas la machine : son volume de modèles, son conteneur et le dossier du lanceur y restent, à supprimer à la main.",
      revokeButton: "Supprimer ce Worker…",
      revokeTitle: "Supprimer {name} ?",
      revokeConfirm: "Supprimer",
      revokeConfirmBody:
        "Cette action est irréversible. Le Worker n’est pas prévenu : il verra seulement son jeton refusé et ne nettoiera pas sa machine. Supprimez vous-même le volume Docker, le conteneur et le dossier du lanceur si vous le souhaitez.",
      deleteTypeLabel: "Saisissez {word} pour confirmer",
      revokedNotice:
        "Ce Worker a été supprimé le {date}. Son accès est révoqué définitivement.",
      revokedReason: "Motif : {reason}",
      cleanupPending:
        "Nettoyage local en attente : le Worker n’a pas encore confirmé la révocation. Il effacera lui-même ses modèles et caches à son prochain contact avec Snitch.",
      cleanupDone:
        "La machine du Worker a confirmé la révocation le {date}. Un Worker en marche efface alors lui-même ses modèles et caches de son volume et cesse de contacter Snitch ; si seul le lanceur a confirmé, il a supprimé le conteneur et le volume garde son contenu. Hors de portée du conteneur, le volume Docker, le conteneur inactif (s’il n’a pas été supprimé) et le dossier du lanceur restent sur cette machine.",
    },
    create: {
      title: "Ajouter un Worker",
      lead: "Snitch renseigne la connexion et les réglages de la bibliothèque. Créez un Worker, puis copiez une seule commande d’installation.",
      name: "Nom du Worker",
      nameHint:
        "1 à 64 caractères. Lettres, chiffres, espaces, points, tirets et soulignés.",
      managedRestart: "Activer le redémarrage géré",
      managedRestartHint:
        "Installe un superviseur local facultatif. Un administrateur pourra demander le redémarrage de ce Worker depuis Snitch ; le service ne redémarre que son conteneur nommé.",
      snitch: "Adresse de Snitch",
      snitchHint:
        "Renseignée par Snitch depuis l’adresse avec laquelle vous l’avez ouvert.",
      insecure:
        "Cette adresse n’est pas en HTTPS. Sans votre choix explicite ci-dessous, Snitch ne génère pas de commande d’installation. Configurez l’adresse publique dans le déploiement du serveur Snitch.",
      allowInsecure:
        "Autoriser une commande d’installation en HTTP non chiffré (réseau local de confiance uniquement)",
      allowInsecureWarning:
        "Attention : en HTTP, le script, le jeton du Worker et la référence de l’image circulent sans chiffrement. Toute personne sur le chemin réseau peut les lire ou les modifier. Activez ceci uniquement sur un réseau de confiance.",
      insecureUnavailable:
        "Aucune commande d’installation n’a été générée car l’adresse n’est pas en HTTPS. Cochez l’option HTTP non chiffré et créez de nouveau le Worker.",
      whisper: "Adresse du serveur Whisper",
      whisperHint:
        "Réglée dans Administration, Transcription. Cette adresse doit être accessible depuis la machine du Worker.",
      model: "Nom du modèle Whisper",
      modelHint:
        "Le modèle de toute la bibliothèque. Le premier Worker le fixe ; vous pourrez le changer ensuite dans Administration, Transcription.",
      language: "Langue",
      languageHint: "Une seule langue pour toute la bibliothèque.",
      libraryModel: "Modèle de la bibliothèque",
      libraryModelHint:
        "Partagé par tous les Workers. À changer dans Administration, Transcription.",
      submit: "Créer le Worker",
      submitting: "Création…",
      cancel: "Annuler",
      close: "Fermer",
      confirmTitle: "Utiliser ce modèle pour toute la bibliothèque ?",
      confirmBody:
        "Ce modèle et cette langue serviront à tous les futurs Workers, même avec un serveur Whisper différent. Vous pourrez les changer plus tard dans Administration, Transcription.",
      confirmBack: "Retour",
      confirmSubmit: "Confirmer et créer",
      shownOnce:
        "Copiez maintenant la commande d’installation. Son invitation expire ; le jeton du Worker n’apparaît jamais dans l’historique du terminal.",
      secret:
        "Le fichier .env contient le jeton du Worker : ne le partagez ni ne le versionnez jamais.",
      whisperMissing:
        "Aucune adresse Whisper n’a été donnée : renseignez TRANSCRIPTION_API_URL à la main dans le fichier .env.",
      publicAddressLink: "Où modifier l’adresse publique de Snitch",
      editTranscription: "Modifier dans Transcription",
      transcriptionDisabled:
        "La transcription est désactivée. Vous pouvez installer ce Worker pour d’autres tâches ; il ne recevra pas de jobs de transcription.",
      transcriptionUnconfigured:
        "La transcription n’est pas encore configurée. Réglez-la dans Transcription avant que ce Worker reçoive des jobs de transcription.",
      hfTerminalHint:
        "Les modèles vocaux sont facultatifs. Si vous les activez, l’installateur demande le jeton Hugging Face de façon masquée dans le terminal. Snitch ne le reçoit jamais.",
      installLead:
        "Lancez cette seule commande sur la machine Linux avec Docker. L’installateur vérifie les prérequis, prépare le stockage et démarre le Worker.",
      installCommand: "Commande d’installation du Worker",
      copyCommand: "Copier la commande",
      advancedFiles: "Avancé : fichiers de déploiement",
      done: "Terminé",
    },
    guide: {
      title: "Installation en une commande",
      whereTitle: "Où la lancer",
      wsl: "Windows : ouvrez un terminal WSL2 (pas WSL1) où Docker est disponible, depuis votre dossier personnel Linux (pas un disque Windows comme /mnt/c), et collez la commande dedans.",
      linux:
        "Linux : collez-la dans un shell d’un utilisateur autorisé à lancer docker.",
      prerequisitesTitle: "Avant de commencer",
      docker: "Docker est installé et démarré sur cette machine.",
      gpu: "Un GPU NVIDIA est facultatif ; sans lui, le traitement des voix est indisponible et la transcription fonctionne.",
      network: "La machine joint Snitch à son adresse publique.",
      models:
        "Les modèles vocaux sont facultatifs : l’installateur peut demander, dans votre terminal seulement, s’il faut les télécharger et un jeton Hugging Face. Snitch ne reçoit jamais ce jeton, et la transcription fonctionne sans ces modèles.",
      expired:
        "L’invitation est à usage unique et expire au bout de 15 minutes. Si la commande indique qu’elle a expiré ou a déjà servi, générez-en une nouvelle depuis la page du Worker.",
    },
    files: {
      tabsLabel: "Fichiers de déploiement",
      env: ".env",
      compose: "compose.yaml",
      copy: "Copier",
      copied: "Copié",
      copyFailed:
        "Le navigateur a refusé la copie : sélectionnez le texte à la place.",
      download: "Télécharger",
      fileLabel: "Contenu de {file}",
    },
    dialog: {
      cancel: "Annuler",
      close: "Fermer",
    },
  },
  import: {
    choice: {
      serverBody:
        "La vidéo est déjà dans la Racine vidéo. Choisissez des fichiers ou un dossier entier à analyser.",
      computerBody:
        "Téléversez des vidéos et choisissez le dossier où les ranger.",
      back: "Changer de mode",
    },
    sections: {
      server: "Déjà sur le serveur",
      computer: "Depuis mon ordinateur",
      device: "Depuis ce téléphone",
    },
    server: {
      title: "Choisir dans la bibliothèque",
      close: "Fermer",
      hint: "Cochez des vidéos ou des dossiers",
      summary: "{items} élément(s) · {videos} vidéo(s), sous-dossiers compris",
      analyze: "Analyser {count} vidéo(s)",
      intro:
        "Choisissez des vidéos déjà présentes dans la Racine vidéo. Un dossier ajoute ses vidéos, sous-dossiers compris.",
      unconfigured: "La Racine vidéo n’est pas encore configurée.",
      path: "Dossier courant",
      rootName: "Racine vidéo",
      private: "Dossier privé : seul le Super-administrateur peut l’ouvrir.",
      select: "Sélectionner {name}",
      clear: "Vider la sélection",
      selected: "{count} élément(s) sélectionné(s)",
      up: "Dossier parent",
      empty: "Rien ici.",
      check: "Compter les vidéos",
      counting: "Comptage…",
      none: "Aucune vidéo dans cette sélection.",
      total: "{count} vidéo(s) seront ajoutées à la bibliothèque.",
      confirm: "Ajouter {count} vidéo(s)",
      cancel: "Annuler",
      queued:
        "{count} vidéo(s) ajoutée(s). Elles seront indexées puis analysées selon le réglage.",
    },
    folder: {
      createIn: "Nouveau dossier dans {path}",
      userHint:
        "Un administrateur doit valider la création. Vous serez notifié ; en attendant, vous ne pouvez pas y téléverser.",
      create: "Créer",
      send: "Envoyer la demande",
      new: "Nouveau dossier",
      name: "Nom du dossier",
      created: "Le dossier « {path} » a été créé.",
      requested:
        "Demande envoyée. Un administrateur décidera ; vous ne pouvez pas téléverser dans ce dossier d’ici là.",
      pending: "Demande en attente",
      cancel: "Annuler",
      close: "Fermer",
    },
    visibility: {
      label: "Qui peut voir ces vidéos",
      shared: "Partagées avec les membres",
      private: "Privées (vous et les administrateurs)",
    },
    drop: {
      browse: "Parcourir mon ordinateur",
      pick: "Choisir des vidéos",
      title: "Glissez des vidéos ici",
      or: "ou",
      choose: "choisissez des fichiers",
      hint: "Les envois sont découpés en parties pour reprendre après une coupure.",
      active: "Relâchez pour ajouter ces vidéos",
    },
    notVideo: "« {name} » n’est pas un fichier vidéo.",
    list: { label: "Transferts" },
    status: {
      queued: "En attente",
      sending: "Envoi en cours",
      verifying: "Vérification du fichier",
      done: "Ajoutée à la bibliothèque",
      interrupted: "Interrompu",
      failed: "Échec",
    },
    progress: "{name} : {percent} %",
    percent: "{percent} %",
    resume: "Reprendre",
    resumeFile: "Reprendre avec le fichier",
    resumeFileLabel: "Reprendre avec le fichier de {name}",
    resumeHint: "Choisissez le même fichier pour reprendre « {name} ».",
    mismatch:
      "Ce n’est pas le même fichier (le nom et la taille doivent correspondre).",
    cancel: "Annuler",
    cancelLabel: "Annuler le transfert de {name}",
    resumeLabel: "Reprendre le transfert de {name}",
    dismiss: "Fermer",
    dismissLabel: "Fermer {name}",
    viewInLibrary: "Ouvrir la bibliothèque",
    doneAnnouncement: "« {name} » a été vérifiée et ajoutée à la bibliothèque.",
    destination: {
      into: "Ranger dans",
      unset: "Aucun dossier choisi",
      change: "Changer…",
      close: "Fermer",
      current: "Destination : {path}",
      useThis: "Choisir ce dossier",
      label: "Dossier de destination",
      root: "Racine du dossier vidéo",
      choose: "Choisir un dossier…",
      menu: "Choisir le dossier de destination",
      filter: "Filtrer les dossiers",
      path: "Chemin du dossier courant",
      rootName: "Racine vidéo",
      rootChosen: "Racine vidéo",
      useRoot: "Utiliser la racine vidéo",
      none: "Aucun dossier choisi. Rien n’est envoyé tant que vous n’en choisissez pas un.",
      selected: "Les vidéos seront ajoutées dans {path}",
      required:
        "Choisissez d’abord un dossier de destination. Aucun fichier n’a été mis en file.",
      missing:
        "Le dossier « {path} » n’existe plus. Choisissez un autre dossier avant d’envoyer.",
      use: "Utiliser ce dossier",
      up: "Dossier parent",
      empty: "Aucun sous-dossier ici.",
    },
    publication: {
      pending: "En attente de publication",
      failed: "Non publiée",
      retry: "Réessayer la publication",
      retryLabel: "Réessayer la publication de {name}",
    },
    overwrite: {
      confirm:
        "Remplacer {path} ? Le fichier existant sera écrasé. Les résultats et corrections de son ancien contenu sont retirés uniquement si aucune autre copie ne les utilise.",
    },
  },
  library: {
    explorer: {
      noRoot: {
        title: "Aucune Racine vidéo n’est configurée",
        body: "La bibliothèque apparaîtra ici une fois le dossier vidéo choisi par un administrateur.",
        adminBody:
          "Choisissez le dossier vidéo dans Administration › Dossiers et Racine pour parcourir la bibliothèque.",
        action: "Ouvrir Administration › Dossiers et Racine",
      },
      refresh: "Actualiser",
      loadingFolders: "Chargement des dossiers…",
      collapse: "Replier {name}",
      expand: "Déplier {name}",
      tree: "Dossiers de la Racine vidéo",
      treeFailed: "L’arborescence n’a pas pu être chargée.",
      breadcrumb: "Fil d’Ariane",
      searchLabel: "Rechercher dans ce dossier",
      searchPlaceholder: "Rechercher dans ce dossier",
      filters: "Filtres",
      view: "Affichage",
      list: "Liste",
      icons: "Icônes",
      videoCount: "{count} vidéo(s)",
      counts: "{folders} dossier(s) · {videos} vidéo(s)",
      root: "videos",
      voicesToProcess: "{count} voix à traiter",
      matchCount: "{count} correspondante(s)",
      searchIn: "Rechercher dans {folder}",
      indexing: "Indexation de {name}…",
      indexFailed: "Cette vidéo n’a pas pu être indexée.",
      emptyFolder: "Ce dossier est vide",
      emptyFolderBody:
        "Les vidéos et sous-dossiers de la Racine vidéo apparaîtront ici.",
      listCaption: "Vidéos et dossiers",
      columns: {
        name: "Nom",
        folder: "Dossier",
        state: "État",
        duration: "Durée",
        owner: "Propriétaire",
        added: "Ajouté le",
        size: "Taille",
        voices: "Voix à traiter",
        actions: "Actions",
      },
      state: {
        not_indexed: "Non indexée",
        in_progress: "En cours",
        not_analyzed: "Non analysée",
        transcribed: "Transcrite",
        analyzed: "Analysée",
        failed: "Échec",
      },
      folderMenu: "Actions du dossier {name}",
      videoMenu: "Actions de la vidéo {name}",
      changeLogo: "Changer de logo",
      properties: "Propriétés",
      logoTitle: "Logo de {name}",
      logoCurrent: "Logo personnalisé",
      logoCurrentBody: "Cette image remplace la jaquette automatique.",
      logoAutomatic: "Logo automatique",
      logoAutomaticBody:
        "La jaquette du jeu portant le nom de ce dossier, lorsqu’elle existe.",
      logoUpload: "Importer une image",
      logoUploadHint: "PNG ou JPEG, jusqu’à 2 Mo.",
      logoReset: "Revenir au logo automatique",
      logoResetDone:
        "Le logo automatique est revenu ; l’historique est conservé.",
      logoHistory: "Historique des logos",
      logoEmpty: "Aucun logo personnalisé pour l’instant.",
      logoUseVersion: "Utiliser le logo du {date}",
      logoRestored: "Ce logo est de nouveau actif.",
      logoChanged: "Le logo a été changé.",
      logoKept: "Le logo actuel et les trois précédents sont conservés.",
      logoTooLarge: "Cette image dépasse 2 Mo.",
      logoInvalid: "Choisissez une image PNG ou JPEG.",
      logoHistoryFailed: "L’historique des logos n’a pas pu être chargé.",
      analyseUnanalysed: "Analyser les vidéos non analysées",
      makePrivate: "Rendre privé",
      makeShared: "Rendre partagé",
      propertiesTitle: "Propriétés de {name}",
      propertiesClose: "Fermer",
      propertiesType: "Type",
      propertiesFolder: "Dossier",
      propertiesVideo: "Vidéo",
      propertiesSize: "Taille",
      propertiesVideos: "Vidéos",
      propertiesIndexed: "Indexées",
      propertiesFolders: "Sous-dossiers",
      propertiesDuration: "Durée",
      propertiesAdded: "Ajouté le",
      propertiesRecorded: "Enregistré le",
      propertiesOwner: "Propriétaire",
      propertiesOwners: "Propriétaires",
      propertiesOwnerVideos: "{name} ({count})",
      propertiesNoVideo: "Aucune vidéo dans ce dossier.",
      propertiesNotIndexed: "Cette vidéo n’est pas encore indexée.",
      propertiesState: "État",
      propertiesGame: "Jeu",
      analysisTitle: "Analyser les vidéos non analysées de {name} ?",
      analysisConfirm: "Analyser {count} vidéos",
      analysisNone: "Aucune vidéo non analysée dans ce dossier.",
      analysisBody: "{count} vidéos seront mises en file d’analyse.",
      analysisIndexFirst:
        "Les vidéos non indexées ({count}) sont d’abord indexées, puis analysées.",
      analysisFailed: "Impossible de préparer l’analyse.",
      analysisQueued: "{count} analyses demandées.",
      analysisPending:
        "{count} analyses demandées, {pending} vidéos sont encore en cours d'indexation : réessayez dans un instant.",
      analysisPendingPartial:
        "{count} analyses demandées, {failed} refusées, {pending} vidéos sont encore en cours d'indexation : réessayez dans un instant.",
      analysisPartial: "{count} analyses demandées, {failed} refusées.",
      analysisAborted:
        "Analyse interrompue : le serveur a refusé la demande ({code}). {count} analyses demandées avant l’arrêt ; relancez après correction, sans doublon.",
    },
    deletedOwner: "Utilisateur supprimé",
    count: "{count} clips",
    countOne: "1 clip",
    loading: "Chargement des clips…",
    retry: "Réessayer",
    empty: {
      title: "Aucun clip pour l’instant",
      body: "Importez vos premières vidéos pour commencer.",
      action: "Importer des vidéos",
    },
    noMatch: {
      title: "Aucun clip ne correspond à ces filtres",
      body: "Élargissez ou effacez les filtres pour voir plus de clips.",
    },
    filters: {
      label: "Filtrer les clips",
      from: "Du",
      to: "Au",
      source: "Source",
      owner: "Propriétaire",
      person: "Personne",
      state: "État",
      any: "Tous",
      unknownVoices: "Voix inconnues",
      voices: "Voix",
      voicesPending: "Avec des voix à traiter",
      stage: "Traitement",
      stages: {
        all: "Toutes les vidéos",
        indexed: "Indexées",
        transcribed: "Transcrites",
        voices: "Voix traitées",
        complete: "Analyse complète",
      },
      clear: "Effacer les filtres",
    },
    state: {
      ready: "Prêt",
      waiting_stability: "En attente du fichier",
      unreadable: "Illisible",
      missing: "Absent",
    },
    card: {
      open: "Ouvrir le clip {name}",
      by: "par {owner}",
      id: "ID",
      copyId: "Copier l'identifiant",
      visibility: {
        shared: "Partagé",
        private: "Privé",
      },
      deleteClip: "Supprimer définitivement",
      deleteTitle: "Supprimer définitivement cette vidéo ?",
      deleteBody:
        "Toutes les copies indexées de la vidéo seront supprimées du disque, ainsi que les données et corrections du clip. Cette action est irréversible.",
      deleteError:
        "La suppression a échoué ou est incomplète. Vérifiez les fichiers et les permissions, puis réessayez.",
      changeVisibility: "Changer la visibilité",
      confirmVisibilityChange: "Confirmer le changement de visibilité ?",
      confirmMakeShared:
        "Ce clip deviendra visible par tous les membres du workspace.",
      confirmMakePrivate: "Ce clip ne sera visible que par vous.",
      confirmShared: "Confirmer — Partagé",
      confirmPrivate: "Confirmer — Privé",
    },
    pagination: {
      label: "Pages de la bibliothèque",
      previous: "Page précédente",
      next: "Page suivante",
      position: "Page {page} sur {pages}",
    },
    folderNavigation: "Navigation par dossiers",
    folders: "Dossiers",
    parentFolder: "Dossier parent",
    privateFolder: {
      label: "(dossier privé)",
      lockedHint:
        "Dossier privé : seul le Super-administrateur peut parcourir ses clips.",
      makePrivate: "Rendre le dossier {name} privé",
      makeVisible: "Rendre le dossier {name} visible",
      makePrivateTitle: "Rendre le dossier {name} privé ?",
      makeVisibleTitle: "Rendre le dossier {name} visible ?",
      makePrivateBody:
        "Les autres utilisateurs verront toujours le nom du dossier avec un cadenas, mais ne pourront plus le parcourir ni ouvrir ses clips, que ce soit dans la bibliothèque, la recherche ou tout autre écran. Un clip reste visible pour son propriétaire, et pour ceux avec qui il est partagé s’il se trouve aussi dans un autre dossier visible ou a été déposé directement.",
      makeVisibleBody:
        "Les utilisateurs pourront de nouveau parcourir ce dossier et ouvrir ses clips, selon la visibilité propre à chaque clip.",
      distinctFromClip:
        "Ce réglage est distinct de la visibilité de chaque clip (partagé ou privé), qu’il ne modifie pas.",
      confirmPrivate: "Rendre privé",
      confirmVisible: "Rendre visible",
    },
  },
  search: {
    prompt: {
      title: "Chercher dans les transcriptions",
      body: "Saisissez un mot ou une phrase dans le champ de recherche en haut. Les résultats ouvrent la vidéo au moment où elle a été dite.",
    },
    loading: "Recherche en cours…",
    resultsInClip: "Passages trouvés dans {clip}",
    exactNote: "Recherche exacte · casse et accents ignorés",
    summary: "{passages} {clips} pour « {query} »",
    passages: "{count} passages",
    passageOne: "1 passage",
    clips: "dans {count} clips",
    clipOne: "dans 1 clip",
    clipPage: "dans {count} clips sur cette page",
    clipPageOne: "dans 1 clip sur cette page",
    voices: "{count} voix",
    voiceOne: "1 voix",
    groupedByClip: "Groupés par clip",
    none: {
      title: "Rien trouvé",
      lead: "Aucun passage pour « {query} »",
      body: "La recherche exacte ne corrige ni l’orthographe ni les approximations. Vérifiez le mot, ou cherchez une formulation présente dans les paroles.",
      clear: "Effacer la recherche",
    },
    group: {
      openClip: "Ouvrir le clip",
      moreVoices: "+{count}",
    },
    filters: {
      label: "Filtrer les résultats",
      heading: "Filtrer",
      visibility: "Visibilité",
      shared: "Partagé",
      private: "Privé",
    },
    result: {
      open: "Ouvrir {clip} à {time}",
      unknownSpeaker: "Locuteur inconnu",
      corrected: "Corrigé",
      private: "Privé",
      unavailable: "Clip indisponible",
    },
    pagination: { label: "Pages des résultats" },
  },
  clip: {
    back: "Bibliothèque",
    backToSearch: "Résultats de recherche",
    nav: {
      label: "Parcourir les clips",
      position: "{index} / {total}",
      previous: "Clip précédent : {name}",
      next: "Clip suivant : {name}",
      first: "Premier clip de la liste",
      last: "Dernier clip de la liste",
      hide: "Masquer les clips",
      show: "Afficher les clips",
      announce: "Clip {index} sur {total} : {name}",
      searchLabel: "résultats pour « {q} »",
      at: "à {time}",
      passages: "{count} passages trouvés",
      autoNext: "Enchaîner à la fin",
      countdown: "Clip suivant dans {seconds} s",
      playNow: "Lire maintenant",
      cancel: "Annuler",
    },
    loading: "Chargement du clip…",
    videoLabel: "Vidéo du clip",
    videoFailed: "La vidéo ne peut pas être lue ici.",
    meta: {
      owner: "Importé par {owner}",
      sources: "Source : {sources}",
      shared: "Partagé",
      private: "Privé",
      file: "Fichier : {name}",
    },
    neverAnalysed: "Ce clip n’a jamais été analysé.",
    progress: {
      label: "Avancement du clip",
      imported: "Importé",
      transcribed: "Transcrit",
      indexed: "Indexé",
      voicesProcessed: "Voix traitées",
      voicesIdentified: "Voix identifiées",
      partial: "{done} sur {total}",
      state: {
        none: "Pas commencé",
        queued: "En attente",
        running: "En cours",
        blocked: "Bloqué",
        done: "Terminé",
        failed: "Échec",
        unavailable: "Non configuré",
        partial: "Partiel",
      },
    },
    tabs: {
      label: "Sections du clip",
      transcript: "Transcription",
      voices: "Voix",
      history: "Historique",
      todo: "{count} à traiter",
    },
    transcript: {
      empty: "Ce clip n’a pas encore de transcription.",
      listLabel: "Segments de la transcription",
      follow: "Suivre la lecture",
      partsLabel: "Parts du segment",
      play: "Lire à partir de {time}",
      textCorrected: "Texte corrigé par {author}",
      textCorrectedAnon: "Texte corrigé",

      sourcesSummary: "Captée sur {count} pistes",

      sourceTrack: "Piste {track}",

      sourceExact: "Signal identique prouvé : copie exacte, de {from} à {to}",

      sourceGain:
        "Signal identique prouvé : gain constant ×{gain}, de {from} à {to}",

      sourceRetained: "Passage conservé : piste {track}",
      unknownSpeaker: "Voix inconnue",
    },
    speaker: {
      identified: "Identifié",
      suggestion: "Suggestion",
      unknown: "Inconnu",
      corrected: "Corrigé",
      automatic: "Automatique",
    },
    voices: {
      empty: "Aucune voix n’a encore été détectée dans ce clip.",
      excerpt: "Écouter un extrait",
      listLabel: "Voix du clip",
      speaking: "{turns} interventions · {duration} de parole",
      todo: "{count} voix à traiter dans cette vidéo",
      coverage: {
        words: "Paroles reconnues",
        speech_without_words:
          "Parole sans texte : couverte par un autre locuteur",
        outside_transcript:
          "Parole sans texte : la transcription s’arrête ou commence ailleurs",
        no_transcript: "Parole sans texte : rien n’est transcrit à cet endroit",
      },
      unidentified: "Non identifiée",
      track: "Piste de {label}",
      waveformLabel: "Forme d’onde par voix",
      tracksLabel: "Pistes du clip, une par voix",
      fromTrack: "Piste {index}",
      trackStatesLabel: "État des voix par piste retenue",
      trackLine: "Piste {index}",
      microphoneTrack: "micro",
      trackStatus: {
        not_started: "Pas encore lancée",
        queued: "En attente",
        running: "En cours",
        done: "Terminée",
        failed: "En échec",
        cancelled: "Annulée",
        not_applicable: "Sans objet",
      },
      trackCause: {
        voice_worker_unavailable:
          "Aucun Worker vocal prêt : la transcription publiée est conservée, les voix attendent.",
        microphone_direct_attribution:
          "Piste micro : attribuée directement, sans diarisation.",
        no_speakers: "Aucune voix détectée sur cette piste.",
        cancelled_by_admin: "Annulée par un administrateur.",
        fingerprint_missing: "Empreintes à calculer.",
        step_failed: "L’étape a échoué.",
      },
    },
    history: {
      empty: "Aucun segment de ce clip n’a été corrigé.",
      listLabel: "Segments corrigés",
      segment: "Segment à {time}",
      show: "Afficher l’historique",
      hide: "Masquer l’historique",
      loading: "Chargement de l’historique…",
      none: "Aucune modification enregistrée.",
      original: "Texte d’origine : {text}",
      by: "{author}, {date}",
      kindText: "Modification du texte",
      kindSpeaker: "Changement de locuteur",
      kindRestore: "Restauration",
      reason: "Motif : {reason}",
      before: "Avant",
      after: "Après",
    },
    analysis: {
      label: "Analyse du clip",
      live: "Mises à jour en direct actives",
      liveOff:
        "Mises à jour en direct interrompues : reconnexion. L’état affiché est actualisé toutes les quelques secondes.",
      liveLost:
        "L’accès à cette vue en direct a été perdu. Rechargez la page pour vous reconnecter.",
      steps: "Étapes de l’analyse",
      panelTitle: "Analyse du clip",
      short: "Analyse",
      launch: "Lancer l’analyse…",
      launchFull: "Analyse complète",
      launchMissing: "Seulement ce qui manque",
      quick: "Choix rapides",
      pill: {
        never: "Jamais analysé",
        busy: "En cours",
        running: "En cours : {step}",
        waiting: "En attente : {reason}",
        failed: "Échec : {step}",
        failedNoStep: "Échec",
        cancelled: "Analyse annulée",
        complete: "Analyse complète",
      },
      logs: {
        title: "50 dernières lignes de log",
        empty: "Aucune ligne de log pour cette tâche pour l’instant.",
        liveOff: "Lignes de log en pause : reconnexion.",
      },
      delete: {
        open: "Supprimer…",
        title: "Supprimer une partie de l’analyse",
        intro:
          "Choisissez ce qui disparaît. Rien n’est supprimé avant votre confirmation.",
        what: "Étapes à supprimer",
        all: "Toute l’analyse",
        blocked: "Annulez l’analyse en cours avant de supprimer des étapes.",
        losses: "Cette suppression fera perdre :",
        none: "Rien ne serait perdu.",
        lossSegments: "{count} segments de transcription",
        lossCorrections:
          "{text} textes de segments corrigés et {speaker} corrections de locuteur",
        lossVoices: "{voices} voix locales, dont {validated} validées",
        lossSamples: "{samples} échantillons de voix retirés de la référence",
        lossPersons:
          "{persons} Personnes touchées (conservées, sans ces échantillons)",
        kept: "Les Personnes ne sont jamais supprimées.",
        cancel: "Annuler",
        confirm: "Supprimer la sélection",
      },
      step: {
        preparation: "Préparation",
        transcription: "Transcription",
        indexing: "Indexation",
        diarization: "Détection des voix",
        fingerprints: "Empreintes vocales",
        matching: "Rapprochement des voix",
      },
      status: {
        waiting: "En attente",
        running: "En cours",
        retry: "Nouvel essai prévu",
        blocked: "Bloqué",
        failed: "Échec",
        done: "Terminé",
        not_applicable: "Non applicable",
        not_yet_supported: "Pas encore disponible",
      },
      reason: {
        awaiting_preparation: "En attente que le clip soit prêt.",
        awaiting_previous_step: "En attente de l’étape précédente.",
        clip_not_ready: "Le clip n’est pas encore prêt.",
        audio_track_selection_required:
          "Choisissez la piste audio à transcrire.",
        clip_ready: "Le clip est prêt.",
        awaiting_worker:
          "Un Worker compatible est connecté mais occupé ; la tâche démarre dès qu’il est libre.",
        awaiting_compatible_worker:
          "En attente d’un Worker compatible : aucun n’est connecté. L’analyse reprend d’elle-même à son retour.",
        queue_paused:
          "La file est en pause : rien ne démarre tant qu’un administrateur ne la relance pas.",
        transcription_version_mismatch:
          "Aucun Worker n’a validé la configuration de transcription actuelle. Ouvrez la page Workers et validez-la sur un Worker.",
        transcription_not_validated:
          "La configuration de transcription a échoué à son test sur les Workers connectés. Corrigez-la sur la page Workers ; la tâche démarre ensuite d’elle-même.",
        worker_not_claiming:
          "Un Worker compatible est en ligne et libre, mais ne demande plus de tâches depuis plus de 2 minutes. Ouvrez son diagnostic sur la page Workers pour lire ses journaux (claim_poll_failed) ; la tâche démarre dès qu’il réclame de nouveau.",
        run_cancelled: "Annulée : cette étape ne sera pas exécutée.",
        running: "Un Worker transcrit le clip.",
        retry_scheduled: "La tentative a échoué ; une nouvelle est prévue.",
        completed: "Transcription terminée.",
        reused_existing:
          "Une transcription valide existait déjà et a été réutilisée.",
        kept_for_corrections:
          "La transcription existante est conservée pour protéger les corrections humaines.",
        job_dead: "La transcription a échoué après plusieurs tentatives.",
        job_cancelled: "La transcription a été annulée.",
        job_failed: "La transcription a échoué.",
        outside_scope: "Hors du périmètre de cette analyse.",
        transcription_required:
          "La détection des voix exige une transcription valide : transcrivez d’abord le clip.",
        awaiting_transcription: "En attente de la transcription.",
        awaiting_indexer: "En attente de l'indexeur de recherche.",
        semantic_search_unavailable:
          "La recherche sémantique n'est pas configurée ; la recherche textuelle reste disponible.",
        semantic_index_failed:
          "L'indexation sémantique a échoué ; la recherche textuelle reste disponible.",
        microphone_track:
          "La piste micro est attribuée directement, sans détection des voix.",
        microphone_direct_attribution:
          "La piste micro a été attribuée directement à son propriétaire.",
        no_speakers: "Aucune voix détectée dans ce clip.",
        awaiting_fingerprints: "En attente des empreintes vocales.",
        matching_failed: "La comparaison des voix a échoué.",
        upstream_failed: "Non exécutée : une étape précédente a échoué.",
        audio_plan:
          "Les pistes audio du clip sont examinées, puis celles qui contiennent de la parole sont transcrites.",
        diagnostics_running:
          "Examen de chaque piste audio pour repérer celles qui contiennent de la parole.",
        diagnostics_complete: "Toutes les pistes audio ont été examinées.",
        audio_children:
          "En attente de la transcription des pistes qui contiennent de la parole.",
        audio_dedup:
          "Comparaison des pistes transcrites pour reconnaître une voix captée deux fois.",
        audio_dedup_failed:
          "La comparaison des pistes a échoué. Relancez-la : rien n’est publié sans elle.",
        audio_child_failed:
          "La transcription d’une piste a échoué. Relancez : seule cette piste est transcrite de nouveau.",
        audio_retry:
          "Une tâche en échec de l’analyse a été remise dans la file.",
        audio_plan_published: "La transcription des pistes audio est publiée.",
        diagnostic_ambiguous:
          "Une piste n’a pas pu être classée. Annulez l’analyse, relancez-la et choisissez d’inclure ou d’écarter cette piste.",
        diagnostic_no_speech:
          "Aucune parole n’a été trouvée sur une piste que vous avez choisie. Annulez l’analyse, relancez-la et forcez cette piste pour la transcrire.",
        diagnostic_failed:
          "L’examen d’une piste a échoué. Relancez-le, ou annulez et choisissez vous-même les pistes.",
        audio_confirmation_required:
          "Publication suspendue : elle remplacerait un travail humain non confirmé. La transcription actuelle reste visible.",
        audio_publication_changed:
          "Publication suspendue : des corrections ou validations de voix ont changé depuis votre confirmation. Relisez et confirmez de nouveau ; la transcription actuelle reste visible.",
        audio_publication_incomplete:
          "Publication suspendue : le résultat ne couvre pas toutes les pistes attendues.",
        audio_transcription_empty:
          "Une piste avec parole n’a rendu aucun texte. Relancez-la, ou relancez l’analyse sans cette piste.",
        invalid_audio_evidence:
          "Le rapport de comparaison n’est pas valide. Relancez la comparaison.",
        invalid_audio_result:
          "Une piste a rendu un résultat qui n’appartient pas à cette analyse.",
        publication_unavailable: "La publication n’est pas disponible.",
      },
      publication: {
        title: "Publication suspendue",
        losses:
          "La publication remplace {corrections} correction(s) et {validations} voix validée(s) de la transcription actuelle.",
        none: "La publication ne remplace aucun travail humain.",
        tracks: "Pistes remplacées : {tracks}.",
        confirm: "Remplacer et publier",
        confirmed: "Pertes confirmées.",
        loading: "Lecture de ce que la publication remplacerait…",
      },
      track: "Piste audio",
      trackPlaceholder: "Choisir une piste…",
      trackConfirm: "Confirmer la piste",
      cancel: "Annuler la suite",
      cancelled:
        "Analyse annulée. Les résultats valides sont conservés ; relancez une analyse pour continuer.",
      failure: {
        label: "Détails de l'échec",
        step: "Étape",
        when: "Quand",
        cause: "Cause",
        action: "Action conseillée",
        unknownCause: "Cause inconnue.",
        unknownAction: "Action inconnue.",
        causes: {
          worker_failed: "Le Worker a signalé un échec non précisé.",
          provider_unavailable: "Le service de transcription est indisponible.",
          invalid_input: "Le média du clip n'a pas pu être traité.",
          audio_preparation_failed: "L'audio du clip n'a pas pu être préparé.",
          lease_expired: "Le Worker a cessé de répondre pendant la tâche.",
          max_attempts_exhausted: "Toutes les tentatives ont échoué.",
          cancelled_by_admin: "Un Administrateur a annulé la tâche.",
          input_version_superseded:
            "La tâche a été remplacée par une plus récente.",
          worker_revoked: "Le Worker a été révoqué pendant la tâche.",
          whisper_network: "Le service de transcription est injoignable.",
          whisper_timeout:
            "Le service de transcription a mis trop de temps à répondre.",
          whisper_http_error:
            "Le service de transcription a répondu par une erreur.",
          whisper_model_missing:
            "Le modèle de transcription n'est pas installé.",
          whisper_invalid_response:
            "Le service de transcription a envoyé une réponse inexploitable.",
          pyannote_model_missing:
            "Le modèle de détection des voix n'est pas installé.",
          pyannote_access_denied:
            "L'accès au modèle de détection des voix a été refusé.",
          gpu_unavailable: "Aucun GPU n'est disponible sur le Worker.",
          gpu_out_of_memory: "Le GPU est à court de mémoire.",
          diarization_inference_failed:
            "La détection des voix a échoué pendant son exécution.",
          hf_auth_required: "Le dépôt du modèle exige un jeton d'accès valide.",
          hf_not_found: "Le modèle est introuvable dans son dépôt.",
          hf_network: "Le dépôt du modèle est injoignable.",
          models_volume_unwritable:
            "Le Worker ne peut pas écrire dans son volume de modèles.",
          hf_cache_error: "Le cache de modèles du Worker est endommagé.",
        },
        actions: {
          check_worker_logs: "Consulter les journaux du Worker.",
          check_transcription_service: "Vérifier le service de transcription.",
          check_clip_media: "Vérifier le fichier média du clip.",
          check_worker_connection: "Vérifier la connexion du Worker.",
          relaunch_job: "Relancer l'étape.",
          none: "Rien à faire.",
          install_transcription_model: "Installer le modèle de transcription.",
          install_voice_model: "Installer le modèle de détection des voix.",
          check_huggingface_token:
            "Vérifier le jeton d'accès du dépôt de modèles.",
          check_gpu: "Vérifier le GPU du Worker.",
          check_voice_model_repository: "Vérifier le dépôt du modèle de voix.",
          check_worker_network: "Vérifier l'accès réseau du Worker.",
          check_models_volume: "Vérifier le volume de modèles du Worker.",
        },
      },
      retry: "Réessayer : {step}",
      viewTask: "Voir la tâche n°{id}",
      forced: "(relancée)",
      profile: "Profil : {profile}",
    },
    audioSelection: {
      legend: "Pistes audio",
      loading: "Lecture des pistes audio…",
      loadFailed: "Les pistes audio n’ont pas pu être lues.",
      reload: "Relire",
      modeAuto: "Auto — examiner toutes les pistes",
      modeManual: "Choisir les pistes moi-même",
      autoHint:
        "Toutes les pistes audio sont examinées. Aucune n’est supposée être la voix ou le jeu : seuls les diagnostics décident.",
      tracksLabel: "Pistes à analyser",
      track: "Piste {index}",
      untitled: "Sans titre",
      codec: "Codec {codec}",
      channels: "{count} canaux",
      language: "Langue {language}",
      offset: "Débute à {seconds} s",
      duration: "Durée {seconds} s",
      noDiagnostic: "Pas encore de diagnostic",
      diagnostic: {
        speech: "Parole détectée",
        no_speech: "Aucune parole détectée",
        ambiguous: "Ambiguë",
        unexamined: "Non examinée",
        failed: "Diagnostic en échec",
      },
      freshness: {
        current: "À jour",
        stale: "Périmé",
        missing: "Absent",
      },
      cause: "Cause : {cause}",
      decisionLabel: "Piste ambiguë {index} : votre décision",
      include: "Inclure",
      exclude: "Écarter",
      force: "Utiliser cette piste malgré le diagnostic",
      forceReason: "Pourquoi (conservé avec l’analyse)",
      forceNeeded:
        "La piste {index} ne contient pas de parole : cochez « utiliser malgré le diagnostic » pour la garder.",
      needTrack: "Choisissez au moins une piste.",
      needDecision: "Décidez d’inclure ou d’écarter chaque piste ambiguë.",
      preview: "Aperçu des effets",
      previewing: "Calcul des effets…",
      previewTitle: "Ce qui sera recalculé",
      added: "Étapes ajoutées",
      invalidated: "Étapes invalidées",
      tracksConcerned: "Pistes concernées",
      nothingAdded: "Aucune étape n’est ajoutée.",
      nothingInvalidated: "Aucune étape existante n’est invalidée.",
      stepName: {
        diagnostic: "Diagnostic de la piste {index}",
        transcription: "Transcription de la piste {index}",
        diarization: "Détection des voix de la piste {index}",
        fingerprint: "Empreintes vocales de la piste {index}",
      },
      lossesTitle: "Conséquences sur le travail humain",
      noLoss:
        "Aucune correction ni validation n’est remplacée : aucune confirmation n’est nécessaire.",
      lossCorrections:
        "{count} corrections de la transcription deviendront obsolètes.",
      lossValidations: "{count} voix validées seront détachées.",
      lossTracks: "Pistes remplacées : {tracks}.",
      confirmLosses:
        "Je confirme ces conséquences pour cette analyse uniquement",
      confirmScope:
        "Cette confirmation vaut pour l’aperçu affiché. Modifier le choix, ou toute modification ultérieure, exige un nouvel aperçu.",
      workerWait:
        "Aucun Worker compatible n’est connecté : l’analyse est créée et démarrera dès qu’il y en aura un.",
      change: "Modifier le choix",
      start: "Lancer l’analyse",
      starting: "Démarrage…",
    },
    reanalyze: {
      title: "Lancer l’analyse",
      close: "Fermer",
      scopeLabel: "Que faut-il analyser",
      scope: {
        full: "Tout : transcription, indexation et voix",
        transcription: "Transcription seulement",
        voice: "Voix seulement",
      },
      what: "Ce qui est relancé",
      mode: {
        missing:
          "Seulement les étapes manquantes (les résultats valides sont réutilisés)",
        full: "Tout de nouveau, même là où un résultat valide existe",
        steps: "Seulement les étapes que je choisis",
      },
      added: "Ajoutées automatiquement",
      addedBecause: {
        prerequisite: "{step} — ajoutée : prérequis de {of}",
        dependent: "{step} — ajoutée : dépend de {of}",
        missing:
          "{step} — ajoutée : jamais lancée, incluse par l’analyse complète",
      },
      noteMissing:
        "Les résultats valides sont réutilisés : rien n’est remplacé et aucune confirmation n’est nécessaire.",
      noteTranscription:
        "Une nouvelle transcription remplace le texte visible une fois réussie. Les corrections de segments deviennent alors obsolètes (leur historique est conservé). Une confirmation vous sera demandée si le clip contient des corrections.",
      noteDiarization:
        "Une nouvelle détection des voix remplace les voix de la piste audio une fois réussie. Une confirmation vous sera demandée si le clip contient des voix validées.",
      cancel: "Annuler",
      start: "Lancer la réanalyse",
      confirmIntro:
        "Cette réanalyse rendra du travail humain obsolète une fois réussie :",
      stakeCorrections:
        "{text} textes de segments corrigés et {speaker} corrections de locuteur deviendront obsolètes.",
      stakeVoice:
        "{speakers} voix validées, {samples} échantillons de voix et {corrections} corrections de locuteur seront détachés du nouveau résultat.",
      kept: "Rien n’est supprimé : l’historique des corrections, les échantillons de voix validés et le résultat précédent sont conservés, et le résultat actuel reste visible jusqu’à la réussite du nouveau.",
      back: "Retour",
      confirm: "Confirmer et réanalyser",
    },
    transcribe: {
      button: "Transcrire",
      scheduled: "Transcription planifiée",
      job: {
        pending: "En attente",
        leased: "En cours",
        running: "En cours",
        retry_wait: "Nouvel essai différé",
        done: "Terminé",
        failed: "Échoué",
        dead: "Épuisé",
        cancelled: "Annulée",
      },
      jobError: "Erreur de transcription : {error}",
      clear: "Effacer",
      selectTrack: "Sélectionnez une piste audio",
      selectTrackPlaceholder: "Choisir une piste…",
      confirmTrack: "Confirmer la piste",
      retranscribeTitle: "Remplacer les corrections ?",
      retranscribeWarning:
        "Cette opération remplacera {texts} correction(s) de texte et {speakers} de locuteur par {authors}. Elles resteront obsolètes dans l’historique.",
    },
  },
  volume: {
    label: "Volume",
    mute: "Couper le son",
  },
  matchingStatus: {
    label: "Rapprochement des voix",
    inProgress:
      "Rapprochement des voix en cours : les suggestions se mettent à jour.",
    upToDate: "Suggestions à jour · dernier rapprochement à {time}",
    never: "Aucun rapprochement des voix pour l'instant.",
    failed:
      "Le dernier rapprochement des voix a échoué ; il est relancé automatiquement ({time}).",
  },
  voiceDecision: {
    listenLabel: "Écouter un extrait de {label}",
    candidates: "Personnes les plus proches",
    score: "score {score}",
    yesShort: "Oui",
    useExisting: "Utiliser {person}",
    createAnyway: "Créer quand même une nouvelle personne",
    noShort: "Non",
    falseDetection: "Fausse détection",
    looksLike: "Ça ressemble à",
    yes: "C’est {person}",
    no: "Ce n’est pas {person}",
    identify: "Identifier",
    random: "Random",
    ignore: "Ignorer",
    restore: "Rétablir",
    refusedLabel: "Personnes refusées pour {label}",
    refused: "Pas {person}",
    cancelRefusal: "Annuler le refus",
    cancelRefusalLabel: "Annuler le refus de {person}",
    decisionLabel: "Décision sur {label}",
    group: "Dans le groupe de {count} voix inconnues",
    identifyLabel: "Qui est-ce ?",
    search: "Rechercher une Personne",
    searchLabel: "Rechercher une Personne",
    noMatch: "Aucune Personne trouvée.",
    asPerson: "Identifier comme {person}",
    createAndValidate: "Créer le profil « {name} » et valider",
    validatedHint:
      "Validée par une personne : seule une nouvelle identification la change.",
    status: {
      random: "Random",
      ignored: "Voix ignorée",
    },
  },
  people: {
    process: {
      progress: "{done} / {total} voix",
      speaking: "{time} de parole",
      turns: "{count} interventions · {time}",
      play: "Lecture",
      pause: "Pause",
      waveformLabel: "Forme d’onde du clip, colorée par voix",
      label: "Traitement du clip",
      title: "{clip}",
      backToList: "À traiter",
      openClip: "Fiche complète",
      queueLabel: "Voix à traiter",
      waiting: "À traiter",
      settled: "Tranchée",
      cardLabel: "Qui parle ici ?",
      position: "Voix {n} sur {total}",
      suggestion: "Suggestion : {person}.",
      excerptsLabel: "Extraits de la voix",
      playFrom: "Écouter à partir de {time}",
      shortcuts:
        "Raccourcis : Espace lecture · O oui · N non · R random · I fausse détection",
      skip: "Passer",
      done: "Toutes les voix de ce clip sont traitées.",
      nextVideo: "Vidéo suivante",
      noNext: "Aucun autre clip à traiter.",
    },
    lead: "Nommez les voix qu’entend Snitch. Une confirmation humaine passe toujours en premier.",
    tabsLabel: "Sections des Personnes",
    tabs: {
      persons: "Annuaire",
      verification: "À traiter",
      groups: "Voix inconnues",
    },
    loading: "Chargement…",
    persons: {
      new: "Nouvelle Personne",
      searchLabel: "Chercher une Personne",
      searchPlaceholder: "Chercher une Personne…",
      listLabel: "Personnes",
      empty:
        "Aucune Personne pour l’instant. Créez-en une, ou nommez une voix dans À traiter.",
      noMatch: "Aucune Personne ne correspond à cette recherche.",
      name: "Personne",
      account: "Compte",
      profileDeleted: "Profil vocal supprimé",
      voiceCount: "{count} voix",
      sampleCount: "{count} échantillon(s) validé(s)",
      noReference: "Sans référence",
      linkedAccount: "Lié à un compte",
      pagesLabel: "Pages des Personnes",
      previousPage: "Page précédente",
      nextPage: "Page suivante",
      pageStatus: "Page {page} sur {pages} ({total} Personne(s))",
      back: "Retour aux Personnes",
      notFound: "Personne introuvable",
      notFoundBody: "Cette Personne n’existe pas, ou n’existe plus.",
      merge: "Fusionner {name}",
      delete: "Supprimer {name}",
      separate: "Séparer des voix de {name}",
      created: "{name} a été créée.",
      videos: {
        one: "{count} vidéo",
        other: "{count} vidéos",
      },
      videosTitle: "Vidéos où {name} est entendue",
      videosEmpty: "Aucune vidéo que vous puissiez voir.",
      figuresLabel: "Chiffres de {name}",
      backShort: "Personnes",
      linkedTo: "Compte lié : @{username}",
      linkedNoName: "Compte lié",
      noAccount: "Aucun compte lié",
      lastHeard: "entendue pour la dernière fois le {date}",
      mergeShort: "Fusionner",
      separateShort: "Séparer",
      tiles: {
        videos: "Vidéos",
        speech: "Temps de parole",
        samples: "Échantillons de Référence",
        quality: "Qualité de la Référence",
      },
      heardIn: "Entendue dans",
      heardState: "validée",
      referenceWarningTitle: "Référence à renforcer",
      referenceWarningNone:
        "Aucune voix validée de {name} n’entre encore dans sa Référence : Snitch ne sait pas reconnaître cette voix. Confirmez d’autres voix, assez longues et non couvertes par une autre voix, pour constituer une Référence.",
      referenceWarningWeak:
        "{basis}. La reconnaissance de {name} peut être peu fiable : confirmez d’autres voix, sur d’autres vidéos, pour renforcer la Référence.",
    },
    reference: {
      levelLabel: "Référence : {level}",
      good: "bonne",
      weak: "faible",
      none: "aucune",
      basis: {
        no_sample: "Aucun échantillon n’entre encore dans la Référence",
        single_clip: "Construite sur une seule vidéo",
        few_references:
          "Construite sur plusieurs vidéos ; trop peu de Références pour la comparer",
        below_median: "Moins de voix nette que la moitié des Personnes",
        median_or_more: "Plus de voix nette que la moitié des Personnes",
      },
      title: "Référence utilisée par la reconnaissance",
      label: "Référence de {name}",
      used: "Échantillons utilisés",
      usedValue: "{used} sur {validated} validés",
      clips: "Vidéos distinctes",
      speech: "Voix nette",
      setAside: "Écartés",
      setAsideCount: {
        one: "{count} échantillon",
        other: "{count} échantillons",
      },
      setAsideLine: "{count} : {reason}",
      reasons: {
        too_short: "trop court",
        overlap_only: "toujours couvert par une autre voix",
        clipped: "son saturé",
        low_quality: "qualité trop faible",
        no_fingerprint: "pas encore d’empreinte vocale",
      },
      voiceUsed: "Utilisée par la Référence",
      voiceSetAside: "Écartée : {reason}",
    },
    actions: {
      label: "Actions sur {name}",
      notDone: "Rien n’a été modifié. {reason}",
      reasons: {
        mergeLinked:
          "Liée à un compte, {name} ne peut pas être absorbée. Ouvrez l’autre Personne et fusionnez-la dans {name}.",
        mergeHidden:
          "Des voix de {name} sont sur des clips que vous ne pouvez pas voir : seule une personne qui peut les voir peut fusionner {name}.",
        mergeProfileDeleted:
          "Le profil vocal de {name} a été supprimé : la fusion le reconstituerait.",
        deleteLinked:
          "Liée à un compte, {name} ne peut pas être supprimée ici. Supprimez plutôt le profil vocal depuis le compte.",
        deleteHidden:
          "Des voix de {name} sont sur des clips que vous ne pouvez pas voir : seule une personne qui peut les voir peut supprimer {name}.",
        separateNone: "{name} n’a aucune voix confirmée à séparer.",
        separateHidden:
          "Les voix confirmées de {name} sont sur des clips que vous ne pouvez pas voir.",
      },
    },
    separate: {
      title: "Séparer des voix de {name}",
      body: "Choisissez les voix qui ne sont pas {name}.",
      legend: "Voix à séparer de {name}",
      voice: "{label} · {clip}",
      voices:
        "{count} voix redeviennent inconnues et pourront être nommées de nouveau.",
      samples: "{count} échantillon(s) validé(s) quittent les références.",
      intact:
        "{name}, les clips et les empreintes vocales sont conservés. Les voix sont rapprochées de nouveau.",
      choose: "Choisissez au moins une voix.",
      submit: "Séparer",
      cancel: "Annuler",
      close: "Fermer",
      done: "{count} voix ont été séparées de {name} : elles sont de nouveau inconnues.",
      doneOne: "1 voix a été séparée de {name} : elle est de nouveau inconnue.",
    },
    create: {
      title: "Nouvelle Personne",
      nameLabel: "Nom",
      nameHint: "De 1 à 100 caractères.",
      submit: "Créer",
      cancel: "Annuler",
      close: "Fermer",
    },
    merge: {
      title: "Fusionner {name}",
      body: "Les voix confirmées et les échantillons vocaux de {name} passent à la Personne choisie, et {name} disparaît. Cette action ne peut pas être annulée. Une Personne liée à un compte ne peut pas être absorbée.",
      targetLabel: "Fusionner dans",
      choose: "Choisir une Personne…",
      submit: "Fusionner",
      cancel: "Annuler",
      close: "Fermer",
      done: "{name} a été fusionnée dans {target} : {summary}",
      voices:
        "{count} voix confirmée(s) de {name} sont désormais confirmées comme {target}.",
      samples:
        "{count} échantillon(s) validé(s) de {name} deviennent des références de {target}.",
      rules:
        "{count} règle(s) de piste micro nommant {name} nomment désormais {target}.",
      intact:
        "{name} disparaît. Les clips, les empreintes vocales et ce que {target} possède déjà sont intacts. Les voix sont rapprochées de nouveau. Cette action ne peut pas être annulée.",
    },
    delete: {
      title: "Supprimer {name} ?",
      voices: "{count} voix confirmée(s) pour {name} redeviennent inconnues.",
      samples: "{count} échantillon(s) validé(s) quittent les références.",
      rules: "{count} règle(s) de piste micro nommant {name} sont supprimées.",
      intact:
        "Les clips, les empreintes vocales et les autres Personnes sont intacts. Les voix sont rapprochées de nouveau. Cette action ne peut pas être annulée.",
      submit: "Supprimer",
      cancel: "Annuler",
      close: "Fermer",
      done: "{name} a été supprimée : {summary}",
    },
    summary:
      "{attributions} voix, {samples} échantillon(s), {rules} règle(s) de piste micro concernés. Les voix sont rapprochées de nouveau.",
    voicesPanel: {
      identifications: "Identifications",
      title: "Voix confirmées de {name}",
      empty: "Aucune voix confirmée que vous puissiez voir.",
      speech: "{seconds} s de parole",
    },
    log: {
      show: "Journal des corrections",
      hide: "Masquer le journal des corrections",
      label: "Corrections de Personnes",
      empty: "Aucune correction enregistrée.",
      merge: "Fusion : {person} → {target}",
      split: "Séparation : {person}",
      delete: "Suppression : {person}",
      detail: "{count} voix · {author} · {date}",
      deletedUser: "utilisateur supprimé",
    },
    verification: {
      directTitle: "Lien direct vers une voix",
      directLoading: "Recherche de la voix…",
      handledTitle: "Déjà traité",
      handledBy: "{label} a été attribuée à {person} par {author} le {date}.",
      handledAuto:
        "{label} n’est pas à traiter : le système l’a rapprochée de {person}, aucune décision humaine n’est attendue ici.",
      handledNoPerson: "{label} n’attend aucune décision.",
      openPerson: "Ouvrir {person}",
      unavailableTitle: "Voix introuvable ou inaccessible",
      unavailable: "Cette voix n’existe pas, ou vous n’y avez pas accès.",
      continueReview: "Continuer la vérification",
      byClip: {
        label: "Clips à traiter",
        lead: "Une ligne par clip qui a encore une voix à trancher.",
        filtersLabel: "Filtrer les clips",
        all: "Tous",
        toConfirm: "À confirmer",
        unknownAmbiguous: "Inconnues / ambiguës",
        withGroup: "Avec un groupe",
        toConfirmCount: "{count} à confirmer",
        ambiguousCount: "{count} ambiguë(s)",
        unknownCount: "{count} inconnue(s)",
        groupsCount: "{count} groupe(s)",
        summary: "{voices} voix dans {clips} vidéos",
        process: "Traiter",
        processLabel: "Traiter {clip}",
        empty: "Aucun clip à traiter pour ce filtre.",
        analysedToday: "analysée aujourd’hui",
      },
      alreadyValidated:
        "Déjà confirmée comme {person}. La première confirmation fait foi.",
    },
    excerpt: {
      player: "Extrait de {label} dans {clip}",
      openClip: "Ouvrir {clip}",
    },
    decide: {
      close: "Fermer",
    },
    groups: {
      lead: "Des voix qui se ressemblent, repérées dans plusieurs clips. Snitch ne fait que proposer : aucun groupe n’est jamais confirmé automatiquement et rien n’est attribué tant que vous ne l’avez pas nommé.",
      never: "Jamais confirmé automatiquement",
      listLabel: "Groupes de voix inconnues",
      empty: "Plus aucun groupe à nommer.",
      title: "Regroupement proposé de {count} voix",
      heardIn: "Entendu dans {clips} clip(s) : {names}",
      preview: "Voix du groupe",
      open: "Écouter et nommer",
      openFor:
        "Écouter et nommer le groupe de {count} voix, d’abord entendu dans {clip}",
      pageStatus: "Page {page} sur {pages}",
      previous: "Plus fréquents",
      next: "Moins fréquents",
    },
    group: {
      titleProposed: "Regroupement proposé de {count} voix",
      titleIsolated: "Voix isolée",
      back: "Retour aux groupes",
      selected: "{kept} voix retenues sur {total}",
      lead: "Écoutez les extraits, puis décochez toute voix qui est quelqu’un d’autre : les autres restent ensemble. Décocher une voix est enregistré tout de suite.",
      loading: "Chargement du groupe…",
      gone: "Déjà traitée ou plus visible",
      goneBody:
        "Cette voix n’est plus dans aucun groupe : elle a été nommée, ou vous ne voyez plus son clip. Aucun autre groupe n’a été ouvert.",
      voices: "Voix du groupe",
      keep: "Retenir {label} ({clip})",
      speech: "{seconds} s de parole",
      out: "Écartée",
      who: "Qui est-ce ?",
      searchLabel: "Chercher une Personne",
      searchPlaceholder: "Chercher une Personne…",
      noMatch: "Aucun résultat.",
      someoneNew: "Quelqu’un de nouveau",
      newName: "Nom de la nouvelle Personne",
      bar: "Nomination",
      nameNone: "Nommer ces voix",
      name: "Nommer {count} voix comme {person}",
      reload: "Recharger",
      conflict:
        "Le groupe a changé pendant que vous le regardiez. Rien n’a été enregistré. Rechargez pour voir le groupe tel qu’il est maintenant.",
      saved: "Enregistré : {count} voix sont maintenant {person}.",
      savedLeftOut:
        "Enregistré : {count} voix sont maintenant {person}. {out} écartée(s).",
      savedSkipped: "{skipped} déjà confirmée(s) par quelqu’un d’autre.",
      videos: "Entendu dans {count} vidéo(s)",
      random: "Random pour tout le groupe",
      ignore: "Ignorer tout le groupe",
      savedRandom: "Random : {count} voix libellées Random.",
      savedIgnored: "Ignoré : {count} voix mises de côté.",
    },
    levels: {
      human: "Validé par un humain",
      automatic: "Attribution automatique",
      suggestion: "Suggestion",
      ambiguous: "Ambigu",
      unknown: "Inconnu",
    },
    legend: {
      reference: "Compte comme Référence : {answer}",
      yes: "oui",
      no: "non",
      others: "Les autres niveaux",
      definition: {
        human:
          "Une Personne confirmée comme étant cette voix. Seul ce niveau forme la Référence.",
        automatic:
          "Attribuée par Snitch sans contrôle humain, lorsque l’administrateur l’a activé. Jamais un échantillon validé.",
        suggestion:
          "Une Personne dont cette voix est proche. Elle reste inconnue tant que personne n’a tranché.",
        ambiguous:
          "Proche de plusieurs Personnes sans qu’aucune ne se détache. Jamais attribuée d’elle-même.",
        unknown: "Ni validation humaine ni attribution automatique.",
      },
    },
  },
  metadata: {
    dateFilterZone:
      "Les filtres de dates utilisent le fuseau de l’installation ; les dates affichées utilisent celui du navigateur.",
    localDate: "Heure dans le fuseau de ce navigateur : {zone}.",
    invalidDate:
      "Cette heure est ambiguë ou n’existe pas dans ce fuseau. Choisissez une autre heure.",
    unknownUploader: "Importateur inconnu",
    origin: {
      container: "Fichier vidéo",
      filename: "Nom du fichier",
      manual: "Correction manuelle",
      label: "Ajouté",
    },
    dateOrigin: "Origine de la date",
    editAction: "Modifier les métadonnées",
    titleRequired:
      "Le titre ne peut pas être vide. Utilisez « Utiliser le nom du fichier » pour retirer le titre personnalisé.",
    noRename:
      "Le fichier sur le stockage n’est pas renommé et les tags internes de la vidéo ne sont pas modifiés : seul l’affichage dans Snitch change.",
    titleLabel: "Titre affiché",
    fileKept: "Nom du fichier : {name} (inchangé)",
    useFileName: "Utiliser le nom du fichier",
    detectedValue: "Valeur détectée : {value}",
    restore: "Réinitialiser",
    technical: "Informations techniques",
    readOnly: "lecture seule",
    fileName: "Nom du fichier",
    codecs: "Codecs",
    format: "Format",
    size: "Taille",
    tracks: "Pistes",
    fullMetadata: "Afficher toutes les métadonnées",
    hideMetadata: "Masquer toutes les métadonnées",
    detected: "Détecté par Snitch",
    uploaded: "Importé par {name}",
    date: "Date d’enregistrement",
    cancel: "Annuler",
    edit: "Modifier",
    game: "Jeu",
    title: "Localisation et métadonnées",
    explain:
      "Le fuseau sert à dater les clips dont l’heure ne précise pas de fuseau.",
    country: "Pays",
    timezone: "Fuseau horaire",
    choose: "Choisir un pays",
    save: "Enregistrer",
    saved: "Localisation enregistrée.",
    reprocess: "Retraiter les métadonnées",
    existing: "Clips existants",
    reprocessHelp:
      "Recalcule les dates des clips déjà présents avec le fuseau enregistré. Les corrections manuelles sont conservées.",
    confirmTitle: "Retraiter les métadonnées ?",
    confirmAction: "Retraiter",
    confirm:
      "Les clips existants sont relus avec le fuseau enregistré. Les corrections manuelles sont conservées.",
    result: "{updated} clips traités ; {unavailable} indisponibles.",
  },
  voiceRelaunch: {
    section: "Relancer la diarisation",
    button: "Relancer la diarisation",
    scheduled:
      "Diarisation relancée. Les voix actuelles restent affichées jusqu’à la réussite.",
    title: "Relancer la diarisation ?",
    cancel: "Annuler",
    confirm: "Confirmer la relance",
    warning:
      "La répartition des voix sera remplacée à la réussite. {corrections} correction(s) de locuteur deviendront obsolètes. {speakers} voix validée(s) et {samples} échantillon(s) vocal(aux) validé(s) sont conservés, liés à l’audio, mais ne seront plus rattachés aux voix affichées.",
    history: "Résultats précédents ({count})",
    entry:
      "Modèle {model} ({version}), {date} : {speakers} voix, dont {validated} validée(s).",
  },
  errors: errorsFr,
  errorFallback: "Une erreur est survenue ({code}). Réessayez.",
};
