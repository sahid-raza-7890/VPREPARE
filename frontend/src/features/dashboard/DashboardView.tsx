import React, { useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useWalletData } from '../../hooks/useWalletData';
import { useEarningStats } from '../../hooks/useEarningStats';
import { useUserStore, calculateOverallLai } from '../../store/userStore';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
  setShowCalendarModal: React.Dispatch<React.SetStateAction<boolean>>;
}

function laiColor(value: number) {
  if (value >= 75) return 'text-emerald-400';
  if (value >= 50) return 'text-amber-400';
  return 'text-rose-400';
}

function laiBarColor(value: number) {
  if (value >= 80) return 'bg-emerald-500';
  if (value >= 60) return 'bg-blue-500';
  if (value >= 40) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function DashboardView({ setActiveTab, setShowCalendarModal }: DashboardViewProps) {
  const { profile, user } = useAuth();
  const { wallet, error: walletError } = useWalletData();
  const { weeklyPoints, isLoading, error } = useDashboardData();
  const { 
    totalVerifiedMinutes, 
    totalInr, 
    avgQualityScore, 
    bestSessionPts, 
    isLoading: earningsLoading 
  } = useEarningStats();
  const { laiScores, currentPoints } = useUserStore();
  
  const overallLai = useMemo(() => calculateOverallLai(laiScores), [laiScores]);
  const weeklyTotal = useMemo(() => weeklyPoints.reduce((sum, entry) => sum + entry.pts, 0), [weeklyPoints]);
  const todayStudied = profile?.last_study_date === new Date().toISOString().slice(0, 10);

  const laiBreakdown = [
    { label: 'Quiz Mastery', key: 'quiz', value: laiScores.quiz, icon: '🎯', weight: '30%' },
    { label: 'Engagement', key: 'engagement', value: laiScores.engagement, icon: '📖', weight: '25%' },
    { label: 'Consistency', key: 'consistency', value: laiScores.consistency, icon: '🔥', weight: '25%' },
    { label: 'Retention', key: 'retention', value: laiScores.retention, icon: '🧠', weight: '20%' },
  ];

  if (isLoading || earningsLoading) {
    return (
      <div className="flex items-center justify-center py-40">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand/20 border-t-brand rounded-full animate-spin mx-auto mb-4" />
          <p className="text-xs font-black text-gray-500 uppercase tracking-widest animate-pulse">Syncing Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.25em] text-emerald-300">Live Dashboard</p>
          <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
            Welcome back{(() => {
              const name =
                profile?.display_name ||
                user?.user_metadata?.name ||
                user?.user_metadata?.full_name ||
                (user?.email ? user.email.split('@')[0] : null);
              return name ? `, ${name}` : '';
            })()}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 max-w-lg">
            Your learning metrics, streaks, and rewards at a glance.
          </p>
        </div>
        <button
          onClick={() => setShowCalendarModal(true)}
          className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white hover:bg-white/10 transition-all min-h-[44px] whitespace-nowrap"
        >
          Open streak calendar
        </button>
      </div>

      {error && !error.includes('schema cache') && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}
      {walletError && !walletError.includes('schema cache') && !walletError.includes('Failed to fetch') && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">{walletError}</div>
      )}

      {/* TOP STATS — Responsive Grid without gaps */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
        {/* STREAK CARD (1 Col) */}
        <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-5 sm:p-6 lg:col-span-1">
          <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-gray-500">Current Streak</p>
          <p className="mt-3 sm:mt-4 text-3xl sm:text-4xl font-black text-white">
            {profile?.streak ?? profile?.streak_days ?? 0}
            <span className="ml-2 text-xl sm:text-2xl">🔥</span>
          </p>
          <p className="mt-2 text-xs sm:text-sm text-gray-400">
            {todayStudied ? 'Study recorded for today.' : 'Study today to keep your streak!'}
          </p>
          <p className="mt-3 sm:mt-4 text-xs sm:text-sm font-bold text-cyan-300">🧊 {profile?.streak_freeze ?? 0} freezes</p>
          <div className="mt-3 sm:mt-4 flex gap-1.5 sm:gap-2">
            {weeklyPoints.map((entry) => (
              <div
                key={entry.day}
                className={`h-2.5 sm:h-3 flex-1 rounded-full transition-all ${entry.studied ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]' : 'bg-white/10'}`}
                title={`${entry.day}: ${entry.pts} pts`}
              />
            ))}
          </div>
        </div>

        {/* UPGRADED LAI CARD (2 Cols on large) */}
        <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-5 sm:p-6 md:col-span-2 lg:col-span-2">
          <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-gray-500">Learning Authenticity Index</p>
          <div className="mt-3 sm:mt-4 flex items-center gap-4 sm:gap-6">
            {/* Animated Gauge */}
            <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="42" fill="none"
                  strokeWidth="8" strokeLinecap="round"
                  strokeDasharray="264"
                  strokeDashoffset={264 - (Math.max(overallLai, 0) / 100) * 264}
                  className={laiColor(overallLai)}
                  stroke="currentColor"
                  style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <div className={`absolute inset-0 flex flex-col items-center justify-center`}>
                <span className={`text-2xl sm:text-3xl font-black ${laiColor(overallLai)}`}>{overallLai}</span>
                <span className="text-[8px] font-black text-gray-600 uppercase tracking-widest">/ 100</span>
              </div>
            </div>

            {/* Sub-Score Bars */}
            <div className="flex-1 space-y-2.5 sm:space-y-3 min-w-0">
              {laiBreakdown.map((item) => (
                <div key={item.key}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest truncate flex items-center gap-1">
                      <span>{item.icon}</span> {item.label}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-black text-white tabular-nums">{item.value}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${laiBarColor(item.value)} transition-all duration-1000 ease-out`}
                      style={{ width: `${Math.max(item.value, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* WALLET CARD (1 Col) */}
        <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-5 sm:p-6 lg:col-span-1">
          <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-gray-500">Wallet Balance</p>
          <p className="mt-3 sm:mt-4 text-3xl sm:text-4xl font-black text-white">{currentPoints.toLocaleString()}</p>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-emerald-300">≈ ₹{wallet?.rupees?.toFixed(2) ?? '0.00'}</p>
          <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-400">This week: {weeklyTotal} pts earned</p>
          <button onClick={() => setActiveTab('rewards')} className="mt-3 sm:mt-4 text-xs sm:text-sm font-black text-cyan-300 hover:text-white transition-colors min-h-[44px] flex items-center">
            Open wallet →
          </button>
        </div>

        {/* MONETIZATION HUB (Full Width Banner) */}
        <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-5 sm:p-6 sm:col-span-2 lg:col-span-4">
          <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-gray-500">Monetization Hub</p>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-black text-white">{totalVerifiedMinutes}</p>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mt-2">Verified Min</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-400">₹{totalInr.toFixed(2)}</p>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mt-2">Total Earned</p>
            </div>
            <div className="pt-0 md:pt-0 md:pl-6 md:border-l border-white/5">
              <p className="text-2xl font-black text-white">{(avgQualityScore * 100).toFixed(0)}%</p>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mt-2">Avg Quality</p>
            </div>
            <div className="pt-0 md:pt-0 md:pl-6 md:border-l border-white/5">
              <p className="text-2xl font-black text-cyan-400">{bestSessionPts}</p>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mt-2">PB (Session)</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/5">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[9px] font-black text-emerald-400 uppercase tracking-wider">Earning at 8 pts/min</p>
             </div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-5 sm:p-6">
        <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-gray-500">Quick Actions</p>
        <h3 className="mt-1 sm:mt-2 text-lg sm:text-xl font-black text-white">Jump In</h3>
        <div className="mt-4 sm:mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            { label: 'Continue Learning', desc: 'Resume your active course', icon: '📚', tab: 'courses', color: 'border-blue-500/20 hover:border-blue-500/40 hover:bg-blue-500/5' },
            { label: 'Revision Queue', desc: 'Review due flashcards', icon: '🧠', tab: 'revision', color: 'border-purple-500/20 hover:border-purple-500/40 hover:bg-purple-500/5' },
            { label: 'Daily Challenge', desc: 'Earn bonus V-Coins', icon: '⚡', tab: 'insights', color: 'border-amber-500/20 hover:border-amber-500/40 hover:bg-amber-500/5' },
            { label: 'Enter Arena', desc: 'Battle other learners', icon: '⚔️', tab: 'arena', color: 'border-red-500/20 hover:border-red-500/40 hover:bg-red-500/5' },
          ].map((action) => (
            <button
              key={action.tab}
              onClick={() => setActiveTab(action.tab)}
              className={`w-full flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl border ${action.color} bg-white/[0.02] transition-all duration-300 min-h-[44px] group text-left`}
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/5 flex items-center justify-center text-lg sm:text-xl shrink-0 group-hover:scale-110 transition-transform">
                {action.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-white truncate">{action.label}</p>
                <p className="text-[10px] sm:text-xs text-gray-500 truncate">{action.desc}</p>
              </div>
              <svg className="w-4 h-4 text-gray-600 group-hover:text-white ml-auto shrink-0 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
