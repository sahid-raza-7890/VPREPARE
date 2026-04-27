import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import AuthView from './features/auth/AuthView';
import { LandingView } from './features/landing/LandingView';
import DashboardLayout from './pages/Dashboard';

type Page = 'landing' | 'auth' | 'dashboard';

const PENDING_SIGNUP_EMAIL_KEY = 'vp_pending_signup_email';

export default function App() {
  const [page, setPage] = useState<Page>('landing');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const boot = async () => {
      // Test Mode Bypass Check
      const isTestMode = import.meta.env.VITE_ENABLE_TEST_MODE === 'true';
      if (isTestMode && localStorage.getItem('vp_test_mode_auth') === 'true') {
        setPage('dashboard');
        setIsLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      const session = data.session;
      const pendingSignup = Boolean(localStorage.getItem(PENDING_SIGNUP_EMAIL_KEY));

      if (!session) {
        setPage('landing');
      } else if (pendingSignup) {
        setPage('auth');
      } else {
        setPage('dashboard');
      }

      setIsLoading(false);
    };

    void boot();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const pendingSignup = Boolean(localStorage.getItem(PENDING_SIGNUP_EMAIL_KEY));

      if (!session) {
        setPage('landing');
      } else if (pendingSignup) {
        setPage('auth');
      } else {
        setPage('dashboard');
      }
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleAuthSuccess = () => {
    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    setPage('dashboard');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    localStorage.removeItem('vp_test_mode_auth');
    setPage('landing');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center font-jakarta">
        <div className="text-center">
           <div className="w-12 h-12 border-4 border-brand/20 border-t-brand rounded-full animate-spin mx-auto mb-4" />
           <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 animate-pulse">Syncing Protocol...</p>
        </div>
      </div>
    );
  }

  if (page === 'landing') {
    return <LandingView onGetStarted={() => setPage('auth')} />;
  }

  if (page === 'auth') {
    return (
      <AuthView
        onSuccess={handleAuthSuccess}
        onBack={() => setPage('landing')}
      />
    );
  }

  return <DashboardLayout onLogout={() => void handleSignOut()} />;
}
