// Customer profile fields (Advance plan and up). Shared between server, admin UI and tests.
//
// The merchant defines extra fields (birthday, company number, preferences…). Customers fill them in
// on an account page, and the values are saved on the customer in Shopify as app metafields
// (namespace "$app:profile"), so merchants also see and edit them on the customer's page in Shopify.

export type ProfileFieldType =
  "text" | "textarea" | "number" | "date" | "select" | "checkbox";
export const PROFILE_FIELD_TYPES: ProfileFieldType[] = [
  "text",
  "textarea",
  "number",
  "date",
  "select",
  "checkbox",
];

export interface ProfileField {
  key: string;
  label: string;
  type: ProfileFieldType;
  /** Customers must fill it in before they can save */
  required: boolean;
  /** false = customers only see it (e.g. "Your account manager"); the merchant fills it in Shopify */
  editable: boolean;
  /** Short hint shown under the field */
  help: string;
  /** Choices for "select" */
  options: string[];
  /** For "date": no dates in the future (birthdays) */
  pastOnly: boolean;
}

export const PROFILE_NAMESPACE = "$app:profile";
export const PROFILE_LIMITS = {
  fields: 20,
  label: 60,
  help: 200,
  options: 25,
  option: 60,
  text: 255,
  textarea: 2000,
} as const;

/** The Shopify metafield type each field type is saved as */
export const METAFIELD_TYPE: Record<ProfileFieldType, string> = {
  text: "single_line_text_field",
  textarea: "multi_line_text_field",
  number: "number_decimal",
  date: "date",
  select: "single_line_text_field",
  checkbox: "boolean",
};

/** Ready-made fields merchants can add with one click */
export const PROFILE_PRESETS: {
  id: string;
  field: Omit<ProfileField, "help"> & { help: string };
}[] = [
  {
    id: "birthday",
    field: {
      key: "birthday",
      label: "Birthday",
      type: "date",
      required: false,
      editable: true,
      help: "We'll send you a treat on your birthday.",
      options: [],
      pastOnly: true,
    },
  },
  {
    id: "company_number",
    field: {
      key: "company_number",
      label: "Company number",
      type: "text",
      required: false,
      editable: true,
      help: "",
      options: [],
      pastOnly: false,
    },
  },
  {
    id: "vat_number",
    field: {
      key: "vat_number",
      label: "VAT number",
      type: "text",
      required: false,
      editable: true,
      help: "Shown on your invoices.",
      options: [],
      pastOnly: false,
    },
  },
  {
    id: "contact_preference",
    field: {
      key: "contact_preference",
      label: "How should we contact you?",
      type: "select",
      required: false,
      editable: true,
      help: "",
      options: ["Email", "Phone", "WhatsApp"],
      pastOnly: false,
    },
  },
  {
    id: "size",
    field: {
      key: "clothing_size",
      label: "Clothing size",
      type: "select",
      required: false,
      editable: true,
      help: "So we can suggest the right size.",
      options: ["XS", "S", "M", "L", "XL", "XXL"],
      pastOnly: false,
    },
  },
  {
    id: "notes",
    field: {
      key: "delivery_notes",
      label: "Delivery notes",
      type: "textarea",
      required: false,
      editable: true,
      help: "For example: leave at the back door.",
      options: [],
      pastOnly: false,
    },
  },
  {
    id: "account_manager",
    field: {
      key: "account_manager",
      label: "Your account manager",
      type: "text",
      required: false,
      editable: false,
      help: "",
      options: [],
      pastOnly: false,
    },
  },
];

export const isValidProfileKey = (k: string) =>
  /^[a-z][a-z0-9_]{1,29}$/.test(k);

/** Turns a label into a key: "Company number" -> "company_number" */
export function profileKeyFromLabel(label: string) {
  const k = label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
  return /^[a-z]/.test(k) ? k : `field_${k}`.slice(0, 30);
}

/** Cleans the merchant's field list (drops broken or duplicate entries) */
export function cleanProfileFields(input: unknown): ProfileField[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: ProfileField[] = [];
  for (const f of input.slice(0, PROFILE_LIMITS.fields)) {
    const key = String(f?.key ?? "")
      .trim()
      .toLowerCase();
    if (!isValidProfileKey(key) || seen.has(key)) continue;
    seen.add(key);
    const type = PROFILE_FIELD_TYPES.includes(f?.type)
      ? (f.type as ProfileFieldType)
      : "text";
    const options =
      type === "select"
        ? (Array.from(
            new Set(
              (Array.isArray(f?.options) ? f.options : [])
                .map((o: unknown) =>
                  String(o ?? "")
                    .trim()
                    .slice(0, PROFILE_LIMITS.option),
                )
                .filter(Boolean),
            ),
          ).slice(0, PROFILE_LIMITS.options) as string[])
        : [];
    if (type === "select" && options.length < 2) continue;
    const editable = f?.editable !== false;
    out.push({
      key,
      label:
        String(f?.label ?? key)
          .trim()
          .slice(0, PROFILE_LIMITS.label) || key,
      type,
      // A field customers can't edit can't be required for them
      required: editable && type !== "checkbox" && Boolean(f?.required),
      editable,
      help: String(f?.help ?? "")
        .trim()
        .slice(0, PROFILE_LIMITS.help),
      options,
      pastOnly: type === "date" && Boolean(f?.pastOnly),
    });
  }
  return out;
}

export type ProfileValues = Record<string, string>;

/**
 * Checks what a customer sent. Only editable fields are accepted.
 * Returns metafield-ready strings; "" means "clear this field".
 * Error messages are English keys the customer extension translates.
 */
export function validateProfileValues(
  defs: ProfileField[],
  input: unknown,
  today = new Date().toISOString().slice(0, 10),
): { values: ProfileValues; errors: Record<string, string> } {
  const values: ProfileValues = {};
  const errors: Record<string, string> = {};
  const src =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  for (const def of defs) {
    if (!def.editable) continue;
    const raw = src[def.key];
    const s = raw === undefined || raw === null ? "" : String(raw).trim();
    if (def.type === "checkbox") {
      values[def.key] = raw === true || s === "true" ? "true" : "false";
      continue;
    }
    if (!s) {
      if (def.required) errors[def.key] = "This field is required.";
      else values[def.key] = "";
      continue;
    }
    switch (def.type) {
      case "text":
        if (s.length > PROFILE_LIMITS.text)
          errors[def.key] = "This is too long.";
        else if (/[\r\n]/.test(s))
          errors[def.key] = "Please use a single line.";
        else values[def.key] = s;
        break;
      case "textarea":
        if (s.length > PROFILE_LIMITS.textarea)
          errors[def.key] = "This is too long.";
        else values[def.key] = s;
        break;
      case "number": {
        const n = Number(s.replace(",", "."));
        if (!Number.isFinite(n) || Math.abs(n) >= 1e12)
          errors[def.key] = "Please enter a number.";
        else values[def.key] = String(n);
        break;
      }
      case "date": {
        const ok =
          /^\d{4}-\d{2}-\d{2}$/.test(s) &&
          !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) &&
          new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
        if (!ok || s < "1900-01-01")
          errors[def.key] = "Please choose a valid date.";
        else if (def.pastOnly && s > today)
          errors[def.key] = "This date can't be in the future.";
        else values[def.key] = s;
        break;
      }
      case "select":
        if (!def.options.includes(s))
          errors[def.key] = "Please choose one of the options.";
        else values[def.key] = s;
        break;
    }
  }
  return { values, errors };
}

/** What the customer extension needs to know about a field (nothing else is sent) */
export const publicField = (f: ProfileField) => ({
  key: f.key,
  label: f.label,
  type: f.type,
  required: f.required,
  editable: f.editable,
  help: f.help,
  options: f.options,
  pastOnly: f.pastOnly,
});
