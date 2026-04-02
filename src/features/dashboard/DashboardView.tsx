import React from 'react';
import { useUserStore } from '../../store/userStore';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
  setShowCalendarModal: React.Dispatch<React.SetStateAction<boolean>>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActiveTab, setShowCalendarModal
}) => {
  const {
    laiScores, streakDays, streakFreezes, setStreakFreezes, currentPoints, pointValueINR,
    globalRank, weeklyData, questStates, updateQuestStates, addPoints, updateLaiScores
  } = useUserStore();

  // Calculate local stats
  const laiOverall = Math.round((laiScores.engagement * 0.25 + laiScores.quiz * 0.30 + laiScores.consistency * 0.25 + laiScores.retention * 0.20));
  const weekTotal = weeklyData.reduce((s, d) => s + d.pts, 0);
  const weekBest = Math.max(...weeklyData.map(d => d.pts));
  const questsDone = Object.values(questStates).filter(Boolean).length;
  const totalQuests = 2; // quiz + module

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] space-y-5 md:space-y-7">
      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl md:text-4xl font-black font-jakarta text-white mb-1">Dashboard</h2>
          <p className="text-gray-400 text-sm font-medium">Your live knowledge graph — scores, streaks, and missions at a glance.</p>
        </div>
      </div>

      {/* ── 4 STAT CARDS — all live ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* LAI Score */}
        <div onClick={() => document.getElementById('lai-breakdown')?.scrollIntoView({ behavior: 'smooth' })}
          className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-2xl p-5 flex items-center justify-between shadow-lg group hover:border-brand/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer">
          <div>
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">LAI Score</h3>
            <p className="text-2xl font-black text-white font-jakarta">{laiOverall}<span className="text-sm text-gray-500">%</span></p>
            <p className="text-[9px] text-brand font-bold mt-1 uppercase tracking-widest">View Breakdown ↓</p>
          </div>
          <div className="relative w-14 h-14 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
              <circle cx="20" cy="20" r="16" fill="none" stroke="url(#lai-grad)" strokeWidth="4" strokeLinecap="round"
                strokeDasharray="100.5" strokeDashoffset={100.5 - (laiOverall / 100) * 100.5}
                style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.16,1,0.3,1)' }} />
              <defs><linearGradient id="lai-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="rgb(var(--brand-rgb))" /><stop offset="100%" stopColor="rgb(var(--brand-rgb))" stopOpacity="0.5" /></linearGradient></defs>
            </svg>
            <span className="absolute text-[9px] font-black text-brand">{laiOverall}</span>
          </div>
        </div>

        {/* Current Streak */}
        <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-2xl p-5 flex flex-col justify-between shadow-lg group hover:border-orange-500/30 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
          <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Current Streak</h3>
          <div>
            <p className="text-2xl font-black text-white font-jakarta flex items-center gap-1.5 mt-1"><span className="text-orange-500 drop-shadow-[0_0_10px_rgba(249,115,22,0.5)]">🔥</span>{streakDays} <span className="text-xs text-gray-500 font-medium">days</span></p>
            <div className="flex items-center justify-between mt-2 gap-2">
              <div className="flex gap-0.5 shrink-0">{[...Array(7)].map((_, i) => <div key={i} className={`w-4 h-1.5 rounded-full ${i < (streakDays % 7 || 7) ? 'bg-orange-500 shadow-[0_0_4px_rgba(249,115,22,0.6)]' : 'bg-white/5'}`} />)}</div>
              <button onClick={() => setStreakFreezes(f => Math.max(0, f - 1))} className="bg-blue-500/10 text-blue-400 px-2 py-1 rounded flex items-center gap-1 text-[9px] font-bold border border-blue-500/20 hover:bg-blue-500/20 transition-colors shrink-0">❄️ {streakFreezes}</button>
            </div>
          </div>
        </div>

        {/* V-Rewards */}
        <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-[#22c55e]/30 hover:-translate-y-1 transition-all duration-300">
          <div className="relative z-10">
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">V-Rewards</h3>
            <p className="text-2xl font-black text-white font-jakarta">{currentPoints.toLocaleString()} <span className="text-xs text-[#22c55e] drop-shadow-[0_0_5px_rgba(34,197,94,0.5)]">▲ +50</span></p>
            <p className="text-[9px] text-gray-500 font-bold mt-1">≈ ₹{(currentPoints * pointValueINR).toFixed(0)} INR</p>
          </div>
          <svg className="absolute bottom-0 left-0 w-full h-16 opacity-40 group-hover:opacity-100 transition-opacity duration-500" viewBox="0 0 100 40" preserveAspectRatio="none">
            <defs><linearGradient id="green-glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22c55e" stopOpacity="0.4" /><stop offset="100%" stopColor="#22c55e" stopOpacity="0" /></linearGradient></defs>
            <path d="M0,38 L0,30 C20,28 30,35 50,20 C70,5 80,15 100,2 L100,38 Z" fill="url(#green-glow)" />
            <path d="M0,30 C20,28 30,35 50,20 C70,5 80,15 100,2" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        {/* Global Rank */}
        <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-2xl p-5 flex flex-col justify-between shadow-lg group hover:border-yellow-500/30 hover:-translate-y-1 transition-all duration-300">
          <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Global Rank</h3>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-2xl font-black text-white font-jakarta">#{globalRank}</p>
            <span className="bg-yellow-500/10 text-yellow-500 px-2 py-0.5 rounded text-[10px] font-black border border-yellow-500/20 shrink-0 leading-tight">TOP 5%</span>
          </div>
          <div className="w-full h-1 bg-white/5 rounded-full mt-2 overflow-hidden">
            <div className="bg-gradient-to-r from-yellow-600 to-yellow-400 h-full rounded-full" style={{ width: `${Math.max(5, 100 - (globalRank / 10))}%`, transition: 'width 1s ease' }} />
          </div>
        </div>
      </div>

      {/* ── LAI BREAKDOWN ── */}
      <div id="lai-breakdown" className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-[2rem] p-6 lg:p-8 shadow-xl scroll-mt-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-[#6366F1] flex items-center justify-center shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-widest">LAI Breakdown</h3>
              <p className="text-[10px] text-gray-500 font-medium mt-0.5">Learning Authenticity Index · weights: Quiz 30% · Engagement 25% · Consistency 25% · Retention 20%</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black text-brand font-jakarta drop-shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]">{laiOverall}<span className="text-base text-gray-500 font-normal">%</span></p>
            <p className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mt-0.5">Overall LAI</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
          {[
            { key: 'engagement' as const, label: 'Engagement', value: laiScores.engagement, color: '#3B82F6', glow: 'rgba(59,130,246,0.4)', bg: 'from-blue-600 to-blue-400', weight: '25%', tip: 'Based on daily login rate and time spent' },
            { key: 'quiz' as const, label: 'Quiz Score', value: laiScores.quiz, color: '#F97316', glow: 'rgba(249,115,22,0.4)', bg: 'from-orange-500 to-amber-400', weight: '30%', tip: 'Average score across all validation quizzes' },
            { key: 'consistency' as const, label: 'Consistency', value: laiScores.consistency, color: '#22c55e', glow: 'rgba(34,197,94,0.4)', bg: 'from-green-500 to-emerald-400', weight: '25%', tip: 'Streak maintenance and daily study habit' },
            { key: 'retention' as const, label: 'Retention', value: laiScores.retention, color: 'rgb(var(--brand-rgb))', glow: 'rgba(var(--brand-rgb),0.4)', bg: 'from-purple-500 to-violet-400', weight: '20%', tip: 'Performance on revision tests' },
          ].map((item) => (
            <div key={item.label} className="group/lai">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 sm:gap-4 w-full mb-1.5">
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white truncate">{item.label}</span>
                    <span className="text-[10px] shrink-0 font-black uppercase tracking-widest px-1.5 py-0.5 rounded" style={{ color: item.color, backgroundColor: `${item.color}15` }}>{item.weight} Weight</span>
                  </div>
                  <span className="text-[10px] sm:text-xs text-gray-400 truncate w-full">{item.tip}</span>
                </div>
                <span className="text-lg font-black text-white shrink-0" style={{ color: item.color }}>{item.value}%</span>
              </div>
              <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${item.bg}`}
                  style={{ width: `${item.value}%`, boxShadow: `0 0 12px ${item.glow}`, transition: 'width 1.2s cubic-bezier(0.16,1,0.3,1)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── WEEK OVERVIEW + DAILY QUESTS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-[2rem] p-6 shadow-xl flex flex-col h-[340px] group hover:border-white/10 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Week Overview</h3>
              <p className="text-[10px] font-bold text-gray-500 mt-1">Points earned · this week</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-white">{weekTotal} <span className="text-gray-500 font-medium">pts</span></p>
                <p className="text-[9px] text-gray-500 font-bold">Best: {weekBest}pts</p>
              </div>
              <button onClick={() => setShowCalendarModal(true)} className="text-[10px] font-bold bg-white/5 hover:bg-white/10 border border-white/5 px-3 py-1.5 rounded-lg text-white transition-colors">Full Calendar</button>
            </div>
          </div>
          <div className="flex-1 flex items-end justify-between gap-1.5 px-1 border-b border-white/10 pb-2 relative">
            <div className="absolute inset-0 flex flex-col justify-between pb-6 z-0 pointer-events-none">
              {[...Array(3)].map((_, i) => <div key={i} className="border-t border-dashed border-white/5 w-full" />)}
            </div>
            {weeklyData.map((data, i) => {
              const isToday = i === 4;
              const isMax = data.pts === weekBest && weekBest > 0;
              return (
                <div key={i} className="relative z-10 flex flex-col items-center flex-1 h-[90%] justify-end group/bar cursor-pointer">
                  <div className="absolute -top-9 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-[rgb(var(--bg-card))] border border-white/10 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all pointer-events-none z-20 shadow-xl whitespace-nowrap">
                    {data.pts > 0 ? `${data.pts} pts` : 'No study'}
                  </div>
                  <div
                    className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 transform group-hover/bar:-translate-y-1
                      ${isToday ? 'bg-gradient-to-t from-blue-600 to-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                        : isMax ? 'bg-gradient-to-t from-[#22c55e]/60 to-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                          : data.pts === 0 ? 'bg-white/5' : 'bg-white/15 hover:bg-white/30'}`}
                    style={{ height: `${data.pts > 0 ? Math.max((data.pts / weekBest) * 85, 8) : 4}%` }}
                  />
                  <span className={`text-[9px] font-bold mt-2 ${isToday ? 'text-blue-400' : 'text-gray-600'}`}>{data.label}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-3">
            <div className="flex gap-3">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500" /><span className="text-[9px] text-gray-500 font-bold">Today</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#22c55e]" /><span className="text-[9px] text-gray-500 font-bold">Best day</span></div>
            </div>
            <span className="text-[9px] text-gray-600 font-bold">{weeklyData.filter(d => d.pts > 0).length}/7 active days</span>
          </div>
        </div>

        {/* Daily Quests — Now 2 quests (quiz + module) */}
        <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-[2rem] p-6 shadow-xl flex flex-col h-[340px]">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Daily Quests</h3>
              <p className="text-[10px] font-bold text-gray-500 mt-1">Complete both to unlock Bonus Chest 🎁</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={`text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest border ${questsDone === totalQuests ? 'text-[#22c55e] bg-[#22c55e]/10 border-[#22c55e]/30 shadow-[0_0_10px_rgba(34,197,94,0.2)]' : 'text-brand bg-brand/10 border-brand/20'}`}>{questsDone} / {totalQuests} Done</span>
              <div className="flex gap-1 mt-1">{[0, 1].map(i => <div key={i} className={`w-5 h-1 rounded-full ${i < questsDone ? 'bg-brand shadow-[0_0_4px_rgb(var(--brand-rgb))]' : 'bg-white/10'}`} />)}</div>
            </div>
          </div>
          <div className="flex-1 flex flex-col justify-center gap-4">
            {/* Quest 1 — Pass a quiz */}
            <div className={`rounded-xl p-4 flex items-center justify-between transition-all ${questStates.quiz ? 'bg-[#22c55e]/5 border border-[#22c55e]/20' : 'bg-[rgb(var(--bg-card))] border border-white/5 hover:border-[#22c55e]/30'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${questStates.quiz ? 'bg-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.4)]' : 'bg-[#22c55e]/10 border border-[#22c55e]/20'}`}>
                  {questStates.quiz ? <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> : <span className="text-[#22c55e] text-xs font-black">1</span>}
                </div>
                <div><p className="text-white font-bold text-sm">Pass 1 Validation Quiz</p><p className="text-[9px] text-[#22c55e] font-bold mt-0.5">+50 V-Rewards</p></div>
              </div>
              {questStates.quiz ? <span className="text-[10px] font-black text-[#22c55e] uppercase">Done ✓</span>
                : <button onClick={() => setActiveTab('courses')} className="bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20 px-3 py-1.5 rounded-lg text-[9px] font-black hover:bg-[#22c55e] hover:text-black transition-all">Go →</button>}
            </div>
            {/* Quest 2 — Read a module */}
            <div className={`rounded-xl p-4 flex items-center justify-between transition-all ${questStates.module ? 'bg-[#22c55e]/5 border border-[#22c55e]/20' : 'bg-[rgb(var(--bg-card))] border border-white/5 hover:border-blue-500/30 group cursor-pointer'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${questStates.module ? 'bg-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.4)]' : 'bg-blue-500/10 border border-blue-500/20'}`}>
                  {questStates.module ? <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> : <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
                </div>
                <div>
                  <p className={`font-bold text-sm ${questStates.module ? 'text-[#22c55e]' : 'text-white'}`}>Read a Course Module</p>
                  <p className="text-[9px] text-blue-400 font-bold mt-0.5">+25 V-Rewards</p>
                </div>
              </div>
              {questStates.module ? <span className="text-[10px] font-black text-[#22c55e] uppercase">Done ✓</span>
                : <button onClick={() => { updateQuestStates(p => ({ ...p, module: true })); addPoints(25); updateLaiScores((p: any) => ({ ...p, engagement: Math.min(100, p.engagement + 2) })); }} className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 rounded-lg text-[9px] font-black hover:bg-blue-500 hover:text-white transition-all">Mark Done</button>}
            </div>
          </div>
          {questsDone === totalQuests && (
            <div className="mt-3 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-xl p-3 flex items-center justify-between animate-modal">
              <div className="flex items-center gap-2"><span className="text-xl">🎁</span><div><p className="text-xs font-black text-yellow-400">Bonus Chest Unlocked!</p><p className="text-[9px] text-gray-400">+200 bonus V-Rewards earned</p></div></div>
              <button onClick={() => { addPoints(200); updateQuestStates(() => ({ quiz: false, module: false })); }} className="text-[9px] font-black bg-yellow-500 text-black px-3 py-1.5 rounded-lg hover:bg-yellow-400 transition-all">Claim!</button>
            </div>
          )}
        </div>
      </div>

      {/* ── LEARNING PATH ── */}
      <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-[2rem] p-6 lg:p-8 shadow-xl relative overflow-hidden group hover:border-white/10 transition-colors">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Your Learning Path</h3>
            <p className="text-[10px] font-bold text-brand mt-1">Physics: Mechanics Unit · 2 / 5 Complete</p>
          </div>
          <button onClick={() => setActiveTab('courses')} className="text-[10px] font-bold text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg transition-colors border border-white/10">Browse Courses →</button>
        </div>
        <div className="relative w-full flex items-center justify-between px-4 sm:px-16 py-8">
          <div className="absolute top-1/2 left-0 w-full h-1.5 bg-white/5 -translate-y-1/2 z-0 rounded-full" />
          <div className="absolute top-1/2 left-0 w-[40%] h-1.5 animate-energy-flow -translate-y-1/2 z-0 rounded-full shadow-[0_0_15px_rgba(var(--brand-rgb),0.6)]" />
          {[
            { label: 'Kinematics', done: true, current: false },
            { label: "Newton's Laws", done: false, current: true },
            { label: 'Work & Energy', done: false, current: false },
            { label: 'Momentum', done: false, current: false },
            { label: 'Gravitation', done: false, current: false },
          ].map((node, i) => (
            <div key={i} className={`relative z-10 flex flex-col items-center gap-2 transition-all ${!node.done && !node.current ? 'opacity-35 grayscale' : ''}`}>
              <div className={`border-4 border-[#050505] flex items-center justify-center text-white transition-all
                ${node.current ? 'w-14 h-14 rounded-full bg-gradient-to-br from-brand to-[#6366F1] shadow-[0_0_30px_rgba(var(--brand-rgb),0.8)] animate-pulse cursor-pointer hover:scale-110'
                  : node.done ? 'w-10 h-10 rounded-full bg-[#22c55e] shadow-[0_0_20px_rgba(34,197,94,0.5)]'
                    : 'w-10 h-10 rounded-full bg-[rgb(var(--bg-card))]'}`}
                onClick={() => node.current && setActiveTab('courses')}>
                {node.done ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  : node.current ? <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                    : <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
              </div>
              {node.current && <span className="absolute -top-8 bg-white text-black px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg">Resume →</span>}
              <span className={`absolute -bottom-7 text-[9px] font-bold text-center whitespace-nowrap ${node.current ? 'text-white font-black' : node.done ? 'text-[#22c55e]' : 'text-gray-600'}`}>{node.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};