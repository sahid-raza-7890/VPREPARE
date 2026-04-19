import { useEffect, useRef } from 'react';

interface CameraProctorProps {
  stream: MediaStream | null;
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
}

/**
 * CameraProctor — Premium glassmorphism preview for live proctoring
 */
export function CameraProctor({ stream, error, isLoading, onRetry }: CameraProctorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl">
      {/* Feed Container */}
      <div className="aspect-video w-full bg-slate-900/50 flex items-center justify-center">
        {isLoading ? (
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 border-2 border-brand/20 border-t-brand rounded-full animate-spin mb-3" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Initializing...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <div className="text-2xl mb-2">⚠️</div>
            <p className="text-[10px] font-bold text-rose-300 uppercase leading-relaxed max-w-[140px]">
              {error}
            </p>
            <button 
              onClick={onRetry}
              className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-[10px] font-black text-white hover:bg-white/20 transition-colors uppercase"
            >
              Try Again
            </button>
          </div>
        ) : stream ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover mirror transform scale-x-[-1]"
          />
        ) : (
          <div className="flex flex-col items-center text-gray-500">
            <span className="text-2xl mb-1">📷</span>
            <span className="text-[10px] font-black uppercase tracking-widest">Ready</span>
          </div>
        )}
      </div>

      {/* Overlays */}
      {!error && !isLoading && stream && (
        <>
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[9px] font-black text-white uppercase tracking-widest drop-shadow-md">Live Proctor</span>
          </div>
          <div className="absolute bottom-3 right-3 text-[9px] font-black text-white/40 uppercase tracking-widest">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          {/* Scanning Line Effect */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="w-full h-[1px] bg-brand/30 animate-[scan_3s_linear_infinite] absolute top-0" style={{ boxShadow: '0 0 8px 1px rgba(var(--brand-rgb), 0.5)' }} />
          </div>
        </>
      )}
    </div>
  );
}
