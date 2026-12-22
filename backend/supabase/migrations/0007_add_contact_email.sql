-- 0007_add_contact_email.sql
-- Agrega el correo de contacto dinámico en la configuración pública del sitio.

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS contact_email TEXT NOT NULL DEFAULT 'mundo.ire@gmail.com';
