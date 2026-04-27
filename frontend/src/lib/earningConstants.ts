/**
 * VPREPARE Earning Engine — Constants
 * 
 * ⚠️ HARD RULE: These values MUST NOT be dynamically changeable.
 * They define the core economic model of the platform.
 * 
 * 1 verified minute = 8 pts (₹0.08)
 * Platform earns = ₹0.12/min
 * Margin = 33%
 */

export const EARNING_CONFIG = {
  /** Points awarded per verified reading minute */
  PTS_PER_VERIFIED_MINUTE: 8,

  /** Minimum quality score (0–1) required to count a minute as verified */
  MIN_QUALITY_THRESHOLD: 0.5,

  /** Weights for each verification signal (must sum to 1.0) */
  SIGNAL_WEIGHTS: {
    camera: 0.30,
    scroll: 0.25,
    tab: 0.25,
    activity: 0.20,
  },

  /** Quiz performance multipliers applied to session total */
  QUIZ_MULTIPLIERS: {
    perfect: 2.0,   // 10/10
    excellent: 1.5,  // 8-9/10
    pass: 1.0,       // 7/10
    fail: 0.5,       // <7/10
  },

  /** Streak-based multipliers */
  STREAK_MULTIPLIERS: {
    30: 1.5,
    14: 1.2,
    7: 1.1,
    default: 1.0,
  },

  /** Anti-cheat limits */
  MAX_PINGS_PER_SESSION: 120,
  MIN_PING_INTERVAL_SECONDS: 50,
  MAX_SESSIONS_PER_DAY: 5,
  PING_INTERVAL_MS: 60_000,

  /** Conversion rate: 1 pt = ₹0.01 */
  INR_PER_POINT: 0.01,
} as const;

/**
 * Get the quiz multiplier for a given score out of 10
 */
export function getQuizMultiplier(score: number): number {
  if (score === 10) return EARNING_CONFIG.QUIZ_MULTIPLIERS.perfect;
  if (score >= 8) return EARNING_CONFIG.QUIZ_MULTIPLIERS.excellent;
  if (score >= 7) return EARNING_CONFIG.QUIZ_MULTIPLIERS.pass;
  return EARNING_CONFIG.QUIZ_MULTIPLIERS.fail;
}

/**
 * Get the streak multiplier for a given streak length
 */
export function getStreakMultiplier(streakDays: number): number {
  if (streakDays >= 30) return EARNING_CONFIG.STREAK_MULTIPLIERS[30];
  if (streakDays >= 14) return EARNING_CONFIG.STREAK_MULTIPLIERS[14];
  if (streakDays >= 7) return EARNING_CONFIG.STREAK_MULTIPLIERS[7];
  return EARNING_CONFIG.STREAK_MULTIPLIERS.default;
}

/**
 * Calculate weighted quality score from 5 signals
 */
export function calculateQualityScore(signals: {
  camera: boolean;
  scroll: boolean;
  tab: boolean;
  activity: boolean;
  time: boolean;
}): number {
  const w = EARNING_CONFIG.SIGNAL_WEIGHTS;
  return (
    (signals.camera ? w.camera : 0) +
    (signals.scroll ? w.scroll : 0) +
    (signals.tab ? w.tab : 0) +
    (signals.activity ? w.activity : 0) +
    // time signal uses the remaining weight (1 - sum of others = 0)
    // but we actually need 5 signals. time replaces a portion:
    // Let's use camera's weight structure: time is a gate, not weighted.
    // If time < 50s, the entire ping is invalid regardless.
    0
  );
  // Note: time_ok is a GATE signal, not weighted. If time_ok is false,
  // the ping should not be sent at all. The quality score is from the
  // 4 weighted signals above.
}
