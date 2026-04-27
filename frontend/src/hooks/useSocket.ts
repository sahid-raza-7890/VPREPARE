import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';
import { useState } from 'react';

export function useSocket({
  onLiveStats,
  onActivity,
}: {
  onLiveStats?: (payload: { studying_now: number; sessions_today: number }) => void;
  onActivity?: (payload: { message: string; pts: number; time: string }) => void;
}) {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const apiUrl = (import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL)?.trim().replace(/\/+$/, '');
    const isSocketEnabled = false;

    if (!apiUrl || !user || !isSocketEnabled) return;

    const socket = io(apiUrl, {
      transports: ['polling', 'websocket'],
      reconnectionAttempts: 1,
      timeout: 5000,
    });
    socketRef.current = socket;
    setError(null);

    socket.on('connect', () => {
      setIsConnected(true);
      setError(null);
      socket.emit('join', user.id);
    });

    socket.on('connect_error', (nextError) => {
      setIsConnected(false);
      setError(`Live updates unavailable: ${nextError.message}`);
      socket.disconnect();
    });

    if (onLiveStats) socket.on('live_stats', onLiveStats);
    if (onActivity) socket.on('activity_feed', onActivity);

    return () => {
      socket.off('connect');
      socket.off('connect_error');
      if (onLiveStats) socket.off('live_stats', onLiveStats);
      if (onActivity) socket.off('activity_feed', onActivity);
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [user, onActivity, onLiveStats]);

  return { socketRef, error, isConnected };
}
