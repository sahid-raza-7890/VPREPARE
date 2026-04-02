import React from 'react';
import { NAV_ITEMS } from '../../lib/constants';
import { useUserStore } from '../../store/userStore';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  onLogout: () => void;
  setCourseView: (view: any) => void;
  setInsightView: (view: 'grid' | 'story') => void;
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

  return (
    <aside className={`fixed ${!isReadingMode ? 'lg:static' : ''} top-0 left-0 h-full w-[260px] bg-[rgb(var(--bg-card))] border-r border-white/5 z-50 flex flex-col transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none ${isMobileMenuOpen ? 'translate-x-0' : (!isReadingMode ? '-translate-x-full lg:translate-x-0' : '-translate-x-full')}`}>
      
      {/* ✨ DYNAMIC Glowing VP Logo Area ✨ */}
      <div className="flex h-20 items-center px-6 border-b border-white/10 shrink-0 bg-[rgb(var(--bg-main))]">
        <h1 className="text-2xl font-black tracking-tighter font-jakarta uppercase flex items-center gap-3 whitespace-nowrap cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="relative flex items-center justify-center w-9 h-9">
            {/* The Dynamic Glow */}
            <div 
              className="absolute inset-0 blur-[12px] opacity-70 rounded-xl transition-colors duration-500" 
              style={{ backgroundColor: 'rgb(var(--brand-rgb))' }}
            ></div>
            {/* The Dynamic Box */}
            <div 
              className="relative w-9 h-9 rounded-xl border border-white/30 flex items-center justify-center shrink-0 shadow-lg overflow-hidden transition-all duration-500"
              style={{ background: 'linear-gradient(135deg, rgba(var(--brand-rgb), 1), rgba(var(--brand-rgb), 0.4))' }}
            >
              <span className="text-white font-black italic text-lg drop-shadow-md">VP</span>
            </div>
          </div>
          {/* Dynamic Text Color */}
          <span 
            className="transition-colors duration-500 drop-shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]"
            style={{ color: 'rgb(var(--brand-rgb))' }}
          >
            VPREPARE
          </span>
        </h1>
      </div>

      {/* Nav Items */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1 scrollbar-hide">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button 
              key={item.id} 
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileMenuOpen(false);
                if (item.id === 'courses') setCourseView('catalog');
                if (item.id === 'storybooks') setInsightView('grid');
              }}
              // Make active tab use the dynamic color variable too!
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-300 group
                ${isActive ? 'text-white border shadow-lg' : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'}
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
              {item.label}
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