// Shared between server and admin UI. No server-only imports here.

export type PlanId = "free" | "advanced" | "pro" | "premium";

export interface PlanDef {
  id: PlanId;
  /** Must match "Plan name for merchant invoices" in Partner Dashboard › Managed pricing */
  name: string;
  /** "Internal plan handle" in Managed pricing */
  handle: string;
  /** Monthly price in USD */
  price: number;
  /** Yearly price in USD (0 = no yearly option) */
  yearlyPrice: number;
  trialDays: number;
  tagline: string;
  maxPages: number; // Infinity = unlimited
  features: string[];
}

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Basic",
    handle: "basic",
    price: 0,
    yearlyPrice: 0,
    trialDays: 0,
    tagline: "Get started with the essentials",
    maxPages: 2,
    features: [
      "2 account pages",
      "Order tracking, Invoices, Help center & Contact templates",
      "Text, image, button, FAQ and order blocks",
      "Pages match your store's colours and fonts automatically",
    ],
  },
  advanced: {
    id: "advanced",
    name: "Advance",
    handle: "advance",
    price: 10,
    yearlyPrice: 99,
    trialDays: 5,
    tagline: "Everything a growing store needs",
    maxPages: 10,
    features: [
      "10 account pages",
      "8 page templates (all except the Invoice module)",
      "Special deals page with your discount codes",
      "Wishlist, returns & support requests",
      "Customers can cancel or change their address within a time limit",
      "Requests inbox in your admin",
      "Customer profile fields (birthday, company number…) saved in Shopify",
      "Customers can delete their account from their Profile page",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    handle: "pro",
    price: 15,
    yearlyPrice: 149,
    trialDays: 7,
    tagline: "Personalised experiences at scale",
    maxPages: Infinity,
    features: [
      "Unlimited account pages",
      "Everything in Advance",
      "Show deals only to tagged customers (e.g. VIP, Wholesale)",
      "Schedule deals with start and end dates",
      "Remove the small “Powered by AccountCraft” note",
      "Priority support",
    ],
  },
  premium: {
    id: "premium",
    name: "Premium",
    handle: "premium",
    price: 20,
    yearlyPrice: 210,
    trialDays: 10,
    tagline: "Connect your store to your other systems",
    maxPages: Infinity,
    features: [
      "Everything in Pro",
      "All 9 page templates, including the Invoice module",
      "Invoice module: searchable invoice table with PO numbers and your own fields",
      "Custom invoice design with HTML, CSS and Liquid",
      "Table block for any page",
      "Order webhooks: send every new order to your own system",
      "Orders API: show orders from your ERP, POS or other systems next to Shopify orders",
      "Priority support",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "advanced", "pro", "premium"];

export function planRank(plan: PlanId): number {
  return PLAN_ORDER.indexOf(plan);
}

export function hasPlan(current: PlanId, required: PlanId): boolean {
  return planRank(current) >= planRank(required);
}

/**
 * Map a Managed pricing subscription name ("Basic", "Advance", "Pro", "Premium") to our plan id.
 * Whole-word match: "Advance" and "Advanced" both work, and "Pro" doesn't match "Product".
 */
export function planFromSubscriptionName(name?: string | null): PlanId {
  const n = (name || "").toLowerCase().trim();
  if (/\bpremium\b/.test(n)) return "premium";
  if (/\bpro\b/.test(n)) return "pro";
  if (/\badvanced?\b/.test(n)) return "advanced";
  return "free";
}

/** Yearly saving vs paying monthly, e.g. 18 for $99/yr vs $10/mo */
export function yearlySavingPercent(p: PlanDef) {
  if (!p.price || !p.yearlyPrice) return 0;
  return Math.round((1 - p.yearlyPrice / (p.price * 12)) * 100);
}

export function formatLimit(n: number) {
  return Number.isFinite(n) ? String(n) : "Unlimited";
}
