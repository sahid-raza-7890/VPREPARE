import React, { useState, useEffect, useRef } from 'react';
import { useUserStore } from '../../store/userStore';

import { supabase } from '../../lib/supabase';

interface DuelQuestion {
  id: string;
  q: string;
  opts: string[];
  ans: number;
}

interface FriendlyDuelProps {
  onClose: () => void;
}

export const FriendlyDuel: React.FC<FriendlyDuelProps> = ({ onClose }) => {
  const { currentPoints, deductPoints, addPoints } = useUserStore();

  const [phase, setPhase] = useState<'wager' | 'matching' | 'battle' | 'result'>('wager');
  const [wager, setWager] = useState(100);
  const [botName] = useState('Opponent');

  // Battle state
  const [questions, setQuestions] = useState<DuelQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [timer, setTimer] = useState(10);
  const [userScore, setUserScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [userAnswer, setUserAnswer] = useState<number | null>(null);
  const botAnswerRef = useRef<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Load questions from Supabase
  useEffect(() => {
    async function load() {
      setLoadingQuestions(true);
      const { data, error } = await supabase
        .from('arena_questions')
        .select('*')
        .limit(10);
      
      if (data && !error) {
        setQuestions(data.sort(() => Math.random() - 0.5).slice(0, 5));
      }
      setLoadingQuestions(false);
    }
    load();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (phase !== 'battle' || showResult || questions.length === 0) return;
    if (timer <= 0) {
      const q = questions[qIdx];
      if (q && botAnswerRef.current === q.ans) setBotScore(s => s + 1);
      if (qIdx >= questions.length - 1) { setPhase('result'); return; }
      setShowResult(true);
      setTimeout(() => { setQIdx(i => i + 1); setTimer(10); setUserAnswer(null); botAnswerRef.current = null; setShowResult(false); }, 1200);
      return;
    }
    const t = setTimeout(() => setTimer(prev => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timer, phase, showResult, qIdx, questions]);

  // Bot answer simulation
  useEffect(() => {
    if (phase !== 'battle' || showResult) return;
    botAnswerRef.current = null;
    const delay = 1000 + Math.random() * 3000;
    const timeout = setTimeout(() => {
      if (questions.length === 0) return;
      const botCorrect = Math.random() < 0.6;
      const q = questions[qIdx];
      if (q) botAnswerRef.current = botCorrect ? q.ans : (q.ans + 1 + Math.floor(Math.random() * 3)) % 4;
    }, delay);
    return () => clearTimeout(timeout);
  }, [qIdx, phase, showResult]);

  const handleAnswer = (ansIdx: number) => {
    if (userAnswer !== null) return;
    setUserAnswer(ansIdx);
    const q = questions[qIdx];
    if (ansIdx === q.ans) setUserScore(s => s + 1);
    setTimeout(() => {
      if (botAnswerRef.current === q.ans) setBotScore(s => s + 1);
      if (qIdx >= questions.length - 1) { setPhase('result'); return; }
      setShowResult(true);
      setTimeout(() => { setQIdx(i => i + 1); setTimer(10); setUserAnswer(null); botAnswerRef.current = null; setShowResult(false); }, 1200);
    }, 800);
  };

  const startMatch = () => {
    if (currentPoints < wager) return;
    deductPoints(wager);
    setPhase('matching');
    setTimeout(() => setPhase('battle'), 2500);
  };

  const isWin = userScore > botScore;
  const isDraw = userScore === botScore;

  // Award points in useEffect — NOT during render
  useEffect(() => {
    if (phase !== 'result') return;
    if (isWin) addPoints(wager * 2);
    else if (isDraw) addPoints(wager);
  }, [phase]);

  return (
    <div className="w-full animate-[slide-up-fade_0.3s_ease-out]">
      {/* WAGER SCREEN */}
      {phase === 'wager' && (
        <div className="max-w-md mx-auto text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-brand/10 border border-brand/30 flex items-center justify-center text-3xl mx-auto shadow-[0_0_30px_rgba(var(--brand-rgb),0.2)]">⚔️</div>
          <div>
            <h3 className="text-2xl font-black text-white font-jakarta mb-2">Friendly 1v1 Duel</h3>
            <p className="text-sm text-gray-400">Wager your V-Rewards. 5 rapid-fire questions. 10 seconds each.</p>
          </div>

          <div className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-6 space-y-4">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block">Set Your Wager</label>
            <div className="flex items-center gap-3">
              {[50, 100, 200, 500].map(amt => (
                <button key={amt} onClick={() => setWager(amt)} className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${wager === amt ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]' : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'}`}>
                  {amt}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-500 font-bold">Balance: <span className="text-white">{currentPoints} PTS</span> · Win: <span className="text-[#22c55e]">+{wager * 2}</span> · Lose: <span className="text-red-400">-{wager}</span></p>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl text-xs font-bold text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10 transition-all">Cancel</button>
            <button onClick={startMatch} disabled={currentPoints < wager} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentPoints >= wager ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:scale-[1.02]' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}>
              Find Opponent
            </button>
          </div>
        </div>
      )}

      {/* MATCHING */}
      {phase === 'matching' && (
        <div className="max-w-md mx-auto text-center py-20 space-y-6">
          <div className="flex items-center justify-center gap-8">
            <div className="w-16 h-16 rounded-full bg-brand/20 border-2 border-brand flex items-center justify-center text-white font-black text-xl">Y</div>
            <div className="text-2xl font-black text-gray-500 animate-pulse">VS</div>
            <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-white/20 flex items-center justify-center text-white font-black text-xl animate-pulse">?</div>
          </div>
          {loadingQuestions ? (
            <div className="py-20 flex flex-col items-center">
               <svg className="w-8 h-8 animate-spin text-brand mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
               <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">Loading Battle Arena...</p>
            </div>
          ) : (
            <>
              <p className="text-sm font-black text-white">Finding opponent...</p>
              <p className="text-xs text-gray-500 mt-1">Matching you with a player of similar rank</p>
              <svg className="w-6 h-6 animate-spin text-brand mx-auto mt-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
            </>
          )}
        </div>
      )}

      {/* BATTLE */}
      {phase === 'battle' && questions.length === 0 ? (
        <div className="max-w-3xl mx-auto text-center py-20">
          <p className="text-xl font-black text-gray-400">Match interrupted.</p>
          <p className="text-sm text-gray-600 mt-2">No arena questions currently available in database.</p>
          <button onClick={() => { addPoints(wager); onClose(); }} className="mt-6 w-full py-4 rounded-xl text-xs font-black uppercase tracking-widest bg-white text-black hover:bg-brand hover:text-white transition-all">Claim Wager Refund & Exit</button>
        </div>
      ) : phase === 'battle' && (
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6 bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand/20 border border-brand flex items-center justify-center text-white font-black text-sm">Y</div>
              <div><p className="text-xs font-black text-white">You</p><p className="text-lg font-black text-brand font-jakarta">{userScore}</p></div>
            </div>
            <div className="text-center">
              <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Q{qIdx + 1}/5</p>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-black border-2 ${timer <= 3 ? 'text-red-500 border-red-500 animate-pulse' : 'text-white border-white/20'}`}>{timer}</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right"><p className="text-xs font-black text-white">{botName}</p><p className="text-lg font-black text-orange-400 font-jakarta">{botScore}</p></div>
              <div className="w-10 h-10 rounded-full bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-white font-black text-sm">🤖</div>
            </div>
          </div>
          <div className="h-1 bg-white/5 rounded-full mb-6 overflow-hidden"><div className={`h-full rounded-full transition-all duration-1000 ${timer <= 3 ? 'bg-red-500' : 'bg-brand'}`} style={{ width: `${(timer / 10) * 100}%` }} /></div>
          <h2 className="text-xl font-black text-white mb-6 leading-snug">{questions[qIdx].q}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {questions[qIdx].opts.map((opt: string, i: number) => {
              const isCorrect = i === questions[qIdx].ans;
              const isSelected = userAnswer === i;
              return (
                <button key={i} onClick={() => handleAnswer(i)} disabled={userAnswer !== null}
                  className={`p-4 rounded-2xl text-left text-sm font-bold transition-all border flex items-center gap-3 ${userAnswer !== null ? isCorrect ? 'bg-[#22c55e]/20 border-[#22c55e]/50 text-white' : isSelected ? 'bg-red-500/20 border-red-500/50 text-red-300' : 'bg-white/[0.02] border-white/5 text-gray-500' : 'bg-[rgb(var(--bg-card))] border-white/10 text-white hover:border-brand/50 hover:bg-brand/5'}`}
                >
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-black ${isSelected ? (isCorrect ? 'bg-[#22c55e] text-white' : 'bg-red-500 text-white') : 'bg-white/5 text-gray-500'}`}>{['A', 'B', 'C', 'D'][i]}</span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* RESULT */}
      {phase === 'result' && (
        <div className="max-w-md mx-auto text-center space-y-6 py-8">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center text-5xl mx-auto shadow-2xl ${isWin ? 'bg-[#22c55e]/20 border-2 border-[#22c55e] shadow-[0_0_40px_rgba(34,197,94,0.3)]' : isDraw ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-red-500/20 border-2 border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]'}`}>
            {isWin ? '🏆' : isDraw ? '🤝' : '😔'}
          </div>
          <div>
            <h2 className={`text-3xl font-black font-jakarta mb-2 ${isWin ? 'text-[#22c55e]' : isDraw ? 'text-yellow-400' : 'text-red-500'}`}>
              {isWin ? 'Victory!' : isDraw ? 'Draw!' : 'Defeated'}
            </h2>
            <p className="text-sm text-gray-400">
              You: <span className="text-white font-black">{userScore}</span> vs {botName}: <span className="text-white font-black">{botScore}</span>
            </p>
          </div>

          <div className={`bg-[rgb(var(--bg-card))] border rounded-2xl p-6 ${isWin ? 'border-[#22c55e]/20' : isDraw ? 'border-yellow-500/20' : 'border-red-500/20'}`}>
            <p className={`text-2xl font-black font-jakarta ${isWin ? 'text-[#22c55e]' : isDraw ? 'text-yellow-400' : 'text-red-500'}`}>
              {isWin ? `+${wager * 2} PTS` : isDraw ? `+${wager} PTS (refund)` : `-${wager} PTS`}
            </p>
          </div>

          <button onClick={onClose} className="w-full py-4 rounded-xl text-xs font-black uppercase tracking-widest bg-white text-black hover:bg-brand hover:text-white transition-all">
            Back to Arena
          </button>
        </div>
      )}
    </div>
  );
};
