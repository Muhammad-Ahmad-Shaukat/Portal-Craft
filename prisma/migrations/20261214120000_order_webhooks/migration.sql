-- Premium plan: forward new orders to the merchant's own webhook URL
ALTER TABLE "Shop" ADD COLUMN "orderWebhookUrl" TEXT;
ALTER TABLE "Shop" ADD COLUMN "orderWebhookSecret" TEXT;
ALTER TABLE "Shop" ADD COLUMN "orderWebhookEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "WebhookDelivery" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "eventId" TEXT,
    "orderId" TEXT,
    "orderName" TEXT,
    "url" TEXT NOT NULL,
    "test" BOOLEAN NOT NULL DEFAULT false,
    "ok" BOOLEAN NOT NULL DEFAULT false,
    "status" INTEGER,
    "error" TEXT,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebhookDelivery_shop_eventId_key" ON "WebhookDelivery"("shop", "eventId");

-- CreateIndex
CREATE INDEX "WebhookDelivery_shop_createdAt_idx" ON "WebhookDelivery"("shop", "createdAt");

-- Same as every other app table: hidden from Supabase's public Data API
ALTER TABLE "WebhookDelivery" ENABLE ROW LEVEL SECURITY;
