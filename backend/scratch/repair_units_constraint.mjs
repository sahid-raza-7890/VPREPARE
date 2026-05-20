import postgres from 'postgres';
import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const sql = postgres(process.env.SUPABASE_DB_URL, { ssl: 'require' });

async function run() {
  try {
    console.log("🚀 Running migration: Fixing units_status_check...");
    await sql`
      ALTER TABLE public.units DROP CONSTRAINT IF EXISTS units_status_check;
      ALTER TABLE public.units ADD CONSTRAINT units_status_check 
      CHECK (status IN ('pending', 'generating', 'generated', 'failed'));
    `;
    console.log("✅ units_status_check fixed.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

run();
