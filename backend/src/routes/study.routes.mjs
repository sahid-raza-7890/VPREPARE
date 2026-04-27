import { calculateLAI } from '../lib/lai.mjs';
import { calculateStreak, getStreakBonus } from '../lib/streaks.mjs';

function isMissingStudySessionsTable(error) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (
    message.includes("Could not find the table 'public.study_sessions'") ||
    message.includes('relation "public.study_sessions" does not exist') ||
    message.includes('relation "study_sessions" does not exist')
  );
}

// 🧱 MISSION: CLEAN V2 SCHEMA (UNITS-ONLY)
export function registerStudyRoutes({ app, io, supabaseAdmin, authGuard, getProfile, syncProfile, addTransaction }) {
  async function scheduleRevisions(userId, session) {
    const now = new Date();
    // V2: Priority given to unit_id
    const unitId = session.unit_id ?? session.course_id ?? session.lesson_id ?? session.id;
    const unitName = session.unit_name ?? session.lesson_name ?? session.subject_name ?? session.subject ?? 'Revision Topic';
    
    console.log("📥 Scheduling Revisions (V2 Logic):", { userId, unitId, unitName });

    const revisions = [1, 3, 7].map((day) => {
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + day);
      dueDate.setHours(9, 0, 0, 0);
      return {
        user_id: userId,
        unit_id: unitId, // V2 COMPLIANT
        unit_name: unitName, // V2 COMPLIANT
        due_date: dueDate.toISOString(),
        day_num: day,
        completed: false,
      };
    });

    const { error } = await supabaseAdmin.from('revisions').insert(revisions);
    if (error) {
      console.error("❌ REVISIONS DB INSERT ERROR:", error);
      throw error;
    }
  }

  async function getOverallLai(userId) {
    const { data, error } = await supabaseAdmin
      .from('study_sessions')
      .select('lai_score, subject_name, created_at')
      .eq('user_id', userId)
      .gt('lai_score', 0)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      if (isMissingStudySessionsTable(error)) {
        return {
          overall: 0,
          history: [],
        };
      }
      throw error;
    }
    const total = data.reduce((sum, item) => sum + Number(item.lai_score || 0), 0);
    return {
      overall: data.length ? Math.round(total / data.length) : 0,
      history: data,
    };
  }

  app.post('/api/study/start', authGuard, async (req, res) => {
    try {
      const { course_id, subject_name, expected_sec, unit_name, unit_id, revision_day = 0 } = req.body;
      console.log("📥 Study Start Params (V2):", { user_id: req.user.id, course_id, unit_id });

      const { data, error } = await supabaseAdmin
        .from('study_sessions')
        .insert({
          user_id: req.user.id,
          course_id,
          subject_name,
          expected_sec,
          unit_name, // V2 COMPLIANT
          unit_id,   // V2 COMPLIANT
          revision_day,
        })
        .select('*')
        .single();

      if (error) {
        console.error("❌ STUDY START DB ERROR:", error);
        throw error;
      }
      res.json({ session_id: data.id, session: data });
    } catch (error) {
      console.error("❌ STUDY START FATAL ERROR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/study/complete', authGuard, async (req, res) => {
    try {
      const { session_id, quiz_score, duration_sec, scroll_depth = 0, tab_switches = 0 } = req.body;

      if (!Number.isInteger(quiz_score) || quiz_score < 0 || quiz_score > 10) {
        return res.status(400).json({ error: 'quiz_score must be an integer from 0 to 10.' });
      }

      const [profile, sessionRecord] = await Promise.all([
        getProfile(req.user.id),
        supabaseAdmin.from('study_sessions').select('*').eq('id', session_id).eq('user_id', req.user.id).single(),
      ]);

      if (sessionRecord.error || !sessionRecord.data) {
        return res.status(404).json({ error: 'Study session not found.' });
      }

      const quizPassed = quiz_score >= 7;
      const streakState = quizPassed ? calculateStreak(profile) : null;
      const streak = streakState?.streak ?? profile.streak ?? 0;
      const streakBonus = quizPassed ? getStreakBonus(streak) : 0;
      const base = quizPassed ? 150 : 0;
      const perfect = quiz_score === 10 ? 50 : 0;
      const pointsEarned = base + perfect + streakBonus;
      const expectedSec = sessionRecord.data.expected_sec ?? duration_sec ?? 1;
      const laiScore = calculateLAI({
        quizScore: quiz_score,
        timeSpentSec: duration_sec,
        expectedSec,
        scrollDepth: scroll_depth,
        tabSwitches: tab_switches,
        isRevision: Boolean(sessionRecord.data.revision_day),
        revisionDay: sessionRecord.data.revision_day ?? 0,
      });

      const currentPoints = profile.points ?? 0;
      const newPoints = currentPoints + pointsEarned;
      const updates = {
        points: newPoints,
        wallet: newPoints,
        streak: streakState?.streak ?? profile.streak ?? 0,
        streak_days: streakState?.streak ?? profile.streak_days ?? 0,
        last_study_date: streakState?.today ?? profile.last_study_date,
        longest_streak: streakState?.longestStreak ?? profile.longest_streak ?? 0,
        streak_freeze: streakState?.streakFreeze ?? profile.streak_freeze ?? 0,
        total_study_time: (profile.total_study_time ?? 0) + (duration_sec ?? 0),
        updated_at: new Date().toISOString(),
      };

      await Promise.all([
        syncProfile(req.user.id, updates),
        supabaseAdmin
          .from('study_sessions')
          .update({
            quiz_score,
            quiz_percentage: quiz_score * 10,
            time_spent_sec: duration_sec,
            scroll_depth,
            tab_switches,
            lai_score: laiScore,
            completed: true,
            end_time: new Date().toISOString(),
          })
          .eq('id', session_id),
      ]);

      if (base > 0) {
        await addTransaction({
          user_id: req.user.id,
          type: 'earn',
          category: 'quiz',
          points: base + perfect,
          rupees: Number(((base + perfect) / 100).toFixed(2)),
          description: `Quiz pass reward for ${quiz_score}/10.`,
          status: 'completed',
          reference: session_id,
        });
      }
      if (streakBonus > 0) {
        await addTransaction({
          user_id: req.user.id,
          type: 'bonus',
          category: 'streak',
          points: streakBonus,
          rupees: Number((streakBonus / 100).toFixed(2)),
          description: `Streak bonus for ${streak}-day streak.`,
          status: 'completed',
          reference: session_id,
        });
      }

      if (quizPassed) {
        await scheduleRevisions(req.user.id, sessionRecord.data);
        io.emit('activity_feed', {
          message: `${profile.display_name || profile.email} just completed ${sessionRecord.data.subject_name || 'a lesson'}!`,
          pts: pointsEarned,
          time: new Date().toISOString(),
        });
      }

      res.json({
        points_earned: pointsEarned,
        streak: updates.streak,
        quiz_passed: quizPassed,
        new_total: newPoints,
        lai_score: laiScore,
        streak_bonus: streakBonus,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * GET /api/study/revisions
   * V2 REWRITE: Fetch scheduled revisions with joined Unit metadata.
   */
  app.get('/api/study/revisions', authGuard, async (req, res) => {
    try {
      const now = new Date().toISOString();
      const userId = req.user.id;
      
      console.log(`🔍 [V2 REVISION FETCH] User: ${userId} | Time: ${now}`);

      // MISSION: Strict V2 Join on Units table
      const { data, error } = await supabaseAdmin
        .from('revisions')
        .select(`
          *,
          units(*)
        `)
        .eq('user_id', userId)
        .eq('completed', false)
        .lte('due_date', now)
        .order('due_date', { ascending: true })
        .limit(10);

      if (error) {
        console.error("🔥 FATAL REVISIONS DB ERROR:", error);
        return res.status(500).json({ 
          error: error.message, 
          details: error.details, 
          hint: error.hint 
        });
      }

      // MISSION: CLEAN V2 DATA CONTRACT
      // Map joined units data to flattened keys for the frontend
      const sanitizedRevisions = (data || []).map(rev => {
        const unit = Array.isArray(rev.units) ? rev.units[0] : rev.units;
        return {
          ...rev,
          unit_id: rev.unit_id || unit?.id || rev.lesson_id || rev.id,
          unit_name: rev.unit_name || unit?.title || rev.lesson_name || 'Revision Topic',
        };
      });

      return res.json({ 
        revisions: sanitizedRevisions,
        v2: true 
      });

    } catch (error) {
      console.error("🔥 CRITICAL REVISIONS API CRASH:", error);
      return res.status(500).json({ 
        error: "Internal Server Error", 
        message: error.message 
      });
    }
  });

  app.post('/api/study/revision', authGuard, async (req, res) => {
    try {
      const { revision_id, quiz_score, duration_sec = 0, scroll_depth = 100, tab_switches = 0 } = req.body;
      console.log("📥 Revision Post Params (V2):", { user_id: req.user.id, revision_id, quiz_score });

      const revisionQuery = await supabaseAdmin
        .from('revisions')
        .select('*')
        .eq('id', revision_id)
        .eq('user_id', req.user.id)
        .single();

      if (revisionQuery.error || !revisionQuery.data) {
        console.error("❌ REVISION NOT FOUND:", revisionQuery.error);
        return res.status(404).json({ error: 'Revision not found.' });
      }

      const rewardMap = { 1: 80, 3: 120, 7: 200 };
      const pointsEarned = rewardMap[revisionQuery.data.day_num] ?? 0;
      const profile = await getProfile(req.user.id);
      const streakState = calculateStreak(profile);
      const laiScore = calculateLAI({
        quizScore: quiz_score,
        timeSpentSec: duration_sec,
        expectedSec: duration_sec || 1,
        scrollDepth: scroll_depth,
        tabSwitches: tab_switches,
        isRevision: true,
        revisionDay: revisionQuery.data.day_num,
      });

      const newPoints = (profile.points ?? 0) + pointsEarned;
      await Promise.all([
        supabaseAdmin.from('revisions').update({ completed: true, score: quiz_score }).eq('id', revision_id),
        syncProfile(req.user.id, {
          points: newPoints,
          wallet: newPoints,
          streak: streakState.streak,
          streak_days: streakState.streak,
          last_study_date: streakState.today,
          longest_streak: streakState.longestStreak,
          streak_freeze: streakState.streakFreeze,
          updated_at: new Date().toISOString(),
        }),
        supabaseAdmin.from('study_sessions').insert({
          user_id: req.user.id,
          course_id: revisionQuery.data.unit_id,
          unit_id: revisionQuery.data.unit_id,    // V2
          unit_name: revisionQuery.data.unit_name, // V2
          subject_name: revisionQuery.data.unit_name,
          revision_day: revisionQuery.data.day_num,
          quiz_score,
          quiz_percentage: quiz_score * 10,
          time_spent_sec: duration_sec,
          scroll_depth,
          tab_switches,
          lai_score: laiScore,
          completed: true,
          end_time: new Date().toISOString(),
        }),
        addTransaction({
          user_id: req.user.id,
          type: 'earn',
          category: 'revision',
          points: pointsEarned,
          rupees: Number((pointsEarned / 100).toFixed(2)),
          description: `Day ${revisionQuery.data.day_num} revision completed.`,
          status: 'completed',
          reference: revision_id,
        }),
      ]);

      res.json({ points_earned: pointsEarned, lai_score: laiScore, streak: streakState.streak });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/study/history', authGuard, async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('study_sessions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) {
        if (isMissingStudySessionsTable(error)) {
          return res.json({ sessions: [] });
        }
        throw error;
      }
      res.json({ sessions: data });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/study/lai', authGuard, async (req, res) => {
    try {
      const payload = await getOverallLai(req.user.id);
      res.json(payload);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}
