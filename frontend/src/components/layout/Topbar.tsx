import { useUserStore } from '../../store/userStore';

interface TopbarProps {
  activeTab?: string; 
  setActiveTab: (tab: string) => void;
  showNotifications: boolean;
  setShowNotifications: (show: boolean) => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  activeTab,
  showNotifications, setShowNotifications,
}) => {
  const { notifications, markNotificationRead, clearNotifications, currentPoints } = useUserStore();

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    // ✨ Boosted to z-[60] to sit above the click-away backdrop
    <div className="hidden lg:flex h-24 items-center justify-between px-10 sticky top-0 z-[60] bg-[rgb(var(--bg-main))]/80 backdrop-blur-xl border-b border-white/5">
      <div className="flex-1"></div>

      <div className="flex items-center gap-6">
        {/* 💰 POINTS DISPLAY — Dashboard Only */}
        {activeTab === 'dashboard' && (
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
            <span className="text-yellow-400 text-lg">🪙</span>
            <span className="text-sm font-black text-white">{currentPoints.toLocaleString()}</span>
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">V-COINS</span>
          </div>
        )}

        {/* 🔔 NOTIFICATIONS (Only shows if activeTab is strictly 'dashboard') */}
        {activeTab === 'dashboard' && (
          <div className="relative">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setShowNotifications(!showNotifications);
              }} 
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${showNotifications ? 'bg-[rgb(var(--brand-rgb))] text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)]' : 'bg-[rgb(var(--bg-card))] border border-white/10 text-gray-400 hover:text-white hover:border-white/20'}`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unreadCount > 0 && <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 border-2 border-[rgb(var(--bg-main))] rounded-full flex items-center justify-center text-[9px] font-black text-white">{unreadCount}</span>}
            </button>

            {/* ✨ THE WORKING DROPDOWN MENU ✨ */}
            {showNotifications && (
              <div 
                className="absolute right-0 top-14 w-80 bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl shadow-[0_30px_60px_rgba(0,0,0,0.9)] overflow-hidden animate-[slide-up-fade_0.2s_ease-out] z-[70]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h3 className="text-sm font-black text-white">Notifications</h3>
                  {notifications.some(n => !n.read) && (
                    <button onClick={clearNotifications} className="text-[10px] font-bold text-gray-500 hover:text-white transition-colors">Clear All</button>
                  )}
                </div>
                
                <div className="max-h-80 overflow-y-auto scrollbar-hide">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 text-xs font-medium">No new notifications. You're all caught up!</div>
                  ) : (
                    notifications.map(note => (
                      <div key={note.id} className={`p-4 border-b border-white/5 hover:bg-white/5 transition-colors flex gap-3 relative group cursor-default ${!note.read ? 'bg-white/5' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          note.type === 'success' ? 'bg-[#22c55e]/20 text-[#22c55e]' : 
                          note.type === 'warning' ? 'bg-red-500/20 text-red-500' :
                          note.type === 'error' ? 'bg-red-500/20 text-red-500' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {note.type === 'success' ? '🎯' : note.type === 'warning' ? '⚠️' : note.type === 'error' ? '❌' : '💬'}
                        </div>
                        <div className="flex-1 pr-6">
                          <p className={`text-xs font-bold text-white mb-0.5 ${!note.read ? 'opacity-100' : 'opacity-70'}`}>{note.title}</p>
                          <p className={`text-[10px] text-gray-400 leading-snug ${!note.read ? 'opacity-100' : 'opacity-70'}`}>{note.message}</p>
                        </div>
                        {!note.read && (
                          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                            <button 
                              onClick={(e) => { e.stopPropagation(); markNotificationRead(note.id); }} 
                              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                              title="Dismiss"
                            >
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};