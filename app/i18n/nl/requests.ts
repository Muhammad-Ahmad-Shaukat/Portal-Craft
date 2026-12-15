// Customer requests screen (app/routes/app.requests.tsx)
export const requests = {
  title: "Klantverzoeken",
  subtitle: "Retouren, ruilverzoeken en vragen die klanten vanaf hun accountpagina's sturen",
  deletionBanner: "Verzoeken om account te verwijderen in de wacht: {count}",
  deletionReview: "Bekijken",
  status: {
    open: "Nieuw",
    in_progress: "Bezig",
    resolved: "Afgerond",
    all: "Alle",
  },
  statusLabel: "Status",
  markedAs: "Gemarkeerd als {status}",
  kind: {
    return: "Retour",
    exchange: "Ruilen",
    support: "Hulp",
  },
  /** Subject of the reply email the merchant sends to the customer */
  emailSubject: {
    return: "Re: je retourverzoek",
    exchange: "Re: je ruilverzoek",
    support: "Re: je hulpvraag",
    other: "Re: je verzoek",
  },
  empty: {
    heading: "Niets te zien",
    caughtUp: "Je bent helemaal bij! Nieuwe verzoeken via de pagina Retouren en support verschijnen hier.",
    noneInList: "Geen verzoeken in deze lijst.",
  },
  customer: "Klant",
  order: "· Bestelling {name}",
  replyByEmail: "Beantwoorden per e-mail",
  changes: {
    title: "Recente bestelwijzigingen door klanten",
    cancelled: "❌ Geannuleerd",
    addressChanged: "📍 Adres gewijzigd bij",
    order: "bestelling",
  },
};
