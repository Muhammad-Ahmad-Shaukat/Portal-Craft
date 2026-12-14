// Block and template text in this language (shape: CatalogText in app/lib/catalog.ts).
import type { CatalogText } from "../../lib/catalog";

export const es: Partial<CatalogText> = {
  categories: {
    Content: "Contenido",
    Orders: "Pedidos",
    "Customer engagement": "Fidelización de clientes",
  },
  blocks: {
    table: {"name": "Tabla", "description": "Filas y columnas, como una guía de tallas o una lista de precios. En el móvil se convierte en tarjetas", "fields": {"title": {"label": "Título"}, "table": {"label": "Tabla"}, "striped": {"label": "Sombrear filas alternas"}}, "defaults": {"title": "Guía de tallas", "table": {"columns": ["Talla", "Pecho (cm)", "Cintura (cm)"], "rows": [["S", "86–91", "71–76"], ["M", "96–101", "81–86"], ["L", "106–111", "91–96"]]}}},
    invoice_table: {"name": "Tabla de facturas", "description": "Todos los pedidos en una tabla con búsqueda y las columnas que elijas (número de OC, campos propios…)", "fields": {"title": {"label": "Título"}, "pageSize": {"label": "Pedidos por página"}, "search": {"label": "Mostrar un buscador"}}, "defaults": {"title": "Tus facturas"}},
    heading: {
      name: "Encabezado",
      description: "Un título grande para empezar una sección",
      fields: { text: { label: "Texto del encabezado" } },
      defaults: { text: "Una nueva sección" },
    },
    text: {
      name: "Texto",
      description: "Un párrafo de texto",
      fields: { text: { label: "Texto" } },
      defaults: { text: "Escribe aquí algo útil para tus clientes." },
    },
    image: {
      name: "Imagen",
      description: "Muestra una foto o un banner",
      fields: {
        url: {
          label: "Enlace de la imagen",
          help: "Consejo: sube la imagen en Contenido › Archivos en tu panel de control de Shopify y copia aquí su enlace.",
          placeholder: "https://cdn.shopify.com/...",
        },
        alt: { label: "Describe la imagen (para lectores de pantalla)" },
      },
    },
    button: {
      name: "Botón",
      description: "Un botón que abre un enlace",
      fields: {
        label: { label: "Texto del botón" },
        url: { label: "¿Adónde debe llevar?", placeholder: "https://" },
        style: {
          label: "Estilo",
          options: { primary: "Principal (relleno)", secondary: "Discreto (con borde)" },
        },
      },
      defaults: { label: "Comprar ahora" },
    },
    banner: {
      name: "Aviso",
      description: "Un recuadro de color para destacar un mensaje",
      fields: {
        title: { label: "Título" },
        text: { label: "Mensaje" },
        tone: {
          label: "Color",
          options: {
            info: "Azul: información",
            success: "Verde: buenas noticias",
            warning: "Amarillo: importante",
          },
        },
      },
      defaults: { title: "Envío gratis esta semana", text: "En todos los pedidos de más de 50 $." },
    },
    divider: {
      name: "Separador",
      description: "Una línea fina para separar secciones",
    },
    faq: {
      name: "Preguntas frecuentes",
      description: "Preguntas y respuestas que los clientes pueden desplegar",
      fields: {
        title: { label: "Título de la sección" },
        items: { label: "Preguntas" },
      },
      defaults: {
        title: "Preguntas frecuentes",
        items: [
          { q: "¿Cuánto tarda el envío?", a: "La mayoría de los pedidos llegan en 3–5 días hábiles." },
          { q: "¿Puedo devolver un artículo?", a: "Sí, en los 30 días siguientes a la entrega, siempre que no se haya usado." },
        ],
      },
    },
    contact: {
      name: "Datos de contacto",
      description: "Correo electrónico, teléfono y horario de atención",
      fields: {
        title: { label: "Título" },
        email: { label: "Correo electrónico" },
        phone: { label: "Teléfono" },
        hours: { label: "Horario de atención" },
      },
      defaults: { title: "Contáctanos", hours: "Lun–vie, 9:00–17:00" },
    },
    page_links: {
      name: "Accesos directos a páginas",
      description: "Botones que enlazan a tus otras páginas de cuenta",
      fields: { title: { label: "Título" } },
      defaults: { title: "Explora tu cuenta" },
    },
    order_tracking: {
      name: "Seguimiento de pedidos",
      description: "Pedidos recientes con estado de entrega y enlaces de seguimiento",
      fields: {
        title: { label: "Título" },
        count: { label: "Cuántos pedidos mostrar" },
      },
      defaults: { title: "Sigue tus pedidos" },
    },
    invoices: {
      name: "Facturas",
      description: "Los clientes pueden ver e imprimir una factura de cada pedido",
      fields: {
        title: { label: "Título" },
        count: { label: "Cuántos pedidos mostrar" },
      },
      defaults: { title: "Tus facturas" },
    },
    order_changes: {
      name: "Editar o cancelar pedido",
      description: "Los clientes pueden cancelar o cambiar la dirección poco después de comprar",
      fields: {
        title: { label: "Título" },
        intro: { label: "Explicación breve" },
      },
      defaults: {
        title: "¿Necesitas cambiar algo?",
        intro: "Puedes cancelar un pedido o cambiar la dirección de envío durante un breve tiempo después de realizarlo.",
      },
    },
    deals: {
      name: "Ofertas especiales",
      description: "Muestra los códigos de descuento que añadas en “Ofertas especiales”",
      fields: {
        title: { label: "Título" },
        empty: { label: "Mensaje de agradecimiento cuando no hay ofertas" },
      },
      defaults: {
        title: "Ofertas especiales solo para ti",
        empty: "Ahora mismo no hay ofertas especiales. Gracias por comprar con nosotros: ¡pronto llegarán nuevas ofertas!",
      },
    },
    wishlist: {
      name: "Lista de deseos",
      description: "Productos que el cliente guardó con el botón ♥",
      fields: {
        title: { label: "Título" },
        empty: { label: "Texto cuando la lista de deseos está vacía" },
      },
      defaults: { title: "Tu lista de deseos", empty: "Toca el ♥ en cualquier producto para guardarlo aquí." },
    },
    profile_fields: {"name": "Datos del perfil", "description": "Los clientes rellenan tus campos de perfil adicionales (cumpleaños, número de empresa…). Se guarda en el cliente en Shopify", "fields": {"title": {"label": "Título"}, "intro": {"label": "Explicación breve"}, "buttonLabel": {"label": "Texto del botón de guardar"}}, "defaults": {"title": "Tus datos", "intro": "Ayúdanos a conocerte mejor. Puedes cambiarlos cuando quieras.", "buttonLabel": "Guardar datos"}},
    request_form: {
      name: "Formulario de devolución / soporte",
      description: "Un formulario que envía una solicitud a tu bandeja de Solicitudes",
      fields: {
        title: { label: "Título" },
        intro: { label: "Explicación breve" },
        kinds: {
          label: "¿Qué pueden solicitar los clientes?",
          options: {
            all: "Devoluciones, cambios y ayuda general",
            returns: "Solo devoluciones y cambios",
            support: "Solo ayuda general",
          },
        },
      },
      defaults: {
        title: "Inicia una devolución o pide ayuda",
        intro: "Cuéntanos qué ha pasado y te responderemos en 1–2 días hábiles.",
      },
    },
  },
  templates: {
    "invoice-module": {"name": "Módulo de facturas", "description": "Una tabla de facturas con búsqueda, números de OC y tus propios campos, además de tu diseño de factura.", "title": "Facturas", "blocks": [{"text": "Encuentra cualquier pedido por su número o su número de OC y descarga su factura."}, null]},
    "order-tracking": {
      name: "Seguimiento de pedidos",
      description: "¿Dónde está mi pedido? Estado de entrega y enlaces de seguimiento de los pedidos recientes.",
      title: "Seguir pedidos",
      blocks: [
        { text: "Consulta dónde están tus pedidos recientes y sigue tus paquetes." },
        null,
        {
          title: "¿Tu paquete se retrasa?",
          text: "Si tu pedido no ha llegado en los 7 días siguientes al envío, contáctanos y lo solucionaremos.",
          tone: "info",
        },
      ],
    },
    invoices: {
      name: "Facturas",
      description: "Los clientes descargan o imprimen una factura en regla de cada pedido.",
      title: "Facturas",
      blocks: [{ text: "Descarga o imprime una factura de cualquiera de tus pedidos." }, null],
    },
    "help-center": {
      name: "Centro de ayuda",
      description: "Respuestas a preguntas frecuentes y tus datos de contacto.",
      title: "Centro de ayuda",
      blocks: [null, null, null],
    },
    "contact-us": {
      name: "Contáctanos",
      description: "Una página sencilla con tu correo, teléfono y horario de atención.",
      title: "Contáctanos",
      blocks: [
        { text: "Estamos aquí para ayudarte" },
        { text: "¿Tienes preguntas sobre un pedido o un producto? Escríbenos cuando quieras." },
        null,
      ],
    },
    "special-deals": {
      name: "Ofertas especiales para ti",
      description: "Muestra tus códigos de descuento a los clientes que han iniciado sesión, incluso solo a los VIP.",
      title: "Ofertas especiales para ti",
      blocks: [
        {
          title: "Solo para miembros",
          text: "Estas ofertas solo están disponibles para ti como cliente con sesión iniciada.",
          tone: "success",
        },
        null,
      ],
    },
    wishlist: {
      name: "Lista de deseos",
      description: "Productos que los clientes guardaron con el botón ♥ en tu tienda.",
      title: "Mi lista de deseos",
      blocks: [null],
    },
    "returns-support": {
      name: "Devoluciones y soporte",
      description: "Los clientes solicitan una devolución, un cambio o ayuda, y la solicitud llega a tu bandeja de Solicitudes.",
      title: "Devoluciones y soporte",
      blocks: [
        null,
        null,
        {
          title: "Política de devoluciones",
          items: [
            { q: "¿Cuánto tiempo tengo para devolver un artículo?", a: "30 días desde la entrega." },
            {
              q: "¿Quién paga el envío de la devolución?",
              a: "Las devoluciones son gratuitas para artículos defectuosos. En los demás casos, se aplica un pequeño cargo.",
            },
          ],
        },
      ],
    },
    "order-changes": {
      name: "Editar o cancelar pedido",
      description: "Permite que los clientes cancelen o corrijan su dirección minutos después de comprar.",
      title: "Cambiar un pedido",
      blocks: [null],
    },
  },
};
