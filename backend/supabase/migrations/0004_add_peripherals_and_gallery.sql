-- ============================================================================
-- MIGRATION 0004: Enable PERIPHERAL category in hardware_components
-- ============================================================================
-- Run this in Supabase SQL Editor so peripheral items (monitors, keyboards,
-- mice, headsets, etc.) can be created and managed from the Admin panel
-- without affecting the 8-part PC Builder compatibility engine.

ALTER TYPE public.hardware_category ADD VALUE IF NOT EXISTS 'PERIPHERAL';
