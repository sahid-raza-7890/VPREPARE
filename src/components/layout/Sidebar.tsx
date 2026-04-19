import React from 'react';
import { NAV_ITEMS } from '../../lib/constants';
import { useUserStore } from '../../store/userStore';
import { useIsAdmin } from '../../hooks/useIsAdmin';
import logoIcon from '../../assets/vprepare-icon.jpg';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  onLogout: () => void;
  setCourseView?: (view: any) => void;
  setInsightView?: (view: 'grid' | 'story') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  onLogout,
  setCourseView,
  setInsightView
}) => {
  const { isReadingMode } = useUserStore();
  const isAdmin = useIsAdmin();

  return (
    <aside className={`fixed ${!isReadingMode ? 'lg:static' : ''} top-0 left-0 h-[100dvh] w-[260px] bg-[rgb(var(--bg-card))] border-r border-white/5 z-50 flex flex-col transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none flex-shrink-0 overflow-y-auto scrollbar-hide ${isMobileMenuOpen ? 'translate-x-0' : (!isReadingMode ? '-translate-x-full lg:translate-x-0' : '-translate-x-full')}`}>
      
      {/* ✨ PREMIUM VPREPARE Logo Area ✨ */}
      <div className="flex h-20 items-center px-6 border-b border-white/10 shrink-0 bg-[rgb(var(--bg-main))]">
        <h1 className="text-2xl font-black tracking-tighter font-jakarta uppercase flex items-center gap-3 whitespace-nowrap cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="relative flex items-center justify-center w-9 h-9">
            {/* The Dynamic Glow */}
            <div 
              className="absolute inset-0 blur-[15px] opacity-60 rounded-xl transition-colors duration-500" 
              style={{ backgroundColor: 'rgb(var(--brand-rgb))' }}
            ></div>
            {/* The Logo Icon */}
            <img 
              src={logoIcon} 
              alt="V" 
              className="relative w-9 h-9 rounded-xl border border-white/20 object-cover shadow-2xl transition-all duration-500 hover:scale-110"
            />
          </div>
          {/* Dynamic Text Color */}
          <span 
            className="transition-colors duration-500 drop-shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)] bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent"
          >
            VPREPARE
          </span>
        </h1>
      </div>

      {/* Nav Items */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1 scrollbar-hide">
        {NAV_ITEMS.filter(item => item.id !== 'admin' || isAdmin).map((item) => {

          const isActive = activeTab === item.id;
          const isComingSoon = item.id === 'storybooks';

          return (
            <button 
              key={item.id} 
              disabled={isComingSoon}
              onClick={() => {
                if (isComingSoon) return;
                setActiveTab(item.id);
                setIsMobileMenuOpen(false);
                if (item.id === 'courses') setCourseView?.('catalog');
                if (item.id === 'storybooks') setInsightView?.('grid');
              }}
              // Make active tab use the dynamic color variable too!
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-300 group
                ${isActive ? 'text-white border shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'}
                ${isComingSoon ? 'opacity-50 cursor-not-allowed hover:bg-transparent hover:text-gray-500' : ''}
              `}
              style={isActive ? {
                backgroundColor: 'rgba(var(--brand-rgb), 0.15)',
                borderColor: 'rgba(var(--brand-rgb), 0.3)',
                boxShadow: 'inset 0 0 20px rgba(var(--brand-rgb), 0.1)'
              } : {}}
            >
              <svg 
                className={`w-5 h-5 transition-colors duration-300 ${isActive ? '' : 'text-gray-500 group-hover:text-white'}`} 
                style={isActive ? { color: 'rgb(var(--brand-rgb))' } : {}}
                fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
              >
                {item.icon}
              </svg>
              <span className="flex-1 text-left">{item.label}</span>
              {isComingSoon && <span className="text-[9px] bg-white/10 px-2 py-0.5 rounded-full uppercase tracking-wider text-gray-500">Soon</span>}
            </button>
          );
        })}
      </div>

      {/* Logout Footer */}
      <div className="p-4 border-t border-white/5 shrink-0 bg-[rgb(var(--bg-card))]">
        <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold text-gray-400 border border-white/5 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          Sign Out
        </button>
      </div>
    </aside>
  );
};