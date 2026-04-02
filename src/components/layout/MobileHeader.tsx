import { useUserStore } from '../../store/userStore';

interface MobileHeaderProps {
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  showNotifications: boolean;
  setShowNotifications: (show: boolean) => void;
  setActiveTab: (tab: string) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  showNotifications,
  setShowNotifications,
  setActiveTab
}) => {
  const { notifications } = useUserStore();
  return (
    <div className="lg:hidden sticky top-0 h-16 bg-[rgb(var(--bg-card))]/90 backdrop-blur-md border-b border-white/5 z-50 flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="min-h-[44px] min-w-[44px] flex items-center justify-center -ml-2 text-gray-400 hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        {/* ✨ DYNAMIC Glowing VP Logo ✨ */}
        <h1 onClick={() => setActiveTab('dashboard')} className="text-xl font-black tracking-tighter font-jakarta uppercase flex items-center gap-2 cursor-pointer">
          <div className="relative flex items-center justify-center w-7 h-7">
            {/* The Dynamic Glow */}
            <div className="absolute inset-0 blur-[10px] opacity-70 rounded-lg transition-colors duration-500" style={{ backgroundColor: 'rgb(var(--brand-rgb))' }}></div>
            {/* The Dynamic Box */}
            <div className="relative w-7 h-7 rounded-lg border border-white/30 flex items-center justify-center shrink-0 shadow-lg overflow-hidden transition-all duration-500" style={{ background: 'linear-gradient(135deg, rgba(var(--brand-rgb), 1), rgba(var(--brand-rgb), 0.4))' }}>
              <span className="text-white font-black italic text-sm drop-shadow-md">VP</span>
            </div>
          </div>
          {/* Dynamic Text */}
          <span className="transition-colors duration-500 drop-shadow-[0_0_10px_rgba(var(--brand-rgb),0.5)]" style={{ color: 'rgb(var(--brand-rgb))' }}>VPREPARE</span>
        </h1>
      </div>

      <div className="relative">
        <button onClick={(e) => { e.stopPropagation(); setShowNotifications(!showNotifications); }} className="min-h-[44px] min-w-[44px] rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          {notifications.some(n => !n.read) && <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full shadow-[0_0_8px_#ef4444]"></span>}
        </button>
      </div>
    </div>
  );
};