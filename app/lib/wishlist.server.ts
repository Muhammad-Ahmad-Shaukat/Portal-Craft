import prisma from "../db.server";

type Admin = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export function toProductGid(id: string | number) {
  const s = String(id);
  return s.startsWith("gid://") ? s : `gid://shopify/Product/${s.replace(/\D/g, "")}`;
}

export async function wishlistIds(shop: string, customerId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: { shop, customerId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((r) => r.productId);
}

export async function toggleWishlist(shop: string, customerId: string, productId: string, add?: boolean) {
  const key = { shop_customerId_productId: { shop, customerId, productId } };
  const existing = await prisma.wishlistItem.findUnique({ where: key });
  const shouldAdd = add ?? !existing;
  if (shouldAdd && !existing) await prisma.wishlistItem.create({ data: { shop, customerId, productId } });
  if (!shouldAdd && existing) await prisma.wishlistItem.delete({ where: key });
  return shouldAdd;
}

export async function wishlistProducts(admin: Admin, ids: string[]) {
  if (!ids.length) return [];
  const res = await admin.graphql(
    `#graphql
    query WishlistProducts($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Product {
          id
          title
          handle
          status
          onlineStoreUrl
          featuredMedia { preview { image { url } } }
          priceRangeV2 { minVariantPrice { amount currencyCode } }
        }
      }
    }`,
    { variables: { ids } },
  );
  const body: any = await res.json();
  return (body?.data?.nodes ?? [])
    .filter((n: any) => n && n.id && n.status === "ACTIVE")
    .map((n: any) => ({
      id: n.id,
      title: n.title,
      url: n.onlineStoreUrl,
      handle: n.handle,
      image: n.featuredMedia?.preview?.image?.url ?? null,
      price: n.priceRangeV2?.minVariantPrice ?? null,
    }));
}
