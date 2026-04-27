/**
 * Environment Configuration — Fail-Fast Validation
 * Validates all required environment variables at startup.
 */

const REQUIRED_VARS = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'GEMINI_API_KEY',
];

const OPTIONAL_VARS = [
  'PORT',
  'FRONTEND_URL',
  'CASHFREE_CLIENT_ID',
  'CASHFREE_SECRET',
  'CASHFREE_WEBHOOK_SECRET',
];

export function validateEnv() {
  const missing = REQUIRED_VARS.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('🔥 FATAL: Missing required environment variables:');
    missing.forEach(key => console.error(`   ❌ ${key}`));
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('Copy backend/.env.example → backend/.env and fill in your keys.');
    process.exit(1);
  }

  console.log('✅ Environment validated. All required variables present.');
}

export const config = {
  port: parseInt(process.env.PORT || '8080', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
};
