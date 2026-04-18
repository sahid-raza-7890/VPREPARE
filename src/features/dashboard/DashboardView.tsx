import React, { useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../hooks/useAuth';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useWalletData } from '../../hooks/useWalletData';
import { useSocket } from '../../hooks/useSocket';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
  setShowCalendarModal: React.Dispatch<React.SetStateAction<boolean>>;
}

function laiColor(value: number) {
  if (value >= 75) return 'text-emerald-400';
  if (value >= 50) return 'text-amber-400';
  return 'text-rose-400';
}

export function DashboardView({ setActiveTab, setShowCalendarModal }: DashboardViewProps) {
  const { profile, user } = useAuth();
  const { wallet, error: walletError } = useWalletData();
  const { overallLai, laiHistory, weeklyPoints, isLoading, error } = useDashboardData();
  const [liveStats, setLiveStats] = useState({ studying_now: 0, sessions_today: 0 });
  const [activityFeed, setActivityFeed] = useState<Array<{ message: string; pts: number; time: string }>>([]);

  const { error: socketError } = useSocket({
    onLiveStats: setLiveStats,
    onActivity: (item) => setActivityFeed((current) => [item, ...current].slice(0, 6)),
  });

  const weeklyTotal = useMemo(() => weeklyPoints.reduce((sum, entry) => sum + entry.pts, 0), [weeklyPoints]);
  const todayStudied = profile?.last_study_date === new Date().toISOString().slice(0, 10);

  if (isLoading) {
    return <div className="text-sm text-gray-400">Loading live dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-emerald-300">Live Dashboard</p>
          <h2 className="mt-2 text-3xl font-black text-white">Welcome back{user?.email ? `, ${user.email}` : ''}</h2>
          <p className="mt-2 text-sm text-gray-400">
            Streaks, LAI, rewards, and revision pressure are now powered by Supabase data and the backend API.
          </p>
        </div>
        <button
          onClick={() => setShowCalendarModal(true)}
          className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-black uppercase tracking-[0.2em] text-white"
        >
          Open streak calendar
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>
      ) : null}

      {walletError ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">{walletError}</div>
      ) : null}

      {socketError ? (
        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">{socketError}</div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Current Streak</p>
          <p className="mt-4 text-4xl font-black text-white">
            {profile?.streak ?? profile?.streak_days ?? 0}
            <span className="ml-2 text-2xl">🔥</span>
          </p>
          <p className="mt-2 text-sm text-gray-400">
            {todayStudied ? 'Study recorded for today.' : 'Study today to keep your streak!'}
          </p>
          <p className="mt-4 text-sm font-bold text-cyan-300">🧊 {profile?.streak_freeze ?? 0} freezes</p>
          <div className="mt-4 flex gap-2">
            {weeklyPoints.map((entry) => (
              <div
                key={entry.day}
                className={`h-3 flex-1 rounded-full ${entry.studied ? 'bg-emerald-400' : 'bg-white/10'}`}
                title={`${entry.day}: ${entry.pts} pts`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Your Learning Index</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-20 w-20">
              <svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="264"
                  strokeDashoffset={264 - (Math.max(overallLai, 0) / 100) * 264}
                  className={laiColor(overallLai)}
                />
              </svg>
              <div className={`absolute inset-0 flex items-center justify-center text-xl font-black ${laiColor(overallLai)}`}>
                {overallLai}
              </div>
            </div>
            <div>
              <p className={`text-2xl font-black ${laiColor(overallLai)}`}>{overallLai}/100</p>
              <p className="text-sm text-gray-400">Composite quiz, engagement, integrity, and revision score.</p>
            </div>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Wallet Balance</p>
          <p className="mt-4 text-4xl font-black text-white">{wallet?.balance?.toLocaleString() ?? 0}</p>
          <p className="mt-2 text-sm text-emerald-300">≈ ₹{wallet?.rupees?.toFixed(2) ?? '0.00'}</p>
          <p className="mt-4 text-sm text-gray-400">This week earned: {weeklyTotal} points</p>
          <button onClick={() => setActiveTab('rewards')} className="mt-4 text-sm font-black text-cyan-300">
            Open wallet →
          </button>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Realtime Pulse</p>
          <p className="mt-4 text-4xl font-black text-white">{liveStats.studying_now}</p>
          <p className="mt-2 text-sm text-gray-400">students studying right now</p>
          <p className="mt-4 text-sm text-emerald-300">{liveStats.sessions_today} sessions in the last 24h</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">LAI History</p>
              <h3 className="mt-2 text-xl font-black text-white">Last 30 learning sessions</h3>
            </div>
            <button onClick={() => setActiveTab('insights')} className="text-sm font-black text-cyan-300">
              Open insights →
            </button>
          </div>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={laiHistory.slice().reverse()}>
                <XAxis
                  dataKey="created_at"
                  tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  stroke="#64748b"
                />
                <YAxis domain={[0, 100]} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    background: '#020617',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '16px',
                  }}
                  formatter={(value: number) => [`${value} LAI`, 'Score']}
                  labelFormatter={(value: string | number) => new Date(value).toLocaleString()}
                />
                <Line type="monotone" dataKey="lai_score" stroke="#34d399" strokeWidth={3} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">Activity Feed</p>
          <h3 className="mt-2 text-xl font-black text-white">Live completions</h3>
          <div className="mt-6 space-y-3">
            {activityFeed.length ? (
              activityFeed.map((item) => (
                <div key={`${item.time}-${item.message}`} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold text-white">{item.message}</p>
                  <p className="mt-2 text-xs text-gray-400">+{item.pts} pts • {new Date(item.time).toLocaleTimeString()}</p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-gray-400">
                Live feed will populate as backend socket events arrive.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
