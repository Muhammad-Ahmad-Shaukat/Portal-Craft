// Plans screen (app/routes/app.plans.tsx). Plan names (Basic, Advance, Pro, Premium) stay in English.
export const plans = {
  title: "Abonnementen",
  subtitle:
    "Altijd te wijzigen of op te zeggen. Kosten staan op je Shopify-factuur.",
  monthly: "Maandelijks",
  yearly: "Jaarlijks — bespaar tot 18%",
  yourPlan: "Je abonnement",
  mostPopular: "Populairst",
  free: "Gratis",
  perYear: "/ jaar",
  perMonth: "/ maand",
  save: "Bespaar {percent}%",
  trialBadge: "{days} dagen gratis proberen",
  freeForever: "Altijd gratis",
  currentPlan: "Huidig abonnement",
  startTrial: "Probeer {days} dagen gratis",
  upgradeTo: "Upgraden naar {plan}",
  switchTo: "Overstappen naar {plan}",
  goodToKnow: {
    title: "Goed om te weten",
    approve:
      "• Als je op een abonnement klikt, opent de beveiligde abonnementspagina van Shopify, waar je de kosten goedkeurt. Daar kun je kiezen voor maandelijkse of jaarlijkse betaling.",
    downgrade:
      "• Als je downgradet, wordt er niets verwijderd — extra pagina's en functies worden voor klanten verborgen tot je weer upgradet.",
    devStores: "• Ontwikkelwinkels kunnen elk abonnement gratis testen.",
  },
  /** Taglines and feature lists per plan id (English copies also live in app/lib/plans.ts for non-UI code) */
  defs: {
    free: {
      tagline: "Begin met de basis",
      features: [
        "2 accountpagina's",
        "Templates voor Bestelling volgen, Facturen, Helpcentrum en Contact",
        "Blokken voor tekst, afbeelding, knop, veelgestelde vragen en bestellingen",
        "Pagina's nemen automatisch de kleuren en lettertypen van je winkel over",
      ],
    },
    advanced: {
      tagline: "Alles wat een groeiende winkel nodig heeft",
      features: [
        "10 accountpagina's",
        "8 paginatemplates (alle behalve de factuurmodule)",
        "Pagina met speciale aanbiedingen en je kortingscodes",
        "Verlanglijst, retouren en supportverzoeken",
        "Klanten kunnen binnen een tijdslimiet annuleren of hun adres wijzigen",
        "Inbox voor verzoeken in je beheeromgeving",
        "Klantprofielvelden (verjaardag, KvK-nummer…) opgeslagen in Shopify",
        "Profielvelden voor klanten (verjaardag, KvK-nummer…) opgeslagen in Shopify",
        "Klanten kunnen hun account verwijderen vanaf hun profielpagina",
      ],
    },
    pro: {
      tagline: "Persoonlijke ervaringen op grote schaal",
      features: [
        "Onbeperkt accountpagina's",
        "Alles uit Advance",
        "Toon aanbiedingen alleen aan klanten met een tag (bijv. VIP, Groothandel)",
        "Plan aanbiedingen in met een start- en einddatum",
        "Verwijder het kleine label “Powered by AccountCraft”",
        "Support met voorrang",
      ],
    },
    premium: {
      tagline: "Koppel je winkel aan je andere systemen",
      features: [
        "Alles uit Pro",
        "Alle 9 paginatemplates, inclusief de factuurmodule",
        "Factuurmodule: doorzoekbare factuurtabel met inkoopordernummers en je eigen velden",
        "Eigen factuurontwerp met HTML, CSS en Liquid",
        "Tabelblok voor elke pagina",
        "Bestellingswebhooks: stuur elke nieuwe bestelling naar je eigen systeem",
        "Orders-API: toon bestellingen uit je ERP, kassa of andere systemen naast Shopify-bestellingen",
        "Support met voorrang",
      ],
    },
  },
};
