import { supabaseAdmin } from '../src/lib/supabase.mjs';

const sql = `
ALTER TABLE units DROP CONSTRAINT IF EXISTS units_status_check;
ALTER TABLE units ADD CONSTRAINT units_status_check CHECK (status IN ('pending', 'generating', 'generated', 'failed'));
`;

const { error } = await supabaseAdmin.rpc('exec_sql', { sql });

if (error) {
  console.error('❌ Failed to update constraint:', error.message);
  process.exit(1);
} else {
  console.log('✅ Constraint updated successfully');
  process.exit(0);
}
