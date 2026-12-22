import { Hono } from 'hono';
import type { CloudflareBindings } from '../../../../core/config.ts';
import { createSupabaseClient } from '../../../../core/database.ts';
import {
  decryptSecret,
  encryptSecret,
  maskApiKey,
} from '../../../../core/security/secret-crypto.ts';
import type { AppEnv } from '../../middlewares/auth.middleware.ts';
import {
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_EXCEL_COLUMN_MAPPING,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_WHATSAPP_PHONE,
  type ExcelColumnMappingSettings,
  ExcelColumnMappingSchema,
  type PublicSiteSettings,
  SocialLinkSchema,
  UpdateAiKeySchema,
  UpdatePublicSettingsSchema,
} from '../schemas/settings.schema.ts';

interface CachedKeyEntry {
  key: string;
  expiresAt: number;
}

let cachedCustomGeminiKey: CachedKeyEntry | null = null;
const GEMINI_KEY_CACHE_TTL_MS = 60_000;

export function invalidateGeminiKeyCache(): void {
  cachedCustomGeminiKey = null;
}

export async function resolveEffectiveGeminiApiKey(
  env: CloudflareBindings,
): Promise<string> {
  const now = Date.now();
  if (cachedCustomGeminiKey && cachedCustomGeminiKey.expiresAt > now) {
    return cachedCustomGeminiKey.key;
  }

  try {
    const supabase = createSupabaseClient(env, true);
    const { data, error } = await supabase
      .from('site_secrets')
      .select('gemini_api_key_encrypted')
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data?.gemini_api_key_encrypted && env.SUPABASE_JWT_SECRET) {
      const decrypted = await decryptSecret(
        data.gemini_api_key_encrypted as string,
        env.SUPABASE_JWT_SECRET,
      );
      if (decrypted && decrypted.trim().length >= 20) {
        cachedCustomGeminiKey = {
          key: decrypted.trim(),
          expiresAt: now + GEMINI_KEY_CACHE_TTL_MS,
        };
        return cachedCustomGeminiKey.key;
      }
    }
  } catch {
    // Si la tabla aún no existe o falla temporalmente, usar el secret del entorno.
  }

  return env.GEMINI_API_KEY;
}

async function readPublicSiteSettings(
  env: CloudflareBindings,
): Promise<PublicSiteSettings> {
  try {
    const supabase = createSupabaseClient(env, false);
    const { data, error } = await supabase
      .from('site_settings')
      .select('whatsapp_phone, contact_email, social_links, updated_at')
      .eq('id', 'default')
      .maybeSingle();

    if (error || !data) {
      return {
        whatsappPhone: DEFAULT_WHATSAPP_PHONE,
        contactEmail: DEFAULT_CONTACT_EMAIL,
        socialLinks: DEFAULT_SOCIAL_LINKS,
        updatedAt: null,
      };
    }

    const parsedLinks = Array.isArray(data.social_links)
      ? data.social_links
          .map((item) => SocialLinkSchema.safeParse(item))
          .filter((res) => res.success)
          .map((res) => res.data)
      : DEFAULT_SOCIAL_LINKS;

    const phone =
      typeof data.whatsapp_phone === 'string' && data.whatsapp_phone.trim().length >= 8
        ? data.whatsapp_phone.trim()
        : DEFAULT_WHATSAPP_PHONE;

    const email =
      typeof data.contact_email === 'string' && data.contact_email.includes('@')
        ? data.contact_email.trim()
        : DEFAULT_CONTACT_EMAIL;

    return {
      whatsappPhone: phone,
      contactEmail: email,
      socialLinks: parsedLinks,
      updatedAt: (data.updated_at as string | null) ?? null,
    };
  } catch {
    return {
      whatsappPhone: DEFAULT_WHATSAPP_PHONE,
      contactEmail: DEFAULT_CONTACT_EMAIL,
      socialLinks: DEFAULT_SOCIAL_LINKS,
      updatedAt: null,
    };
  }
}

async function verifyAdminCurrentPassword(
  env: CloudflareBindings,
  email: string,
  currentPassword: string,
): Promise<boolean> {
  try {
    const res = await fetch(
      `${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/token?grant_type=password`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: env.SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email, password: currentPassword }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function readExcelColumnMapping(
  env: CloudflareBindings,
): Promise<ExcelColumnMappingSettings> {
  try {
    const supabase = createSupabaseClient(env, true);
    const { data, error } = await supabase
      .from('site_settings')
      .select('excel_column_mapping')
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data?.excel_column_mapping) {
      const parsed = ExcelColumnMappingSchema.safeParse(data.excel_column_mapping);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // Fallback al mapeo por defecto si aún no se aplicó la migración 0006
  }
  return DEFAULT_EXCEL_COLUMN_MAPPING;
}

export const publicSettingsRoutes = new Hono<AppEnv>();

publicSettingsRoutes.get('/', async (c) => {
  const settings = await readPublicSiteSettings(c.env);
  c.header('Cache-Control', 'public, max-age=30');
  return c.json({ data: settings }, 200);
});

export const adminSettingsRoutes = new Hono<AppEnv>();

adminSettingsRoutes.get('/', async (c) => {
  const [publicSettings, excelMapping] = await Promise.all([
    readPublicSiteSettings(c.env),
    readExcelColumnMapping(c.env),
  ]);
  let hasCustomKey = false;
  let maskedHint: string | null = null;
  let secretUpdatedAt: string | null = null;

  try {
    const supabase = createSupabaseClient(c.env, true);
    const { data } = await supabase
      .from('site_secrets')
      .select('gemini_api_key_encrypted, gemini_key_hint, updated_at')
      .eq('id', 'default')
      .maybeSingle();

    if (data?.gemini_api_key_encrypted) {
      hasCustomKey = true;
      maskedHint = (data.gemini_key_hint as string | null) ?? '••••••••';
      secretUpdatedAt = (data.updated_at as string | null) ?? null;
    }
  } catch {
    // Tabla site_secrets aún no creada; se reporta uso de variable de entorno.
  }

  return c.json(
    {
      data: {
        ...publicSettings,
        excelMapping,
        aiKey: {
          hasCustomKey,
          maskedHint:
            maskedHint ??
            (c.env.GEMINI_API_KEY ? maskApiKey(c.env.GEMINI_API_KEY) : null),
          source: hasCustomKey ? 'custom' : 'env',
          updatedAt: secretUpdatedAt,
        },
      },
    },
    200,
  );
});

adminSettingsRoutes.patch('/excel-mapping', async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = ExcelColumnMappingSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Configuración de columnas inválida.',
        details: parsed.error.flatten(),
      },
      400,
    );
  }

  const principal = c.get('principal');
  const supabase = createSupabaseClient(c.env, true);
  const nowIso = new Date().toISOString();

  const { error } = await supabase.from('site_settings').upsert(
    {
      id: 'default',
      excel_column_mapping: parsed.data,
      updated_by: principal?.email ?? principal?.userId ?? 'admin',
      updated_at: nowIso,
    },
    { onConflict: 'id' },
  );

  if (error) {
    return c.json(
      {
        error: `No se pudo guardar el mapeo de Excel (verificá la migración 0006): ${error.message}`,
      },
      500,
    );
  }

  return c.json({ data: parsed.data }, 200);
});

adminSettingsRoutes.patch('/public', async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = UpdatePublicSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Datos de configuración inválidos.',
        details: parsed.error.flatten(),
      },
      400,
    );
  }

  const principal = c.get('principal');
  const supabase = createSupabaseClient(c.env, true);
  const nowIso = new Date().toISOString();

  const emailToSave = parsed.data.contactEmail ?? DEFAULT_CONTACT_EMAIL;
  const { error } = await supabase.from('site_settings').upsert(
    {
      id: 'default',
      whatsapp_phone: parsed.data.whatsappPhone,
      ...(parsed.data.contactEmail ? { contact_email: parsed.data.contactEmail } : {}),
      social_links: parsed.data.socialLinks,
      updated_by: principal?.email ?? principal?.userId ?? 'admin',
      updated_at: nowIso,
    },
    { onConflict: 'id' },
  );

  if (error) {
    return c.json(
      {
        error: `No se pudo guardar la configuración (verificá que la migración esté aplicada): ${error.message}`,
      },
      500,
    );
  }

  return c.json(
    {
      data: {
        whatsappPhone: parsed.data.whatsappPhone,
        contactEmail: emailToSave,
        socialLinks: parsed.data.socialLinks,
        updatedAt: nowIso,
      },
    },
    200,
  );
});

adminSettingsRoutes.put('/ai-key', async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = UpdateAiKeySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Datos inválidos para la clave de IA.',
        details: parsed.error.flatten(),
      },
      400,
    );
  }

  const principal = c.get('principal');
  if (!principal?.email) {
    return c.json(
      { error: 'No se pudo identificar el correo del administrador para re-autenticar.' },
      403,
    );
  }

  const passwordValid = await verifyAdminCurrentPassword(
    c.env,
    principal.email,
    parsed.data.currentPassword,
  );

  if (!passwordValid) {
    return c.json(
      { error: 'Contraseña actual incorrecta. Verificá e intentá de nuevo.' },
      401,
    );
  }

  const supabase = createSupabaseClient(c.env, true);
  const nowIso = new Date().toISOString();

  if (parsed.data.resetToDefault) {
    const { error } = await supabase.from('site_secrets').upsert(
      {
        id: 'default',
        gemini_api_key_encrypted: null,
        gemini_key_hint: null,
        updated_by: principal.email,
        updated_at: nowIso,
      },
      { onConflict: 'id' },
    );

    if (error) {
      return c.json({ error: `No se pudo restaurar la clave: ${error.message}` }, 500);
    }

    invalidateGeminiKeyCache();
    return c.json(
      {
        data: {
          hasCustomKey: false,
          maskedHint: c.env.GEMINI_API_KEY ? maskApiKey(c.env.GEMINI_API_KEY) : null,
          source: 'env',
          updatedAt: nowIso,
        },
      },
      200,
    );
  }

  if (!c.env.SUPABASE_JWT_SECRET) {
    return c.json(
      { error: 'Falta SUPABASE_JWT_SECRET en el servidor para cifrar la clave.' },
      500,
    );
  }

  const encrypted = await encryptSecret(
    parsed.data.geminiApiKey,
    c.env.SUPABASE_JWT_SECRET,
  );
  const maskedHint = maskApiKey(parsed.data.geminiApiKey);

  const { error } = await supabase.from('site_secrets').upsert(
    {
      id: 'default',
      gemini_api_key_encrypted: encrypted,
      gemini_key_hint: maskedHint,
      updated_by: principal.email,
      updated_at: nowIso,
    },
    { onConflict: 'id' },
  );

  if (error) {
    return c.json(
      {
        error: `No se pudo guardar la clave cifrada (verificá la migración 0005): ${error.message}`,
      },
      500,
    );
  }

  invalidateGeminiKeyCache();
  return c.json(
    {
      data: {
        hasCustomKey: true,
        maskedHint,
        source: 'custom',
        updatedAt: nowIso,
      },
    },
    200,
  );
});
