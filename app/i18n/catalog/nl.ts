// Block and template text in this language (shape: CatalogText in app/lib/catalog.ts).
import type { CatalogText } from "../../lib/catalog";

export const nl: Partial<CatalogText> = {
  categories: {
    Content: "Inhoud",
    Orders: "Bestellingen",
    "Customer engagement": "Klantbinding",
  },
  blocks: {
    table: {"name": "Tabel", "description": "Rijen en kolommen, zoals een maattabel of prijslijst. Wordt kaarten op telefoons", "fields": {"title": {"label": "Titel"}, "table": {"label": "Tabel"}, "striped": {"label": "Om de andere rij arceren"}}, "defaults": {"title": "Maattabel", "table": {"columns": ["Maat", "Borst (cm)", "Taille (cm)"], "rows": [["S", "86–91", "71–76"], ["M", "96–101", "81–86"], ["L", "106–111", "91–96"]]}}},
    invoice_table: {"name": "Factuurtabel", "description": "Alle bestellingen in een doorzoekbare tabel met de kolommen die jij kiest (inkoopordernummer, eigen velden…)", "fields": {"title": {"label": "Titel"}, "pageSize": {"label": "Bestellingen per pagina"}, "search": {"label": "Zoekvak tonen"}}, "defaults": {"title": "Je facturen"}},
    heading: {
      name: "Kop",
      description: "Een grote titel om een sectie mee te beginnen",
      fields: { text: { label: "Koptekst" } },
      defaults: { text: "Een nieuwe sectie" },
    },
    text: {
      name: "Tekst",
      description: "Een alinea tekst",
      fields: { text: { label: "Tekst" } },
      defaults: { text: "Schrijf hier iets handigs voor je klanten." },
    },
    image: {
      name: "Afbeelding",
      description: "Toon een foto of bannerafbeelding",
      fields: {
        url: {
          label: "Afbeeldingslink",
          help: "Tip: upload de afbeelding bij Content › Bestanden in je Shopify-beheer en kopieer de link daarna hierheen.",
          placeholder: "https://cdn.shopify.com/...",
        },
        alt: { label: "Beschrijf de afbeelding (voor schermlezers)" },
      },
      defaults: { url: "", alt: "" },
    },
    button: {
      name: "Knop",
      description: "Een knop die een link opent",
      fields: {
        label: { label: "Knoptekst" },
        url: { label: "Waar moet de knop naartoe?", placeholder: "https://" },
        style: {
          label: "Stijl",
          options: { primary: "Opvallend (gevuld)", secondary: "Subtiel (omlijnd)" },
        },
      },
      defaults: { label: "Nu shoppen", url: "", style: "primary" },
    },
    banner: {
      name: "Melding",
      description: "Een gekleurd vak om een bericht te laten opvallen",
      fields: {
        title: { label: "Titel" },
        text: { label: "Bericht" },
        tone: {
          label: "Kleur",
          options: {
            info: "Blauw – informatie",
            success: "Groen – goed nieuws",
            warning: "Geel – let op",
          },
        },
      },
      defaults: { title: "Deze week gratis verzending", text: "Op alle bestellingen boven € 50.", tone: "info" },
    },
    divider: {
      name: "Scheidingslijn",
      description: "Een dunne lijn om secties van elkaar te scheiden",
    },
    faq: {
      name: "Veelgestelde vragen",
      description: "Vragen en antwoorden die klanten kunnen openklappen",
      fields: {
        title: { label: "Sectietitel" },
        items: { label: "Vragen" },
      },
      defaults: {
        title: "Veelgestelde vragen",
        items: [
          { q: "Hoelang duurt de verzending?", a: "De meeste bestellingen worden binnen 3–5 werkdagen bezorgd." },
          { q: "Kan ik een artikel retourneren?", a: "Ja, binnen 30 dagen na bezorging, zolang het ongebruikt is." },
        ],
      },
    },
    contact: {
      name: "Contactgegevens",
      description: "E-mail, telefoon en openingstijden",
      fields: {
        title: { label: "Titel" },
        email: { label: "E-mail" },
        phone: { label: "Telefoon" },
        hours: { label: "Openingstijden" },
      },
      defaults: { title: "Neem contact op", email: "", phone: "", hours: "ma–vr, 9:00–17:00" },
    },
    page_links: {
      name: "Paginasnelkoppelingen",
      description: "Knoppen naar je andere accountpagina's",
      fields: { title: { label: "Titel" } },
      defaults: { title: "Ontdek je account" },
    },
    order_tracking: {
      name: "Bestelling volgen",
      description: "Recente bestellingen met bezorgstatus en track & trace-links",
      fields: {
        title: { label: "Titel" },
        count: { label: "Hoeveel bestellingen tonen" },
      },
      defaults: { title: "Volg je bestellingen", count: 5 },
    },
    invoices: {
      name: "Facturen",
      description: "Klanten kunnen voor elke bestelling een factuur bekijken en afdrukken",
      fields: {
        title: { label: "Titel" },
        count: { label: "Hoeveel bestellingen tonen" },
      },
      defaults: { title: "Je facturen", count: 10 },
    },
    order_changes: {
      name: "Bestelling wijzigen of annuleren",
      description: "Klanten kunnen kort na het bestellen annuleren of het adres wijzigen",
      fields: {
        title: { label: "Titel" },
        intro: { label: "Korte uitleg" },
      },
      defaults: {
        title: "Iets wijzigen?",
        intro: "Je kunt een bestelling annuleren of het bezorgadres aanpassen tot kort na het plaatsen ervan.",
      },
    },
    deals: {
      name: "Speciale aanbiedingen",
      description: "Toont de kortingscodes die je toevoegt bij “Speciale aanbiedingen”",
      fields: {
        title: { label: "Titel" },
        empty: { label: "Bedankbericht als er geen aanbiedingen zijn" },
      },
      defaults: {
        title: "Speciale aanbiedingen, alleen voor jou",
        empty: "Er zijn op dit moment geen speciale aanbiedingen. Bedankt dat je bij ons shopt — er komen snel nieuwe aanbiedingen aan!",
      },
    },
    wishlist: {
      name: "Verlanglijst",
      description: "Producten die de klant heeft bewaard met de ♥-knop",
      fields: {
        title: { label: "Titel" },
        empty: { label: "Tekst als de verlanglijst leeg is" },
      },
      defaults: { title: "Je verlanglijst", empty: "Tik op het ♥ bij een product om het hier te bewaren." },
    },
    profile_fields: {"name": "Profielgegevens", "description": "Klanten vullen je extra profielvelden in (verjaardag, KvK-nummer…). Opgeslagen bij de klant in Shopify", "fields": {"title": {"label": "Titel"}, "intro": {"label": "Korte uitleg"}, "buttonLabel": {"label": "Tekst op de opslaanknop"}}, "defaults": {"title": "Jouw gegevens", "intro": "Help ons je beter te leren kennen. Je kunt dit altijd aanpassen.", "buttonLabel": "Gegevens opslaan"}},
    request_form: {
      name: "Retour-/supportformulier",
      description: "Een formulier dat een verzoek naar je inbox Verzoeken stuurt",
      fields: {
        title: { label: "Titel" },
        intro: { label: "Korte uitleg" },
        kinds: {
          label: "Waarvoor kunnen klanten iets aanvragen?",
          options: {
            all: "Retouren, ruilen en algemene hulp",
            returns: "Alleen retouren en ruilen",
            support: "Alleen algemene hulp",
          },
        },
      },
      defaults: {
        title: "Start een retour of vraag om hulp",
        intro: "Vertel ons wat er is gebeurd, dan nemen we binnen 1–2 werkdagen contact met je op.",
        kinds: "all",
      },
    },
  },
  templates: {
    "invoice-module": {"name": "Factuurmodule", "description": "Een doorzoekbare factuurtabel met inkoopordernummers en je eigen velden, plus je eigen factuurontwerp.", "title": "Facturen", "blocks": [{"text": "Zoek elke bestelling op bestel- of inkoopordernummer en download de factuur."}, null]},
    "order-tracking": {
      name: "Bestelling volgen",
      description: "Waar blijft mijn bestelling? Bezorgstatus en track & trace-links voor recente bestellingen.",
      title: "Bestellingen volgen",
      blocks: [
        { text: "Bekijk waar je recente bestellingen zijn en volg je pakketten." },
        null,
        {
          title: "Pakket te laat?",
          text: "Is je bestelling binnen 7 dagen na verzending nog niet aangekomen? Neem contact met ons op, dan lossen we het op.",
          tone: "info",
        },
      ],
    },
    invoices: {
      name: "Facturen",
      description: "Klanten downloaden of printen een nette factuur voor elke bestelling.",
      title: "Facturen",
      blocks: [{ text: "Download of print een factuur voor al je bestellingen." }, null],
    },
    "help-center": {
      name: "Helpcentrum",
      description: "Antwoorden op veelgestelde vragen plus je contactgegevens.",
      title: "Helpcentrum",
      blocks: [null, null, null],
    },
    "contact-us": {
      name: "Contact",
      description: "Een eenvoudige pagina met je e-mailadres, telefoonnummer en openingstijden.",
      title: "Contact",
      blocks: [
        { text: "We helpen je graag" },
        { text: "Vragen over een bestelling of product? Neem gerust contact met ons op." },
        null,
      ],
    },
    "special-deals": {
      name: "Speciale aanbiedingen voor jou",
      description: "Toon je kortingscodes aan ingelogde klanten — zelfs alleen aan VIP's.",
      title: "Speciale aanbiedingen voor jou",
      blocks: [
        {
          title: "Alleen voor leden",
          text: "Deze aanbiedingen zijn alleen beschikbaar voor jou als ingelogde klant.",
          tone: "success",
        },
        null,
      ],
    },
    wishlist: {
      name: "Verlanglijst",
      description: "Producten die klanten in je winkel hebben bewaard met de ♥-knop.",
      title: "Mijn verlanglijst",
      blocks: [null],
    },
    "returns-support": {
      name: "Retouren en support",
      description: "Klanten vragen een retour, ruil of hulp aan — het komt binnen in je inbox Verzoeken.",
      title: "Retouren en support",
      blocks: [
        null,
        null,
        {
          title: "Retourbeleid",
          items: [
            { q: "Hoelang heb ik om te retourneren?", a: "30 dagen na bezorging." },
            {
              q: "Wie betaalt de retourzending?",
              a: "Retourneren is gratis voor defecte artikelen. In andere gevallen rekenen we een kleine vergoeding.",
            },
          ],
        },
      ],
    },
    "order-changes": {
      name: "Bestelling wijzigen of annuleren",
      description: "Laat klanten binnen enkele minuten na het bestellen annuleren of hun adres aanpassen.",
      title: "Bestelling wijzigen",
      blocks: [null],
    },
  },
};
