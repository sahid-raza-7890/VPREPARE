import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkColumns() {
  const { data, error } = await supabase.from('generation_jobs').select('*').limit(1);
  if (error) {
    console.error("Error fetching jobs:", error.message);
    return;
  }
  if (data && data.length > 0) {
    console.log("Columns:", Object.keys(data[0]));
  } else {
    // If no data, try to fetch column names from information_schema
    const { data: cols, error: colErr } = await supabase.rpc('get_column_names', { table_name: 'generation_jobs' });
    if (colErr) {
        console.error("No data and RPC failed:", colErr.message);
    } else {
        console.log("Columns from RPC:", cols);
    }
  }
}

checkColumns();
