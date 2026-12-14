-- Premium invoice module settings
CREATE TABLE "InvoiceSettings" (
    "shop" TEXT NOT NULL,
    "columns" JSONB NOT NULL DEFAULT '[]',
    "fields" JSONB NOT NULL DEFAULT '[]',
    "apiKeyHash" TEXT,
    "apiKeyHint" TEXT,
    "template" TEXT,
    "templateEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoiceSettings_pkey" PRIMARY KEY ("shop")
);

CREATE UNIQUE INDEX "InvoiceSettings_apiKeyHash_key" ON "InvoiceSettings"("apiKeyHash");

-- Same as every other app table: hidden from Supabase's public Data API
ALTER TABLE "InvoiceSettings" ENABLE ROW LEVEL SECURITY;
