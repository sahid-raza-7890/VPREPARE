import React from 'react';

interface LandingViewProps {
  onEnter: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ onEnter }) => {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[rgb(var(--bg-main))] text-white font-sans">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&display=swap');
          
          @keyframes deepAurora1 {
            0%, 100% { transform: translate(0%, 0%) rotate(0deg) scale(1.1); }
            33% { transform: translate(15%, -10%) rotate(45deg) scale(1.2); }
            66% { transform: translate(-10%, 15%) rotate(-45deg) scale(1); }
          }
          @keyframes deepAurora2 {
            0%, 100% { transform: translate(0%, 0%) rotate(0deg) scale(1); }
            33% { transform: translate(-15%, 15%) rotate(-45deg) scale(1.2); }
            66% { transform: translate(15%, -15%) rotate(45deg) scale(1.1); }
          }
          @keyframes floatCard {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
          .glass-panel {
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.01));
            backdrop-filter: blur(40px) saturate(180%);
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1);
          }
        `}
      </style>

      {/* Deep Aurora Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-black/60 z-10" />
        <div 
          className="absolute top-[-20%] left-[-10%] w-[80vw] h-[80vw] rounded-full mix-blend-screen opacity-40 filter blur-[100px]"
          style={{ background: 'radial-gradient(circle, rgba(var(--brand-rgb), 0.8), transparent 70%)', animation: 'deepAurora1 25s infinite ease-in-out' }}
        />
        <div 
          className="absolute bottom-[-20%] right-[-10%] w-[70vw] h-[70vw] rounded-full mix-blend-screen opacity-30 filter blur-[100px]"
          style={{ background: 'radial-gradient(circle, #3B82F6, transparent 70%)', animation: 'deepAurora2 30s infinite ease-in-out' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgb(var(--bg-main))_100%)] z-10" />
        {/* Grid Overlay */}
        <div className="absolute inset-0 opacity-[0.04] z-10" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      </div>

      {/* Navigation */}
      <nav className="relative z-20 flex items-center justify-between px-6 md:px-12 py-6 animate-[slide-up-fade_0.4s_ease-out]">
        <div className="flex items-center gap-2">
           <h1 className="text-2xl font-black tracking-[-0.04em] uppercase italic drop-shadow-lg cursor-default select-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              <span className="text-brand drop-shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]">V</span>
              <span className="text-white">PREPARE</span>
           </h1>
        </div>
        <button onClick={onEnter} className="px-6 py-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-xs font-bold uppercase tracking-widest transition-all duration-300">
          Login
        </button>
      </nav>

      {/* Hero Section */}
      <main className="relative z-20 flex flex-col items-center justify-center min-h-[calc(100vh-160px)] px-6 pt-10 pb-20">
        <div className="text-center max-w-5xl mx-auto mb-16 animate-[slide-up-fade_0.6s_ease-out]">
          <h2 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight mb-6 leading-[1.1] drop-shadow-2xl" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Master the <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand to-blue-400">Meta.</span><br/>
            Dominate the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Arena.</span>
          </h2>
          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            The elite training ground for the next generation of engineers. Learn, compete, and earn real rewards.
          </p>
          <button onClick={onEnter} className="group relative px-10 py-5 rounded-full bg-brand text-white font-black text-sm uppercase tracking-widest overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(var(--brand-rgb),0.5)] active:scale-95 shadow-[0_15px_40px_rgba(var(--brand-rgb),0.3)] border border-white/10">
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            <span className="relative z-10 flex items-center justify-center gap-2">
              Enter the Arena
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </span>
          </button>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto mt-auto animate-[slide-up-fade_0.8s_ease-out]">
          {[
            {
              title: 'Interactive Sandboxes',
              desc: 'Code directly in the browser with our premium zero-config IDE.',
              icon: <svg className="w-6 h-6 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            },
            {
              title: 'High-Stakes Revision',
              desc: 'Beat the timer on intense validation quizzes and earn double points.',
              icon: <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            },
            {
              title: 'The Global Arena',
              desc: 'Compete in real-time tournaments against top engineers worldwide.',
              icon: <svg className="w-6 h-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            }
          ].map((feature, i) => (
            <div 
              key={i} 
              className="glass-panel p-8 rounded-[2.5rem] hover:border-white/20 transition-all duration-300 group cursor-default relative overflow-hidden"
              style={{ animation: `floatCard 8s ease-in-out infinite`, animationDelay: `${i * 0.5}s` }}
            >
              {/* Internal glow hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="relative z-10 w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300 shadow-lg">
                {feature.icon}
              </div>
              <h3 className="relative z-10 text-xl font-black mb-3 text-white tracking-tight">{feature.title}</h3>
              <p className="relative z-10 text-sm text-gray-400 font-medium leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
