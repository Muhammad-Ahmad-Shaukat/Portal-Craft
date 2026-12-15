import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { hasPlan } from "../lib/plans";
import {
  DELETION_LIMITS,
  DELETION_REASONS,
  cleanReason,
} from "../lib/account-deletion";
import {
  activeRequest,
  checkCustomer,
  getDeletionSettings,
  requestErasure,
} from "../lib/account-deletion.server";
import { customerHourlyCount } from "../lib/api-auth.server";

/**
 * GET: whether this customer can delete their account, and any request they already sent.
 * status: "none" | "pending" (waiting for the store) | "erasing" (Shopify is deleting it)
 */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    const settings = await getDeletionSettings(shop);
    if (!hasPlan(plan, "advanced") || !settings.enabled)
      return { enabled: false };
    const active = await activeRequest(shop, cid);
    // A failed automatic request waits for the merchant, so the customer sees it as waiting
    if (active)
      return {
        enabled: true,
        status: active.status === "erasing" ? "erasing" : "pending",
        requestedAt: active.createdAt,
      };
    const check =
      settings.blockOpenOrders || settings.hideB2b
        ? await checkCustomer(admin, cid)
        : null;
    // Hidden from company customers: the Profile page shows nothing
    if (check?.isB2b && settings.hideB2b) return { enabled: false };
    return {
      enabled: true,
      status: "none",
      message: settings.message,
      reasons: DELETION_REASONS,
      // Shown instead of the button while an order is still on its way
      openOrders: check?.openOrders ?? [],
    };
  });

/**
 * POST { confirm: true, reason? }: the customer asks to delete their account.
 * POST { withdraw: true }: the customer takes back a request the store hasn't handled yet.
 * (Both are POST so no extra cross-site permission is needed.)
 */
export const action = async ({ request }: ActionFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    const settings = await getDeletionSettings(shop);
    if (!hasPlan(plan, "advanced") || !settings.enabled)
      throw new HttpError(403, "This feature isn't available.");

    if (request.method !== "POST") throw new HttpError(405, "Unknown action.");
    const body = await request.json().catch(() => ({}));

    if (body?.withdraw === true) {
      const n = await prisma.accountDeletion.updateMany({
        where: { shop, customerId: cid, status: { in: ["pending", "failed"] } },
        data: { status: "cancelled", decidedAt: new Date() },
      });
      if (!n.count)
        throw new HttpError(
          409,
          "There's no request to withdraw. The store may have handled it already.",
        );
      return { status: "none" };
    }

    if (body?.confirm !== true)
      throw new HttpError(400, "Please tick the box to confirm.");

    // Sending twice (double click, two tabs) returns the request that's already there
    const existing = await activeRequest(shop, cid);
    if (existing)
      return { status: existing.status === "erasing" ? "erasing" : "pending" };

    if (
      !(await customerHourlyCount(shop, "delete", cid, DELETION_LIMITS.perHour))
    ) {
      throw new HttpError(
        429,
        "You've tried several times already. Please try again later.",
      );
    }

    const check = await checkCustomer(admin, cid);
    if (check.isB2b && settings.hideB2b)
      throw new HttpError(403, "This feature isn't available.");
    if (settings.blockOpenOrders && check.openOrders.length) {
      throw new HttpError(
        409,
        "You have an order that's still on its way. You can delete your account once it has arrived.",
      );
    }

    const automatic =
      settings.mode === "automatic" && !(check.isB2b && settings.reviewB2b);
    const row = await prisma.accountDeletion.create({
      data: {
        shop,
        customerId: cid,
        customerName: check.name,
        customerEmail: check.email,
        reason: cleanReason(body?.reason),
        status: "pending",
        note:
          !automatic && check.isB2b && settings.mode === "automatic"
            ? "b2b_review"
            : "",
      },
    });
    if (!automatic) return { status: "pending" };

    // Automatic: ask Shopify now. If Shopify refuses, the request waits for the merchant instead of being lost.
    const problem = await requestErasure(admin, cid);
    if (problem) {
      console.error(
        `Account deletion: automatic erasure failed on ${shop}: ${problem}`,
      );
      await prisma.accountDeletion.update({
        where: { id: row.id },
        data: { status: "failed", note: problem.slice(0, 500) },
      });
      return { status: "pending" };
    }
    await prisma.accountDeletion.update({
      where: { id: row.id },
      data: { status: "erasing", decidedAt: new Date() },
    });
    return { status: "erasing" };
  });
