import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function check() {
  const { data, error } = await supabase.from('courses').select('id, title, status');
  if (error) {
    console.error('Error:', error.message);
  } else {
    console.log('All Courses:');
    data.forEach(c => console.log(`- [${c.status}] ${c.title} (${c.id})`));
  }
  process.exit(0);
}

check();
