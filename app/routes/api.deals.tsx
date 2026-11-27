import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { handle, HttpError } from "../lib/storefront.server";
import { getCustomerTags } from "../lib/orders.server";
import { hasPlan } from "../lib/plans";

export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    if (!hasPlan(plan, "advanced")) throw new HttpError(403, "Deals aren't available.");
    const now = new Date();
    const deals = await prisma.deal.findMany({
      where: { shop, active: true },
      orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    });
    const isPro = hasPlan(plan, "pro");
    const needsTags = deals.some((d) => d.customerTags.length > 0);
    const tags =
      needsTags && customerId && isPro
        ? (await getCustomerTags(admin, customerId)).map((t) => t.toLowerCase())
        : [];

    const visible = deals.filter((d) => {
      if (d.customerTags.length) {
        // Tag-targeted deals are a Pro feature. Never leak them to everyone after a downgrade.
        if (!isPro || !customerId) return false;
        if (!d.customerTags.some((t) => tags.includes(t.toLowerCase()))) return false;
      }
      if (isPro && d.startsAt && d.startsAt > now) return false;
      if (isPro && d.endsAt && d.endsAt < now) return false;
      return true;
    });

    return {
      shopUrl: `https://${shop}`,
      deals: visible.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        code: d.code,
        imageUrl: d.imageUrl,
        buttonLabel: d.buttonLabel,
        buttonUrl: d.buttonUrl || `https://${shop}/discount/${encodeURIComponent(d.code)}`,
        endsAt: isPro && d.endsAt ? d.endsAt.toISOString() : null,
      })),
    };
  });

export const action = async ({ request }: ActionFunctionArgs) => loader({ request } as any);
