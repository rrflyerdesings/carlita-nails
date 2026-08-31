/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Service {
  id: string;
  nombre: string;
  precio: number;
  descripcion: string;
  categoria: string;
  icono: string;
  activo: boolean;
  visible?: boolean;
  icon?: {
    type: string;
    url: string;
    scale?: number;
    positionX?: number;
    positionY?: number;
    fitMode?: string;
  };
}

export interface Category {
  id: string;
  nombre: string;
  descripcion: string;
  badge: string;
  badgeIcon: string; // Lucide icon name
  tituloDetalle: string; // Heading shown on the design/details step
  tipo: 'lista' | 'relleno'; // 'relleno' renders the bespoke multi-step refill configurator
  preguntaRetiroPrevio: boolean; // Ask "do you need a removal first?" before showing designs
  activo: boolean;
}

export interface BusinessConfig {
  nombreNegocio: string;
  whatsapp: string;
  moneda: string;
  currencySymbol?: string;
  currencyCode?: string;
  currencyLocale?: string;
  horarios: string[];
  colores: {
    principal: string; // Color rosa/rose-gold
    acento: string;    // Dorado/oro
    fondo: string;     // Fondo suave
    texto: string;     // Texto oscuro legible
    cardBg: string;    // Fondo tarjetas
  };
  mensajes: {
    bienvenida: string;
    subtituloBienvenida: string;
    disclaimerPrecio: string;
    avisoImgenes: string;
  };
  servicios: Service[];
  categorias: Category[];
  retiroPrevio: {
    precio: number;
    pregunta: string;
    opcionSi: string;
    opcionNo: string;
  };
  rellenoOpciones: {
    tipos: { id: string; nombre: string; precio: number; descripcion: string }[];
    reparacion: { id: string; nombre: string; precio: number }[];
    cambioDiseno: { id: string; nombre: string; precio: number; descripcion: string }[];
  };
  socialLinks: {
    tiktok: string;
    instagram: string;
    hideSocial?: boolean;
    hideGallery?: boolean;
  };
}

export const CONFIG: BusinessConfig = {
  nombreNegocio: "Carlita Nails",
  whatsapp: "59178548482",
  moneda: "Bs.",
  currencySymbol: "Bs.",
  currencyCode: "BOB",
  currencyLocale: "es-BO",
  // Slots spaced 2.5 hours apart so Carlita has enough time between appointments.
  horarios: [
    "8:00 AM",
    "10:30 AM",
    "1:00 PM",
    "3:30 PM",
    "6:00 PM"
  ],
  colores: {
    principal: "#D48C8C", // Rosa elegante / Rose gold
    acento: "#C5A059",    // Dorado refinado
    fondo: "#FFF6F6",     // Rosa pastel sumamente suave
    texto: "#3E2A2A",     // Marrón/charcoal muy suave pero legible
    cardBg: "#FFFFFF"     // Tarjeta blanca pura
  },
  mensajes: {
    bienvenida: "Bienvenida a Carlita Nails",
    subtituloBienvenida: "Obtén un precio estimado y solicita tu cita en menos de un minuto.",
    disclaimerPrecio: "El precio mostrado es únicamente un estimado. El precio final dependerá de la complejidad del diseño. Carlita confirmará la disponibilidad de la fecha y hora solicitadas mediante WhatsApp.",
    avisoImgenes: "Cuando se abra WhatsApp podrás enviar las imágenes de referencia directamente a Carlita."
  },
  servicios: [
    // NUEVO SET
    {
      id: "set_naturales",
      nombre: "Naturales",
      precio: 550,
      descripcion: "Acabado elegante y natural.",
      categoria: "nuevo_set",
      icono: "💅",
      activo: true
    },
    {
      id: "set_baby_boomer",
      nombre: "Baby Boomer",
      precio: 650,
      descripcion: "Elegante difuminado de blanco a rosa.",
      categoria: "nuevo_set",
      icono: "🌸",
      activo: true
    },
    {
      id: "set_full_cover",
      nombre: "Full Cover",
      precio: 700,
      descripcion: "Cobertura completa de color uniforme.",
      categoria: "nuevo_set",
      icono: "✨",
      activo: true
    },
    {
      id: "set_milky",
      nombre: "Acrílicas Milky",
      precio: 680,
      descripcion: "Efecto lechoso suave y sofisticado.",
      categoria: "nuevo_set",
      icono: "🤍",
      activo: true
    },
    {
      id: "set_french_perfecto",
      nombre: "French Perfecto Acrílico",
      precio: 900,
      descripcion: "Línea de sonrisa perfecta y clásica.",
      categoria: "nuevo_set",
      icono: "🎀",
      activo: true
    },
    {
      id: "set_esmaltado",
      nombre: "Acrílicas + Esmaltado",
      precio: 750,
      descripcion: "Uñas acrílicas con el esmalte de tu elección.",
      categoria: "nuevo_set",
      icono: "🎨",
      activo: true
    },
    {
      id: "set_encapsuladas",
      nombre: "Encapsuladas",
      precio: 750,
      descripcion: "Diseños encapsulados bajo el acrílico.",
      categoria: "nuevo_set",
      icono: "💎",
      activo: true
    },
    {
      id: "set_french_esmalte",
      nombre: "Acrílicas + French Esmalte",
      precio: 650,
      descripcion: "Base acrílica con punta francesa clásica.",
      categoria: "nuevo_set",
      icono: "🌟",
      activo: true
    },

    // RETIRO
    {
      id: "ret_acrilico",
      nombre: "Retiro Acrílico",
      precio: 180,
      descripcion: "Remoción segura de material acrílico.",
      categoria: "retiro",
      icono: "🧹",
      activo: true
    },
    {
      id: "ret_gel",
      nombre: "Retiro Gel Semipermanente",
      precio: 100,
      descripcion: "Remoción suave de esmalte en gel.",
      categoria: "retiro",
      icono: "✨",
      activo: true
    },
    {
      id: "ret_calcio_rubber",
      nombre: "Retiro Gel Calcio / Rubber",
      precio: 180,
      descripcion: "Remoción cuidadosa de gel nivelador o calcio.",
      categoria: "retiro",
      icono: "🛡️",
      activo: true
    }
  ],
  categorias: [
    {
      id: "nuevo_set",
      nombre: "Nuevo Set",
      descripcion: "Diseña unas uñas completamente nuevas.",
      badge: "Más solicitado",
      badgeIcon: "Star",
      tituloDetalle: "Selecciona tu diseño",
      tipo: "lista",
      preguntaRetiroPrevio: true,
      activo: true
    },
    {
      id: "relleno",
      nombre: "Relleno",
      descripcion: "Dale mantenimiento a tus uñas actuales.",
      badge: "Recomendado",
      badgeIcon: "Award",
      tituloDetalle: "Personaliza tu Relleno",
      tipo: "relleno",
      preguntaRetiroPrevio: false,
      activo: true
    },
    {
      id: "retiro",
      nombre: "Retiro",
      descripcion: "Retira tus uñas de forma segura.",
      badge: "Servicio popular",
      badgeIcon: "Flame",
      tituloDetalle: "Selecciona tipo de retiro",
      tipo: "lista",
      preguntaRetiroPrevio: false,
      activo: true
    }
  ],
  retiroPrevio: {
    precio: 30,
    pregunta: "¿Tienes las uñas totalmente naturales o necesitas que te haga un retiro antes?",
    opcionSi: "Necesito retiro",
    opcionNo: "Tengo uñas naturales"
  },
  rellenoOpciones: {
    tipos: [
      {
        id: "relleno_basico",
        nombre: "Relleno Acrílico Básico",
        precio: 350,
        descripcion: "Relleno estándar para tus uñas acrílicas."
      },
      {
        id: "relleno_diseno",
        nombre: "Relleno Acrílico con Diseño",
        precio: 450,
        descripcion: "Relleno incluyendo cambio o mantenimiento de diseño."
      }
    ],
    reparacion: [
      { id: "rep_ninguna", nombre: "Ninguna", precio: 0 },
      { id: "rep_1", nombre: "1 uña", precio: 50 },
      { id: "rep_2", nombre: "2 uñas", precio: 100 },
      { id: "rep_3", nombre: "3 uñas", precio: 150 },
      { id: "rep_mas", nombre: "Más (4+ uñas)", precio: 200 }
    ],
    cambioDiseno: [
      { id: "cambio_no", nombre: "No cambiar diseño", precio: 0, descripcion: "Mantener el estilo actual." },
      { id: "cambio_si", nombre: "Sí, cambiar diseño (+Bs.150)", precio: 150, descripcion: "Cambio completo de esmaltado y diseño." }
    ]
  },
  socialLinks: {
    tiktok: "",
    instagram: ""
  }
};
