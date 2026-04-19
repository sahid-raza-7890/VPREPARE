import { useEffect, useMemo, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { useUserStore } from '../../store/userStore';
import { DeepAurora } from '../../components/ui/DeepAurora';
import { ArrowLeft, Mail, Lock, User, Zap, Github, BookOpen, Star } from 'lucide-react';
import fullLogo from '../../assets/vprepare-full.jpg';

type AuthMode = 'signup' | 'verify-otp' | 'signin';

type AuthViewProps = {
  onSuccess: () => void;
  onBack?: () => void;
};

type SignUpForm = { name: string; email: string; password: string };
type SignInForm = { email: string; password: string };

const PENDING_SIGNUP_EMAIL_KEY = 'vp_pending_signup_email';

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

export default function AuthView({ onSuccess, onBack }: AuthViewProps) {
  const store = useUserStore();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [signUpForm, setSignUpForm] = useState<SignUpForm>({ name: '', email: '', password: '' });
  const [signInForm, setSignInForm] = useState<SignInForm>({ email: '', password: '' });
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const joinedOtp = useMemo(() => otpDigits.join(''), [otpDigits]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const resetMessages = () => { setBannerError(''); setBannerSuccess(''); };
  const validateEmail = (email: string) => /\S+@\S+\.\S+/.test(email);

  const handleSignUpChange = (field: keyof SignUpForm) => (e: ChangeEvent<HTMLInputElement>) => setSignUpForm(prev => ({ ...prev, [field]: e.target.value }));
  const handleSignInChange = (field: keyof SignInForm) => (e: ChangeEvent<HTMLInputElement>) => setSignInForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    setOtpDigits(prev => { const next = [...prev]; next[index] = clean; return next; });
    if (clean && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
  };
  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) document.getElementById(`otp-${index - 1}`)?.focus();
  };

  const handleGoogleSignIn = async () => { resetMessages(); const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }); if (error) setBannerError(error.message); };
  const handleGithubSignIn = async () => { resetMessages(); const { error } = await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: window.location.origin } }); if (error) setBannerError(error.message); };

  const handleSignUp = async () => {
    resetMessages();
    if (!signUpForm.name.trim()) { setBannerError('Please enter your name.'); return; }
    if (!validateEmail(signUpForm.email.trim())) { setBannerError('Please enter a valid email.'); return; }
    if (signUpForm.password.length < 6) { setBannerError('Password must be at least 6 characters.'); return; }
    setIsSubmitting(true);
    const { error } = await supabase.auth.signUp({ email: signUpForm.email.trim(), password: signUpForm.password, options: { data: { name: signUpForm.name.trim() } } });
    setIsSubmitting(false);
    if (error) { setBannerError(error.message); return; }
    localStorage.setItem(PENDING_SIGNUP_EMAIL_KEY, signUpForm.email.trim());
    setOtpDigits(Array(6).fill(''));
    setResendCooldown(60);
    setMode('verify-otp');
    setBannerSuccess('Check your email for the 6-digit code.');
  };

  const handleVerifyOtp = async () => {
    resetMessages();
    if (joinedOtp.length !== 6) { setBannerError('Enter the 6-digit code.'); return; }
    setIsVerifying(true);
    const { error } = await supabase.auth.verifyOtp({ email: signUpForm.email.trim(), token: joinedOtp, type: 'signup' });
    setIsVerifying(false);
    if (error) { setBannerError(error.message); return; }
    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    onSuccess();
  };

  const handleSignIn = async () => {
    resetMessages();
    if (!validateEmail(signInForm.email.trim())) { setBannerError('Please enter a valid email.'); return; }
    if (!signInForm.password) { setBannerError('Please enter your password.'); return; }
    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: signInForm.email.trim(), password: signInForm.password });
    setIsSubmitting(false);
    if (error) { setBannerError(error.message); return; }
    onSuccess();
  };

  const handleDevLogin = () => {
    store.setIsAuthenticated(true);
    store.setCurrentPoints(2500);
    store.setStreakDays(42);
    store.setStreakFreezes(3);
    store.updateLaiScores(() => ({ engagement: 92, quiz: 88, consistency: 100, retention: 85 }));
    store.setIsAdmin(true);
    localStorage.setItem('vp_test_mode_auth', 'true');
    onSuccess();
  };

  const handleResendOtp = async () => {
    resetMessages();
    const { error } = await supabase.auth.resend({ type: 'signup', email: signUpForm.email.trim() });
    if (error) { setBannerError(error.message); return; }
    setResendCooldown(60);
    setBannerSuccess('New code sent to your email.');
  };

  const SocialButtons = () => (
    <div className="space-y-3">
      <button onClick={handleGoogleSignIn} className="w-full h-12 sm:h-14 bg-white/[0.06] border border-white/10 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-3 hover:bg-white/10 hover:border-white/20 transition-all min-h-[44px] active:scale-[0.98]">
        <GoogleIcon /> Continue with Google
      </button>
      <button onClick={handleGithubSignIn} className="w-full h-12 sm:h-14 bg-white/[0.06] border border-white/10 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-3 hover:bg-white/10 hover:border-white/20 transition-all min-h-[44px] active:scale-[0.98]">
        <Github className="w-5 h-5" /> Continue with GitHub
      </button>
    </div>
  );

  const Divider = () => (
    <div className="flex items-center gap-4 my-6 sm:my-8">
      <div className="flex-1 h-px bg-white/10" />
      <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">or use email</span>
      <div className="flex-1 h-px bg-white/10" />
    </div>
  );

  const InputField = ({ icon: Icon, label, ...props }: any) => (
    <div className="group">
      <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1 transition-colors group-focus-within:text-brand">{label}</label>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input {...props} className="w-full h-12 sm:h-14 bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 text-sm font-bold text-white placeholder:text-gray-600 focus:outline-none focus:border-brand/50 focus:bg-white/[0.08] transition-all min-h-[44px]" style={{ fontSize: '16px' }} />
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#050505] text-white flex overflow-hidden">
      <DeepAurora />

      {/* Left Panel — Desktop branding */}
      <div className="hidden lg:flex flex-1 flex-col p-12 relative z-10 border-r border-white/5">
        <div className="flex items-center mb-12">
          <img src={fullLogo} alt="VPREPARE" className="h-10 w-auto object-contain" />
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md">
            <h1 className="text-4xl xl:text-5xl font-black font-jakarta leading-tight mb-6">
              Your study companion <br />
              <span className="text-brand">for every exam.</span>
            </h1>
            <p className="text-gray-400 text-lg mb-10 leading-relaxed">
              Chapter-wise notes, quizzes, smart revision, and daily practice — all matched to your syllabus.
            </p>

            {/* Feature highlights */}
            <div className="space-y-4">
              {[
                { icon: BookOpen, text: 'School, Intermediate & College syllabus covered' },
                { icon: Star, text: 'Smart quizzes that test real understanding' },
                { icon: '🧠', text: 'Spaced repetition so you never forget' },
              ].map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                    {typeof item.icon === 'string' ? <span className="text-lg">{item.icon}</span> : <item.icon className="w-4 h-4 text-brand" />}
                  </div>
                  <p className="text-sm text-gray-300 font-medium">{item.text}</p>
                </motion.div>
              ))}
            </div>

            {/* Student count */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['👩‍🎓', '👨‍💻', '👩‍🔬', '👨‍🎓'].map((emoji, i) => (
                  <div key={i} className="w-8 h-8 rounded-full bg-white/10 border-2 border-[#050505] flex items-center justify-center text-sm">{emoji}</div>
                ))}
              </div>
              <p className="text-xs text-gray-500 font-bold">
                <span className="text-white font-black">12,000+</span> students already learning
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="flex-1 lg:max-w-2xl w-full flex flex-col p-6 sm:p-8 lg:p-16 relative z-10 justify-center">
        <div className="max-w-md w-full mx-auto">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center mb-8">
            <img src={fullLogo} alt="VPREPARE" className="h-9 w-auto object-contain" />
          </div>

          {onBack && (
            <button onClick={onBack} className="mb-6 flex items-center gap-2 text-gray-500 hover:text-white transition-colors group min-h-[44px]">
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span className="text-sm font-bold">Back</span>
            </button>
          )}

          <AnimatePresence mode="wait">
            {/* SIGN IN */}
            {mode === 'signin' && (
              <motion.div key="signin" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl sm:text-3xl font-black font-jakarta mb-1">Welcome back 👋</h2>
                <p className="text-gray-500 mb-6 sm:mb-8 text-sm">Sign in to continue where you left off.</p>

                <SocialButtons />
                <Divider />

                <div className="space-y-4">
                  <InputField icon={Mail} label="Email" type="email" placeholder="your@email.com" value={signInForm.email} onChange={handleSignInChange('email')} />
                  <InputField icon={Lock} label="Password" type="password" placeholder="••••••••" value={signInForm.password} onChange={handleSignInChange('password')} />

                  {bannerError && <p className="text-red-400 text-xs font-bold px-1">{bannerError}</p>}

                  <button onClick={handleSignIn} disabled={isSubmitting} className="w-full h-12 sm:h-14 bg-brand rounded-2xl font-black text-white hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_8px_24px_rgba(var(--brand-rgb),0.3)] disabled:opacity-50 min-h-[44px]">
                    {isSubmitting ? 'Signing in...' : 'Sign In'}
                  </button>

                  <p className="text-center text-gray-500 text-xs sm:text-sm font-bold mt-4">
                    New here? <button onClick={() => { resetMessages(); setMode('signup'); }} className="text-brand hover:underline">Create account</button>
                  </p>

                  {import.meta.env.VITE_ENABLE_TEST_MODE === 'true' && (
                    <div className="mt-6 pt-6 border-t border-white/5">
                      <button onClick={handleDevLogin} className="w-full h-12 bg-white/5 border border-brand/30 text-brand rounded-2xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-brand/10 transition-colors min-h-[44px]">
                        <Zap className="w-4 h-4" /> Dev Bypass (Test Mode)
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* SIGN UP */}
            {mode === 'signup' && (
              <motion.div key="signup" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl sm:text-3xl font-black font-jakarta mb-1">Create your account ✨</h2>
                <p className="text-gray-500 mb-6 sm:mb-8 text-sm">It only takes a minute to get started.</p>

                <SocialButtons />
                <Divider />

                <div className="space-y-4">
                  <InputField icon={User} label="Full Name" type="text" placeholder="Your name" value={signUpForm.name} onChange={handleSignUpChange('name')} />
                  <InputField icon={Mail} label="Email" type="email" placeholder="your@email.com" value={signUpForm.email} onChange={handleSignUpChange('email')} />
                  <InputField icon={Lock} label="Password" type="password" placeholder="At least 6 characters" value={signUpForm.password} onChange={handleSignUpChange('password')} />

                  {bannerError && <p className="text-red-400 text-xs font-bold px-1">{bannerError}</p>}
                  {bannerSuccess && <p className="text-emerald-400 text-xs font-bold px-1">{bannerSuccess}</p>}

                  <button onClick={handleSignUp} disabled={isSubmitting} className="w-full h-12 sm:h-14 bg-brand rounded-2xl font-black text-white hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_8px_24px_rgba(var(--brand-rgb),0.3)] disabled:opacity-50 min-h-[44px]">
                    {isSubmitting ? 'Creating...' : 'Create Account'}
                  </button>

                  <p className="text-center text-gray-500 text-xs sm:text-sm font-bold mt-4">
                    Already have an account? <button onClick={() => { resetMessages(); setMode('signin'); }} className="text-brand hover:underline">Sign in</button>
                  </p>
                </div>
              </motion.div>
            )}

            {/* OTP VERIFY */}
            {mode === 'verify-otp' && (
              <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl sm:text-3xl font-black font-jakarta mb-1">Check your email 📧</h2>
                <p className="text-gray-500 mb-6 sm:mb-8 text-sm">We sent a code to <span className="text-white font-bold">{signUpForm.email}</span></p>

                <div className="grid grid-cols-6 gap-2 sm:gap-3 mb-6">
                  {otpDigits.map((digit, index) => (
                    <input key={index} id={`otp-${index}`} type="text"
                      className="w-full h-14 sm:h-16 bg-white/5 border border-white/10 rounded-xl text-center text-xl font-black focus:outline-none focus:border-brand transition-all min-h-[44px]"
                      style={{ fontSize: '20px' }} value={digit} onChange={(e) => handleOtpChange(index, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(index, e)} maxLength={1} />
                  ))}
                </div>

                {bannerError && <p className="text-red-400 text-xs font-bold mb-4">{bannerError}</p>}

                <button onClick={handleVerifyOtp} disabled={isVerifying} className="w-full h-12 sm:h-14 bg-brand rounded-2xl font-black text-white hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_8px_24px_rgba(var(--brand-rgb),0.3)] mb-4 min-h-[44px]">
                  {isVerifying ? 'Verifying...' : 'Verify Code'}
                </button>

                <div className="flex flex-col gap-3 items-center">
                  <button onClick={handleResendOtp} disabled={resendCooldown > 0} className="text-gray-500 text-xs font-bold hover:text-white disabled:opacity-50 min-h-[44px]">
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                  </button>
                  <button onClick={() => setMode('signup')} className="text-gray-500 text-xs font-bold hover:text-white min-h-[44px]">Change email</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}