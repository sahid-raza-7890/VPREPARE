export interface EngagementMetrics {
  scrollPercentage: number;
  activeTime: number;
  totalTime: number;
  checkpointsCompleted: number;
  totalCheckpoints: number;
}

export interface QuizMetrics {
  correctAnswers: number;
  totalQuestions: number;
  averageTime: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface ConsistencyMetrics {
  streakDays: number;
  completionRate: number;
}

export interface RetentionMetrics {
  retentionTestScore: number;
  daysSinceLastTest: number;
}

export function calculateEngagementScore(metrics: EngagementMetrics): number {
  const scrollScore = metrics.scrollPercentage * 0.4;

  const activeTimeRatio = metrics.activeTime / metrics.totalTime;
  const timeScore = Math.min(activeTimeRatio * 100, 100) * 0.4;

  const checkpointRatio = metrics.checkpointsCompleted / metrics.totalCheckpoints;
  const checkpointScore = checkpointRatio * 100 * 0.2;

  const engagementScore = scrollScore + timeScore + checkpointScore;

  return Math.min(Math.round(engagementScore), 100);
}

export function calculateQuizScore(metrics: QuizMetrics): number {
  const accuracy = (metrics.correctAnswers / metrics.totalQuestions) * 100;

  let speedScore = 100;
  if (metrics.averageTime > 30) {
    speedScore = Math.max(0, 100 - (metrics.averageTime - 30) * 2);
  }

  const difficultyMultiplier = {
    easy: 0.8,
    medium: 1.0,
    hard: 1.2,
  }[metrics.difficulty];

  const baseScore = accuracy * 0.7 + speedScore * 0.3;
  const quizScore = Math.min(baseScore * difficultyMultiplier, 100);

  return Math.round(quizScore);
}

export function calculateConsistencyScore(metrics: ConsistencyMetrics): number {
  const streakScore = Math.min(metrics.streakDays * 10, 50);

  const completionScore = metrics.completionRate * 50;

  const consistencyScore = streakScore + completionScore;

  return Math.min(Math.round(consistencyScore), 100);
}

export function calculateRetentionScore(metrics: RetentionMetrics): number {
  let timeDecayFactor = 1.0;
  if (metrics.daysSinceLastTest > 3) {
    timeDecayFactor = Math.max(0.5, 1 - (metrics.daysSinceLastTest - 3) * 0.05);
  }

  const retentionScore = metrics.retentionTestScore * timeDecayFactor;

  return Math.min(Math.round(retentionScore), 100);
}

export interface LAIInputs {
  engagement: number;
  quiz: number;
  consistency: number;
  retention: number;
}

export function calculateLAI(inputs: LAIInputs): number {
  const lai = (inputs.engagement + inputs.quiz + inputs.consistency + inputs.retention) / 4;

  return Math.round(lai);
}

export function getTierFromLAI(lai: number): 'Bronze' | 'Silver' | 'Gold' | 'Platinum' {
  if (lai >= 90) return 'Platinum';
  if (lai >= 75) return 'Gold';
  if (lai >= 60) return 'Silver';
  return 'Bronze';
}

export function getRewardCoins(lai: number): number {
  return Math.round(lai * 1.0);
}
