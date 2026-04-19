import React from 'react';
import { EARNING_CONFIG } from '../lib/earningConstants';

interface EarningBreakdownProps {
  readingPts: number;
  verifiedMinutes: number;
  qualityScore: number;
  quizScore: number;
  quizMultiplier: number;
  streakMultiplier: number;
  streakDays: number;
}

/**
 * EarningBreakdown — Stripe/Razorpay receipt-style earning summary
 * Shown after quiz completion to display final earnings calculation.
 */
export const EarningBreakdown: React.FC<EarningBreakdownProps> = ({
  readingPts,
  verifiedMinutes,
  qualityScore,
  quizScore,
  quizMultiplier,
  streakMultiplier,
  streakDays,
}) => {
  const finalPts = Math.floor(readingPts * quizMultiplier * streakMultiplier);
  const estimatedInr = (finalPts * EARNING_CONFIG.INR_PER_POINT).toFixed(2);

  return (
    <div className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-6 sm:p-8 mt-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-lg">💰</div>
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-widest">Earning Receipt</h3>
          <p className="text-[10px] text-gray-500 font-bold">Session breakdown</p>
        </div>
      </div>

      {/* Line items */}
      <div className="space-y-3">
        {/* Base Reading */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-base">📖</span>
            <div>
              <p className="text-sm font-bold text-white">Reading Points</p>
              <p className="text-[10px] text-gray-500 font-bold">{verifiedMinutes} verified min × {EARNING_CONFIG.PTS_PER_VERIFIED_MINUTE} pts</p>
            </div>
          </div>
          <span className="text-sm font-black text-white">{readingPts} pts</span>
        </div>

        {/* Quality Score */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-base">🎯</span>
            <div>
              <p className="text-sm font-bold text-white">Avg Quality Score</p>
              <p className="text-[10px] text-gray-500 font-bold">Engagement + Focus metrics</p>
            </div>
          </div>
          <span className={`text-sm font-black ${qualityScore >= 0.7 ? 'text-emerald-400' : qualityScore >= 0.5 ? 'text-amber-400' : 'text-red-400'}`}>
            {(qualityScore * 100).toFixed(0)}%
          </span>
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-white/10 my-4" />

        {/* Quiz Multiplier */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-base">🧠</span>
            <div>
              <p className="text-sm font-bold text-white">Quiz Multiplier</p>
              <p className="text-[10px] text-gray-500 font-bold">Score: {quizScore}/10</p>
            </div>
          </div>
          <span className={`text-sm font-black ${quizMultiplier >= 1.5 ? 'text-emerald-400' : quizMultiplier >= 1.0 ? 'text-white' : 'text-red-400'}`}>
            ×{quizMultiplier.toFixed(1)}
          </span>
        </div>

        {/* Streak Multiplier */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-base">🔥</span>
            <div>
              <p className="text-sm font-bold text-white">Streak Multiplier</p>
              <p className="text-[10px] text-gray-500 font-bold">{streakDays}-day streak</p>
            </div>
          </div>
          <span className={`text-sm font-black ${streakMultiplier > 1.0 ? 'text-emerald-400' : 'text-white'}`}>
            ×{streakMultiplier.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Total */}
      <div className="mt-6 pt-4 border-t border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Total Earned</p>
            <p className="text-[10px] text-gray-600 font-bold mt-0.5">
              {readingPts} × {quizMultiplier.toFixed(1)} × {streakMultiplier.toFixed(1)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black text-emerald-400">{finalPts} pts</p>
            <p className="text-xs font-bold text-emerald-400/60">≈ ₹{estimatedInr}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
