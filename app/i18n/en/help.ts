// In-app "User guide" (app/routes/app.help.tsx).
export const help = {
  title: "User guide",
  subtitle: "Everything you need to set up AccountCraft — no coding needed",
  contents: "Contents",
  sections: {
    start: "Getting started",
    pages: "Pages & menu links",
    blocks: "Blocks explained",
    deals: "Special deals",
    orders: "Edit or cancel orders",
    wishlist: "Wishlist button",
    requests: "Customer requests",
    plans: "Plans & billing",
    faq: "Troubleshooting",
  },
  start: {
    title: "Getting started",
    intro:
      "AccountCraft adds extra pages to your customers' accounts — like invoices, order tracking or special deals. Setup takes about a minute:",
    createBold: "Create a page",
    createRest: " in Account pages › Add page. Pick a template, change the text, press Save.",
    addBold: "Add AccountCraft to customer accounts (only once)",
    addRest1: ": click “Open the editor”. Shopify's editor opens right at AccountCraft — click ",
    addAdd: "Add",
    addRest2: ", then ",
    addSave: "Save",
    addRest3: ".",
    doneBold: "That's it.",
    doneRest: " Your live pages appear in the customer account menu automatically, with their names.",
    createButton: "Create a page",
    pagesButton: "Go to Account pages",
  },
  pages: {
    title: "Pages & the menu",
    liveBold: "Live pages are in the menu automatically",
    liveRest: ", named after the page. Rename a page and the menu item is renamed too.",
    hideBold: "Hide a page",
    hideRest:
      " with the “Hide” button — it's taken out of the menu until you make it live again. Deleting a page removes it from the menu as well.",
    syncBold: "Menu didn't update?",
    syncRest: " Click “Sync menu now” on the Account pages screen.",
    linkBefore: "Behind the scenes each page uses a ",
    linkBold: "menu link",
    linkAfter:
      " (“AccountCraft page 1”, “2”…). You only see these names in Shopify's editor — you never need to set them up yourself.",
  },
  blocks: {
    title: "Blocks explained",
    intro: "Pages are built from blocks. Click a block in the editor (or in the preview) to change it.",
  },
  deals: {
    title: "Special deals",
    steps: {
      discount: "Create a discount code in Shopify's Discounts section (if you haven't already).",
      add: "In AccountCraft › Special deals, click “Add deal”, pick the code and give it a friendly title.",
      block: "Add a “Special deals” block to a page (or use the “Special deals for you” template).",
    },
    note: "On Pro you can show a deal only to customers with a tag (like VIP) and set start and end dates. Customers can copy the code or tap the button to apply it.",
  },
  orders: {
    title: "Edit or cancel orders",
    intro: "Let customers fix mistakes themselves for a short time after ordering — fewer support emails for you.",
    items: {
      limit: "Choose the time limit (5 minutes to 24 hours, or custom) in Settings.",
      what: "Customers can cancel the order and/or change the delivery address (street, city, postcode, phone).",
      shipped: "Once an order ships it can't be changed, even inside the time limit.",
      button:
        "A “Change or cancel” button appears on the order itself. Turn it on once by adding “AccountCraft: Change or cancel order” in the checkout & accounts editor.",
      log: "Every change is listed at the bottom of Customer requests.",
    },
  },
  wishlist: {
    title: "Wishlist button",
    steps: {
      themes: "Go to Online Store › Themes › Customize.",
      block: "Open a product page, click “Add block” and choose “Wishlist button” (under Apps).",
      page: "Add a page with the Wishlist template so customers can see what they saved.",
    },
    button: "Open themes",
  },
  requests: {
    title: "Customer requests",
    body: "When customers use a “Return / support form” block, their request lands in Customer requests. Change the status as you work on it (New › In progress › Done) and use “Reply by email” to answer. Customers see the status on their page.",
  },
  plans: {
    title: "Plans & billing",
    paidPrice: "{price}/month or {yearly}/year · {days}-day free trial",
    free: "Free",
    pages: "{count} pages",
    unlimitedPages: "Unlimited pages",
    note: "Billing goes through your Shopify bill. Downgrading never deletes anything — extra pages are hidden until you upgrade again.",
    compare: "Compare plans",
  },
  faq: {
    title: "Troubleshooting",
    items: [
      {
        q: "My page isn't in the customer account menu",
        a: "Make sure the page is live, then click “Sync menu now” on the Account pages screen. If it still doesn't show, click “Open the editor” and check that AccountCraft is added and saved.",
      },
      {
        q: "Customers see “This page isn't available right now”",
        a: "The page is hidden or is over your plan's page limit. Click “Make live” on the page, or upgrade your plan.",
      },
      {
        q: "Customers see “This page hasn't been set up yet”",
        a: "An old menu item points to a page you deleted. Click “Sync menu now” and it will be removed.",
      },
      {
        q: "Orders, invoices or deals say “Please log in”",
        a: "Customers have to be logged in to see their orders, invoices, deals and wishlist. To test it yourself, log in to your store as a customer (not from the editor preview) and open the page again. If it still happens, contact AccountCraft support and tell us which page you were on.",
      },
      {
        q: "Old orders don't show up",
        a: "Shopify only shares orders from the last 60 days with apps unless extra access has been approved.",
      },
      {
        q: "Can I change colours and fonts?",
        a: "Pages automatically use your store's branding. Change it in Settings › Checkout › Customize › Branding.",
      },
    ],
  },
  contact: {
    title: "Need more help?",
    body: "Email us and we'll get back to you, usually within one business day.",
    button: "Email support",
  },
} as const;
