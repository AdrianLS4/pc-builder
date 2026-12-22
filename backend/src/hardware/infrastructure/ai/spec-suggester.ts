import { z } from 'zod';

export interface DetailedSpecEntry {
  label: string;
  value: string;
}

export interface SuggestSpecsRequest {
  name: string;
  brand: string;
  itemKind: 'COMPONENT' | 'PERIPHERAL';
  category: string;
  peripheralCategory?: string | undefined;
  existingSpecs?: Record<string, unknown> | undefined;
}

export interface SuggestSpecsResult {
  highlights: string[];
  detailedSpecs: DetailedSpecEntry[];
  technicalFields: Record<string, unknown>;
}

export const SuggestSpecsRequestSchema = z.object({
  name: z.string().trim().min(2, 'Ingresá el nombre del producto').max(200),
  brand: z.string().trim().max(100).optional().default(''),
  itemKind: z.enum(['COMPONENT', 'PERIPHERAL']),
  category: z.string().trim().min(2).max(40),
  peripheralCategory: z.string().trim().max(40).optional(),
  existingSpecs: z.record(z.string(), z.unknown()).optional(),
});

const PERIPHERAL_CHECKLISTS: Record<string, readonly string[]> = {
  MONITOR: [
    'Tamaño de pantalla',
    'Resolución',
    'Tipo de panel',
    'Frecuencia de actualización',
    'Tiempo de respuesta',
    'Relación de aspecto',
    'Brillo',
    'Puertos de video',
    'Montaje VESA',
    'Ajuste ergonómico',
    'Tecnología de sincronización',
    'Altavoces integrados',
    'Color',
  ],
  KEYBOARD: [
    'Formato / Tamaño',
    'Distribución de idioma',
    'Tipo de switches',
    'Hot-Swap',
    'Conectividad',
    'Iluminación',
    'Material de teclas',
    'Anti-Ghosting',
    'Compatibilidad',
    'Color',
  ],
  MOUSE: [
    'Tipo de sensor',
    'DPI máximo',
    'Conectividad',
    'Peso aproximado',
    'Botones programables',
    'Tasa de sondeo (Polling Rate)',
    'Batería / Autonomía',
    'Iluminación',
    'Orientación',
    'Color',
  ],
  HEADSET: [
    'Tipo de conexión',
    'Tamaño de drivers',
    'Micrófono',
    'Cancelación de ruido',
    'Sonido envolvente',
    'Autonomía de batería',
    'Compatibilidad',
    'Peso',
    'Color',
  ],
  MOUSEPAD: [
    'Dimensiones',
    'Grosor',
    'Tipo de superficie',
    'Base antideslizante',
    'Bordes cosidos',
    'Resistencia a líquidos',
    'Color',
  ],
  WEBCAM: [
    'Resolución de video',
    'Cuadros por segundo (FPS)',
    'Enfoque',
    'Campo de visión',
    'Micrófono integrado',
    'Conexión',
    'Cubierta de privacidad',
    'Compatibilidad',
  ],
  MICROPHONE: [
    'Tipo de cápsula',
    'Patrón polar',
    'Conexión',
    'Frecuencia de muestreo',
    'Botón de silencio',
    'Monitoreo sin latencia',
    'Soporte incluido',
    'Compatibilidad',
  ],
  SPEAKERS: [
    'Configuración de canales',
    'Potencia total (RMS)',
    'Conectividad',
    'Entradas de audio',
    'Control de volumen',
    'Respuesta de frecuencia',
    'Dimensiones',
    'Color',
  ],
  ACCESSORY: [
    'Tipo de accesorio',
    'Material',
    'Conectividad / Interfaz',
    'Compatibilidad',
    'Dimensiones',
    'Color',
    'Contenido de la caja',
  ],
};

const COMPONENT_CHECKLISTS: Record<string, readonly string[]> = {
  CPU: [
    'Socket',
    'Núcleos / Hilos',
    'Frecuencia base / turbo',
    'Caché L3',
    'Consumo TDP',
    'Gráficos integrados',
    'Memoria compatible',
    'Incluye disipador',
  ],
  MOTHERBOARD: [
    'Socket',
    'Chipset',
    'Formato',
    'Tipo de memoria RAM',
    'Ranuras RAM / Máximo',
    'Puertos M.2 / SATA',
    'Conectividad de red',
    'Audio integrado',
  ],
  RAM: [
    'Tipo de memoria',
    'Capacidad total',
    'Configuración',
    'Velocidad',
    'Latencia CAS',
    'Perfil XMP / EXPO',
    'Disipador / Iluminación',
  ],
  GPU: [
    'Memoria de video (VRAM)',
    'Tipo de memoria',
    'Interfaz PCIe',
    'Consumo TDP',
    'Fuente recomendada',
    'Salidas de video',
    'Largo físico',
    'Refrigeración',
  ],
  STORAGE: [
    'Capacidad',
    'Formato',
    'Interfaz',
    'Lectura secuencial',
    'Escritura secuencial',
    'Tipo de memoria NAND',
  ],
  PSU: [
    'Potencia',
    'Certificación de eficiencia',
    'Cableado modular',
    'Formato',
    'Protecciones eléctricas',
    'Ventilador',
  ],
  CASE: [
    'Formato de gabinete',
    'Placas compatibles',
    'Largo máximo de gráfica',
    'Alto máximo de disipador',
    'Ventiladores incluidos',
    'Panel lateral',
    'Puertos frontales',
  ],
  COOLER: [
    'Tipo de refrigeración',
    'Sockets compatibles',
    'Altura / Tamaño de radiador',
    'Capacidad térmica (TDP)',
    'Ventiladores',
    'Nivel de ruido',
  ],
};

export function buildSpecSuggesterSystemPrompt(req: SuggestSpecsRequest): string {
  const checklist =
    req.itemKind === 'PERIPHERAL'
      ? PERIPHERAL_CHECKLISTS[(req.peripheralCategory ?? 'ACCESSORY').toUpperCase()] ??
        PERIPHERAL_CHECKLISTS.ACCESSORY!
      : COMPONENT_CHECKLISTS[req.category.toUpperCase()] ?? [];

  const technicalFieldsGuide =
    req.itemKind === 'COMPONENT'
      ? `
MODO AUDITORÍA PARA COMPONENTES PC (OBLIGATORIO):
1. Revisá "camposActuales" del usuario:
   - Completá TODOS los campos faltantes de la categoría ${req.category.toUpperCase()} en "technicalFields".
   - Si algún campo actual tiene un ERROR evidente para este modelo (por ejemplo socket incorrecto, RAM incorrecta, TDP/VRAM/potencia equivocada), CORREGILO en "technicalFields".
   - Claves válidas por categoría:
     - CPU: socket ("AM4"|"AM5"|"LGA1151"|"LGA1200"|"LGA1700"|"LGA1851"), tdpWatts (número), supportedRam (array de "DDR4"|"DDR5"), includesCooler (boolean), hasIntegratedGraphics (boolean)
     - MOTHERBOARD: socket, formFactor ("ATX"|"Micro-ATX"|"Mini-ITX"|"E-ATX"), ramStandard ("DDR4"|"DDR5"), ramSlots (número), maxRamGb (número), m2Slots (número), sataPorts (número)
     - RAM: standard ("DDR4"|"DDR5"), modulesCount (número), capacityPerModuleGb (número), speedMhz (número)
     - GPU: vramGb (número), tdpWatts (número), lengthMm (número), recommendedPsuWatts (número)
     - STORAGE: interfaceType ("NVMe_PCIe_4"|"NVMe_PCIe_5"|"SATA_3"), capacityGb (número)
     - PSU: wattage (número), efficiencyRating ("80+ White"|"80+ Bronze"|"80+ Gold"|"80+ Platinum"|"80+ Titanium"), modular (boolean)
     - CASE: supportedFormFactors (array de "ATX"|"Micro-ATX"|"Mini-ITX"|"E-ATX"), maxGpuLengthMm (número), maxCoolerHeightMm (número)
     - COOLER: supportedSockets (array de sockets), heightMm (número), maxTdpCapacityWatts (número), isLiquidAio (boolean)
2. En "detailedSpecs" NO dupliques lo que ya está en los campos técnicos principales (como Socket, TDP, VRAM, Potencia). Agregá SOLO datos complementarios útiles que NO tengan campo propio (ej. Núcleos/Hilos, Frecuencia base/turbo, Caché L3, Chipset, Arquitectura, Salidas de video, Velocidad de lectura/escritura).`
      : `Dejá "technicalFields": {} vacío porque es un periférico.`;

  return `Sos un especialista en fichas técnicas de tecnología estilo Mercado Libre para una tienda de hardware y periféricos.
Tu trabajo es generar una ficha técnica clara, precisa y útil en español para que el vendedor la revise antes de publicar.

REGLAS ESTRICTAS (OBLIGATORIAS):
1. CERO INVENTOS: Si no estás seguro de un dato exacto del modelo, OMITÍ esa fila. Nunca inventes números ni pongas "N/A".
2. LENGUAJE SIMPLE Y CLARO: Etiquetas cortas y valores concretos con sus unidades (ej. "27 pulgadas", "165 Hz", "1 ms", "USB-C / Bluetooth", "Negro").
3. ESTRUCTURA DE FICHA TÉCNICA: Priorizá las características relevantes de esta categoría:
${checklist.map((item) => `   - ${item}`).join('\n')}
4. DESTACADOS ("highlights"): Devolvé entre 4 y 6 puntos breves y directos que resuman por qué conviene este producto al comprador.
5. ${technicalFieldsGuide}

Devolvé ÚNICAMENTE un JSON válido con esta forma exacta (sin markdown ni texto extra):
{
  "highlights": ["Punto 1", "Punto 2", "Punto 3", "Punto 4"],
  "detailedSpecs": [
    { "label": "Nombre de la característica", "value": "Valor concreto" }
  ],
  "technicalFields": {}
}`;
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
}

export function parseSpecSuggestionResponse(rawText: string): SuggestSpecsResult {
  const cleaned = stripJsonCodeFences(rawText);
  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  const rawHighlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
  const highlights = rawHighlights
    .filter((item): item is string => typeof item === 'string')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter((line) => line.length >= 3)
    .slice(0, 6);

  const rawSpecs = Array.isArray(parsed.detailedSpecs) ? parsed.detailedSpecs : [];
  const seenLabels = new Set<string>();
  const detailedSpecs: DetailedSpecEntry[] = [];

  for (const entry of rawSpecs) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const label = typeof rec.label === 'string' ? rec.label.trim() : '';
    const value =
      typeof rec.value === 'string' || typeof rec.value === 'number'
        ? String(rec.value).trim()
        : '';
    if (!label || !value) continue;
    if (/^(n\/a|desconocido|no especificado|no aplica|-)$/i.test(value)) continue;
    const key = label.toLowerCase();
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    detailedSpecs.push({
      label: label.slice(0, 60),
      value: value.slice(0, 140),
    });
    if (detailedSpecs.length >= 18) break;
  }

  const technicalFields =
    parsed.technicalFields &&
    typeof parsed.technicalFields === 'object' &&
    !Array.isArray(parsed.technicalFields)
      ? (parsed.technicalFields as Record<string, unknown>)
      : {};

  return { highlights, detailedSpecs, technicalFields };
}

const SUGGESTER_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
] as const;

export async function suggestProductSpecsWithAi(params: {
  apiKey: string;
  request: SuggestSpecsRequest;
}): Promise<SuggestSpecsResult> {
  const { apiKey, request } = params;
  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error('Falta configurar la clave de IA en Ajustes.');
  }

  const systemPrompt = buildSpecSuggesterSystemPrompt(request);
  const userJson = JSON.stringify({
    producto: request.name,
    marca: request.brand || undefined,
    tipo: request.itemKind === 'PERIPHERAL' ? 'Periférico' : 'Componente PC',
    categoria:
      request.itemKind === 'PERIPHERAL'
        ? request.peripheralCategory ?? 'ACCESSORY'
        : request.category,
    ...(request.existingSpecs ? { camposActuales: request.existingSpecs } : {}),
  });

  let lastError = 'No se pudo obtener respuesta del asistente de IA.';

  for (const model of SUGGESTER_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userJson }] }],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      lastError = `Gemini (${model}) respondió ${response.status}: ${errBody.slice(0, 160)}`;
      continue;
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      lastError = `Respuesta vacía de ${model}.`;
      continue;
    }

    return parseSpecSuggestionResponse(rawText);
  }

  throw new Error(lastError);
}
