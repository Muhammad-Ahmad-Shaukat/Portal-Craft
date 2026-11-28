// Page editor (app/routes/app.pages.$id.tsx)
export const editor = {
  notFound: "Page introuvable",
  untitled: "Page sans titre",
  saveFailed: "Nous n'avons pas pu enregistrer vos modifications. Veuillez réessayer.",
  back: "Pages de compte",
  badge: {
    overLimit: "Limite du forfait dépassée",
    live: "En ligne",
    hidden: "Masquée",
  },
  toast: {
    saved: "Page enregistrée",
    savedWithMenu: "Page enregistrée · {menu}",
    blockRemoved: "{block} supprimé",
    undo: "Annuler",
  },
  block: "Bloc",
  menuLink: {
    label: "Lien de menu",
    swap: "{link} — échanger avec “{owner}”",
    current: "{link} (actuel)",
    free: "{link} — libre",
    none: "Aucun lien de menu (les clients ne peuvent pas ouvrir cette page)",
    noneHelp: "Les clients ne peuvent pas ouvrir une page sans lien de menu.",
  },
  leave: {
    title: "Quitter sans enregistrer ?",
    leave: "Quitter et perdre les modifications",
    stay: "Rester et continuer",
    body: "Certaines modifications de cette page ne sont pas encore enregistrées.",
  },
  created: {
    title: "Votre page est prête !",
    /** {save}, {addPages} and {addMenu} are shown in bold */
    body: "Cliquez sur n'importe quel bloc de la page pour le modifier, puis appuyez sur {save}. Pour la montrer aux clients, utilisez {addPages} et {addMenu} à droite.",
    addPages: "Ajouter aux pages de compte",
    addMenu: "Ajouter au menu",
  },
  overLimit: {
    title: "Les clients ne peuvent pas voir cette page",
    body: "Votre forfait {plan} comprend {max} pages et celle-ci dépasse la limite. Vous pouvez toujours la modifier : elle réapparaîtra si vous passez à un forfait supérieur ou supprimez une autre page.",
  },
  lockedBlock: "Les clients ne verront pas ce bloc avec votre forfait actuel.",
  deals: {
    body: "Ce bloc affiche les offres que vous ajoutez dans Offres spéciales.",
    action: "Gérer les offres",
  },
  orderChanges: {
    body: "Choisissez combien de temps les clients peuvent modifier leur commande dans Paramètres.",
    action: "Ouvrir les paramètres",
  },
  settings: {
    title: "Paramètres de la page",
    name: "Nom de la page",
    nameHelp: "Affiché comme titre de la page et comme nom de l'élément de menu.",
    live: "En ligne : afficher cette page dans le menu des comptes clients",
  },
  tip: "Astuce : cliquez sur n'importe quel bloc de la page pour le modifier. Les clients voient les couleurs et polices de votre boutique.",
  addBlock: "Ajouter un bloc",
};
