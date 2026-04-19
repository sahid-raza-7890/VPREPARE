import React, { useState, useRef, useEffect } from 'react';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All', emoji: '🌐' },
  { id: 'Networking', label: 'Networking', emoji: '🌐' },
  { id: 'Software Engineering', label: 'Software', emoji: '💻' },
  { id: 'Cybersecurity', label: 'Cybersecurity', emoji: '🔐' },
  { id: 'Embedded Systems', label: 'Embedded', emoji: '🔧' },
  { id: 'Biographies', label: 'Biographies', emoji: '👤' },
  { id: 'Tech History', label: 'Tech History', emoji: '📜' },
];

const SCENARIO_VIDEOS = [
  {
    id: 'v1',
    title: 'The ARPANET Crash of 1980',
    category: 'Networking',
    tags: ['Networking', 'Tech History'],
    duration: '4:20',
    durationSec: 260,
    era: 'October 1980',
    thumbnail: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?q=80&w=2000&auto=format&fit=crop',
    description: 'A deep-dive into the four-hour total collapse of the early internet. How a single bit-flip in a routing update triggered a catastrophic broadcast storm.',
    videoTags: ['TCP/IP', 'BGP', 'Routing'],
    videoSrc: 'https://www.w3schools.com/html/mov_bbb.mp4'
  },
  {
    id: 'v2',
    title: 'The Birth of Open Source',
    category: 'Software Engineering',
    tags: ['Software Engineering', 'Biographies', 'Tech History'],
    duration: '8:15',
    durationSec: 495,
    era: 'August 1991',
    thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=2000&auto=format&fit=crop',
    description: 'Linus Torvalds sends an email announcing a free operating system. Explore the geopolitical and technical ramifications of Linux v0.01.',
    videoTags: ['Linux', 'Kernel', 'OS'],
    videoSrc: 'https://www.w3schools.com/html/movie.mp4'
  },
  {
    id: 'v3',
    title: 'The Morris Worm',
    category: 'Cybersecurity',
    tags: ['Cybersecurity', 'Tech History'],
    duration: '6:45',
    durationSec: 405,
    era: 'November 1988',
    thumbnail: 'https://images.unsplash.com/photo-1510511459019-5efa3cd4b853?q=80&w=2000&auto=format&fit=crop',
    description: 'The first distributed denial-of-service attack that brought 10% of the internet to its knees overnight.',
    videoTags: ['Buffer Overflow', 'Malware', 'Worms'],
    videoSrc: 'https://www.w3schools.com/html/mov_bbb.mp4'
  },
  {
    id: 'v4',
    title: 'Apollo 11 & The 1202 Alarm',
    category: 'Embedded Systems',
    tags: ['Embedded Systems', 'Biographies'],
    duration: '9:50',
    durationSec: 590,
    era: 'July 1969',
    thumbnail: 'https://images.unsplash.com/photo-1517976487492-5750f3195933?q=80&w=2000&auto=format&fit=crop',
    description: 'Margaret Hamilton\'s priority-scheduling architecture saves the lunar landing. How real-time software prevents CPU overload.',
    videoTags: ['Real-Time OS', 'Spaceflight'],
    videoSrc: 'https://www.w3schools.com/html/movie.mp4'
  },
  {
    id: 'v5',
    title: 'How WiFi Changed Education',
    category: 'Networking',
    tags: ['Networking', 'Tech History'],
    duration: '0:45',
    durationSec: 45,
    era: 'September 1997',
    thumbnail: 'https://images.unsplash.com/photo-1516321497487-e288fb19713f?q=80&w=2000&auto=format&fit=crop',
    description: 'The 30-second origin story of IEEE 802.11 and how wireless connectivity transformed classrooms forever.',
    videoTags: ['WiFi', '802.11', 'EdTech'],
    videoSrc: 'https://www.w3schools.com/html/mov_bbb.mp4'
  },
  {
    id: 'v6',
    title: 'The Rise of Smartphones',
    category: 'Tech History',
    tags: ['Tech History', 'Software Engineering'],
    duration: '3:30',
    durationSec: 210,
    era: 'January 2007',
    thumbnail: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?q=80&w=2000&auto=format&fit=crop',
    description: 'From Palm Pilot to iPhone. How touch interfaces redefined human-computer interaction in under a decade.',
    videoTags: ['Mobile', 'iOS', 'Android'],
    videoSrc: 'https://www.w3schools.com/html/movie.mp4'
  },
  {
    id: 'v7',
    title: 'Evolution of Programming Languages',
    category: 'Software Engineering',
    tags: ['Software Engineering', 'Tech History'],
    duration: '7:20',
    durationSec: 440,
    era: '1957 — Present',
    thumbnail: 'https://images.unsplash.com/photo-1515879218367-8466d910auj7?q=80&w=2000&auto=format&fit=crop',
    description: 'From FORTRAN to Rust. A visual timeline of how programming paradigms evolved over 60+ years.',
    videoTags: ['Languages', 'Compilers', 'Paradigms'],
    videoSrc: 'https://www.w3schools.com/html/mov_bbb.mp4'
  },
  {
    id: 'v8',
    title: 'Bitcoin: The Genesis Block',
    category: 'Cybersecurity',
    tags: ['Cybersecurity', 'Tech History'],
    duration: '1:30',
    durationSec: 90,
    era: 'January 2009',
    thumbnail: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?q=80&w=2000&auto=format&fit=crop',
    description: 'Satoshi Nakamoto mines Block 0. How SHA-256 hashing and proof-of-work created trustless digital money.',
    videoTags: ['Blockchain', 'Cryptography', 'P2P'],
    videoSrc: 'https://www.w3schools.com/html/movie.mp4'
  },
];

export const ScenariosView: React.FC = () => {
  const [activeVideo, setActiveVideo] = useState<typeof SCENARIO_VIDEOS[0] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const videoRef = useRef<HTMLVideoElement>(null);

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  // Filter videos
  const filteredVideos = SCENARIO_VIDEOS.filter(video => {
    const matchesSearch = searchQuery === '' || 
      video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      video.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      video.videoTags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = activeCategory === 'all' || 
      video.category === activeCategory ||
      video.tags.includes(activeCategory);
    
    return matchesSearch && matchesCategory;
  });

  // Video player controls
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    if (isMuted) {
      videoRef.current.muted = false;
      setIsMuted(false);
    } else {
      videoRef.current.muted = true;
      setIsMuted(true);
    }
  };

  const changeSpeed = (speed: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      setPlaybackSpeed(speed);
      setShowSpeedMenu(false);
    }
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Lock body scroll when video modal is open
  useEffect(() => {
    if (activeVideo) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeVideo]);

  const formatTime = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  // Reset player state when opening a new video
  const openVideo = (video: typeof SCENARIO_VIDEOS[0]) => {
    setActiveVideo(video);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setShowSpeedMenu(false);
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] space-y-6 pb-32 pt-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-white/5 mx-auto max-w-7xl">
        <div>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black font-jakarta text-white mb-2 tracking-tight drop-shadow-lg">Historical Scenarios</h2>
          <p className="text-gray-400 text-sm font-medium leading-relaxed max-w-xl">Premium cinematic documentaries detailing the theoretical concepts and situations that permanently altered technology and system architecture.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* 🔍 STICKY SEARCH + FILTER HEADER */}
        <div className="sticky top-0 z-10 backdrop-blur-md bg-[rgb(var(--bg-main))]/80 pb-4 pt-2 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 space-y-4">
        <div className="relative group/search">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <svg className="w-5 h-5 text-gray-500 group-focus-within/search:text-brand transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search scenarios by title, topic, or keyword..."
            className="w-full bg-[rgb(var(--bg-card))] border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-sm font-semibold text-white placeholder:text-gray-500 focus:outline-none focus:border-brand/50 focus:shadow-[0_0_20px_rgba(var(--brand-rgb),0.1)] transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-5 flex items-center text-gray-500 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>

        {/* 🏷️ CATEGORY FILTERS */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORY_FILTERS.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`whitespace-nowrap flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                activeCategory === cat.id 
                  ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]' 
                  : 'bg-[rgb(var(--bg-card))] border border-white/10 text-gray-400 hover:text-white hover:border-white/20'
              }`}
            >
              <span>{cat.emoji}</span> {cat.label}
            </button>
          ))}
        </div>
        </div>

        {/* Results count */}
        {(searchQuery || activeCategory !== 'all') && (
          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
            {filteredVideos.length} scenario{filteredVideos.length !== 1 ? 's' : ''} found
            {searchQuery && <span className="text-brand ml-1">for "{searchQuery}"</span>}
          </p>
        )}

        {/* ── VIDEO GRID ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-[fade-in_0.3s_ease-out]">
          {filteredVideos.map((video) => (
            <div 
              key={video.id} 
              className="group relative bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden hover:-translate-y-2 hover:border-white/20 transition-all duration-300 shadow-2xl flex flex-col cursor-pointer"
              onClick={() => openVideo(video)}
            >
              {/* Thumbnail */}
              <div className="relative h-64 w-full overflow-hidden">
                <img 
                  src={video.thumbnail} 
                  alt={video.title} 
                  className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 blur-[2px] group-hover:blur-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                
                {/* Play Button */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="w-16 h-16 rounded-full bg-brand/90 flex items-center justify-center shadow-[0_0_30px_rgba(var(--brand-rgb),0.6)] backdrop-blur-md">
                    <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                </div>

                {/* Badges */}
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="px-3 py-1 bg-black/60 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest text-brand border border-white/10">
                    {video.category}
                  </span>
                </div>
                <div className={`absolute bottom-4 right-4 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-black text-white border ${
                  video.durationSec <= 120 ? 'bg-emerald-500/80 border-emerald-400/30' : 
                  video.durationSec <= 300 ? 'bg-amber-500/80 border-amber-400/30' : 
                  'bg-orange-500/80 border-orange-400/30'
                }`}>
                  {video.duration}
                </div>
              </div>

              {/* Details */}
              <div className="p-6 md:p-8 flex flex-col flex-1 bg-gradient-to-b from-transparent to-black/40">
                <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2">
                  <span>📅</span> {video.era}
                </p>
                <h3 className="text-2xl font-black text-white leading-tight mb-4 group-hover:text-brand transition-colors">{video.title}</h3>
                <p className="text-sm text-gray-400 font-medium leading-relaxed mb-6 flex-1">
                  {video.description}
                </p>
                
                {/* Tags */}
                <div className="flex flex-wrap gap-2 mt-auto">
                  {video.videoTags.map(tag => (
                    <span key={tag} className="text-[10px] font-bold text-gray-400 bg-white/5 border border-white/5 px-2 py-1 rounded-md">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {filteredVideos.length === 0 && (
            <div className="col-span-full text-center py-20">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-4xl mx-auto mb-4">🔍</div>
              <h3 className="text-xl font-black text-white mb-2">No Scenarios Found</h3>
              <p className="text-gray-500 text-sm">Try adjusting your search or clearing the filters.</p>
              <button onClick={() => { setSearchQuery(''); setActiveCategory('all'); }} className="mt-4 px-6 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── PREMIUM VIDEO PLAYER MODAL ── */}
      {activeVideo && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-8 animate-[fade-in_0.3s_ease-out]" onClick={() => setActiveVideo(null)}>
          <div 
            ref={playerContainerRef}
            className="w-full max-w-6xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(var(--brand-rgb),0.15)] overflow-hidden flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            
            {/* Close button */}
            <button 
              onClick={() => setActiveVideo(null)}
              className="absolute top-4 right-4 z-30 p-2 rounded-full bg-black/70 hover:bg-white/10 text-white transition-colors border border-white/10"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            {/* 🎬 HTML5 Video Player */}
            <div className="w-full aspect-video bg-black relative group/player" onClick={togglePlay}>
              <video
                ref={videoRef}
                src={activeVideo.videoSrc}
                poster={activeVideo.thumbnail}
                className="absolute inset-0 w-full h-full object-contain"
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={() => setIsPlaying(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />

              {/* Big play button overlay when paused */}
              {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/30">
                  <div className="w-20 h-20 rounded-full bg-brand/80 flex items-center justify-center shadow-[0_0_40px_rgba(var(--brand-rgb),0.5)] hover:scale-110 transition-transform cursor-pointer backdrop-blur-md">
                    <svg className="w-10 h-10 text-white ml-1.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                </div>
              )}

              {/* Controls bar — appears on hover */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent pt-8 pb-4 px-4 z-20 opacity-0 group-hover/player:opacity-100 transition-opacity duration-300" onClick={(e) => e.stopPropagation()}>
                {/* Timeline */}
                <div className="flex items-center gap-2 mb-3 px-1">
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={currentTime}
                    onChange={handleSeek}
                    className="flex-1 h-1.5 appearance-none bg-white/20 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(var(--brand-rgb),0.6)] [&::-webkit-slider-thumb]:cursor-pointer"
                    style={{
                      background: duration ? `linear-gradient(to right, rgb(var(--brand-rgb)) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) ${(currentTime / duration) * 100}%)` : 'rgba(255,255,255,0.2)'
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  {/* Left controls */}
                  <div className="flex items-center gap-3">
                    {/* Play/Pause */}
                    <button onClick={togglePlay} className="text-white hover:text-brand transition-colors">
                      {isPlaying ? (
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
                      ) : (
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                      )}
                    </button>

                    {/* Volume */}
                    <div className="flex items-center gap-2 group/vol">
                      <button onClick={toggleMute} className="text-white hover:text-brand transition-colors">
                        {isMuted || volume === 0 ? (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="w-20 h-1 appearance-none bg-white/20 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer hidden group-hover/vol:block"
                      />
                    </div>

                    {/* Time display */}
                    <span className="text-xs font-bold text-white/70 tabular-nums">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  {/* Right controls */}
                  <div className="flex items-center gap-3">
                    {/* Playback Speed */}
                    <div className="relative">
                      <button 
                        onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                        className="text-xs font-bold text-white/70 hover:text-white bg-white/10 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        {playbackSpeed}x
                      </button>
                      {showSpeedMenu && (
                        <div className="absolute bottom-full right-0 mb-2 bg-[#1a1a1a] border border-white/10 rounded-xl p-1.5 shadow-2xl animate-[slide-up-fade_0.15s_ease-out]">
                          {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                            <button
                              key={speed}
                              onClick={() => changeSpeed(speed)}
                              className={`block w-full text-left px-4 py-2 rounded-lg text-xs font-bold transition-colors ${playbackSpeed === speed ? 'bg-brand/20 text-brand' : 'text-gray-300 hover:bg-white/5'}`}
                            >
                              {speed}x {speed === 1 && <span className="text-gray-500 ml-1">Normal</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Fullscreen */}
                    <button onClick={toggleFullscreen} className="text-white/70 hover:text-white transition-colors">
                      {isFullscreen ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" /></svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Video Metadata Panel */}
            <div className="p-6 md:p-8 bg-[#0a0a0a]">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-2xl font-black text-white">{activeVideo.title}</h1>
                  <p className="text-xs text-brand font-bold uppercase tracking-widest mt-1">Recorded {activeVideo.era}</p>
                </div>
                <button className="px-6 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                  Save to Library
                </button>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed max-w-4xl">{activeVideo.description}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                {activeVideo.videoTags.map(tag => (
                  <span key={tag} className="text-[10px] font-bold text-gray-400 bg-white/5 border border-white/5 px-2.5 py-1 rounded-md">{tag}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
