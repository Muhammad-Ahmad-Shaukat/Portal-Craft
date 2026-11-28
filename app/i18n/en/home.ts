// Home screen (app/routes/app._index.tsx)
export const home = {
  welcome: "Welcome to AccountCraft 👋",
  intro: "Add helpful pages to your customers' accounts — invoices, order tracking, special deals and more. No coding needed.",
  readGuide: "New here? Read the user guide",
  upgradeNeeded: "Upgrade needed",
  firstPage: {
    title: "Start with your first page",
    body: "Pick a ready-made page like Order tracking, Invoices or Special deals. You can change every word later.",
    action: "Choose a template",
  },
  stats: {
    pagesUsed: "Pages used",
    managePages: "Manage pages",
    openRequests: "Open requests",
    viewInbox: "View inbox",
    activeDeals: "Active deals",
    manageDeals: "Manage deals",
    yourPlan: "Your plan",
    comparePlans: "Compare plans",
  },
  templates: {
    title: "Start from a template",
    seeAll: "See all",
    creating: "Creating page",
  },
} as const;
