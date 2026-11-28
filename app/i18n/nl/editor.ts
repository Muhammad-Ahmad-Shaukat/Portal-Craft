// Page editor (app/routes/app.pages.$id.tsx)
export const editor = {
  notFound: "Pagina niet gevonden",
  untitled: "Naamloze pagina",
  saveFailed: "We konden je wijzigingen niet opslaan. Probeer het opnieuw.",
  back: "Accountpagina's",
  badge: {
    overLimit: "Boven abonnementslimiet",
    live: "Live",
    hidden: "Verborgen",
  },
  toast: {
    saved: "Pagina opgeslagen",
    savedWithMenu: "Pagina opgeslagen · {menu}",
    blockRemoved: "{block} verwijderd",
    undo: "Ongedaan maken",
  },
  block: "Blok",
  menuLink: {
    label: "Menulink",
    swap: "{link} — wisselen met “{owner}”",
    current: "{link} (huidig)",
    free: "{link} — vrij",
    none: "Geen menulink (klanten kunnen deze pagina niet openen)",
    noneHelp: "Klanten kunnen een pagina zonder menulink niet openen.",
  },
  leave: {
    title: "Weggaan zonder op te slaan?",
    leave: "Weggaan en wijzigingen kwijtraken",
    stay: "Blijven en verder bewerken",
    body: "Je hebt wijzigingen op deze pagina die nog niet zijn opgeslagen.",
  },
  created: {
    title: "Je pagina is klaar!",
    /** {save}, {addPages} and {addMenu} are shown in bold */
    body: "Klik op een blok op de pagina om het aan te passen en klik daarna op {save}. Wil je de pagina aan klanten laten zien? Gebruik dan {addPages} en {addMenu} aan de rechterkant.",
    addPages: "Toevoegen aan accountpagina's",
    addMenu: "Toevoegen aan menu",
  },
  overLimit: {
    title: "Klanten kunnen deze pagina niet zien",
    body: "Je {plan}-abonnement bevat {max} pagina's en deze pagina valt buiten die limiet. Je kunt hem nog steeds bewerken — hij verschijnt weer zodra je upgradet of een andere pagina verwijdert.",
  },
  lockedBlock: "Klanten zien dit blok niet met je huidige abonnement.",
  deals: {
    body: "Dit blok toont de aanbiedingen die je toevoegt bij Speciale aanbiedingen.",
    action: "Aanbiedingen beheren",
  },
  orderChanges: {
    body: "Kies bij Instellingen hoelang klanten wijzigingen kunnen doorvoeren.",
    action: "Instellingen openen",
  },
  settings: {
    title: "Pagina-instellingen",
    name: "Paginanaam",
    nameHelp: "Wordt getoond als paginatitel en als naam van het menu-item.",
    live: "Live — toon deze pagina in het klantaccountmenu",
  },
  tip: "Tip: klik op een blok op de pagina om het te bewerken. Klanten zien de kleuren en lettertypen van je eigen winkel.",
  addBlock: "Blok toevoegen",
};
