// In-app "User guide" (app/routes/app.help.tsx).
export const help = {
  title: "Guide d'utilisation",
  subtitle: "Tout ce qu'il faut pour configurer AccountCraft, sans aucun code",
  contents: "Sommaire",
  sections: {
    start: "Premiers pas",
    pages: "Pages et liens de menu",
    blocks: "Les blocs en détail",
    deals: "Offres spéciales",
    orders: "Modifier ou annuler des commandes",
    wishlist: "Bouton Liste de souhaits",
    requests: "Demandes clients",
    plans: "Forfaits et facturation",
    faq: "Dépannage",
  },
  start: {
    title: "Premiers pas",
    intro:
      "AccountCraft ajoute des pages supplémentaires aux comptes de vos clients, comme des factures, le suivi de commande ou des offres spéciales. La configuration prend environ une minute :",
    createBold: "Créez une page",
    createRest: " dans Pages de compte › Ajouter une page. Choisissez un modèle, modifiez le texte et appuyez sur Enregistrer.",
    addBold: "Ajoutez AccountCraft aux comptes clients (une seule fois)",
    addRest1: " : cliquez sur “Ouvrir l'éditeur”. L'éditeur de Shopify s'ouvre directement sur AccountCraft. Cliquez sur ",
    addAdd: "Ajouter",
    addRest2: ", puis sur ",
    addSave: "Enregistrer",
    addRest3: ".",
    doneBold: "C'est tout.",
    doneRest: " Vos pages en ligne apparaissent automatiquement dans le menu des comptes clients, avec leur nom.",
    createButton: "Créer une page",
    pagesButton: "Aller aux pages de compte",
  },
  pages: {
    title: "Les pages et le menu",
    liveBold: "Les pages en ligne sont ajoutées automatiquement au menu",
    liveRest: ", sous le nom de la page. Si vous renommez une page, l'élément de menu est renommé aussi.",
    hideBold: "Masquez une page",
    hideRest:
      " avec le bouton “Masquer” : elle est retirée du menu jusqu'à ce que vous la remettiez en ligne. Supprimer une page la retire aussi du menu.",
    syncBold: "Le menu ne s'est pas mis à jour ?",
    syncRest: " Cliquez sur “Synchroniser le menu” dans l'écran Pages de compte.",
    linkBefore: "En coulisses, chaque page utilise un ",
    linkBold: "lien de menu",
    linkAfter:
      " (“AccountCraft page 1”, “2”…). Vous ne voyez ces noms que dans l'éditeur de Shopify : vous n'avez jamais besoin de les configurer vous-même.",
  },
  blocks: {
    title: "Les blocs en détail",
    intro: "Les pages sont composées de blocs. Cliquez sur un bloc dans l'éditeur (ou dans l'aperçu) pour le modifier.",
  },
  deals: {
    title: "Offres spéciales",
    steps: {
      discount: "Créez un code de réduction dans la section Réductions de Shopify (si ce n'est pas déjà fait).",
      add: "Dans AccountCraft › Offres spéciales, cliquez sur “Ajouter une offre”, choisissez le code et donnez-lui un titre accrocheur.",
      block: "Ajoutez un bloc “Offres spéciales” à une page (ou utilisez le modèle “Offres spéciales pour vous”).",
    },
    note: "Avec Pro, vous pouvez réserver une offre aux clients ayant une balise (comme VIP) et définir des dates de début et de fin. Les clients peuvent copier le code ou toucher le bouton pour l'appliquer.",
  },
  orders: {
    title: "Modifier ou annuler des commandes",
    intro: "Laissez les clients corriger eux-mêmes leurs erreurs pendant un court moment après leur commande : moins d'e-mails d'assistance pour vous.",
    items: {
      limit: "Choisissez le délai (de 5 minutes à 24 heures, ou personnalisé) dans Paramètres.",
      what: "Les clients peuvent annuler la commande et/ou modifier l'adresse de livraison (rue, ville, code postal, téléphone).",
      shipped: "Une fois expédiée, une commande ne peut plus être modifiée, même pendant le délai.",
      button:
        "Un bouton “Modifier ou annuler” apparaît sur la commande elle-même. Activez-le une fois en ajoutant “AccountCraft: Change or cancel order” dans l'éditeur de paiement et de comptes.",
      log: "Chaque modification est listée en bas de la page Demandes clients.",
    },
  },
  wishlist: {
    title: "Bouton Liste de souhaits",
    steps: {
      themes: "Allez dans Boutique en ligne › Thèmes › Personnaliser.",
      block: "Ouvrez une page produit, cliquez sur “Ajouter un bloc” et choisissez “Wishlist button” (sous Applications).",
      page: "Ajoutez une page avec le modèle Liste de souhaits pour que les clients voient ce qu'ils ont enregistré.",
    },
    button: "Ouvrir les thèmes",
  },
  requests: {
    title: "Demandes clients",
    body: "Lorsque des clients utilisent un bloc “Formulaire de retour / d'assistance”, leur demande arrive dans Demandes clients. Changez le statut au fil du traitement (Nouvelle › En cours › Traitée) et utilisez “Répondre par e-mail” pour répondre. Les clients voient le statut sur leur page.",
  },
  plans: {
    title: "Forfaits et facturation",
    paidPrice: "{price}/mois ou {yearly}/an · essai gratuit de {days} jours",
    free: "Gratuit",
    pages: "{count} pages",
    unlimitedPages: "Pages illimitées",
    note: "La facturation passe par votre facture Shopify. Passer à un forfait inférieur ne supprime jamais rien : les pages en trop sont masquées jusqu'à ce que vous repassiez à un forfait supérieur.",
    compare: "Comparer les forfaits",
  },
  faq: {
    title: "Dépannage",
    items: [
      {
        q: "Ma page n'apparaît pas dans le menu des comptes clients",
        a: "Vérifiez que la page est en ligne, puis cliquez sur “Synchroniser le menu” dans l'écran Pages de compte. Si elle n'apparaît toujours pas, cliquez sur “Ouvrir l'éditeur” et vérifiez qu'AccountCraft est bien ajouté et enregistré.",
      },
      {
        q: "Les clients voient “Cette page n'est pas disponible pour le moment”",
        a: "La page est masquée ou dépasse la limite de pages de votre forfait. Cliquez sur “Mettre en ligne” pour la page, ou passez à un forfait supérieur.",
      },
      {
        q: "Les clients voient “Cette page n'a pas encore été configurée”",
        a: "Un ancien élément de menu renvoie vers une page que vous avez supprimée. Cliquez sur “Synchroniser le menu” et il sera retiré.",
      },
      {
        q: "Les commandes, factures ou offres affichent “Veuillez vous connecter”",
        a: "Les clients doivent être connectés pour voir leurs commandes, factures, offres et liste de souhaits. Pour tester vous-même, connectez-vous à votre boutique en tant que client (pas depuis l'aperçu de l'éditeur) et rouvrez la page. Si le problème persiste, contactez l'assistance AccountCraft en précisant sur quelle page vous étiez.",
      },
      {
        q: "Les anciennes commandes n'apparaissent pas",
        a: "Shopify ne partage avec les applications que les commandes des 60 derniers jours, sauf si un accès supplémentaire a été approuvé.",
      },
      {
        q: "Puis-je changer les couleurs et les polices ?",
        a: "Les pages utilisent automatiquement l'image de marque de votre boutique. Modifiez-la dans Paramètres › Paiement › Personnaliser › Image de marque.",
      },
    ],
  },
  contact: {
    title: "Besoin d'aide ?",
    body: "Écrivez-nous et nous vous répondrons, généralement sous un jour ouvré.",
    button: "Contacter le support",
  },
};
