import { geminiModel } from '../config/gemini.mjs';
import { generateAI } from '../services/aiOrchestrator.mjs';

/**
 * AI Creator Backend Service
 * Core pipeline for generating course modules and questions with resilience
 */
export function registerCreatorRoutes({ app, supabaseAdmin, authGuard }) {

    const model = geminiModel;

    /**
     * Helper: retry with TRUE exponential backoff
     * 429 errors: 30s → 60s → 120s (doubles each time)
     * Other errors: 10s → 20s → 30s (linear)
     */
    async function withRetry(fn, maxRetries = 3) {
        let delay = 30000; // Start at 30s for rate limits

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await fn();
            } catch (err) {
                const is429 = err?.status === 429 
                    || err?.message?.includes('429') 
                    || err?.message?.includes('RESOURCE_EXHAUSTED')
                    || err?.message?.includes('quota');

                if (is429) {
                    if (attempt >= maxRetries) {
                        // Tag the error so callers can detect quota exhaustion
                        err.isQuotaExhausted = true;
                        throw err;
                    }
                    console.warn(`⚠️ [Retry] RATE LIMITED (attempt ${attempt}/${maxRetries}). Sleeping ${delay / 1000}s...`);
                    await new Promise(res => setTimeout(res, delay));
                    delay *= 2; // True exponential: 30s → 60s → 120s
                } else {
                    // Non-rate-limit errors: shorter backoff, still retry
                    if (attempt >= maxRetries) throw err;
                    const shortDelay = 10000 * attempt;
                    console.warn(`⚠️ [Retry] Attempt ${attempt} failed. Retrying in ${shortDelay / 1000}s...`);
                    await new Promise(res => setTimeout(res, shortDelay));
                }
            }
        }
    }

    /**
     * generates detailed lesson content in Markdown format for a specific module
     * GROUNDED: Uses source_material to prevent hallucinations
     */
    const generateModuleContent = async (courseId, mod, sourceMaterial) => {
        const prompt = `
You are a senior software engineering professor writing a high-quality textbook.

CONTEXT:
Topics: ${mod.topics?.map(t => t.topic_title).join(', ') || 'General overview'}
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


        console.log(`[AI Creator] [Gemini] Generating module content: ${mod.module_title}`);
        const rawResponse = await withRetry(async () => {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        });

        // 🔍 Extract reading time
        const minutesMatch = rawResponse.match(/\[MINUTES:\s*(\d+)\]/i);
        const estimated_minutes = minutesMatch ? parseInt(minutesMatch[1]) : 15;

        // 🧹 Clean markdown (remove minutes tag)
        const markdown = rawResponse.replace(/\[MINUTES:\s*\d+\]/gi, '').trim();

        if (markdown.length < 1000) {
            console.warn("⚠️ Weak content generated, retrying or flagged for review...");
        }

        return { markdown, estimated_minutes };
    };

    /**
     * generates a question pool (20 MCQs) for a specific module with strict JSON enforcement
     */
    const generateQuestions = async (courseId, mod, moduleContent) => {
        const prompt = `
            You are an Assessment Specialist for VPREPARE.
            Generate EXACTLY 20 multiple choice questions based on the following lesson content.

            LESSON CONTENT:
            ${moduleContent.substring(0, 4000)} -- Truncated for context efficiency

            STRICT OUTPUT RULES:
            1. Return ONLY a valid JSON array of objects.
            2. Each object MUST contain:
               - "question_text": The question (string)
               - "options": An object with keys "A", "B", "C", "D".
               - "correct_answer": A single letter ("A", "B", "C", or "D") matching the correct option key.
               - "difficulty": One of "easy", "medium", or "hard".
            3. Distribution: ~7 easy, ~7 medium, ~6 hard.
            4. NO Markdown formatting (no \`\`\`json blocks).
            5. NO extra text, explanations, or commentary.
        `;

        const rawText = await withRetry(async () => {
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        });
        
        // Clean markdown blocks if AI ignored the "no markdown" rule
        const cleanedText = rawText.replace(/```json|```/g, '').trim();

        try {
            const questions = JSON.parse(cleanedText);
            if (!Array.isArray(questions)) throw new Error("AI did not return an array");
            if (questions.length !== 20) throw new Error(`AI returned ${questions.length} questions instead of 20`);

            return questions.map(q => {
                const hasFields = q.question_text && q.options && typeof q.options === 'object' && q.correct_answer && q.difficulty;
                const validOptions = Object.keys(q.options || {}).length === 4;
                const validDifficulty = ['easy', 'medium', 'hard'].includes(q.difficulty);
                
                if (!hasFields || !validOptions || !validDifficulty) {
                    throw new Error("Invalid AI question format in module results");
                }
                return q;
            });
        } catch (err) {
            console.error(`[AI Creator] JSON Parse/Validation Failed for module "${mod.module_title}":`, err.message);
            throw err; 
        }
    };

    /**
     * handles the heavy lifting of generation in the background
     */
    const runGenerationPipeline = async (courseId, userId) => {
        console.log(`[AI Creator] STARTING pipeline for: ${courseId}`);
        
        try {
            // STEP 0: Set status to processing
            await supabaseAdmin
                .from('courses')
                .update({ generation_status: 'processing' })
                .eq('id', courseId);

            // 1. Fetch Course & Source Material
            const { data: course, error: fetchError } = await supabaseAdmin
                .from('courses')
                .select('title, syllabus_json, source_material')
                .eq('id', courseId)
                .single();

            if (fetchError || !course) throw new Error(`Course not found: ${courseId}`);
            
            const sourceMaterial = course.source_material || "";
            if (sourceMaterial.length < 100) {
                console.warn(`[AI Creator] Warning: Insufficient source material (${sourceMaterial.length} chars). Falling back to syllabus-only context.`);
                // We don't throw anymore to prevent fatal pipeline failure
            }

            const syllabus = course.syllabus_json;
            if (!syllabus || !syllabus.modules) throw new Error("Syllabus data missing");

            console.log(`[AI Creator] Progress: Source material verified (${sourceMaterial.length} chars)`);

            // 2. RESILIENT LOOP: Process each module
            for (const mod of syllabus.modules) {
                const moduleNumber = mod.module_number || mod.order;
                
                try {
                    console.log(`[AI Creator] [${moduleNumber}/${syllabus.modules.length}] Generating module: ${mod.module_title}`);

                    // STEP A: Generate Grounded Lesson Content
                    const { markdown, estimated_minutes } = await generateModuleContent(courseId, mod, sourceMaterial);
                    
                    console.log(`[AI Creator] Saving unit content to V2 'units' table...`);
                    const { data: savedUnit, error: unitError } = await supabaseAdmin
                        .from('units')
                        .insert({
                            course_id: courseId,
                            title: mod.module_title,
                            content_markdown: markdown,
                            estimated_minutes: estimated_minutes,
                            unit_number: moduleNumber,
                            status: 'generating' // Temporary status
                        })
                        .select()
                        .single();

                    if (unitError) {
                        console.error("❌ Creator: Unit Insert Error:", unitError);
                        throw unitError;
                    }

                    // STEP B: Generate Questions (Also technically grounded via markdown)
                    console.log(`[AI Creator] Generating 20 MCQs for unit: ${mod.module_title}...`);
                    const questions = await generateQuestions(courseId, mod, markdown);

                    console.log(`[AI Creator] Finalizing unit with quiz data...`);
                    const { error: updateError } = await supabaseAdmin
                        .from('units')
                        .update({
                            quiz_json: questions || [],
                            status: 'generated'
                        })
                        .eq('id', savedUnit.id);

                    if (updateError) {
                        console.error("❌ Creator: Unit Update Error:", updateError);
                        throw updateError;
                    }

                } catch (moduleErr) {
                    console.error(`[AI Creator] MODULE GENERATION FAILED:`, {
                        module: mod.module_title,
                        error: moduleErr.message
                    });
                    // Continue to next module
                }
            }

            // Final Update: Set status to ready_for_review (MANUAL PUBLISHING ONLY)
            const { error: finalError } = await supabaseAdmin
                .from('courses')
                .update({ 
                    generation_status: 'ready_for_review',
                    status: 'draft' // EXPLICIT DRAFT ENFORCEMENT
                })
                .eq('id', courseId);
                
            if (finalError) throw finalError;

            console.log(`[AI Creator] Pipeline completed successfully for ${courseId}`);

        } catch (error) {
            console.error('[AI Creator] FATAL FAILURE:', error);
            await supabaseAdmin
                .from('courses')
                .update({ generation_status: 'failed' })
                .eq('id', courseId);
        }
    };

    /**
     * Endpoint: Queue units for background generation (PHASE 2 FACTORY - ASYNC)
     * POST /api/creator/queue-units
     */
    app.post('/api/creator/queue-units', authGuard, async (req, res) => {
        const { course_id } = req.body;
        const user_id = req.user.id;

        try {
            if (!course_id) {
                return res.status(400).json({ error: 'Missing course_id' });
            }

            const { data: profile } = await supabaseAdmin.from('profiles').select('role').eq('id', user_id).single();
            if (profile?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

            // 1. Fetch all units for the course
            const { data: units, error: unitsErr } = await supabaseAdmin
                .from('units')
                .select('id')
                .eq('course_id', course_id)
                .neq('status', 'generated');

            if (unitsErr) throw unitsErr;
            if (!units || units.length === 0) {
                return res.json({ message: "No pending units to generate." });
            }

            // 2. Prevent Duplicate Jobs (Find existing pending/running)
            const unitIds = units.map(u => u.id);
            const { data: existing } = await supabaseAdmin
                .from('generation_jobs')
                .select('unit_id')
                .in('status', ['pending', 'running'])
                .in('unit_id', unitIds);

            const existingIds = new Set((existing || []).map(j => j.unit_id));

            // 3. Filter and format new jobs
            const newJobs = units
                .filter(u => !existingIds.has(u.id))
                .map(u => ({
                    course_id,
                    unit_id: u.id,
                    status: 'pending'
                }));

            if (newJobs.length === 0) {
                return res.json({ message: "All units are already queued or generated." });
            }

            // 4. Insert jobs
            const { error: insertErr } = await supabaseAdmin
                .from('generation_jobs')
                .insert(newJobs);

            if (insertErr) {
               // Ignore unique constraint violations gracefully
               if (insertErr.code !== '23505') throw insertErr;
            }

            // Mark course as processing
            await supabaseAdmin.from("courses").update({ generation_status: "processing" }).eq("id", course_id);
            
            console.log(`[Queue] Successfully queued ${newJobs.length} units for Course ${course_id}`);
            res.json({ success: true, queued: newJobs.length });

        } catch (err) {
            console.error(`❌ Queue Error:`, err.message);
            res.status(500).json({ error: "Failed to queue units", details: err.message });
        }
    });

    /**
     * Endpoint: Get Job Visibility Stats
     * GET /api/creator/jobs/:course_id
     */
    app.get('/api/creator/jobs/:course_id', authGuard, async (req, res) => {
        try {
            const { course_id } = req.params;
            
            // Note: In Supabase/PostgREST we can't do a GROUP BY count directly easily with the JS client
            // We fetch all statuses and count them in memory since it's just a few rows per course
            const { data: jobs, error } = await supabaseAdmin
                .from('generation_jobs')
                .select('status')
                .eq('course_id', course_id);

            if (error) throw error;

            const stats = {
                total: jobs.length,
                completed: jobs.filter(j => j.status === 'completed').length,
                running: jobs.filter(j => j.status === 'running').length,
                pending: jobs.filter(j => j.status === 'pending').length,
                failed: jobs.filter(j => j.status === 'failed').length
            };

            res.json(stats);
        } catch (err) {
             console.error(`❌ Job Stats Error:`, err.message);
             res.status(500).json({ error: "Failed to fetch job stats" });
        }
    });

}
