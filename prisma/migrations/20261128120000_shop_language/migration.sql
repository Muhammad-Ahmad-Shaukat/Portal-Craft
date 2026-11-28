-- Merchant-chosen admin language (empty = follow the Shopify admin language)
ALTER TABLE "Shop" ADD COLUMN "language" TEXT NOT NULL DEFAULT '';
