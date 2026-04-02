import React, { useState } from 'react';
import { FriendlyDuel } from './FriendlyDuel';
import { ProTournament } from './ProTournament';

export const ArenaView: React.FC = () => {
  const [arenaMode, setArenaMode] = useState<'hub' | 'duel' | 'tournament'>('hub');

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col relative pt-6">
      {arenaMode === 'hub' && (
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-black font-jakarta text-white mb-1 tracking-tight">The Arena</h2>
              <p className="text-gray-400 text-sm font-medium">Battle. Compete. Dominate. Prove your knowledge under pressure.</p>
            </div>
          </div>

          {/* Arena Modes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Friendly 1v1 */}
            <div className="group bg-gradient-to-br from-[rgb(var(--bg-card))] to-[#0d0d15] border border-white/10 hover:border-brand/30 rounded-2xl p-8 flex flex-col transition-all duration-300 hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-brand/10 to-transparent rounded-bl-full pointer-events-none"></div>
              <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/30 flex items-center justify-center text-3xl mb-6 shadow-[0_0_25px_rgba(var(--brand-rgb),0.2)]">⚔️</div>
              <h3 className="text-xl font-black text-white mb-2">Friendly 1v1</h3>
              <p className="text-sm text-gray-400 mb-2 flex-1">Wager V-Rewards against an opponent in a rapid-fire 5-question quiz. Answer fast — every second counts!</p>
              <div className="flex items-center gap-3 text-[10px] text-gray-500 font-bold mb-6">
                <span className="flex items-center gap-1">⏱ 10s/question</span>
                <span>·</span>
                <span className="flex items-center gap-1">🎯 5 questions</span>
                <span>·</span>
                <span className="flex items-center gap-1 text-brand">💰 Wager PTS</span>
              </div>
              <button onClick={() => setArenaMode('duel')} className="w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-widest bg-white text-black hover:bg-brand hover:text-white transition-all group-hover:shadow-[0_0_20px_rgba(var(--brand-rgb),0.3)]">
                Enter Duel →
              </button>
            </div>

            {/* Pro Tournament */}
            <div className="group bg-gradient-to-br from-[rgb(var(--bg-card))] to-[#15120a] border border-white/10 hover:border-yellow-500/30 rounded-2xl p-8 flex flex-col transition-all duration-300 hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-yellow-500/10 to-transparent rounded-bl-full pointer-events-none"></div>
              <div className="absolute top-4 right-4">
                <span className="text-[9px] font-black text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2.5 py-1 rounded-full uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span> Live
                </span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-3xl mb-6 shadow-[0_0_25px_rgba(234,179,8,0.2)]">🏆</div>
              <h3 className="text-xl font-black text-white mb-2">Pro Tournament</h3>
              <p className="text-sm text-gray-400 mb-2 flex-1">Enter a massive multiplayer event. Compete against 9 other players on a live leaderboard for the prize pool.</p>
              <div className="flex items-center gap-3 text-[10px] text-gray-500 font-bold mb-6">
                <span className="flex items-center gap-1">⏱ 15s/question</span>
                <span>·</span>
                <span className="flex items-center gap-1">🎯 10 questions</span>
                <span>·</span>
                <span className="flex items-center gap-1 text-yellow-400">🏆 2,500 PTS pool</span>
              </div>
              <button onClick={() => setArenaMode('tournament')} className="w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-widest bg-gradient-to-r from-yellow-500 to-orange-500 text-black hover:opacity-90 transition-all shadow-[0_0_20px_rgba(234,179,8,0.3)]">
                Join Tournament →
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Duels Won', value: '12', icon: '⚔️' },
              { label: 'Win Rate', value: '67%', icon: '📊' },
              { label: 'Tournaments', value: '3', icon: '🏆' },
              { label: 'Total Earned', value: '2,450', icon: '💰' },
            ].map(stat => (
              <div key={stat.label} className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl px-4 py-3.5 flex items-center gap-3 hover:-translate-y-1 hover:border-white/20 transition-all duration-300">
                <span className="text-lg">{stat.icon}</span>
                <div>
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-base font-black text-white font-jakarta">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {arenaMode === 'duel' && <FriendlyDuel onClose={() => setArenaMode('hub')} />}
      {arenaMode === 'tournament' && <ProTournament onClose={() => setArenaMode('hub')} />}
    </div>
  );
};