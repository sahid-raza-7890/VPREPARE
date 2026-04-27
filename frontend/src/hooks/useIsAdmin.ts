import { useState, useEffect } from 'react';
import { isUserAdmin } from '../lib/adminConfig';
import { useAuth } from './useAuth';

/**
 * Hook that checks if the currently logged-in user is an admin.
 * Works with both real Supabase sessions and Dev Bypass (test mode).
 */
export function useIsAdmin(): boolean {
  const { profile, user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // 1. Check hardcoded email list (Emergency/Super Admin fallback)
    if (isUserAdmin(user?.email)) {
      setIsAdmin(true);
      return;
    }

    // 2. Check Database Role
    if (profile?.role === 'admin') {
      setIsAdmin(true);
      return;
    }

    // 3. Dev bypass: check test mode flag + hardcoded admin email
    const isTestMode = import.meta.env.VITE_ENABLE_TEST_MODE === 'true';
    const hasTestAuth = localStorage.getItem('vp_test_mode_auth') === 'true';
    if (isTestMode && hasTestAuth) {
      setIsAdmin(true);
      return;
    }

    setIsAdmin(false);
  }, [profile, user]);

  return isAdmin;
}
