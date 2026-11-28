import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { editorLink, syncCustomerMenus, syncMessage } from "../lib/navigation.server";
import { getShop } from "../models/shop.server";
import { makeT } from "../i18n/core";
import { adminLang } from "../i18n/server";

/** GET: link that opens the checkout & accounts editor at the AccountCraft extensions */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  return json({ url: await editorLink(admin) });
};

/** POST: sync the customer account menu with the live pages right now */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [r, shopRow] = await Promise.all([syncCustomerMenus(admin, session.shop), getShop(session.shop)]);
  const t = makeT(adminLang(request, shopRow));
  if (!r.ok) return json({ error: syncMessage(r, t) }, { status: 500 });
  if (!r.menus) return json({ error: t("menu.notFound") }, { status: 400 });
  return json({
    ok: true,
    message: syncMessage(r, t) ?? t("menu.upToDate"),
    missing: r.missing,
  });
};
