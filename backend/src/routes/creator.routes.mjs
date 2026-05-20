import { geminiModel } from '../config/gemini.mjs';
import { generateAI, metrics as orchestratorMetrics, providerHealth } from '../services/aiOrchestrator.mjs';
import { metrics } from '../workers/generationWorker.mjs';

/**
 * AI Creator Backend Service
 * Core pipeline for generating course modules and questions with resilience
 */
export function registerCreatorRoutes({ app, supabaseAdmin, authGuard }) {
    const adminGuard = async (req, res, next) => {
        try {
            const { data: profile } = await supabaseAdmin.from('profiles').select('role').eq('id', req.user.id).single();
            if (profile?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
            next();
        } catch (err) {
            res.status(403).json({ error: 'Forbidden' });
        }
    };

    const adminActionThrottle = async (userId, actionName, limit = 20) => {
        const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
        const { count } = await supabaseAdmin
            .from('admin_actions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('action', actionName)
            .gte('created_at', oneHourAgo);
        
        if (count && count >= limit) {
            throw new Error(`Admin rate limit exceeded for ${actionName}. Max ${limit}/hour.`);
        }
    };

    const model = geminiModel;
    const queueCooldowns = new Map();

    /**
     * Endpoint: Queue units for background generation (PHASE 2 FACTORY - ASYNC)
     * POST /api/creator/queue-units
     */
    app.post('/api/creator/queue-units', authGuard, adminGuard, async (req, res) => {
        const { course_id, priority = 0, idempotency_key } = req.body;
        const user_id = req.user.id;

        try {
            if (!course_id) {
                return res.status(400).json({ error: 'Missing course_id' });
            }

            // 1. Per-Admin Rate Limit (20 requests per hour)
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
            const { count: recentActions } = await supabaseAdmin
                .from('admin_actions')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user_id)
                .eq('action', 'queue')
                .gte('created_at', oneHourAgo);

            if (recentActions && recentActions >= 20) {
                return res.status(429).json({ error: "Hourly quota exceeded (Max 20 queues per hour per admin)" });
            }

            // 2. Course Size Limit (Max 30 units)
            const { data: totalUnits, error: unitError } = await supabaseAdmin
                .from('units')
                .select('id')
                .eq('course_id', course_id);
            
            if (unitError || (totalUnits && totalUnits.length > 30)) {
                return res.status(400).json({ error: "Course too large (Max 30 units for beta processing)" });
            }

            // 3. Idempotency Check (Prevents double clicks)
            if (idempotency_key) {
                const { data: existingAction } = await supabaseAdmin
                    .from('admin_actions')
                    .select('id')
                    .eq('metadata->>idempotency_key', idempotency_key)
                    .single();
                if (existingAction) return res.json({ success: true, message: "Duplicate request ignored" });
            }

            // Log Action
            await supabaseAdmin.from('admin_actions').insert({
                user_id,
                action: 'queue',
                course_id,
                metadata: { idempotency_key }
            });

            // 0a. Backpressure Control (Limit total pending jobs)
            const { count: pendingJobs } = await supabaseAdmin
                .from('generation_jobs')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'pending');
            
            if (pendingJobs > 100) {
                return res.status(429).json({ error: "System queue overloaded. Please try again later." });
            }

            // 0b. Rate Limit Guard (10s per course)
            const lastRun = queueCooldowns.get(course_id);
            if (lastRun && Date.now() - lastRun < 10000) {
              return res.status(429).json({ error: "Generation cooldown active. Please wait 10s." });
            }
            queueCooldowns.set(course_id, Date.now());

            console.log(`[ADMIN] User ${user_id} requested generation for Course ${course_id}`);

            // 1. Fetch all units for the course
            const { data: pendingUnits, error: pendingUnitsErr } = await supabaseAdmin
                .from('units')
                .select('id')
                .eq('course_id', course_id)
                .neq('status', 'generated');

            if (pendingUnitsErr) throw pendingUnitsErr;
            if (!pendingUnits || pendingUnits.length === 0) {
                return res.json({ message: "No pending units to generate." });
            }

            // 1b. Safety: Course Size Limit (Abuse protection - Step 2 Beta Soft Limit)
            if (pendingUnits.length > 30) {
                return res.status(400).json({ error: "Course too large for Beta (Max 30 units per course)." });
            }

            // 2. Prevent Duplicate Jobs (Find existing pending/running)
            const unitIds = pendingUnits.map(u => u.id);
            const { data: existing } = await supabaseAdmin
                .from('generation_jobs')
                .select('unit_id')
                .in('status', ['pending', 'running'])
                .in('unit_id', unitIds);

            const existingIds = new Set((existing || []).map(j => j.unit_id));

            // 3. Filter and format new jobs (Priority Clamping)
            const safePriority = Math.min(10, Math.max(0, parseInt(priority) || 0));

            const newJobs = pendingUnits
                .filter(u => !existingIds.has(u.id))
                .map(u => ({
                    course_id,
                    unit_id: u.id,
                    status: 'pending',
                    priority: safePriority
                }));

            if (newJobs.length === 0) {
                return res.json({ message: "All units are already queued or generated." });
            }

            // 4. Insert jobs
            const { error: insertErr } = await supabaseAdmin
                .from('generation_jobs')
                .insert(newJobs);

            if (insertErr) {
               if (insertErr.code !== '23505') throw insertErr;
            }

            await supabaseAdmin.from("courses").update({ generation_status: "processing" }).eq("id", course_id);
            
            console.log(`[Queue] Successfully queued ${newJobs.length} units for Course ${course_id}`);
            res.json({ success: true, queued: newJobs.length });

        } catch (err) {
            console.error(`❌ Queue Error:`, err.message);
            res.status(500).json({ error: "Failed to queue units", details: err.message });
        }
    });

    /**
     * Endpoint: Retry Failed Units
     * POST /api/creator/retry-failed
     */
    app.post('/api/creator/retry-failed', authGuard, adminGuard, async (req, res) => {
        const { course_id } = req.body;
        const user_id = req.user.id;

        try {
            if (!course_id) return res.status(400).json({ error: "Missing course_id" });

            console.log(`[ADMIN] User ${user_id} triggered Retry Failed for Course ${course_id}`);

            await supabaseAdmin.from('admin_actions').insert({
                user_id,
                action: 'retry',
                course_id
            });

            await supabaseAdmin
                .from('generation_jobs')
                .update({ status: 'pending', attempts: 0, next_retry_at: new Date().toISOString() })
                .eq('course_id', course_id)
                .eq('status', 'failed');

            await supabaseAdmin
                .from('units')
                .update({ status: 'pending' })
                .eq('course_id', course_id)
                .eq('status', 'failed');

            await supabaseAdmin.from("courses").update({ generation_status: "processing" }).eq("id", course_id);

            res.json({ success: true });
        } catch (err) {
            console.error("❌ Retry Error:", err.message);
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Clear Stuck Jobs (Emergency Reset)
     * POST /api/creator/clear-stuck
     */
    app.post('/api/creator/clear-stuck', authGuard, adminGuard, async (req, res) => {
        try {
            console.log(`[ADMIN] User ${req.user.id} triggered Emergency Clear Stuck Jobs`);

            await supabaseAdmin.from('admin_actions').insert({
                user_id: req.user.id,
                action: 'clear',
            });

            const { data, error } = await supabaseAdmin
                .from('generation_jobs')
                .update({ status: 'pending' })
                .eq('status', 'running')
                .select('id');

            if (error) throw error;
            res.json({ success: true, cleared: data?.length || 0 });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Get Metrics
     * GET /api/creator/metrics
     */
    app.get('/api/creator/metrics', authGuard, adminGuard, async (req, res) => {
        try {
            const uptime = Math.floor((Date.now() - metrics.startTime) / 1000);
            const avgTime = metrics.jobsProcessed > 0 
                ? Math.round(metrics.totalGenerationTimeMs / metrics.jobsProcessed / 1000) 
                : 0;

            // Import AI Orchestrator metrics
            const aiMetrics = orchestratorMetrics;
            
            // REAL COST ENGINE
            const COST = { Gemini: 0.000, OpenRouter: 0.000, Ollama: 0.000 };
            const realCostUsd = (aiMetrics.geminiRequests * COST.Gemini) + (aiMetrics.openrouterRequests * COST.OpenRouter);
            const avgCostPerRequest = 0.0005; // Base heuristic for savings
            const estimatedSaved = (aiMetrics.cacheHits * avgCostPerRequest).toFixed(4);

            // Fetch System State
            const { data: stateData } = await supabaseAdmin.from('system_state').select('value').eq('key', 'ai_enabled').single();
            const aiEnabled = stateData?.value !== 'false';

            // 💰 COST ENGINE UPGRADE (Step 5)
            const coursesCount = await supabaseAdmin.from('courses').select('id', { count: 'exact', head: true });
            const unitsCount = await supabaseAdmin.from('units').select('id', { count: 'exact', head: true });
            
            const costPerCourse = coursesCount.count ? (realCostUsd / coursesCount.count).toFixed(3) : 0;
            const avgCostPerUnit = unitsCount.count ? (realCostUsd / unitsCount.count).toFixed(4) : 0;

            const successCount = metrics.successHistory.filter(s => s === true).length;
            const successRate = metrics.successHistory.length > 0 
                ? (successCount / metrics.successHistory.length) * 100 
                : 100;

            const failuresByType = {
              QUOTA: metrics.errors.quota,
              TIMEOUT: metrics.errors.timeout,
              INVALID_KEY: metrics.errors.invalid_key,
              NETWORK: metrics.errors.network,
              EMPTY_RESPONSE: metrics.errors.empty_response,
              LOW_QUALITY: metrics.errors.low_quality,
              PROVIDER_DOWN: metrics.errors.provider_down,
              UNKNOWN: metrics.errors.unknown
            };

            // Check Worker Health & Throughput (Step 1 & 2)
            const { data: workers } = await supabaseAdmin
              .from('worker_health')
              .select('*')
              .gte('last_seen', new Date(Date.now() - 60000).toISOString());
            
            let workerStatus = (workers && workers.length > 0) ? 'HEALTHY' : 'CRITICAL';
            
            // Throughput check: No job completed in 120s?
            const { count: pendingCount } = await supabaseAdmin.from('generation_jobs').select('id', { count: 'exact', head: true }).eq('status', 'pending');
            const hasRecentThroughput = workers?.some(w => w.last_job_at && new Date(w.last_job_at).getTime() > Date.now() - 120000);
            
            if (workerStatus === 'HEALTHY' && pendingCount > 0 && !hasRecentThroughput) {
              workerStatus = 'DEGRADED';
            }

            res.json({
                ...metrics,
                success_rate: successRate.toFixed(1),
                ai_enabled: aiEnabled,
                worker_system_status: workerStatus,
                real_api_calls: aiMetrics.geminiRequests + aiMetrics.openrouterRequests,
                failures_by_type: failuresByType,
                avg_duration: avgTime,
                estimated_cost_usd: realCostUsd.toFixed(4),
                estimated_savings_usd: estimatedSaved,
                effective_cost_per_unit: metrics.jobsProcessed > 0 ? (realCostUsd / metrics.jobsProcessed).toFixed(4) : 0,
                ai_orchestrator: {
                  ...aiMetrics,
                  cost_per_course: costPerCourse,
                  avg_cost_per_unit: avgCostPerUnit
                },
                uptime_seconds: uptime,
                jobs_per_minute: metrics.jobsProcessed > 0 ? (metrics.jobsProcessed / (uptime / 60)).toFixed(2) : 0
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Provider Health (Step 2 Visibility)
     * GET /api/creator/provider-health
     */
    app.get('/api/creator/provider-health', authGuard, adminGuard, async (req, res) => {
        try {
            const health = {};
            for (const [name, data] of Object.entries(providerHealth)) {
                const now = Date.now();
                const disabled = data.disabledUntil && now < data.disabledUntil;
                health[name] = {
                    status: disabled ? 'cooling_down' : data.status,
                    minutes_left: disabled ? Math.ceil((data.disabledUntil - now) / 60000) : 0,
                    failures: data.failures.length,
                    avg_response_ms: data.responseTimes.length > 0 
                        ? Math.round(data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length)
                        : 0
                };
            }
            res.json(health);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Emergency Stop (Disable AI Globally)
     * POST /api/creator/emergency-stop
     */
    app.post('/api/creator/emergency-stop', authGuard, adminGuard, async (req, res) => {
        try {
            await supabaseAdmin.from('system_state').upsert({ key: 'ai_enabled', value: 'false' });
            await supabaseAdmin.from('admin_actions').insert({ user_id: req.user.id, action: 'emergency_stop' });
            res.json({ success: true, message: "AI Pipeline DISABLED" });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Resume AI Pipeline
     * POST /api/creator/resume
     */
    app.post('/api/creator/resume', authGuard, adminGuard, async (req, res) => {
        try {
            await supabaseAdmin.from('system_state').upsert({ key: 'ai_enabled', value: 'true' });
            await supabaseAdmin.from('admin_actions').insert({ user_id: req.user.id, action: 'resume' });
            res.json({ success: true, message: "AI Pipeline ENABLED" });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Reset Course (Hard clear jobs/units)
     * POST /api/creator/reset-course/:id
     */
    app.post('/api/creator/reset-course/:id', authGuard, adminGuard, async (req, res) => {
        const course_id = req.params.id;
        try {
            await supabaseAdmin.from('generation_jobs').delete().eq('course_id', course_id);
            await supabaseAdmin.from('units').update({ status: 'pending', content_markdown: null, quiz_json: null }).eq('course_id', course_id);
            await supabaseAdmin.from('courses').update({ generation_status: 'draft' }).eq('id', course_id);
            await supabaseAdmin.from('admin_actions').insert({ user_id: req.user.id, action: 'reset_course', course_id });
            res.json({ success: true, message: "Course reset successfully" });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Get Job Visibility Stats
     * GET /api/creator/jobs/:course_id
     */
    app.get('/api/creator/jobs/:course_id', authGuard, async (req, res) => {
        try {
            const { course_id } = req.params;
            const { data: units, error: unitError } = await supabaseAdmin
                .from('units')
                .select('status')
                .eq('course_id', course_id);

            if (unitError) throw unitError;

            const { data: jobs } = await supabaseAdmin
                .from('generation_jobs')
                .select('status')
                .eq('course_id', course_id);

            const stats = {
                total: units.length,
                completed: units.filter(u => u.status === 'generated').length,
                running: (jobs || []).filter(j => j.status === 'running').length,
                pending: units.filter(u => u.status === 'pending').length,
                failed: units.filter(u => u.status === 'failed').length
            };

            res.json(stats);
        } catch (err) {
             console.error(`❌ Job Stats Error:`, err.message);
             res.status(500).json({ error: "Failed to fetch job stats" });
        }
    });

    /**
     * Endpoint: Worker Health (Global Heartbeat)
     * GET /api/creator/worker-health
     */
    app.get('/api/creator/worker-health', authGuard, adminGuard, async (req, res) => {
        try {
            const { data, error } = await supabaseAdmin.from('generation_jobs').select('status');
            if (error) throw error;

            const stats = {
                pending: data.filter(j => j.status === 'pending').length,
                running: data.filter(j => j.status === 'running').length,
                completed: data.filter(j => j.status === 'completed').length,
                failed: data.filter(j => j.status === 'failed').length,
            };

            res.json(stats);
        } catch (err) {
            console.error("❌ Worker Health Error:", err);
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Job Trace (Step 5 Debuggability)
     * GET /api/creator/job/:request_id
     */
    app.get('/api/creator/job/:request_id', authGuard, adminGuard, async (req, res) => {
        try {
            const { data, error } = await supabaseAdmin
                .from('generation_jobs')
                .select('*')
                .eq('request_id', req.params.request_id)
                .single();
            if (error) throw error;
            res.json(data);
        } catch (err) {
            res.status(404).json({ error: 'Job trace not found' });
        }
    });

    /**
     * Endpoint: Force Mark Completed (Step 7 Override)
     * POST /api/creator/force-complete/:unit_id
     */
    app.post('/api/creator/force-complete/:unit_id', authGuard, adminGuard, async (req, res) => {
        try {
            await adminActionThrottle(req.user.id, 'force_complete', 10);
            const { unit_id } = req.params;
            const { reason } = req.body;
            
            if (!reason) {
                return res.status(400).json({ error: "Override reason required for safety" });
            }

            const { data: unit } = await supabaseAdmin.from('units').select('content_markdown').eq('id', unit_id).single();
            const content = unit?.content_markdown || `# MANUAL OVERRIDE\nReason: ${reason}`;

            await supabaseAdmin.from('units').update({ 
                status: 'generated', 
                content_markdown: content
            }).eq('id', unit_id);
            
            await supabaseAdmin.from('generation_jobs').update({ status: 'completed' }).eq('unit_id', unit_id);
            
            await supabaseAdmin.from('admin_actions').insert({ 
                user_id: req.user.id, 
                action: 'force_complete', 
                unit_id,
                metadata: { reason }
            });
            
            res.json({ success: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    /**
     * Endpoint: Force Fail Unit (Step 7 Override)
     * POST /api/creator/force-fail/:unit_id
     */
    app.post('/api/creator/force-fail/:unit_id', authGuard, adminGuard, async (req, res) => {
        try {
            await adminActionThrottle(req.user.id, 'force_fail', 10);
            const { unit_id } = req.params;
            const { reason } = req.body;

            if (!reason) {
                return res.status(400).json({ error: "Override reason required for safety" });
            }

            await supabaseAdmin.from('units').update({ status: 'failed' }).eq('id', unit_id);
            await supabaseAdmin.from('generation_jobs').update({ status: 'failed' }).eq('unit_id', unit_id);
            
            await supabaseAdmin.from('admin_actions').insert({ 
                user_id: req.user.id, 
                action: 'force_fail', 
                unit_id,
                metadata: { reason }
            });
            
            res.json({ success: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
}

