import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { LANGS } from "../i18n/core";

/** POST { language: "en" | "es" | "fr" | "nl" | "" } — "" means follow the Shopify admin language */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const raw = String(form.get("language") ?? "");
  const language = (LANGS as readonly string[]).includes(raw) ? raw : "";
  await prisma.shop.upsert({
    where: { shop: session.shop },
    update: { language },
    create: { shop: session.shop, language },
  });
  return json({ ok: true, language });
};
