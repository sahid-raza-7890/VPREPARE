import { useMemo } from 'react';

interface UniversalVideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  onPlay?: () => void;
  onPause?: () => void;
}

/**
 * UniversalVideoPlayer — Handles YouTube embeds & direct HTML5 video playback
 */
export function UniversalVideoPlayer({ 
  url, 
  title, 
  className = '',
  onPlay,
  onPause
}: UniversalVideoPlayerProps) {
  
  const videoData = useMemo(() => {
    if (!url) return null;

    // 1. Check for YouTube
    const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const ytMatch = url.match(ytRegex);
    
    if (ytMatch && ytMatch[1]) {
      return {
        type: 'youtube' as const,
        id: ytMatch[1],
        embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=0&rel=0&modestbranding=1`,
      };
    }

    // 2. Otherwise assume direct video link (MP4/HLS)
    return {
      type: 'direct' as const,
      src: url,
    };
  }, [url]);

  if (!videoData) return null;

  return (
    <div className={`relative w-full aspect-video overflow-hidden rounded-[2rem] border border-white/10 bg-black/40 shadow-2xl backdrop-blur-sm ${className}`}>
      {videoData.type === 'youtube' ? (
        <iframe
          src={videoData.embedUrl}
          title={title || 'Course Video'}
          className="absolute inset-0 w-full h-full"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <video
          src={videoData.src}
          controls
          onPlay={onPlay}
          onPause={onPause}
          className="absolute inset-0 w-full h-full object-contain"
          poster="/video-placeholder.jpg" // Optional: add a real thumb later
        >
          Your browser does not support the video tag.
        </video>
      )}

      {/* Decorative Branding Overlay */}
      <div className="absolute top-4 right-4 pointer-events-none opacity-50">
        <div className="px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-md border border-white/10 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
          <span className="text-[10px] font-black text-white uppercase tracking-widest">VPREPARE LIVE</span>
        </div>
      </div>
    </div>
  );
}
