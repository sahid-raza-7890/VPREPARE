import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);

const branches = [
  { "program": "B.Tech", "branch_name": "Computer Science and Engineering (CSE)" },
  { "program": "B.Tech", "branch_name": "Electronics and Communication Engineering (ECE)" },
  { "program": "B.Tech", "branch_name": "Electrical and Electronics Engineering (EEE)" },
  { "program": "B.Tech", "branch_name": "Mechanical Engineering (ME)" },
  { "program": "B.Tech", "branch_name": "Civil Engineering (CE)" },
  { "program": "B.Tech", "branch_name": "Artificial Intelligence & Machine Learning (AI&ML)" },
  { "program": "M.Tech", "branch_name": "Embedded Systems" },
  { "program": "M.Tech", "branch_name": "VLSI Design" },
  { "program": "M.Tech", "branch_name": "Computer Science" },
  { "program": "Degree", "branch_name": "B.Sc (Computers)" },
  { "program": "Degree", "branch_name": "B.Sc (MPC)" },
  { "program": "Degree", "branch_name": "B.Com (Computers)" },
  { "program": "MBA", "branch_name": "Finance" },
  { "program": "MBA", "branch_name": "Marketing" },
  { "program": "MBA", "branch_name": "Human Resources (HR)" },
  { "program": "MCA", "branch_name": "Software Engineering" },
  { "program": "MCA", "branch_name": "Data Analytics" },
  { "program": "Pharmacy", "branch_name": "Pharmaceutics" },
  { "program": "Pharmacy", "branch_name": "Pharmacology" },
  { "program": "Law", "branch_name": "BA LLB" },
  { "program": "MBBS / Medical", "branch_name": "General Medicine" }
];

async function seed() {
  console.log('🚀 Seeding branches...');
  
  // Since I can't create tables via API usually, I'll try to insert into 'branches' 
  // and hope it exists or I'll use 'subjects' if that's what was intended.
  // But the user said 'branches table'.
  
  const { error } = await supabase.from('branches').insert(
    branches.map(b => ({
      program: b.program,
      name: b.branch_name
    }))
  );

  if (error) {
    console.error('❌ Seeding failed:', error.message);
    if (error.message.includes('relation "public.branches" does not exist')) {
        console.log('💡 Tip: You might need to create the "branches" table in Supabase SQL Editor first:');
        console.log('CREATE TABLE branches (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), program TEXT, name TEXT, created_at TIMESTAMPTZ DEFAULT NOW());');
    }
  } else {
    console.log('✅ Branches seeded successfully!');
  }

  // Update Embedded Systems course
  console.log('🛠️ Updating Embedded Systems course...');
  const { data: course, error: fetchError } = await supabase
    .from('courses')
    .select('id')
    .ilike('title', '%Embedded Systems%')
    .limit(1)
    .single();

  if (fetchError) {
    console.error('❌ Could not find Embedded Systems course:', fetchError.message);
  } else {
    const { error: updateError } = await supabase
        .from('courses')
        .update({
            category: 'College',
            sub_category: 'B.Tech',
            // If 'branch' column exists, I'll update it. 
            // Based on previous check, it might not exist.
            // I'll try to update it anyway and see if it works.
            branch: 'Electronics and Communication Engineering (ECE)'
        })
        .eq('id', course.id);

    if (updateError) {
        console.error('❌ Failed to update course columns:', updateError.message);
        console.log('💡 Note: If "branch" column is missing, please add it to the "courses" table.');
    } else {
        console.log('✅ Embedded Systems course updated!');
    }
  }
}

seed();
