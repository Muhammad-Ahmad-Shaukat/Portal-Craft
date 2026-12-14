// Block and template text in this language (shape: CatalogText in app/lib/catalog.ts).
import type { CatalogText } from "../../lib/catalog";

export const fr: Partial<CatalogText> = {
  categories: {
    Content: "Contenu",
    Orders: "Commandes",
    "Customer engagement": "Fidélisation client",
  },
  blocks: {
    table: {"name": "Tableau", "description": "Des lignes et des colonnes, comme un guide des tailles ou une liste de prix. Devient des cartes sur mobile", "fields": {"title": {"label": "Titre"}, "table": {"label": "Tableau"}, "striped": {"label": "Ombrer une ligne sur deux"}}, "defaults": {"title": "Guide des tailles", "table": {"columns": ["Taille", "Poitrine (cm)", "Taille (cm)"], "rows": [["S", "86–91", "71–76"], ["M", "96–101", "81–86"], ["L", "106–111", "91–96"]]}}},
    invoice_table: {"name": "Tableau de factures", "description": "Toutes les commandes dans un tableau avec recherche et les colonnes de votre choix (n° de bon de commande, champs personnalisés…)", "fields": {"title": {"label": "Titre"}, "pageSize": {"label": "Commandes par page"}, "search": {"label": "Afficher une barre de recherche"}}, "defaults": {"title": "Vos factures"}},
    heading: {
      name: "Titre",
      description: "Un grand titre pour commencer une section",
      fields: { text: { label: "Texte du titre" } },
      defaults: { text: "Une nouvelle section" },
    },
    text: {
      name: "Texte",
      description: "Un paragraphe de texte",
      fields: { text: { label: "Texte" } },
      defaults: { text: "Écrivez ici quelque chose d'utile pour vos clients." },
    },
    image: {
      name: "Image",
      description: "Affichez une photo ou une bannière",
      fields: {
        url: {
          label: "Lien de l'image",
          help: "Astuce : importez l'image dans Contenu › Fichiers de votre interface administrateur Shopify, puis copiez son lien ici.",
          placeholder: "https://cdn.shopify.com/...",
        },
        alt: { label: "Décrivez l'image (pour les lecteurs d'écran)" },
      },
    },
    button: {
      name: "Bouton",
      description: "Un bouton qui ouvre un lien",
      fields: {
        label: { label: "Texte du bouton" },
        url: { label: "Où doit-il mener ?", placeholder: "https://" },
        style: {
          label: "Style",
          options: {
            primary: "Principal (plein)",
            secondary: "Discret (contour)",
          },
        },
      },
      defaults: { label: "Acheter maintenant" },
    },
    banner: {
      name: "Annonce",
      description: "Un encadré coloré pour mettre un message en avant",
      fields: {
        title: { label: "Titre" },
        text: { label: "Message" },
        tone: {
          label: "Couleur",
          options: {
            info: "Bleu – information",
            success: "Vert – bonne nouvelle",
            warning: "Jaune – à noter",
          },
        },
      },
      defaults: { title: "Livraison gratuite cette semaine", text: "Sur toutes les commandes de plus de 50 $." },
    },
    divider: {
      name: "Séparateur",
      description: "Une fine ligne pour séparer les sections",
    },
    faq: {
      name: "FAQ",
      description: "Des questions et réponses que les clients peuvent déplier",
      fields: {
        title: { label: "Titre de la section" },
        items: { label: "Questions" },
      },
      defaults: {
        title: "Questions fréquentes",
        items: [
          { q: "Quels sont les délais de livraison ?", a: "La plupart des commandes arrivent sous 3 à 5 jours ouvrés." },
          { q: "Puis-je retourner un article ?", a: "Oui, dans les 30 jours suivant la livraison, tant qu'il n'a pas été utilisé." },
        ],
      },
    },
    contact: {
      name: "Coordonnées",
      description: "E-mail, téléphone et horaires d'ouverture",
      fields: {
        title: { label: "Titre" },
        email: { label: "E-mail" },
        phone: { label: "Téléphone" },
        hours: { label: "Horaires d'ouverture" },
      },
      defaults: { title: "Nous contacter", hours: "Lun–ven, 9 h–17 h" },
    },
    page_links: {
      name: "Raccourcis vers les pages",
      description: "Des boutons menant à vos autres pages de compte",
      fields: { title: { label: "Titre" } },
      defaults: { title: "Explorez votre compte" },
    },
    order_tracking: {
      name: "Suivi de commande",
      description: "Les commandes récentes avec leur statut de livraison et leurs liens de suivi",
      fields: {
        title: { label: "Titre" },
        count: { label: "Nombre de commandes à afficher" },
      },
      defaults: { title: "Suivez vos commandes" },
    },
    invoices: {
      name: "Factures",
      description: "Les clients peuvent consulter et imprimer une facture pour chaque commande",
      fields: {
        title: { label: "Titre" },
        count: { label: "Nombre de commandes à afficher" },
      },
      defaults: { title: "Vos factures" },
    },
    order_changes: {
      name: "Modifier ou annuler une commande",
      description: "Les clients peuvent annuler ou changer l'adresse peu après avoir commandé",
      fields: {
        title: { label: "Titre" },
        intro: { label: "Courte explication" },
      },
      defaults: {
        title: "Besoin de modifier quelque chose ?",
        intro: "Vous pouvez annuler une commande ou mettre à jour l'adresse de livraison pendant un court moment après l'avoir passée.",
      },
    },
    deals: {
      name: "Offres spéciales",
      description: "Affiche les codes de réduction que vous ajoutez dans “Offres spéciales”",
      fields: {
        title: { label: "Titre" },
        empty: { label: "Message de remerciement quand il n'y a aucune offre" },
      },
      defaults: {
        title: "Des offres spéciales rien que pour vous",
        empty: "Il n'y a pas d'offre spéciale pour le moment. Merci pour votre fidélité : de nouvelles offres arrivent bientôt !",
      },
    },
    wishlist: {
      name: "Liste de souhaits",
      description: "Les produits que le client a enregistrés avec le bouton ♥",
      fields: {
        title: { label: "Titre" },
        empty: { label: "Texte quand la liste de souhaits est vide" },
      },
      defaults: { title: "Votre liste de souhaits", empty: "Touchez le ♥ sur n'importe quel produit pour l'enregistrer ici." },
    },
    profile_fields: {"name": "Détails du profil", "description": "Les clients remplissent vos champs de profil supplémentaires (anniversaire, numéro d'entreprise…). Enregistré sur le client dans Shopify", "fields": {"title": {"label": "Titre"}, "intro": {"label": "Courte explication"}, "buttonLabel": {"label": "Texte du bouton d'enregistrement"}}, "defaults": {"title": "Vos informations", "intro": "Aidez-nous à mieux vous connaître. Vous pouvez les modifier à tout moment.", "buttonLabel": "Enregistrer"}},
    request_form: {
      name: "Formulaire de retour / d'assistance",
      description: "Un formulaire qui envoie une demande dans votre boîte de réception Demandes",
      fields: {
        title: { label: "Titre" },
        intro: { label: "Courte explication" },
        kinds: {
          label: "Que peuvent demander les clients ?",
          options: {
            all: "Retours, échanges et aide générale",
            returns: "Retours et échanges uniquement",
            support: "Aide générale uniquement",
          },
        },
      },
      defaults: {
        title: "Faire un retour ou demander de l'aide",
        intro: "Dites-nous ce qui s'est passé et nous vous répondrons sous 1 à 2 jours ouvrés.",
      },
    },
  },
  templates: {
    "invoice-module": {"name": "Module factures", "description": "Un tableau de factures avec recherche, numéros de bon de commande et vos propres champs, plus votre facture personnalisée.", "title": "Factures", "blocks": [{"text": "Retrouvez n'importe quelle commande par son numéro ou son n° de bon de commande, et téléchargez sa facture."}, null]},
    "order-tracking": {
      name: "Suivi de commande",
      description: "Où est ma commande ? Statut de livraison et liens de suivi des commandes récentes.",
      title: "Suivre mes commandes",
      blocks: [
        { text: "Voyez où en sont vos commandes récentes et suivez vos colis." },
        null,
        {
          title: "Colis en retard ?",
          text: "Si votre commande n'est pas arrivée dans les 7 jours suivant l'expédition, contactez-nous et nous trouverons une solution.",
          tone: "info",
        },
      ],
    },
    invoices: {
      name: "Factures",
      description: "Les clients téléchargent ou impriment une vraie facture pour chaque commande.",
      title: "Factures",
      blocks: [{ text: "Téléchargez ou imprimez une facture pour chacune de vos commandes." }, null],
    },
    "help-center": {
      name: "Centre d'aide",
      description: "Les réponses aux questions courantes, avec vos coordonnées.",
      title: "Centre d'aide",
      blocks: [null, null, null],
    },
    "contact-us": {
      name: "Nous contacter",
      description: "Une page simple avec votre e-mail, votre téléphone et vos horaires d'ouverture.",
      title: "Nous contacter",
      blocks: [
        { text: "Nous sommes là pour vous aider" },
        { text: "Une question sur une commande ou un produit ? Contactez-nous à tout moment." },
        null,
      ],
    },
    "special-deals": {
      name: "Offres spéciales pour vous",
      description: "Montrez vos codes de réduction aux clients connectés, voire uniquement à vos VIP.",
      title: "Offres spéciales pour vous",
      blocks: [
        {
          title: "Réservé aux membres",
          text: "Ces offres vous sont réservées en tant que client connecté.",
          tone: "success",
        },
        null,
      ],
    },
    wishlist: {
      name: "Liste de souhaits",
      description: "Les produits que vos clients ont enregistrés avec le bouton ♥ de votre boutique.",
      title: "Ma liste de souhaits",
      blocks: [null],
    },
    "returns-support": {
      name: "Retours et assistance",
      description: "Les clients demandent un retour, un échange ou de l'aide : tout arrive dans votre boîte de réception Demandes.",
      title: "Retours et assistance",
      blocks: [
        null,
        null,
        {
          title: "Politique de retour",
          items: [
            { q: "De combien de temps est-ce que je dispose pour faire un retour ?", a: "30 jours à compter de la livraison." },
            { q: "Qui paie les frais de retour ?", a: "Les retours sont gratuits pour les articles défectueux. Sinon, des frais modiques s'appliquent." },
          ],
        },
      ],
    },
    "order-changes": {
      name: "Modifier ou annuler une commande",
      description: "Permettez aux clients d'annuler ou de corriger leur adresse dans les minutes qui suivent leur commande.",
      title: "Modifier une commande",
      blocks: [null],
    },
  },
};
