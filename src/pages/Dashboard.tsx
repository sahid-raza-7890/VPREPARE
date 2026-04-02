import { useState, useEffect } from 'react';
import { useUserStore } from '../store/userStore';

// --- LAYOUT COMPONENTS ---
import { MobileHeader } from '../components/layout/MobileHeader';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';

// --- FEATURE COMPONENTS ---
import { DashboardView } from '../features/dashboard/DashboardView';
import { CoursesView } from '../features/courses/CoursesView';
import { StoryBooksView } from '../features/storybooks/StoryBooksView';
import { RevisionView } from '../features/revisions/RevisionView';
import { InsightsView } from '../features/insights/InsightsView';
import { ArenaView } from '../features/arena/ArenaView';
import { LeaderboardView } from '../features/leaderboard/LeaderboardView';
import { RewardsView } from '../features/rewards/RewardsView';
import { CommunityView } from '../features/community/CommunityView';
import { SettingsView } from '../features/settings/SettingsView';
import { ScenariosView } from '../features/scenarios/ScenariosView';

export default function DashboardLayout({ onLogout }: { onLogout: () => void }) {
  // 1. Navigation & Layout State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [courseView, setCourseView] = useState<'catalog' | 'domain' | 'pre-ad' | 'reading' | 'quiz' | 'post-quiz-ad' | 'post-ad' | 'completed'>('catalog');
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 2. Notifications State
  const [showNotifications, setShowNotifications] = useState(false);

  // 3. 🧠 ZUSTAND GLOBAL STATE
  const { streakDays, weeklyData, isReadingMode } = useUserStore();

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Calendar helper: compute best day
  const weekBest = Math.max(...weeklyData.map(d => d.pts));

  return (
    <div className={`min-h-[100dvh] font-sans flex selection:bg-brand/30 relative bg-[rgb(var(--bg-main))] text-[#F5F5F7] overflow-hidden`}>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&family=Inter:wght@400;500;600;700;800&display=swap');
          body { font-family: 'Inter', sans-serif; }
          .font-jakarta { font-family: 'Plus Jakarta Sans', sans-serif; }
          @keyframes dash { from { stroke-dashoffset: 125; } to { stroke-dashoffset: 15; } }
          @keyframes fill-mastery { from { stroke-dashoffset: 101; } to { stroke-dashoffset: 12; } }
          @keyframes modal-pop { 0% { opacity: 0; transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }
          .animate-modal { animation: modal-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
          @keyframes focus-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(200%); } }
          .animate-focus-sweep::before { content: ''; position: absolute; top: 0; left: 0; width: 50%; height: 100%; background: linear-gradient(to right, transparent, rgba(var(--brand-rgb),0.4), transparent); animation: focus-sweep 2.5s infinite; }
          @keyframes grow-up { from { height: 0%; } }
          .animate-grow { animation: grow-up 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
          @keyframes energy-flow { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
          .animate-energy-flow { background: linear-gradient(90deg, #22c55e, rgb(var(--brand-rgb)), #22c55e); background-size: 200% 100%; animation: energy-flow 3s linear infinite; }
          @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
          .animate-float { animation: float 6s ease-in-out infinite; }
          @keyframes shimmer { 0% { transform: translateX(-150%) skewX(-15deg); } 100% { transform: translateX(250%) skewX(-15deg); } }
          .animate-shimmer { animation: shimmer 3s infinite; }
          @keyframes slide-up-fade { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          .perspective-1000 { perspective: 1000px; }
          .transform-style-3d { transform-style: preserve-3d; }
          .backface-hidden { backface-visibility: hidden; }
          .rotate-y-180 { transform: rotateY(180deg); }
          
          /* ✨ GOOGLE-TIER UI UTILITIES ✨ */
          .glass-card {
            background: rgba(255, 255, 255, 0.03);
            backdrop-filter: blur(24px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          }
          .glass-input {
            background: rgba(0, 0, 0, 0.4);
            border: 1px solid rgba(255, 255, 255, 0.1);
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .glass-input:focus {
            border-color: rgba(var(--brand-rgb), 0.5);
            box-shadow: 0 0 20px rgba(var(--brand-rgb), 0.1);
            background: rgba(0, 0, 0, 0.6);
          }
          .btn-primary-scale {
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .btn-primary-scale:active {
            transform: scale(0.95);
          }
          .btn-primary-scale:hover {
            background-color: rgba(255, 255, 255, 0.1);
          }
          .tracking-tight { letter-spacing: -0.025em; }
          .leading-relaxed { line-height: 1.625; }
        `}
      </style>

      {showNotifications && <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>}

      {/* ✨ MAGICAL CLICK-AWAY BACKDROP FOR MOBILE MENU ✨ */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* --- DESKTOP & MOBILE SIDEBAR --- */}
      {!isFullscreen && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => { setActiveTab(tab); setIsMobileMenuOpen(false); }}
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
          onLogout={onLogout}
          setCourseView={setCourseView}
          setInsightView={() => {}}
        />
      )}

      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 flex flex-col min-h-0 relative bg-[rgb(var(--bg-main))] overflow-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_right,_rgba(var(--brand-rgb),0.08),_transparent_50%)]"></div>
        
        {/* --- MOBILE HEADER --- */}
        {!isFullscreen && !isReadingMode && (
          <MobileHeader 
            isMobileMenuOpen={isMobileMenuOpen}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
            showNotifications={showNotifications}
            setShowNotifications={setShowNotifications}
            setActiveTab={setActiveTab}
          />
        )}

        {/* --- DESKTOP TOPBAR --- */}
        {!isFullscreen && !isReadingMode && (
          <Topbar 
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            showNotifications={showNotifications}
            setShowNotifications={setShowNotifications}
          />
        )}

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-hide relative z-10">
          <div className={isReadingMode ? "w-full h-full" : "px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-10 w-full max-w-7xl mx-auto"}>


            {activeTab === 'dashboard' && (
              <DashboardView
                setActiveTab={setActiveTab}
                setShowCalendarModal={setShowCalendarModal}
              />
            )}

            {activeTab === 'courses' && (
              <CoursesView 
                courseView={courseView} setCourseView={setCourseView} setActiveTab={setActiveTab} setIsMobileMenuOpen={setIsMobileMenuOpen}
              />
            )}

            {activeTab === 'storybooks' && <StoryBooksView />}
            {activeTab === 'scenarios' && <ScenariosView />}
            {activeTab === 'revision' && <RevisionView />}
            {activeTab === 'insights' && <InsightsView />}
            {activeTab === 'arena' && <ArenaView />}
            {activeTab === 'leaderboard' && <LeaderboardView />}
            {activeTab === 'rewards' && <RewardsView />}
            {activeTab === 'community' && <CommunityView />}
            {activeTab === 'settings' && <SettingsView />}

          </div>
        </div>
      </main>

      {/* Calendar Modal — Fixed colors: Today=Blue, Best=Green, Completed=Brand */}
      {showCalendarModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowCalendarModal(false)}></div>
          <div className="relative bg-[rgb(var(--bg-card))] border border-white/10 rounded-[2.5rem] p-8 w-full max-w-md shadow-[0_30px_60px_rgba(0,0,0,0.8)] animate-modal">
            <button onClick={() => setShowCalendarModal(false)} className="absolute top-6 right-6 text-gray-500 hover:text-white bg-white/5 p-2 rounded-full transition-colors"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
            <h3 className="text-2xl font-black text-white font-jakarta mb-1">March 2026</h3>
            <p className="text-xs font-bold text-brand uppercase tracking-widest mb-8">Current Streak: {streakDays} Days 🔥</p>
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <div key={d} className="text-center text-[10px] font-black text-gray-500 uppercase">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 31 }).map((_, i) => {
                const day = i + 1;
                const isToday = day === streakDays;
                const isStreak = day <= streakDays && !isToday;
                // Find if this day has data and is the best day
                const dayData = weeklyData.find((_, wi) => wi + 1 === day);
                const isBestDay = dayData && dayData.pts === weekBest && weekBest > 0;
                return (
                  <div key={i} className={`aspect-square rounded-xl flex items-center justify-center text-sm font-bold transition-all
                    ${isToday ? 'bg-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.6)] scale-110 z-10 ring-2 ring-blue-400/50' : ''}
                    ${isBestDay && !isToday ? 'bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/40 shadow-[0_0_10px_rgba(34,197,94,0.3)]' : ''}
                    ${isStreak && !isBestDay ? 'bg-brand/20 text-brand border border-brand/30' : ''}
                    ${!isStreak && !isToday && !isBestDay ? 'bg-white/5 text-gray-600 hover:bg-white/10 cursor-pointer' : ''}
                  `}>{day}</div>
                );
              })}
            </div>
            <div className="flex items-center gap-4 mt-6 pt-4 border-t border-white/5">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-[9px] text-gray-400 font-bold">Today</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-[#22c55e]"></div><span className="text-[9px] text-gray-400 font-bold">Best Day</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-brand"></div><span className="text-[9px] text-gray-400 font-bold">Completed</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}