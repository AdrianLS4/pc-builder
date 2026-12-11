import { WizardMediaAssets } from './wizardTypes';

/**
 * ============================================================================
 * ENCHUFE CENTRAL DE ASSETS MULTIMEDIA DEL WIZARD
 * ============================================================================
 * 1. Iconos animados (Flaticon):
 *    - Descarga desde https://www.flaticon.es/resultados?word=+&type=animated-icon
 *    - Recomendado: formato WebM/MP4 transparente (kind: 'animated-video')
 *      o GIF animado (kind: 'image').
 * 2. Imágenes de Tareas / Gabinetes / Marcas:
 *    - Reemplaza las rutas '/assets/wizard/...' cuando generes las piezas con Banana.
 *    - Mientras no existan los archivos en /public, el componente muestra un
 *      fallback visual limpio automáticamente sin romper el layout.
 * ============================================================================
 */
export const WIZARD_MEDIA_ASSETS: WizardMediaAssets = {
  // PASO 1: Iconos animados de Flaticon para Uso Principal
  primaryUsageIcons: {
    gaming: {
      src: '/assets/wizard/icons/flaticon-gamepad.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-gamepad.gif',
      alt: 'Icono animado de Gaming y Entretenimiento',
    },
    work: {
      src: '/assets/wizard/icons/flaticon-briefcase.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-briefcase.gif',
      alt: 'Icono animado de Oficina y Multitarea',
    },
    content_creation: {
      src: '/assets/wizard/icons/flaticon-palette-3d.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-palette-3d.gif',
      alt: 'Icono animado de Edición de Video y Diseño 3D',
    },
    coding_ai: {
      src: '/assets/wizard/icons/flaticon-ai-chip.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-ai-chip.gif',
      alt: 'Icono animado de Programación e Inteligencia Artificial',
    },
  },

  // PASO 3: Imágenes de Tareas Específicas (Enchufe listo para imágenes Banana)
  workloadImages: {
    '1080p_competitive': {
      src: '/assets/wizard/workloads/esports-1080p.webp',
      kind: 'image',
      alt: 'Setup competitivo eSports 1080p +144Hz',
    },
    '1440p_ultra': {
      src: '/assets/wizard/workloads/aaa-1440p-4k.webp',
      kind: 'image',
      alt: 'Gráficos cinematográficos AAA en 1440p y 4K Ultra',
    },
    streaming: {
      src: '/assets/wizard/workloads/streaming-obs.webp',
      kind: 'image',
      alt: 'Estación de streaming y transmisión OBS en vivo',
    },
    video_4k: {
      src: '/assets/wizard/workloads/video-render-3d.webp',
      kind: 'image',
      alt: 'Edición de video 4K y renderizado 3D',
    },
    dev_docker: {
      src: '/assets/wizard/workloads/coding-docker-ai.webp',
      kind: 'image',
      alt: 'Entorno de desarrollo, contenedores Docker y máquinas virtuales',
    },
    office_light: {
      src: '/assets/wizard/workloads/office-productivity.webp',
      kind: 'image',
      alt: 'Productividad de oficina y navegación rápida',
    },
  },

  // PASO 4: Imágenes de Gabinetes (Fondo con degradado al seleccionar)
  caseSizeBackgrounds: {
    compact: {
      src: '/assets/wizard/cases/case-compact-matx.webp',
      kind: 'image',
      alt: 'Gabinete compacto Micro-ATX sobre escritorio',
    },
    standard: {
      src: '/assets/wizard/cases/case-standard-atx.webp',
      kind: 'image',
      alt: 'Gabinete estándar ATX Mid-Tower',
    },
    full_tower: {
      src: '/assets/wizard/cases/case-full-tower.webp',
      kind: 'image',
      alt: 'Gabinete Torre Amplia de exhibición con refrigeración líquida',
    },
  },

  // PASO 5: Imágenes / Logos de Marca de Procesador
  cpuBrandLogos: {
    any: {
      src: '/assets/wizard/brands/cpu-vs-balanced.webp',
      kind: 'image',
      alt: 'Comparativa equilibrada AMD Ryzen e Intel Core',
    },
    amd: {
      src: '/assets/wizard/brands/amd-ryzen-logo.webp',
      kind: 'image',
      alt: 'Procesadores AMD Ryzen',
    },
    intel: {
      src: '/assets/wizard/brands/intel-core-logo.webp',
      kind: 'image',
      alt: 'Procesadores Intel Core',
    },
  },

  // PASO 6: Iconos animados de Flaticon para Entrega
  deliveryIcons: {
    assembled: {
      src: '/assets/wizard/icons/flaticon-pc-assembled.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-pc-assembled.gif',
      alt: 'Icono animado de PC armada y testeada',
    },
    diyBoxed: {
      src: '/assets/wizard/icons/flaticon-box-parts.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-box-parts.gif',
      alt: 'Icono animado de componentes sellados en caja',
    },
  },

  // RESULTADOS: Iconos animados de Flaticon por categoría de propuesta
  tierIcons: {
    budget: {
      src: '/assets/wizard/icons/flaticon-shield-save.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-shield-save.gif',
      alt: 'Icono animado Protege tu bolsillo',
    },
    balanced: {
      src: '/assets/wizard/icons/flaticon-balance-pro.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-balance-pro.gif',
      alt: 'Icono animado Alto Rendimiento',
    },
    formula1: {
      src: '/assets/wizard/icons/flaticon-rocket-power.webm',
      kind: 'animated-video',
      fallbackSrc: '/assets/wizard/icons/flaticon-rocket-power.gif',
      alt: 'Icono animado Fórmula 1 Máxima Potencia',
    },
  },
};