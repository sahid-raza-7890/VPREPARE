import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function check() {
  // Querying information_schema to get tables
  const { data, error } = await supabase
    .from('courses') // Use any existing table to trigger a query
    .select('id')
    .limit(1);

  // Since we can't directly query information_schema via the client easily,
  // we can use a raw SQL approach if the user has a function for it, 
  // but let's just try guessing common names or using a known function if it exists.
  
  // Actually, let's try querying a few likely names.
  const tables = ['reading_sessions', 'sessions', 'user_sessions', 'reading_progress'];
  for (const table of tables) {
    const { count, error } = await supabase.from(table).select('id', { count: 'exact', head: true });
    if (error) {
      console.log(`Table '${table}': NOT FOUND (${error.message})`);
    } else {
      console.log(`Table '${table}': FOUND (${count} rows)`);
    }
  }

  process.exit(0);
}

check();
