-- ============================================================================
-- FILE: 04_ADMIN_UTILITIES.sql
-- PURPOSE: Manual Overrides and Emergency Runbook
-- ============================================================================

-- ── SCRIPT A: ELEVATE ACCOUNT TO ADMIN ──────────────────────────────────────
BEGIN;
  ALTER TABLE public.profiles DISABLE TRIGGER tr_protect_admin_fields;
  UPDATE public.profiles SET role = 'admin', admin_pin = '123456' WHERE email = 'vprepre131656@gmail.com';
  ALTER TABLE public.profiles ENABLE TRIGGER tr_protect_admin_fields;
COMMIT;

-- ── SCRIPT B: SOFT RESET (Retry stuck/failed jobs) ─────────────────────────
UPDATE public.generation_jobs SET status = 'pending', attempts = 0 WHERE status IN ('running', 'failed');
UPDATE public.units SET status = 'pending' WHERE status IN ('generating', 'failed');

-- ── SCRIPT C: HARD KILL (Cancel all active AI jobs) ────────────────────────
UPDATE public.generation_jobs SET status = 'failed', attempts = 0;
UPDATE public.units SET status = 'failed';