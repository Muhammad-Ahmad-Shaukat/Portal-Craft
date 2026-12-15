// Customer requests screen (app/routes/app.requests.tsx)
export const requests = {
  title: "Demandes clients",
  subtitle: "Retours, échanges et questions envoyés depuis les pages de compte de vos clients",
  deletionBanner: "Demandes de suppression de compte en attente : {count}",
  deletionReview: "Examiner",
  status: {
    open: "Nouvelle",
    in_progress: "En cours",
    resolved: "Traitée",
    all: "Toutes",
  },
  statusLabel: "Statut",
  markedAs: "Marquée comme : {status}",
  kind: {
    return: "Retour",
    exchange: "Échange",
    support: "Aide",
  },
  /** Subject of the reply email the merchant sends to the customer */
  emailSubject: {
    return: "Re : votre demande de retour",
    exchange: "Re : votre demande d'échange",
    support: "Re : votre demande d'aide",
    other: "Re : votre demande",
  },
  empty: {
    heading: "Rien ici",
    caughtUp: "Vous êtes à jour ! Les nouvelles demandes envoyées depuis la page Retours et assistance apparaîtront ici.",
    noneInList: "Aucune demande dans cette liste.",
  },
  customer: "Client",
  order: "· Commande {name}",
  replyByEmail: "Répondre par e-mail",
  changes: {
    title: "Modifications de commande récentes faites par les clients",
    cancelled: "❌ Commande annulée :",
    addressChanged: "📍 Adresse modifiée :",
    order: "commande",
  },
};
