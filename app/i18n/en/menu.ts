// Customer account menu sync (app/routes/app.menu.tsx, app/lib/navigation.server.ts)
export const menu = {
  notFound: "We couldn't find your customer account menu. Check Content › Menus.",
  upToDate: "Your customer account menu is already up to date",
  /** {changes} is a list built from the keys below, e.g. "2 added, 1 renamed" */
  updated: "Customer account menu updated ({changes})",
  added: "{count} added",
  renamed: "{count} renamed",
  removed: "{count} removed",
  listSeparator: ", ",
  errors: {
    noPermission: "AccountCraft needs permission to edit your menus. Open the app again and approve the new permissions.",
    failed: "We couldn't update your customer account menu right now.",
  },
} as const;
