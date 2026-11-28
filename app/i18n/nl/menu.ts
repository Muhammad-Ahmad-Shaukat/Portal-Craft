// Customer account menu sync (app/routes/app.menu.tsx, app/lib/navigation.server.ts)
export const menu = {
  notFound: "We konden je klantaccountmenu niet vinden. Controleer Content › Menu's.",
  upToDate: "Je klantaccountmenu is al up-to-date",
  /** {changes} is a list built from the keys below, e.g. "2 added, 1 renamed" */
  updated: "Klantaccountmenu bijgewerkt ({changes})",
  added: "{count} toegevoegd",
  renamed: "{count} hernoemd",
  removed: "{count} verwijderd",
  listSeparator: ", ",
  errors: {
    noPermission: "AccountCraft heeft toestemming nodig om je menu's te bewerken. Open de app opnieuw en keur de nieuwe machtigingen goed.",
    failed: "We konden je klantaccountmenu nu niet bijwerken.",
  },
};
