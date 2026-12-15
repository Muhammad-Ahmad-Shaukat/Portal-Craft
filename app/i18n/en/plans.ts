// Plans screen (app/routes/app.plans.tsx). Plan names (Basic, Advance, Pro, Premium) stay in English.
export const plans = {
  title: "Plans",
  subtitle: "Change or cancel any time. Charges appear on your Shopify bill.",
  monthly: "Monthly",
  yearly: "Yearly — save up to 18%",
  yourPlan: "Your plan",
  mostPopular: "Most popular",
  free: "Free",
  perYear: "/ year",
  perMonth: "/ month",
  save: "Save {percent}%",
  trialBadge: "{days}-day free trial",
  freeForever: "Free forever",
  currentPlan: "Current plan",
  startTrial: "Start {days}-day free trial",
  upgradeTo: "Upgrade to {plan}",
  switchTo: "Switch to {plan}",
  goodToKnow: {
    title: "Good to know",
    approve:
      "• Clicking a plan opens Shopify's secure plan page, where you approve the charge. You can pick monthly or yearly billing there.",
    downgrade:
      "• If you downgrade, nothing is deleted — extra pages and features are hidden from customers until you upgrade again.",
    devStores: "• Development stores can test every plan for free.",
  },
  /** Taglines and feature lists per plan id (English copies also live in app/lib/plans.ts for non-UI code) */
  defs: {
    free: {
      tagline: "Get started with the essentials",
      features: [
        "2 account pages",
        "Order tracking, Invoices, Help center & Contact templates",
        "Text, image, button, FAQ and order blocks",
        "Pages match your store's colours and fonts automatically",
      ],
    },
    advanced: {
      tagline: "Everything a growing store needs",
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
      tagline: "Personalised experiences at scale",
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
      tagline: "Connect your store to your other systems",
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
  },
} as const;
