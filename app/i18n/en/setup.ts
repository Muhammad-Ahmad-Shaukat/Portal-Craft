// "Show your pages to customers" setup card (app/components/AccountSetupCard.tsx)
export const setup = {
  title: "Show your pages to customers",
  subtitle: "One quick step, then everything is automatic.",
  openEditor: "Open the editor",
  openEditorAgain: "Open the editor again",
  alreadyDone: "I've already done this",
  syncNow: "Sync menu now",
  automatic: "Automatic",
  steps: {
    addApp: {
      title: "Add AccountCraft to customer accounts (only once)",
      body: "We'll open Shopify's editor right at AccountCraft. Click “Add” next to AccountCraft pages, then click “Save”.",
    },
    menu: {
      title: "Your menu updates itself",
      body: "Every live page is added to your customer account menu with its name. Rename, hide or delete a page and the menu follows.",
    },
  },
  compact: {
    title: "Where customers find it",
    body: "Live pages are added to your customer account menu automatically, using the page name. Hidden pages are taken out.",
    firstTime: "First time? Add AccountCraft to customer accounts once.",
  },
} as const;
