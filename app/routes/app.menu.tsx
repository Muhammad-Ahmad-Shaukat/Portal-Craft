import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { addToCustomerMenu, editorLink } from "../lib/navigation.server";
import { MENU_SLOTS, slotName } from "../lib/slots";

/** GET: link that opens the checkout & accounts editor at the AccountCraft extensions */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  return json({ url: await editorLink(admin) });
};

/** POST { pageId }: adds the page to the customer account menu, named after the page */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const page = await prisma.page.findFirst({ where: { id: String(form.get("pageId")), shop: session.shop } });
  if (!page) return json({ error: "Page not found." }, { status: 404 });
  const slot = page.position;
  if (slot < 1 || slot > MENU_SLOTS) {
    return json({ error: "This page has no menu link yet. Open it and choose a menu link first." }, { status: 400 });
  }
  try {
    const r = await addToCustomerMenu(admin, slot, page.title);
    switch (r.status) {
      case "added":
        return json({ ok: true, message: `“${page.title}” added to your ${r.menuTitle}` });
      case "renamed":
        return json({ ok: true, message: `Menu item renamed to “${page.title}”` });
      case "exists":
        return json({ ok: true, message: `“${page.title}” is already in your menu` });
      case "page_not_found":
        return json(
          {
            error: `Shopify doesn't know “${slotName(slot)}” yet. Click “Add to account pages”, add the AccountCraft pages in the editor and save — then try again.`,
          },
          { status: 400 },
        );
      case "menu_not_found":
        return json(
          { error: "We couldn't find your customer account menu. Open Content › Menus to check it exists." },
          { status: 400 },
        );
    }
  } catch (e) {
    console.error("Add to menu failed", e);
    return json(
      {
        error:
          "We couldn't update your menu. If you were just asked to approve new app permissions, approve them and try again.",
      },
      { status: 500 },
    );
  }
};
