import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useUserStore } from '../../store/userStore';

const TOURNAMENT_QUESTIONS = [
  { q: 'What is the output of: typeof null?', opts: ['null', 'undefined', 'object', 'boolean'], ans: 2 },
  { q: 'Which layer of OSI handles routing?', opts: ['Transport', 'Network', 'Data Link', 'Session'], ans: 1 },
  { q: 'Big-O of accessing a hash map element?', opts: ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], ans: 1 },
  { q: 'What does ACID stand for in databases?', opts: ['Atomicity, Consistency, Isolation, Durability', 'Access, Create, Insert, Delete', 'Aggregate, Combine, Integrate, Deploy', 'Authentication, Caching, Indexing, Distribution'], ans: 0 },
  { q: 'Which protocol uses port 443?', opts: ['HTTP', 'FTP', 'HTTPS', 'SSH'], ans: 2 },
  { q: 'React useEffect cleanup runs when?', opts: ['On mount only', 'On unmount/re-render', 'Never', 'On first render'], ans: 1 },
  { q: 'What is a deadlock?', opts: ['Fast execution', 'Circular waiting between processes', 'Memory overflow', 'Race condition'], ans: 1 },
  { q: 'Which is NOT a JavaScript data type?', opts: ['Symbol', 'Float', 'BigInt', 'Undefined'], ans: 1 },
  { q: 'DNS resolves what?', opts: ['IP to MAC', 'Domain to IP', 'Port to process', 'URL to URI'], ans: 1 },
  { q: 'What is polymorphism?', opts: ['One interface, many implementations', 'One class only', 'No inheritance', 'Static typing'], ans: 0 },
];

const FAKE_PLAYERS = [
  { name: 'NexaByte', rank: 'Diamond' },
  { name: 'ZeroX_Dev', rank: 'Platinum' },
  { name: 'QuantumCoder', rank: 'Master' },
  { name: 'BinaryBlaze', rank: 'Diamond' },
  { name: 'SyntaxSurfer', rank: 'Gold' },
  { name: 'DataVortex', rank: 'Platinum' },
  { name: 'CipherKing', rank: 'Master' },
  { name: 'PixelPioneer', rank: 'Gold' },
  { name: 'AlgoAce', rank: 'Diamond' },
];

interface ProTournamentProps {
  onClose: () => void;
}

export const ProTournament: React.FC<ProTournamentProps> = ({ onClose }) => {
  const { currentPoints, deductPoints, addPoints } = useUserStore();

  const ENTRY_FEE = 50;
  const PRIZE_POOL = 2500;

  const [phase, setPhase] = useState<'lobby' | 'playing' | 'results'>('lobby');
  const [registered, setRegistered] = useState(false);
  const [countdown, setCountdown] = useState(10);

  // Quiz state
  const [questions] = useState(() => [...TOURNAMENT_QUESTIONS].sort(() => Math.random() - 0.5));
  const [qIdx, setQIdx] = useState(0);
  const [timer, setTimer] = useState(15);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);

  // Fake leaderboard
  const [fakeScores, setFakeScores] = useState<number[]>(FAKE_PLAYERS.map(() => 0));

  // Lobby countdown
  useEffect(() => {
    if (phase !== 'lobby' || !registered) return;
    if (countdown <= 0) { setPhase('playing'); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, phase, registered]);

  // Quiz timer
  useEffect(() => {
    if (phase !== 'playing' || answered) return;
    if (timer <= 0) { proceedToNext(); return; }
    const t = setTimeout(() => setTimer(prev => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timer, phase, answered]);

  // Fake score progression
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = setInterval(() => {
      setFakeScores(prev => prev.map(s => {
        if (Math.random() < 0.3) return s + 1;
        return s;
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [phase]);

  const handleRegister = () => {
    if (currentPoints < ENTRY_FEE) return;
    deductPoints(ENTRY_FEE);
    setRegistered(true);
  };

  const handleAnswer = (ansIdx: number) => {
    if (answered) return;
    setAnswered(true);
    if (ansIdx === questions[qIdx].ans) setScore(s => s + 1);
    setTimeout(proceedToNext, 800);
  };

  const proceedToNext = () => {
    if (qIdx >= questions.length - 1) {
      setPhase('results');
      return;
    }
    setQIdx(i => i + 1);
    setTimer(15);
    setAnswered(false);
  };

  // Compute leaderboard
  const leaderboard = useMemo(() => {
    const entries = [
      { name: 'You', score, isUser: true, rank: '' },
      ...FAKE_PLAYERS.map((p, i) => ({ name: p.name, score: fakeScores[i], isUser: false, rank: p.rank })),
    ].sort((a, b) => b.score - a.score);
    return entries;
  }, [score, fakeScores]);

  const userRank = leaderboard.findIndex(e => e.isUser) + 1;

  // Award prizes on results
  useEffect(() => {
    if (phase !== 'results') return;
    if (userRank === 1) {
      addPoints(Math.round(PRIZE_POOL * 0.5));
      confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 }, colors: ['#A855F7', '#22c55e', '#F59E0B'] });
    } else if (userRank === 2) {
      addPoints(Math.round(PRIZE_POOL * 0.3));
    } else if (userRank === 3) {
      addPoints(Math.round(PRIZE_POOL * 0.15));
    }
  }, [phase]);

  return (
    <div className="w-full animate-[slide-up-fade_0.3s_ease-out]">
      {/* LOBBY */}
      {phase === 'lobby' && (
        <div className="max-w-xl mx-auto space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 flex items-center justify-center text-3xl mx-auto mb-4 shadow-[0_0_30px_rgba(234,179,8,0.2)]">🏆</div>
            <h3 className="text-2xl font-black text-white font-jakarta">Pro Tournament</h3>
            <p className="text-sm text-gray-400 mt-1">Compete against 9 players for the prize pool</p>
          </div>

          {/* Event Card */}
          <div className="bg-gradient-to-br from-[rgb(var(--bg-card))] to-[#111] border border-white/10 rounded-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 p-5 border-b border-white/10">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[9px] font-black text-yellow-400 uppercase tracking-widest mb-1">Live Event</p>
                  <h4 className="text-lg font-black text-white">Rapid Knowledge Blitz</h4>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Prize Pool</p>
                  <p className="text-lg font-black text-yellow-400 font-jakarta">{PRIZE_POOL} PTS</p>
                </div>
              </div>
            </div>
            <div className="p-5 grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Entry Fee</p>
                <p className="text-base font-black text-white">{ENTRY_FEE} PTS</p>
              </div>
              <div className="text-center">
                <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Questions</p>
                <p className="text-base font-black text-white">10</p>
              </div>
              <div className="text-center">
                <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Players</p>
                <p className="text-base font-black text-white">{registered ? '10/10' : '9/10'}</p>
              </div>
            </div>
          </div>

          {/* Prize Distribution */}
          <div className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-4">
            <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3">Prize Distribution</p>
            <div className="space-y-2">
              <div className="flex justify-between items-center"><span className="text-xs font-bold text-yellow-400">🥇 1st Place</span><span className="text-xs font-black text-white">{Math.round(PRIZE_POOL * 0.5)} PTS</span></div>
              <div className="flex justify-between items-center"><span className="text-xs font-bold text-gray-300">🥈 2nd Place</span><span className="text-xs font-black text-white">{Math.round(PRIZE_POOL * 0.3)} PTS</span></div>
              <div className="flex justify-between items-center"><span className="text-xs font-bold text-orange-400">🥉 3rd Place</span><span className="text-xs font-black text-white">{Math.round(PRIZE_POOL * 0.15)} PTS</span></div>
            </div>
          </div>

          {!registered ? (
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-3 rounded-xl text-xs font-bold text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10 transition-all">Cancel</button>
              <button onClick={handleRegister} disabled={currentPoints < ENTRY_FEE} className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${currentPoints >= ENTRY_FEE ? 'bg-yellow-500 text-black hover:bg-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.3)]' : 'bg-white/5 text-gray-600 cursor-not-allowed'}`}>
                Register ({ENTRY_FEE} PTS)
              </button>
            </div>
          ) : (
            <div className="text-center py-4 bg-[#22c55e]/10 border border-[#22c55e]/20 rounded-xl">
              <p className="text-sm font-black text-[#22c55e]">✓ Registered! Starting in {countdown}s...</p>
            </div>
          )}
        </div>
      )}

      {/* PLAYING */}
      {phase === 'playing' && (
        <div className="max-w-4xl mx-auto flex gap-6 flex-col lg:flex-row">
          {/* Quiz */}
          <div className="flex-1">
            <div className="flex justify-between items-center mb-4">
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Question {qIdx + 1}/10</p>
              <div className={`px-3 py-1.5 rounded-lg text-xs font-black ${timer <= 3 ? 'bg-red-500/10 text-red-500 animate-pulse' : 'bg-white/5 text-white'}`}>{timer}s</div>
            </div>

            <div className="h-1 bg-white/5 rounded-full mb-6"><div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${(timer / 15) * 100}%` }} /></div>

            <h2 className="text-lg font-black text-white mb-6">{questions[qIdx].q}</h2>

            <div className="space-y-3">
              {questions[qIdx].opts.map((opt, i) => {
                const isCorrect = i === questions[qIdx].ans;
                const isSelected = answered && i === questions[qIdx].ans;
                return (
                  <button key={i} onClick={() => handleAnswer(i)} disabled={answered}
                    className={`w-full p-4 rounded-xl text-left text-sm font-bold transition-all border flex items-center gap-3 ${
                      answered
                        ? isCorrect ? 'bg-[#22c55e]/20 border-[#22c55e]/50 text-white' : 'bg-white/[0.02] border-white/5 text-gray-500'
                        : 'bg-[rgb(var(--bg-card))] border-white/10 text-white hover:border-yellow-500/50 hover:bg-yellow-500/5'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-black ${isSelected ? 'bg-[#22c55e] text-white' : 'bg-white/5 text-gray-500'}`}>{['A', 'B', 'C', 'D'][i]}</span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Leaderboard */}
          <div className="w-full lg:w-72 bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-4 h-fit">
            <p className="text-[9px] font-black text-yellow-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span> Live Leaderboard
            </p>
            <div className="space-y-2">
              {leaderboard.slice(0, 10).map((entry, i) => (
                <div key={entry.name} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${entry.isUser ? 'bg-brand/10 border border-brand/30 text-white font-black' : 'text-gray-400'}`}>
                  <div className="flex items-center gap-2">
                    <span className={`w-5 text-center font-black ${i < 3 ? ['text-yellow-400', 'text-gray-300', 'text-orange-400'][i] : 'text-gray-600'}`}>{i + 1}</span>
                    <span className={entry.isUser ? 'text-brand' : ''}>{entry.name}</span>
                  </div>
                  <span className="font-black">{entry.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RESULTS */}
      {phase === 'results' && (
        <div className="max-w-lg mx-auto text-center space-y-6 py-8">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center text-4xl mx-auto shadow-2xl ${userRank <= 3 ? 'bg-yellow-500/20 border-2 border-yellow-500 shadow-[0_0_40px_rgba(234,179,8,0.3)]' : 'bg-white/10 border-2 border-white/20'}`}>
            {userRank === 1 ? '🥇' : userRank === 2 ? '🥈' : userRank === 3 ? '🥉' : '🏅'}
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Tournament Complete</p>
            <h2 className="text-3xl font-black text-white font-jakarta">#{userRank} <span className="text-lg text-gray-400">of 10</span></h2>
            <p className="text-sm text-gray-400 mt-1">Score: <span className="text-white font-black">{score}/10</span></p>
          </div>

          {userRank <= 3 && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-6">
              <p className="text-[10px] font-black text-yellow-400 uppercase tracking-widest mb-1">Prize Won</p>
              <p className="text-2xl font-black text-yellow-400 font-jakarta">
                +{userRank === 1 ? Math.round(PRIZE_POOL * 0.5) : userRank === 2 ? Math.round(PRIZE_POOL * 0.3) : Math.round(PRIZE_POOL * 0.15)} PTS
              </p>
            </div>
          )}

          {/* Final Leaderboard */}
          <div className="bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl p-4 text-left">
            <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3">Final Standings</p>
            {leaderboard.slice(0, 5).map((entry, i) => (
              <div key={entry.name} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs mb-1 ${entry.isUser ? 'bg-brand/10 border border-brand/30 text-white font-black' : 'text-gray-400'}`}>
                <div className="flex items-center gap-2">
                  <span className={`w-5 text-center font-black ${i < 3 ? ['text-yellow-400', 'text-gray-300', 'text-orange-400'][i] : 'text-gray-600'}`}>{['🥇', '🥈', '🥉'][i] || `${i + 1}`}</span>
                  <span>{entry.name}</span>
                </div>
                <span className="font-black">{entry.score}/10</span>
              </div>
            ))}
          </div>

          <button onClick={onClose} className="w-full py-4 rounded-xl text-xs font-black uppercase tracking-widest bg-white text-black hover:bg-brand hover:text-white transition-all">
            Back to Arena
          </button>
        </div>
      )}
    </div>
  );
};
