import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { useUserStore } from '../store/userStore';
import { EARNING_CONFIG } from '../lib/earningConstants';

interface ReadingSignals {
  camera: boolean;
  scroll: boolean;
  tab: boolean;
  activity: boolean;
  time: boolean;
}

interface TrackerState {
  verifiedMinutes: number;
  readingPts: number;
  qualityScore: number;
  isTracking: boolean;
  estimatedInr: number;
  pingCount: number;
  lastPingTime: number | null;
  videoPlaying: boolean;
}

/**
 * useReadingTracker — Core monetization hook
 * 
 * Uses RECURSIVE setTimeout (not setInterval) to prevent:
 * - React Strict Mode double-fires
 * - Timer drift
 * - Duplicate earnings
 * 
 * Collects 5 verification signals every 60s and submits a ping
 * to Supabase via RPC for atomic point increment.
 */
export function useReadingTracker(sessionId: string | null) {
  const { user } = useAuth();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const pingStartTimeRef = useRef<number>(Date.now());

  // Signal tracking refs (mutated in event handlers, read in ping)
  const lastScrollYRef = useRef<number>(0);
  const scrollDeltaRef = useRef<number>(0);
  const tabActiveRef = useRef<boolean>(true);
  const lastActivityRef = useRef<number>(Date.now());
  const tabSwitchedDuringPingRef = useRef<boolean>(false);

  const [state, setState] = useState<TrackerState>({
    verifiedMinutes: 0,
    readingPts: 0,
    qualityScore: 0,
    isTracking: false,
    estimatedInr: 0,
    pingCount: 0,
    lastPingTime: null,
    videoPlaying: false,
  });

  /**
   * Collect the current state of all 5 verification signals
   */
  const collectSignals = useCallback((): ReadingSignals => {
    const now = Date.now();
    const elapsed = (now - pingStartTimeRef.current) / 1000;

    return {
      // Camera: skip for trial MVP (always true)
      camera: true,

      // Scroll: must have scrolled forward since last ping
      scroll: scrollDeltaRef.current > 20,

      // Tab: page must have stayed active (no switches during this ping window)
      tab: tabActiveRef.current && !tabSwitchedDuringPingRef.current,

      // Activity: last mouse/touch/key within 30 seconds OR video is playing
      activity: (now - lastActivityRef.current) < 30_000 || state.videoPlaying,

      // Time: at least 50 seconds of continuous presence
      time: elapsed >= EARNING_CONFIG.MIN_PING_INTERVAL_SECONDS,
    };
  }, []);

  /**
   * Calculate weighted quality score from signals
   */
  const calculateQuality = useCallback((signals: ReadingSignals): number => {
    const w = EARNING_CONFIG.SIGNAL_WEIGHTS;
    return (
      (signals.camera ? w.camera : 0) +
      (signals.scroll ? w.scroll : 0) +
      (signals.tab ? w.tab : 0) +
      (signals.activity ? w.activity : 0)
    );
  }, []);

  /**
   * Send a single verification ping to Supabase
   */
  const sendPing = useCallback(async () => {
    if (!sessionId || !user?.id || !mountedRef.current) return;

    // Enforce max pings per session
    if (state.pingCount >= EARNING_CONFIG.MAX_PINGS_PER_SESSION) return;

    const signals = collectSignals();

    // GATE: time_ok must pass or ping is invalid
    if (!signals.time) return;

    const quality = calculateQuality(signals);
    const isVerified = quality >= EARNING_CONFIG.MIN_QUALITY_THRESHOLD;
    const ptsAwarded = isVerified ? EARNING_CONFIG.PTS_PER_VERIFIED_MINUTE : 0;
    const verifiedMin = isVerified ? 1 : 0;

    try {
      // 1. Log the ping to the audit table
      await supabase.from('reading_pings').insert({
        session_id: sessionId,
        user_id: user.id,
        quality_score: quality,
        camera_ok: signals.camera,
        scroll_ok: signals.scroll,
        tab_ok: signals.tab,
        activity_ok: signals.activity,
        time_ok: signals.time,
        pts_awarded: ptsAwarded,
        verified: isVerified,
      });

      // 2. Atomically increment session progress via RPC
      if (isVerified) {
        await supabase.rpc('increment_reading_progress', {
          p_session_id: sessionId,
          p_verified_min: verifiedMin,
          p_pts: ptsAwarded,
          p_quality: quality,
        });

        // 3. Immediately sync points to Zustand for real-time UX
        useUserStore.getState().addPoints(ptsAwarded);
      }

      // 4. Update local tracker state
      if (mountedRef.current) {
        setState(prev => ({
          ...prev,
          verifiedMinutes: prev.verifiedMinutes + verifiedMin,
          readingPts: prev.readingPts + ptsAwarded,
          qualityScore: prev.pingCount === 0
            ? quality
            : ((prev.qualityScore * prev.pingCount) + quality) / (prev.pingCount + 1),
          pingCount: prev.pingCount + 1,
          estimatedInr: (prev.readingPts + ptsAwarded) * EARNING_CONFIG.INR_PER_POINT,
          lastPingTime: Date.now(),
        }));
      }
    } catch (err) {
      console.error('[ReadingTracker] Ping failed:', err);
    }

    // Reset per-ping tracking
    scrollDeltaRef.current = 0;
    tabSwitchedDuringPingRef.current = false;
    pingStartTimeRef.current = Date.now();
  }, [sessionId, user?.id, state.pingCount, collectSignals, calculateQuality]);

  /**
   * Recursive timer — the heart of the tracker
   */
  const schedulePing = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      if (!mountedRef.current) return;
      await sendPing();
      if (mountedRef.current) {
        schedulePing(); // Recurse
      }
    }, EARNING_CONFIG.PING_INTERVAL_MS);
  }, [sendPing]);

  /**
   * Start tracking
   */
  const startTracking = useCallback(() => {
    if (!sessionId) return;

    mountedRef.current = true;
    pingStartTimeRef.current = Date.now();
    lastActivityRef.current = Date.now();
    scrollDeltaRef.current = 0;
    tabSwitchedDuringPingRef.current = false;

    setState(prev => ({ ...prev, isTracking: true }));
    schedulePing();
  }, [sessionId, schedulePing]);

  /**
   * Stop tracking
   */
  const stopTracking = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setState(prev => ({ ...prev, isTracking: false, videoPlaying: false }));
  }, []);

  const setVideoPlaying = useCallback((playing: boolean) => {
    setState(prev => ({ ...prev, videoPlaying: playing }));
    if (playing) lastActivityRef.current = Date.now();
  }, []);

  const reportActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // ── EVENT LISTENERS ──────────────────────────────────────

  useEffect(() => {
    // Scroll tracking (delta, not absolute position)
    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollYRef.current;
      if (delta > 0) scrollDeltaRef.current += delta; // Only count forward scrolling
      lastScrollYRef.current = currentY;
      lastActivityRef.current = Date.now();
    };

    // Tab visibility
    const handleVisibility = () => {
      if (document.hidden) {
        tabActiveRef.current = false;
        tabSwitchedDuringPingRef.current = true;
      } else {
        tabActiveRef.current = true;
        lastActivityRef.current = Date.now();
      }
    };

    // Mouse/touch/keyboard activity
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('touchstart', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('keydown', handleActivity);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return {
    ...state,
    startTracking,
    stopTracking,
    setVideoPlaying,
    reportActivity,
  };
}
