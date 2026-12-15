// Server messages shown to CUSTOMERS (errors from the customer-account API and the invoice page).
// The English text is the key. Anything not listed (e.g. Shopify's own error text) is shown as is.
import type { Lang } from "./core";

const T: Record<string, { es: string; fr: string; nl: string }> = {
  "Please log in to see this.": {
    es: "Inicia sesión para ver esto.",
    fr: "Connectez-vous pour voir ceci.",
    nl: "Log in om dit te bekijken.",
  },
  "We couldn't confirm your login. Please refresh the page or log in again.": {
    es: "No pudimos confirmar tu sesión. Actualiza la página o vuelve a iniciar sesión.",
    fr: "Nous n'avons pas pu confirmer votre connexion. Actualisez la page ou reconnectez-vous.",
    nl: "We konden je login niet bevestigen. Vernieuw de pagina of log opnieuw in.",
  },
  "Something went wrong on our side. Please try again in a moment.": {
    es: "Algo salió mal por nuestra parte. Inténtalo de nuevo en un momento.",
    fr: "Un problème est survenu de notre côté. Réessayez dans un instant.",
    nl: "Er ging iets mis aan onze kant. Probeer het zo meteen opnieuw.",
  },
  "Something went wrong. Please try again.": {
    es: "Algo salió mal. Inténtalo de nuevo.",
    fr: "Un problème est survenu. Veuillez réessayer.",
    nl: "Er ging iets mis. Probeer het opnieuw.",
  },
  "Deals aren't available.": {
    es: "Las ofertas no están disponibles.",
    fr: "Les offres ne sont pas disponibles.",
    nl: "Aanbiedingen zijn niet beschikbaar.",
  },
  "Wishlist isn't available.": {
    es: "La lista de deseos no está disponible.",
    fr: "La liste de souhaits n'est pas disponible.",
    nl: "Het verlanglijstje is niet beschikbaar.",
  },
  "Requests aren't available.": {
    es: "Las solicitudes no están disponibles.",
    fr: "Les demandes ne sont pas disponibles.",
    nl: "Verzoeken zijn niet beschikbaar.",
  },
  "This feature isn't available.": {
    es: "Esta función no está disponible.",
    fr: "Cette fonctionnalité n'est pas disponible.",
    nl: "Deze functie is niet beschikbaar.",
  },
  "Missing order.": { es: "Falta el pedido.", fr: "Commande manquante.", nl: "Bestelling ontbreekt." },
  "Missing product.": { es: "Falta el producto.", fr: "Produit manquant.", nl: "Product ontbreekt." },
  "Unknown action.": { es: "Acción desconocida.", fr: "Action inconnue.", nl: "Onbekende actie." },
  "We couldn't find that order.": {
    es: "No encontramos ese pedido.",
    fr: "Nous n'avons pas trouvé cette commande.",
    nl: "We konden die bestelling niet vinden.",
  },
  "We couldn't load your orders right now. Please try again shortly.": {
    es: "No pudimos cargar tus pedidos ahora mismo. Inténtalo de nuevo en breve.",
    fr: "Impossible de charger vos commandes pour le moment. Réessayez dans un instant.",
    nl: "We konden je bestellingen nu niet laden. Probeer het zo meteen opnieuw.",
  },
  "Please fill in street, city and postcode.": {
    es: "Completa la calle, la ciudad y el código postal.",
    fr: "Veuillez indiquer la rue, la ville et le code postal.",
    nl: "Vul straat, plaats en postcode in.",
  },
  "Sorry, the address can no longer be changed.": {
    es: "Lo sentimos, ya no se puede cambiar la dirección.",
    fr: "Désolé, l'adresse ne peut plus être modifiée.",
    nl: "Sorry, het adres kan niet meer worden gewijzigd.",
  },
  "Sorry, this order can no longer be cancelled.": {
    es: "Lo sentimos, este pedido ya no se puede cancelar.",
    fr: "Désolé, cette commande ne peut plus être annulée.",
    nl: "Sorry, deze bestelling kan niet meer worden geannuleerd.",
  },
  "Please tell us a little more (at least a few words).": {
    es: "Cuéntanos un poco más (al menos unas palabras).",
    fr: "Dites-nous-en un peu plus (au moins quelques mots).",
    nl: "Vertel ons iets meer (minstens een paar woorden).",
  },
  "You've sent several requests already. We'll be in touch soon!": {
    es: "Ya has enviado varias solicitudes. ¡Te contactaremos pronto!",
    fr: "Vous avez déjà envoyé plusieurs demandes. Nous vous recontactons bientôt !",
    nl: "Je hebt al meerdere verzoeken gestuurd. We nemen snel contact op!",
  },
  "This invoice link has expired. Please open it again from your account.": {
    es: "Este enlace de factura ha caducado. Ábrelo de nuevo desde tu cuenta.",
    fr: "Ce lien de facture a expiré. Ouvrez-le à nouveau depuis votre compte.",
    nl: "Deze factuurlink is verlopen. Open hem opnieuw vanuit je account.",
  },
  "This isn't available.": {
    es: "Esto no está disponible.",
    fr: "Ce n'est pas disponible.",
    nl: "Dit is niet beschikbaar.",
  },
  "There's nothing to save.": {
    es: "No hay nada que guardar.",
    fr: "Il n'y a rien à enregistrer.",
    nl: "Er is niets om op te slaan.",
  },
  "Please check the highlighted fields.": {
    es: "Revisa los campos marcados.",
    fr: "Vérifiez les champs signalés.",
    nl: "Controleer de gemarkeerde velden.",
  },
  "You've saved several times already. Please try again later.": {
    es: "Ya has guardado varias veces. Inténtalo de nuevo más tarde.",
    fr: "Vous avez déjà enregistré plusieurs fois. Réessayez plus tard.",
    nl: "Je hebt al meerdere keren opgeslagen. Probeer het later opnieuw.",
  },
  "We couldn't save your details. Please try again.": {
    es: "No pudimos guardar tus datos. Inténtalo de nuevo.",
    fr: "Nous n'avons pas pu enregistrer vos informations. Veuillez réessayer.",
    nl: "We konden je gegevens niet opslaan. Probeer het opnieuw.",
  },
  "Please tick the box to confirm.": {
    es: "Marca la casilla para confirmar.",
    fr: "Cochez la case pour confirmer.",
    nl: "Vink het vakje aan om te bevestigen.",
  },
  "There's no request to withdraw. The store may have handled it already.": {
    es: "No hay ninguna solicitud que retirar. Puede que la tienda ya la haya gestionado.",
    fr: "Il n'y a aucune demande à retirer. La boutique l'a peut-être déjà traitée.",
    nl: "Er is geen verzoek om in te trekken. De winkel heeft het misschien al afgehandeld.",
  },
  "You've tried several times already. Please try again later.": {
    es: "Ya lo has intentado varias veces. Inténtalo de nuevo más tarde.",
    fr: "Vous avez déjà essayé plusieurs fois. Réessayez plus tard.",
    nl: "Je hebt het al een paar keer geprobeerd. Probeer het later opnieuw.",
  },
  "You have an order that's still on its way. You can delete your account once it has arrived.": {
    es: "Tienes un pedido que aún está en camino. Podrás eliminar tu cuenta cuando haya llegado.",
    fr: "Vous avez une commande encore en cours d'acheminement. Vous pourrez supprimer votre compte une fois qu'elle sera arrivée.",
    nl: "Je hebt een bestelling die nog onderweg is. Je kunt je account verwijderen zodra die is aangekomen.",
  },
};

export function customerText(lang: Lang, en: string): string {
  return lang === "en" ? en : (T[en]?.[lang] ?? en);
}

/** Labels on the printable invoice */
export const INVOICE_LABELS: Record<Lang, Record<string, string>> = {
  en: { invoice: "Invoice", order: "Order", date: "Invoice date", billTo: "Bill to", shipTo: "Ship to", payment: "Payment", item: "Item", qty: "Qty", price: "Price", total: "Total", subtotal: "Subtotal", discounts: "Discounts", shipping: "Shipping", print: "Print / Save as PDF", thanks: "Thank you for your order!", sku: "SKU", po: "PO number" },
  es: { invoice: "Factura", order: "Pedido", date: "Fecha de factura", billTo: "Facturar a", shipTo: "Enviar a", payment: "Pago", item: "Artículo", qty: "Cant.", price: "Precio", total: "Total", subtotal: "Subtotal", discounts: "Descuentos", shipping: "Envío", print: "Imprimir / Guardar como PDF", thanks: "¡Gracias por tu pedido!", sku: "SKU", po: "Número de OC" },
  fr: { invoice: "Facture", order: "Commande", date: "Date de facture", billTo: "Facturer à", shipTo: "Livrer à", payment: "Paiement", item: "Article", qty: "Qté", price: "Prix", total: "Total", subtotal: "Sous-total", discounts: "Remises", shipping: "Livraison", print: "Imprimer / Enregistrer en PDF", thanks: "Merci pour votre commande !", sku: "SKU", po: "N° de bon de commande" },
  nl: { invoice: "Factuur", order: "Bestelling", date: "Factuurdatum", billTo: "Factuuradres", shipTo: "Verzendadres", payment: "Betaling", item: "Artikel", qty: "Aantal", price: "Prijs", total: "Totaal", subtotal: "Subtotaal", discounts: "Kortingen", shipping: "Verzending", print: "Afdrukken / Opslaan als pdf", thanks: "Bedankt voor je bestelling!", sku: "SKU", po: "Inkoopordernummer" },
};

/** Shopify payment status shown on the invoice */
export const PAYMENT_STATUS: Record<Lang, Record<string, string>> = {
  en: {},
  es: { PAID: "Pagado", PENDING: "Pendiente", PARTIALLY_PAID: "Pagado parcialmente", REFUNDED: "Reembolsado", PARTIALLY_REFUNDED: "Reembolsado parcialmente", AUTHORIZED: "Autorizado", VOIDED: "Anulado", EXPIRED: "Caducado" },
  fr: { PAID: "Payée", PENDING: "En attente", PARTIALLY_PAID: "Partiellement payée", REFUNDED: "Remboursée", PARTIALLY_REFUNDED: "Partiellement remboursée", AUTHORIZED: "Autorisée", VOIDED: "Annulée", EXPIRED: "Expirée" },
  nl: { PAID: "Betaald", PENDING: "In afwachting", PARTIALLY_PAID: "Gedeeltelijk betaald", REFUNDED: "Terugbetaald", PARTIALLY_REFUNDED: "Gedeeltelijk terugbetaald", AUTHORIZED: "Geautoriseerd", VOIDED: "Geannuleerd", EXPIRED: "Verlopen" },
};
