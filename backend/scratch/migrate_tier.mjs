import postgres from 'postgres';
import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

const sql = postgres(process.env.SUPABASE_DB_URL, { ssl: 'require' });

async function run() {
  try {
    console.log("🚀 Running migration: Adding 'tier' to courses...");
    await sql`
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='courses' AND column_name='tier') THEN
          ALTER TABLE public.courses ADD COLUMN tier text DEFAULT 'school';
        END IF;
      END $$;
    `;
    console.log("✅ Column 'tier' added successfully.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

run();
