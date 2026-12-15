// Plans screen (app/routes/app.plans.tsx). Plan names (Basic, Advance, Pro, Premium) stay in English.
export const plans = {
  title: "Forfaits",
  subtitle:
    "Modifiez ou annulez à tout moment. Les frais apparaissent sur votre facture Shopify.",
  monthly: "Mensuel",
  yearly: "Annuel : économisez jusqu'à 18 %",
  yourPlan: "Votre forfait",
  mostPopular: "Le plus populaire",
  free: "Gratuit",
  perYear: "/ an",
  perMonth: "/ mois",
  save: "Économisez {percent} %",
  trialBadge: "Essai gratuit de {days} jours",
  freeForever: "Gratuit pour toujours",
  currentPlan: "Forfait actuel",
  startTrial: "Commencer l'essai gratuit de {days} jours",
  upgradeTo: "Passer au forfait {plan}",
  switchTo: "Changer pour le forfait {plan}",
  goodToKnow: {
    title: "Bon à savoir",
    approve:
      "• Cliquer sur un forfait ouvre la page sécurisée de Shopify, où vous approuvez les frais. Vous pouvez y choisir une facturation mensuelle ou annuelle.",
    downgrade:
      "• Si vous passez à un forfait inférieur, rien n'est supprimé : les pages et fonctionnalités en trop sont masquées pour les clients jusqu'à ce que vous repassiez à un forfait supérieur.",
    devStores:
      "• Les boutiques de développement peuvent tester tous les forfaits gratuitement.",
  },
  /** Taglines and feature lists per plan id (English copies also live in app/lib/plans.ts for non-UI code) */
  defs: {
    free: {
      tagline: "Démarrez avec l'essentiel",
      features: [
        "2 pages de compte",
        "Modèles Suivi de commande, Factures, Centre d'aide et Contact",
        "Blocs texte, image, bouton, FAQ et commandes",
        "Les pages reprennent automatiquement les couleurs et polices de votre boutique",
      ],
    },
    advanced: {
      tagline: "Tout ce dont une boutique en croissance a besoin",
      features: [
        "10 pages de compte",
        "8 modèles de pages (tous sauf le module factures)",
        "Page Offres spéciales avec vos codes de réduction",
        "Liste de souhaits, retours et demandes d'assistance",
        "Les clients peuvent annuler ou modifier leur adresse dans un délai défini",
        "Boîte de réception des demandes dans votre interface administrateur",
        "Champs de profil client (anniversaire, n° d'entreprise…) enregistrés dans Shopify",
        "Les clients peuvent supprimer leur compte depuis leur page Profil",
      ],
    },
    pro: {
      tagline: "Des expériences personnalisées à grande échelle",
      features: [
        "Pages de compte illimitées",
        "Tout ce qu'inclut Advance",
        "Offres réservées aux clients avec une balise (ex. : VIP, Grossiste)",
        "Planification des offres avec dates de début et de fin",
        "Suppression de la petite mention “Propulsé par AccountCraft”",
        "Assistance prioritaire",
      ],
    },
    premium: {
      tagline: "Connectez votre boutique à vos autres outils",
      features: [
        "Tout ce qu'inclut Pro",
        "Les 9 modèles de pages, module factures compris",
        "Module factures : tableau de factures avec recherche, n° de bon de commande et vos propres champs",
        "Facture personnalisée en HTML, CSS et Liquid",
        "Bloc Tableau pour toutes vos pages",
        "Webhooks de commande : chaque nouvelle commande envoyée à votre propre système",
        "API Commandes : affichez les commandes de votre ERP, caisse ou autre système à côté des commandes Shopify",
        "Assistance prioritaire",
      ],
    },
  },
};
