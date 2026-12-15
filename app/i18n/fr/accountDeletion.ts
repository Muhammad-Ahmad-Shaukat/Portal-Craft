// Écran Suppression de compte (app/routes/app.account-deletion.tsx)
export const accountDeletion = {
  title: "Suppression de compte",
  subtitle:
    "Permettez aux clients de supprimer leur compte depuis leur page Profil.",
  lockedTitle: "Disponible avec le forfait Advance",
  lockedBody:
    "Passez à un forfait supérieur pour que vos clients puissent supprimer leur compte eux-mêmes. Vous pouvez d'abord découvrir cet écran.",
  seePlans: "Voir les forfaits",
  scopeTitle: "Encore une étape : approuvez la nouvelle autorisation",
  scopeBody:
    "Pour supprimer les données d'un client, Shopify a besoin de votre accord pour une nouvelle autorisation. Ouvrez AccountCraft depuis votre liste d'applications et approuvez la mise à jour quand Shopify le demande. D'ici là, vous pouvez recevoir des demandes, mais pas les approuver.",
  settingsTitle: "Réglages",
  enabled: "Afficher « Supprimer le compte » sur la page Profil",
  enabledHelp:
    "Les clients le voient une fois le bloc ajouté à la page Profil (voir les étapes à droite).",
  mode: "Quand un client demande la suppression de son compte",
  modes: {
    review: "J'examine chaque demande d'abord (recommandé)",
    automatic: "Le supprimer automatiquement",
    reviewHelp:
      "Les demandes attendent ci-dessous jusqu'à ce que vous les approuviez ou les refusiez. Pratique si vous devez d'abord vérifier un avoir, un abonnement ou des commandes en cours.",
    automaticHelp:
      "Shopify commence à supprimer le compte dès que le client confirme. Vous pouvez encore l'arrêter ci-dessous pendant un court délai.",
  },
  blockOpenOrders: "Attendre l'arrivée des commandes en cours",
  blockOpenOrdersHelp:
    "Les clients ne peuvent pas faire de demande tant qu'une de leurs commandes récentes n'est pas expédiée, pour que vous puissiez encore les joindre à ce sujet.",
  hideB2b: "Le masquer pour les clients B2B",
  hideB2bHelp: "Les clients rattachés à une entreprise ne voient pas « Supprimer le compte » sur leur page Profil. Leurs comptes sont généralement gérés par vous.",
  reviewB2b: "Toujours examiner les clients B2B",
  reviewB2bHelp:
    "Les clients rattachés à une entreprise attendent votre accord, même avec la suppression automatique.",
  message: "Note supplémentaire pour les clients (facultatif)",
  messageHelp:
    "Affichée au-dessus du bouton, par exemple ce qu'il advient d'un avoir ou de points de fidélité.",
  messagePlaceholder: "Tout avoir présent sur votre compte sera perdu.",
  save: "Enregistrer",
  discard: "Annuler les modifications",
  waitingTitle: "En attente de votre décision",
  noneWaiting: "Aucune demande en attente. Les nouvelles apparaîtront ici.",
  recentTitle: "Traitées récemment",
  customer: "Client",
  reason: "Raison : {reason}",
  b2bNote: "Client B2B : cette demande attend votre examen.",
  failedNote: "Shopify n'a pas accepté la suppression : {message}",
  approve: "Approuver et supprimer",
  retry: "Réessayer",
  decline: "Refuser",
  cancel: "Arrêter la suppression",
  keep: "Garder le compte",
  confirmTitle: "Supprimer le compte de {name} ?",
  confirmBody:
    "Shopify effacera les données personnelles de ce client. Selon la documentation de Shopify, cela commence quelques jours après la demande, et vous pouvez l'arrêter ici d'ici là. Une fois fait, c'est irréversible. Shopify peut conserver les commandes dont votre boutique a besoin, sans les données personnelles du client.",
  confirmAction: "Supprimer le compte",
  status: {
    pending: "En attente",
    failed: "Non supprimé",
    erasing: "Suppression en cours",
    declined: "Refusée",
    cancelled: "Arrêtée",
  },
  done: {
    save: "Réglages enregistrés",
    approve: "Envoyé à Shopify pour suppression",
    decline: "Demande refusée",
    cancel: "Suppression arrêtée",
  },
  errors: {
    locked: "Cela nécessite le forfait Advance.",
    not_found: "Cette demande a déjà été traitée. Actualisez la page.",
    unknown: "Un problème est survenu. Veuillez réessayer.",
    shopify: "Réponse de Shopify : {message}",
  },
  setupTitle: "L'ajouter à la page Profil",
  setup1: "Activez-le ci-dessus et cliquez sur Enregistrer.",
  setup2:
    "Cliquez sur « Ouvrir l'éditeur ». Il s'ouvre sur le bloc AccountCraft: Delete account.",
  setup3:
    "Ajoutez le bloc en bas de la page Profil (il y est placé par défaut), puis cliquez sur Enregistrer dans l'éditeur.",
  openEditor: "Ouvrir l'éditeur",
  howTitle: "Comment ça marche",
  how1: "Les clients ouvrent leur page Profil, cliquent sur Supprimer le compte et confirment dans une petite fenêtre. Ils peuvent indiquer pourquoi ils partent s'ils le souhaitent.",
  how2: "AccountCraft demande à Shopify d'effacer les données du client. Shopify se charge de la suppression, et AccountCraft supprime sa propre copie (liste de souhaits, demandes) quand Shopify le confirme.",
  how3: "Cela aide à respecter des lois comme le RGPD, mais ce n'est pas un conseil juridique. Vérifiez ce que votre boutique doit conserver.",
};
