-- Invoice module: choose where the invoice table's orders come from
ALTER TABLE "InvoiceSettings" ADD COLUMN "orderSource" TEXT NOT NULL DEFAULT 'shopify';

-- Orders that live outside Shopify, sent through the Orders API
CREATE TABLE "ExternalOrder" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "poNumber" TEXT,
    "customerId" TEXT,
    "customerEmail" TEXT,
    "customerName" TEXT,
    "company" TEXT,
    "currency" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "financialStatus" TEXT NOT NULL,
    "fulfillmentStatus" TEXT,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExternalOrder_shop_externalId_key" ON "ExternalOrder"("shop", "externalId");
CREATE INDEX "ExternalOrder_shop_customerId_issuedAt_idx" ON "ExternalOrder"("shop", "customerId", "issuedAt");
CREATE INDEX "ExternalOrder_shop_customerEmail_issuedAt_idx" ON "ExternalOrder"("shop", "customerEmail", "issuedAt");

-- API call counters (rate limits)
CREATE TABLE "ApiUsage" (
    "shop" TEXT NOT NULL,
    "window" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ApiUsage_pkey" PRIMARY KEY ("shop", "window")
);

-- Same as every other app table: hidden from Supabase's public Data API
ALTER TABLE "ExternalOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApiUsage" ENABLE ROW LEVEL SECURITY;
