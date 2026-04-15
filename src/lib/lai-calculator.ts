export interface LAIInput {
  quizScore: number;
  timeSpentSec: number;
  expectedSec: number;
  scrollDepth: number;
  tabSwitches: number;
  isRevision?: boolean;
  revisionDay?: number;
}

export function calculateLAI({
  quizScore,
  timeSpentSec,
  expectedSec,
  scrollDepth,
  tabSwitches,
  isRevision = false,
  revisionDay = 0,
}: LAIInput): number {
  const quizComponent = (quizScore / 10) * 40;
  const timeRatio = Math.min(timeSpentSec / Math.max(expectedSec, 1), 1);
  const scrollScore = Math.min(Math.max(scrollDepth, 0), 100) / 100;
  const engagementComponent = (timeRatio * 0.6 + scrollScore * 0.4) * 30;
  const penalty = Math.min(tabSwitches * 5, 20);
  const integrityComponent = 20 - penalty;

  let revisionBonus = 0;
  if (isRevision) {
    revisionBonus = revisionDay === 7 ? 10 : revisionDay === 3 ? 7 : revisionDay === 1 ? 4 : 0;
  }

  const raw = quizComponent + engagementComponent + integrityComponent + revisionBonus;
  return Math.min(Math.round(raw), 100);
}

export function getRewardCoins(lai: number): number {
  if (lai >= 90) return 200;
  if (lai >= 75) return 150;
  if (lai >= 60) return 100;
  if (lai >= 50) return 75;
  return 0;
}
