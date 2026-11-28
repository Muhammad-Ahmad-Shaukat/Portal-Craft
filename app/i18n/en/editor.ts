// Page editor (app/routes/app.pages.$id.tsx)
export const editor = {
  notFound: "Page not found",
  untitled: "Untitled page",
  saveFailed: "We couldn't save your changes. Please try again.",
  back: "Account pages",
  badge: {
    overLimit: "Over plan limit",
    live: "Live",
    hidden: "Hidden",
  },
  toast: {
    saved: "Page saved",
    savedWithMenu: "Page saved · {menu}",
    blockRemoved: "{block} removed",
    undo: "Undo",
  },
  block: "Block",
  menuLink: {
    label: "Menu link",
    swap: "{link} — swap with “{owner}”",
    current: "{link} (current)",
    free: "{link} — free",
    none: "No menu link (customers can't open this page)",
    noneHelp: "Customers can't open a page without a menu link.",
  },
  leave: {
    title: "Leave without saving?",
    leave: "Leave and lose changes",
    stay: "Stay and keep editing",
    body: "You have changes on this page that aren't saved yet.",
  },
  created: {
    title: "Your page is ready!",
    /** {save}, {addPages} and {addMenu} are shown in bold */
    body: "Click any block on the page to change it, then press {save}. To show it to customers, use {addPages} and {addMenu} on the right.",
    addPages: "Add to account pages",
    addMenu: "Add to menu",
  },
  overLimit: {
    title: "Customers can't see this page",
    body: "Your {plan} plan includes {max} pages and this one is over the limit. You can still edit it — it shows up again when you upgrade or delete another page.",
  },
  lockedBlock: "Customers won't see this block on your current plan.",
  deals: {
    body: "This block shows the deals you add in Special deals.",
    action: "Manage deals",
  },
  orderChanges: {
    body: "Choose how long customers can make changes in Settings.",
    action: "Open settings",
  },
  settings: {
    title: "Page settings",
    name: "Page name",
    nameHelp: "Shown as the page title and as the menu item's name.",
    live: "Live — show this page in the customer account menu",
  },
  tip: "Tip: click any block on the page to edit it. Your store's own colours and fonts are used for customers.",
  addBlock: "Add a block",
} as const;
