import React, { useState, useMemo } from 'react';
import { EDUCATION_BOARDS, STREAMS, getBoardYearLabel, type BoardInfo } from '../../../lib/boardData';
import { useUserStore } from '../../../store/userStore';
import { Breadcrumb } from '../shared/Breadcrumb';

interface InterOnboardingProps {
  onGoCatalog: () => void;
  onGoIntermediate: () => void;
  onComplete: (year: 1 | 2, boardId: string, streamId: string) => void;
}

type Step = 1 | 2 | 3;

export const InterOnboarding: React.FC<InterOnboardingProps> = ({
  onGoCatalog,
  onGoIntermediate,
  onComplete,
}) => {
  const { setIntermediatePrefs } = useUserStore();
  const [step, setStep] = useState<Step>(1);
  const [selectedYear, setSelectedYear] = useState<1 | 2 | null>(null);
  const [selectedBoard, setSelectedBoard] = useState<BoardInfo | null>(null);
  const [selectedStream, setSelectedStream] = useState<string | null>(null);
  const [boardSearch, setBoardSearch] = useState('');

  // Filter boards by search
  const filteredBoards = useMemo(() => {
    if (!boardSearch.trim()) return EDUCATION_BOARDS;
    const q = boardSearch.toLowerCase();
    return EDUCATION_BOARDS.filter(
      b => b.name.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q) || b.state.toLowerCase().includes(q)
    );
  }, [boardSearch]);

  const nationalBoards = filteredBoards.filter(b => b.type === 'national');
  const stateBoards = filteredBoards.filter(b => b.type === 'state');

  const handleYearSelect = (year: 1 | 2) => {
    setSelectedYear(year);
    setStep(2);
  };

  const handleBoardSelect = (board: BoardInfo) => {
    setSelectedBoard(board);
    setStep(3);
  };

  const handleStreamSelect = (streamId: string) => {
    setSelectedStream(streamId);
    if (selectedYear && selectedBoard) {
      setIntermediatePrefs(selectedBoard.id, streamId, selectedYear);
      setTimeout(() => onComplete(selectedYear, selectedBoard.id, streamId), 300);
    }
  };

  const yearLabel = selectedBoard && selectedYear
    ? getBoardYearLabel(selectedBoard.id, selectedYear)
    : selectedYear === 1 ? 'Class 11' : 'Class 12';

  return (
    <div className="space-y-6 sm:space-y-8 animate-[slide-up-fade_0.4s_ease-out]">
      <Breadcrumb crumbs={[
        { label: 'Courses', onClick: onGoCatalog },
        { label: 'Intermediate', onClick: onGoIntermediate },
      ]} />

      {/* Progress Indicator */}
      <div className="flex items-center gap-3 sm:gap-4 max-w-md mx-auto">
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <button
              onClick={() => s < step ? setStep(s as Step) : undefined}
              className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center text-sm sm:text-base font-black transition-all min-h-[44px] ${
                s === step
                  ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.5)] scale-110'
                  : s < step
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 cursor-pointer hover:scale-105'
                  : 'bg-white/5 text-gray-600 border border-white/10'
              }`}
            >
              {s < step ? '✓' : s}
            </button>
            {s < 3 && (
              <div className={`flex-1 h-0.5 rounded-full transition-all ${s < step ? 'bg-emerald-500/50' : 'bg-white/10'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* STEP 1: Year Selection */}
      {step === 1 && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] text-center space-y-6 sm:space-y-8">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">Select Your Academic Year</h2>
            <p className="text-gray-500 text-sm mt-2">Choose the year you're currently studying in.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-2xl mx-auto">
            {[
              { year: 1 as const, title: 'Class 11', subtitle: '1st Year', icon: '📗', gradient: 'from-blue-500/10 to-cyan-500/10', border: 'hover:border-blue-500/40' },
              { year: 2 as const, title: 'Class 12', subtitle: '2nd Year', icon: '📘', gradient: 'from-purple-500/10 to-pink-500/10', border: 'hover:border-purple-500/40' },
            ].map((opt) => (
              <button
                key={opt.year}
                onClick={() => handleYearSelect(opt.year)}
                className={`group relative overflow-hidden rounded-[2rem] border border-white/10 ${opt.border} bg-white/[0.03] p-8 sm:p-10 text-left transition-all duration-300 hover:-translate-y-2 min-h-[44px]`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${opt.gradient} opacity-0 group-hover:opacity-100 transition-opacity`} />
                <div className="relative z-10">
                  <div className="text-4xl sm:text-5xl mb-4">{opt.icon}</div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white mb-1">{opt.title}</h3>
                  <p className="text-sm text-gray-400 font-bold">{opt.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: Board Selection */}
      {step === 2 && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] space-y-6">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">Choose Your Education Board</h2>
            <p className="text-gray-500 text-sm mt-2">This personalizes your syllabus and subject names.</p>
          </div>

          {/* Search */}
          <div className="relative max-w-xl mx-auto group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <svg className="w-5 h-5 text-gray-500 group-focus-within:text-brand transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
            <input
              type="text"
              value={boardSearch}
              onChange={(e) => setBoardSearch(e.target.value)}
              placeholder="Search boards by name or state..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-sm font-bold text-white placeholder:text-gray-600 focus:outline-none focus:border-brand/50 transition-all min-h-[44px]"
              style={{ fontSize: '16px' }}
            />
          </div>

          {/* National Boards */}
          {nationalBoards.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-3 px-1">National Boards</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {nationalBoards.map((board) => (
                  <button
                    key={board.id}
                    onClick={() => handleBoardSelect(board)}
                    className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 text-left transition-all hover:-translate-y-1 hover:border-brand/40 hover:bg-brand/5 min-h-[44px]"
                  >
                    <p className="text-lg sm:text-xl font-black text-white group-hover:text-brand transition-colors">{board.shortName}</p>
                    <p className="text-[10px] sm:text-xs text-gray-500 mt-1 leading-snug">{board.name}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* State Boards */}
          {stateBoards.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1">State Boards ({stateBoards.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[50vh] overflow-y-auto scrollbar-hide pr-1">
                {stateBoards.map((board) => (
                  <button
                    key={board.id}
                    onClick={() => handleBoardSelect(board)}
                    className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:-translate-y-1 hover:border-white/20 min-h-[44px]"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm sm:text-base font-black text-white">{board.shortName}</p>
                      <span className="text-[9px] font-bold text-gray-600 bg-white/5 px-2 py-0.5 rounded-full">{board.state}</span>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1.5 truncate">{board.terminology.class11} / {board.terminology.class12}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredBoards.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-sm">No boards found. Try a different search.</p>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: Stream Selection */}
      {step === 3 && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] space-y-6 sm:space-y-8 text-center">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">What is your focus area?</h2>
            <p className="text-gray-500 text-sm mt-2">
              {selectedBoard?.shortName} · {yearLabel}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 max-w-4xl mx-auto">
            {STREAMS.map((stream) => (
              <button
                key={stream.id}
                onClick={() => handleStreamSelect(stream.id)}
                className={`group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 sm:p-8 text-left transition-all duration-300 hover:-translate-y-2 min-h-[44px] ${
                  selectedStream === stream.id ? 'border-brand/50 bg-brand/5' : 'hover:border-white/20'
                }`}
              >
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: `radial-gradient(circle at top right, ${stream.color}20, transparent 60%)` }}
                />
                <div className="relative z-10">
                  <div className="text-4xl sm:text-5xl mb-4 sm:mb-6">{stream.icon}</div>
                  <h3 className="text-xl sm:text-2xl font-black text-white mb-2" style={{ color: stream.color }}>{stream.name}</h3>
                  <p className="text-xs sm:text-sm text-gray-400 mb-4 sm:mb-6 font-medium italic">{stream.description}</p>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {stream.subjects.slice(0, 4).map((sub) => (
                      <span
                        key={sub}
                        className="text-[9px] sm:text-[10px] font-bold py-1 px-2 rounded-lg bg-white/5 border border-white/10 text-gray-400"
                      >
                        {sub}
                      </span>
                    ))}
                    {stream.subjects.length > 4 && (
                      <span className="text-[9px] sm:text-[10px] font-bold py-1 px-2 rounded-lg text-gray-600">
                        +{stream.subjects.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Back Button */}
      {step > 1 && (
        <div className="flex justify-center pt-4">
          <button
            onClick={() => setStep((step - 1) as Step)}
            className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest min-h-[44px] px-4"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Go Back
          </button>
        </div>
      )}
    </div>
  );
};
