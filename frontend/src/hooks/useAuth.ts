import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';
import { useUserStore } from '../store/userStore';

export type BackendProfile = Database['public']['Tables']['profiles']['Row'] & {
  points?: number;
  streak?: number;
  last_study_date?: string | null;
  longest_streak?: number;
  streak_freeze?: number;
  kyc_verified?: boolean;
  kyc_name?: string | null;
  kyc_phone?: string | null;
  display_name?: string | null;
  extended_profile?: Record<string, any>;
  app_settings?: Record<string, any>;
};

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<BackendProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = async (nextUser: User | null) => {
    if (!nextUser) {
      setProfile(null);
      return;
    }

    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', nextUser.id).maybeSingle();
      // Silently ignore if table doesn't exist yet (schema cache / PGRST205)
      if (error && (error.message?.includes('schema cache') || error.code === 'PGRST205')) {
        setProfile(null);
        return;
      }
      const bp = (data as BackendProfile | null) ?? null;
      setProfile(bp);

      // Hydrate the Zustand store with backend settings on every profile load
      if (bp) {
        const extProfile = (bp.extended_profile && typeof bp.extended_profile === 'object') ? bp.extended_profile as Record<string, any> : {};
        const appSettings = (bp.app_settings && typeof bp.app_settings === 'object') ? bp.app_settings as Record<string, any> : {};
        useUserStore.getState().hydrateFromBackend(extProfile, appSettings);

        // Sync points and streaks to Zustand
        if (typeof bp.points === 'number') {
          useUserStore.getState().setCurrentPoints(bp.points);
        }
        if (typeof bp.streak === 'number') {
          useUserStore.getState().setStreakDays(bp.streak);
        }
        if (typeof bp.streak_freeze === 'number') {
          useUserStore.getState().setStreakFreezes(bp.streak_freeze);
        }

        // Also sync display_name into the local profile store
        if (bp.display_name) {
          useUserStore.getState().updateProfile({ displayName: bp.display_name });
        }
        // Sync email from auth user
        if (nextUser.email) {
          useUserStore.getState().updateSettings({ email: nextUser.email });
        }
      }
    } catch {
      setProfile(null);
    }
  };

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      await loadProfile(data.session?.user ?? null);
      if (mounted) setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      await loadProfile(nextSession?.user ?? null);
      if (mounted) setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithOtp = async (email: string) => {
    return supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      },
    });
  };

  const verifyOtp = async (email: string, token: string) => {
    return supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    });
  };

  const signOut = async () => {
    const result = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    return result;
  };

  const refreshProfile = async () => {
    await loadProfile(user);
  };

  return {
    session,
    user,
    profile,
    isLoading,
    isAuthenticated: Boolean(user?.email_confirmed_at),
    signInWithOtp,
    verifyOtp,
    signOut,
    refreshProfile,
  };
}
