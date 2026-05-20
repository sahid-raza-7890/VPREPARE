import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('C:/Projects/VPREPARE/backend/.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkSchema() {
  const { data, error } = await supabase.rpc('get_table_columns', { table_name: 'study_sessions' });
  if (error) {
    // Fallback if rpc doesn't exist
    const { data: cols, error: err2 } = await supabase.from('study_sessions').select('*').limit(1);
    if (cols && cols.length > 0) {
      console.log('Sample row:', Object.keys(cols[0]));
    } else {
      console.log('No data in study_sessions');
    }
  } else {
    console.log('Columns:', data);
  }
}

checkSchema();
