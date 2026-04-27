/**
 * VPREPARE — HTTP Server Bootstrap
 * Loads environment, validates config, and starts the HTTP server with Socket.IO.
 */
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env BEFORE anything else
dotenv.config({ path: resolve(__dirname, '../.env') });

// Validate environment
import { validateEnv } from './config/env.mjs';
validateEnv();

// Import the configured Express app
import { app, supabaseAdmin, corsOrigin, isMissingStudySessionsTable } from './app.mjs';

// Start Background Workers
import { startWorker } from './workers/generationWorker.mjs';
startWorker();

// ─────────────────────────────────────────
// HTTP SERVER + SOCKET.IO
// ─────────────────────────────────────────
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('join', (userId) => {
    socket.join(`user:${userId}`);
  });
});

// Live stats broadcast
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

// ─────────────────────────────────────────
// START
// ─────────────────────────────────────────
const PORT = process.env.PORT || 8080;

httpServer.listen(PORT, () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`🚀 VPREPARE Backend v2.0`);
  console.log(`   Port:    ${PORT}`);
  console.log(`   Health:  http://localhost:${PORT}/health`);
  console.log(`   Mode:    ${process.env.NODE_ENV || 'development'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});
