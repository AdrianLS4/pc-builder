-- 0006_add_excel_column_mapping.sql
-- Agrega la configuración de columnas a rastrear en el importador de Excel.

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS excel_column_mapping JSONB NOT NULL DEFAULT '{
    "mode": "auto",
    "nameCol": "A",
    "skuCol": "B",
    "brandCol": "C",
    "priceCol": "D",
    "imageCol": "G"
  }'::jsonb;
