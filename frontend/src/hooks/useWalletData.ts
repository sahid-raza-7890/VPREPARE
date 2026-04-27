import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api-client';
import { useAuth } from './useAuth';

export interface WalletTransaction {
  id: string;
  type: 'earn' | 'redeem' | 'penalty' | 'bonus';
  category: string;
  points: number;
  rupees: number;
  description: string;
  status: 'pending' | 'completed' | 'failed';
  reference?: string | null;
  created_at: string;
}

export interface WalletPayload {
  balance: number;
  rupees: number;
  streak_freeze: number;
  summary: {
    total_earned: number;
    total_redeemed: number;
    this_month_earned: number;
    pending_redemptions: number;
  };
  history: WalletTransaction[];
}

export function useWalletData() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    if (!user) {
      setWallet(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const payload = await apiRequest<WalletPayload>('/api/wallet');
      setWallet(payload);
      setError(null);
    } catch (nextError) {
      const msg = nextError instanceof Error ? nextError.message : 'Failed to load wallet.';
      // Don't surface connection/schema errors — wallet just shows 0
      if (!msg.includes('schema cache') && !msg.includes('Failed to fetch') && !msg.includes('PGRST205')) {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, [user]);

  return { wallet, isLoading, error, refresh };
}
