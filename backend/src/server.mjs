import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { supabaseAdmin } from './lib/supabase.mjs';
import { requireAuth, getProfile, syncProfile, addTransaction } from './lib/auth.mjs';
import { registerStudyRoutes } from '../routes/study.js';
import { registerWalletRoutes } from '../routes/wallet.js';
import { registerCashfreeWebhook } from '../webhooks/cashfree.js';

const app = express();
const httpServer = createServer(app);
const allowedOrigins = [
  "http://localhost:5173",
  "https://project2-production-6aa3.up.railway.app",
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(o => o.trim())
    : []),
].filter(Boolean);

function matchesAllowedOrigin(origin, allowedOrigin) {
  if (allowedOrigin === '*') return true;
  if (!allowedOrigin.includes('*')) return origin === allowedOrigin;

  const escapedPattern = allowedOrigin.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escapedPattern}$`).test(origin);
}

function corsOrigin(origin, callback) {
  if (!origin) {
    callback(null, true);
    return;
  }

  if (allowedOrigins.includes(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error(`Not allowed by CORS: ${origin}`));
}

function isMissingStudySessionsTable(error) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (
    message.includes("Could not find the table 'public.study_sessions'") ||
    message.includes('relation "public.study_sessions" does not exist') ||
    message.includes('relation "study_sessions" does not exist')
  );
}

const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
);
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buffer) => {
      req.rawBody = buffer.toString('utf8');
    },
  }),
);

const authGuard = (req, res, next) => requireAuth(req, res, next, supabaseAdmin);
const deps = {
  app,
  io,
  supabaseAdmin,
  authGuard,
  getProfile: (userId) => getProfile(supabaseAdmin, userId),
  syncProfile: (userId, values) => syncProfile(supabaseAdmin, userId, values),
  addTransaction: (entry) => addTransaction(supabaseAdmin, entry),
};

io.on('connection', (socket) => {
  socket.on('join', (userId) => {
    socket.join(`user:${userId}`);
  });
});

setInterval(async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const profilesQuery = supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('last_study_date', today);
    const sessionsQuery = await supabaseAdmin
      .from('study_sessions')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', new Date(Date.now() - 86400000).toISOString());
    const profilesResult = await profilesQuery;

    io.emit('live_stats', {
      studying_now: profilesResult.count || 0,
      sessions_today: isMissingStudySessionsTable(sessionsQuery.error) ? 0 : sessionsQuery.count || 0,
    });
  } catch (error) {
    console.error('live_stats emission failed', error);
  }
}, 15000);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

registerStudyRoutes(deps);
registerWalletRoutes(deps);
registerCashfreeWebhook(deps);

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
 
app.get("/", (req, res) => {
  res.send("Bakend is running successfully");
});

const PORT = process.env.PORT || 8080;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
