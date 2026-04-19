import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

interface TopProfile {
  id: string;
  name: string;
  points: number;
  tier: string;
  avatar: string;
  rank: number;
}

export const LeaderboardView: React.FC = () => {
  const { user } = useAuth();
  const [leaderboardFilter, setLeaderboardFilter] = useState('Global');
  const [leaderboard, setLeaderboard] = useState<TopProfile[]>([]);
  const [userRankData, setUserRankData] = useState<{ rank: number; points: number } | null>(null);

  useEffect(() => {
    async function load() {
      // Fetch top 20 users
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, email, points, tier')
        .order('points', { ascending: false })
        .limit(20);

      const loaded: TopProfile[] = (data || []).map((row, idx) => ({
        id: row.id,
        name: row.display_name || row.email?.split('@')[0] || 'Unknown User',
        points: row.points || 0,
        tier: row.tier || 'Bronze',
        avatar: (row.display_name || row.email || '?')[0].toUpperCase(),
        rank: idx + 1,
      }));

      // Ensure we always have at least 3 for the podium UI
      while (loaded.length < 3) {
        loaded.push({
          id: `placeholder-${loaded.length}`,
          name: 'Anonymous Player',
          points: 0,
          tier: '-',
          avatar: '👤',
          rank: loaded.length + 1,
        });
      }

      setLeaderboard(loaded);

      // Fetch current user rank mathematically if possible, or from the loaded list
      if (user) {
        const myProfile = data?.find((p) => p.id === user.id);
        if (myProfile) {
          const rank = data!.findIndex((p) => p.id === user.id) + 1;
          setUserRankData({ rank, points: myProfile.points || 0 });
        } else {
          // If not in top 20, fetch their specific rank using a count
          const { count } = await supabase
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .gt('points', (await loadMyPoints()) || 0);
          setUserRankData({ rank: (count || 0) + 1, points: await loadMyPoints() });
        }
      }
    }

    async function loadMyPoints() {
      if (!user) return 0;
      const { data } = await supabase.from('profiles').select('points').eq('id', user.id).single();
      return data?.points || 0;
    }

    void load();
  }, [user]);

  if (leaderboard.length < 3) return null;

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col relative pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h2 className="text-3xl md:text-4xl font-black font-jakarta text-white mb-2">Global Rankings</h2>
          <p className="text-gray-400 text-sm font-medium">Compete with top learners. Rank up to unlock exclusive rewards.</p>
        </div>
        <div className="bg-[rgb(var(--bg-card))] p-1.5 rounded-xl flex border border-white/10 w-fit">
          {['Global', 'Friends'].map(filter => (
            <button key={filter} onClick={() => setLeaderboardFilter(filter)} className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${leaderboardFilter === filter ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-white'}`}>{filter}</button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium */}
      <div className="w-full max-w-4xl mx-auto bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/30 rounded-2xl p-4 md:p-6 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[inset_0_0_20px_rgba(59,130,246,0.1)]">
        <div className="flex items-center gap-4"><div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-2xl shadow-[0_0_15px_rgba(59,130,246,0.4)]">💎</div><div><h3 className="text-white font-bold text-lg">Diamond League</h3><p className="text-xs text-blue-300 font-medium">Top 10 advance to Grandmaster. Bottom 5 demote.</p></div></div>
        <div className="bg-black/50 border border-white/10 px-4 py-2 rounded-xl flex flex-col items-center justify-center min-w-[120px]"><span className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Season Ends</span><span className="text-white font-black font-jakarta text-sm flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> 2d 14h 32m</span></div>
      </div>

      <div className="flex justify-center items-end gap-2 md:gap-6 mb-12 pt-4">
        {/* 2nd Place */}
        <div className="flex flex-col items-center animate-[slide-up-fade_0.5s_ease-out]">
          <div className="relative mb-4"><div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-gray-300 to-gray-500 flex items-center justify-center text-gray-900 font-black text-2xl shadow-[0_0_30px_rgba(209,213,219,0.3)] z-10 relative border-2 border-gray-400">{leaderboard[1].avatar}</div><div className="absolute -top-3 -right-3 w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-800 font-black text-xs border-2 border-[#020202] z-20">2</div></div>
          <h3 className="text-white font-bold text-sm md:text-base">{leaderboard[1].name}</h3><p className="text-brand font-black text-xs mb-4">{leaderboard[1].points} pts</p><div className="w-24 md:w-32 h-32 md:h-40 bg-gradient-to-t from-[#050505] to-gray-800/20 border-t border-gray-400/30 rounded-t-2xl"></div>
        </div>
        {/* 1st Place */}
        <div className="flex flex-col items-center animate-[slide-up-fade_0.7s_ease-out] z-10 -mx-2 md:mx-0">
          <div className="relative mb-4"><div className="absolute -top-10 left-1/2 -translate-x-1/2 text-4xl animate-bounce drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]">👑</div><div className="w-20 h-20 md:w-28 md:h-28 rounded-2xl bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-yellow-900 font-black text-4xl shadow-[0_0_50px_rgba(250,204,21,0.5)] z-10 relative border-4 border-yellow-200">{leaderboard[0].avatar}</div><div className="absolute -top-3 -right-3 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center text-yellow-900 font-black text-xs border-2 border-[#020202] z-20">1</div></div>
          <h3 className="text-white font-black text-base md:text-lg">{leaderboard[0].name}</h3><p className="text-yellow-500 font-black text-sm mb-4 drop-shadow-[0_0_10px_rgba(250,204,21,0.4)]">{leaderboard[0].points} pts</p><div className="w-28 md:w-40 h-40 md:h-56 bg-gradient-to-t from-[#050505] to-yellow-900/20 border-t-2 border-yellow-500/50 rounded-t-2xl shadow-[0_-10px_30px_rgba(250,204,21,0.1)]"></div>
        </div>
        {/* 3rd Place */}
        <div className="flex flex-col items-center animate-[slide-up-fade_0.6s_ease-out]">
          <div className="relative mb-4"><div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-700 flex items-center justify-center text-orange-950 font-black text-2xl shadow-[0_0_30px_rgba(249,115,22,0.3)] z-10 relative border-2 border-orange-400">{leaderboard[2].avatar}</div><div className="absolute -top-3 -right-3 w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-orange-900 font-black text-xs border-2 border-[#020202] z-20">3</div></div>
          <h3 className="text-white font-bold text-sm md:text-base">{leaderboard[2].name}</h3><p className="text-brand font-black text-xs mb-4">{leaderboard[2].points} pts</p><div className="w-24 md:w-32 h-24 md:h-32 bg-gradient-to-t from-[#050505] to-orange-900/20 border-t border-orange-500/30 rounded-t-2xl"></div>
        </div>
      </div>

      {/* List */}
      <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-3xl p-2 md:p-6 shadow-xl w-full max-w-4xl mx-auto">
        <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 mb-2"><div className="col-span-1">Rank</div><div className="col-span-5">Student</div><div className="col-span-3">Tier</div><div className="col-span-1 text-center">Trend</div><div className="col-span-2 text-right">Points</div></div>
        <div className="flex flex-col gap-2">
          {leaderboard.slice(3).map((u) => (
            <div key={u.id} className="grid grid-cols-12 gap-4 px-4 md:px-6 py-4 rounded-2xl bg-[#0A0A0A] border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all items-center group">
              <div className="col-span-2 md:col-span-1 text-gray-500 font-black text-sm group-hover:text-white transition-colors">#{u.rank}</div>
              <div className="col-span-6 md:col-span-5 flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400 font-bold text-xs shrink-0">{u.avatar}</div><span className="text-white font-bold text-sm truncate">{u.name}</span></div>
              <div className="col-span-3 hidden md:flex items-center"><span className="bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-blue-500/20">{u.tier}</span></div>
              <div className="col-span-1 hidden md:flex justify-center items-center"><span className="text-gray-600 text-xs font-black">-</span></div>
              <div className="col-span-4 md:col-span-2 text-right"><span className="text-brand font-black text-sm">{u.points}</span></div>
            </div>
          ))}
          {leaderboard.length <= 3 && (
            <div className="text-center py-8 text-gray-500 text-sm font-bold">No other players found in the database yet. Invite some friends!</div>
          )}
        </div>
      </div>

      {/* Floating Personal Rank */}
      {user && userRankData && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl bg-gradient-to-r from-brand to-[#6366F1] rounded-2xl p-1 shadow-[0_20px_50px_rgba(var(--brand-rgb),0.3)] z-50">
          <div className="bg-[rgb(var(--bg-main))] rounded-xl px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="text-xl md:text-2xl font-black text-white font-jakarta">#{userRankData.rank}</div><div className="hidden sm:block w-[1px] h-8 bg-white/20"></div>
              <div className="flex items-center gap-2 md:gap-3"><div className="w-8 h-8 rounded-lg bg-brand/20 flex items-center justify-center text-brand font-bold text-xs border border-brand/50">Y</div><div><p className="text-white font-bold text-sm leading-tight">You</p><p className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest font-bold">Global Ranking</p></div></div>
            </div>
            <div className="text-right"><p className="text-brand font-black text-base md:text-lg">{userRankData.points} <span className="text-[10px] md:text-xs text-gray-500">PTS</span></p></div>
          </div>
        </div>
      )}
    </div>
  );
};