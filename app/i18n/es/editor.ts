// Editor de páginas (app/routes/app.pages.$id.tsx)
export const editor = {
  notFound: "Página no encontrada",
  untitled: "Página sin título",
  saveFailed: "No pudimos guardar tus cambios. Inténtalo de nuevo.",
  back: "Páginas de cuenta",
  badge: {
    overLimit: "Supera el límite del plan",
    live: "Publicada",
    hidden: "Oculta",
  },
  toast: {
    saved: "Página guardada",
    savedWithMenu: "Página guardada · {menu}",
    blockRemoved: "{block} eliminado",
    undo: "Deshacer",
  },
  block: "Bloque",
  menuLink: {
    label: "Enlace de menú",
    swap: "{link}: intercambiar con “{owner}”",
    current: "{link} (actual)",
    free: "{link}: libre",
    none: "Sin enlace de menú (los clientes no pueden abrir esta página)",
    noneHelp: "Los clientes no pueden abrir una página sin enlace de menú.",
  },
  leave: {
    title: "¿Salir sin guardar?",
    leave: "Salir y perder los cambios",
    stay: "Quedarme y seguir editando",
    body: "Tienes cambios en esta página que aún no se han guardado.",
  },
  created: {
    title: "¡Tu página está lista!",
    /** {save}, {addPages} y {addMenu} se muestran en negrita */
    body: "Haz clic en cualquier bloque de la página para cambiarlo y luego pulsa {save}. Para mostrarla a los clientes, usa {addPages} y {addMenu} a la derecha.",
    addPages: "Añadir a páginas de cuenta",
    addMenu: "Añadir al menú",
  },
  overLimit: {
    title: "Los clientes no pueden ver esta página",
    body: "Tu plan {plan} incluye {max} páginas y esta supera el límite. Puedes seguir editándola: volverá a aparecer cuando mejores tu plan o elimines otra página.",
  },
  lockedBlock: "Los clientes no verán este bloque con tu plan actual.",
  deals: {
    body: "Este bloque muestra las ofertas que añadas en Ofertas especiales.",
    action: "Gestionar ofertas",
  },
  orderChanges: {
    body: "Elige en Configuración cuánto tiempo tienen los clientes para hacer cambios.",
    action: "Abrir configuración",
  },
  settings: {
    title: "Configuración de la página",
    name: "Nombre de la página",
    nameHelp: "Se muestra como título de la página y como nombre del elemento del menú.",
    live: "Publicada: mostrar esta página en el menú de la cuenta del cliente",
  },
  tip: "Consejo: haz clic en cualquier bloque de la página para editarlo. Los clientes verán los colores y las fuentes de tu tienda.",
  addBlock: "Añadir un bloque",
};
