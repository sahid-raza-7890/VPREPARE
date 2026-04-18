import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import AuthView from './features/auth/AuthView';
import DashboardLayout from './pages/Dashboard';

type Page = 'landing' | 'auth' | 'dashboard';

const PENDING_SIGNUP_EMAIL_KEY = 'vp_pending_signup_email';

function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div style={landingStyles.page}>
      <div style={landingStyles.card}>
        <h1 style={landingStyles.title}>Create your smarter version</h1>
        <p style={landingStyles.subtitle}>
          Sign up with email, password and OTP verification.
        </p>
        <button style={landingStyles.button} onClick={onStart}>
          Create Account
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>('landing');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const boot = async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      const session = data.session;
      const pendingSignup = Boolean(localStorage.getItem(PENDING_SIGNUP_EMAIL_KEY));

      if (!session) {
        setPage('landing');
      } else if (pendingSignup) {
        // session unna, but signup OTP inka complete kaaledu
        setPage('auth');
      } else {
        // verified / logged-in user
        setPage('dashboard');
      }

      setIsLoading(false);
    };

    void boot();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      const pendingSignup = Boolean(localStorage.getItem(PENDING_SIGNUP_EMAIL_KEY));

      if (!session) {
        setPage('landing');
      } else if (pendingSignup) {
        // OTP verify mundu dashboard ki vellakudadhu
        setPage('auth');
      } else {
        // OTP verify ayyaka / normal sign-in ayyaka dashboard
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
    // OTP verify success ayyaka pending flag clear cheyyali
    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    setPage('dashboard');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    setPage('landing');
  };

  if (isLoading) {
    return (
      <div style={landingStyles.page}>
        <div style={landingStyles.card}>Loading...</div>
      </div>
    );
  }

  if (page === 'landing') {
    return <LandingScreen onStart={() => setPage('auth')} />;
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

const landingStyles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    background: '#0b1020',
    color: '#fff',
    padding: '24px',
  },
  card: {
    width: '100%',
    maxWidth: '520px',
    background: '#121a2b',
    border: '1px solid #26324d',
    borderRadius: '20px',
    padding: '28px',
    boxSizing: 'border-box',
    textAlign: 'center',
  },
  title: {
    margin: 0,
    fontSize: '40px',
    lineHeight: 1.1,
  },
  subtitle: {
    color: '#9bb0df',
    margin: '12px 0 20px',
  },
  button: {
    padding: '14px 18px',
    borderRadius: '14px',
    border: 'none',
    background: '#78f7ff',
    color: '#06111a',
    fontWeight: 800,
    cursor: 'pointer',
  },
};
