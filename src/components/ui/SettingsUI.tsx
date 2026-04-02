import React from 'react';

// =============================================
// 🔧 SETTINGS TOGGLE COMPONENT
// =============================================
export const SettingsToggle = ({ checked, onChange, color = '#A855F7' }: { checked: boolean; onChange: () => void; color?: string }) => (
  <button
    onClick={onChange}
    className={`relative w-12 h-6 rounded-full transition-all duration-300 shrink-0 focus:outline-none`}
    style={{ background: checked ? color : 'rgba(255,255,255,0.08)', border: `1px solid ${checked ? color : 'rgba(255,255,255,0.1)'}`, boxShadow: checked ? `0 0 12px ${color}40` : 'none' }}
  >
    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-300 ${checked ? 'translate-x-6' : 'translate-x-0'}`}></div>
  </button>
);

// =============================================
// 🔧 SETTINGS ROW COMPONENT
// =============================================
export const SettingsRow = ({ icon, title, description, children, danger = false }: { icon: React.ReactNode; title: string; description: string; children?: React.ReactNode; danger?: boolean }) => (
  <div className={`flex items-center justify-between gap-4 p-4 rounded-2xl border transition-all group hover:-translate-y-px ${danger ? 'bg-red-500/5 border-red-500/15 hover:border-red-500/30' : 'bg-[#0A0A0A] border-white/5 hover:border-white/10'}`}>
    <div className="flex items-center gap-3 min-w-0">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-red-500/10 text-red-400' : 'bg-white/5 text-gray-400 group-hover:bg-brand/10 group-hover:text-brand transition-colors'}`}>{icon}</div>
      <div className="min-w-0">
        <p className={`text-sm font-bold leading-tight ${danger ? 'text-red-400' : 'text-white'}`}>{title}</p>
        <p className="text-[11px] text-gray-500 font-medium mt-0.5 truncate">{description}</p>
      </div>
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

// =============================================
// 🔧 SETTINGS SECTION HEADER
// =============================================
export const SectionHeader = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3 mb-3 mt-2">
    <span className="text-[9px] font-black text-gray-500 uppercase tracking-[0.2em]">{label}</span>
    <div className="flex-1 h-px bg-white/5"></div>
  </div>
);