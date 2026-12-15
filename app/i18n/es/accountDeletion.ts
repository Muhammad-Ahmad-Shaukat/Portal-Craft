// Pantalla Eliminación de cuenta (app/routes/app.account-deletion.tsx)
export const accountDeletion = {
  title: "Eliminación de cuenta",
  subtitle:
    "Permite que los clientes eliminen su cuenta desde su página de perfil.",
  lockedTitle: "Disponible en el plan Advance",
  lockedBody:
    "Mejora tu plan para que los clientes puedan eliminar su cuenta por sí mismos. Primero puedes echar un vistazo a esta pantalla.",
  seePlans: "Ver planes",
  scopeTitle: "Un paso más: aprueba el nuevo permiso",
  scopeBody:
    "Para eliminar datos de clientes, Shopify necesita tu aprobación para un nuevo permiso. Abre AccountCraft desde tu lista de apps y aprueba la actualización cuando Shopify te lo pida. Mientras tanto puedes recibir solicitudes, pero no aprobarlas.",
  settingsTitle: "Ajustes",
  enabled: "Mostrar «Eliminar cuenta» en la página de perfil",
  enabledHelp:
    "Los clientes lo ven cuando añades el bloque a la página de perfil (consulta los pasos de la derecha).",
  mode: "Cuando un cliente pide eliminar su cuenta",
  modes: {
    review: "Reviso cada solicitud primero (recomendado)",
    automatic: "Eliminarla automáticamente",
    reviewHelp:
      "Las solicitudes esperan abajo hasta que las apruebes o rechaces. Útil si antes tienes que revisar saldo a favor, suscripciones o pedidos abiertos.",
    automaticHelp:
      "Shopify empieza a eliminar la cuenta en cuanto el cliente confirma. Aún puedes detenerlo abajo durante un breve tiempo.",
  },
  blockOpenOrders: "Esperar a que lleguen los pedidos abiertos",
  blockOpenOrdersHelp:
    "Los clientes no pueden solicitarlo mientras uno de sus pedidos recientes no esté preparado, para que aún puedas contactarles sobre él.",
  hideB2b: "Ocultarlo a los clientes B2B",
  hideB2bHelp: "Los clientes que pertenecen a una empresa no ven «Eliminar cuenta» en su página de perfil. Normalmente eres tú quien gestiona sus cuentas.",
  reviewB2b: "Revisar siempre a los clientes B2B",
  reviewB2bHelp:
    "Los clientes que pertenecen a una empresa esperan tu aprobación, incluso con la eliminación automática.",
  message: "Nota adicional para los clientes (opcional)",
  messageHelp:
    "Se muestra encima del botón, por ejemplo qué pasa con el saldo a favor o los puntos de fidelidad.",
  messagePlaceholder: "Perderás el saldo a favor que tengas en tu cuenta.",
  save: "Guardar",
  discard: "Descartar",
  waitingTitle: "Pendientes de tu decisión",
  noneWaiting: "No hay solicitudes pendientes. Las nuevas aparecerán aquí.",
  recentTitle: "Gestionadas recientemente",
  customer: "Cliente",
  reason: "Motivo: {reason}",
  b2bNote: "Cliente B2B, así que espera tu revisión.",
  failedNote: "Shopify no aceptó la eliminación: {message}",
  approve: "Aprobar y eliminar",
  retry: "Reintentar",
  decline: "Rechazar",
  cancel: "Detener la eliminación",
  keep: "Mantener la cuenta",
  confirmTitle: "¿Eliminar la cuenta de {name}?",
  confirmBody:
    "Shopify borrará los datos personales de este cliente. Según la documentación de Shopify, empieza unos días después de la solicitud y hasta entonces puedes detenerlo aquí. Una vez hecho, no se puede deshacer. Shopify puede conservar los pedidos que tu tienda necesita, sin los datos personales del cliente.",
  confirmAction: "Eliminar cuenta",
  status: {
    pending: "Pendiente",
    failed: "No eliminada",
    erasing: "Eliminándose",
    declined: "Rechazada",
    cancelled: "Detenida",
  },
  done: {
    save: "Ajustes guardados",
    approve: "Enviada a Shopify para eliminarla",
    decline: "Solicitud rechazada",
    cancel: "Eliminación detenida",
  },
  errors: {
    locked: "Esto requiere el plan Advance.",
    not_found: "Esta solicitud ya se gestionó. Actualiza la página.",
    unknown: "Algo salió mal. Inténtalo de nuevo.",
    shopify: "Shopify respondió: {message}",
  },
  setupTitle: "Añádelo a la página de perfil",
  setup1: "Actívalo arriba y haz clic en Guardar.",
  setup2:
    "Haz clic en «Abrir el editor». Se abre en el bloque AccountCraft: Delete account.",
  setup3:
    "Añade el bloque al final de la página de perfil (aparece ahí por defecto) y haz clic en Guardar en el editor.",
  openEditor: "Abrir el editor",
  howTitle: "Cómo funciona",
  how1: "Los clientes abren su página de perfil, hacen clic en Eliminar cuenta y confirman en una pequeña ventana. Si quieren, pueden indicar por qué se van.",
  how2: "AccountCraft pide a Shopify que borre los datos del cliente. Shopify se encarga de la eliminación y AccountCraft borra su propia copia (lista de deseos, solicitudes) cuando Shopify lo confirma.",
  how3: "Ayuda a cumplir leyes de privacidad como el RGPD, pero no es asesoramiento legal. Comprueba qué debe conservar tu tienda.",
};
