import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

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

    const { data } = await supabase.from('profiles').select('*').eq('id', nextUser.id).maybeSingle();
    setProfile((data as BackendProfile | null) ?? null);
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
