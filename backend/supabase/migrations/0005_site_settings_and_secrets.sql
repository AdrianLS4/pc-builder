-- 0005_site_settings_and_secrets.sql
-- Configuración pública del sitio (WhatsApp + Redes Sociales) y secretos cifrados (API Key IA).

CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  whatsapp_phone TEXT NOT NULL DEFAULT '584241734756',
  social_links JSONB NOT NULL DEFAULT '[
    {"id": "instagram-default", "platform": "instagram", "label": "Instagram", "url": "https://www.instagram.com/mundo_ire/"}
  ]'::jsonb,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Lectura pública para Footer y enlaces de cotización WhatsApp.
-- Escritura bloqueada para anon y authenticated: SOLO backend con service_role tras validar JWT + rol admin.
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
  ON public.site_settings
  FOR SELECT
  USING (true);

-- Tabla de secretos: CERO acceso público o authenticated. Solo service_role en el Worker.
CREATE TABLE IF NOT EXISTS public.site_secrets (
  id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  gemini_api_key_encrypted TEXT,
  gemini_key_hint TEXT,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.site_secrets (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_secrets ENABLE ROW LEVEL SECURITY;
-- Sin policies de SELECT/INSERT/UPDATE/DELETE -> totalmente inaccesible desde el cliente anon/authenticated.
