/** En desarrollo, Vite reenvía esta ruta al Worker local sin CORS. */
export const API_BASE_URL =
  import.meta.env?.VITE_BACKEND_API_URL?.replace(/\/$/, '') || '/api/v1';
