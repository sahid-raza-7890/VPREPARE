import React, { useEffect, useState } from 'react';
import DashboardLayout from './pages/Dashboard';
import { AuthView } from './features/auth/AuthView';
import { LandingView } from './features/landing/LandingView';
import { useUserStore } from './store/userStore';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';

type AppPage = 'landing' | 'auth' | 'dashboard';

function isVerifiedSession(session: Session | null) {
  return Boolean(session?.user?.email_confirmed_at);
}

export default function App() {
  const { animationsEnabled, setIsAuthenticated } = useUserStore();
  const [page, setPage] = useState<AppPage>('landing');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      const verified = isVerifiedSession(session);
      setIsAuthenticated(verified);
      setPage(session ? (verified ? 'dashboard' : 'auth') : 'landing');
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const verified = isVerifiedSession(session);
      if (!session) {
        setPage('landing');
      } else if (!verified) {
        setPage('auth');
      }
      
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setIsAuthenticated]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setPage('landing');
  };

  return (
    <div
      style={{
        '--bg-main': '5 5 5',
        '--bg-card': '17 17 17',
        '--brand': '#A855F7',
        '--brand-rgb': '168 85 247',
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
      ) : page === 'landing' ? (
        <LandingView onGetStarted={() => setPage('auth')} />
      ) : page === 'auth' ? (
        <AuthView onSuccess={() => setPage('dashboard')} onBack={() => setPage('landing')} />
      ) : (
        <DashboardLayout onLogout={() => void handleSignOut()} />
      )}
    </div>
  );
}
