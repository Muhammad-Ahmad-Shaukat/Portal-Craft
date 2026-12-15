// Pantalla de solicitudes de clientes (app/routes/app.requests.tsx)
export const requests = {
  title: "Solicitudes de clientes",
  subtitle: "Devoluciones, cambios y preguntas enviadas desde las páginas de cuenta de tus clientes",
  deletionBanner: "Solicitudes de eliminación de cuenta pendientes: {count}",
  deletionReview: "Revisar",
  status: {
    open: "Nueva",
    in_progress: "En curso",
    resolved: "Resuelta",
    all: "Todas",
  },
  statusLabel: "Estado",
  markedAs: "Marcada como {status}",
  kind: {
    return: "Devolución",
    exchange: "Cambio",
    support: "Ayuda",
  },
  /** Asunto del correo de respuesta que el comerciante envía al cliente */
  emailSubject: {
    return: "Re: tu solicitud de devolución",
    exchange: "Re: tu solicitud de cambio",
    support: "Re: tu solicitud de ayuda",
    other: "Re: tu solicitud",
  },
  empty: {
    heading: "No hay nada aquí",
    caughtUp: "¡Lo tienes todo al día! Las nuevas solicitudes de la página Devoluciones y soporte aparecerán aquí.",
    noneInList: "No hay solicitudes en esta lista.",
  },
  customer: "Cliente",
  order: "· Pedido {name}",
  replyByEmail: "Responder por correo",
  changes: {
    title: "Cambios recientes hechos por los propios clientes",
    cancelled: "❌ Cancelado:",
    addressChanged: "📍 Dirección cambiada en",
    order: "un pedido",
  },
};
