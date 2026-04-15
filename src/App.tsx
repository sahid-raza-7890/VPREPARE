import React, { useState } from 'react';
import DashboardLayout from './pages/Dashboard';
import { AuthView } from './features/auth/AuthView';
import { LandingView } from './features/landing/LandingView';
import { useUserStore } from './store/userStore';
import { useAuth } from './hooks/useAuth';

const ACCENT_COLORS: Record<string, string> = {
  purple: '#A855F7',
  blue: '#3B82F6',
  green: '#22c55e',
  orange: '#F97316',
  pink: '#EC4899',
  cyan: '#06B6D4',
};

const BG_THEMES: Record<string, { main: string; card: string }> = {
  oled: { main: '2 2 2', card: '5 5 5' },
  midnight: { main: '2 6 23', card: '9 14 36' },
  charcoal: { main: '15 15 15', card: '24 24 24' },
};

const hexToRgbStr = (hex: string) => {
  let cleanHex = hex.replace(/^#/, '');
  if (cleanHex.length === 3) cleanHex = cleanHex.split('').map(c => c + c).join('');
  const num = parseInt(cleanHex, 16);
  return `${(num >> 16) & 255} ${(num >> 8) & 255} ${num & 255}`;
};

export default function App() {
  const { accentColor, bgFlavor, animationsEnabled } = useUserStore();
  const { isAuthenticated, isLoading, signOut } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  const selectedAccent = ACCENT_COLORS[accentColor] || '#A855F7';
  const selectedBg = BG_THEMES[bgFlavor] || BG_THEMES.oled;

  return (
    <div
      style={{
        '--brand-rgb': hexToRgbStr(selectedAccent),
        '--bg-main': selectedBg.main,
        '--bg-card': selectedBg.card,
      } as React.CSSProperties}
      className={!animationsEnabled ? '[&_*]:!transition-none [&_*]:!animate-none [&_*]:!duration-0' : ''}
    >
      {isLoading ? (
        <div className="min-h-screen bg-[rgb(var(--bg-main))] text-white flex items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded-full border-2 border-white/10 border-t-white animate-spin" />
            <p className="mt-4 text-sm text-gray-400">Loading your workspace...</p>
          </div>
        </div>
      ) : isAuthenticated ? (
        <DashboardLayout onLogout={() => void signOut()} />
      ) : showAuth ? (
        <AuthView onLogin={() => setShowAuth(false)} />
      ) : (
        <LandingView onEnter={() => setShowAuth(true)} />
      )}
    </div>
  );
}
