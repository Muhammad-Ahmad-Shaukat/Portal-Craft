import prisma from "../db.server";
import {
  cleanProfileFields,
  METAFIELD_TYPE,
  PROFILE_NAMESPACE,
  type ProfileField,
  type ProfileValues,
} from "./profile-fields";

type Admin = {
  graphql: (
    query: string,
    opts?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

async function gql(
  admin: Admin,
  query: string,
  variables: Record<string, unknown>,
) {
  const res = await admin.graphql(query, { variables });
  const json: any = await res.json();
  if (json?.errors?.length)
    throw new Error(json.errors.map((e: any) => e.message).join("; "));
  return json.data;
}

// Customers open their profile page often; the field list changes rarely
const cache = new Map<string, { at: number; fields: ProfileField[] }>();
const TTL_MS = 15_000;

export async function getProfileFields(shop: string): Promise<ProfileField[]> {
  const hit = cache.get(shop);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.fields;
  const row = await prisma.profileSettings.findUnique({ where: { shop } });
  const fields = cleanProfileFields(row?.fields ?? []);
  cache.set(shop, { at: Date.now(), fields });
  return fields;
}

const DEFINITION_CREATE = `#graphql
  mutation ProfileDefinitionCreate($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) {
      createdDefinition { id }
      userErrors { field message code }
    }
  }`;

const DEFINITION_UPDATE = `#graphql
  mutation ProfileDefinitionUpdate($definition: MetafieldDefinitionUpdateInput!) {
    metafieldDefinitionUpdate(definition: $definition) {
      updatedDefinition { id }
      userErrors { field message code }
    }
  }`;

const validationsFor = (f: ProfileField) =>
  f.type === "select"
    ? [{ name: "choices", value: JSON.stringify(f.options) }]
    : [];

/**
 * Saves the field list and makes sure each field exists in Shopify as a customer metafield
 * definition, so merchants see the values (and can edit them) on the customer's page in Shopify.
 * Removing a field here keeps the values already saved in Shopify.
 */
export async function saveProfileFields(
  admin: Admin,
  shop: string,
  input: unknown,
) {
  const fields = cleanProfileFields(input);
  const before = await getProfileFields(shop);
  const oldByKey = new Map(before.map((f) => [f.key, f]));
  const problems: { key: string; message: string }[] = [];

  for (const f of fields) {
    const old = oldByKey.get(f.key);
    // Shopify can't change the type of saved values; keep the old type
    if (old && METAFIELD_TYPE[old.type] !== METAFIELD_TYPE[f.type]) {
      problems.push({ key: f.key, message: "type_locked" });
      f.type = old.type;
      f.options = old.options;
    }
    const base = {
      namespace: PROFILE_NAMESPACE,
      key: f.key,
      ownerType: "CUSTOMER",
      name: f.label,
      description: f.help || null,
      validations: validationsFor(f),
      access: { admin: "MERCHANT_READ_WRITE" },
    };
    try {
      const created = await gql(admin, DEFINITION_CREATE, {
        definition: { ...base, type: METAFIELD_TYPE[f.type] },
      });
      const errs = created?.metafieldDefinitionCreate?.userErrors ?? [];
      if (errs.length) {
        // Already there (saved before, or the field was removed and added back): update it instead
        if (errs.some((e: any) => e.code === "TAKEN")) {
          const updated = await gql(admin, DEFINITION_UPDATE, {
            definition: base,
          });
          const uErrs = updated?.metafieldDefinitionUpdate?.userErrors ?? [];
          if (uErrs.length)
            problems.push({
              key: f.key,
              message: uErrs.map((e: any) => e.message).join("; "),
            });
        } else {
          problems.push({
            key: f.key,
            message: errs.map((e: any) => e.message).join("; "),
          });
        }
      }
    } catch (e: any) {
      problems.push({ key: f.key, message: String(e?.message ?? e) });
    }
  }

  await prisma.profileSettings.upsert({
    where: { shop },
    create: { shop, fields: fields as any },
    update: { fields: fields as any },
  });
  cache.delete(shop);
  return { fields, problems };
}

const READ = `#graphql
  query CustomerProfile($id: ID!) {
    customer(id: $id) {
      id
      metafields(first: 50, namespace: "${PROFILE_NAMESPACE}") {
        nodes { key value }
      }
    }
  }`;

/** The customer's saved values for the merchant's fields */
export async function readProfile(
  admin: Admin,
  customerId: string,
  fields: ProfileField[],
): Promise<ProfileValues> {
  const data = await gql(admin, READ, { id: customerId });
  const saved = new Map<string, string>(
    (data?.customer?.metafields?.nodes ?? []).map((m: any) => [m.key, m.value]),
  );
  return Object.fromEntries(fields.map((f) => [f.key, saved.get(f.key) ?? ""]));
}

const SET = `#graphql
  mutation CustomerProfileSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { key }
      userErrors { field message code }
    }
  }`;

const DELETE = `#graphql
  mutation CustomerProfileDelete($metafields: [MetafieldIdentifierInput!]!) {
    metafieldsDelete(metafields: $metafields) {
      deletedMetafields { key }
      userErrors { field message }
    }
  }`;

/** Saves checked values on the customer in Shopify. "" clears a field. */
export async function writeProfile(
  admin: Admin,
  customerId: string,
  fields: ProfileField[],
  values: ProfileValues,
) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const set: {
    ownerId: string;
    namespace: string;
    key: string;
    type: string;
    value: string;
  }[] = [];
  const clear: { ownerId: string; namespace: string; key: string }[] = [];
  for (const [key, value] of Object.entries(values)) {
    const f = byKey.get(key);
    if (!f || !f.editable) continue;
    if (value === "")
      clear.push({ ownerId: customerId, namespace: PROFILE_NAMESPACE, key });
    else
      set.push({
        ownerId: customerId,
        namespace: PROFILE_NAMESPACE,
        key,
        type: METAFIELD_TYPE[f.type],
        value,
      });
  }
  // metafieldsSet takes at most 25 at a time
  for (let i = 0; i < set.length; i += 25) {
    const data = await gql(admin, SET, { metafields: set.slice(i, i + 25) });
    const errs = data?.metafieldsSet?.userErrors ?? [];
    if (errs.length)
      throw new Error(errs.map((e: any) => e.message).join("; "));
  }
  if (clear.length) {
    const data = await gql(admin, DELETE, { metafields: clear });
    const errs = data?.metafieldsDelete?.userErrors ?? [];
    if (errs.length)
      throw new Error(errs.map((e: any) => e.message).join("; "));
  }
}
