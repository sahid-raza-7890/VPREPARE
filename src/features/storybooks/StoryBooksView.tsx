import React, { useState, useEffect } from 'react';
import { Loader2, BookOpen, Zap } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useUserStore } from '../../store/userStore';
import { useReadingTracker } from '../../hooks/useReadingTracker';
import { useAuth } from '../../hooks/useAuth';

// Theme helpers
const STORY_THEMES = [
  { theme: 'from-[#1a0f0f] to-[#3b1212]', accent: '#ef4444', emoji: '🧵' },
  { theme: 'from-[#1f2937] to-[#111827]', accent: '#f59e0b', emoji: '⏳' },
  { theme: 'from-[#0a192f] to-[#112240]', accent: '#64ffda', emoji: '🧠' },
  { theme: 'from-[#0f172a] to-[#1e293b]', accent: '#38bdf8', emoji: '🧬' },
];

export const StoryBooksView: React.FC = () => {
  const { addNotification } = useUserStore();
  const { user } = useAuth();

  const [mode, setMode] = useState<'reader' | 'writer'>('reader');
  const [readingCourse, setReadingCourse] = useState<any | null>(null);
  const [library, setLibrary] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [readingSessionId, setReadingSessionId] = useState<string | null>(null);

  // ── EARNING TRACKER ──
  const tracker = useReadingTracker(readingSessionId);

  useEffect(() => {
    if (readingCourse && user) {
      // Create a temporary session ID for the story reading
      setReadingSessionId(`story_${readingCourse.id}_${Date.now()}`);
    } else {
      setReadingSessionId(null);
    }
  }, [readingCourse, user]);

  useEffect(() => {
    if (readingSessionId) {
      tracker.startTracking();
    }
    return () => tracker.stopTracking();
  }, [readingSessionId]);

  useEffect(() => {
    fetchStories();

    // ── REAL-TIME SYNC ──────────────────────────────────────
    const storyChannel = supabase.channel('realtime:stories')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'stories' },
        (payload) => {
          setLibrary(prev => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(storyChannel);
    };
  }, []);

  const fetchStories = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setLibrary(data);
    }
    setIsLoading(false);
  };

  // Writer State
  const [draftTitle, setDraftTitle] = useState('');
  const [draftGenre, setDraftGenre] = useState('Fantasy');
  const [draftStory, setDraftStory] = useState('');

  // 🛡️ Author Verification State
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [isVerifiedAuthor, setIsVerifiedAuthor] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [verificationSubmitted, setVerificationSubmitted] = useState(false);

  const handleWriterModeClick = () => {
    if (isVerifiedAuthor) {
      setMode('writer');
    } else {
      setShowVerificationModal(true);
    }
  };

  const handleVerificationSubmit = async () => {
    if (!verifyEmail || !verifyReason || !user) {
      addNotification({ title: 'Missing Info', message: 'Please fill in your email and reason to apply.', type: 'warning' });
      return;
    }
    
    setVerificationSubmitted(true);
    
    try {
      const { error } = await supabase.from('author_applications').insert({
        user_id: user.id,
        email: verifyEmail,
        reason: verifyReason
      });

      if (error) throw error;

      setTimeout(() => {
        setIsVerifiedAuthor(false); // They stay unverified until admin approves
        setShowVerificationModal(false);
        setVerificationSubmitted(false);
        addNotification({ 
          title: '✅ Application Submitted', 
          message: 'Your author application has been sent for review. We will notify you once approved.', 
          type: 'success' 
        });
      }, 1500);
    } catch (err: any) {
      addNotification({ title: 'Submission Failed', message: err.message, type: 'error' });
      setVerificationSubmitted(false);
    }
  };

  const handlePublish = async () => {
    if (!draftTitle || !draftStory) {
      addNotification({ title: 'Missing Info', message: 'A story needs a title and content.', type: 'warning' });
      return;
    }

    const themeIdx = Math.floor(Math.random() * STORY_THEMES.length);
    const selectedTheme = STORY_THEMES[themeIdx];

    const { data, error } = await supabase
      .from('stories')
      .insert([{
        title: draftTitle,
        genre: draftGenre,
        content: draftStory,
        preview: draftStory.substring(0, 100) + '...',
        author: 'Verified Author',
        emoji: selectedTheme.emoji,
        theme_gradient: selectedTheme.theme,
        accent_color: selectedTheme.accent
      }])
      .select()
      .single();

    if (error) {
      addNotification({ title: 'Publish Failed', message: error.message, type: 'error' });
      return;
    }

    setLibrary([data, ...library]);
    addNotification({ title: 'Published!', message: 'Your story has been published to Story Books.', type: 'success' });
    setDraftTitle('');
    setDraftStory('');
    setMode('reader');
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full max-w-7xl mx-auto space-y-8 pb-32">
      
      {/* 🛡️ IDENTITY VERIFICATION MODAL */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-[fade-in_0.3s_ease-out]">
          <div className="w-full max-w-md bg-[rgb(var(--bg-card))] border border-white/10 rounded-[2rem] p-8 shadow-[0_30px_60px_rgba(0,0,0,0.8)] relative animate-modal">
            <button onClick={() => setShowVerificationModal(false)} className="absolute top-5 right-5 text-gray-500 hover:text-white bg-white/5 p-2 rounded-full transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            {!verificationSubmitted ? (
              <>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center text-3xl mx-auto mb-4 shadow-[0_0_30px_rgba(var(--brand-rgb),0.15)]">
                    🛡️
                  </div>
                  <h3 className="text-xl font-black text-white mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Author Identity Verification</h3>
                  <p className="text-gray-400 text-xs leading-relaxed max-w-xs mx-auto">
                    To protect content quality, only verified authors can publish to Author Studio. Submit your application below.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Email Address</label>
                    <input 
                      type="email" value={verifyEmail} onChange={(e) => setVerifyEmail(e.target.value)} 
                      placeholder="your@email.com"
                      className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:border-brand transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Why do you want to write?</label>
                    <textarea 
                      rows={3} value={verifyReason} onChange={(e) => setVerifyReason(e.target.value)} 
                      placeholder="Tell us about your expertise and what topics you'd like to cover..."
                      className="w-full bg-[#0A0A0A] border border-white/10 rounded-xl px-5 py-4 text-sm font-medium text-white focus:outline-none focus:border-brand resize-none transition-colors"
                    />
                  </div>
                  <button 
                    onClick={handleVerificationSubmit}
                    className="w-full py-4 bg-gradient-to-r from-brand to-indigo-500 text-white font-black text-xs uppercase tracking-[0.2em] rounded-xl shadow-[0_10px_30px_rgba(var(--brand-rgb),0.3)] hover:scale-[1.02] transition-all duration-300 active:scale-[0.97]"
                  >
                    Submit Verification
                  </button>
                </div>

                <p className="text-center text-[9px] text-gray-600 mt-5">By applying, you agree to our Community Guidelines for authoring content.</p>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-brand animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                </div>
                <h3 className="text-lg font-black text-white mb-2">Verifying Identity...</h3>
                <p className="text-gray-400 text-xs">This usually takes a moment. Please wait.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pb-6 border-b border-white/5">
        <div>
          <h2 className="text-3xl md:text-5xl font-black font-jakarta text-white mb-2 tracking-tighter drop-shadow-lg">Story Books</h2>
          <p className="text-gray-400 text-sm font-medium leading-relaxed max-w-xl">Dive into meticulously crafted technical literature written by industry pioneers, or apply to become a verified author.</p>
        </div>
        
        {/* Reader / Author Studio Toggle */}
        <div className="flex bg-[#0A0A0A] border border-white/10 rounded-2xl p-1 shrink-0 shadow-inner">
          <button 
            onClick={() => { setMode('reader'); setReadingCourse(null); }}
            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${mode === 'reader' ? 'bg-white/10 text-white shadow-md' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>
            Story Books
          </button>
          <button 
            onClick={handleWriterModeClick}
            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${mode === 'writer' ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
            Author Studio
            {isVerifiedAuthor && <span className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_6px_#22c55e]"></span>}
          </button>
        </div>
      </div>

      {/* ── AUTHOR STUDIO (Writer Mode) — Only for verified authors ── */}
      {mode === 'writer' && isVerifiedAuthor && (
        <div className="bg-[#0A0A0A] border border-white/10 rounded-[2rem] p-8 lg:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand/10 blur-[100px] rounded-full pointer-events-none -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex items-center gap-4 mb-8">
            <h3 className="text-2xl font-black text-white flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center text-xl border border-brand/20">✍️</span>
              Author Studio
            </h3>
            <span className="text-[9px] font-black uppercase tracking-widest bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20 px-3 py-1 rounded-full flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]"></span>
              Verified Author
            </span>
          </div>

          <div className="space-y-6 relative z-10 w-full max-w-3xl">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Story Title</label>
              <input 
                type="text" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} placeholder="e.g. The Pointer that Escaped Reality..."
                className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white font-black text-lg focus:outline-none focus:border-brand transition-colors"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Technical Genre</label>
              <select 
                value={draftGenre} onChange={e => setDraftGenre(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-white font-bold text-sm focus:outline-none focus:border-brand transition-colors appearance-none"
              >
                <option value="Systems">Systems Architecture</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="AI/ML">Artificial Intelligence</option>
                <option value="Algorithms">Algorithms & Complexity</option>
                <option value="Philosophy">Tech Philosophy</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">The Narrative</label>
              <textarea 
                rows={12} value={draftStory} onChange={(e) => setDraftStory(e.target.value)} placeholder="Once upon a compile time..."
                className="w-full bg-black/50 border border-white/10 rounded-xl px-5 py-4 text-gray-300 font-medium text-base resize-none focus:outline-none focus:border-brand transition-colors leading-loose"
              />
            </div>
            <button 
              onClick={handlePublish}
              className="px-8 py-4 bg-white text-black font-black uppercase tracking-widest rounded-xl hover:bg-brand hover:text-white transition-all shadow-lg active:scale-95 flex flex-col items-center justify-center gap-1">
              <span>Publish to Story Books</span>
            </button>
          </div>
        </div>
      )}

      {/* ── READER GRID — pure reading only, no edit/upload UI ── */}
      {mode === 'reader' && !readingCourse && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-[fade-in_0.3s_ease-out]">
          {isLoading ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-widest">Entering Library...</p>
            </div>
          ) : library.length === 0 ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 text-gray-500">
              <BookOpen className="w-8 h-8 opacity-20" />
              <p className="text-[10px] font-black uppercase tracking-widest">Library is empty</p>
            </div>
          ) : (
            library.map((book: any) => (
              <div 
                key={book.id} 
                onClick={() => setReadingCourse(book)}
                className="group cursor-pointer bg-[rgb(var(--bg-card))] border border-white/5 hover:border-white/20 rounded-[3rem] p-8 hover:-translate-y-2 transition-all duration-500 shadow-xl overflow-hidden relative flex flex-col"
              >
              <div 
                className={`absolute inset-0 bg-gradient-to-br transition-opacity duration-700 opacity-20 group-hover:opacity-40`}
                style={{ background: `linear-gradient(to bottom right, ${book.theme_gradient || 'from-gray-900 to-black'})` }}
              />
              
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-black/40 backdrop-blur-md flex items-center justify-center text-3xl border border-white/10 shadow-inner group-hover:scale-110 transition-transform">
                     {book.emoji || '📖'}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border bg-black/50 backdrop-blur-md" 
                    style={{ borderColor: `${book.accent_color || '#fff'}40`, color: book.accent_color || '#fff' }}>
                    {book.genre}
                  </span>
                </div>
                
                <h3 className="text-xl font-black text-white leading-tight mb-2 group-hover:-translate-y-1 transition-transform">{book.title}</h3>
                <p className="text-xs text-brand mb-4 font-bold">{book.author}</p>
                <p className="text-sm text-gray-400 font-medium leading-relaxed mb-6 flex-1 line-clamp-3 group-hover:text-gray-300 transition-colors">
                  {book.preview}
                </p>
                
                <div className="flex items-center mt-auto pt-4 border-t border-white/5">
                  <span className="text-xs font-black uppercase tracking-widest text-white/50 group-hover:text-white transition-colors flex items-center gap-2">
                    Read Story <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </span>
                </div>
              </div>
            </div>
            ))
          )}
        </div>
      )}

      {/* ── READING MODAL — strictly read-only ── */}
      {mode === 'reader' && readingCourse && (
        <div className="animate-[fade-in_0.4s_ease-out] bg-[rgb(var(--bg-card))] border border-white/10 rounded-[2rem] shadow-2xl overflow-hidden relative min-h-[60vh] flex flex-col">
          {/* Top Info Bar */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-white/10 bg-black/20 shrink-0">
            <button 
              onClick={() => setReadingCourse(null)}
              className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Back
            </button>

            {/* LIVE EARNING HUD */}
            <div className="flex items-center gap-4 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-2xl">
               <div className="flex flex-col items-end">
                  <p className="text-[8px] font-black text-emerald-500/60 uppercase tracking-widest">Studying Narrative</p>
                  <p className="text-xs font-black text-emerald-400">+{tracker.readingPts} PTS</p>
               </div>
               <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-emerald-400 fill-emerald-400" />
               </div>
            </div>

            <span className="hidden md:block text-[10px] font-black uppercase tracking-widest text-brand">{readingCourse.genre}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-8 lg:p-16 flex justify-center">
            <div className="max-w-2xl w-full">
              <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">{readingCourse.title}</h1>
              <p className="text-sm text-brand font-bold uppercase tracking-widest mb-10 pb-4 border-b border-white/10">Authored by {readingCourse.author}</p>
              
              <div 
                className="text-lg md:text-xl text-gray-300 font-medium leading-loose space-y-6"
                dangerouslySetInnerHTML={{ __html: readingCourse.content.replace(/\n\n/g, '<br/><br/>') }}
              />

              <div className="mt-20 pt-10 border-t border-white/10 text-center">
                <div className="w-16 h-16 rounded-full bg-brand/10 text-brand flex items-center justify-center text-2xl border border-brand/20 mx-auto mb-4">🏆</div>
                <h3 className="text-xl font-black text-white mb-2">Chapter Complete</h3>
                <p className="text-gray-400 text-sm">You have finished reading this story.</p>
                <button 
                  onClick={() => setReadingCourse(null)}
                  className="mt-6 px-8 py-3 bg-white text-black font-black uppercase tracking-widest text-xs rounded-xl shadow-lg hover:bg-brand hover:text-white transition-all">
                  Return to Story Books
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};