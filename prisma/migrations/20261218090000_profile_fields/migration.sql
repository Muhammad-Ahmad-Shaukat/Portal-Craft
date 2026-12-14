-- Customer profile fields (field list only; values are saved on the customer in Shopify)
CREATE TABLE "ProfileSettings" (
    "shop" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileSettings_pkey" PRIMARY KEY ("shop")
);

ALTER TABLE "ProfileSettings" ENABLE ROW LEVEL SECURITY;
