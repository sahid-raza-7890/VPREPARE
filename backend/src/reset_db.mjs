import { supabaseAdmin } from './lib/supabase.mjs';

async function resetDb() {
  console.log("🔄 Resetting database tables...");
  
  try {
    // 1. Reset Generation Jobs (using a filter that matches everything to bypass safety check)
    const { error: jobError } = await supabaseAdmin
      .from('generation_jobs')
      .update({ status: 'pending', attempts: 0 })
      .neq('id', '00000000-0000-0000-0000-000000000000'); 
    
    if (jobError) {
        console.error("❌ Job Reset Error:", jobError.message);
    } else {
        console.log("✅ generation_jobs reset to 'pending'.");
    }

    // 2. Reset Units
    const { error: unitError } = await supabaseAdmin
      .from('units')
      .update({ status: 'pending' })
      .neq('id', '00000000-0000-0000-0000-000000000000'); 
    
    if (unitError) {
        console.error("❌ Unit Reset Error:", unitError.message);
    } else {
        console.log("✅ units reset to 'pending'.");
    }

    console.log("🚀 Database reset complete.");
  } catch (err) {
    console.error("❌ Reset failed:", err.message);
  }
}

resetDb();
