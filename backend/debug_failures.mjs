import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkFailures() {
  const { data: jobs, error } = await supabase
    .from('generation_jobs')
    .select('*, units(title)')
    .eq('status', 'failed')
    .order('updated_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error("Error fetching jobs:", error.message);
    return;
  }

  console.log("--- FAILED JOBS ---");
  jobs.forEach(j => {
    console.log(`Job ID: ${j.id}`);
    console.log(`Unit: ${j.units?.title}`);
    console.log(`Trace Log:`, JSON.stringify(j.trace_log, null, 2));
    console.log(`Error Details: ${j.error_details}`);
    console.log("-------------------");
  });

  const { data: health } = await supabase.from('worker_health').select('*');
  console.log("--- WORKER HEALTH ---");
  console.log(JSON.stringify(health, null, 2));
}

checkFailures();
