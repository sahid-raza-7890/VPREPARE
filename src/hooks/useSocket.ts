import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';

export function useSocket({
  onLiveStats,
  onActivity,
}: {
  onLiveStats?: (payload: { studying_now: number; sessions_today: number }) => void;
  onActivity?: (payload: { message: string; pts: number; time: string }) => void;
}) {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !user) return;

    const socket = io(apiUrl, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;
    socket.emit('join', user.id);

    if (onLiveStats) socket.on('live_stats', onLiveStats);
    if (onActivity) socket.on('activity_feed', onActivity);

    return () => {
      if (onLiveStats) socket.off('live_stats', onLiveStats);
      if (onActivity) socket.off('activity_feed', onActivity);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, onActivity, onLiveStats]);

  return socketRef;
}
