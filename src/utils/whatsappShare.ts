import type { BuildConfiguration, ComponentCategory } from '../types/pcBuilder';

export const SELLER_WHATSAPP_NUMBER = '584241734756';

const WHATSAPP_CATEGORY_ORDER: readonly ComponentCategory[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'cooler',
  'psu',
  'case',
];

const WHATSAPP_CATEGORY_LABEL: Record<ComponentCategory, string> = {
  cpu: 'Procesador',
  motherboard: 'Placa Madre',
  ram: 'Memoria RAM',
  gpu: 'Tarjeta Gráfica',
  storage: 'Almacenamiento',
  cooler: 'Refrigeración',
  psu: 'Fuente de Poder',
  case: 'Gabinete',
};

export function buildSellerWhatsAppMessage(params: {
  buildName: string;
  build: BuildConfiguration;
  grandTotalUsd: number;
  includeAssemblyService: boolean;
  shareUrl: string;
  aiScoreOutOf10?: number | null;
}): string {
  const {
    buildName,
    build,
    grandTotalUsd,
    includeAssemblyService,
    shareUrl,
    aiScoreOutOf10,
  } = params;

  const partsLines = WHATSAPP_CATEGORY_ORDER.map((category) => {
    const item = build[category];
    if (!item) return null;
    return `• ${WHATSAPP_CATEGORY_LABEL[category]}: ${item.name} ($${item.priceUSD})`;
  }).filter((line): line is string => Boolean(line));

  const formattedTotal = Number(grandTotalUsd.toFixed(2)).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

  const lines = [
    '¡Hola! Armé esta configuración en *RigBuilder 3D* y me gustaría cotizarla con un asesor:',
    '',
    `*Ensamble:* ${buildName}`,
    ...(typeof aiScoreOutOf10 === 'number'
      ? [`*Score Ángel de la Guarda:* ${aiScoreOutOf10}/10`]
      : []),
    ...(partsLines.length > 0 ? ['', '*Componentes:*', ...partsLines] : []),
    '',
    ...(includeAssemblyService
      ? ['• Servicio de ensamble y gestión térmica: +$10 USD']
      : []),
    `*Total estimado:* $${formattedTotal} USD`,
    '',
    `*Ver ficha técnica y resumen:* ${shareUrl}`,
  ];

  return lines.join('\n');
}

export function buildSellerWhatsAppUrl(params: {
  buildName: string;
  build: BuildConfiguration;
  grandTotalUsd: number;
  includeAssemblyService: boolean;
  shareUrl: string;
  aiScoreOutOf10?: number | null;
}): string {
  const message = buildSellerWhatsAppMessage(params);
  return `https://wa.me/${SELLER_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
