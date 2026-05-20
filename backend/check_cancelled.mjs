import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function testColumn() {
  const { error } = await supabase.from('generation_jobs').select('cancelled').limit(1);
  if (error) {
    console.error("Column check failed:", error.message);
  } else {
    console.log("Column 'cancelled' exists!");
  }
}

testColumn();
