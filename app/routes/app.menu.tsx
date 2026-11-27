import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { editorLink, syncCustomerMenus, syncMessage } from "../lib/navigation.server";

/** GET: link that opens the checkout & accounts editor at the AccountCraft extensions */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  return json({ url: await editorLink(admin) });
};

/** POST: sync the customer account menu with the live pages right now */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const r = await syncCustomerMenus(admin, session.shop);
  if (!r.ok) return json({ error: r.error }, { status: 500 });
  if (!r.menus) return json({ error: "We couldn't find your customer account menu. Check Content › Menus." }, { status: 400 });
  return json({
    ok: true,
    message: syncMessage(r) ?? "Your customer account menu is already up to date",
    missing: r.missing,
  });
};
