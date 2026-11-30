// "Guía de uso" dentro de la app (app/routes/app.help.tsx).
export const help = {
  title: "Guía de uso",
  subtitle: "Todo lo que necesitas para configurar AccountCraft, sin programar",
  contents: "Contenido",
  sections: {
    start: "Primeros pasos",
    pages: "Páginas y enlaces de menú",
    blocks: "Los bloques, explicados",
    deals: "Ofertas especiales",
    orders: "Editar o cancelar pedidos",
    wishlist: "Botón de lista de deseos",
    requests: "Solicitudes de clientes",
    plans: "Planes y facturación",
    faq: "Solución de problemas",
  },
  start: {
    title: "Primeros pasos",
    intro:
      "AccountCraft añade páginas extra a las cuentas de tus clientes, como facturas, seguimiento de pedidos u ofertas especiales. Configurarlo lleva más o menos un minuto:",
    createBold: "Crea una página",
    createRest: " en Páginas de cuenta › Añadir página. Elige una plantilla, cambia el texto y pulsa Guardar.",
    addBold: "Añade AccountCraft a las cuentas de clientes (solo una vez)",
    addRest1: ": haz clic en “Abrir el editor”. El editor de Shopify se abre directamente en AccountCraft. Haz clic en ",
    addAdd: "Agregar",
    addRest2: " y luego en ",
    addSave: "Guardar",
    addRest3: ".",
    doneBold: "Y ya está.",
    doneRest: " Tus páginas publicadas aparecen automáticamente en el menú de la cuenta del cliente, con sus nombres.",
    createButton: "Crear una página",
    pagesButton: "Ir a Páginas de cuenta",
  },
  pages: {
    title: "Las páginas y el menú",
    liveBold: "Las páginas publicadas se añaden al menú automáticamente",
    liveRest: ", con el nombre de la página. Si cambias el nombre de una página, el elemento del menú también cambia.",
    hideBold: "Oculta una página",
    hideRest:
      " con el botón “Ocultar”: se quita del menú hasta que vuelvas a publicarla. Al eliminar una página, también se quita del menú.",
    syncBold: "¿No se actualizó el menú?",
    syncRest: " Haz clic en “Sincronizar menú ahora” en la pantalla Páginas de cuenta.",
    linkBefore: "Internamente, cada página usa un ",
    linkBold: "enlace de menú",
    linkAfter:
      " (“AccountCraft page 1”, “2”…). Solo verás estos nombres en el editor de Shopify; nunca tendrás que configurarlos tú.",
  },
  blocks: {
    title: "Los bloques, explicados",
    intro: "Las páginas se crean con bloques. Haz clic en un bloque en el editor (o en la vista previa) para cambiarlo.",
  },
  deals: {
    title: "Ofertas especiales",
    steps: {
      discount: "Crea un código de descuento en la sección Descuentos de Shopify (si aún no lo tienes).",
      add: "En AccountCraft › Ofertas especiales, haz clic en “Añadir oferta”, elige el código y ponle un título atractivo.",
      block: "Añade un bloque “Ofertas especiales” a una página (o usa la plantilla “Ofertas especiales para ti”).",
    },
    note: "Con el plan Pro puedes mostrar una oferta solo a clientes con una etiqueta (como VIP) y fijar fechas de inicio y finalización. Los clientes pueden copiar el código o tocar el botón para aplicarlo.",
  },
  orders: {
    title: "Editar o cancelar pedidos",
    intro: "Deja que tus clientes corrijan errores por su cuenta durante un breve tiempo después de comprar. Menos correos de soporte para ti.",
    items: {
      limit: "Elige el plazo (de 5 minutos a 24 horas, o uno personalizado) en Configuración.",
      what: "Los clientes pueden cancelar el pedido y/o cambiar la dirección de envío (calle, ciudad, código postal, teléfono).",
      shipped: "Una vez enviado, el pedido no se puede cambiar, aunque siga dentro del plazo.",
      button:
        "En el propio pedido aparece un botón “Cambiar o cancelar”. Actívalo una sola vez añadiendo “AccountCraft: Change or cancel order” en el editor de pantalla de pago y cuentas.",
      log: "Todos los cambios aparecen al final de Solicitudes de clientes.",
    },
  },
  wishlist: {
    title: "Botón de lista de deseos",
    steps: {
      themes: "Ve a Tienda online › Temas › Personalizar.",
      block: "Abre una página de producto, haz clic en “Agregar bloque” y elige “Wishlist button” (en Aplicaciones).",
      page: "Añade una página con la plantilla Lista de deseos para que los clientes vean lo que han guardado.",
    },
    button: "Abrir temas",
  },
  requests: {
    title: "Solicitudes de clientes",
    body: "Cuando los clientes usan un bloque “Formulario de devolución / soporte”, su solicitud llega a Solicitudes de clientes. Cambia el estado a medida que la gestionas (Nueva › En curso › Resuelta) y usa “Responder por correo” para contestar. Los clientes ven el estado en su página.",
  },
  plans: {
    title: "Planes y facturación",
    paidPrice: "{price}/mes o {yearly}/año · {days} días de prueba gratis",
    free: "Gratis",
    pages: "{count} páginas",
    unlimitedPages: "Páginas ilimitadas",
    note: "El cobro se hace a través de tu factura de Shopify. Cambiar a un plan inferior nunca elimina nada: las páginas adicionales se ocultan hasta que vuelvas a mejorar tu plan.",
    compare: "Comparar planes",
  },
  faq: {
    title: "Solución de problemas",
    items: [
      {
        q: "Mi página no aparece en el menú de la cuenta del cliente",
        a: "Asegúrate de que la página esté publicada y haz clic en “Sincronizar menú ahora” en la pantalla Páginas de cuenta. Si sigue sin aparecer, haz clic en “Abrir el editor” y comprueba que AccountCraft esté añadido y guardado.",
      },
      {
        q: "Los clientes ven “Esta página no está disponible en este momento”",
        a: "La página está oculta o supera el límite de páginas de tu plan. Haz clic en “Publicar” en la página o mejora tu plan.",
      },
      {
        q: "Los clientes ven “Esta página aún no está configurada”",
        a: "Un elemento antiguo del menú apunta a una página que eliminaste. Haz clic en “Sincronizar menú ahora” y se quitará.",
      },
      {
        q: "Los pedidos, las facturas o las ofertas dicen “Inicia sesión”",
        a: "Los clientes deben iniciar sesión para ver sus pedidos, facturas, ofertas y lista de deseos. Para probarlo tú, inicia sesión en tu tienda como cliente (no desde la vista previa del editor) y vuelve a abrir la página. Si sigue ocurriendo, contacta con el soporte de AccountCraft e indícanos en qué página estabas.",
      },
      {
        q: "No aparecen los pedidos antiguos",
        a: "Shopify solo comparte con las apps los pedidos de los últimos 60 días, salvo que se haya aprobado un acceso adicional.",
      },
      {
        q: "¿Puedo cambiar los colores y las fuentes?",
        a: "Las páginas usan automáticamente la marca de tu tienda. Puedes cambiarla en Configuración › Pantalla de pago › Personalizar › Marca.",
      },
    ],
  },
  contact: {
    title: "¿Necesitas más ayuda?",
    body: "Escríbenos y te responderemos, normalmente en un día hábil.",
    button: "Escribir a soporte",
  },
};
