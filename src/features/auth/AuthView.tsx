import React, { useState, useEffect, useRef, KeyboardEvent } from 'react';

// ── Rotating motivational quotes ──────────────────────────────────────────────
const QUOTES = [
  [
    { text: 'LEARN',   color: 'from-blue-400 to-cyan-300' },
    { text: 'PROVE',   color: 'from-purple-400 to-pink-400' },
    { text: 'EARN',    color: 'from-green-400 to-emerald-400' },
  ],
  [
    { text: 'FOCUS',   color: 'from-orange-400 to-red-400' },
    { text: 'MASTER',  color: 'from-indigo-400 to-purple-400' },
    { text: 'REWARD',  color: 'from-yellow-400 to-amber-300' },
  ],
  [
    { text: 'STUDY',   color: 'from-teal-400 to-emerald-300' },
    { text: 'VERIFY',  color: 'from-blue-400 to-indigo-400' },
    { text: 'CONQUER', color: 'from-rose-400 to-red-500' },
  ],
];

// Terminal lines to type out
const TERMINAL_LINES = [
  { prefix: '$', cmd: ' vprepare init --user=hacker', color: 'text-emerald-400' },
  { prefix: '→', cmd: ' Loading skill tree...', color: 'text-purple-400' },
  { prefix: '✓', cmd: ' Arena unlocked: DS & Algorithms', color: 'text-blue-400' },
  { prefix: '$', cmd: ' vprepare streak --check', color: 'text-emerald-400' },
  { prefix: '→', cmd: ' Current streak: 47 days 🔥', color: 'text-yellow-400' },
  { prefix: '✓', cmd: ' XP bonus applied: +2x multiplier', color: 'text-emerald-400' },
  { prefix: '$', cmd: ' vprepare arena join --ranked', color: 'text-emerald-400' },
  { prefix: '→', cmd: ' Matching you with top 1%...', color: 'text-purple-400' },
];

const DEMO_OTP = '123456';

interface AuthViewProps {
  onLogin: () => void;
}

// ── Shared aurora background ───────────────────────────────────────────────────
const AuroraBackground: React.FC = () => (
  <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
    {/* Cyber grid */}
    <div
      className="absolute inset-0 opacity-40"
      style={{
        backgroundImage: 'linear-gradient(to right,#80808010 1px,transparent 1px),linear-gradient(to bottom,#80808010 1px,transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    />
    <div
      className="absolute -top-[15%] -left-[10%] w-[650px] h-[650px] rounded-full mix-blend-screen opacity-[0.20] orb-auth-1"
      style={{ background: 'radial-gradient(circle, rgba(168,85,247,1) 0%, rgba(109,40,217,0.6) 40%, transparent 70%)', filter: 'blur(130px)' }}
    />
    <div
      className="absolute -bottom-[20%] -right-[10%] w-[600px] h-[600px] rounded-full mix-blend-screen opacity-[0.15] orb-auth-2"
      style={{ background: 'radial-gradient(circle, rgba(59,130,246,1) 0%, rgba(37,99,235,0.5) 45%, transparent 70%)', filter: 'blur(130px)' }}
    />
    <div
      className="absolute top-[30%] right-[5%] w-[400px] h-[400px] rounded-full mix-blend-screen opacity-[0.10] orb-auth-3"
      style={{ background: 'radial-gradient(circle, rgba(16,185,129,1) 0%, rgba(5,150,105,0.4) 50%, transparent 70%)', filter: 'blur(120px)' }}
    />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_25%,_#050505_85%)]" />
  </div>
);

// ── Floating Terminal (Left Panel Visual) ─────────────────────────────────────
const FloatingTerminal: React.FC = () => {
  const [displayedLines, setDisplayedLines] = useState<{ prefix: string; cmd: string; color: string; done: boolean }[]>([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [caretVisible, setCaretVisible] = useState(true);
  const terminalRef = useRef<HTMLDivElement>(null);

  // Add lines one character at a time
  useEffect(() => {
    if (currentLineIndex >= TERMINAL_LINES.length) {
      // Restart after a pause
      const timeout = setTimeout(() => {
        setDisplayedLines([]);
        setCurrentLineIndex(0);
        setCurrentCharIndex(0);
      }, 3000);
      return () => clearTimeout(timeout);
    }

    const line = TERMINAL_LINES[currentLineIndex];
    const fullText = line.cmd;

    if (currentCharIndex <= fullText.length) {
      const timeout = setTimeout(() => {
        setDisplayedLines(prev => {
          const next = [...prev];
          if (next.length <= currentLineIndex) {
            next.push({ prefix: line.prefix, cmd: fullText.slice(0, currentCharIndex), color: line.color, done: false });
          } else {
            next[currentLineIndex] = { prefix: line.prefix, cmd: fullText.slice(0, currentCharIndex), color: line.color, done: currentCharIndex === fullText.length };
          }
          return next;
        });
        setCurrentCharIndex(c => c + 1);
      }, currentCharIndex === 0 ? 500 : 35);
      return () => clearTimeout(timeout);
    } else {
      // Move to next line
      const timeout = setTimeout(() => {
        setCurrentLineIndex(i => i + 1);
        setCurrentCharIndex(0);
      }, 400);
      return () => clearTimeout(timeout);
    }
  }, [currentLineIndex, currentCharIndex]);

  // Scroll terminal to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [displayedLines]);

  // Caret blink
  useEffect(() => {
    const i = setInterval(() => setCaretVisible(v => !v), 530);
    return () => clearInterval(i);
  }, []);

  return (
    <div
      className="w-full max-w-sm rounded-2xl overflow-hidden border border-white/[0.08]"
      style={{
        background: 'linear-gradient(135deg, rgba(5,5,15,0.97), rgba(10,5,25,0.98))',
        boxShadow: '0 0 80px rgba(168,85,247,0.12), 0 40px 80px rgba(0,0,0,0.7)',
      }}
    >
      {/* Terminal chrome */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]"
        style={{ background: 'rgba(255,255,255,0.02)' }}
      >
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
        <span className="text-[10px] text-white/20 font-mono ml-2">vprepare — zsh — 80×24</span>
      </div>

      {/* Terminal body */}
      <div ref={terminalRef} className="p-4 h-52 overflow-hidden font-mono text-[11px] leading-6 space-y-0.5">
        {displayedLines.map((line, i) => (
          <div key={i} className="flex items-start gap-1.5">
            <span className={`${line.color} flex-shrink-0 font-bold`}>{line.prefix}</span>
            <span className="text-white/80">{line.cmd}</span>
            {i === displayedLines.length - 1 && !line.done && (
              <span className={`inline-block w-1.5 h-3.5 bg-purple-400 ml-0.5 relative top-0.5 ${caretVisible ? 'opacity-100' : 'opacity-0'}`} />
            )}
          </div>
        ))}
        {/* Show caret on blank line when transitioning */}
        {currentLineIndex < TERMINAL_LINES.length && displayedLines.length > 0 && displayedLines[displayedLines.length - 1]?.done && (
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400 font-bold">$</span>
            <span className={`inline-block w-1.5 h-3.5 bg-purple-400 ${caretVisible ? 'opacity-100' : 'opacity-0'}`} />
          </div>
        )}
      </div>
    </div>
  );
};

// ── Premium Input ──────────────────────────────────────────────────────────────
const EliteInput: React.FC<{
  label: string;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  icon: React.ReactNode;
  suffix?: React.ReactNode;
}> = ({ label, type, placeholder, value, onChange, onKeyDown, icon, suffix }) => (
  <div className="relative group/inp">
    <label className="block text-[9px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 group-focus-within/inp:text-purple-400 transition-colors duration-300">
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/15 group-focus-within/inp:text-purple-400 transition-colors duration-300">
        {icon}
      </div>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="w-full rounded-xl pl-12 pr-4 py-3.5 text-white text-sm font-semibold placeholder:text-white/15 focus:outline-none transition-all duration-300"
        style={{
          background: 'rgba(0,0,0,0.50)',
          border: '1px solid rgba(255,255,255,0.10)',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'rgba(168,85,247,0.6)';
          e.currentTarget.style.background = 'rgba(168,85,247,0.05)';
          e.currentTarget.style.boxShadow = '0 0 0 4px rgba(168,85,247,0.12), 0 0 24px rgba(168,85,247,0.08)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.10)';
          e.currentTarget.style.background = 'rgba(0,0,0,0.50)';
          e.currentTarget.style.boxShadow = '';
        }}
      />
      {suffix && (
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
          {suffix}
        </div>
      )}
    </div>
  </div>
);

// ── Social auth button ─────────────────────────────────────────────────────────
const SocialButton: React.FC<{
  provider: 'google' | 'github';
  loading: boolean;
  onClick: () => void;
}> = ({ provider, loading, onClick }) => {
  const GoogleIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  );
  const GithubIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
  const SpinIcon = () => (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="flex-1 flex items-center justify-center gap-2.5 py-3 min-h-[44px] rounded-xl text-[11px] font-semibold text-white/50 transition-all duration-300 group/soc disabled:opacity-40 hover:text-white/90 hover:-translate-y-0.5 hover:bg-white/10"
      style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <span className="text-white/30 group-hover/soc:text-white/70 transition-colors duration-300">
        {loading ? <SpinIcon /> : provider === 'google' ? <GoogleIcon /> : <GithubIcon />}
      </span>
      Continue with {provider === 'google' ? 'Google' : 'GitHub'}
    </button>
  );
};

// ── Live Stats Row ─────────────────────────────────────────────────────────────
const LiveStats: React.FC<{ liveUsers: number }> = ({ liveUsers }) => (
  <div className="flex items-center justify-center gap-5 mt-8">
    {[
      { value: liveUsers.toLocaleString(), label: 'Hackers Online', green: true },
      { value: '50K+', label: 'Streaks Maintained', green: false },
      { value: '10,482', label: 'Active Arenas', green: false },
    ].map((stat, i) => (
      <React.Fragment key={i}>
        {i > 0 && <div className="w-px h-8 bg-white/[0.06]" />}
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5">
            {stat.green && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#22c55e] animate-pulse" />
            )}
            <p className="text-sm font-black" style={{ color: stat.green ? '#22c55e' : '#fff', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {stat.value}
            </p>
          </div>
          <p className="text-[8px] font-semibold uppercase tracking-widest mt-0.5" style={{ color: stat.green ? '#22c55e' : '#4b5563' }}>
            {stat.label}
          </p>
        </div>
      </React.Fragment>
    ))}
  </div>
);

// ── Main AuthView ──────────────────────────────────────────────────────────────
export const AuthView: React.FC<AuthViewProps> = ({ onLogin }) => {
  const [step, setStep] = useState<'login' | 'otp' | 'signup'>('login');

  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe]     = useState(true);

  const [otpValues, setOtpValues]       = useState(['', '', '', '', '', '']);
  const [error, setError]               = useState('');
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null);

  const [quoteIndex, setQuoteIndex] = useState(0);
  const [liveUsers, setLiveUsers]   = useState(1202);

  useEffect(() => {
    const i = setInterval(() => setQuoteIndex((p) => (p + 1) % QUOTES.length), 4000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    const i = setInterval(() => setLiveUsers((p) => p + (Math.floor(Math.random() * 5) - 2)), 3500);
    return () => clearInterval(i);
  }, []);

  // Form handlers
  const handleLoginSubmit  = () => { if (email && password) { setError(''); setStep('otp'); } else setError('Please enter your email and password.'); };
  const handleSignupSubmit = () => { if (name && email && password) { setError(''); setStep('otp'); } else setError('Please fill in all details to register.'); };
  const handleOAuthLogin   = (provider: 'google' | 'github') => {
    setOauthLoading(provider);
    setError('');
    setTimeout(() => { setOauthLoading(null); setEmail(`student@${provider}.com`); setStep('otp'); }, 1500);
  };

  // OTP handlers
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otpValues];
    next[index] = value;
    setOtpValues(next);
    if (value && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
  };
  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) document.getElementById(`otp-${index - 1}`)?.focus();
    if (e.key === 'Enter') handleOtpSubmit();
  };
  const handleOtpSubmit = () => {
    if (otpValues.join('') === DEMO_OTP) { setError(''); onLogin(); }
    else setError('Invalid code. Use 123456.');
  };

  const kLogin  = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') handleLoginSubmit(); };
  const kSignup = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') handleSignupSubmit(); };

  // Icons
  const EmailIcon = () => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
    </svg>
  );
  const LockIcon = () => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );
  const UserIcon = () => (
    <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
  const EyeOpenIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );
  const EyeOffIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );
  const BackIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
  const ArrowIcon = () => (
    <svg className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
  );

  const passwordSuffix = (
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      className="text-white/25 hover:text-white/70 transition-colors duration-300 pr-1"
    >
      {showPassword ? <EyeOffIcon /> : <EyeOpenIcon />}
    </button>
  );

  return (
    <div className="relative min-h-[100dvh] w-full flex overflow-hidden bg-[#050505] text-white font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&display=swap');
        @keyframes authOrb1 {
          0%, 100% { transform: translate(0%, 0%) scale(1.1); }
          25%  { transform: translate(12%, -8%)  scale(1.2); }
          50%  { transform: translate(-8%, 12%)  scale(0.97); }
          75%  { transform: translate(-12%, -6%) scale(1.15); }
        }
        @keyframes authOrb2 {
          0%, 100% { transform: translate(0%,  0%) scale(1); }
          25%  { transform: translate(-10%, 8%) scale(1.15); }
          50%  { transform: translate(8%, -10%) scale(1.06); }
          75%  { transform: translate(6%,  7%) scale(0.93); }
        }
        @keyframes authOrb3 {
          0%, 100% { transform: translate(0%, 0%) scale(1.05); }
          40%  { transform: translate(6%, 8%)  scale(0.9); }
          80%  { transform: translate(-8%, -4%) scale(1.12); }
        }
        @keyframes authCardIn {
          from { opacity: 0; transform: translateY(32px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes stepIn {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes quoteIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes panelFloat {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-14px); }
        }
        .orb-auth-1 { animation: authOrb1 22s ease-in-out infinite; will-change: transform; }
        .orb-auth-2 { animation: authOrb2 30s ease-in-out infinite; will-change: transform; }
        .orb-auth-3 { animation: authOrb3 26s ease-in-out infinite; will-change: transform; }
        .auth-card-in { animation: authCardIn 0.6s cubic-bezier(0.16,1,0.3,1) forwards; }
        .step-in      { animation: stepIn 0.4s ease-out forwards; }
        .quote-in     { opacity: 0; animation: quoteIn 0.45s ease-out forwards; }
        .panel-float  { animation: panelFloat 9s ease-in-out infinite; }
      `}</style>

      <AuroraBackground />

      {/* ══ LEFT PANEL ═══════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden">
        {/* Radial spotlight */}
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(168,85,247,0.08) 0%, rgba(5,5,5,0) 70%)' }}
        />
        {/* Left-panel exclusive orb */}
        <div
          className="absolute -top-[10%] left-[5%] w-[480px] h-[480px] rounded-full opacity-[0.06]"
          style={{ background: 'radial-gradient(circle, #a855f7, transparent 65%)', filter: 'blur(90px)' }}
        />

        <div className="panel-float relative z-10 flex flex-col items-center text-center px-10 max-w-lg w-full">
          {/* Brand mark */}
          <h1
            className="text-6xl xl:text-7xl font-black tracking-[-0.04em] uppercase italic mb-2 select-none cursor-default"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <span style={{ color: 'rgb(var(--brand-rgb))', textShadow: '0 0 40px rgba(var(--brand-rgb),0.5)' }}>V</span>
            <span className="text-white">PREPARE</span>
          </h1>

          {/* Rotating quote */}
          <div className="h-6 flex items-center justify-center gap-3 overflow-hidden mb-8">
            {QUOTES[quoteIndex].map((word, i) => (
              <span
                key={`${quoteIndex}-${i}`}
                className={`text-[10px] font-black uppercase tracking-[0.3em] text-transparent bg-clip-text bg-gradient-to-r ${word.color} quote-in`}
                style={{ animationDelay: `${i * 180}ms` }}
              >
                {word.text}.
              </span>
            ))}
          </div>

          {/* ── Floating Terminal ── */}
          <FloatingTerminal />

          {/* Live Stats */}
          <LiveStats liveUsers={liveUsers} />

          <p className="text-[11px] text-gray-500 max-w-[320px] leading-relaxed tracking-wide font-medium mt-6">
            The world's first proof-of-learning platform. Turn your daily study hours into real-world rewards.
          </p>
        </div>
      </div>

      {/* ══ RIGHT PANEL — Form ══════════════════════════════════════════════════ */}
      <div className="w-full lg:w-1/2 relative z-10 flex flex-col items-center justify-center px-4 sm:px-8 py-12 lg:py-0 min-h-[100dvh] lg:min-h-0">

        {/* Mobile-only brand header */}
        <div className="flex flex-col items-center mb-7 text-center lg:hidden">
          <h1
            className="text-4xl sm:text-5xl font-black tracking-[-0.04em] uppercase italic mb-3 select-none"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <span style={{ color: 'rgb(var(--brand-rgb))' }}>V</span>
            <span className="text-white">PREPARE</span>
          </h1>
          <div className="h-5 flex items-center gap-3 overflow-hidden mb-2">
            {QUOTES[quoteIndex].map((w, i) => (
              <span
                key={`m-${quoteIndex}-${i}`}
                className={`text-[9px] font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r ${w.color} quote-in`}
                style={{ animationDelay: `${i * 180}ms` }}
              >
                {w.text}.
              </span>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 max-w-[300px] leading-relaxed">Turn your daily study hours into real-world rewards.</p>
        </div>

        {/* ── GLASS FORM CARD ── */}
        <div
          className="auth-card-in relative w-full max-w-[440px] rounded-[2rem] p-7 sm:p-10 overflow-hidden group"
          style={{
            background: 'rgba(10,10,10,0.80)',
            backdropFilter: 'blur(48px) saturate(180%)',
            WebkitBackdropFilter: 'blur(48px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.05)',
            boxShadow: '0 0 80px rgba(168,85,247,0.15), 0 40px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}
        >
          {/* Top glowing accent line */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px]"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(168,85,247,0.5), transparent)' }}
          />
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-sm"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(168,85,247,0.9), transparent)' }}
          />
          {/* Glass sheen */}
          <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none rounded-t-[2rem]" />

          {/* Error banner */}
          {error && (
            <div
              className="absolute top-4 left-1/2 -translate-x-1/2 w-[90%] text-center text-[10px] font-bold uppercase tracking-widest z-50 px-4 py-2 rounded-full step-in"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171', backdropFilter: 'blur(8px)' }}
            >
              {error}
            </div>
          )}

          {/* ── STATE: LOGIN ── */}
          {step === 'login' && (
            <div className="step-in relative z-10 flex flex-col gap-0">
              <div className="text-center mb-7">
                <h2 className="text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Welcome Back! 👋
                </h2>
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.2em]">Keep your study streak alive</p>
              </div>

              <div className="space-y-4">
                <EliteInput label="Your Email" type="email" placeholder="name@email.com" value={email} onChange={setEmail} onKeyDown={kLogin} icon={<EmailIcon />} />
                <EliteInput
                  label="Secure Password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={setPassword} onKeyDown={kLogin} icon={<LockIcon />} suffix={passwordSuffix}
                />

                <div className="flex items-center justify-between px-0.5">
                  <label className="flex items-center gap-2.5 cursor-pointer group/cb">
                    <div className="relative w-[18px] h-[18px] rounded-md border border-white/15 bg-white/[0.03] flex items-center justify-center group-hover/cb:border-purple-400/50 transition-all duration-300">
                      <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} className="sr-only peer" />
                      <svg className="w-3 h-3 text-purple-400 opacity-0 peer-checked:opacity-100 transition-opacity duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-semibold text-gray-500 group-hover/cb:text-white/60 transition-colors duration-300">Remember me</span>
                  </label>
                  <button className="text-[10px] font-semibold text-purple-400/70 hover:text-purple-300 transition-colors duration-300">Forgot Password?</button>
                </div>

                {/* Primary CTA */}
                <button
                  onClick={handleLoginSubmit}
                  className="w-full py-4 mt-1 min-h-[44px] rounded-xl font-black text-[11px] uppercase tracking-[0.2em] transition-all duration-300 active:scale-[0.97] relative overflow-hidden group/btn bg-white text-black hover:bg-gray-100"
                  style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 40px rgba(168,85,247,0.35), 0 8px 32px rgba(0,0,0,0.4)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)'; }}
                >
                  {/* shimmer sweep */}
                  <div className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-purple-400/15 to-transparent skew-x-12" />
                  <span className="relative z-10 flex items-center justify-center gap-2.5 group-hover/btn:text-purple-700 transition-colors duration-300">
                    Start Learning <ArrowIcon />
                  </span>
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/[0.08]" />
                  <span className="text-[9px] font-bold text-gray-600 uppercase tracking-[0.25em]">Or continue with</span>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/[0.08]" />
                </div>

                {/* Social auth */}
                <div className="flex gap-3">
                  <SocialButton provider="google" loading={oauthLoading === 'google'} onClick={() => handleOAuthLogin('google')} />
                  <SocialButton provider="github" loading={oauthLoading === 'github'} onClick={() => handleOAuthLogin('github')} />
                </div>
              </div>
            </div>
          )}

          {/* ── STATE: SIGN UP ── */}
          {step === 'signup' && (
            <div className="step-in relative z-10">
              <button onClick={() => setStep('login')} className="absolute top-0 left-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-600 hover:text-white transition-colors duration-300">
                <BackIcon />
              </button>
              <div className="text-center mb-7 mt-2">
                <h2 className="text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Create Account 🚀</h2>
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.2em]">Join the knowledge elite</p>
              </div>
              <div className="space-y-4">
                <EliteInput label="Full Name" type="text" placeholder="John Doe" value={name} onChange={setName} onKeyDown={kSignup} icon={<UserIcon />} />
                <EliteInput label="Your Email" type="email" placeholder="name@email.com" value={email} onChange={setEmail} onKeyDown={kSignup} icon={<EmailIcon />} />
                <EliteInput
                  label="Secure Password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={setPassword} onKeyDown={kSignup} icon={<LockIcon />} suffix={passwordSuffix}
                />
                <button
                  onClick={handleSignupSubmit}
                  className="w-full py-4 mt-1 min-h-[44px] rounded-xl font-black text-[11px] uppercase tracking-[0.2em] text-white transition-all duration-300 hover:scale-[1.02] active:scale-[0.97]"
                  style={{
                    background: 'linear-gradient(135deg, rgba(168,85,247,0.9), rgba(99,102,241,0.9))',
                    boxShadow: '0 10px 40px rgba(168,85,247,0.25)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 15px 50px rgba(168,85,247,0.45)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 40px rgba(168,85,247,0.25)'; }}
                >
                  Create Account
                </button>
              </div>
            </div>
          )}

          {/* ── STATE: OTP ── */}
          {step === 'otp' && (
            <div className="step-in relative z-10">
              <button onClick={() => setStep('login')} className="absolute top-0 left-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-600 hover:text-white transition-colors duration-300">
                <BackIcon />
              </button>
              <div className="text-center mb-9 mt-2">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)', boxShadow: '0 0 40px rgba(168,85,247,0.12)' }}
                >
                  <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Verify Identity</h2>
                <p className="text-[11px] text-gray-400/80 font-medium">Code sent to <span className="text-white font-bold">{email || 'your email'}</span></p>
                <p className="text-[9px] font-black text-purple-400/80 uppercase tracking-[0.25em] mt-2">Demo Code: 123456</p>
              </div>
              <div className="space-y-7">
                <div className="flex justify-between items-center gap-2">
                  {otpValues.map((val, idx) => (
                    <input
                      key={idx}
                      id={`otp-${idx}`}
                      type="text"
                      maxLength={1}
                      value={val}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      autoFocus={idx === 0}
                      className="w-11 h-14 bg-black/40 border border-white/[0.08] rounded-xl text-center text-white text-xl font-black focus:outline-none transition-all duration-300"
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = 'rgba(168,85,247,0.6)';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(168,85,247,0.15)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '';
                        e.currentTarget.style.boxShadow = '';
                      }}
                    />
                  ))}
                </div>
                <button
                  onClick={handleOtpSubmit}
                  className="w-full py-4 min-h-[44px] rounded-xl font-black text-[11px] uppercase tracking-[0.2em] text-white transition-all duration-300 hover:scale-[1.02] active:scale-[0.97]"
                  style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.9), rgba(124,58,237,0.9))', boxShadow: '0 10px 40px rgba(168,85,247,0.25)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 15px 50px rgba(168,85,247,0.45)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 40px rgba(168,85,247,0.25)'; }}
                >
                  Confirm & Access
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Toggle link */}
        {step === 'login' && (
          <p className="mt-5 text-[10px] font-semibold text-gray-500/80 relative z-10">
            New student?{' '}
            <button onClick={() => setStep('signup')} className="text-white/70 hover:text-purple-300 transition-colors duration-300 ml-1 border-b border-transparent hover:border-purple-400/40 pb-0.5">
              Create an account
            </button>
          </p>
        )}
        {step === 'signup' && (
          <p className="mt-5 text-[10px] font-semibold text-gray-500/80 relative z-10">
            Already have an account?{' '}
            <button onClick={() => setStep('login')} className="text-white/70 hover:text-purple-300 transition-colors duration-300 ml-1 border-b border-transparent hover:border-purple-400/40 pb-0.5">
              Log in here
            </button>
          </p>
        )}

        {/* Mobile stats */}
        <div className="w-full max-w-[440px] mt-6 flex gap-2 relative z-10 lg:hidden">
          {[
            { val: liveUsers.toLocaleString(), label: 'Online', green: true },
            { val: '50K+', label: 'Streaks', green: false },
            { val: '10,482', label: 'Arenas', green: false },
          ].map((s, i) => (
            <div
              key={i}
              className="flex-1 rounded-xl p-3 flex flex-col items-center text-center"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(12px)' }}
            >
              <div className="flex items-center gap-1">
                {s.green && <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e] animate-pulse" />}
                <h3 className="text-sm font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.val}</h3>
              </div>
              <p className="text-[7px] font-semibold uppercase tracking-wider" style={{ color: s.green ? '#22c55e' : '#6b7280' }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Legal */}
        <p className="mt-6 mb-4 text-[9px] text-gray-600/60 font-medium relative z-10 text-center">
          By continuing, you agree to our{' '}
          <a href="#" className="hover:text-white/70 transition-colors duration-300 underline decoration-gray-700 hover:decoration-white/40">Terms of Service</a>
          {' '}and{' '}
          <a href="#" className="hover:text-white/70 transition-colors duration-300 underline decoration-gray-700 hover:decoration-white/40">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
};