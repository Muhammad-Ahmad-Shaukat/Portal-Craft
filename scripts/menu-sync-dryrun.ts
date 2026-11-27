// Dry run: shows what the menu sync would change for a shop, without changing anything.
// Usage: npx tsx scripts/menu-sync-dryrun.ts shop.myshopify.com
import prisma from "../app/db.server";
import { syncCustomerMenus } from "../app/lib/navigation.server";

const shop = process.argv[2];
const session = await prisma.session.findFirst({ where: { shop, isOnline: false } });
if (!session) throw new Error("No session for " + shop);
const admin = {
  graphql: async (query: string, opts?: { variables?: Record<string, unknown> }) => {
    if (/^\s*mutation/m.test(query.replace(/#graphql/, ""))) {
      const v = opts?.variables as any;
      console.log(`WOULD UPDATE menu ${v.id} (${v.title}) ->`, v.items.map((i: any) => i.title).join(" | "));
      return new Response(JSON.stringify({ data: { menuUpdate: { userErrors: [] } } }));
    }
    return fetch(`https://${shop}/admin/api/2026-04/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": session.accessToken },
      body: JSON.stringify({ query, variables: opts?.variables }),
    });
  },
};
console.log(await syncCustomerMenus(admin, shop));
await prisma.$disconnect();
