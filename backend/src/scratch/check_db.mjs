import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkSchema() {
  const { data, error } = await supabase.from('courses').select('*').limit(1);
  if (error) {
    console.error('Error fetching courses:', error);
  } else {
    console.log('Courses table record:', data[0]);
  }

  // Try to check if branches table exists
  const { data: branches, error: branchesError } = await supabase.from('branches').select('*').limit(1);
  if (branchesError) {
    console.error('Branches table error (maybe missing?):', branchesError.message);
  } else {
    console.log('Branches table exists.');
  }
}

checkSchema();
