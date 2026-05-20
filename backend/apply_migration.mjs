import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function applyColumn() {
  const { error } = await supabase.rpc('execute_sql', { 
    sql: 'ALTER TABLE generation_jobs ADD COLUMN IF NOT EXISTS cancelled BOOLEAN DEFAULT false;' 
  });
  
  if (error) {
    console.error("RPC failed (execute_sql likely missing):", error.message);
    console.log("Attempting direct column add via a trick or assuming you have to do it in the dashboard.");
  } else {
    console.log("Column 'cancelled' added successfully via RPC!");
  }
}

applyColumn();
