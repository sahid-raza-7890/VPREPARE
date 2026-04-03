import React from 'react';

interface LandingViewProps {
  onEnter: () => void;
}

// ── Spotlight Feature Card ────────────────────────────────────────────────────
const FeatureCard = ({
  icon,
  title,
  desc,
  accentColor,
  glowColor,
  delay,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  accentColor: string;
  glowColor: string;
  delay: string;
}) => (
  <div
    className="group relative overflow-hidden rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/20 transition-all duration-500 p-7 cursor-default opacity-0"
    style={{ animation: `fadeInUp 0.7s ease-out ${delay} forwards` }}
  >
    {/* Spotlight hover blob */}
    <div
      className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-2xl pointer-events-none"
      style={{ background: glowColor }}
    />
    {/* Top shimmer line */}
    <div
      className="absolute top-0 left-6 right-6 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
      style={{ background: `linear-gradient(90deg, transparent, ${accentColor}80, transparent)` }}
    />

    {/* Icon box */}
    <div
      className="relative z-10 w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3"
      style={{
        background: `linear-gradient(135deg, ${accentColor}22, ${accentColor}08)`,
        border: `1px solid ${accentColor}35`,
        boxShadow: `0 8px 24px ${accentColor}15`,
      }}
    >
      {icon}
    </div>

    <h3 className="relative z-10 text-[15px] font-black text-white mb-2 tracking-tight">{title}</h3>
    <p className="relative z-10 text-[13px] text-gray-400/70 leading-relaxed font-medium">{desc}</p>

    {/* Bottom corner accent */}
    <div
      className="absolute bottom-0 right-0 w-20 h-20 rounded-tl-full opacity-[0.04] group-hover:opacity-[0.1] transition-opacity duration-500"
      style={{ background: accentColor }}
    />
  </div>
);

// ── Faux Dashboard Preview (Product Teaser) ────────────────────────────────
const DashboardTeaser: React.FC = () => (
  <div
    className="relative w-full max-w-3xl mx-auto mt-16 opacity-0"
    style={{ animation: 'fadeInUp 0.8s ease-out 0.85s forwards' }}
  >
    {/* Glow behind the card */}
    <div className="absolute inset-0 -z-10 blur-[80px] opacity-40 rounded-3xl"
      style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(168,85,247,0.4) 0%, rgba(59,130,246,0.2) 50%, transparent 70%)' }}
    />

    {/* The floating tilt card */}
    <div
      className="relative rounded-2xl overflow-hidden border border-white/10"
      style={{
        transform: 'perspective(1000px) rotateX(20deg) scale(0.9)',
        animation: 'float 6s ease-in-out infinite',
        background: 'linear-gradient(135deg, rgba(15,10,30,0.97), rgba(5,5,20,0.98))',
        boxShadow: '0 50px 120px rgba(0,0,0,0.9), 0 0 0 1px rgba(168,85,247,0.15), 0 0 80px rgba(168,85,247,0.12)',
      }}
    >
      {/* Window chrome / top bar */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]"
        style={{ background: 'rgba(255,255,255,0.02)' }}
      >
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
        <div className="flex-1 mx-4 h-5 rounded-md bg-white/[0.04] border border-white/[0.06] flex items-center px-2 gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500/60" />
          <span className="text-[9px] text-white/20 font-mono">vprepare.app/arena</span>
        </div>
        <div className="flex gap-1.5">
          <div className="w-4 h-4 rounded bg-white/[0.03] border border-white/[0.06]" />
          <div className="w-4 h-4 rounded bg-white/[0.03] border border-white/[0.06]" />
        </div>
      </div>

      {/* Content area — 2-column layout */}
      <div className="grid grid-cols-5 gap-0">
        {/* Left sidebar */}
        <div className="col-span-1 border-r border-white/[0.04] p-3 flex flex-col gap-2">
          {['Skill Tree', 'Arena', 'Leaderboard', 'Revision', 'Courses'].map((item, i) => (
            <div key={item}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors"
              style={{ background: i === 1 ? 'rgba(168,85,247,0.15)' : 'transparent' }}
            >
              <div className="w-2 h-2 rounded-sm flex-shrink-0"
                style={{ background: i === 1 ? '#a855f7' : 'rgba(255,255,255,0.12)' }}
              />
              <div className="h-1.5 rounded-full flex-1"
                style={{ background: i === 1 ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.06)', width: `${60 + i * 8}%` }}
              />
            </div>
          ))}
        </div>

        {/* Main panel */}
        <div className="col-span-3 p-4 space-y-3">
          {/* Stat cards row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'XP', val: '12,480', color: '#a855f7' },
              { label: 'Rank', val: '#142', color: '#3b82f6' },
              { label: 'Streak', val: '47d 🔥', color: '#10b981' },
            ].map(s => (
              <div key={s.label} className="rounded-lg p-2.5 border border-white/[0.05]"
                style={{ background: 'rgba(255,255,255,0.02)' }}
              >
                <p className="text-[8px] text-white/30 mb-0.5">{s.label}</p>
                <p className="text-[11px] font-black" style={{ color: s.color }}>{s.val}</p>
              </div>
            ))}
          </div>

          {/* Skill tree bars */}
          <div className="rounded-lg p-3 border border-white/[0.05]" style={{ background: 'rgba(255,255,255,0.015)' }}>
            <p className="text-[8px] text-white/25 mb-2 uppercase tracking-widest">Active Learning Paths</p>
            {[
              { name: 'Data Structures', pct: 78, color: '#a855f7' },
              { name: 'System Design', pct: 52, color: '#3b82f6' },
              { name: 'Algorithms', pct: 91, color: '#10b981' },
            ].map(s => (
              <div key={s.name} className="mb-2 last:mb-0">
                <div className="flex justify-between mb-1">
                  <span className="text-[8px] text-white/40">{s.name}</span>
                  <span className="text-[8px] font-bold" style={{ color: s.color }}>{s.pct}%</span>
                </div>
                <div className="h-1 rounded-full bg-white/[0.05] overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${s.pct}%`, background: `linear-gradient(90deg, ${s.color}80, ${s.color})` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Activity sparkline simulation */}
          <div className="rounded-lg p-3 border border-white/[0.05]" style={{ background: 'rgba(255,255,255,0.015)' }}>
            <div className="flex justify-between items-center mb-2">
              <p className="text-[8px] text-white/25 uppercase tracking-widest">Daily XP</p>
              <span className="text-[8px] text-emerald-400 font-bold">▲ +18%</span>
            </div>
            <div className="flex items-end gap-1 h-8">
              {[30, 55, 40, 80, 60, 90, 70, 95, 65, 85, 75, 100].map((h, i) => (
                <div key={i} className="flex-1 rounded-sm transition-all"
                  style={{ height: `${h}%`, background: i === 11 ? '#a855f7' : `rgba(168,85,247,${0.15 + i * 0.04})` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="col-span-1 border-l border-white/[0.04] p-3 space-y-3">
          <p className="text-[8px] text-white/20 uppercase tracking-widest mb-2">Leaderboard</p>
          {[
            { name: 'AlexDev', xp: '98.2k', rank: 1 },
            { name: 'SarahCode', xp: '87.5k', rank: 2 },
            { name: 'You', xp: '12.4k', rank: 142, highlight: true },
          ].map(u => (
            <div key={u.name} className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg"
              style={{ background: u.highlight ? 'rgba(168,85,247,0.1)' : 'transparent', border: u.highlight ? '1px solid rgba(168,85,247,0.2)' : '1px solid transparent' }}
            >
              <span className="text-[7px] text-white/30 w-3 text-right flex-shrink-0">#{u.rank}</span>
              <div className="flex-1 h-1.5 rounded-full" style={{ background: u.highlight ? 'rgba(168,85,247,0.4)' : 'rgba(255,255,255,0.08)' }} />
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Gradient fade at bottom so it blends */}
    <div className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
      style={{ background: 'linear-gradient(to bottom, transparent, #030303)' }}
    />
  </div>
);

// ── Main LandingView ──────────────────────────────────────────────────────────
export const LandingView: React.FC<LandingViewProps> = ({ onEnter }) => {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#030303] text-white font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&display=swap');

        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes badgePulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(168,85,247,0.4), 0 0 24px rgba(168,85,247,0.2); }
          60%       { box-shadow: 0 0 0 8px rgba(168,85,247,0), 0 0 32px rgba(168,85,247,0.35); }
        }
        @keyframes navSlide {
          from { opacity: 0; transform: translateY(-16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes gradientX {
          0%, 100% { background-position: 0% 50%; }
          50%       { background-position: 100% 50%; }
        }
        @keyframes float {
          0%, 100% { transform: perspective(1000px) rotateX(20deg) translateY(0px) scale(0.9); }
          50%       { transform: perspective(1000px) rotateX(20deg) translateY(-14px) scale(0.9); }
        }
        @keyframes auroraA {
          0%, 100% { transform: translate(0%,0%) scale(1); }
          25%  { transform: translate(6%, -8%) scale(1.07); }
          50%  { transform: translate(-5%, 6%) scale(0.96); }
          75%  { transform: translate(-8%, -4%) scale(1.04); }
        }
        @keyframes auroraB {
          0%, 100% { transform: translate(0%,0%) scale(1.05); }
          33%  { transform: translate(-7%, 9%) scale(0.94); }
          66%  { transform: translate(8%, -7%) scale(1.1); }
        }
        .aurora-a { animation: auroraA 26s ease-in-out infinite; }
        .aurora-b { animation: auroraB 34s ease-in-out infinite; }
        .badge-pulse { animation: badgePulse 2.4s ease-in-out infinite; }
        .nav-reveal  { animation: navSlide 0.5s ease-out forwards; }
        .animated-gradient-text {
          background: linear-gradient(to right, #c084fc, #60a5fa, #34d399, #c084fc);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: gradientX 4s linear infinite;
        }
      `}</style>

      {/* ── CYBER GRID & AURORA BACKGROUND ── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Cyber grid */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'linear-gradient(to right,#80808012 1px,transparent 1px),linear-gradient(to bottom,#80808012 1px,transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Aurora orb — Purple */}
        <div
          className="aurora-a absolute -top-[20%] -left-[10%] w-[700px] h-[700px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.9) 0%, rgba(109,40,217,0.5) 40%, transparent 70%)', filter: 'blur(150px)' }}
        />
        {/* Aurora orb — Emerald */}
        <div
          className="aurora-b absolute -bottom-[20%] -right-[10%] w-[650px] h-[650px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.8) 0%, rgba(5,150,105,0.4) 45%, transparent 70%)', filter: 'blur(150px)' }}
        />
        {/* Subtle blue accent */}
        <div
          className="aurora-a absolute top-[30%] right-[8%] w-[400px] h-[400px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.8) 0%, transparent 65%)', filter: 'blur(120px)', animationDelay: '-8s' }}
        />

        {/* Radial vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_#030303_80%)]" />
      </div>

      {/* ── NAVIGATION ── */}
      <nav className="nav-reveal relative z-20 flex items-center justify-between px-6 md:px-16 py-6">
        <div className="flex items-center gap-2">
          <h1
            className="text-2xl font-black tracking-[-0.04em] uppercase italic drop-shadow-lg cursor-default select-none"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <span style={{ color: 'rgb(var(--brand-rgb))', textShadow: '0 0 20px rgba(var(--brand-rgb),0.5)' }}>V</span>
            <span className="text-white">PREPARE</span>
          </h1>
        </div>
        <button
          onClick={onEnter}
          className="relative px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all duration-300 hover:scale-105 hover:-translate-y-0.5 overflow-hidden group"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.10)' }}
        >
          <div className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{ background: 'rgba(255,255,255,0.06)' }} />
          <span className="relative z-10 text-white/80 group-hover:text-white transition-colors duration-300">Sign In</span>
        </button>
      </nav>

      {/* ── HERO SECTION ── */}
      <main className="relative z-20 flex flex-col items-center px-6 pt-8 pb-32">
        <div className="text-center max-w-5xl mx-auto">

          {/* Live badge */}
          <div
            className="badge-pulse inline-flex items-center gap-2 px-5 py-2 rounded-full mb-8 opacity-0"
            style={{
              background: 'linear-gradient(135deg, rgba(168,85,247,0.12), rgba(109,40,217,0.06))',
              border: '1px solid rgba(168,85,247,0.3)',
              animation: 'badgePulse 2.4s ease-in-out infinite, fadeInUp 0.6s ease-out 0.1s forwards',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
            <span className="text-[10px] font-black uppercase tracking-[0.35em] text-purple-300">VPREPARE 2.0 IS LIVE</span>
          </div>

          {/* Headline */}
          <h2
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight mb-6 leading-[1.05] opacity-0 text-white"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", animation: 'fadeInUp 0.7s ease-out 0.2s forwards' }}
          >
            Master the Meta.
            <br />
            <span className="animated-gradient-text">Dominate the Arena.</span>
          </h2>

          {/* Subtext */}
          <p
            className="text-lg md:text-xl text-gray-400/80 max-w-2xl mx-auto mb-12 leading-relaxed opacity-0"
            style={{ animation: 'fadeInUp 0.7s ease-out 0.4s forwards' }}
          >
            The elite training ground for the next generation of engineers. Compete, learn, and level up.
          </p>

          {/* CTA Button */}
          <div className="opacity-0" style={{ animation: 'fadeInUp 0.7s ease-out 0.6s forwards' }}>
            <button
              onClick={onEnter}
              className="group relative px-12 py-5 rounded-full font-black text-sm uppercase tracking-widest overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, rgba(168,85,247,0.9), rgba(99,102,241,0.9))',
                boxShadow: '0 0 32px rgba(168,85,247,0.35), 0 16px 48px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
                border: '1px solid rgba(168,85,247,0.4)',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.boxShadow =
                  '0 0 60px rgba(168,85,247,0.6), 0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.boxShadow =
                  '0 0 32px rgba(168,85,247,0.35), 0 16px 48px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15)';
              }}
            >
              {/* shimmer sweep */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12" />
              <span className="relative z-10 flex items-center justify-center gap-3 text-white">
                Enter the Arena
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </span>
            </button>
          </div>
        </div>

        {/* ── DASHBOARD PRODUCT TEASER ── */}
        <DashboardTeaser />

        {/* ── FEATURE CARDS GRID ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-5xl mx-auto mt-12">
          <FeatureCard
            delay="0.9s"
            accentColor="#a855f7"
            glowColor="radial-gradient(circle, rgba(168,85,247,0.35) 0%, transparent 65%)"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="#a855f7" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            }
            title="Live Sandboxes"
            desc="Code directly in the browser with our zero-config IDE. Ship knowledge, not boilerplate."
          />
          <FeatureCard
            delay="1.05s"
            accentColor="#3b82f6"
            glowColor="radial-gradient(circle, rgba(59,130,246,0.35) 0%, transparent 65%)"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="#60a5fa" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
            title="High-Stakes Revision"
            desc="Beat the timer on intense validation quizzes and earn double XP when the pressure is real."
          />
          <FeatureCard
            delay="1.2s"
            accentColor="#10b981"
            glowColor="radial-gradient(circle, rgba(16,185,129,0.35) 0%, transparent 65%)"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="#34d399" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            title="Global Esports Arena"
            desc="Compete in real-time tournaments against top engineers worldwide. Rise to global #1."
          />
        </div>
      </main>
    </div>
  );
};
