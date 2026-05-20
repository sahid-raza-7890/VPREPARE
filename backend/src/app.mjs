/**
 * VPREPARE — Express Application Setup
 * Security-hardened with Helmet, strict CORS, rate limiting, and global error handling.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.mjs';
import { globalLimiter, aiLimiter, adminReadLimiter } from './middleware/rateLimiter.mjs';

import { errorHandler } from './middleware/errorHandler.mjs';
import { createAuthGuard, getProfile, syncProfile, addTransaction } from './middleware/authGuard.mjs';
import { supabaseAdmin } from './config/supabase.mjs';

// Route registrations
import { registerStudyRoutes } from './routes/study.routes.mjs';
import { registerWalletRoutes } from './routes/wallet.routes.mjs';
import { registerCashfreeWebhook } from './routes/webhooks.routes.mjs';
import { registerCurriculumRoutes } from './routes/curriculum.routes.mjs';
import { registerLessonRoutes } from './routes/lessons.routes.mjs';
import { registerCreatorRoutes } from './routes/creator.routes.mjs';
import { registerCourseRoutes } from './routes/courses.routes.mjs';

const app = express();

// ─────────────────────────────────────────
// SECURITY MIDDLEWARE
// ─────────────────────────────────────────

// Trust proxy (required for Railway / cloud deployments behind reverse proxies)
app.set('trust proxy', 1);

// Helmet: Secure HTTP headers against common vulnerabilities
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // Disabled for SPA compatibility
}));

// CORS: Strict origin checking
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(config.frontendUrl
    ? config.frontendUrl.split(',').map(o => o.trim())
    : []),
].filter(Boolean);

console.log('[Security] Allowed CORS Origins:', allowedOrigins);

function corsOrigin(origin, callback) {
  if (!origin) {
    callback(null, true);
    return;
  }

  // Allow any localhost in development
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
    callback(null, true);
    return;
  }

  if (allowedOrigins.includes(origin)) {
    callback(null, true);
    return;
  }

  console.warn(`[CORS] Access denied for origin: ${origin}`);
  callback(new Error(`Not allowed by CORS: ${origin}`));
}

app.use(cors({ origin: corsOrigin, credentials: true }));

// Body parser
app.use(express.json({
  limit: '2mb',
  verify: (req, _res, buffer) => {
    req.rawBody = buffer.toString('utf8');
  },
}));

// Global rate limiter
app.use(globalLimiter);

// AI limiter only on curriculum (actual AI generation)
app.use('/api/curriculum', aiLimiter);

// Admin read endpoints: generous limits so dashboard polling works
app.use('/api/creator/metrics', adminReadLimiter);
app.use('/api/creator/provider-health', adminReadLimiter);
app.use('/api/creator/worker-health', adminReadLimiter);
app.use('/api/creator/jobs', adminReadLimiter);
app.use('/api/creator/job', adminReadLimiter);

// Action endpoints: stricter AI limiter
app.use('/api/creator/queue-units', aiLimiter);
app.use('/api/creator/retry-failed', aiLimiter);

// ─────────────────────────────────────────
// DEPENDENCY INJECTION
// ─────────────────────────────────────────
const authGuard = createAuthGuard(supabaseAdmin);

const deps = {
  app,
  supabaseAdmin,
  authGuard,
  getProfile: (userId) => getProfile(supabaseAdmin, userId),
  syncProfile: (userId, values) => syncProfile(supabaseAdmin, userId, values),
  addTransaction: (entry) => addTransaction(supabaseAdmin, entry),
};

// ─────────────────────────────────────────
// ROUTE REGISTRATION
// ─────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

registerStudyRoutes(deps);
registerWalletRoutes(deps);
registerCashfreeWebhook(deps);
registerCurriculumRoutes(deps);
registerLessonRoutes(deps);
registerCreatorRoutes(deps);
registerCourseRoutes(deps);

// ─────────────────────────────────────────
// INLINE ROUTES (User Profile, Leaderboard)
// ─────────────────────────────────────────

function isMissingStudySessionsTable(error) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (
    message.includes("Could not find the table 'public.study_sessions'") ||
    message.includes('relation "public.study_sessions" does not exist') ||
    message.includes('relation "study_sessions" does not exist')
  );
}

app.get('/api/user/me', authGuard, async (req, res) => {
  try {
    const profile = await deps.getProfile(req.user.id);
    const laiQuery = await supabaseAdmin
      .from('study_sessions')
      .select('lai_score')
      .eq('user_id', req.user.id)
      .gt('lai_score', 0)
      .order('created_at', { ascending: false })
      .limit(30);
    if (laiQuery.error && !isMissingStudySessionsTable(laiQuery.error)) {
      throw laiQuery.error;
    }
    const overall =
      laiQuery.data && laiQuery.data.length
        ? Math.round(laiQuery.data.reduce((sum, row) => sum + Number(row.lai_score || 0), 0) / laiQuery.data.length)
        : 0;
    res.json({ profile, overall_lai: overall });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/user/me', authGuard, async (req, res) => {
  try {
    const allowed = ['display_name', 'kyc_name', 'kyc_phone'];
    const payload = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    const profile = await deps.syncProfile(req.user.id, payload);
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/user/kyc', authGuard, async (req, res) => {
  try {
    const { kyc_name, kyc_phone } = req.body;
    const profile = await deps.syncProfile(req.user.id, {
      kyc_name,
      kyc_phone,
      kyc_verified: true,
      updated_at: new Date().toISOString(),
    });
    res.json({ profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/user/leaderboard', authGuard, async (_req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id,email,display_name,points,streak,longest_streak')
      .order('points', { ascending: false })
      .limit(50);
    if (error) throw error;
    res.json({ leaders: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/', (req, res) => {
  res.send('VPREPARE Backend v2.0 — Running');
});

// ─────────────────────────────────────────
// GLOBAL ERROR HANDLER (Must be LAST)
// ─────────────────────────────────────────
app.use(errorHandler);

export { app, supabaseAdmin, corsOrigin, isMissingStudySessionsTable };
