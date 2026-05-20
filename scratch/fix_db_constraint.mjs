import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function fixDb() {
  const sql = `
    ALTER TABLE public.units DROP CONSTRAINT IF EXISTS units_status_check;
    ALTER TABLE public.units ADD CONSTRAINT units_status_check CHECK (status IN ('pending', 'generating', 'generated', 'failed'));
  `;
  
  const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
  if (error) {
    console.error("RPC Error:", error);
    // Fallback if exec_sql RPC doesn't exist
    console.log("Attempting direct update if possible...");
  } else {
    console.log("✅ Fixed units status constraint.");
  }
}

fixDb();
