// Customer account menu sync (app/routes/app.menu.tsx, app/lib/navigation.server.ts)
export const menu = {
  notFound: "Nous n'avons pas trouvé le menu de vos comptes clients. Vérifiez dans Contenu › Menus.",
  upToDate: "Le menu de vos comptes clients est déjà à jour",
  /** {changes} is a list built from the keys below, e.g. "2 added, 1 renamed" */
  updated: "Menu des comptes clients mis à jour ({changes})",
  added: "{count} ajouté(s)",
  renamed: "{count} renommé(s)",
  removed: "{count} supprimé(s)",
  listSeparator: ", ",
  errors: {
    noPermission: "AccountCraft a besoin de l'autorisation de modifier vos menus. Rouvrez l'application et approuvez les nouvelles autorisations.",
    failed: "Nous n'avons pas pu mettre à jour le menu de vos comptes clients pour le moment.",
  },
};
