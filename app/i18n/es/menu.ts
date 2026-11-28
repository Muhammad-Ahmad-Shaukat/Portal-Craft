// Sincronización del menú de la cuenta del cliente
export const menu = {
  notFound: "No encontramos el menú de la cuenta del cliente. Revisa Contenido › Menús.",
  upToDate: "El menú de la cuenta del cliente ya está actualizado",
  /** {changes} es una lista creada con las claves de abajo, p. ej. "2 añadidos, 1 renombrado" */
  updated: "Menú de la cuenta del cliente actualizado ({changes})",
  added: "{count} añadido(s)",
  renamed: "{count} renombrado(s)",
  removed: "{count} eliminado(s)",
  listSeparator: ", ",
  errors: {
    noPermission: "AccountCraft necesita permiso para editar tus menús. Vuelve a abrir la app y aprueba los nuevos permisos.",
    failed: "No pudimos actualizar el menú de la cuenta del cliente en este momento.",
  },
};
