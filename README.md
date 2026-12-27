# PortalCraft: Customer Accounts – Shopify app


Add custom pages to Shopify's **new customer accounts**: Invoices, Order tracking, Special deals, Wishlist, Returns & support, Help center, Contact, and "Edit or cancel order". Merchants build pages from blocks with a live preview. No code needed.

## What's inside
| Part | Where | What it does |
| --- | --- | --- |
| Admin app (Remix + Polaris) | `app/routes/app.*` | Dashboard with setup guide, page builder, templates, deals, requests inbox, settings, plans |
| Menu-link extensions | `extensions/account-pages` (link 1) + `extensions/page-2` … `page-10` | Full pages "PortalCraft page 1–10". Each shows the page the merchant connected to that link (`Page.position`). Shared code: `extensions/account-pages/src/shared/` |
| Order actions extension | `extensions/order-actions` | "Change or cancel" button on each order while it's still inside the time window |
| Wishlist button (theme) | `extensions/wishlist-button` | ♥ button for product pages (via the app proxy `/apps/portalcraft/wishlist`) |
| Storefront API | `app/routes/api.*` | JSON endpoints used by the extensions (session-token auth + CORS) |
| Invoice | `app/routes/invoice.tsx` | Printable invoice behind a signed link that expires after 1 hour |
| Database | `prisma/schema.prisma` | Supabase Postgres via Prisma. RLS is on for all tables, so Supabase's public REST API can't read them |

### Plans (Shopify Managed Pricing)

| Plan | Price | Limits |
| --- | --- | --- |
| Basic | Free | 2 pages; Order tracking, Invoices, Help center and Contact templates; content and order blocks |
| Advance | $10/mo or $99/yr (5-day trial) | 10 pages; all templates; deals, wishlist, returns/support form, edit/cancel orders |
| Pro | $15/mo or $149/yr (7-day trial) | Unlimited pages; deals targeted by customer tag; scheduled deals; no "Powered by" line |

Managed pricing plans are **Basic** (handle `basic`), **Advance** (`advance`) and **Pro** (`pro`) (see `app/lib/plans.ts`). The app reads the active subscription on every admin load and from the `app_subscriptions/update` webhook. On a downgrade, nothing is deleted: extra pages and blocks are just hidden from customers.

---

## 1. First-time setup (local)

```bash
npm install -g @shopify/cli
npm install
npx prisma migrate deploy      # creates the tables in PortalCraft's own Supabase DB
npm run dev                    # = shopify app dev
```

Copy `.env.example` to `.env` (git-ignored) and fill it in. PortalCraft must have its own database: never point it at AccountCraft's.

> **Supabase note:** the direct host `db.<ref>.supabase.co` is IPv6-only and doesn't resolve from many networks, including Vercel. That's why both URLs use the **pooler** (`aws-1-ap-northeast-1.pooler.supabase.com`): port 6543 for the app, port 5432 for migrations.

### Point the extensions at your app

Customer account extensions can't read environment variables, so set the backend URL here:

- `extensions/account-pages/src/shared/config.ts` (one file, used by every extension)

During `shopify app dev`, use the tunnel URL the CLI prints. For production, use your Vercel URL.

## 2. Partner Dashboard (one-time)

1. **Protected customer data**: App > API access > request access to *customer data* (name, email, address). Without it, the session token has no customer ID and order/deal/wishlist blocks will say "Please log in".
2. **Managed pricing**: App > Distribution / Pricing > choose *Managed pricing*, plans: **Basic** (free), **Advance** ($10/mo, $99/yr, 5-day trial) and **Pro** ($15/mo, $149/yr, 7-day trial), each with redirect URL `/`.
3. Set `SHOPIFY_APP_HANDLE` to your app's handle (the slug in the app URL).
4. Orders older than 60 days need the `read_all_orders` scope, which Shopify must approve separately.

## 3. Deploy to Vercel

1. Push the repo to GitHub and import it in Vercel (framework: **Remix**, auto-detected).
2. Add the environment variables from `.env.example` (Production + Preview).
3. Vercel runs `npm run vercel-build` automatically: `prisma generate && prisma migrate deploy && remix vite:build`, with the `@vercel/remix` preset.
4. Update `application_url`, `[auth] redirect_urls` and `[app_proxy] url` in `shopify.app.toml` to your Vercel domain, set the extension `config.ts` files, then run:

```bash
npm run deploy     # = shopify app deploy (pushes config + extensions)
```

## 4. Merchant setup (shown in the app's Home screen)

1. Create a page from a template. It gets the first free menu link ("PortalCraft page 1", "2", …; the plan decides how many).
2. **Settings › Checkout › Customize** › go to a customer account page › *Apps* › add the menu links the pages use (and **PortalCraft: Change or cancel order**).
3. **Content › Menus › Customer account menu** › add a menu item › choose the link › name it after the page (e.g. "Invoices").
   A link with no page shows customers "This page hasn't been set up yet" plus a hint for the store owner.
4. (Wishlist) **Online Store › Themes › Customize** › product page › *Add block* › **Wishlist button**.

## Useful scripts

```bash
npm run typecheck        # app + both extensions
npm run lint
npm run graphql-codegen  # validates every Admin GraphQL query against the 2026-04 schema
```

## Languages (English, Spanish, French, Dutch)

| What | Where | Language follows |
| --- | --- | --- |
| Admin screens | `app/i18n/en/*.ts` (source) → `app/i18n/{es,fr,nl}/*.ts` | Merchant's choice in **Settings › Language** (first visit: Shopify admin language) |
| Block & template content | `app/lib/catalog.ts` (source) → `app/i18n/catalog/{es,fr,nl}.ts` | Merchant's language when a page/block is created |
| Customer pages + order popup | `tr("…")` in the extensions → `extensions/account-pages/src/shared/tr-{es,fr,nl}.ts` | Each customer's account language |
| Customer error messages, invoice | `app/i18n/customer.ts` | Customer's language (`?lang=` sent by the extension) |
| App Store listing | `branding/listing-{es,fr,nl}.md` | — |

TypeScript fails the build if a language misses an admin key. Run `npm run i18n:check` to verify every used key exists and every customer text is translated.

## Database keep-alive (Vercel Cron)

Supabase pauses free projects after about a week without activity. `vercel.json` schedules
`GET /api/cron/keepalive` once a day (06:00 UTC), which runs one small read query (`SELECT count(*)` on `Shop`).

Set `CRON_SECRET` (any long random string) in Vercel › Settings › Environment Variables — Vercel then sends it
automatically, and the route rejects any request without it. Check runs in Vercel › Settings › Cron Jobs.
