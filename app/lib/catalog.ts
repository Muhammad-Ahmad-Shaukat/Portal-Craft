// Block types and page templates. Shared between server and admin UI.
import type { PlanId } from "./plans";

export type FieldType =
  | "text"
  | "textarea"
  | "url"
  | "number"
  | "select"
  | "checkbox"
  | "faq"
  | "table";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
}

export type BlockCategory = "Content" | "Orders" | "Customer engagement";

export interface BlockDef {
  type: string;
  name: string;
  description: string;
  icon: string; // key into the admin icon map
  category: BlockCategory;
  minPlan: PlanId;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
}

export interface FaqItem {
  q: string;
  a: string;
}

/** Settings of the Premium "Table" block */
export interface TableData {
  columns: string[];
  rows: string[][];
}
export const TABLE_LIMITS = { columns: 8, rows: 50, cell: 200 } as const;

export interface Block {
  id: string;
  type: string;
  settings: Record<string, any>;
}

export const BLOCKS: BlockDef[] = [
  // ---------- Content ----------
  {
    type: "heading",
    name: "Heading",
    description: "A big title to start a section",
    icon: "heading",
    category: "Content",
    minPlan: "free",
    fields: [{ key: "text", label: "Heading text", type: "text" }],
    defaults: { text: "A new section" },
  },
  {
    type: "text",
    name: "Text",
    description: "A paragraph of text",
    icon: "text",
    category: "Content",
    minPlan: "free",
    fields: [{ key: "text", label: "Text", type: "textarea" }],
    defaults: { text: "Write something helpful for your customers here." },
  },
  {
    type: "image",
    name: "Image",
    description: "Show a picture or banner image",
    icon: "image",
    category: "Content",
    minPlan: "free",
    fields: [
      {
        key: "url",
        label: "Image link",
        type: "url",
        help: "Tip: upload the image in Content › Files in your Shopify admin, then copy its link here.",
        placeholder: "https://cdn.shopify.com/...",
      },
      { key: "alt", label: "Describe the image (for screen readers)", type: "text" },
    ],
    defaults: { url: "", alt: "" },
  },
  {
    type: "button",
    name: "Button",
    description: "A button that opens a link",
    icon: "button",
    category: "Content",
    minPlan: "free",
    fields: [
      { key: "label", label: "Button text", type: "text" },
      { key: "url", label: "Where should it go?", type: "url", placeholder: "https://" },
      {
        key: "style",
        label: "Style",
        type: "select",
        options: [
          { label: "Main (filled)", value: "primary" },
          { label: "Subtle (outlined)", value: "secondary" },
        ],
      },
    ],
    defaults: { label: "Shop now", url: "", style: "primary" },
  },
  {
    type: "banner",
    name: "Notice",
    description: "A coloured box to highlight a message",
    icon: "banner",
    category: "Content",
    minPlan: "free",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "text", label: "Message", type: "textarea" },
      {
        key: "tone",
        label: "Colour",
        type: "select",
        options: [
          { label: "Blue – information", value: "info" },
          { label: "Green – good news", value: "success" },
          { label: "Yellow – please note", value: "warning" },
        ],
      },
    ],
    defaults: { title: "Free shipping this week", text: "On all orders over $50.", tone: "info" },
  },
  {
    type: "divider",
    name: "Divider",
    description: "A thin line to separate sections",
    icon: "divider",
    category: "Content",
    minPlan: "free",
    fields: [],
    defaults: {},
  },
  {
    type: "faq",
    name: "FAQ",
    description: "Questions and answers customers can expand",
    icon: "faq",
    category: "Content",
    minPlan: "free",
    fields: [
      { key: "title", label: "Section title", type: "text" },
      { key: "items", label: "Questions", type: "faq" },
    ],
    defaults: {
      title: "Frequently asked questions",
      items: [
        { q: "How long does shipping take?", a: "Most orders arrive within 3–5 business days." },
        { q: "Can I return an item?", a: "Yes, within 30 days of delivery as long as it's unused." },
      ],
    },
  },
  {
    type: "contact",
    name: "Contact details",
    description: "Email, phone and opening hours",
    icon: "contact",
    category: "Content",
    minPlan: "free",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "email", label: "Email", type: "text" },
      { key: "phone", label: "Phone", type: "text" },
      { key: "hours", label: "Opening hours", type: "text" },
    ],
    defaults: { title: "Contact us", email: "", phone: "", hours: "Mon–Fri, 9am–5pm" },
  },
  {
    type: "page_links",
    name: "Page shortcuts",
    description: "Buttons linking to your other account pages",
    icon: "links",
    category: "Content",
    minPlan: "free",
    fields: [{ key: "title", label: "Title", type: "text" }],
    defaults: { title: "Explore your account" },
  },
  {
    type: "table",
    name: "Table",
    description: "Rows and columns, like a size chart or price list. Turns into cards on phones",
    icon: "table",
    category: "Content",
    minPlan: "premium",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "table", label: "Table", type: "table" },
      { key: "striped", label: "Shade every other row", type: "checkbox" },
    ],
    defaults: {
      title: "Size guide",
      table: {
        columns: ["Size", "Chest (cm)", "Waist (cm)"],
        rows: [
          ["S", "86–91", "71–76"],
          ["M", "96–101", "81–86"],
          ["L", "106–111", "91–96"],
        ],
      },
      striped: true,
    },
  },

  // ---------- Orders ----------
  {
    type: "order_tracking",
    name: "Order tracking",
    description: "Recent orders with delivery status and tracking links",
    icon: "tracking",
    category: "Orders",
    minPlan: "free",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "count", label: "How many orders to show", type: "number", min: 1, max: 20 },
    ],
    defaults: { title: "Track your orders", count: 5 },
  },
  {
    type: "invoices",
    name: "Invoices",
    description: "Customers can view and print an invoice for each order",
    icon: "invoice",
    category: "Orders",
    minPlan: "free",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "count", label: "How many orders to show", type: "number", min: 1, max: 20 },
    ],
    defaults: { title: "Your invoices", count: 10 },
  },
  {
    type: "invoice_table",
    name: "Invoice table",
    description: "All orders in a searchable table with the columns you choose (PO number, custom fields…)",
    icon: "invoice",
    category: "Orders",
    minPlan: "premium",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "pageSize", label: "Orders per page", type: "number", min: 5, max: 25 },
      { key: "search", label: "Show a search box", type: "checkbox" },
    ],
    defaults: { title: "Your invoices", pageSize: 10, search: true },
  },
  {
    type: "order_changes",
    name: "Edit or cancel order",
    description: "Customers can cancel or change the address shortly after ordering",
    icon: "edit",
    category: "Orders",
    minPlan: "advanced",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "intro", label: "Short explanation", type: "textarea" },
    ],
    defaults: {
      title: "Need to change something?",
      intro: "You can cancel an order or update the delivery address for a short time after placing it.",
    },
  },

  // ---------- Engagement ----------
  {
    type: "deals",
    name: "Special deals",
    description: "Shows the discount codes you add under “Special deals”",
    icon: "deals",
    category: "Customer engagement",
    minPlan: "advanced",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "empty", label: "Thank-you message when there are no deals", type: "textarea" },
    ],
    defaults: {
      title: "Special deals just for you",
      empty: "There are no special deals right now. Thank you for shopping with us — new offers are coming soon!",
    },
  },
  {
    type: "wishlist",
    name: "Wishlist",
    description: "Products the customer saved with the ♥ button",
    icon: "wishlist",
    category: "Customer engagement",
    minPlan: "advanced",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "empty", label: "Text when the wishlist is empty", type: "text" },
    ],
    defaults: { title: "Your wishlist", empty: "Tap the ♥ on any product to save it here." },
  },
  {
    type: "request_form",
    name: "Return / support form",
    description: "A form that sends a request to your Requests inbox",
    icon: "request",
    category: "Customer engagement",
    minPlan: "advanced",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "intro", label: "Short explanation", type: "textarea" },
      {
        key: "kinds",
        label: "What can customers ask for?",
        type: "select",
        options: [
          { label: "Returns, exchanges and general help", value: "all" },
          { label: "Returns and exchanges only", value: "returns" },
          { label: "General help only", value: "support" },
        ],
      },
    ],
    defaults: {
      title: "Start a return or ask for help",
      intro: "Tell us what happened and we'll get back to you within 1–2 business days.",
      kinds: "all",
    },
  },
  {
    type: "profile_fields",
    name: "Profile details",
    description: "Customers fill in your extra profile fields (birthday, company number…). Saved on the customer in Shopify",
    icon: "person",
    category: "Customer engagement",
    minPlan: "advanced",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "intro", label: "Short explanation", type: "textarea" },
      { key: "buttonLabel", label: "Save button text", type: "text" },
    ],
    defaults: {
      title: "Your details",
      intro: "Help us get to know you better. You can change these at any time.",
      buttonLabel: "Save details",
    },
  },
];

export const BLOCK_MAP: Record<string, BlockDef> = Object.fromEntries(
  BLOCKS.map((b) => [b.type, b]),
);

export function newBlock(type: string): Block {
  const def = BLOCK_MAP[type];
  return {
    id: Math.random().toString(36).slice(2, 10),
    type,
    settings: JSON.parse(JSON.stringify(def?.defaults ?? {})),
  };
}

// ---------------- Page templates ----------------

export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  minPlan: PlanId;
  title: string;
  slug: string;
  blocks: { type: string; settings?: Record<string, unknown> }[];
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: "order-tracking",
    name: "Order tracking",
    description: "Where's my order? Delivery status and tracking links for recent orders.",
    icon: "tracking",
    minPlan: "free",
    title: "Track orders",
    slug: "track-orders",
    blocks: [
      { type: "text", settings: { text: "See where your recent orders are and follow your parcels." } },
      { type: "order_tracking" },
      { type: "banner", settings: { title: "Parcel late?", text: "If your order hasn't arrived within 7 days of shipping, contact us and we'll sort it out.", tone: "info" } },
    ],
  },
  {
    id: "invoices",
    name: "Invoices",
    description: "Customers download or print a proper invoice for every order.",
    icon: "invoice",
    minPlan: "free",
    title: "Invoices",
    slug: "invoices",
    blocks: [
      { type: "text", settings: { text: "Download or print an invoice for any of your orders." } },
      { type: "invoices" },
    ],
  },
  {
    id: "help-center",
    name: "Help center",
    description: "Answers to common questions plus your contact details.",
    icon: "faq",
    minPlan: "free",
    title: "Help center",
    slug: "help",
    blocks: [
      { type: "faq" },
      { type: "divider" },
      { type: "contact" },
    ],
  },
  {
    id: "contact-us",
    name: "Contact us",
    description: "A simple page with your email, phone and opening hours.",
    icon: "contact",
    minPlan: "free",
    title: "Contact us",
    slug: "contact",
    blocks: [
      { type: "heading", settings: { text: "We're here to help" } },
      { type: "text", settings: { text: "Questions about an order or a product? Reach out any time." } },
      { type: "contact" },
    ],
  },
  {
    id: "special-deals",
    name: "Special deals for you",
    description: "Show your discount codes to logged-in customers — even only to VIPs.",
    icon: "deals",
    minPlan: "advanced",
    title: "Special deals for you",
    slug: "deals",
    blocks: [
      { type: "banner", settings: { title: "Members only", text: "These offers are only available to you as a logged-in customer.", tone: "success" } },
      { type: "deals" },
    ],
  },
  {
    id: "wishlist",
    name: "Wishlist",
    description: "Products customers saved with the ♥ button on your store.",
    icon: "wishlist",
    minPlan: "advanced",
    title: "My wishlist",
    slug: "wishlist",
    blocks: [{ type: "wishlist" }],
  },
  {
    id: "returns-support",
    name: "Returns & support",
    description: "Customers request a return, exchange or help — it lands in your Requests inbox.",
    icon: "request",
    minPlan: "advanced",
    title: "Returns & support",
    slug: "returns",
    blocks: [
      { type: "request_form" },
      { type: "divider" },
      {
        type: "faq",
        settings: {
          title: "Returns policy",
          items: [
            { q: "How long do I have to return?", a: "30 days from delivery." },
            { q: "Who pays for return shipping?", a: "Returns are free for faulty items. Otherwise a small fee applies." },
          ],
        },
      },
    ],
  },
  {
    id: "order-changes",
    name: "Edit or cancel order",
    description: "Let customers cancel or fix their address within minutes of ordering.",
    icon: "edit",
    minPlan: "advanced",
    title: "Change an order",
    slug: "change-order",
    blocks: [{ type: "order_changes" }],
  },
  {
    id: "invoice-module",
    name: "Invoice module",
    description: "A searchable invoice table with PO numbers and your own fields, plus your custom invoice design.",
    icon: "invoice",
    minPlan: "premium",
    title: "Invoices",
    slug: "invoice-module",
    blocks: [
      { type: "text", settings: { text: "Find any order by its number or PO number, and download its invoice." } },
      { type: "invoice_table" },
    ],
  },
];

export function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "page"
  );
}

export function blocksFromTemplate(t: TemplateDef): Block[] {
  return t.blocks.map((b) => {
    const blk = newBlock(b.type);
    if (b.settings) blk.settings = { ...blk.settings, ...b.settings };
    return blk;
  });
}

// ---------------- Translations ----------------
// The English text above is the source. Other languages (app/i18n/catalog/*.ts) provide the same
// shape; anything missing falls back to English.

export interface CatalogText {
  categories: Record<BlockCategory, string>;
  blocks: Record<
    string,
    {
      name: string;
      description: string;
      fields?: Record<string, { label?: string; help?: string; placeholder?: string; options?: Record<string, string> }>;
      defaults?: Record<string, unknown>;
    }
  >;
  templates: Record<
    string,
    {
      name: string;
      description: string;
      title: string;
      /** Same order as the template's blocks; null = use the block's (translated) defaults */
      blocks?: (Record<string, unknown> | null)[];
    }
  >;
}

/** Text for a language. English is built from the definitions above. */
const catalogTexts: Record<string, Partial<CatalogText>> = {};
export function registerCatalogText(lang: string, text: Partial<CatalogText>) {
  catalogTexts[lang] = text;
}

const CATEGORY_EN: Record<BlockCategory, string> = {
  Content: "Content",
  Orders: "Orders",
  "Customer engagement": "Customer engagement",
};

export function categoryName(cat: BlockCategory, lang = "en") {
  return catalogTexts[lang]?.categories?.[cat] ?? CATEGORY_EN[cat];
}

export function localizeBlock(def: BlockDef, lang = "en"): BlockDef {
  const tr = catalogTexts[lang]?.blocks?.[def.type];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name ?? def.name,
    description: tr.description ?? def.description,
    fields: def.fields.map((f) => {
      const ft = tr.fields?.[f.key];
      return {
        ...f,
        label: ft?.label ?? f.label,
        help: ft?.help ?? f.help,
        placeholder: ft?.placeholder ?? f.placeholder,
        options: f.options?.map((o) => ({ ...o, label: ft?.options?.[o.value] ?? o.label })),
      };
    }),
    defaults: { ...def.defaults, ...(tr.defaults ?? {}) },
  };
}

export function localizedBlocks(lang = "en"): BlockDef[] {
  return BLOCKS.map((b) => localizeBlock(b, lang));
}

export function localizedBlockMap(lang = "en"): Record<string, BlockDef> {
  return Object.fromEntries(localizedBlocks(lang).map((b) => [b.type, b]));
}

export function localizeTemplate(t: TemplateDef, lang = "en"): TemplateDef {
  const tr = catalogTexts[lang]?.templates?.[t.id];
  if (!tr) return t;
  return {
    ...t,
    name: tr.name ?? t.name,
    description: tr.description ?? t.description,
    title: tr.title ?? t.title,
    blocks: t.blocks.map((b, i) => {
      const override = tr.blocks?.[i];
      // Translated override for this block, else drop the English override so translated defaults apply
      return override ? { type: b.type, settings: override } : { type: b.type };
    }),
  };
}

export function localizedTemplates(lang = "en"): TemplateDef[] {
  return TEMPLATES.map((t) => localizeTemplate(t, lang));
}

/** A new block with defaults in the given language */
export function newLocalizedBlock(type: string, lang = "en"): Block {
  const def = BLOCK_MAP[type];
  const localized = def ? localizeBlock(def, lang) : undefined;
  return {
    id: Math.random().toString(36).slice(2, 10),
    type,
    settings: JSON.parse(JSON.stringify(localized?.defaults ?? {})),
  };
}

/** The blocks of a template, with all content in the given language */
export function localizedTemplateBlocks(template: TemplateDef, lang = "en"): Block[] {
  const t = localizeTemplate(template, lang);
  return t.blocks.map((b) => {
    const blk = newLocalizedBlock(b.type, lang);
    if (b.settings) blk.settings = { ...blk.settings, ...b.settings };
    return blk;
  });
}
