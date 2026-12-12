/** Only CPU models whose integrated graphics have been verified are exempt from a GPU. */
const VERIFIED_INTEGRATED_MODELS = [
  /\bINTEL\s+(?:CORE\s+)?I5-6500\b/,
  /\bINTEL\s+(?:CORE\s+)?I7-14700K\b/,
  /\bINTEL\s+(?:CORE\s+)?I9-12900K\b/,
  /\b(?:AMD\s+)?RYZEN\s+5\s+7600\b/,
  /\b(?:AMD\s+)?RYZEN\s+7\s+7800X3D\b/,
  /\b(?:AMD\s+)?RYZEN\s+5\s+9600X\b/,
];

const KNOWN_NO_GRAPHICS = /\b(?:I[3579]-\d{4,5}(?:KF|F)|RYZEN\s*[3579]\s*[1-5]\d{3}(?:X3D|XT|X)?)\b/;

export type GraphicsCapability = 'integrated' | 'dedicated-required' | 'unverified';

export function getGraphicsCapability(
  cpuName: string,
  reportedIntegratedGraphics?: boolean,
): GraphicsCapability {
  const name = cpuName.toUpperCase().replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
  if (reportedIntegratedGraphics === false || KNOWN_NO_GRAPHICS.test(name)) {
    return 'dedicated-required';
  }
  if (VERIFIED_INTEGRATED_MODELS.some((model) => model.test(name))) {
    return 'integrated';
  }
  return 'unverified';
}
