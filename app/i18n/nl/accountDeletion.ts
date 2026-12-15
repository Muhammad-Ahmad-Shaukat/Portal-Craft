// Scherm Account verwijderen (app/routes/app.account-deletion.tsx)
export const accountDeletion = {
  title: "Account verwijderen",
  subtitle: "Laat klanten hun account verwijderen vanaf hun profielpagina.",
  lockedTitle: "Beschikbaar met het Advance-abonnement",
  lockedBody:
    "Upgrade zodat klanten hun account zelf kunnen verwijderen. Je kunt dit scherm eerst bekijken.",
  seePlans: "Abonnementen bekijken",
  scopeTitle: "Nog één stap: keur de nieuwe toestemming goed",
  scopeBody:
    "Om klantgegevens te verwijderen heeft Shopify je akkoord nodig voor een nieuwe toestemming. Open AccountCraft vanuit je lijst met apps en keur de update goed wanneer Shopify erom vraagt. Tot die tijd kun je verzoeken ontvangen, maar niet goedkeuren.",
  settingsTitle: "Instellingen",
  enabled: "„Account verwijderen” tonen op de profielpagina",
  enabledHelp:
    "Klanten zien het zodra je het blok aan de profielpagina hebt toegevoegd (zie de stappen rechts).",
  mode: "Als een klant vraagt om zijn account te verwijderen",
  modes: {
    review: "Ik bekijk elk verzoek eerst (aanbevolen)",
    automatic: "Automatisch verwijderen",
    reviewHelp:
      "Verzoeken wachten hieronder tot je ze goedkeurt of afwijst. Handig als je eerst tegoed, abonnementen of openstaande bestellingen wilt controleren.",
    automaticHelp:
      "Shopify begint met verwijderen zodra de klant bevestigt. Je kunt het hieronder nog korte tijd stoppen.",
  },
  blockOpenOrders: "Wachten tot openstaande bestellingen zijn aangekomen",
  blockOpenOrdersHelp:
    "Klanten kunnen geen verzoek doen zolang een recente bestelling nog niet is verwerkt, zodat je ze er nog over kunt bereiken.",
  hideB2b: "Verbergen voor B2B-klanten",
  hideB2bHelp: "Klanten die bij een bedrijf horen zien „Account verwijderen” niet op hun profielpagina. Hun accounts beheer je meestal zelf.",
  reviewB2b: "B2B-klanten altijd zelf bekijken",
  reviewB2bHelp:
    "Klanten die bij een bedrijf horen wachten op je goedkeuring, ook bij automatisch verwijderen.",
  message: "Extra opmerking voor klanten (optioneel)",
  messageHelp:
    "Staat boven de knop, bijvoorbeeld wat er met tegoed of spaarpunten gebeurt.",
  messagePlaceholder: "Tegoed op je account vervalt.",
  save: "Opslaan",
  discard: "Wijzigingen negeren",
  waitingTitle: "Wacht op jou",
  noneWaiting: "Geen verzoeken in de wacht. Nieuwe verschijnen hier.",
  recentTitle: "Onlangs afgehandeld",
  customer: "Klant",
  reason: "Reden: {reason}",
  b2bNote: "B2B-klant, dus dit wacht op jouw beoordeling.",
  failedNote: "Shopify heeft het verwijderen niet geaccepteerd: {message}",
  approve: "Goedkeuren en verwijderen",
  retry: "Opnieuw proberen",
  decline: "Afwijzen",
  cancel: "Verwijderen stoppen",
  keep: "Account behouden",
  confirmTitle: "Account van {name} verwijderen?",
  confirmBody:
    "Shopify wist de persoonsgegevens van deze klant. Volgens de documentatie van Shopify begint dat een paar dagen na het verzoek, en tot dan kun je het hier stoppen. Daarna kan het niet ongedaan worden gemaakt. Shopify kan bestellingen bewaren die je winkel nodig heeft, zonder de persoonsgegevens van de klant.",
  confirmAction: "Account verwijderen",
  status: {
    pending: "In de wacht",
    failed: "Niet verwijderd",
    erasing: "Wordt verwijderd",
    declined: "Afgewezen",
    cancelled: "Gestopt",
  },
  done: {
    save: "Instellingen opgeslagen",
    approve: "Naar Shopify gestuurd om te verwijderen",
    decline: "Verzoek afgewezen",
    cancel: "Verwijderen gestopt",
  },
  errors: {
    locked: "Hiervoor heb je het Advance-abonnement nodig.",
    not_found: "Dit verzoek is al afgehandeld. Vernieuw de pagina.",
    unknown: "Er ging iets mis. Probeer het opnieuw.",
    shopify: "Shopify meldde: {message}",
  },
  setupTitle: "Toevoegen aan de profielpagina",
  setup1: "Zet het hierboven aan en klik op Opslaan.",
  setup2:
    "Klik op „Editor openen”. Die opent bij het blok AccountCraft: Delete account.",
  setup3:
    "Voeg het blok onderaan de profielpagina toe (daar staat het standaard) en klik in de editor op Opslaan.",
  openEditor: "Editor openen",
  howTitle: "Zo werkt het",
  how1: "Klanten openen hun profielpagina, klikken op Account verwijderen en bevestigen in een klein venster. Als ze willen, kunnen ze aangeven waarom ze vertrekken.",
  how2: "AccountCraft vraagt Shopify de gegevens van de klant te wissen. Shopify voert het verwijderen uit, en AccountCraft wist zijn eigen kopie (verlanglijst, verzoeken) zodra Shopify dat bevestigt.",
  how3: "Dit helpt bij privacywetten zoals de AVG, maar het is geen juridisch advies. Controleer wat je winkel moet bewaren.",
};
