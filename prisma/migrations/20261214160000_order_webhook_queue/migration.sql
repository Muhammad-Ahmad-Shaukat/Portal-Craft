-- Order webhooks: durable queue with retries

-- The delivery log now has one row per attempt, so an event id can appear more than once
DROP INDEX IF EXISTS "WebhookDelivery_shop_eventId_key";
ALTER TABLE "WebhookDelivery" ADD COLUMN "jobId" TEXT;
ALTER TABLE "WebhookDelivery" ADD COLUMN "attempt" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "OrderWebhookJob" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "orderId" TEXT,
    "orderName" TEXT,
    "payload" JSONB,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "lastStatus" INTEGER,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderWebhookJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderWebhookJob_shop_eventId_key" ON "OrderWebhookJob"("shop", "eventId");
CREATE INDEX "OrderWebhookJob_status_nextAttemptAt_idx" ON "OrderWebhookJob"("status", "nextAttemptAt");
CREATE INDEX "OrderWebhookJob_shop_status_idx" ON "OrderWebhookJob"("shop", "status");

-- Same as every other app table: hidden from Supabase's public Data API
ALTER TABLE "OrderWebhookJob" ENABLE ROW LEVEL SECURITY;
