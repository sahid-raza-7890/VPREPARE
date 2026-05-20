import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function check() {
  const { data: sessions, error: sessionError } = await supabase
    .from('reading_sessions')
    .select('*')
    .order('start_time', { ascending: false })
    .limit(5);
    
  if (sessionError) {
    console.error('Session Error:', sessionError.message);
  } else {
    console.log('Recent Reading Sessions:', sessions?.length || 0);
    sessions?.forEach(s => {
      console.log(`- Session ${s.id}: User ${s.user_id}, Course ${s.course_id}, Start ${s.start_time}`);
    });
  }

  process.exit(0);
}

check();
