import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { isUserAdmin } from '../lib/adminConfig';

/**
 * Hook that checks if the currently logged-in user is an admin.
 * Works with both real Supabase sessions and Dev Bypass (test mode).
 */
export function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      // 1. Check real Supabase session
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      if (data.session?.user?.email) {
        setAdmin(isUserAdmin(data.session.user.email));
        return;
      }

      // 2. Dev bypass: check test mode flag + hardcoded admin email
      const isTestMode = import.meta.env.VITE_ENABLE_TEST_MODE === 'true';
      const hasTestAuth = localStorage.getItem('vp_test_mode_auth') === 'true';
      if (isTestMode && hasTestAuth) {
        // In test mode, grant admin so you can develop the panel
        setAdmin(true);
      }
    };

    void check();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user?.email) {
        setAdmin(isUserAdmin(session.user.email));
      } else {
        // Check test mode fallback
        const isTestMode = import.meta.env.VITE_ENABLE_TEST_MODE === 'true';
        const hasTestAuth = localStorage.getItem('vp_test_mode_auth') === 'true';
        setAdmin(isTestMode && hasTestAuth);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return admin;
}
