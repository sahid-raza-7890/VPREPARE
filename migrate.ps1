
$serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBkbmZ0YnF6YXlzcWttZWJ5a2JwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjU3OTg3NiwiZXhwIjoyMDkyMTU1ODc2fQ.m2Tzcen-X31HJn13rZ_if4IE_IFpUXK6ysbagO7LpYI"
$projectRef = "pdnftbqzaysqkmebykbp"
$baseUrl = "https://$projectRef.supabase.co"

function Run-SQL($sql, $label) {
  Write-Host "`n=== $label ===" -ForegroundColor Cyan
  $body = @{ query = $sql } | ConvertTo-Json -Depth 5
  $headers = @{
    "apikey"        = $serviceKey
    "Authorization" = "Bearer $serviceKey"
    "Content-Type"  = "application/json"
  }
  try {
    $r = Invoke-RestMethod -Uri "$baseUrl/rest/v1/rpc/exec_sql" -Method Post -Headers $headers -Body $body
    Write-Host "OK: $($r | ConvertTo-Json)" -ForegroundColor Green
    return $true
  } catch {
    # Try direct pg REST 
    Write-Host "rpc failed, trying pg..." -ForegroundColor Yellow
    try {
      $r2 = Invoke-RestMethod -Uri "$baseUrl/pg/query" -Method Post -Headers $headers -Body $body
      Write-Host "OK via pg: $($r2 | ConvertTo-Json)" -ForegroundColor Green
      return $true
    } catch {
      $msg = $_.Exception.Message
      Write-Host "FAIL: $msg" -ForegroundColor Red
      return $false
    }
  }
}

# ── SQL 1: Create/ensure profiles table ─────────────────────────────────────
$sql1 = @"
DO \$\$
BEGIN
  -- If 'users' exists and 'profiles' doesn't, rename it
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles'
  ) THEN
    EXECUTE 'ALTER TABLE public.users RENAME TO profiles';
  END IF;
END \$\$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text,
  wallet integer DEFAULT 0,
  points integer DEFAULT 0,
  tier text DEFAULT 'Bronze',
  streak_days integer DEFAULT 0,
  streak integer DEFAULT 0,
  last_study_date date DEFAULT NULL,
  longest_streak integer DEFAULT 0,
  streak_freeze integer DEFAULT 0,
  kyc_verified boolean DEFAULT false,
  kyc_name text,
  kyc_phone text,
  total_study_time integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS points integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_study_date date DEFAULT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_freeze integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_verified boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS kyc_phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wallet integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tier text DEFAULT 'Bronze';

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
"@

Write-Host $sql1
