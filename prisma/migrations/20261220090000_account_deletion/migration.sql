-- Customers can delete their account from the Profile page (Advance plan)
CREATE TABLE "AccountDeletionSettings" (
    "shop" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "mode" TEXT NOT NULL DEFAULT 'review',
    "blockOpenOrders" BOOLEAN NOT NULL DEFAULT true,
    "reviewB2b" BOOLEAN NOT NULL DEFAULT true,
    "message" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountDeletionSettings_pkey" PRIMARY KEY ("shop")
);

CREATE TABLE "AccountDeletion" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "customerName" TEXT,
    "customerEmail" TEXT,
    "reason" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "AccountDeletion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AccountDeletion_shop_status_idx" ON "AccountDeletion"("shop", "status");
CREATE INDEX "AccountDeletion_shop_customerId_idx" ON "AccountDeletion"("shop", "customerId");

ALTER TABLE "AccountDeletionSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AccountDeletion" ENABLE ROW LEVEL SECURITY;
