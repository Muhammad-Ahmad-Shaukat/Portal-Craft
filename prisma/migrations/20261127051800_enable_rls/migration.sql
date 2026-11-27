-- Lock every app table away from Supabase's public Data API (anon / authenticated roles).
-- The app connects as the "postgres" role, which bypasses RLS, so nothing changes for the app.
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Shop" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Page" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Deal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WishlistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrderChange" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
