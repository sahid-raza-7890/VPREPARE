import React, { useState, useEffect, KeyboardEvent } from 'react';

// 🌈 Multichrome 3-Word Motives
const QUOTES = [
  [
    { text: "LEARN", color: "from-blue-400 to-cyan-300" },
    { text: "PROVE", color: "from-purple-400 to-pink-400" },
    { text: "EARN", color: "from-green-400 to-emerald-400" }
  ],
  [
    { text: "FOCUS", color: "from-orange-400 to-red-400" },
    { text: "MASTER", color: "from-indigo-400 to-purple-400" },
    { text: "REWARD", color: "from-yellow-400 to-amber-300" }
  ],
  [
    { text: "STUDY", color: "from-teal-400 to-emerald-300" },
    { text: "VERIFY", color: "from-blue-400 to-indigo-400" },
    { text: "CONQUER", color: "from-rose-400 to-red-500" }
  ]
];

const DEMO_OTP = "123456";

interface AuthViewProps {
  onLogin: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onLogin }) => {
  const [step, setStep] = useState<'login' | 'otp' | 'signup'>('login');
  
  const [name, setName] = useState(''); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null); 
  
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [liveUsers, setLiveUsers] = useState(1201); 

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % QUOTES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const userInterval = setInterval(() => {
      const change = Math.floor(Math.random() * 5) - 2; 
      setLiveUsers((prev) => prev + change);
    }, 3500);
    return () => clearInterval(userInterval);
  }, []);

  // ⚡ FORM HANDLERS
  const handleLoginSubmit = () => {
    if (email && password) {
      setError('');
      setStep('otp');
    } else {
      setError('Please enter your email and password.');
    }
  };

  const handleSignupSubmit = () => {
    if (name && email && password) {
      setError('');
      setStep('otp'); 
    } else {
      setError('Please fill in all details to register.');
    }
  };

  const handleOAuthLogin = (provider: 'google' | 'github') => {
    setOauthLoading(provider);
    setError('');
    setTimeout(() => {
      setOauthLoading(null);
      setEmail(`student@${provider}.com`);
      setStep('otp');
    }, 1500);
  };

  const handleLoginKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleLoginSubmit();
  };

  const handleSignupKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSignupSubmit();
  };

  // ⚡ OTP LOGIC
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpValues];
    newOtp[index] = value;
    setOtpValues(newOtp);
    if (value && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
    if (e.key === 'Enter') handleOtpSubmit();
  };

  const handleOtpSubmit = () => {
    const otpCode = otpValues.join('');
    if (otpCode === DEMO_OTP) {
      setError('');
      onLogin(); 
    } else {
      setError('Invalid code. Use 123456.');
    }
  };

  return (
    <div className="relative min-h-[100dvh] z-10 flex flex-col lg:flex-row w-full overflow-hidden bg-[rgb(var(--bg-main))]">
      
      {/* ✨ ELITE ANIMATED BACKGROUND STYLES */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,700;0,800;1,800&display=swap');
          @keyframes auroraShift {
            0%, 100% { transform: translate(0%, 0%) rotate(0deg) scale(1); }
            25% { transform: translate(10%, -15%) rotate(45deg) scale(1.1); }
            50% { transform: translate(-5%, 10%) rotate(90deg) scale(0.95); }
            75% { transform: translate(-10%, -5%) rotate(135deg) scale(1.05); }
          }
          @keyframes auroraShift2 {
            0%, 100% { transform: translate(0%, 0%) rotate(0deg) scale(1); }
            25% { transform: translate(-15%, 10%) rotate(-30deg) scale(1.15); }
            50% { transform: translate(10%, -10%) rotate(-60deg) scale(0.9); }
            75% { transform: translate(5%, 15%) rotate(-90deg) scale(1.1); }
          }
          @keyframes gridPulse {
            0%, 100% { opacity: 0.03; }
            50% { opacity: 0.06; }
          }
          @keyframes quoteSlideUp {
            0% { opacity: 0; transform: translateY(15px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes slideUpFade {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes floatParticle {
            0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { transform: translateY(-100vh) translateX(20px); opacity: 0; }
          }
          @keyframes cardReveal {
            from { opacity: 0; transform: translateY(30px) scale(0.97); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes pulseRing {
            0% { transform: scale(0.95); opacity: 0.7; }
            70% { transform: scale(1.1); opacity: 0; }
            100% { transform: scale(1.1); opacity: 0; }
          }
          @keyframes orbitFloat {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            25% { transform: translateY(-12px) rotate(2deg); }
            75% { transform: translateY(8px) rotate(-2deg); }
          }
          .quote-animated {
            opacity: 0;
            animation: quoteSlideUp 0.5s ease-out forwards;
          }
          .elite-input {
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .elite-input:focus {
            border-color: rgb(var(--brand-rgb)) !important;
            box-shadow: 0 0 0 3px rgba(var(--brand-rgb), 0.1), 0 0 30px rgba(var(--brand-rgb), 0.08), inset 0 1px 2px rgba(0,0,0,0.3) !important;
            background: rgba(0,0,0,0.6) !important;
          }
          .elite-card {
            animation: cardReveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            backdrop-filter: blur(40px) saturate(180%);
          }
          .aurora-orb {
            will-change: transform;
            filter: blur(80px);
          }
        `}
      </style>

      {/* ═══════════════════════════════════════════════════
          LEFT SIDE — THE ART / 3D ILLUSTRATION PANEL
          ═══════════════════════════════════════════════════ */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden">
        {/* Radial gradient background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(var(--brand-rgb),0.15),_rgb(var(--bg-main))_70%)]" />
        
        {/* Grid pattern */}
        <div 
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
            animation: 'gridPulse 8s ease-in-out infinite'
          }}
        />
        
        {/* Aurora orbs */}
        <div 
          className="aurora-orb absolute -top-[20%] -left-[10%] w-[60vw] h-[60vw] rounded-full opacity-[0.12]"
          style={{
            background: 'radial-gradient(circle, rgba(var(--brand-rgb), 0.6), rgba(var(--brand-rgb), 0.1), transparent 70%)',
            animation: 'auroraShift 20s ease-in-out infinite'
          }}
        />
        <div 
          className="aurora-orb absolute -bottom-[20%] -right-[10%] w-[50vw] h-[50vw] rounded-full opacity-[0.08]"
          style={{
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.5), rgba(139, 92, 246, 0.2), transparent 70%)',
            animation: 'auroraShift2 25s ease-in-out infinite'
          }}
        />

        {/* Floating particles */}
        {[...Array(5)].map((_, i) => (
          <div 
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${2 + Math.random() * 3}px`,
              height: `${2 + Math.random() * 3}px`,
              left: `${10 + Math.random() * 80}%`,
              bottom: '-5%',
              background: `rgba(var(--brand-rgb), ${0.3 + Math.random() * 0.4})`,
              animation: `floatParticle ${12 + Math.random() * 8}s linear infinite`,
              animationDelay: `${Math.random() * 10}s`
            }}
          />
        ))}

        {/* Vignette overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgb(var(--bg-main))_85%)]" />

        {/* Center content: Brand + 3D Illustration placeholder */}
        <div className="relative z-10 flex flex-col items-center text-center px-12 max-w-lg" style={{ animation: 'orbitFloat 8s ease-in-out infinite' }}>
          {/* Logo */}
          <div className="relative mb-8">
            <h1 className="text-6xl xl:text-7xl font-black tracking-[-0.04em] uppercase italic drop-shadow-2xl cursor-default select-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              <span className="text-brand drop-shadow-[0_0_30px_rgba(var(--brand-rgb),0.5)]">V</span>
              <span className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.1)]">PREPARE</span>
            </h1>
          </div>
          
          {/* 3D Illustration placeholder */}
          <div className="w-72 h-72 xl:w-80 xl:h-80 relative mb-8">
            <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-brand/10 via-transparent to-blue-500/10 border border-white/[0.06] backdrop-blur-sm flex items-center justify-center overflow-hidden">
              {/* Decorative elements simulating 3D scene */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,_rgba(var(--brand-rgb),0.12),_transparent_60%)]" />
              <div className="absolute w-24 h-24 bg-brand/20 rounded-full blur-2xl top-1/4 left-1/3" />
              <div className="absolute w-16 h-16 bg-blue-500/15 rounded-full blur-xl bottom-1/4 right-1/4" />
              <div className="flex flex-col items-center gap-3 relative z-10">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand to-violet-600 flex items-center justify-center shadow-[0_0_40px_rgba(var(--brand-rgb),0.4)]">
                  <span className="text-white font-black italic text-3xl drop-shadow-md" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>VP</span>
                </div>
                <p className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em]">3D Illustration Ready</p>
              </div>
            </div>
          </div>

          {/* Quote Rotation */}
          <div className="h-6 flex items-center justify-center gap-4 overflow-hidden mb-4">
            {QUOTES[quoteIndex].map((word, i) => (
              <span 
                key={`${quoteIndex}-${i}`} 
                className={`text-[11px] font-black uppercase tracking-[0.35em] text-transparent bg-clip-text bg-gradient-to-r ${word.color} quote-animated`} 
                style={{ animationDelay: `${i * 180}ms` }}
              >
                {word.text}.
              </span>
            ))}
          </div>

          <p className="text-[12px] font-medium text-gray-400/80 max-w-[360px] leading-relaxed tracking-wide">
            The world's first proof-of-learning platform. Turn your daily study hours into real-world rewards.
          </p>

          {/* Stats row */}
          <div className="flex items-center gap-6 mt-8">
            <div className="text-center">
              <p className="text-xl font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>10,482</p>
              <p className="text-[8px] font-semibold text-gray-500 uppercase tracking-widest">Students</p>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
                <p className="text-xl font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{liveUsers.toLocaleString()}</p>
              </div>
              <p className="text-[8px] font-semibold text-[#22c55e] uppercase tracking-widest">Online Now</p>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-center">
              <p className="text-xl font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>50K+</p>
              <p className="text-[8px] font-semibold text-gray-500 uppercase tracking-widest">Streaks</p>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          RIGHT SIDE — THE FORM
          ═══════════════════════════════════════════════════ */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center px-4 sm:px-8 py-10 lg:py-0 relative min-h-[100dvh] lg:min-h-0">
        
        {/* Mobile-only background effects */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none lg:hidden" aria-hidden="true">
          <div 
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
              backgroundSize: '60px 60px',
            }}
          />
          <div 
            className="aurora-orb absolute -top-[30%] -left-[20%] w-[70vw] h-[70vw] rounded-full opacity-[0.12]"
            style={{
              background: 'radial-gradient(circle, rgba(var(--brand-rgb), 0.6), rgba(var(--brand-rgb), 0.1), transparent 70%)',
              animation: 'auroraShift 20s ease-in-out infinite'
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_30%,_rgb(var(--bg-main))_80%)]" />
        </div>

        {/* Mobile-only brand header */}
        <div className="flex flex-col items-center mb-6 text-center lg:hidden relative z-10">
          <h1 className="text-4xl sm:text-5xl font-black tracking-[-0.04em] uppercase italic drop-shadow-2xl mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            <span className="text-brand drop-shadow-[0_0_30px_rgba(var(--brand-rgb),0.5)]">V</span>
            <span className="text-white">PREPARE</span>
          </h1>
          <div className="h-5 flex items-center justify-center gap-2 overflow-hidden mb-2">
            {QUOTES[quoteIndex].map((word, i) => (
              <span 
                key={`m-${quoteIndex}-${i}`} 
                className={`text-[9px] font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r ${word.color} quote-animated`} 
                style={{ animationDelay: `${i * 180}ms` }}
              >
                {word.text}.
              </span>
            ))}
          </div>
          <p className="text-[11px] font-medium text-gray-400/90 max-w-[320px] leading-relaxed">
            Turn your daily study hours into real-world rewards.
          </p>
        </div>

        {/* 🪟 PREMIUM GLASS CARD */}
        <div className="elite-card relative rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-10 w-full max-w-[440px] overflow-hidden group border border-white/[0.08] bg-white/[0.02] shadow-[0_30px_80px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.05)] relative z-10"
          style={{ background: 'linear-gradient(135deg, rgba(var(--bg-card), 0.95), rgba(var(--bg-card), 0.8))' }}
        >
          {/* Top glowing border accent */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] transition-all duration-700" 
            style={{ background: 'linear-gradient(90deg, transparent, rgba(var(--brand-rgb), 0.5), transparent)' }} 
          />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] opacity-0 group-hover:opacity-100 transition-all duration-700 blur-sm" 
            style={{ background: 'linear-gradient(90deg, transparent, rgba(var(--brand-rgb), 0.8), transparent)' }} 
          />
          {/* Glass highlight */}
          <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none rounded-t-[2.5rem]" />

          {error && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[90%] bg-red-500/10 border border-red-500/40 text-red-400 text-[10px] font-bold px-4 py-2 rounded-full text-center uppercase tracking-widest z-50 backdrop-blur-sm" style={{ animation: 'slideUpFade 0.3s ease-out' }}>
              {error}
            </div>
          )}


          {/* STATE 1: LOGIN FORM */}
          {step === 'login' && (
            <div className="flex flex-col h-full relative z-10" style={{ animation: 'slideUpFade 0.4s ease-out' }}>
              <div className="text-center mb-6 md:mb-8 mt-1">
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Welcome Back! 👋</h2>
                <p className="text-gray-400/80 text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.2em]">Keep your study streak alive</p>
              </div>

              <div className="space-y-4 md:space-y-5">
                <div className="relative group/input">
                  <label className="text-[9px] md:text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 block group-focus-within/input:text-brand transition-colors duration-300">Your Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-4 flex items-center pointer-events-none">
                      <svg className="w-4 h-4 md:w-[18px] md:h-[18px] text-white/15 group-focus-within/input:text-brand transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg>
                    </div>
                    <input type="email" placeholder="name@email.com" className="elite-input w-full bg-black/40 border border-white/[0.08] rounded-xl md:rounded-2xl pl-10 md:pl-12 pr-4 py-3.5 md:py-4 text-white text-xs md:text-sm font-semibold placeholder:text-white/20 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={handleLoginKeyDown} />
                  </div>
                </div>

                <div className="relative group/input">
                  <label className="text-[9px] md:text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 block group-focus-within/input:text-brand transition-colors duration-300">Secure Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-4 flex items-center pointer-events-none">
                      <svg className="w-4 h-4 md:w-[18px] md:h-[18px] text-white/15 group-focus-within/input:text-brand transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    </div>
                    <input type={showPassword ? "text" : "password"} placeholder="••••••••" className={`elite-input w-full bg-black/40 border border-white/[0.08] rounded-xl md:rounded-2xl pl-10 md:pl-12 pr-12 py-3.5 md:py-4 text-white font-black placeholder:text-white/20 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all ${showPassword ? 'tracking-normal text-sm' : 'tracking-[0.2em] md:tracking-[0.3em] text-base md:text-lg'}`} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={handleLoginKeyDown} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/25 hover:text-white/70 transition-colors duration-300">
                      {showPassword ? <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg> : <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between px-1">
                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <div className="relative flex items-center justify-center w-[18px] h-[18px] rounded-md border border-white/15 bg-white/[0.03] group-hover:border-brand/50 transition-all duration-300">
                      <input type="checkbox" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} className="peer sr-only" />
                      <svg className="w-3 h-3 text-brand opacity-0 peer-checked:opacity-100 transition-opacity duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <span className="text-[10px] font-semibold text-gray-500 group-hover:text-white/70 transition-colors duration-300">Remember me</span>
                  </label>
                  <button className="text-[10px] font-semibold text-brand/70 hover:text-brand transition-colors duration-300">Forgot Password?</button>
                </div>

                {/* ELITE CTA BUTTON */}
                <button onClick={handleLoginSubmit} className="w-full py-3.5 md:py-4 mt-2 min-h-[44px] rounded-xl md:rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-[0.2em] transition-all duration-500 active:scale-[0.97] relative overflow-hidden group/btn bg-white text-black hover:shadow-[0_0_40px_rgba(var(--brand-rgb),0.4)]">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-brand/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700" />
                  <span className="relative z-10 flex items-center justify-center gap-2.5 group-hover/btn:text-brand transition-colors duration-300">
                    Start Learning 
                    <svg className="w-3.5 h-3.5 md:w-4 md:h-4 group-hover/btn:translate-x-0.5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </span>
                </button>

                <div className="flex items-center gap-3 py-1">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-white/10"></div>
                  <span className="text-[8px] md:text-[9px] font-bold text-gray-600 uppercase tracking-[0.25em]">Or continue with</span>
                  <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-white/10"></div>
                </div>

                <div className="flex justify-between gap-3 md:gap-4">
                  <button onClick={() => handleOAuthLogin('google')} disabled={!!oauthLoading} className="flex-1 flex items-center justify-center gap-2 py-3 md:py-3.5 min-h-[44px] rounded-xl md:rounded-2xl bg-black/40 border border-white/[0.06] text-[10px] md:text-[11px] font-semibold text-white/50 hover:bg-white/[0.08] hover:text-white/90 hover:border-white/15 transition-all duration-300 group/soc disabled:opacity-40">
                    {oauthLoading === 'google' ? (
                      <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
                    ) : (
                      <><svg className="w-3.5 h-3.5 md:w-4 md:h-4 text-white/30 group-hover/soc:text-white transition-colors duration-300" viewBox="0 0 24 24" fill="currentColor"><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/></svg> Google</>
                    )}
                  </button>
                  <button onClick={() => handleOAuthLogin('github')} disabled={!!oauthLoading} className="flex-1 flex items-center justify-center gap-2 py-3 md:py-3.5 min-h-[44px] rounded-xl md:rounded-2xl bg-black/40 border border-white/[0.06] text-[10px] md:text-[11px] font-semibold text-white/50 hover:bg-white/[0.08] hover:text-white/90 hover:border-white/15 transition-all duration-300 group/soc disabled:opacity-40">
                    {oauthLoading === 'github' ? (
                      <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
                    ) : (
                      <><svg className="w-3.5 h-3.5 md:w-4 md:h-4 text-white/30 group-hover/soc:text-white transition-colors duration-300" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg> GitHub</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: SIGN UP FORM */}
          {step === 'signup' && (
            <div className="flex flex-col h-full relative z-10" style={{ animation: 'slideUpFade 0.4s ease-out' }}>
              <button onClick={() => setStep('login')} className="absolute top-0 left-0 text-gray-600 hover:text-white transition-colors duration-300 min-h-[44px] min-w-[44px] flex items-center justify-center">
                 <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              </button>

              <div className="text-center mb-6 md:mb-8 mt-2">
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Create Account 🚀</h2>
                <p className="text-gray-400/80 text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.2em]">Join the knowledge elite</p>
              </div>

              <div className="space-y-4 md:space-y-5">
                <div className="relative group/input">
                  <label className="text-[9px] md:text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 block group-focus-within/input:text-brand transition-colors duration-300">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-4 flex items-center pointer-events-none">
                      <svg className="w-4 h-4 md:w-[18px] md:h-[18px] text-white/15 group-focus-within/input:text-brand transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    <input type="text" placeholder="John Doe" className="elite-input w-full bg-black/40 border border-white/[0.08] rounded-xl md:rounded-2xl pl-10 md:pl-12 pr-4 py-3.5 md:py-4 text-white text-xs md:text-sm font-semibold placeholder:text-white/20 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={handleSignupKeyDown} />
                  </div>
                </div>

                <div className="relative group/input">
                  <label className="text-[9px] md:text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 block group-focus-within/input:text-brand transition-colors duration-300">Your Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-4 flex items-center pointer-events-none">
                      <svg className="w-4 h-4 md:w-[18px] md:h-[18px] text-white/15 group-focus-within/input:text-brand transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg>
                    </div>
                    <input type="email" placeholder="name@email.com" className="elite-input w-full bg-black/40 border border-white/[0.08] rounded-xl md:rounded-2xl pl-10 md:pl-12 pr-4 py-3.5 md:py-4 text-white text-xs md:text-sm font-semibold placeholder:text-white/20 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={handleSignupKeyDown} />
                  </div>
                </div>

                <div className="relative group/input">
                  <label className="text-[9px] md:text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-1 mb-2 block group-focus-within/input:text-brand transition-colors duration-300">Secure Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 md:pl-4 flex items-center pointer-events-none">
                      <svg className="w-4 h-4 md:w-[18px] md:h-[18px] text-white/15 group-focus-within/input:text-brand transition-colors duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    </div>
                    <input type={showPassword ? "text" : "password"} placeholder="••••••••" className={`elite-input w-full bg-black/40 border border-white/[0.08] rounded-xl md:rounded-2xl pl-10 md:pl-12 pr-12 py-3.5 md:py-4 text-white font-black placeholder:text-white/20 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-all ${showPassword ? 'tracking-normal text-sm' : 'tracking-[0.2em] md:tracking-[0.3em] text-base md:text-lg'}`} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={handleSignupKeyDown} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/25 hover:text-white/70 transition-colors duration-300">
                      {showPassword ? <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg> : <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
                    </button>
                  </div>
                </div>

                <button onClick={handleSignupSubmit} className="w-full py-3.5 md:py-4 mt-2 min-h-[44px] bg-gradient-to-r from-brand to-indigo-500 text-white font-black text-[10px] md:text-xs uppercase tracking-[0.2em] rounded-xl md:rounded-2xl shadow-[0_10px_40px_rgba(var(--brand-rgb),0.25)] hover:shadow-[0_15px_50px_rgba(var(--brand-rgb),0.4)] hover:scale-[1.02] transition-all duration-500 active:scale-[0.97]">
                  Create Account
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: OTP VERIFICATION */}
          {step === 'otp' && (
            <div className="relative z-10" style={{ animation: 'slideUpFade 0.4s ease-out' }}>
              <button onClick={() => setStep('login')} className="absolute top-0 left-0 text-gray-600 hover:text-white transition-colors duration-300 min-h-[44px] min-w-[44px] flex items-center justify-center">
                 <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              </button>

              <div className="text-center mb-8 md:mb-10 mt-2">
                <div className="w-14 h-14 md:w-16 md:h-16 bg-brand/10 border border-brand/20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-[0_0_40px_rgba(var(--brand-rgb),0.15)]">
                  <svg className="w-7 h-7 md:w-8 md:h-8 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                </div>
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-white mb-1.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Verify Identity</h2>
                <p className="text-gray-400/80 text-[10px] md:text-xs font-medium">Enter secure code sent to <span className="text-white font-bold">{email || 'your email'}</span></p>
                <p className="text-[8px] md:text-[9px] font-black text-brand/80 uppercase tracking-[0.25em] mt-2">Demo Code: 123456</p>
              </div>

              <div className="space-y-6 md:space-y-8">
                <div className="flex justify-between items-center gap-2 sm:gap-2.5">
                  {otpValues.map((value, index) => (
                    <input key={index} id={`otp-${index}`} type="text" maxLength={1} className="elite-input w-11 h-13 md:w-12 md:h-14 bg-black/40 border border-white/[0.08] rounded-xl md:rounded-xl text-center text-white text-lg md:text-xl font-black placeholder:text-white/10 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand" value={value} onChange={(e) => handleOtpChange(index, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(index, e)} autoFocus={index === 0} />
                  ))}
                </div>

                <button onClick={handleOtpSubmit} className="w-full py-3.5 md:py-4 mt-2 min-h-[44px] bg-gradient-to-r from-brand to-violet-600 text-white font-black text-[10px] md:text-xs uppercase tracking-[0.2em] rounded-xl md:rounded-2xl shadow-[0_10px_40px_rgba(var(--brand-rgb),0.25)] hover:shadow-[0_15px_50px_rgba(var(--brand-rgb),0.4)] hover:scale-[1.02] transition-all duration-500 active:scale-[0.97]">
                  Confirm & Access
                </button>
              </div>
            </div>
          )}

        </div>

        {/* BOTTOM LINK TOGGLE */}
        {step === 'login' ? (
          <p className="text-center mt-5 md:mt-6 text-[10px] md:text-xs font-semibold text-gray-500/80 w-full max-w-[440px] relative z-10">
            New student? <button onClick={() => setStep('signup')} className="text-white/80 hover:text-brand transition-colors duration-300 ml-1 border-b border-transparent hover:border-brand/30 pb-0.5">Create an account</button>
          </p>
        ) : step === 'signup' ? (
          <p className="text-center mt-5 md:mt-6 text-[10px] md:text-xs font-semibold text-gray-500/80 w-full max-w-[440px] relative z-10">
            Already have an account? <button onClick={() => setStep('login')} className="text-white/80 hover:text-brand transition-colors duration-300 ml-1 border-b border-transparent hover:border-brand/30 pb-0.5">Log in here</button>
          </p>
        ) : null}

        {/* Mobile-only stats */}
        <div className="w-full max-w-[440px] mt-6 flex flex-row justify-between gap-2 relative z-10 lg:hidden">
          <div className="flex-1 bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 flex flex-col justify-center items-center text-center backdrop-blur-sm">
            <h3 className="text-sm font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>10,482</h3>
            <p className="text-[7px] font-semibold text-gray-500 uppercase tracking-wider">Students</p>
          </div>
          <div className="flex-1 bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 flex flex-col justify-center items-center text-center backdrop-blur-sm">
            <div className="flex items-center justify-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
              <h3 className="text-sm font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{liveUsers.toLocaleString()}</h3>
            </div>
            <p className="text-[7px] font-semibold text-[#22c55e] uppercase tracking-wider">Online</p>
          </div>
          <div className="flex-1 bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 flex flex-col justify-center items-center text-center backdrop-blur-sm">
            <h3 className="text-sm font-black text-white" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>50K+</h3>
            <p className="text-[7px] font-semibold text-gray-500 uppercase tracking-wider">Streaks</p>
          </div>
        </div>

        {/* Legal footer */}
        <p className="text-center mt-6 mb-4 text-[9px] md:text-[10px] text-gray-600/70 font-medium relative z-10">
          By continuing, you agree to our <a href="#" className="hover:text-white/80 transition-colors duration-300 underline decoration-gray-700 hover:decoration-white/40">Terms of Service</a> and <a href="#" className="hover:text-white/80 transition-colors duration-300 underline decoration-gray-700 hover:decoration-white/40">Privacy Policy</a>.
        </p>
      </div>

    </div>
  );
};