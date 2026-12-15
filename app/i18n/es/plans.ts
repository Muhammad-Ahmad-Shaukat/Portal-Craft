// Pantalla de planes. Los nombres de los planes (Basic, Advance, Pro, Premium) se mantienen en inglés.
export const plans = {
  title: "Planes",
  subtitle:
    "Cambia o cancela cuando quieras. Los cargos aparecen en tu factura de Shopify.",
  monthly: "Mensual",
  yearly: "Anual: ahorra hasta un 18 %",
  yourPlan: "Tu plan",
  mostPopular: "El más popular",
  free: "Gratis",
  perYear: "/ año",
  perMonth: "/ mes",
  save: "Ahorra un {percent} %",
  trialBadge: "Prueba gratis de {days} días",
  freeForever: "Gratis para siempre",
  currentPlan: "Plan actual",
  startTrial: "Empezar prueba gratis de {days} días",
  upgradeTo: "Mejorar a {plan}",
  switchTo: "Cambiar a {plan}",
  goodToKnow: {
    title: "Información útil",
    approve:
      "• Al hacer clic en un plan se abre la página segura de planes de Shopify, donde apruebas el cargo. Allí puedes elegir la facturación mensual o anual.",
    downgrade:
      "• Si cambias a un plan inferior, no se elimina nada: las páginas y funciones adicionales se ocultan a los clientes hasta que vuelvas a mejorar tu plan.",
    devStores:
      "• Las tiendas de desarrollo pueden probar todos los planes gratis.",
  },
  defs: {
    free: {
      tagline: "Empieza con lo esencial",
      features: [
        "2 páginas de cuenta",
        "Plantillas de Seguimiento de pedidos, Facturas, Centro de ayuda y Contacto",
        "Bloques de texto, imagen, botón, preguntas frecuentes y pedidos",
        "Las páginas usan automáticamente los colores y las fuentes de tu tienda",
      ],
    },
    advanced: {
      tagline: "Todo lo que necesita una tienda en crecimiento",
      features: [
        "10 páginas de cuenta",
        "8 plantillas de página (todas menos el módulo de facturas)",
        "Página de ofertas especiales con tus códigos de descuento",
        "Lista de deseos, devoluciones y solicitudes de soporte",
        "Los clientes pueden cancelar o cambiar su dirección dentro de un plazo",
        "Bandeja de solicitudes en tu panel de control",
        "Campos de perfil del cliente (cumpleaños, n.º de empresa…) guardados en Shopify",
        "Los clientes pueden eliminar su cuenta desde su página de perfil",
      ],
    },
    pro: {
      tagline: "Experiencias personalizadas a gran escala",
      features: [
        "Páginas de cuenta ilimitadas",
        "Todo lo incluido en Advance",
        "Muestra ofertas solo a clientes con etiquetas (p. ej., VIP, Mayorista)",
        "Programa ofertas con fechas de inicio y finalización",
        "Quita la pequeña nota “Con la tecnología de AccountCraft”",
        "Soporte prioritario",
      ],
    },
    premium: {
      tagline: "Conecta tu tienda con tus otros sistemas",
      features: [
        "Todo lo incluido en Pro",
        "Las 9 plantillas de página, incluido el módulo de facturas",
        "Módulo de facturas: tabla de facturas con búsqueda, números de OC y tus propios campos",
        "Diseño de factura propio con HTML, CSS y Liquid",
        "Bloque de tabla para cualquier página",
        "Webhooks de pedidos: envía cada pedido nuevo a tu propio sistema",
        "API de pedidos: muestra pedidos de tu ERP, TPV u otros sistemas junto a los de Shopify",
        "Soporte prioritario",
      ],
    },
  },
};
