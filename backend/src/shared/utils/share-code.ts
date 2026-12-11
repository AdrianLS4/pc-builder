const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';

/**
 * Generates a collision-resistant short share code using Web Crypto API
 * (100% compatible with Cloudflare Workers V8 runtime).
 */
export function generateShareCode(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < length; i++) {
    const byte = bytes[i] ?? 0;
    code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}
