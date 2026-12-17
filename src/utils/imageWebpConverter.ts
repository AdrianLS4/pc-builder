export type AdminItemKind = 'COMPONENT' | 'PERIPHERAL';

export interface ImageLimits {
  min: number;
  max: number;
}

export const IMAGE_LIMITS_BY_KIND: Record<AdminItemKind, ImageLimits> = {
  COMPONENT: { min: 1, max: 2 },
  PERIPHERAL: { min: 1, max: 8 },
};

const MAX_DIMENSION_PX = 1600;
const WEBP_QUALITY = 0.85;

export function getImageLimitsForKind(kind: AdminItemKind): ImageLimits {
  return IMAGE_LIMITS_BY_KIND[kind];
}

export function validateArticleImagesCount(
  kind: AdminItemKind,
  count: number,
): { valid: boolean; error?: string } {
  const { min, max } = getImageLimitsForKind(kind);

  if (count < min) {
    return {
      valid: false,
      error: `Mínimo ${min} imagen`,
    };
  }
  if (count > max) {
    return {
      valid: false,
      error: `Máximo ${max} imágenes`,
    };
  }
  return { valid: true };
}

export function toWebpFileName(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, '').trim() || 'imagen';
  return `${base}.webp`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`No se pudo leer la imagen "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

/**
 * Convierte cualquier imagen seleccionada (PNG, JPG, etc.) a WebP optimizado
 * directamente en el navegador antes de subirla a Supabase Storage.
 */
export async function convertImageFileToWebp(file: File): Promise<{
  webpFile: File;
  previewUrl: string;
  originalBytes: number;
  webpBytes: number;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`El archivo "${file.name}" no es una imagen válida.`);
  }

  const img = await loadImageFromFile(file);
  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const targetWidth = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const targetHeight = Math.max(1, Math.round((img.naturalHeight || 800) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no soporta conversión de imágenes a WebP.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
  );
  if (!blob) {
    throw new Error(`No se pudo convertir "${file.name}" a WebP.`);
  }

  const webpFile = new File([blob], toWebpFileName(file.name), {
    type: 'image/webp',
    lastModified: Date.now(),
  });

  return {
    webpFile,
    previewUrl: URL.createObjectURL(webpFile),
    originalBytes: file.size,
    webpBytes: webpFile.size,
  };
}
