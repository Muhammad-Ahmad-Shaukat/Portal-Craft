// In-app "User guide" (app/routes/app.help.tsx).
export const help = {
  title: "Handleiding",
  subtitle: "Alles wat je nodig hebt om AccountCraft in te stellen — zonder code",
  contents: "Inhoud",
  sections: {
    start: "Aan de slag",
    pages: "Pagina's en menulinks",
    blocks: "Blokken uitgelegd",
    deals: "Speciale aanbiedingen",
    orders: "Bestellingen wijzigen of annuleren",
    wishlist: "Verlanglijstknop",
    requests: "Klantverzoeken",
    plans: "Abonnementen en facturering",
    faq: "Problemen oplossen",
  },
  start: {
    title: "Aan de slag",
    intro:
      "AccountCraft voegt extra pagina's toe aan de accounts van je klanten — zoals facturen, het volgen van bestellingen of speciale aanbiedingen. Instellen duurt ongeveer een minuut:",
    createBold: "Maak een pagina aan",
    createRest: " via Accountpagina's › Pagina toevoegen. Kies een template, pas de tekst aan en klik op Opslaan.",
    addBold: "Voeg AccountCraft toe aan klantaccounts (eenmalig)",
    addRest1: ": klik op “Editor openen”. De editor van Shopify opent direct bij AccountCraft — klik op ",
    addAdd: "Toevoegen",
    addRest2: " en daarna op ",
    addSave: "Opslaan",
    addRest3: ".",
    doneBold: "Klaar!",
    doneRest: " Je live pagina's verschijnen automatisch met hun naam in het klantaccountmenu.",
    createButton: "Pagina aanmaken",
    pagesButton: "Naar Accountpagina's",
  },
  pages: {
    title: "Pagina's en het menu",
    liveBold: "Live pagina's staan automatisch in het menu",
    liveRest: ", met de naam van de pagina. Geef je een pagina een andere naam, dan verandert het menu-item mee.",
    hideBold: "Verberg een pagina",
    hideRest:
      " met de knop “Verbergen” — hij wordt uit het menu gehaald tot je hem weer live zet. Verwijder je een pagina, dan verdwijnt hij ook uit het menu.",
    syncBold: "Menu niet bijgewerkt?",
    syncRest: " Klik op “Menu nu synchroniseren” op het scherm Accountpagina's.",
    linkBefore: "Achter de schermen gebruikt elke pagina een ",
    linkBold: "menulink",
    linkAfter:
      " (“AccountCraft page 1”, “2”…). Je ziet deze namen alleen in de editor van Shopify — je hoeft ze nooit zelf in te stellen.",
  },
  blocks: {
    title: "Blokken uitgelegd",
    intro: "Pagina's zijn opgebouwd uit blokken. Klik op een blok in de editor (of in de voorbeeldweergave) om het aan te passen.",
  },
  deals: {
    title: "Speciale aanbiedingen",
    steps: {
      discount: "Maak een kortingscode aan bij Kortingen in Shopify (als je dat nog niet hebt gedaan).",
      add: "Klik in AccountCraft › Speciale aanbiedingen op “Aanbieding toevoegen”, kies de code en geef hem een vriendelijke titel.",
      block: "Voeg een blok “Speciale aanbiedingen” toe aan een pagina (of gebruik de template “Speciale aanbiedingen voor jou”).",
    },
    note: "Met Pro kun je een aanbieding alleen tonen aan klanten met een bepaalde tag (zoals VIP) en een start- en einddatum instellen. Klanten kunnen de code kopiëren of op de knop tikken om hem toe te passen.",
  },
  orders: {
    title: "Bestellingen wijzigen of annuleren",
    intro: "Laat klanten kort na het bestellen zelf foutjes herstellen — dat scheelt jou supportmails.",
    items: {
      limit: "Kies bij Instellingen de tijdslimiet (5 minuten tot 24 uur, of een eigen waarde).",
      what: "Klanten kunnen de bestelling annuleren en/of het bezorgadres wijzigen (straat, plaats, postcode, telefoon).",
      shipped: "Zodra een bestelling is verzonden, kan hij niet meer worden gewijzigd, ook niet binnen de tijdslimiet.",
      button:
        "Er verschijnt een knop “Wijzigen of annuleren” bij de bestelling zelf. Zet deze eenmalig aan door “AccountCraft: Change or cancel order” toe te voegen in de editor voor checkout en accounts.",
      log: "Elke wijziging staat onderaan bij Klantverzoeken.",
    },
  },
  wishlist: {
    title: "Verlanglijstknop",
    steps: {
      themes: "Ga naar Onlinewinkel › Thema's › Aanpassen.",
      block: "Open een productpagina, klik op “Blok toevoegen” en kies “Wishlist button” (onder Apps).",
      page: "Voeg een pagina toe met de template Verlanglijst, zodat klanten kunnen zien wat ze hebben bewaard.",
    },
    button: "Thema's openen",
  },
  requests: {
    title: "Klantverzoeken",
    body: "Gebruiken klanten een blok “Retour-/supportformulier”, dan komt hun verzoek binnen bij Klantverzoeken. Pas de status aan terwijl je ermee bezig bent (Nieuw › Bezig › Afgerond) en gebruik “Beantwoorden per e-mail” om te reageren. Klanten zien de status op hun pagina.",
  },
  plans: {
    title: "Abonnementen en facturering",
    paidPrice: "{price}/maand of {yearly}/jaar · {days} dagen gratis proberen",
    free: "Gratis",
    pages: "{count} pagina's",
    unlimitedPages: "Onbeperkt pagina's",
    note: "Je betaalt via je Shopify-factuur. Downgraden verwijdert nooit iets — extra pagina's worden verborgen tot je weer upgradet.",
    compare: "Abonnementen vergelijken",
  },
  faq: {
    title: "Problemen oplossen",
    items: [
      {
        q: "Mijn pagina staat niet in het klantaccountmenu",
        a: "Controleer of de pagina live staat en klik daarna op “Menu nu synchroniseren” op het scherm Accountpagina's. Staat hij er nog steeds niet? Klik dan op “Editor openen” en controleer of AccountCraft is toegevoegd en opgeslagen.",
      },
      {
        q: "Klanten zien “Deze pagina is op dit moment niet beschikbaar”",
        a: "De pagina is verborgen of valt buiten de paginalimiet van je abonnement. Klik bij de pagina op “Live zetten” of upgrade je abonnement.",
      },
      {
        q: "Klanten zien “Deze pagina is nog niet ingesteld”",
        a: "Een oud menu-item verwijst naar een pagina die je hebt verwijderd. Klik op “Menu nu synchroniseren” en het item wordt verwijderd.",
      },
      {
        q: "Bestellingen, facturen of aanbiedingen tonen “Log in”",
        a: "Klanten moeten ingelogd zijn om hun bestellingen, facturen, aanbiedingen en verlanglijst te zien. Wil je het zelf testen? Log dan in op je winkel als klant (niet via de voorbeeldweergave van de editor) en open de pagina opnieuw. Gebeurt het daarna nog steeds, neem dan contact op met de support van AccountCraft en laat ons weten op welke pagina je was.",
      },
      {
        q: "Oude bestellingen worden niet getoond",
        a: "Shopify deelt alleen bestellingen van de afgelopen 60 dagen met apps, tenzij extra toegang is goedgekeurd.",
      },
      {
        q: "Kan ik kleuren en lettertypen aanpassen?",
        a: "Pagina's gebruiken automatisch de huisstijl van je winkel. Pas die aan via Instellingen › Checkout › Aanpassen › Branding.",
      },
    ],
  },
  contact: {
    title: "Meer hulp nodig?",
    body: "Mail ons en we reageren, meestal binnen één werkdag.",
    button: "Support mailen",
  },
};
