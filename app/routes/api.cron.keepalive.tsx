import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import prisma from "../db.server";

/**
 * GET /api/cron/keepalive — called once a day by Vercel Cron (see vercel.json).
 * Runs a tiny read query so the Supabase database never counts as "inactive" and gets paused.
 *
 * Protected by CRON_SECRET: Vercel sends "Authorization: Bearer <CRON_SECRET>" automatically
 * when that environment variable is set on the project.
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const started = Date.now();
  try {
    // A simple read: one row count, nothing is written
    const shops = await prisma.shop.count();
    return json(
      { ok: true, shops, ms: Date.now() - started, at: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("Keep-alive query failed", e);
    return json({ ok: false, error: "Database query failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
};
