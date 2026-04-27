import React, { useState, useMemo, useEffect } from 'react';
import { useUserStore } from '../../store/userStore';
import { supabase } from '../../lib/supabase';

export const InsightsView: React.FC = () => {
  const { addPoints, addNotification, setStreakDays, updateLaiScores, currentPoints } = useUserStore();

  const [challengeView, setChallengeView] = useState<'grid' | 'solve'>('grid');
  const [activeChallenge, setActiveChallenge] = useState<any>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isFirstTry, setIsFirstTry] = useState(true);
  const [topUsers, setTopUsers] = useState<any[]>([]);
  const [dailyChallenges, setDailyChallenges] = useState<any[]>([]);

  useEffect(() => {
    async function fetchInsightsData() {
      // Fetch users
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .order('points', { ascending: false })
        .limit(3);
      if (profiles) setTopUsers(profiles);

      // Fetch dynamic challenges
      const { data: challenges } = await supabase
        .from('daily_challenges')
        .select('*')
        .order('created_at', { ascending: false });
      if (challenges) setDailyChallenges(challenges);
    }
    void fetchInsightsData();
  }, []);

  const handleOpenChallenge = (challenge: any) => { 
    setActiveChallenge(challenge); 
    setSelectedAnswer(null); 
    setIsSubmitted(false); 
    setIsFirstTry(true);
    setChallengeView('solve'); 
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswer === null || !activeChallenge) return;
    setIsSubmitted(true);
    
    const isCorrect = selectedAnswer === activeChallenge.correctAnswer;
    if (isCorrect) {
      const bonus = isFirstTry ? Math.round(activeChallenge.reward * 1.5) : activeChallenge.reward;
      addPoints(bonus);
      // 🚀 Brain Integration (Zustand)
      setStreakDays((prev) => prev + 1);
      updateLaiScores((prev) => ({
        ...prev,
        consistency: Math.min(100, prev.consistency + 5)
      }));

      addNotification({
        title: isFirstTry ? '🔥 First-Try Bonus!' : '✅ Challenge Solved!',
        message: `+${bonus} V-Rewards earned${isFirstTry ? ' (1.5x streak bonus)' : ''}`,
        type: 'success'
      });
    }
  };

  const handleRetry = () => {
    setSelectedAnswer(null);
    setIsSubmitted(false);
    setIsFirstTry(false);
  };
  // Calculate hours remaining until midnight
  const hoursUntilMidnight = useMemo(() => {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 3600000));
  }, []);

  // Mock difficulty assignment based on challenge properties
  const getDifficulty = (challenge: any) => {
    const pts = challenge.reward || 0;
    if (pts >= 30) return { label: 'Hard', color: '#ef4444', emoji: '🔴', bg: 'bg-red-500/10 border-red-500/20 text-red-400' };
    if (pts >= 20) return { label: 'Medium', color: '#f59e0b', emoji: '🟡', bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400' };
    return { label: 'Easy', color: '#22c55e', emoji: '🟢', bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' };
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col pt-4 sm:pt-6">
      {challengeView === 'grid' && (
        <>
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-6 sm:mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black font-jakarta text-white mb-2 tracking-tight">Daily Challenge</h2>
              <p className="text-gray-400 text-xs sm:text-sm font-medium max-w-lg">One tricky code snippet every morning. Solve it on the first try for a 1.5× streak bonus.</p>
            </div>

            {/* Streak Counter */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl">
                <span className="text-lg sm:text-xl">🔥</span>
                <div>
                  <p className="text-sm sm:text-base font-black text-orange-400">{currentPoints > 0 ? Math.floor(currentPoints / 100) : 0}</p>
                  <p className="text-[8px] sm:text-[9px] font-black text-orange-400/60 uppercase tracking-widest">Day Streak</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-brand/10 border border-brand/20 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl">
                <span className="text-lg sm:text-xl">⏰</span>
                <div>
                  <p className="text-sm sm:text-base font-black text-brand">{hoursUntilMidnight}h left</p>
                  <p className="text-[8px] sm:text-[9px] font-black text-brand/60 uppercase tracking-widest">2× Bonus</p>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Top Solvers — Mini Leaderboard */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-6 sm:mb-8 px-1">
            <span className="text-[9px] sm:text-[10px] font-black text-gray-600 uppercase tracking-widest">Today's Top:</span>
            {topUsers.map((user, i) => (
              <div key={i} className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-full">
                <span className="text-xs sm:text-sm">🧑‍💻</span>
                <span className="text-[9px] sm:text-[10px] font-bold text-gray-400">{user.display_name || 'User'}</span>
                <span className="text-[9px] sm:text-[10px] font-black text-brand">{user.points}pts</span>
              </div>
            ))}
            {topUsers.length === 0 && <span className="text-[9px] text-gray-600 font-bold">No data yet</span>}
          </div>

          {/* Filter Tags */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
            <button className="whitespace-nowrap px-4 py-2 min-h-[44px] rounded-full bg-brand text-white text-xs font-bold shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]">All Challenges</button>
            {['JavaScript', 'Python', 'Java', 'CSS'].map(tag => (
              <button key={tag} className="whitespace-nowrap px-4 py-2 min-h-[44px] rounded-full bg-[rgb(var(--bg-card))] border border-white/10 text-gray-400 hover:text-white text-xs font-bold transition-all">{tag}</button>
            ))}
          </div>

          {/* Challenge Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {dailyChallenges.length === 0 ? (
              <div className="col-span-full py-8 text-center bg-white/5 rounded-2xl border border-white/5">
                <div className="text-3xl mb-2 opacity-50">🎯</div>
                <p className="text-sm font-bold text-gray-400">No active challenges for today.</p>
                <p className="text-xs text-gray-600 mt-1">Check back later when new challenges are posted!</p>
              </div>
            ) : dailyChallenges.map((challenge: any) => {
              const diff = getDifficulty(challenge);
              return (
                <div
                  key={challenge.id}
                  onClick={() => handleOpenChallenge(challenge)}
                  className={`bg-gradient-to-br ${challenge.theme} border border-white/10 rounded-[1.5rem] p-4 sm:p-5 flex flex-col justify-between h-56 sm:h-64 relative overflow-hidden group cursor-pointer shadow-lg hover:-translate-y-1 transition-all duration-300 min-h-[44px]`}
                  style={{
                    boxShadow: `0 0 0 0 transparent`,
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 30px ${diff.color}25, 0 0 0 1px ${diff.color}40`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = '0 0 0 0 transparent';
                  }}
                >
                  <div className="relative z-10 flex justify-between items-start">
                    <span className="text-[9px] font-black bg-black/30 text-white px-2.5 py-1 rounded-lg uppercase tracking-widest backdrop-blur-sm border border-white/5">{challenge.topic}</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[8px] sm:text-[9px] font-black px-2 py-0.5 rounded-md border ${diff.bg}`}>
                        {diff.emoji} {diff.label}
                      </span>
                    </div>
                  </div>

                  {/* Code preview with typing effect styling */}
                  <div className="relative z-10 my-2 sm:my-3 flex-1 flex items-center">
                    <pre className="text-[9px] sm:text-[10px] text-white/70 font-mono leading-relaxed line-clamp-3 sm:line-clamp-4 overflow-hidden bg-black/50 rounded-xl p-3 sm:p-4 w-full border border-white/5">
                      {challenge.codeSnippet?.split('\\n').slice(0, 3).join('\n')}...
                    </pre>
                  </div>

                  <div className="relative z-10">
                    <h3 className="text-sm sm:text-base font-black text-white leading-tight mb-2 sm:mb-3 line-clamp-1">{challenge.title}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] sm:text-[10px] font-bold text-white/70 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        {challenge.readTime}
                      </span>
                      <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-white/60">
                        {challenge.language}
                      </span>
                      {challenge.status === 'read'
                        ? <span className="text-[9px] font-black text-[#22c55e] bg-[#22c55e]/20 px-2 py-1 rounded-lg flex items-center gap-1">✓ Solved</span>
                        : <span className="text-[9px] font-black text-yellow-400 bg-yellow-500/20 px-2 py-1 rounded-lg">+{challenge.reward} PTS</span>
                      }
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── SOLVE VIEW ── */}
      {challengeView === 'solve' && activeChallenge && (
        <div className="fixed inset-0 z-[100] bg-[rgb(var(--bg-main))] flex flex-col animate-[slide-up-fade_0.3s_ease-out]">
          {/* Header */}
          <div className="h-16 border-b border-white/10 bg-[rgb(var(--bg-card))] flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-brand uppercase tracking-widest">Daily Challenge</span>
              <span className="text-[10px] font-bold text-gray-500">· {activeChallenge.topic}</span>
            </div>
            <button onClick={() => setChallengeView('grid')} className="text-[10px] font-bold text-gray-500 border border-white/10 px-4 py-2 rounded-lg hover:text-white transition-all uppercase tracking-widest">Close</button>
          </div>

          <div className="flex-1 overflow-y-auto flex flex-col items-center p-6 md:p-10">
            <div className="w-full max-w-3xl">
              {/* Challenge Title */}
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-brand/10 border border-brand/30 flex items-center justify-center">
                  <span className="text-lg">💻</span>
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">{activeChallenge.title}</h2>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{activeChallenge.language} · {activeChallenge.readTime} to solve</p>
                </div>
                {isFirstTry && !isSubmitted && (
                  <span className="ml-auto text-[9px] font-black text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-full uppercase tracking-widest animate-pulse">
                    🔥 1.5× First-Try Bonus Active
                  </span>
                )}
              </div>

              {/* Code Block */}
              <div className="bg-[#0d1117] border border-white/10 rounded-2xl p-6 mb-8 shadow-[0_10px_40px_rgba(0,0,0,0.5)] relative overflow-hidden">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f56]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#27c93f]"></div>
                  <span className="ml-3 text-[9px] font-bold text-gray-500 uppercase tracking-widest">{activeChallenge.language}</span>
                </div>
                <pre className="text-sm md:text-base text-[#e6edf3] font-mono leading-relaxed whitespace-pre-wrap">
                  {activeChallenge.codeSnippet?.replace(/\\n/g, '\n')}
                </pre>
              </div>

              {/* Answer Options */}
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Choose the correct answer:</p>
              <div className="space-y-3 mb-8">
                {activeChallenge.options?.map((opt: string, i: number) => {
                  const isCorrect = i === activeChallenge.correctAnswer;
                  const isSelected = selectedAnswer === i;
                  let btnStyle = 'bg-[rgb(var(--bg-card))] border border-white/10 text-white hover:border-brand/50 hover:bg-brand/5';
                  
                  if (isSubmitted) {
                    if (isCorrect) btnStyle = 'bg-[#22c55e]/10 border-2 border-[#22c55e] text-[#22c55e] shadow-[0_0_15px_rgba(34,197,94,0.2)]';
                    else if (isSelected && !isCorrect) btnStyle = 'bg-red-500/10 border-2 border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]';
                    else btnStyle = 'bg-[rgb(var(--bg-card))] border border-white/5 text-gray-500 opacity-50';
                  } else if (isSelected) {
                    btnStyle = 'bg-brand/20 border-2 border-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.2)]';
                  }

                  return (
                    <button 
                      key={i} 
                      onClick={() => !isSubmitted && setSelectedAnswer(i)} 
                      disabled={isSubmitted}
                      className={`w-full text-left p-4 rounded-2xl font-bold text-sm transition-all flex items-center gap-4 ${btnStyle}`}
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-black ${
                        isSubmitted && isCorrect ? 'bg-[#22c55e] text-white' : 
                        isSubmitted && isSelected && !isCorrect ? 'bg-red-500 text-white' :
                        isSelected ? 'bg-brand text-white' : 'bg-white/5 text-gray-500'
                      }`}>
                        {isSubmitted && isCorrect ? '✓' : isSubmitted && isSelected && !isCorrect ? '✗' : ['A', 'B', 'C', 'D'][i]}
                      </span>
                      <code className="font-mono text-sm">{opt}</code>
                    </button>
                  );
                })}
              </div>

              {/* Submit / Result */}
              {!isSubmitted ? (
                <button 
                  onClick={handleSubmitAnswer} 
                  disabled={selectedAnswer === null}
                  className={`w-full py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                    selectedAnswer !== null 
                      ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:opacity-90' 
                      : 'bg-white/5 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Submit Answer
                </button>
              ) : (
                <div className={`p-6 rounded-2xl border ${
                  selectedAnswer === activeChallenge.correctAnswer 
                    ? 'bg-[#22c55e]/5 border-[#22c55e]/20' 
                    : 'bg-red-500/5 border-red-500/20'
                }`}>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-2xl">{selectedAnswer === activeChallenge.correctAnswer ? '🎉' : '😔'}</span>
                    <div>
                      <p className={`text-lg font-black ${selectedAnswer === activeChallenge.correctAnswer ? 'text-[#22c55e]' : 'text-red-400'}`}>
                        {selectedAnswer === activeChallenge.correctAnswer 
                          ? (isFirstTry ? 'First-Try Perfect! 🔥' : 'Correct!') 
                          : 'Incorrect'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {selectedAnswer === activeChallenge.correctAnswer 
                          ? `+${isFirstTry ? Math.round(activeChallenge.reward * 1.5) : activeChallenge.reward} V-Rewards earned` 
                          : 'Review the explanation below'}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed mb-4">{activeChallenge.explanation}</p>
                  <div className="flex gap-3">
                    {selectedAnswer !== activeChallenge.correctAnswer && (
                      <button onClick={handleRetry} className="flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-all">
                        Try Again
                      </button>
                    )}
                    <button 
                      onClick={() => setChallengeView('grid')} 
                      className="flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-brand text-white hover:opacity-90 transition-all"
                    >
                      Back to Challenges
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};