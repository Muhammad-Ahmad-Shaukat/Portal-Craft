// Builds the App Store listing images (1600×900) in several languages.
// Every screen copies the real PortalCraft UI and uses the app's own wording for each language
// (app/i18n, app/i18n/catalog, extensions/account-pages/src/shared/tr-*.ts).
//
//   node branding/listing-images/build.mjs            → writes html/ and renders png/<lang>/*.png with Chrome
//   node branding/listing-images/build.mjs --html     → only writes the HTML (open in a browser to tweak)
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const icon = pathToFileURL(join(here, "..", "portalcraft-icon-1200.png")).href;

// ---------------------------------------------------------------- text per language
const T = {
  en: {
    store: "Your Store",
    nav: { orders: "Orders", profile: "Profile", track: "Track orders", invoices: "Invoices", help: "Help center", contact: "Contact us", deals: "Special deals for you", wish: "My wishlist", returns: "Returns & support", change: "Change an order" },
    tpl: ["Order tracking", "Invoices", "Help center", "Contact us", "Special deals for you", "Wishlist", "Returns & support", "Edit or cancel order"],
    date: "Dec 11, 2026", date2: "Dec 4, 2026", money: (n) => "$" + n.toFixed(2),
    order: (n) => `Order ${n}`, left: (m) => `${m} min left to make changes`, items: (c) => `${c} item(s)`,
    // 1 feature
    f_h1: ["Customer accounts", "your shoppers", "love"], f_p: "Invoices, order tracking, VIP deals and more in every customer account. Set up in minutes, no code.",
    f_chips: ["8 ready-made pages", "Added to the menu automatically", "Fewer support emails"],
    dealsTitle: "Special deals just for you", members: "Members only", membersText: "These offers are only available to you as a logged-in customer.",
    deal1: ["20% off everything", "Our thank-you to loyal customers."], deal2: ["10% off your next order", "Treat yourself to something new."],
    copy: "Copy code", shop: "Shop now", ends: "Ends Dec 31, 2026",
    yourInvoices: "Your invoices", viewInvoice: "View invoice", changeAddress: "Change address", cancelOrder: "Cancel order",
    // 2 templates
    t_h1: "8 ready-made pages.", t_em: "Start in one click.", t_p: "Order tracking, invoices, help center, deals, wishlist, returns and more. Pick one and it's live.",
    stats: ["Pages used", "Manage pages", "Open requests", "View inbox", "Active deals", "Manage deals", "Your plan", "Compare plans"], unlimited: "Unlimited",
    startTpl: "Start from a template", seeAll: "See all",
    menuCall: ["Added to your customer menu", "Automatically, with the page name"],
    // 3 order changes
    c_h1: "Customers fix their own orders.", c_em: "Fewer emails.", c_p: "Within a time limit you choose, customers change the delivery address or cancel. No support ticket needed.",
    changeTitle: "Need to change something?", changeIntro: "You can cancel an order or update the delivery address for a short time after placing it.",
    newAddr: "New delivery address", first: "First name", last: "Last name", street: "Street address", apt: "Apartment, suite, etc. (optional)", city: "City", zip: "Postcode / ZIP", phone: "Phone (optional)",
    country: "Country: United States, New York (can't be changed here)", save: "Save new address", never: "Never mind",
    set: ["Edit or cancel orders", "How long can customers make changes?", "15 minutes", "Customers can cancel their order", "Refund the payment automatically", "Put the items back in stock", "Customers can change the delivery address"],
    // 4 invoices & tracking
    i_h1: "Invoices and order tracking,", i_em: "built in.", i_p: "Customers print a proper invoice and follow every parcel from their account.",
    trackIntro: "See where your recent orders are and follow your parcels.", trackTitle: "Track your orders",
    inTransit: "In transit", delivered: "Delivered", trackWith: "Track with UPS", details: "View order details",
    late: ["Parcel late?", "If your order hasn't arrived within 7 days of shipping, contact us and we'll sort it out."],
    inv: { invoice: "Invoice", order: "Order", date: "Invoice date", billTo: "Bill to", payment: "Payment", paid: "Paid", item: "Item", qty: "Qty", total: "Total", subtotal: "Subtotal", shipping: "Shipping", print: "Print / Save as PDF" },
    // 5 returns
    r_h1: "Returns and support requests,", r_em: "in one inbox.", r_p: "Customers send a return, exchange or question from their account. You reply by email.",
    retTitle: "Start a return or ask for help", retIntro: "Tell us what happened and we'll get back to you within 1–2 business days.",
    need: "What do you need?", returnItem: "Return an item", which: "Which order? (optional)", reason: "Reason", wrongSize: "Wrong size", more: "Tell us more",
    moreText: "The jacket is a bit small. Could I swap it for a size L?", send: "Send request",
    policy: "Returns policy", q1: "How long do I have to return?", q2: "Who pays for return shipping?",
    req: ["Customer requests", "New", "In progress", "Return", "Exchange", "Reply by email", "Delivery problem", "Different size"],
    // 6 deals & wishlist
    d_h1: "VIP deals and wishlists", d_em: "bring shoppers back.", d_p: "Show your discount codes to logged-in customers and let them save products with a ♥.",
    wishTitle: "Your wishlist", from: (p) => `From ${p}`, view: "View", remove: "Remove",
    // 7 pages
    p_h1: "Every page in one place.", p_em: "Live in your menu.", p_p: "Hide, duplicate or edit any page. Your customer account menu stays in sync.",
    pagesTitle: "Account pages", pagesSub: "8 of Unlimited pages used on the Pro plan", addPage: "Add page", live: "Live · in menu", blocks: (n) => (n === 1 ? "1 block" : `${n} blocks`), hide: "Hide", edit: "Edit",
    langCall: ["Speaks your customers' language", "English, French, Spanish and Dutch"],
  },
  fr: {
    store: "Votre boutique",
    nav: { orders: "Commandes", profile: "Profil", track: "Suivre mes commandes", invoices: "Factures", help: "Centre d'aide", contact: "Nous contacter", deals: "Offres spéciales pour vous", wish: "Ma liste de souhaits", returns: "Retours et assistance", change: "Modifier une commande" },
    tpl: ["Suivi de commande", "Factures", "Centre d'aide", "Nous contacter", "Offres spéciales pour vous", "Liste de souhaits", "Retours et assistance", "Modifier ou annuler une commande"],
    date: "11 déc. 2026", date2: "4 déc. 2026", money: (n) => n.toFixed(2).replace(".", ",") + " $US",
    order: (n) => `Commande ${n}`, left: (m) => `Encore ${m} min pour faire des modifications`, items: (c) => `${c} article(s)`,
    f_h1: ["Des comptes clients", "que vos clients", "adorent"], f_p: "Factures, suivi de commande, offres VIP et plus dans chaque compte client. Prêt en quelques minutes, sans code.",
    f_chips: ["8 pages prêtes à l'emploi", "Ajout automatique au menu", "Moins d'e-mails au support"],
    dealsTitle: "Des offres spéciales rien que pour vous", members: "Réservé aux membres", membersText: "Ces offres vous sont réservées en tant que client connecté.",
    deal1: ["-20 % sur tout", "Notre merci à nos clients fidèles."], deal2: ["-10 % sur votre prochaine commande", "Faites-vous plaisir."],
    copy: "Copier le code", shop: "Acheter maintenant", ends: "Se termine le 31 déc. 2026",
    yourInvoices: "Vos factures", viewInvoice: "Voir la facture", changeAddress: "Modifier l'adresse", cancelOrder: "Annuler la commande",
    t_h1: "8 pages prêtes.", t_em: "En ligne en un clic.", t_p: "Suivi de commande, factures, centre d'aide, offres, liste de souhaits, retours et plus. Choisissez, c'est en ligne.",
    stats: ["Pages utilisées", "Gérer les pages", "Demandes en cours", "Voir la boîte de réception", "Offres actives", "Gérer les offres", "Votre forfait", "Comparer les forfaits"], unlimited: "Illimitées",
    startTpl: "Partir d'un modèle", seeAll: "Tout afficher",
    menuCall: ["Ajoutée au menu du compte client", "Automatiquement, avec le nom de la page"],
    c_h1: "Vos clients corrigent leurs commandes.", c_em: "Moins d'e-mails.", c_p: "Dans le délai que vous choisissez, ils modifient l'adresse de livraison ou annulent. Sans ticket d'assistance.",
    changeTitle: "Besoin de modifier quelque chose ?", changeIntro: "Vous pouvez annuler une commande ou mettre à jour l'adresse de livraison pendant un court moment après l'avoir passée.",
    newAddr: "Nouvelle adresse de livraison", first: "Prénom", last: "Nom", street: "Adresse", apt: "Appartement, bâtiment, etc. (facultatif)", city: "Ville", zip: "Code postal", phone: "Téléphone (facultatif)",
    country: "Pays : France (ne peut pas être modifié ici)", save: "Enregistrer la nouvelle adresse", never: "Laisser tomber",
    set: ["Modifier ou annuler des commandes", "Pendant combien de temps les clients peuvent-ils modifier leur commande ?", "15 minutes", "Les clients peuvent annuler leur commande", "Rembourser le paiement automatiquement", "Remettre les articles en stock", "Les clients peuvent modifier l'adresse de livraison"],
    i_h1: "Factures et suivi de commande,", i_em: "intégrés.", i_p: "Vos clients impriment une vraie facture et suivent chaque colis depuis leur compte.",
    trackIntro: "Voyez où en sont vos commandes récentes et suivez vos colis.", trackTitle: "Suivez vos commandes",
    inTransit: "En transit", delivered: "Livrée", trackWith: "Suivre avec UPS", details: "Voir le détail de la commande",
    late: ["Colis en retard ?", "Si votre commande n'est pas arrivée dans les 7 jours suivant l'expédition, contactez-nous et nous trouverons une solution."],
    inv: { invoice: "Facture", order: "Commande", date: "Date de facture", billTo: "Facturer à", payment: "Paiement", paid: "Payée", item: "Article", qty: "Qté", total: "Total", subtotal: "Sous-total", shipping: "Livraison", print: "Imprimer / Enregistrer en PDF" },
    r_h1: "Retours et demandes d'aide,", r_em: "dans une seule boîte.", r_p: "Vos clients envoient un retour, un échange ou une question depuis leur compte. Vous répondez par e-mail.",
    retTitle: "Faire un retour ou demander de l'aide", retIntro: "Dites-nous ce qui s'est passé et nous vous répondrons sous 1 à 2 jours ouvrés.",
    need: "De quoi avez-vous besoin ?", returnItem: "Retourner un article", which: "Quelle commande ? (facultatif)", reason: "Motif", wrongSize: "Mauvaise taille", more: "Dites-nous en plus",
    moreText: "La veste est un peu petite. Puis-je l'échanger contre une taille L ?", send: "Envoyer la demande",
    policy: "Politique de retour", q1: "De combien de temps est-ce que je dispose pour faire un retour ?", q2: "Qui paie les frais de retour ?",
    req: ["Demandes clients", "Nouvelle", "En cours", "Retour", "Échange", "Répondre par e-mail", "Problème de livraison", "Autre taille"],
    d_h1: "Offres VIP et listes de souhaits", d_em: "qui fidélisent.", d_p: "Montrez vos codes promo aux clients connectés et laissez-les enregistrer des produits avec un ♥.",
    wishTitle: "Votre liste de souhaits", from: (p) => `À partir de ${p}`, view: "Voir", remove: "Retirer",
    p_h1: "Toutes vos pages au même endroit.", p_em: "En ligne dans le menu.", p_p: "Masquez, dupliquez ou modifiez n'importe quelle page. Le menu du compte client reste synchronisé.",
    pagesTitle: "Pages de compte", pagesSub: "8 pages utilisées sur Illimitées avec le forfait Pro", addPage: "Ajouter une page", live: "En ligne · dans le menu", blocks: (n) => (n === 1 ? "1 bloc" : `${n} blocs`), hide: "Masquer", edit: "Modifier",
    langCall: ["Parle la langue de vos clients", "Français, anglais, espagnol et néerlandais"],
  },
  nl: {
    store: "Jouw winkel",
    nav: { orders: "Bestellingen", profile: "Profiel", track: "Bestellingen volgen", invoices: "Facturen", help: "Helpcentrum", contact: "Contact", deals: "Speciale aanbiedingen voor jou", wish: "Mijn verlanglijst", returns: "Retouren en support", change: "Bestelling wijzigen" },
    tpl: ["Bestelling volgen", "Facturen", "Helpcentrum", "Contact", "Speciale aanbiedingen voor jou", "Verlanglijst", "Retouren en support", "Bestelling wijzigen of annuleren"],
    date: "11 dec 2026", date2: "4 dec 2026", money: (n) => "US$ " + n.toFixed(2).replace(".", ","),
    order: (n) => `Bestelling ${n}`, left: (m) => `Nog ${m} min om wijzigingen door te voeren`, items: (c) => `${c} artikel(en)`,
    f_h1: ["Klantaccounts", "waar je klanten", "blij van worden"], f_p: "Facturen, bestellingen volgen, VIP-aanbiedingen en meer in elk klantaccount. In een paar minuten klaar, zonder code.",
    f_chips: ["8 kant-en-klare pagina's", "Automatisch in het menu", "Minder supportmails"],
    dealsTitle: "Speciale aanbiedingen, alleen voor jou", members: "Alleen voor leden", membersText: "Deze aanbiedingen zijn alleen beschikbaar voor jou als ingelogde klant.",
    deal1: ["20% korting op alles", "Ons bedankje voor trouwe klanten."], deal2: ["10% korting op je volgende bestelling", "Trakteer jezelf op iets nieuws."],
    copy: "Code kopiëren", shop: "Nu shoppen", ends: "Eindigt op 31 dec 2026",
    yourInvoices: "Je facturen", viewInvoice: "Factuur bekijken", changeAddress: "Adres wijzigen", cancelOrder: "Bestelling annuleren",
    t_h1: "8 kant-en-klare pagina's.", t_em: "Start met één klik.", t_p: "Bestellingen volgen, facturen, helpcentrum, aanbiedingen, verlanglijst, retouren en meer. Kies er één en hij staat live.",
    stats: ["Gebruikte pagina's", "Pagina's beheren", "Openstaande verzoeken", "Inbox bekijken", "Actieve aanbiedingen", "Aanbiedingen beheren", "Je abonnement", "Abonnementen vergelijken"], unlimited: "Onbeperkt",
    startTpl: "Begin met een template", seeAll: "Alles bekijken",
    menuCall: ["Toegevoegd aan het klantmenu", "Automatisch, met de naam van de pagina"],
    c_h1: "Klanten passen zelf hun bestelling aan.", c_em: "Minder mails.", c_p: "Binnen de tijd die jij kiest, wijzigen ze het bezorgadres of annuleren ze. Geen supportticket nodig.",
    changeTitle: "Iets wijzigen?", changeIntro: "Je kunt een bestelling annuleren of het bezorgadres aanpassen tot kort na het plaatsen ervan.",
    newAddr: "Nieuw bezorgadres", first: "Voornaam", last: "Achternaam", street: "Straat en huisnummer", apt: "Toevoeging, appartement, enz. (optioneel)", city: "Plaats", zip: "Postcode", phone: "Telefoon (optioneel)",
    country: "Land: Nederland (kan hier niet worden gewijzigd)", save: "Nieuw adres opslaan", never: "Laat maar",
    set: ["Bestellingen wijzigen of annuleren", "Hoelang kunnen klanten wijzigingen doorvoeren?", "15 minuten", "Klanten kunnen hun bestelling annuleren", "Betaling automatisch terugbetalen", "Artikelen terug op voorraad zetten", "Klanten kunnen het bezorgadres wijzigen"],
    i_h1: "Facturen en bestellingen volgen,", i_em: "ingebouwd.", i_p: "Klanten printen een echte factuur en volgen elk pakket vanuit hun account.",
    trackIntro: "Bekijk waar je recente bestellingen zijn en volg je pakketten.", trackTitle: "Volg je bestellingen",
    inTransit: "Onderweg", delivered: "Bezorgd", trackWith: "Volgen via UPS", details: "Bestelgegevens bekijken",
    late: ["Pakket te laat?", "Is je bestelling binnen 7 dagen na verzending nog niet aangekomen? Neem contact met ons op, dan lossen we het op."],
    inv: { invoice: "Factuur", order: "Bestelling", date: "Factuurdatum", billTo: "Factuuradres", payment: "Betaling", paid: "Betaald", item: "Artikel", qty: "Aantal", total: "Totaal", subtotal: "Subtotaal", shipping: "Verzending", print: "Afdrukken / Opslaan als pdf" },
    r_h1: "Retouren en hulpvragen,", r_em: "in één inbox.", r_p: "Klanten sturen een retour, ruilverzoek of vraag vanuit hun account. Jij antwoordt per e-mail.",
    retTitle: "Start een retour of vraag om hulp", retIntro: "Vertel ons wat er is gebeurd, dan nemen we binnen 1–2 werkdagen contact met je op.",
    need: "Waarmee kunnen we je helpen?", returnItem: "Een artikel retourneren", which: "Welke bestelling? (optioneel)", reason: "Reden", wrongSize: "Verkeerde maat", more: "Vertel ons meer",
    moreText: "De jas is iets te klein. Kan ik hem ruilen voor maat L?", send: "Verzoek versturen",
    policy: "Retourbeleid", q1: "Hoelang heb ik om te retourneren?", q2: "Wie betaalt de retourzending?",
    req: ["Klantverzoeken", "Nieuw", "Bezig", "Retour", "Ruilen", "Beantwoorden per e-mail", "Probleem met bezorging", "Andere maat"],
    d_h1: "VIP-aanbiedingen en verlanglijsten", d_em: "die klanten terugbrengen.", d_p: "Toon je kortingscodes aan ingelogde klanten en laat ze producten bewaren met een ♥.",
    wishTitle: "Je verlanglijst", from: (p) => `Vanaf ${p}`, view: "Bekijken", remove: "Verwijderen",
    p_h1: "Al je pagina's op één plek.", p_em: "Live in je menu.", p_p: "Verberg, dupliceer of bewerk elke pagina. Het menu van het klantaccount blijft automatisch bij.",
    pagesTitle: "Accountpagina's", pagesSub: "8 van Onbeperkt pagina's gebruikt met het Pro-abonnement", addPage: "Pagina toevoegen", live: "Live · in menu", blocks: (n) => (n === 1 ? "1 blok" : `${n} blokken`), hide: "Verbergen", edit: "Bewerken",
    langCall: ["Spreekt de taal van je klanten", "Nederlands, Engels, Frans en Spaans"],
  },
};

// Sample people per language (address form, invoice)
const PEOPLE = {
  en: { first: "Henry", last: "Smith", street: "124 Susquehanna St", city: "Binghamton", zip: "13901", place: "Binghamton, NY" },
  fr: { first: "Camille", last: "Martin", street: "18 rue des Lilas", city: "Lyon", zip: "69003", place: "Lyon, France" },
  nl: { first: "Sanne", last: "de Vries", street: "Prinsengracht 263", city: "Amsterdam", zip: "1016 GV", place: "Amsterdam, NL" },
  es: { first: "Lucía", last: "García", street: "Calle de Alcalá 48", city: "Madrid", zip: "28014", place: "Madrid, España" },
};

T.es = {
  store: "Tu tienda",
  nav: { orders: "Pedidos", profile: "Perfil", track: "Seguir pedidos", invoices: "Facturas", help: "Centro de ayuda", contact: "Contáctanos", deals: "Ofertas especiales para ti", wish: "Mi lista de deseos", returns: "Devoluciones y soporte", change: "Cambiar un pedido" },
  tpl: ["Seguimiento de pedidos", "Facturas", "Centro de ayuda", "Contáctanos", "Ofertas especiales para ti", "Lista de deseos", "Devoluciones y soporte", "Editar o cancelar pedido"],
  date: "11 dic 2026", date2: "4 dic 2026", money: (n) => n.toFixed(2).replace(".", ",") + " US$",
  order: (n) => `Pedido ${n}`, left: (m) => `Quedan ${m} min para hacer cambios`, items: (c) => `${c} artículo(s)`,
  f_h1: ["Cuentas de cliente", "que tus clientes", "adoran"], f_p: "Facturas, seguimiento de pedidos, ofertas VIP y más en cada cuenta de cliente. Listo en minutos, sin código.",
  f_chips: ["8 páginas listas para usar", "Se añaden solas al menú", "Menos correos de soporte"],
  dealsTitle: "Ofertas especiales solo para ti", members: "Solo para miembros", membersText: "Estas ofertas solo están disponibles para ti como cliente con sesión iniciada.",
  deal1: ["20 % de descuento en todo", "Nuestro agradecimiento a los clientes fieles."], deal2: ["10 % de descuento en tu próximo pedido", "Date un capricho."],
  copy: "Copiar código", shop: "Comprar ahora", ends: "Termina el 31 dic 2026",
  yourInvoices: "Tus facturas", viewInvoice: "Ver factura", changeAddress: "Cambiar dirección", cancelOrder: "Cancelar pedido",
  t_h1: "8 páginas listas para usar.", t_em: "Empieza con un clic.", t_p: "Seguimiento de pedidos, facturas, centro de ayuda, ofertas, lista de deseos, devoluciones y más. Elige una y ya está publicada.",
  stats: ["Páginas usadas", "Gestionar páginas", "Solicitudes abiertas", "Ver bandeja", "Ofertas activas", "Gestionar ofertas", "Tu plan", "Comparar planes"], unlimited: "Ilimitadas",
  startTpl: "Empieza con una plantilla", seeAll: "Ver todas",
  menuCall: ["Añadida al menú de la cuenta", "Automáticamente, con el nombre de la página"],
  c_h1: "Tus clientes corrigen sus pedidos.", c_em: "Menos correos.", c_p: "Dentro del plazo que tú eliges, cambian la dirección de envío o cancelan. Sin tickets de soporte.",
  changeTitle: "¿Necesitas cambiar algo?", changeIntro: "Puedes cancelar un pedido o cambiar la dirección de envío durante un breve tiempo después de realizarlo.",
  newAddr: "Nueva dirección de envío", first: "Nombre", last: "Apellidos", street: "Dirección", city: "Ciudad", zip: "Código postal",
  save: "Guardar nueva dirección", never: "No, gracias",
  set: ["Editar o cancelar pedidos", "¿Cuánto tiempo tienen los clientes para hacer cambios?", "15 minutos", "Los clientes pueden cancelar su pedido", "Reembolsar el pago automáticamente", "Volver a añadir los artículos al inventario", "Los clientes pueden cambiar la dirección de envío"],
  i_h1: "Facturas y seguimiento de pedidos,", i_em: "integrados.", i_p: "Tus clientes imprimen una factura de verdad y siguen cada paquete desde su cuenta.",
  trackIntro: "Consulta dónde están tus pedidos recientes y sigue tus paquetes.", trackTitle: "Sigue tus pedidos",
  inTransit: "En tránsito", delivered: "Entregado", trackWith: "Seguir con UPS", details: "Ver detalles del pedido",
  inv: { invoice: "Factura", order: "Pedido", date: "Fecha de factura", billTo: "Facturar a", payment: "Pago", paid: "Pagado", item: "Artículo", qty: "Cant.", total: "Total", subtotal: "Subtotal", shipping: "Envío", print: "Imprimir / Guardar como PDF" },
  r_h1: "Devoluciones y solicitudes de ayuda,", r_em: "en una sola bandeja.", r_p: "Tus clientes envían una devolución, un cambio o una pregunta desde su cuenta. Tú respondes por correo.",
  retTitle: "Inicia una devolución o pide ayuda", retIntro: "Cuéntanos qué ha pasado y te responderemos en 1–2 días hábiles.",
  need: "¿Qué necesitas?", returnItem: "Devolver un artículo", which: "¿Qué pedido? (opcional)", reason: "Motivo", wrongSize: "Talla incorrecta", more: "Cuéntanos más",
  moreText: "La chaqueta me queda un poco pequeña. ¿Puedo cambiarla por una talla L?", send: "Enviar solicitud",
  req: ["Solicitudes de clientes", "Nueva", "En curso", "Devolución", "Cambio", "Responder por correo", "Problema con la entrega", "Otra talla"],
  d_h1: "Ofertas VIP y listas de deseos", d_em: "que hacen volver a tus clientes.", d_p: "Muestra tus códigos de descuento a los clientes con sesión iniciada y deja que guarden productos con un ♥.",
  wishTitle: "Tu lista de deseos", from: (p) => `Desde ${p}`, view: "Ver", remove: "Quitar",
  p_h1: "Todas tus páginas en un solo lugar.", p_em: "Publicadas en tu menú.", p_p: "Oculta, duplica o edita cualquier página. El menú de la cuenta de cliente se mantiene sincronizado.",
  pagesTitle: "Páginas de cuenta", pagesSub: "8 de Ilimitadas páginas usadas en el plan Pro", addPage: "Añadir página", live: "Publicada · en el menú", blocks: (n) => (n === 1 ? "1 bloque" : `${n} bloques`), hide: "Ocultar", edit: "Editar",
  langCall: ["Habla el idioma de tus clientes", "Español, inglés, francés y neerlandés"],
};

// ---------------------------------------------------------------- icons (line icons, Polaris style)
const I = {
  tracking: '<path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>',
  invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5"/><circle cx="12" cy="16.8" r=".6" fill="currentColor"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  deal: '<path d="M12 3l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.8 2.6.8 2.6-2.3 1.4-.9 2.6-2.7-.2L12 21l-2.2-1.6-2.7.2-.9-2.6-2.3-1.4.8-2.6-.8-2.6 2.3-1.4.9-2.6 2.7.2z"/><path d="M9.5 14.5l5-5"/>',
  heart: '<path d="M12 20s-7-4.4-9-8.6C1.6 8.3 3.6 5 7 5c2 0 3.4 1.1 5 2.8C13.6 6.1 15 5 17 5c3.4 0 5.4 3.3 4 6.4-2 4.2-9 8.6-9 8.6z"/>',
  ret: '<path d="M9 14l-4-4 4-4"/><path d="M5 10h9a5 5 0 0 1 0 10h-2"/>',
  edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/><path d="M14 11v6M11 14h6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="M7 10l5 5 5-5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
};
const svg = (k, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
const TPL_ICONS = ["tracking", "invoice", "help", "phone", "deal", "heart", "ret", "edit"];

// ---------------------------------------------------------------- shared CSS
const CSS = `
:root{--ink:#16123a;--muted:#6b6790;--line:#e9e6f5;--violet:#5b3df5;--gold:#ffb21e;--blue:#005bd3;--ca-line:#dedede;--ca-muted:#6d7175}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1600px;height:900px;overflow:hidden}
body{font-family:Inter,"Segoe UI",system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased;
  background:radial-gradient(1000px 650px at 8% 0%,#8a6bff 0%,rgba(138,107,255,0) 60%),radial-gradient(900px 700px at 100% 100%,#2a14b8 0%,rgba(42,20,184,0) 60%),linear-gradient(135deg,#5536f0 0%,#3d20d6 55%,#2b16a8 100%)}
.glow{position:absolute;border-radius:50%;filter:blur(80px);opacity:.35}
.head{position:absolute;left:90px;top:44px;right:90px;display:flex;justify-content:space-between;align-items:flex-start;gap:40px}
.head h1{font-size:44px;line-height:1.08;font-weight:800;letter-spacing:-.03em}
.head h1 em,.hero h1 em{font-style:normal;color:var(--gold)}
.head p{font-size:19px;color:rgba(255,255,255,.86);margin-top:12px;max-width:1080px;line-height:1.4}
.brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:22px;white-space:nowrap;padding-top:6px}
.brand img{width:46px;height:46px;border-radius:12px}
.win{position:absolute;background:#fff;color:#303030;border-radius:20px 20px 0 0;box-shadow:0 40px 90px rgba(12,5,70,.45);overflow:hidden}
.bar{height:42px;background:#f6f6f7;border-bottom:1px solid #e3e3e3;display:flex;align-items:center;gap:8px;padding:0 18px}
.dot{width:11px;height:11px;border-radius:50%}
.url{margin-left:14px;flex:1;max-width:560px;height:24px;border-radius:8px;background:#fff;border:1px solid #e3e3e3;font-size:12.5px;color:#8a8a8a;display:flex;align-items:center;padding-left:12px}
.callout{position:absolute;background:#fff;color:var(--ink);border-radius:16px;box-shadow:0 24px 55px rgba(12,5,70,.4);padding:15px 20px;display:flex;gap:13px;align-items:center;font-size:16px;font-weight:700;z-index:5}
.callout small{display:block;font-size:13px;color:var(--muted);font-weight:500;margin-top:2px}
.cbox{font-weight:400}
.cbox .ca-sub{white-space:nowrap}
.ci{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none;background:#e6f8ee;color:#11a35a}

/* customer account (Shopify new customer accounts look) */
.ca{display:flex;height:calc(100% - 42px);background:#fff;font-family:"Segoe UI",Inter,system-ui,sans-serif}
.ca-side{width:300px;padding:30px 0 0 40px;flex:none}
.ca-store{font-size:19px;font-weight:600;color:#000;margin-bottom:34px}
.ca-side a{display:block;font-size:18px;color:#707070;font-weight:500;padding:5px 12px 5px 0;line-height:1.3}
.ca-side a.on{color:#000;font-weight:600}
.ca-main{flex:1;padding:78px 44px 0 10px;min-width:0}
.ca-main h2{font-size:19px;font-weight:600;color:#000;margin-bottom:22px}
.ca-p{font-size:14.5px;color:#000;margin-bottom:16px}
.ca-card{border:1px solid #e3e3e3;border-radius:14px;padding:18px 18px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.04);margin-bottom:16px}
.ca-card h3{font-size:19px;font-weight:600;color:#000;margin-bottom:6px}
.ca-in{border:1px solid #e3e3e3;border-radius:12px;padding:14px 16px}
.ca-row{display:flex;justify-content:space-between;align-items:center;gap:12px}
.ca-strong{font-size:14.5px;font-weight:600;color:#000}
.ca-sub{font-size:14px;color:var(--ca-muted);margin-top:2px}
.ca-badge{font-size:12px;font-weight:600;color:#fff;background:#6b6b6b;border-radius:999px;padding:4px 10px;white-space:nowrap}
.ca-badge.green{background:#e3f1df;color:#0c5132}
.ca-badge.blue{background:#e0f0ff;color:#00527c}
.ca-btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 16px;border-radius:9px;font-size:14.5px;font-weight:600;white-space:nowrap}
.ca-btn.pri{background:var(--blue);color:#fff}
.ca-btn.sec{background:#fff;color:var(--blue);border:1px solid #d4d4d4}
.ca-link{color:var(--blue);font-size:14px;font-weight:500}
.ca-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ca-f{border:1px solid #d4d4d4;border-radius:9px;padding:6px 12px;min-height:48px;display:flex;flex-direction:column;justify-content:center}
.ca-f label{font-size:11.5px;color:#707070}
.ca-f span{font-size:14.5px;color:#000}
.ca-f.ph span{color:#707070}
.ca-f.sel{flex-direction:row;align-items:center;justify-content:space-between}
.ca-f.focus{border-color:var(--blue);box-shadow:0 0 0 1px var(--blue)}
.ca-banner{border-radius:12px;padding:12px 16px;font-size:14px;margin-bottom:16px}
.ca-banner b{display:block;margin-bottom:2px}
.ca-banner.ok{background:#e3f1df;color:#0c5132}
.ca-banner.info{background:#eaf4ff;color:#00527c}
.code{border:1.5px dashed #bdbdbd;border-radius:8px;padding:8px 14px;font-weight:700;font-size:14px;color:#000;letter-spacing:.04em}

/* Shopify admin (Polaris look) */
.adm{background:#f1f1f1;height:calc(100% - 42px);font-family:Inter,"Segoe UI",system-ui,sans-serif;color:#303030}
.adm-top{height:48px;background:#1a1a1a;color:#e3e3e3;display:flex;align-items:center;gap:10px;padding:0 20px;font-size:14px;font-weight:600}
.adm-top img{width:22px;height:22px;border-radius:6px}
.adm-body{padding:26px 36px}
.adm h2{font-size:22px;font-weight:700;color:#303030}
.pc{background:#fff;border-radius:13px;box-shadow:0 1px 0 rgba(0,0,0,.07),0 0 0 1px rgba(0,0,0,.06)}
.a-link{color:var(--blue);font-weight:500}
.a-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:9px;font-size:13.5px;font-weight:600;background:#303030;color:#fff;white-space:nowrap;box-shadow:inset 0 -1px 0 rgba(0,0,0,.5)}
.a-btn.sec{background:#fff;color:#303030;box-shadow:0 1px 0 rgba(0,0,0,.08),0 0 0 1px #d4d4d4}
.a-badge{display:inline-flex;font-size:12.5px;font-weight:600;padding:2px 9px;border-radius:8px;background:#b4fed2;color:#0c5132;white-space:nowrap}
.a-badge.gold{background:#ffef9d;color:#4f4700}
.a-badge.grey{background:#e3e3e3;color:#303030}
.a-ico{width:40px;height:40px;border-radius:10px;background:#d5ebff;color:#0068b8;display:grid;place-items:center;flex:none}
.a-ico.grey{background:#f1f1f1;color:#303030;border:1px solid #e3e3e3;width:36px;height:36px;border-radius:9px}
.cb{width:18px;height:18px;border-radius:5px;background:#303030;color:#fff;display:grid;place-items:center;flex:none}
`;

const page = (body, extra = "") => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}${extra}</style></head><body>${body}</body></html>`;

const head = (h1, em, p) => `<div class="head"><div><h1>${h1}<br><em>${em}</em></h1><p>${p}</p></div><div class="brand"><img src="${icon}" alt="">PortalCraft</div></div>`;
const bar = (url) => `<div class="bar"><span class="dot" style="background:#ff6b6b"></span><span class="dot" style="background:#ffc94d"></span><span class="dot" style="background:#4cd38a"></span><div class="url">${url}</div></div>`;
const caSide = (t, on) => `<nav class="ca-side"><div class="ca-store">${t.store}</div>${["orders", "profile", "track", "invoices", "help", "contact", "deals", "wish", "returns", "change"].map((k) => `<a class="${k === on ? "on" : ""}">${t.nav[k]}</a>`).join("")}</nav>`;
const adminTop = () => `<div class="adm-top"><img src="${icon}" alt="">PortalCraft</div>`;
const field = (label, value, cls = "") => `<div class="ca-f ${cls}">${label ? `<label>${label}</label>` : ""}<span>${value}</span></div>`;
const selectF = (label, value) => `<div class="ca-f sel"><div><label>${label}</label><span style="display:block;font-size:14.5px;color:#000">${value}</span></div>${svg("chev", 18)}</div>`;

// ---------------------------------------------------------------- the screens
function feature(t, lang) {
  const extra = `
  .hero{position:absolute;left:90px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}
  .hero .logo{display:flex;align-items:center;gap:16px;font-weight:800;font-size:30px;margin-bottom:34px}
  .hero .logo img{width:72px;height:72px;border-radius:18px;box-shadow:0 14px 34px rgba(0,0,0,.3)}
  .hero h1{font-size:${lang === "en" ? 64 : 56}px;line-height:1.04;font-weight:800;letter-spacing:-.035em}
  .hero p{font-size:21px;line-height:1.45;color:rgba(255,255,255,.88);margin-top:22px;max-width:560px}
  .chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:30px;max-width:600px}
  .chip{display:inline-flex;align-items:center;gap:9px;padding:10px 16px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);font-size:16px;font-weight:600}
  .chip svg{color:var(--gold)}
  .win{left:780px;top:120px;width:760px;height:600px;border-radius:20px}
  .ca-side{width:220px;padding-left:28px}.ca-side a{font-size:15.5px}.ca-main{padding:70px 26px 0 6px}`;
  const deal = (d, code) => `<div class="ca-card" style="margin-bottom:12px"><h3 style="font-size:17px">${d[0]}</h3><div class="ca-p" style="margin-bottom:6px">${d[1]}</div><div class="ca-sub" style="margin-bottom:10px">${t.ends}</div><div style="display:flex;gap:8px;align-items:center"><span class="code">${code}</span><span class="ca-btn sec" style="height:36px">${t.copy}</span><span class="ca-btn pri" style="height:36px">${t.shop}</span></div></div>`;
  return page(`
<div class="glow" style="width:520px;height:520px;background:#a68cff;left:-120px;top:-160px"></div>
<div class="hero">
  <div class="logo"><img src="${icon}" alt="">PortalCraft</div>
  <h1>${t.f_h1[0]}<br>${t.f_h1[1]} <em>${t.f_h1[2]}</em></h1>
  <p>${t.f_p}</p>
  <div class="chips">${t.f_chips.map((c) => `<span class="chip">${svg("check", 18, 3)}${c}</span>`).join("")}</div>
</div>
<div class="win">${bar("yourstore.com/account")}<div class="ca">${caSide(t, "deals")}<div class="ca-main">
  <h2>${t.nav.deals}</h2>
  <div class="ca-banner ok"><b>${t.members}</b>${t.membersText}</div>
  ${deal(t.deal1, "VIP20")}${deal(t.deal2, "WELCOME10")}
</div></div></div>
<div class="callout cbox" style="left:690px;bottom:70px;width:470px;display:block;padding:18px 20px">
  <div class="ca-row"><div><div class="ca-strong" style="font-size:16px">${t.order("#1002")}</div><div class="ca-sub">${t.date} · ${t.money(964.95)}</div></div><span class="ca-badge">${t.left(8)}</span></div>
  <div style="display:flex;gap:8px;margin-top:14px"><span class="ca-btn sec">${t.changeAddress}</span><span class="ca-btn sec" style="color:#c70a24">${t.cancelOrder}</span></div>
</div>
<div class="callout cbox" style="right:40px;bottom:40px;width:400px;display:block;padding:18px 20px">
  <div class="ca-strong" style="font-size:17px;margin-bottom:10px">${t.yourInvoices}</div>
  <div class="ca-row"><div><div class="ca-strong">${t.order("#1002")}</div><div class="ca-sub">${t.date} · ${t.money(964.95)}</div></div><span class="ca-btn sec" style="height:36px">${t.viewInvoice}</span></div>
</div>`, extra);
}

function templates(t) {
  const extra = `.win{left:90px;right:90px;top:276px;bottom:-30px}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:18px}
  .stat{padding:22px 22px}.stat small{display:block;font-size:13.5px;color:#616161}.stat b{display:block;font-size:24px;margin:6px 0 10px;color:#303030}.stat .a-link{display:block;text-align:center;font-size:14px}
  .tg{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .tc{border:1px solid #e3e3e3;border-radius:12px;padding:16px;font-weight:600;font-size:15px;min-height:124px;display:flex;flex-direction:column;justify-content:space-between;gap:14px}`;
  return page(`
${head(t.t_h1, t.t_em, t.t_p)}
<div class="win">${bar("admin.shopify.com/store/your-store/apps/portalcraft")}<div class="adm">${adminTop()}<div class="adm-body">
  <div class="stats">
    <div class="pc stat"><small>${t.stats[0]}</small><b>8 / ${t.unlimited}</b><span class="a-link">${t.stats[1]}</span></div>
    <div class="pc stat"><small>${t.stats[2]}</small><b>2</b><span class="a-link">${t.stats[3]}</span></div>
    <div class="pc stat"><small>${t.stats[4]}</small><b>2</b><span class="a-link">${t.stats[5]}</span></div>
    <div class="pc stat"><small>${t.stats[6]}</small><b>Pro</b><span class="a-link">${t.stats[7]}</span></div>
  </div>
  <div class="pc" style="padding:18px 20px">
    <div style="display:flex;justify-content:space-between;margin-bottom:14px"><b style="font-size:15px">${t.startTpl}</b><span class="a-link" style="font-size:14px">${t.seeAll}</span></div>
    <div class="tg">${t.tpl.map((n, i) => `<div class="tc"><span class="a-ico grey">${svg(TPL_ICONS[i], 18)}</span>${n}</div>`).join("")}</div>
  </div>
</div></div></div>
<div class="callout" style="right:60px;top:254px"><div class="ci">${svg("check", 20, 3)}</div><div>${t.menuCall[0]}<small>${t.menuCall[1]}</small></div></div>`, extra);
}

function orderChange(t, lang) {
  const p = PEOPLE[lang];
  const extra = `.win{left:90px;width:1000px;top:276px;bottom:-30px}
  .set{position:absolute;right:70px;top:326px;width:460px;padding:22px 24px;color:#303030;border-radius:16px;box-shadow:0 30px 70px rgba(12,5,70,.45)}
  .set h4{font-size:15px;margin-bottom:14px}.set .lbl{font-size:13.5px;margin-bottom:6px}
  .set .selx{border:1px solid #8a8a8a;border-radius:8px;height:34px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;font-size:14px;width:200px;margin-bottom:16px}
  .opt{display:flex;gap:10px;align-items:center;font-size:14px;margin-top:11px}.opt.sub{margin-left:28px}`;
  return page(`
${head(t.c_h1, t.c_em, t.c_p)}
<div class="win">${bar("yourstore.com/account/pages/change-an-order")}<div class="ca">${caSide(t, "change")}<div class="ca-main">
  <h2>${t.nav.change}</h2>
  <div class="ca-card"><h3>${t.changeTitle}</h3><div class="ca-p">${t.changeIntro}</div>
    <div class="ca-in">
      <div class="ca-row"><div><div class="ca-strong">${t.order("#1002")}</div><div class="ca-sub">${t.date} · ${t.money(964.95)}</div></div><span class="ca-badge">${t.left(8)}</span></div>
      <div class="ca-strong" style="margin:14px 0 10px">${t.newAddr}</div>
      <div class="ca-grid">${field(t.first, p.first)}${field(t.last, p.last)}<div style="grid-column:1/-1">${field(t.street, p.street, "focus")}</div>${field(t.city, p.city)}${field(t.zip, p.zip)}</div>
      <div style="display:flex;gap:10px;margin-top:14px"><span class="ca-btn pri">${t.save}</span><span class="ca-btn sec">${t.never}</span></div>
    </div>
  </div>
</div></div></div>
<div class="callout set" style="display:block">
  <h4>${t.set[0]}</h4>
  <div class="lbl">${t.set[1]}</div>
  <div class="selx">${t.set[2]}${svg("chev", 16)}</div>
  <div class="opt"><span class="cb">${svg("check", 14, 3)}</span>${t.set[3]}</div>
  <div class="opt sub"><span class="cb">${svg("check", 14, 3)}</span>${t.set[4]}</div>
  <div class="opt sub"><span class="cb">${svg("check", 14, 3)}</span>${t.set[5]}</div>
  <div class="opt"><span class="cb">${svg("check", 14, 3)}</span>${t.set[6]}</div>
</div>`, extra);
}

function invoices(t, lang) {
  const p = PEOPLE[lang];
  const v = t.inv;
  const extra = `.win{left:90px;width:880px;top:276px;bottom:-30px}
  .invoice{position:absolute;right:56px;top:316px;width:540px;background:#fff;color:#16123a;border-radius:16px;box-shadow:0 40px 90px rgba(12,5,70,.5);padding:30px 32px;transform:rotate(1.2deg);font-family:"Segoe UI",Inter,sans-serif}
  .invoice header{display:flex;justify-content:space-between;border-bottom:2px solid #16123a;padding-bottom:14px;margin-bottom:16px}
  .invoice h3{font-size:26px;font-weight:700}.invoice .m{font-size:12.5px;color:#6d7175}
  .meta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px;font-size:13px}
  .meta h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:#6d7175;margin-bottom:4px}
  table{width:100%;border-collapse:collapse;font-size:13.5px}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:#6d7175;border-bottom:1px solid #e3e3e3;padding:6px 4px}
  td{padding:9px 4px;border-bottom:1px solid #eee}.num{text-align:right}
  .tot{margin-left:auto;width:250px;margin-top:10px;font-size:13.5px}.tot div{display:flex;justify-content:space-between;padding:3px 0}
  .tot .g{border-top:2px solid #16123a;margin-top:6px;padding-top:8px;font-weight:700;font-size:15px}
  .print{position:absolute;top:-18px;right:26px;background:#16123a;color:#fff;font-size:13px;font-weight:700;padding:9px 14px;border-radius:10px;box-shadow:0 10px 24px rgba(0,0,0,.25)}`;
  const ord = (n, d, c, badge, cls, tracked) => `<div class="ca-in" style="margin-bottom:12px"><div class="ca-row"><div><div class="ca-strong">${t.order(n)}</div><div class="ca-sub">${d} · ${t.items(c)}</div></div><span class="ca-badge ${cls}">${badge}</span></div>
    ${tracked ? `<div style="margin-top:12px"><span class="ca-btn pri" style="height:36px">${t.trackWith}</span></div>` : ""}<div style="margin-top:10px"><span class="ca-link">${t.details}</span></div></div>`;
  return page(`
${head(t.i_h1, t.i_em, t.i_p)}
<div class="win">${bar("yourstore.com/account/pages/track-orders")}<div class="ca">${caSide(t, "track")}<div class="ca-main">
  <h2>${t.nav.track}</h2>
  <div class="ca-p">${t.trackIntro}</div>
  <div class="ca-card"><h3 style="margin-bottom:14px">${t.trackTitle}</h3>${ord("#1002", t.date, 2, t.inTransit, "blue", true)}${ord("#1001", t.date2, 1, t.delivered, "green", false)}</div>
</div></div></div>
<div class="invoice">
  <span class="print">${v.print}</span>
  <header><div><h3>${v.invoice}</h3><div class="m">${v.order} #1002</div></div><div style="text-align:right"><b>${t.store}</b><div class="m">hello@yourstore.com</div></div></header>
  <div class="meta"><div><h4>${v.date}</h4>${t.date}</div><div><h4>${v.billTo}</h4>${p.first} ${p.last}<br>${p.place}</div><div><h4>${v.payment}</h4>${v.paid}</div></div>
  <table><tr><th>${v.item}</th><th class="num">${v.qty}</th><th class="num">${v.total}</th></tr>
  <tr><td>The Complete Snowboard — Ice</td><td class="num">1</td><td class="num">${t.money(699.95)}</td></tr>
  <tr><td>The Collection Snowboard: Hydrogen</td><td class="num">1</td><td class="num">${t.money(250)}</td></tr></table>
  <div class="tot"><div><span>${v.subtotal}</span><span>${t.money(949.95)}</span></div><div><span>${v.shipping}</span><span>${t.money(15)}</span></div><div class="g"><span>${v.total}</span><span>${t.money(964.95)}</span></div></div>
</div>`, extra);
}

function returns(t) {
  const r = t.req;
  const extra = `.win{left:90px;width:980px;top:276px;bottom:-30px}
  .inbox{position:absolute;right:60px;top:326px;width:500px;padding:20px 22px;color:#303030;display:block;font-family:Inter,"Segoe UI",sans-serif}
  .inbox h4{font-size:16px;margin-bottom:14px}
  .rq{border:1px solid #e3e3e3;border-radius:12px;padding:14px 16px;margin-bottom:10px}
  .rq .top{display:flex;gap:8px;align-items:center;margin-bottom:6px}
  .rq p{font-size:13.5px;color:#616161;margin:4px 0 10px}`;
  return page(`
${head(t.r_h1, t.r_em, t.r_p)}
<div class="win">${bar("yourstore.com/account/pages/returns-support")}<div class="ca">${caSide(t, "returns")}<div class="ca-main">
  <h2>${t.nav.returns}</h2>
  <div class="ca-card"><h3>${t.retTitle}</h3><div class="ca-p">${t.retIntro}</div>
    <div style="display:grid;gap:10px">${selectF(t.need, t.returnItem)}${selectF(t.which, t.order("#1002"))}${selectF(t.reason, t.wrongSize)}
    <div class="ca-f focus" style="min-height:84px;justify-content:flex-start;padding-top:8px"><label>${t.more}</label><span>${t.moreText}</span></div></div>
    <div style="margin-top:12px"><span class="ca-btn pri">${t.send}</span></div>
  </div>
</div></div></div>
<div class="callout cbox inbox">
  <h4>${r[0]}</h4>
  <div class="rq"><div class="top"><span class="a-badge gold">${r[1]}</span><b style="font-size:14px">${r[3]} · ${t.wrongSize}</b></div><div style="font-size:13.5px">${t.order("#1002")}</div><p>“${t.moreText}”</p><span class="a-btn sec">${svg("mail", 15)}${r[5]}</span></div>
  <div class="rq"><div class="top"><span class="a-badge grey">${r[2]}</span><b style="font-size:14px">${r[4]} · ${r[7]}</b></div><div style="font-size:13.5px">${t.order("#0998")}</div></div>
</div>`, extra);
}

function dealsWish(t) {
  const extra = `.win{left:90px;width:980px;top:276px;bottom:-30px}
  .thumb{width:64px;height:64px;border-radius:10px;background:#f4f4f6;border:1px solid #e3e3e3;display:flex;gap:4px;align-items:center;justify-content:center;flex:none}
  .board{width:13px;height:52px;border-radius:7px}
  .dealc{position:absolute;right:60px;top:316px;width:470px;display:block;padding:22px 22px;font-family:"Segoe UI",Inter,sans-serif}`;
  const prod = (name, price, a, b) => `<div class="ca-in" style="margin-bottom:10px"><div class="ca-row"><div style="display:flex;gap:14px;align-items:center"><div class="thumb"><span class="board" style="background:${a}"></span><span class="board" style="background:${b}"></span></div><div><div class="ca-strong">${name}</div><div class="ca-sub">${t.from(price)}</div></div></div><div style="display:flex;gap:8px"><span class="ca-btn pri" style="height:36px">${t.view}</span><span class="ca-btn sec" style="height:36px">${t.remove}</span></div></div></div>`;
  return page(`
${head(t.d_h1, t.d_em, t.d_p)}
<div class="win">${bar("yourstore.com/account/pages/my-wishlist")}<div class="ca">${caSide(t, "wish")}<div class="ca-main">
  <h2>${t.nav.wish}</h2>
  <div class="ca-card"><h3 style="margin-bottom:14px">${t.wishTitle}</h3>
    ${prod("The Complete Snowboard", t.money(699.95), "linear-gradient(#5ee6c4,#1b8f86)", "linear-gradient(#c58cf0,#1b5e6e)")}
    ${prod("The Collection Snowboard: Hydrogen", t.money(600), "linear-gradient(#333,#111)", "linear-gradient(#d6a6ff,#b06df0)")}
    ${prod("The Videographer Snowboard", t.money(885.95), "linear-gradient(#ffb36b,#5a3d8f)", "linear-gradient(#7fe0d0,#2a7f8f)")}
  </div>
</div></div></div>
<div class="callout cbox dealc">
  <div class="ca-banner ok" style="margin-bottom:14px"><b>${t.members}</b>${t.membersText}</div>
  <div class="ca-strong" style="font-size:18px">${t.deal1[0]}</div><div class="ca-p" style="margin:4px 0 6px;font-weight:400">${t.deal1[1]}</div><div class="ca-sub" style="font-weight:400;margin-bottom:12px">${t.ends}</div>
  <div style="display:flex;gap:8px;align-items:center"><span class="code">VIP20</span><span class="ca-btn sec" style="height:36px">${t.copy}</span><span class="ca-btn pri" style="height:36px">${t.shop}</span></div>
</div>`, extra);
}

function pagesList(t) {
  const rows = [[0, t.nav.track, 3, 1], [1, t.nav.invoices, 2, 2], [2, t.nav.help, 3, 3], [3, t.nav.contact, 3, 4], [4, t.nav.deals, 2, 5], [5, t.nav.wish, 1, 6], [6, t.nav.returns, 3, 7]];
  const extra = `.win{left:90px;right:90px;top:276px;bottom:-30px}
  .row{display:flex;align-items:center;gap:14px;padding:13px 18px;border-top:1px solid #ebebeb}.row:first-child{border-top:0}
  .row b{font-size:14.5px}.row small{display:block;font-size:13px;color:#616161;margin-top:2px}
  .acts{margin-left:auto;display:flex;gap:8px;align-items:center}
  .ib{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.08),0 0 0 1px #d4d4d4;color:#303030}
  .ib.red{color:#8e1f0b}`;
  return page(`
${head(t.p_h1, t.p_em, t.p_p)}
<div class="win">${bar("admin.shopify.com/store/your-store/apps/portalcraft/pages")}<div class="adm">${adminTop()}<div class="adm-body" style="padding:22px 120px">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><div><h2>${t.pagesTitle}</h2><div style="font-size:13.5px;color:#616161;margin-top:2px">${t.pagesSub}</div></div><span class="a-btn">${svg("plus", 16, 2.4)}${t.addPage}</span></div>
  <div class="pc">${rows.map(([i, n, b, s]) => `<div class="row"><span class="a-ico">${svg(TPL_ICONS[i], 20)}</span><div><b>${n}</b> <span class="a-badge" style="margin-left:6px">${t.live}</span><small>${t.blocks(b)} · PortalCraft page ${s}</small></div><div class="acts"><span class="a-btn sec">${t.hide}</span><span class="ib">${svg("dup", 17)}</span><span class="ib red">${svg("trash", 17)}</span><span class="a-btn">${svg("edit", 15)}${t.edit}</span></div></div>`).join("")}</div>
</div></div></div>
<div class="callout" style="right:50px;top:256px"><div class="ci" style="background:#ece8ff;color:#5b3df5">${svg("globe", 20, 2)}</div><div>${t.langCall[0]}<small>${t.langCall[1]}</small></div></div>`, extra);
}

const SHOTS = [
  ["01-feature", feature],
  ["02-ready-made-pages", templates],
  ["03-edit-or-cancel-orders", orderChange],
  ["04-invoices-and-tracking", invoices],
  ["05-returns-and-support", returns],
  ["06-deals-and-wishlist", dealsWish],
  ["07-manage-pages", pagesList],
];

// ---------------------------------------------------------------- write + render
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const htmlOnly = process.argv.includes("--html");
const langs = process.argv.filter((a) => T[a]).length ? process.argv.filter((a) => T[a]) : Object.keys(T);
for (const lang of langs) {
  mkdirSync(join(here, "html", lang), { recursive: true });
  mkdirSync(join(here, "png", lang), { recursive: true });
  for (const [name, fn] of SHOTS) {
    const html = join(here, "html", lang, `${name}.html`);
    writeFileSync(html, fn(T[lang], lang).replace("<html>", `<html lang="${lang}">`));
    if (htmlOnly) continue;
    const png = join(here, "png", lang, `portalcraft-${lang}-${name}.png`);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1600,900", "--virtual-time-budget=4000", `--screenshot=${png}`, pathToFileURL(html).href], { stdio: "ignore" });
    console.log("✓", lang, name);
  }
}
