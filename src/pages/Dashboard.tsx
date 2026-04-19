import { useState, useEffect } from 'react';
import { useUserStore } from '../store/userStore';
import { useIsAdmin } from '../hooks/useIsAdmin';
import { useRealtimeBroadcaster } from '../hooks/useRealtimeBroadcaster';
import { DeepAurora } from '../components/ui/DeepAurora';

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
import { AdminView } from '../features/admin/AdminView';

export default function DashboardLayout({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const { streakDays, weeklyData, isReadingMode } = useUserStore();
  const isAdmin = useIsAdmin();
  useRealtimeBroadcaster();

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const weekBest = Math.max(...weeklyData.map(d => d.pts));

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] text-white font-jakarta selection:bg-brand/30">
      <DeepAurora />

      {/* Global Scrollbar Hide for Clean Elite Look */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Mobile Menu Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-all"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      {!isFullscreen && (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => { setActiveTab(tab); setIsMobileMenuOpen(false); }}
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
          onLogout={onLogout}
        />
      )}

      {/* Main Content Hub */}
      <main className="flex-1 flex flex-col min-h-0 min-w-0 relative z-10">
        {!isFullscreen && !isReadingMode && (
          <>
            <MobileHeader 
              isMobileMenuOpen={isMobileMenuOpen}
              setIsMobileMenuOpen={setIsMobileMenuOpen}
              showNotifications={showNotifications}
              setShowNotifications={setShowNotifications}
              setActiveTab={setActiveTab}
            />
            <Topbar 
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              showNotifications={showNotifications}
              setShowNotifications={setShowNotifications}
            />
          </>
        )}

        <div className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-hide pt-24 pb-32 lg:pb-12 ${isReadingMode ? 'p-0 pt-0' : 'px-4 sm:px-8'}`}>
           <div className={`mx-auto ${isReadingMode ? 'max-w-none' : 'max-w-7xl'}`}>
              {activeTab === 'dashboard' && <DashboardView setActiveTab={setActiveTab} setShowCalendarModal={setShowCalendarModal} />}
              {activeTab === 'courses' && <CoursesView />}
              {activeTab === 'storybooks' && <StoryBooksView />}
              {activeTab === 'scenarios' && <ScenariosView />}
              {activeTab === 'revision' && <RevisionView />}
              {activeTab === 'insights' && <InsightsView />}
              {activeTab === 'arena' && <ArenaView />}
              {activeTab === 'leaderboard' && <LeaderboardView />}
              {activeTab === 'rewards' && <RewardsView />}
              {activeTab === 'community' && <CommunityView />}
              {activeTab === 'admin' && isAdmin && <AdminView />}
              {activeTab === 'settings' && <SettingsView />}
           </div>
        </div>
      </main>

      {/* Calendar Achievement Modal */}
      {showCalendarModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowCalendarModal(false)} />
          <div className="relative glass-card rounded-[3rem] p-10 w-full max-w-md shadow-2xl animate-[slide-up-fade_0.3s_ease-out]">
            <h3 className="text-3xl font-black text-white italic mb-1 tracking-tighter">Consistency Hub</h3>
            <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-8">Current Streak: {streakDays} Days 🔥</p>
            
            <div className="grid grid-cols-7 gap-2 mb-8">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => <div key={d} className="text-center text-[10px] font-black text-gray-600">{d}</div>)}
              {Array.from({ length: 31 }).map((_, i) => {
                const day = i + 1;
                const isToday = day === new Date().getDate();
                const isStreak = day <= streakDays;
                return (
                  <div key={i} className={`aspect-square rounded-xl flex items-center justify-center text-xs font-black transition-all
                    ${isToday ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.5)] scale-110 z-10' : ''}
                    ${isStreak && !isToday ? 'bg-brand/20 text-brand border border-brand/20' : 'bg-white/5 text-gray-700'}
                  `}>{day}</div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-white/10">
               <div className="flex items-center gap-2 font-black text-[9px] uppercase tracking-widest text-gray-500">
                  <div className="w-3 h-3 rounded-full bg-brand" /> Current Track
               </div>
               <div className="flex items-center gap-2 font-black text-[9px] uppercase tracking-widest text-gray-500">
                  <div className="w-3 h-3 rounded-full bg-brand/20" /> Completed
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}