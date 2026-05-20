import os from 'os';
import crypto from 'crypto';
import { supabaseAdmin } from '../lib/supabase.mjs';
import { generateAI } from '../services/aiOrchestrator.mjs';

const WORKER_COUNT = 1;

// Global Metrics Layer
export const metrics = {
  jobsProcessed: 0,
  jobsFailed: 0,
  successHistory: [], // Last 10 results (true = success, false = failure)
  errors: {
    quota: 0,
    timeout: 0,
    invalid_key: 0,
    network: 0,
    empty_response: 0,
    low_quality: 0,
    provider_down: 0,
    unknown: 0
  },
  totalGenerationTimeMs: 0,
  lastFailureTime: null,
  lastJobCompletedAt: null, // Step 2 Throughput monitoring
  startTime: Date.now()
};

const MAX_ACTIVE_JOBS_GLOBAL = 50; // Step 2 Soft Limit

// Actionable Alerting (Discord/Slack Webhook)
let lastAlertTime = 0;

async function sendAlert(message) {
  const now = Date.now();
  if (now - lastAlertTime < 60000) {
    console.warn(`[Worker] Alert throttled (cooldown): ${message}`);
    return;
  }

  const webhookUrl = process.env.ALERT_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error(`🚨 [Local Alert]: ${message}`);
    return;
  }

  try {
    lastAlertTime = now;
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `🚨 **VPREPARE ALERT**: ${message}` }),
    });
  } catch (err) {
    console.error("❌ Failed to send webhook alert:", err.message);
  }
}

// 4. Actionable Metrics Logic (Step 4 & 5)
export function recordJobResult(isSuccess, requestId) {
  metrics.successHistory.push(isSuccess);
  if (metrics.successHistory.length > 10) metrics.successHistory.shift();

  const successCount = metrics.successHistory.filter(s => s === true).length;
  const successRate = (successCount / metrics.successHistory.length) * 100;

  if (metrics.successHistory.length >= 10 && successRate < 60) {
    sendAlert(`CRITICAL: Success rate dropped to ${successRate.toFixed(1)}% over last 10 jobs.`);
  }

  return successRate;
}

// Memory Safety Monitor
setInterval(() => {
  const usage = process.memoryUsage();
  console.log(`[Worker] 🧠 Memory: Heap ${Math.round(usage.heapUsed / 1024 / 1024)}MB / Total ${Math.round(usage.heapTotal / 1024 / 1024)}MB`);
}, 60000);

// AI Cache TTL Cleanup
async function cleanupCache() {
  console.log("[Worker] 🧹 Cleaning up AI Cache (7-day TTL)...");
  try {
    const { error } = await supabaseAdmin
      .from('ai_cache')
      .delete()
      .lt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
    if (error) throw error;
  } catch (err) {
    console.error("[Worker] Cache Cleanup Error:", err.message);
  }
}

export async function startWorker() {
  console.log("🧵 Worker System Initializing...");
  
  await cleanupCache();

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

  // 2. Worker Health Heartbeat (Step 1 & 2)
  const workerId = `worker-${os.hostname()}-${process.pid}`;
  setInterval(async () => {
    try {
      // Step 1: Basic Heartbeat (Resilient to missing columns)
      const healthData = { 
        id: workerId, 
        last_seen: new Date().toISOString()
      };

      const { error } = await supabaseAdmin.from('worker_health').upsert(healthData);
      
      if (error) {
        console.error(`[Worker] [${workerId}] ❌ Heartbeat failed:`, error.message);
      } else {
        // Log every 5 minutes to keep console clean but show life
        if (Math.floor(Date.now() / 1000) % 300 < 15) {
          console.log(`[Worker] [${workerId}] ❤️ Heartbeat pulse...`);
        }
      }
    } catch (err) {
      console.error(`[Worker] [${workerId}] 💀 Heartbeat critical error:`, err.message);
    }
  }, 15000);

  // 2b. Metrics Snapshotting & Cleanup (Step 6 & 2)
  setInterval(async () => {
    try {
      await supabaseAdmin.from('metrics_snapshots').insert({
        snapshot_data: { ...metrics, active_jobs: activeJobs, timestamp: new Date().toISOString() }
      });
      // Cleanup old snapshots (>7 days)
      await supabaseAdmin.from('metrics_snapshots').delete().lt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
    } catch (err) {
      console.error("[Worker] Metrics snapshot/cleanup failed:", err.message);
    }
  }, 60000);

  // 2c. State Reconciler (Step 1 Drift Prevention & Audit)
  let lastReconcileAt = Date.now();
  setInterval(async () => {
    const now = Date.now();
    const drift = now - lastReconcileAt - (5 * 60 * 1000);
    if (Math.abs(drift) > 5000) console.warn(`[Drift] ⏳ Reconciler scheduling drift: ${drift}ms`);
    lastReconcileAt = now;

    try {
      const { data: reconciled } = await supabaseAdmin.rpc('reconcile_course_states');
      if (reconciled && reconciled.length > 0) {
        console.log(`[Guardian] 🛡️ Reconciled ${reconciled.length} courses with status drift.`);
      }
    } catch (err) {
      console.error("[Worker] State reconciliation failed:", err.message);
    }
  }, 5 * 60 * 1000);

  // 2d. Memory Trend Detection (Step 4)
  const memHistory = [];
  setInterval(() => {
    const heap = process.memoryUsage().heapUsed / 1024 / 1024;
    memHistory.push(heap);
    if (memHistory.length > 10) memHistory.shift();

    const isIncreasing = memHistory.length === 10 && memHistory.every((v, i) => i === 0 || v > memHistory[i - 1]);
    if (isIncreasing) {
      console.error(`[Worker] ⚠️ Memory Leak Detected (Increasing for 10m: ${Math.round(heap)}MB). Emergency Restart...`);
      process.exit(1);
    }
  }, 60000);

  // 3. Parallel Workers
  for (let i = 0; i < WORKER_COUNT; i++) {
    startWorkerLoop(i + 1);
  }
}

// 4. Trace Log Helper (Step 1 Linear Decision Log)
async function addTraceEvent(jobId, event) {
  try {
    const { data: job } = await supabaseAdmin.from('generation_jobs').select('trace_log').eq('id', jobId).single();
    const log = Array.isArray(job?.trace_log) ? job.trace_log : [];
    log.push({ t: new Date().toISOString(), e: event });
    
    await supabaseAdmin.from('generation_jobs').update({ trace_log: log }).eq('id', jobId);
  } catch (err) {
    console.warn("[Trace] Failed to log event:", err.message);
  }
}

let activeJobs = 0;
const MAX_CONCURRENT = 1;

async function startWorkerLoop(workerId) {
  console.log(`[Worker] Loop ${workerId} started...`);

  setInterval(async () => {
    // 0. MEMORY GUARD (Prevent memory leaks)
    const heapUsed = process.memoryUsage().heapUsed / 1024 / 1024;
    if (heapUsed > 300) {
      console.error(`[Worker] ⚠️ Memory threshold exceeded (${Math.round(heapUsed)}MB). Restarting...`);
      process.exit(1);
    }

    // 0a. LIVE KILL SWITCH (Emergency Stop)
    try {
      const { data } = await supabaseAdmin.from('system_state').select('value').eq('key', 'ai_enabled').single();
      if (data && data.value === 'false') {
        console.warn("[Worker] 🛑 AI Pipeline disabled globally via system_state. Waiting...");
        return;
      }
    } catch (err) {
      console.warn("[Worker] System state check failed:", err.message);
    }

    // 0b. Backpressure Guard (Local & Global Soft Limits)
    if (activeJobs >= MAX_CONCURRENT) return;

    try {
      const { count } = await supabaseAdmin.from('generation_jobs').select('id', { count: 'exact', head: true }).eq('status', 'running');
      if (count && count >= MAX_ACTIVE_JOBS_GLOBAL) {
        console.warn(`[Worker] 🛑 Global soft limit reached (${count}/${MAX_ACTIVE_JOBS_GLOBAL} active jobs). Waiting...`);
        return;
      }
    } catch (err) {
      console.warn("[Worker] Global job limit check failed:", err.message);
    }

    // 0c. DEAD JOB DETECTOR (Step 3: Heartbeat-based)
    try {
      await supabaseAdmin
        .from('generation_jobs')
        .update({ status: 'pending' })
        .eq('status', 'running')
        .lt('updated_at', new Date(Date.now() - 2 * 60 * 1000).toISOString());
    } catch (err) {
       console.error("[Worker] Dead Job Detector Error:", err.message);
    }

    // 0d. STUCK COURSE RECOVERY (Step 7)
    try {
      await supabaseAdmin
        .from('courses')
        .update({ generation_status: 'draft' })
        .eq('generation_status', 'processing')
        .lt('updated_at', new Date(Date.now() - 10 * 60 * 1000).toISOString());
    } catch (err) {
       console.error("[Worker] Course Recovery Error:", err.message);
    }

    let currentJob = null;
    let heartbeat = null;
    const requestId = crypto.randomUUID();
    const startTime = Date.now();

    // WORKER CHAOS (Crash simulation)
    if (process.env.CHAOS_MODE === "true" && Math.random() < 0.05) {
      console.error(`[Worker] [${requestId}] 😈 CHAOS MODE: Simulating random worker crash`);
      process.exit(1);
    }

    try {
      // 3. Atomic Job Claiming via RPC
      const { data: jobs, error: claimError } = await supabaseAdmin.rpc('claim_next_job');
      
      if (claimError) throw claimError;
      if (!jobs || jobs.length === 0) return;

      currentJob = jobs[0];
      activeJobs++; // Track concurrency

      await addTraceEvent(currentJob.id, `Claimed by worker loop ${workerId}`);

      if (currentJob.cancelled) {
         console.log(`[Worker] [${requestId}] [Job ${currentJob.id}] 🛑 Job cancelled. Skipping.`);
         await supabaseAdmin.from('generation_jobs').update({ status: 'completed' }).eq('id', currentJob.id);
         activeJobs--;
         return;
      }

      const unitId = currentJob.unit_id;
      const unitShortId = unitId.split('-')[0]; // Fallback before unit data is fetched
      let unitContext = `Unit ${unitShortId}`; // Will be upgraded to unit_number after fetch

      console.log(`[Worker] [${requestId}] [${unitContext}] 🚀 Starting Job (Attempts: ${currentJob.attempts})`);
      await addTraceEvent(currentJob.id, `Execution started (Attempt ${currentJob.attempts + 1})`);

      // 3b. Job Trace Start & Unit Status Sync
      // 1. Mark Job as Running
      const { error: jobUpdateError } = await supabaseAdmin.from('generation_jobs').update({
        request_id: requestId,
        status: 'running'
      }).eq('id', currentJob.id);

      if (jobUpdateError) console.error(`[Worker] [${requestId}] ❌ Failed to update job status:`, jobUpdateError.message);

      // 2. Mark Unit as Generating
      try {
        const { error: unitUpdateError } = await supabaseAdmin.from('units').update({ 
          status: 'generating' 
        }).eq('id', unitId);

        if (unitUpdateError) {
          // If the constraint 'units_status_check' fails, we log it but don't stop the job.
          // The frontend will now use the job status join to show 'Running' anyway.
          console.warn(`[Worker] [${requestId}] [Unit ${unitShortId}] ⚠️ Unit status update skipped (Constraint?):`, unitUpdateError.message);
        }
      } catch (err) {
        console.warn(`[Worker] [${requestId}] ⚠️ Status update exception:`, err.message);
      }

      // Fetch the unit and course data
      const { data: unit, error: unitError } = await supabaseAdmin
        .from('units')
        .select('*, courses(source_material, subject, difficulty)')
        .eq('id', unitId)
        .single();

      if (unitError) throw unitError;

      // ✅ Upgrade context to use human-readable unit_number now that we have the data
      unitContext = `Unit ${unit.unit_number || unitShortId}`;

      // 4. Double Safety: Skip if already generated
      if (unit.status === 'generated' || (unit.content_markdown && unit.quiz_json?.length > 0)) {
         console.log(`[Worker] [${unitContext}] ⏭️ Skipping (Already generated)`);
         await supabaseAdmin.from('generation_jobs').update({ 
             status: 'completed', 
             completed_at: new Date().toISOString() 
         }).eq('id', currentJob.id);
         activeJobs--;
         return;
      }

      // --- HEARTBEAT SYSTEM (Step 3) ---
      heartbeat = setInterval(async () => {
        try {
          await supabaseAdmin.from('generation_jobs').update({ updated_at: new Date().toISOString() }).eq('id', currentJob.id);
        } catch (err) {
          console.error(`[Worker] [${requestId}] Heartbeat failed:`, err.message);
        }
      }, 15000);

      // --- GENERATE CONTENT ---
      // 🛠️ BUG FIX: Safely parse topics whether they are strings or nested objects
      // V3 Schema: topics are objects with 'topic_title'
      const topicsJson = unit.topics_json || [];
      const topicsStr = Array.isArray(topicsJson) 
        ? topicsJson.map(t => typeof t === 'object' ? (t.topic_title || t.title || t.name || t.topic || JSON.stringify(t)) : t).join(', ')
        : JSON.stringify(topicsJson);
      const sourceMaterial = unit.courses?.source_material || "";
      const courseSubject = unit.courses?.subject || "General Academic";
      const courseDifficulty = unit.courses?.difficulty || "Medium";

      console.log(`[Worker] [${requestId}] [${unitContext}] 🧠 Generating for topics: "${topicsStr.substring(0, 100)}${topicsStr.length > 100 ? '...' : ''}"`);

      const contentPrompt = `
You are an adaptive, expert technical educator. 
Your current assignment is to write the educational content for:
UNIT TITLE: "${unit.title}"
COURSE: [${courseSubject}]
LEVEL: [${courseDifficulty}]

⚠️ CRITICAL BOUNDARY WARNING ⚠️
The "Full Course Source Material" below contains the syllabus/text for the ENTIRE course. 
DO NOT summarize the entire course. 
DO NOT write about topics from other units (like Unit 2, Unit 3, etc.) unless they are explicitly listed in "THIS UNIT'S TOPICS".
If the source material mentions other units, IGNORE THEM and stay focused ONLY on the specific topics for "${unit.title}".

--- THIS UNIT'S TOPICS (WRITE ONLY ABOUT THESE) ---
${topicsStr || unit.title}

--- FULL COURSE SOURCE MATERIAL (FOR BACKGROUND CONTEXT ONLY) ---
${sourceMaterial.substring(0, 50000)}

DYNAMIC ADAPTATION RULES:
1. Tone & Complexity: Calibrate your language to the [${courseDifficulty}] level. 
2. Domain-Specific Analogies: Invent highly specific, brilliant analogies tailored to [${courseSubject}]. 
3. Scope Control: If the "THIS UNIT'S TOPICS" is specific, stay specific. DO NOT zoom out to generalities.

STRUCTURE REQUIREMENTS:
For EVERY topic in "THIS UNIT'S TOPICS", you MUST follow this logically ordered flow:
1. THE CONCEPT (Plain English): A clear explanation of what this is and why it exists.
2. THE ANALOGY: A domain-specific, relatable mental model.
3. THE TECHNICAL/DEEP DIVE: Detailed mechanics, architecture, or theory.
4. THE EXAMPLE: A practical example (use markdown code blocks for programming, or detailed scenarios for non-tech subjects).

ANTI-CHATTER OVERRIDE (CRITICAL):
DO NOT use any conversational filler. 
DO NOT say "Okay, I'm ready," "Here is the content," or "Let's dive in."
Begin IMMEDIATELY with the first Markdown heading. 

FORMATTING RULES (STRICT):
- Output PURE MARKDOWN ONLY in flowing, connected prose. Do not output JSON.
- Highlight key terms in **bold**.
- End the entire unit with a 3-bullet "Key Takeaways" summary box.

PIPELINE REQUIREMENT (FATAL IF MISSED):
At the VERY END of your response, on a new line, you MUST append exactly:
[MINUTES: X]
(Where X is the estimated reading time in minutes).
`;

      const { data: unitData } = await supabaseAdmin.from('units').select('title').eq('id', unitId).single();
      const jobData = {
        course_id: currentJob.course_id,
        unit_title: unitData?.title || ''
      };

      const MAX_JOB_TIME = 600000; // Extended for hardware constraints (10 minutes)
      const { content: contentRaw, provider: contentProvider } = await Promise.race([
        generateAI(contentPrompt, unitContext, jobData),
        new Promise((_, reject) => setTimeout(() => reject(new Error("JOB_TIMEOUT")), MAX_JOB_TIME))
      ]);
      
      await addTraceEvent(currentJob.id, `Content generated via ${contentProvider}`);
      
      // Removed provider column update as it may not exist in all environments
      // await supabaseAdmin.from('generation_jobs').update({ provider: contentProvider }).eq('id', currentJob.id);
      
      // Extract reading time
      const minutesMatch = contentRaw.match(/\[MINUTES:\s*(\d+)\]/i);
      const estimatedMinutes = minutesMatch ? parseInt(minutesMatch[1]) : 15;
      const content = contentRaw.replace(/\[MINUTES:\s*\d+\]/gi, '').trim();

      // --- GENERATE QUIZ ---
      const quizPrompt = `
You are a psychometrician. Create a 5-question multiple choice quiz for:
UNIT: "${unit.title}"
TOPICS: ${topicsStr || unit.title}

REQUIREMENTS:
1. Difficulty: [${courseDifficulty}]
2. Scope: ONLY ask questions about the topics listed above.
3. Content: Use the following source material for facts, but do not ask about other units.

CONTENT TO EVALUATE:
${content.substring(0, 5000)}

RULES FOR DYNAMIC QUESTION GENERATION:
1. Generate exactly 5 questions based ONLY on the text above.
2. Adapt the question difficulty to match the [${courseDifficulty}] level of the course.
3. Do NOT repeat concepts between questions.
4. Question Types:
   - 3 x Conceptual/Mechanics questions.
   - 1 x Scenario-based applied question (a practical situation).
   - 1 x "Spot the error" or "Common Pitfall" question.

FORMAT RULES (CRITICAL PIPELINE REQUIREMENT):
You MUST return ONLY a valid JSON array. Do not include markdown, explanations outside the array, or an answer key section. 
You must use this EXACT schema:
[
  {
    "question": "[Topic Tag] The actual question text...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "Option A"
  }
]

*Note: The correct_answer MUST match one of the 4 options character-for-character.*
`;

      const { content: quizText } = await Promise.race([
        generateAI(quizPrompt, unitContext),
        new Promise((_, reject) => setTimeout(() => reject(new Error("JOB_TIMEOUT")), MAX_JOB_TIME))
      ]);
      
      let quizJson;
      try {
          const jsonMatch = quizText.match(/\[[\s\S]*\]/);
          quizJson = JSON.parse(jsonMatch ? jsonMatch[0] : quizText);
      } catch (e) {
          console.error(`[Worker] [${unitContext}] ❌ JSON Parse Error:`, e.message);
          quizJson = []; 
      }

      // 💾 FINAL TRANSACTIONAL SAVE (Step 4)
      const durationMs = Date.now() - startTime;
      await addTraceEvent(currentJob.id, `Saving to DB (duration: ${durationMs}ms)`);

      const { error: saveError } = await supabaseAdmin.rpc('save_unit_content', {
        p_unit_id: unitId,
        p_job_id: currentJob.id,
        p_content: content,
        p_quiz: quizJson,
        p_minutes: estimatedMinutes,
        p_duration_ms: durationMs
      });

      if (saveError) throw saveError;

      await addTraceEvent(currentJob.id, `Job completed successfully`);
      console.log(`[Worker] [${unitContext}] 💾 Saved to DB (Transactionally)`);

      // Complete job cleanup
      clearInterval(heartbeat);
      recordJobResult(true, currentJob.request_id);
      metrics.lastJobCompletedAt = new Date().toISOString(); // Step 2
      
      // Post-save Course Completion Check
      await checkCourseCompletion(currentJob.course_id);
      
      // Metrics
      metrics.jobsProcessed++;
      metrics.totalGenerationTimeMs += (Date.now() - startTime);
      
      console.log(`[Worker] [${unitContext} - "${unit.title}"] ✅ Completed`);
      activeJobs--; // Done

      // FREE TIER PROTECTION: Wait before next job
      await new Promise(res => setTimeout(res, 8000));

    } catch (err) {
      clearInterval(heartbeat);
      activeJobs--; // Critical fix: Ensure counter resets on failure
      if (currentJob) {
        await handleJobError(currentJob, err, workerId, startTime);
      } else {
        if (!err.message?.includes("claim_next_job")) {
           console.error(`[Worker] Global Error:`, err.message);
        }
      }
    }
  }, 5000);
}

// 5. Exponential Backoff & Retry
async function handleJobError(job, error, workerId, startTime) {
  console.error(`[Worker] [Job ${job.id}] ❌ Failed: ${error.message}`);
  
  metrics.jobsFailed++;
  metrics.lastFailureTime = new Date().toISOString();
  
  // 1. Error Categorization (Step 2.3)
  let errorType = 'UNKNOWN';
  if (error.message?.includes("429") || error.message?.includes("RATE_LIMITED")) {
    metrics.errors.quota++;
    errorType = 'QUOTA';
  } else if (error.message?.toLowerCase().includes("timeout")) {
    metrics.errors.timeout++;
    errorType = 'TIMEOUT';
  } else if (error.message?.includes("401") || error.message?.includes("INVALID_KEY")) {
    metrics.errors.invalid_key++;
    errorType = 'INVALID_KEY';
  } else if (error.message?.includes("fetch") || error.message?.includes("NETWORK")) {
    metrics.errors.network++;
    errorType = 'NETWORK';
  } else if (error.message?.includes("EMPTY_RESPONSE")) {
    metrics.errors.empty_response++;
    errorType = 'EMPTY_RESPONSE';
  } else if (error.message?.includes("low-quality") || error.message?.includes("LOW_QUALITY")) {
    metrics.errors.low_quality++;
    errorType = 'LOW_QUALITY';
  } else if (error.message?.includes("PROVIDER_DOWN") || error.message?.includes("503")) {
    metrics.errors.provider_down++;
    errorType = 'PROVIDER_DOWN';
  } else {
    metrics.errors.unknown++;
  }

  // 2. Alerting System
  if (metrics.jobsFailed > 5 && metrics.jobsFailed % 5 === 0) {
     sendAlert(`High failure rate detected (${metrics.jobsFailed} failures). Last error: ${error.message}`);
  }

  const isFatal = error.message?.includes("FATAL_PROVIDER_ERROR");
  const newAttempts = job.attempts + 1;
  const maxRetries = 3;
  const isFinalFailure = isFatal || newAttempts >= maxRetries;
  
  const jitter = Math.floor(Math.random() * 1000); // Step 4 Jitter
  const delayMs = Math.min(60000, 2000 * Math.pow(2, job.attempts)) + jitter; 
  const nextRetryAt = new Date(Date.now() + delayMs).toISOString();

  await addTraceEvent(job.id, `Error: ${error.message} (${isFinalFailure ? 'Permanent Failure' : 'Retrying in ' + Math.round(delayMs/1000) + 's'})`);

  await supabaseAdmin.from('generation_jobs').update({
    status: isFinalFailure ? 'failed' : 'pending',
    attempts: newAttempts,
    attempt_number: newAttempts + 1,
    last_error: error.message,
    last_error_type: errorType,
    error_details: error.stack || null,
    next_retry_at: nextRetryAt,
    duration_ms: startTime ? Date.now() - startTime : null
  }).eq('id', job.id);

  // Synchronize unit status with job failure/retry
  await supabaseAdmin.from('units').update({ 
    status: isFinalFailure ? 'failed' : 'pending' 
  }).eq('id', job.unit_id);

  if (isFinalFailure) {
     console.error(`[Worker] [Job ${job.id}] 💀 Job permanently failed.`);
  }

  recordJobResult(false, job.request_id);
}

// 6. Course Completion Detector (Step 1 & 7)
async function checkCourseCompletion(courseId) {
  // Check units for this course (Step 1 Integrity Check)
  const { data: units, error } = await supabaseAdmin
    .from('units')
    .select('status, content_markdown')
    .eq('course_id', courseId);

  if (error) {
     console.error("Error checking course completion:", error.message);
     return;
  }

  const total = units.length;
  const missingContent = units.filter(u => !u.content_markdown).length;
  const hasSomeContent = units.filter(u => u.content_markdown).length > 0;
  const pendingJobs = units.filter(u => u.status === 'pending' || u.status === 'generating').length;

  // Only finalize if all background jobs are done
  if (pendingJobs === 0) {
    let finalStatus = 'ready_for_review';
    
    if (missingContent > 0) {
      finalStatus = hasSomeContent ? 'partial' : 'failed';
    }

    console.log(`🎉 All units processed for Course ${courseId}! Integrity: ${total - missingContent}/${total}. Status: ${finalStatus}`);
    
    await supabaseAdmin
      .from('courses')
      .update({ generation_status: finalStatus, updated_at: new Date().toISOString() })
      .eq('id', courseId);
  }
}
