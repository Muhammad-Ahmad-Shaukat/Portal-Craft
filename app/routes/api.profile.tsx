import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { hasPlan } from "../lib/plans";
import { publicField, validateProfileValues } from "../lib/profile-fields";
import {
  getProfileFields,
  readProfile,
  writeProfile,
} from "../lib/profile-fields.server";
import { customerHourlyCount } from "../lib/api-auth.server";
import { customerLang } from "../i18n/server";
import { customerText } from "../i18n/customer";

/** Max profile saves per customer per hour */
const SAVES_PER_HOUR = 20;

/** GET: the merchant's profile fields and this customer's saved values */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) return { fields: [], values: {} };
    const fields = await getProfileFields(shop);
    if (!fields.length) return { fields: [], values: {} };
    const values = await readProfile(admin, cid, fields);
    return { fields: fields.map(publicField), values };
  });

/** POST { values: { key: value } } — saves the customer's own profile fields in Shopify */
export const action = async ({ request }: ActionFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced"))
      throw new HttpError(403, "This isn't available.");
    const fields = await getProfileFields(shop);
    if (!fields.length) throw new HttpError(400, "There's nothing to save.");
    const body = await request.json().catch(() => ({}));
    const { values, errors } = validateProfileValues(fields, body?.values);
    if (Object.keys(errors).length) {
      // 422 with a message per field; the page shows each one under its field
      // Field messages are English keys; the account page translates them
      throw new Response(
        JSON.stringify({
          error: customerText(
            customerLang(request),
            "Please check the highlighted fields.",
          ),
          errors,
        }),
        {
          status: 422,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
    if (!(await customerHourlyCount(shop, "profile", cid, SAVES_PER_HOUR))) {
      throw new HttpError(
        429,
        "You've saved several times already. Please try again later.",
      );
    }
    try {
      await writeProfile(admin, cid, fields, values);
    } catch (e) {
      console.error("[profile] save failed", shop, e);
      throw new HttpError(
        502,
        "We couldn't save your details. Please try again.",
      );
    }
    return { ok: true, values: await readProfile(admin, cid, fields) };
  });
