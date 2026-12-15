// Account deletion screen (app/routes/app.account-deletion.tsx)
export const accountDeletion = {
  title: "Account deletion",
  subtitle: "Let customers delete their account from their Profile page.",
  lockedTitle: "Available on the Advance plan",
  lockedBody:
    "Upgrade to let customers delete their account themselves. You can look around this screen first.",
  seePlans: "See plans",
  scopeTitle: "One more step: approve the new permission",
  scopeBody:
    "To delete customer data, Shopify needs your OK for a new permission. Open AccountCraft from your Apps list and approve the update when Shopify asks. Until then you can collect requests, but not approve them.",
  settingsTitle: "Settings",
  enabled: "Show “Delete account” on the Profile page",
  enabledHelp:
    "Customers see it after you add the block to the Profile page (see the steps on the right).",
  mode: "When a customer asks to delete their account",
  modes: {
    review: "I review each request first (recommended)",
    automatic: "Delete it automatically",
    reviewHelp:
      "Requests wait below until you approve or decline them. Good if you need to check store credit, subscriptions or open orders first.",
    automaticHelp:
      "Shopify starts deleting the account as soon as the customer confirms. You can still cancel it below for a short time.",
  },
  blockOpenOrders: "Wait until open orders have arrived",
  blockOpenOrdersHelp:
    "Customers can't ask while one of their recent orders hasn't been fulfilled yet, so you can still reach them about it.",
  hideB2b: "Hide it from B2B customers",
  hideB2bHelp: "Customers who belong to a company don't see “Delete account” on their Profile page. Their accounts are usually managed by you.",
  reviewB2b: "Always review B2B customers",
  reviewB2bHelp:
    "Customers who belong to a company wait for your approval, even with automatic deletion.",
  message: "Extra note for customers (optional)",
  messageHelp:
    "Shown above the button, e.g. what happens to store credit or a loyalty balance.",
  messagePlaceholder: "Any store credit on your account will be lost.",
  save: "Save",
  discard: "Discard",
  waitingTitle: "Waiting for you",
  noneWaiting: "No requests waiting. New ones appear here.",
  recentTitle: "Recently handled",
  customer: "Customer",
  reason: "Reason: {reason}",
  b2bNote: "B2B customer, so this waits for your review.",
  failedNote: "Shopify didn't accept the deletion: {message}",
  approve: "Approve and delete",
  retry: "Try again",
  decline: "Decline",
  cancel: "Stop deletion",
  keep: "Keep account",
  confirmTitle: "Delete {name}'s account?",
  confirmBody:
    "Shopify will erase this customer's personal data. Shopify's docs say this starts a few days after the request, and you can stop it here until then. Once it's done, it can't be undone. Shopify may keep order records your store needs, without the customer's personal details.",
  confirmAction: "Delete account",
  status: {
    pending: "Waiting",
    failed: "Not deleted",
    erasing: "Being deleted",
    declined: "Declined",
    cancelled: "Stopped",
  },
  done: {
    save: "Settings saved",
    approve: "Sent to Shopify for deletion",
    decline: "Request declined",
    cancel: "Deletion stopped",
  },
  errors: {
    locked: "This needs the Advance plan.",
    not_found: "This request was already handled. Refresh the page.",
    unknown: "Something went wrong. Please try again.",
    shopify: "Shopify said: {message}",
  },
  setupTitle: "Add it to the Profile page",
  setup1: "Switch it on above and click Save.",
  setup2:
    "Click “Open the editor”. It opens at the AccountCraft: Delete account block.",
  setup3: "Add the block at the bottom of the Profile page (it starts there), then click Save in the editor.",
  openEditor: "Open the editor",
  howTitle: "How it works",
  how1: "Customers open their Profile page, click Delete account, and confirm in a short window. They can say why they're leaving if they want to.",
  how2: "AccountCraft asks Shopify to erase the customer's data. Shopify does the deletion, and AccountCraft removes its own copy (wishlist, requests) when Shopify confirms.",
  how3: "This helps with privacy laws like the GDPR, but it isn't legal advice. Check what your store must keep.",
} as const;
