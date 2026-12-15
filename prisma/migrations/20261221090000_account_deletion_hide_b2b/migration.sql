-- Merchants can hide "Delete account" from B2B (company) customers
ALTER TABLE "AccountDeletionSettings" ADD COLUMN "hideB2b" BOOLEAN NOT NULL DEFAULT false;
