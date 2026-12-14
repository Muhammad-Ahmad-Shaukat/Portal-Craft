// Premium "Invoice module": columns of the customer invoice table and the merchant's custom fields.
// Shared between server and admin UI. No server-only imports here.

/** Shopify order fields a column can show */
export const BUILTIN_SOURCES = [
  "order",
  "date",
  "po",
  "customer",
  "company",
  "payment",
  "fulfillment",
  "total",
  "balance",
] as const;
export type BuiltinSource = (typeof BUILTIN_SOURCES)[number];

export type FieldType = "text" | "number" | "date" | "money" | "url";
export const FIELD_TYPES: FieldType[] = [
  "text",
  "number",
  "date",
  "money",
  "url",
];

/** A custom field the merchant defines. Values arrive through the API and live in an order metafield. */
export interface InvoiceField {
  key: string;
  label: string;
  type: FieldType;
  maxLength: number;
}

/**
 * A column of the invoice table.
 * source: a built-in ("po"), a custom field ("field:delivery_ref") or any order metafield ("mf:custom.cost_center").
 */
export interface InvoiceColumn {
  id: string;
  source: string;
  label: string;
}

export const INVOICE_LIMITS = {
  columns: 10,
  fields: 20,
  maxLength: 500,
  label: 60,
  /** Total size of one order's field values (JSON), in bytes */
  payloadBytes: 16_000,
  template: 100_000,
} as const;

/** Namespace/key of the order metafield holding custom field values ($app = owned by this app) */
export const FIELDS_METAFIELD = {
  namespace: "$app",
  key: "invoice_fields",
} as const;

export const DEFAULT_COLUMNS: InvoiceColumn[] = [
  { id: "c1", source: "order", label: "Order" },
  { id: "c2", source: "po", label: "PO number" },
  { id: "c3", source: "date", label: "Date" },
  { id: "c4", source: "total", label: "Total" },
  { id: "c5", source: "payment", label: "Payment" },
];

const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const MF_PART_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export function isValidFieldKey(k: string) {
  return KEY_RE.test(k);
}

/** "mf:custom.cost_center" → { namespace: "custom", key: "cost_center" } (or null if invalid) */
export function parseMetafieldSource(source: string) {
  if (!source.startsWith("mf:")) return null;
  const rest = source.slice(3);
  const dot = rest.indexOf(".");
  if (dot < 1) return null;
  const namespace = rest.slice(0, dot);
  const key = rest.slice(dot + 1);
  return MF_PART_RE.test(namespace) && MF_PART_RE.test(key)
    ? { namespace, key }
    : null;
}

/** Cleans field definitions coming from the admin form. */
export function cleanFields(input: unknown): InvoiceField[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: InvoiceField[] = [];
  for (const f of input.slice(0, INVOICE_LIMITS.fields)) {
    const key = String(f?.key ?? "")
      .trim()
      .toLowerCase();
    if (!isValidFieldKey(key) || seen.has(key)) continue;
    seen.add(key);
    const type = FIELD_TYPES.includes(f?.type) ? (f.type as FieldType) : "text";
    out.push({
      key,
      label:
        String(f?.label ?? key)
          .trim()
          .slice(0, INVOICE_LIMITS.label) || key,
      type,
      maxLength: Math.max(
        1,
        Math.min(
          INVOICE_LIMITS.maxLength,
          Math.round(Number(f?.maxLength) || 100),
        ),
      ),
    });
  }
  return out;
}

/** Cleans column choices; drops columns pointing at fields that don't exist. */
export function cleanColumns(
  input: unknown,
  fields: InvoiceField[],
): InvoiceColumn[] {
  if (!Array.isArray(input)) return [];
  const fieldKeys = new Set(fields.map((f) => f.key));
  const out: InvoiceColumn[] = [];
  for (const c of input.slice(0, INVOICE_LIMITS.columns)) {
    const source = String(c?.source ?? "");
    const ok =
      (BUILTIN_SOURCES as readonly string[]).includes(source) ||
      (source.startsWith("field:") && fieldKeys.has(source.slice(6))) ||
      Boolean(parseMetafieldSource(source));
    if (!ok) continue;
    out.push({
      id: String(c?.id || Math.random().toString(36).slice(2, 8)).slice(0, 12),
      source,
      label:
        String(c?.label ?? "")
          .trim()
          .slice(0, INVOICE_LIMITS.label) || source,
    });
  }
  return out;
}

export type FieldValues = Record<string, string | number | null>;
export type FieldErrors = Record<string, string>;

/**
 * Checks values sent to the API against the merchant's field definitions.
 * Unknown fields, wrong types and too-long values are rejected (nothing is saved if any value is wrong).
 * null removes a value.
 */
export function validateFieldValues(
  defs: InvoiceField[],
  input: unknown,
): { values: FieldValues; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const values: FieldValues = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      values,
      errors: { fields: "must be an object of field keys to values" },
    };
  }
  const byKey = new Map(defs.map((d) => [d.key, d]));
  for (const [k, raw] of Object.entries(input as Record<string, unknown>)) {
    const def = byKey.get(k);
    if (!def) {
      errors[k] = "unknown field (define it in the app first)";
      continue;
    }
    if (raw === null) {
      values[k] = null;
      continue;
    }
    if (typeof raw !== "string" && typeof raw !== "number") {
      errors[k] = "must be a string or number";
      continue;
    }
    const v = String(raw).trim();
    if (v.length > def.maxLength) {
      errors[k] = `too long (max ${def.maxLength} characters)`;
      continue;
    }
    if (
      (def.type === "number" || def.type === "money") &&
      (v === "" || !Number.isFinite(Number(v)))
    ) {
      errors[k] = "must be a number";
      continue;
    }
    if (
      def.type === "date" &&
      (!/^\d{4}-\d{2}-\d{2}/.test(v) || Number.isNaN(Date.parse(v)))
    ) {
      errors[k] = "must be a date like 2026-12-31";
      continue;
    }
    if (def.type === "url" && !/^https?:\/\/\S+$/i.test(v)) {
      errors[k] = "must be a link starting with https://";
      continue;
    }
    values[k] = def.type === "number" || def.type === "money" ? Number(v) : v;
  }
  return { values, errors };
}

// Words never shown in the developer docs and samples, even if a merchant used them in a field key or name
const BLOCKED_WORDS = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "asshole",
  "bastard",
  "dick",
  "cock",
  "pussy",
  "slut",
  "whore",
  "piss",
  "wank",
  "twat",
  "nigg",
  "fag",
];
export const isDocSafe = (text: string) => {
  const t = text.toLowerCase();
  return !BLOCKED_WORDS.some((w) => t.includes(w));
};
/** The fields that may appear in docs and code samples (skips keys or names with rude words) */
export const docSafeFields = <T extends { key: string; label: string }>(
  fields: T[],
) => fields.filter((f) => isDocSafe(f.key) && isDocSafe(f.label));
