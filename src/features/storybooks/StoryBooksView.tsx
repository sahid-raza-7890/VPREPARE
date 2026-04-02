import React, { useState } from 'react';
import { useUserStore } from '../../store/userStore';

const INITIAL_STORY_BOOKS = [
  {
    id: 'book1', title: 'The Tale of the Two Threads', genre: 'Systems', author: 'VPREPARE Original', emoji: '🧵',
    theme: 'from-[#1a0f0f] to-[#3b1212]', accent: '#ef4444',
    preview: "A narrative deep dive into Race Conditions, Mutexes, and Deadlocks.",
    content: `Once upon a time in the kingdom of Logic Board, two threads, Alice and Bob, shared a single bank account variable. They both tried to withdraw money at the exact same millisecond.\n\nWithout a Lock (Mutex) to guard the critical section, Alice read the balance as $100, and so did Bob. They both withdrew $100, leaving the bank short by $100. This is the fabled Race Condition.\n\nTo solve this, the wise Architect introduced a Mutex. Now, when Alice enters the vault, she locks the door. Bob must wait outside until Alice is done. Thus, the integrity of the data was preserved... but the kingdom had to be wary of the dreaded Deadlock — when two threads each hold a lock the other needs, staring at each other for eternity.`
  },
  {
    id: 'book2', title: 'O(N): The Journey of Linear Time', genre: 'Algorithms', author: 'VPREPARE Original', emoji: '⏳',
    theme: 'from-[#1f2937] to-[#111827]', accent: '#f59e0b',
    preview: "How an algorithm learns to survive the scaling of Big O notation.",
    content: `Big O notation is the ultimate judge of an algorithm's survival in the wild. Imagine searching for a specific book in an unsorted library.\n\nIn an O(N) linear search, you must check every single book. If the library has 100 books, it takes 100 steps. If it has 1,000,000 books, it takes 1,000,000 steps. It scales linearly. But what if the library was sorted?\n\nYou could use a Binary Search! You check the middle book, decide if your target is in the left or right half, and discard the rest. This is O(log N). From 1,000,000 books, it takes barely 20 steps to find your target. Efficiency is magic.`
  }
];

export const StoryBooksView: React.FC = () => {
  const { addNotification } = useUserStore();

  const [mode, setMode] = useState<'reader' | 'writer'>('reader');
  const [readingCourse, setReadingCourse] = useState<typeof INITIAL_STORY_BOOKS[0] | null>(null);
  const [library, setLibrary] = useState(INITIAL_STORY_BOOKS);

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

  const handleVerificationSubmit = () => {
    if (!verifyEmail || !verifyReason) {
      addNotification({ title: 'Missing Info', message: 'Please fill in your email and reason to apply.', type: 'warning' });
      return;
    }
    // Simulate verification approval for demo
    setVerificationSubmitted(true);
    setTimeout(() => {
      setIsVerifiedAuthor(true);
      setShowVerificationModal(false);
      setVerificationSubmitted(false);
      setMode('writer');
      addNotification({ title: '✅ Author Verified', message: 'Welcome to the Author Studio! You can now create and publish stories.', type: 'success' });
    }, 2000);
  };

  const handlePublish = () => {
    if (!draftTitle || !draftStory) {
      addNotification({ title: 'Missing Info', message: 'A story needs a title and content.', type: 'warning' });
      return;
    }
    const newDoc = {
      id: `custom-${Date.now()}`,
      title: draftTitle,
      genre: draftGenre,
      author: 'You (Verified Author)',
      emoji: '📝',
      theme: 'from-[#0a192f] to-[#112240]',
      accent: '#64ffda',
      preview: draftStory.substring(0, 100) + '...',
      content: draftStory
    };
    setLibrary([newDoc, ...library]);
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
          {library.map((book) => (
            <div 
              key={book.id} 
              onClick={() => setReadingCourse(book)}
              className="group cursor-pointer bg-[rgb(var(--bg-card))] border border-white/5 hover:border-white/20 rounded-[2rem] p-6 hover:-translate-y-2 transition-all duration-500 shadow-xl overflow-hidden relative flex flex-col"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${book.theme} opacity-30 group-hover:opacity-60 transition-opacity duration-700`} />
              
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-black/40 backdrop-blur-md flex items-center justify-center text-3xl border border-white/10 shadow-inner group-hover:scale-110 transition-transform">
                    {book.emoji}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border bg-black/50 backdrop-blur-md" 
                    style={{ borderColor: `${book.accent}40`, color: book.accent }}>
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
          ))}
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
            <span className="text-[10px] font-black uppercase tracking-widest text-brand">{readingCourse.genre}</span>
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