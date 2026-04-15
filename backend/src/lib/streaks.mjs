const DAY_MS = 24 * 60 * 60 * 1000;

function formatDate(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().split('T')[0];
}

export function calculateStreak(profile, now = new Date()) {
  const today = formatDate(now);
  const yesterday = formatDate(new Date(now.getTime() - DAY_MS));
  const previousStreak = profile.streak ?? profile.streak_days ?? 0;
  const previousLongest = profile.longest_streak ?? previousStreak;
  const currentFreezes = profile.streak_freeze ?? 0;
  const lastStudyDate = profile.last_study_date ?? null;

  let streak = previousStreak;
  let streakFreeze = currentFreezes;
  let freezeConsumed = false;
  let streakAdvanced = false;

  if (!lastStudyDate) {
    streak = 1;
    streakAdvanced = true;
  } else if (lastStudyDate === yesterday) {
    streak = previousStreak + 1;
    streakAdvanced = true;
  } else if (lastStudyDate === today) {
    streak = previousStreak;
  } else if (streakFreeze > 0) {
    streakFreeze -= 1;
    streak = previousStreak;
    freezeConsumed = true;
  } else {
    streak = 1;
    streakAdvanced = true;
  }

  return {
    today,
    streak,
    streakFreeze,
    freezeConsumed,
    streakAdvanced,
    longestStreak: Math.max(streak, previousLongest),
  };
}

export function getStreakBonus(streak) {
  return Math.min(streak * 10, 200);
}
