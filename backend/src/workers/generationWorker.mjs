import { supabaseAdmin } from '../lib/supabase.mjs';
import { generateAI } from '../services/aiOrchestrator.mjs';

const POLL_INTERVAL = 5000;
const WORKER_COUNT = 2;

export async function startWorker() {
  console.log("🧵 Worker System Initializing...");

  // 1. Boot Recovery: Reset stuck 'running' jobs to 'pending'
  try {
    const { data, error } = await supabaseAdmin
      .from('generation_jobs')
      .update({ status: 'pending' })
      .eq('status', 'running')
      .select('id');
      
    if (error) throw error;
    if (data && data.length > 0) {
      console.log(`♻️ Worker Boot Recovery: Reset ${data.length} stuck jobs to 'pending'.`);
    }
  } catch (err) {
    console.error("❌ Worker Boot Recovery Failed:", err.message);
  }

  // 2. Parallel Workers
  for (let i = 0; i < WORKER_COUNT; i++) {
    startWorkerLoop(i + 1);
  }
}

async function startWorkerLoop(workerId) {
  console.log(`🧵 Worker Loop ${workerId} started...`);

  setInterval(async () => {
    let currentJob = null;
    try {
      // 3. Atomic Job Claiming via RPC
      const { data: jobs, error: claimError } = await supabaseAdmin.rpc('claim_next_job');
      
      if (claimError) throw claimError;
      if (!jobs || jobs.length === 0) return;

      currentJob = jobs[0];
      const unitContext = `Unit ${currentJob.unit_id.split('-')[0]}`;
      console.log(`[Worker ${workerId}] 🏭 Processing Job: ${currentJob.id} for Unit: ${currentJob.unit_id}`);

      // Fetch the unit and course data
      const { data: unit, error: unitError } = await supabaseAdmin
        .from('units')
        .select('*, courses(source_material)')
        .eq('id', currentJob.unit_id)
        .single();

      if (unitError) throw unitError;

      // 4. Intelligence: Skip if already generated
      if (unit.content_markdown && unit.quiz_json && unit.quiz_json.length > 0 && unit.status === 'generated') {
         console.log(`[Worker ${workerId}] ⏭️ Unit already generated. Marking job complete.`);
         await completeJob(currentJob);
         return;
      }

      // Mark unit as generating
      await supabaseAdmin.from('units').update({ status: 'generating' }).eq('id', currentJob.unit_id);

      // --- GENERATE CONTENT ---
      const topicsJson = unit.topics_json || [];
      const topicsStr = Array.isArray(topicsJson) ? topicsJson.join(', ') : topicsJson;
      const sourceMaterial = unit.courses?.source_material || "";

      const contentPrompt = `
You are a senior software engineering professor writing a high-quality textbook.

CONTEXT:
Topics: ${topicsStr}
Source Material: ${sourceMaterial.substring(0, 50000)}

INSTRUCTIONS:

EXPERT PERMISSION:
The provided source material is only a skeletal syllabus.
You are REQUIRED to use your internal expert knowledge to deeply expand each topic.

DEPTH REQUIREMENT:
- Write 300+ words PER topic
- Minimum 3–4 paragraphs per topic
- Explain:
  • What it is
  • How it works
  • Why it matters
  • Real-world engineering examples

STYLE:
- Clear, structured, professional
- Use headings (##, ###)
- Use bullet points where useful
- No fluff, no repetition

OUTPUT FORMAT (STRICT):
- Output PURE MARKDOWN ONLY
- DO NOT return JSON
- DO NOT wrap in code blocks

FINAL LINE (MANDATORY):
At the VERY END append:
[MINUTES: X]

Where X = estimated reading time in minutes.
      `;

      const contentRaw = await generateAI(contentPrompt, `${unitContext} - Content`);
      
      // Extract reading time
      const minutesMatch = contentRaw.match(/\[MINUTES:\s*(\d+)\]/i);
      const estimatedMinutes = minutesMatch ? parseInt(minutesMatch[1]) : 15;
      const content = contentRaw.replace(/\[MINUTES:\s*\d+\]/gi, '').trim();

      // --- GENERATE QUIZ ---
      const quizPrompt = `
Generate 5-10 multiple choice questions based ONLY on the following content.

CONTENT:
${content.substring(0, 5000)}

Return STRICT JSON ARRAY:
[
  {
    "question": "The question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "Option A"
  }
]

RULES:
- Exactly 4 options.
- correct_answer must match one of the options EXACTLY.
- No explanations.
- No markdown.
      `;

      const quizText = await generateAI(quizPrompt, `${unitContext} - Quiz`);
      
      let quizJson;
      try {
          const jsonMatch = quizText.match(/\[[\s\S]*\]/);
          quizJson = JSON.parse(jsonMatch ? jsonMatch[0] : quizText);
      } catch (e) {
          console.error(`[Worker ${workerId}] ❌ JSON Parse error for quiz:`, e.message);
          quizJson = []; 
      }

      // Save to units
      await supabaseAdmin.from('units').update({
        content_markdown: content,
        quiz_json: quizJson,
        estimated_minutes: estimatedMinutes,
        status: 'generated'
      }).eq('id', currentJob.unit_id);

      // Complete job
      await completeJob(currentJob);
      console.log(`[Worker ${workerId}] ✅ Job ${currentJob.id} completed successfully.`);

    } catch (err) {
      if (currentJob) {
        await handleJobError(currentJob, err, workerId);
      } else {
        if (!err.message?.includes("claim_next_job")) {
           console.error(`[Worker ${workerId}] ❌ Global Worker Error:`, err.message);
        }
      }
    }
  }, POLL_INTERVAL);
}

// 5. Exponential Backoff & Retry
async function handleJobError(job, error, workerId) {
  console.error(`[Worker ${workerId}] ❌ Job ${job.id} failed:`, error.message);
  
  const newAttempts = job.attempts + 1;
  const maxRetries = 3;
  const isFinalFailure = newAttempts >= maxRetries;
  
  const delayMs = Math.min(60000, 2000 * Math.pow(2, job.attempts)); // Exponential backoff max 60s
  const nextRetryAt = new Date(Date.now() + delayMs).toISOString();

  await supabaseAdmin.from('generation_jobs').update({
    status: isFinalFailure ? 'failed' : 'pending',
    attempts: newAttempts,
    last_error: error.message,
    next_retry_at: nextRetryAt
  }).eq('id', job.id);

  if (isFinalFailure) {
     console.error(`[Worker ${workerId}] 💀 Job ${job.id} permanently failed after ${maxRetries} attempts.`);
     await supabaseAdmin.from('units').update({ status: 'failed' }).eq('id', job.unit_id);
  } else {
     console.warn(`[Worker ${workerId}] ⏳ Job ${job.id} will retry at ${nextRetryAt} (Attempt ${newAttempts})`);
  }
}

// 6. Course Completion Detector
async function completeJob(job) {
  await supabaseAdmin.from('generation_jobs').update({ status: 'completed' }).eq('id', job.id);
  
  // Check remaining units for this course
  const { count, error } = await supabaseAdmin
    .from('units')
    .select('*', { count: 'exact', head: true })
    .eq('course_id', job.course_id)
    .neq('status', 'generated');

  if (error) {
     console.error("Error checking course completion:", error.message);
     return;
  }

  if (count === 0) {
    console.log(`🎉 All units generated for Course ${job.course_id}! Marking as ready_for_review.`);
    await supabaseAdmin
      .from('courses')
      .update({ generation_status: 'ready_for_review' })
      .eq('id', job.course_id);
  }
}
