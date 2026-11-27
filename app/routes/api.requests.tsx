import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { getCustomerBasics } from "../lib/orders.server";
import { hasPlan } from "../lib/plans";

/** The customer's own previous requests */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, customerId }) => {
    const cid = requireCustomer(customerId);
    const rows = await prisma.supportRequest.findMany({
      where: { shop, customerId: cid },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return {
      requests: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        orderName: r.orderName,
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  });

/** POST { kind, orderName?, reason, message } */
export const action = async ({ request }: ActionFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) throw new HttpError(403, "Requests aren't available.");
    const body = await request.json().catch(() => ({}));
    const kind = ["return", "exchange", "support"].includes(body.kind) ? body.kind : "support";
    const message = String(body.message || "").trim().slice(0, 2000);
    if (message.length < 5) throw new HttpError(400, "Please tell us a little more (at least a few words).");

    // Light rate limit: max 5 requests per customer per hour
    const recent = await prisma.supportRequest.count({
      where: { shop, customerId: cid, createdAt: { gt: new Date(Date.now() - 3600_000) } },
    });
    if (recent >= 5) throw new HttpError(429, "You've sent several requests already. We'll be in touch soon!");

    const who = await getCustomerBasics(admin, cid).catch(() => ({ name: undefined, email: undefined }));
    await prisma.supportRequest.create({
      data: {
        shop,
        customerId: cid,
        customerName: who.name,
        customerEmail: who.email,
        kind,
        orderName: String(body.orderName || "").slice(0, 40) || null,
        reason: String(body.reason || "").slice(0, 120),
        message,
      },
    });
    return { ok: true };
  });
