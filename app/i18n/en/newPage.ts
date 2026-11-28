// "Add a page" screen (app/routes/app.pages.new.tsx)
export const newPage = {
  title: "Add a page",
  subtitleSlot: "This page will use the menu link “{link}”. Pick a template to start — you can change everything later.",
  subtitle: "Pick a template to start. You can change every word and block afterwards.",
  back: "Account pages",
  limitBanner: {
    title: "You've used all the pages in your plan",
    body: "The {plan} plan includes {max} pages. Upgrade to add more, or delete a page you don't need.",
  },
  planBadge: "{plan} plan",
  includes: "Includes: {blocks}",
  upgradeToUse: "Upgrade to use",
  useTemplate: "Use this template",
  blank: {
    title: "Blank page",
    body: "Start from scratch and add your own blocks.",
    action: "Start blank",
  },
} as const;
