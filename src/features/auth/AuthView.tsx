import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Mail, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type AuthMode = 'signup' | 'verify-otp' | 'signin';

interface AuthViewProps {
  onSuccess: () => void;
  onBack: () => void;
}

function isEmailConfirmed(emailConfirmedAt?: string | null) {
  return Boolean(emailConfirmedAt);
}

type SignUpForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  college: string;
  stream: string;
};

type SignInForm = {
  email: string;
  password: string;
};

type SignUpErrors = Partial<Record<keyof SignUpForm, string>>;
type SignInErrors = Partial<Record<keyof SignInForm, string>>;

const STREAM_OPTIONS = [
  'B.Tech',
  'B.Sc',
  'B.Com',
  'B.A',
  'B.Pharmacy',
  'LLB',
  'MBBS',
  'MBA',
  'MCA',
  'BCA',
  'Nursing',
  'Intermediate',
  'School',
] as const;

const initialSignUpForm: SignUpForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  college: '',
  stream: '',
};

const initialSignInForm: SignInForm = {
  email: '',
  password: '',
};

const logo = (
  <span className="font-jakarta text-3xl font-black tracking-tight">
    <span style={{ color: '#3B82F6' }}>V</span>
    <span style={{ color: '#F97316' }}>prepa</span>
    <span style={{ color: '#10B981' }}>R</span>
    <span style={{ color: '#F97316' }}>e</span>
  </span>
);

const isEmailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isPasswordStrong = (password: string) => password.length >= 8 && /\d/.test(password);

function validateSignUp(values: SignUpForm): SignUpErrors {
  const errors: SignUpErrors = {};

  if (values.name.trim().length < 2) errors.name = 'Enter at least 2 characters.';
  if (!isEmailValid(values.email)) errors.email = 'Enter a valid email address.';
  if (!isPasswordStrong(values.password)) errors.password = 'Password must be 8+ chars and include 1 number.';
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match.';
  if (!values.stream) errors.stream = 'Select your stream.';

  return errors;
}

function validateSignIn(values: SignInForm): SignInErrors {
  const errors: SignInErrors = {};
  if (!isEmailValid(values.email)) errors.email = 'Enter a valid email address.';
  if (!values.password) errors.password = 'Enter your password.';
  return errors;
}

function FieldState({ valid }: { valid: boolean }) {
  if (!valid) return null;

  return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
}

function SpinnerLabel({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center justify-center gap-2">
      <RefreshCw className="h-4 w-4 animate-spin" />
      {label}
    </span>
  );
}

export function AuthView({ onSuccess, onBack }: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [signUpForm, setSignUpForm] = useState<SignUpForm>(initialSignUpForm);
  const [signInForm, setSignInForm] = useState<SignInForm>(initialSignInForm);
  const [signUpErrors, setSignUpErrors] = useState<SignUpErrors>({});
  const [signInErrors, setSignInErrors] = useState<SignInErrors>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  const [resendCooldown, setResendCooldown] = useState(60);
  const [otpShake, setOtpShake] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const joinedOtp = otpDigits.join('');

  useEffect(() => {
    if (mode !== 'verify-otp' || resendCooldown <= 0) return;

    const timer = window.setInterval(() => {
      setResendCooldown((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [mode, resendCooldown]);

  useEffect(() => {
    if (mode === 'verify-otp') otpRefs.current[0]?.focus();
  }, [mode]);

  const validFields = useMemo(
    () => ({
      name: signUpForm.name.trim().length >= 2,
      email: isEmailValid(signUpForm.email),
      password: isPasswordStrong(signUpForm.password),
      confirmPassword: signUpForm.confirmPassword.length > 0 && signUpForm.confirmPassword === signUpForm.password,
    }),
    [signUpForm],
  );

  const resetMessages = () => {
    setBannerError('');
    setBannerSuccess('');
  };

  const updateSignUpField = (field: keyof SignUpForm, value: string) => {
    setSignUpForm((current) => ({ ...current, [field]: value }));
    if (Object.keys(signUpErrors).length > 0) {
      setSignUpErrors(validateSignUp({ ...signUpForm, [field]: value }));
    }
    resetMessages();
  };

  const updateSignInField = (field: keyof SignInForm, value: string) => {
    setSignInForm((current) => ({ ...current, [field]: value }));
    if (Object.keys(signInErrors).length > 0) {
      setSignInErrors(validateSignIn({ ...signInForm, [field]: value }));
    }
    resetMessages();
  };

  const handleSignUpBlur = (field: keyof SignUpForm) => {
    setTouchedFields((current) => ({ ...current, [field]: true }));
    setSignUpErrors(validateSignUp(signUpForm));
  };

  const handleSignInBlur = (field: keyof SignInForm) => {
    setTouchedFields((current) => ({ ...current, [field]: true }));
    setSignInErrors(validateSignIn(signInForm));
  };

  const handleSignUp = async () => {
    const errors = validateSignUp(signUpForm);
    setSignUpErrors(errors);
    setTouchedFields({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      stream: true,
    });
    resetMessages();

    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: signUpForm.email.trim(),
      password: signUpForm.password,
      options: {
        data: {
          name: signUpForm.name.trim(),
          college: signUpForm.college.trim(),
          stream: signUpForm.stream,
        },
      },
    });
    setIsSubmitting(false);

    if (error) {
      setBannerError(error.message);
      return;
    }

    if (isEmailConfirmed(data.user?.email_confirmed_at)) {
      onSuccess();
      return;
    }

    setOtpDigits(Array(6).fill(''));
    setResendCooldown(60);
    setMode('verify-otp');
    setBannerSuccess('Account created. Check your email for the 6-digit OTP.');
  };

  const handleVerifyOtp = async () => {
    resetMessages();
    if (joinedOtp.length !== 6) return;

    setIsVerifying(true);
    const { data, error } = await supabase.auth.verifyOtp({
      email: signUpForm.email.trim(),
      token: joinedOtp,
      type: 'signup',
    });
    setIsVerifying(false);

    if (error) {
      setBannerError('Invalid or expired OTP. Try again.');
      setOtpShake(true);
      window.setTimeout(() => setOtpShake(false), 450);
      return;
    }

    if (!isEmailConfirmed(data.user?.email_confirmed_at)) {
      setBannerError('Email verification is not complete yet. Please try again.');
      return;
    }

    onSuccess();
  };

  const handleSignIn = async () => {
    const errors = validateSignIn(signInForm);
    setSignInErrors(errors);
    setTouchedFields({ email: true, password: true });
    resetMessages();

    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: signInForm.email.trim(),
      password: signInForm.password,
    });
    setIsSubmitting(false);

    if (error) {
      setBannerError('Invalid email or password');
      return;
    }

    onSuccess();
  };

  const handleForgotPassword = async () => {
    resetMessages();
    if (!isEmailValid(signInForm.email)) {
      setBannerError('Enter your email first to receive a reset link.');
      setSignInErrors((current) => ({ ...current, email: 'Enter a valid email address.' }));
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(signInForm.email.trim());
    if (error) {
      setBannerError(error.message);
      return;
    }

    setBannerSuccess('Reset link sent to your email.');
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;

    resetMessages();
    setIsResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: signUpForm.email.trim(),
    });
    setIsResending(false);

    if (error) {
      setBannerError(error.message);
      return;
    }

    setResendCooldown(60);
    setBannerSuccess('A fresh OTP is on the way.');
  };

  const handleOtpChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.replace(/\D/g, '').slice(-1);
    if (!value && event.target.value !== '') return;

    setOtpDigits((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });

    if (value && index < otpRefs.current.length - 1) otpRefs.current[index + 1]?.focus();
    resetMessages();
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }

    if (event.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < otpRefs.current.length - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const nextDigits = Array(6)
      .fill('')
      .map((_, index) => pasted[index] ?? '');
    setOtpDigits(nextDigits);

    const nextFocusIndex = Math.min(pasted.length, 5);
    otpRefs.current[nextFocusIndex]?.focus();
    resetMessages();
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    resetMessages();
    setTouchedFields({});
    setSignUpErrors({});
    setSignInErrors({});
  };

  return (
    <div className="min-h-screen bg-[rgb(var(--bg-main))] text-white">
      <style>{`
        @keyframes auth-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>

      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(168,85,247,0.16),transparent_32%),radial-gradient(circle_at_85%_20%,rgba(59,130,246,0.14),transparent_26%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.12),transparent_22%)]" />
        <div className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(to_right,rgba(255,255,255,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:32px_32px]" />

        <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-5 py-8 md:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
          <aside className="hidden h-full min-h-[720px] rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgba(10,10,10,0.96),rgba(18,18,28,0.92))] p-10 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-white/70">
                {logo}
              </div>
              <h2 className="mt-10 max-w-lg font-jakarta text-5xl font-black tracking-tight text-white">
                Build your proof-of-learning identity from day one.
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-gray-400">
                Start with a verified account, unlock payouts, and keep your study streak moving across courses, arena battles,
                revisions, and rewards.
              </p>
            </div>

            <div className="grid gap-4">
              {[
                ['12,450+', 'students'],
                ['₹2.3L', 'earned this month'],
                ['4.8★', 'average rating'],
              ].map(([value, label], index) => (
                <div
                  key={label}
                  className="animate-[slide-up-fade_0.4s_ease-out] rounded-3xl border border-white/10 bg-white/[0.04] p-5"
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <p className="font-jakarta text-3xl font-black text-white">{value}</p>
                  <p className="mt-2 text-sm text-gray-400">{label}</p>
                </div>
              ))}
            </div>
          </aside>

          <section className="mx-auto w-full max-w-md animate-[slide-up-fade_0.4s_ease-out]">
            <div className="rounded-3xl border border-white/10 bg-[rgb(var(--bg-card))] p-8 shadow-2xl md:p-10">
              <button
                type="button"
                onClick={mode === 'verify-otp' ? () => switchMode('signup') : onBack}
                className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                {mode === 'verify-otp' ? 'Change email' : 'Back to landing'}
              </button>

              <div key={mode} className="animate-[slide-up-fade_0.3s_ease-out]">
                {mode !== 'verify-otp' ? (
                  <>
                    <div className="mb-3">{logo}</div>
                    <h1 className="font-jakarta text-4xl font-black tracking-tight text-white">
                      {mode === 'signup' ? 'Create your smarter version' : 'Already smarter?'}
                    </h1>
                    <p className="mt-2 inline-flex items-center gap-2 text-lg font-bold text-[var(--brand)]">
                      <ArrowRight className="h-5 w-5" />
                      {mode === 'signup' ? 'Create Account' : 'Sign In'}
                    </p>
                    <p className="mt-4 text-sm leading-6 text-gray-400">
                      {mode === 'signup'
                        ? 'Join lakhs of students earning while learning'
                        : 'Welcome back. Your streak is waiting!'}
                    </p>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[rgba(var(--brand-rgb),0.15)] text-[var(--brand)]">
                      <Mail className="h-8 w-8" />
                    </div>
                    <h1 className="mt-6 font-jakarta text-4xl font-black tracking-tight text-white">Verify your email</h1>
                    <p className="mt-3 text-sm leading-6 text-gray-400">We sent a 6-digit code to {signUpForm.email}</p>
                  </div>
                )}

                {bannerError ? (
                  <div className="mt-6 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {bannerError}
                  </div>
                ) : null}

                {bannerSuccess ? (
                  <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                    {bannerSuccess}
                  </div>
                ) : null}

                {mode === 'signup' ? (
                  <div className="mt-8 space-y-4">
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Full Name</span>
                      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type="text"
                          value={signUpForm.name}
                          onChange={(event) => updateSignUpField('name', event.target.value)}
                          onBlur={() => handleSignUpBlur('name')}
                          placeholder="Your full name"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                        <FieldState valid={validFields.name} />
                      </div>
                      {touchedFields.name && signUpErrors.name ? (
                        <p className="mt-2 text-xs text-red-400">{signUpErrors.name}</p>
                      ) : null}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Email</span>
                      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type="email"
                          value={signUpForm.email}
                          onChange={(event) => updateSignUpField('email', event.target.value)}
                          onBlur={() => handleSignUpBlur('email')}
                          placeholder="your@email.com"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                        <FieldState valid={validFields.email} />
                      </div>
                      {touchedFields.email && signUpErrors.email ? (
                        <p className="mt-2 text-xs text-red-400">{signUpErrors.email}</p>
                      ) : null}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Password</span>
                      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={signUpForm.password}
                          onChange={(event) => updateSignUpField('password', event.target.value)}
                          onBlur={() => handleSignUpBlur('password')}
                          placeholder="Minimum 8 characters"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                        <FieldState valid={validFields.password} />
                        <button type="button" onClick={() => setShowPassword((current) => !current)} className="text-gray-400 transition hover:text-white">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {touchedFields.password && signUpErrors.password ? (
                        <p className="mt-2 text-xs text-red-400">{signUpErrors.password}</p>
                      ) : null}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Confirm Password</span>
                      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={signUpForm.confirmPassword}
                          onChange={(event) => updateSignUpField('confirmPassword', event.target.value)}
                          onBlur={() => handleSignUpBlur('confirmPassword')}
                          placeholder="Confirm your password"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                        <FieldState valid={validFields.confirmPassword} />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((current) => !current)}
                          className="text-gray-400 transition hover:text-white"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {touchedFields.confirmPassword && signUpErrors.confirmPassword ? (
                        <p className="mt-2 text-xs text-red-400">{signUpErrors.confirmPassword}</p>
                      ) : null}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">College Name</span>
                      <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type="text"
                          value={signUpForm.college}
                          onChange={(event) => updateSignUpField('college', event.target.value)}
                          placeholder="Your college"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                      </div>
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Stream</span>
                      <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <select
                          value={signUpForm.stream}
                          onChange={(event) => updateSignUpField('stream', event.target.value)}
                          onBlur={() => handleSignUpBlur('stream')}
                          className="w-full bg-transparent text-sm text-white outline-none"
                        >
                          <option value="" className="bg-[#111111] text-gray-400">
                            Select your stream
                          </option>
                          {STREAM_OPTIONS.map((stream) => (
                            <option key={stream} value={stream} className="bg-[#111111] text-white">
                              {stream}
                            </option>
                          ))}
                        </select>
                      </div>
                      {touchedFields.stream && signUpErrors.stream ? (
                        <p className="mt-2 text-xs text-red-400">{signUpErrors.stream}</p>
                      ) : null}
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleSignUp()}
                      disabled={isSubmitting}
                      className="w-full rounded-xl bg-[var(--brand)] px-5 py-4 text-sm font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(var(--brand-rgb),0.35)] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSubmitting ? <SpinnerLabel label="Creating account..." /> : <span>Create Account →</span>}
                    </button>

                    <p className="text-center text-sm text-gray-400">
                      Already smarter?{' '}
                      <button type="button" onClick={() => switchMode('signin')} className="font-semibold text-[var(--brand)]">
                        Sign In →
                      </button>
                    </p>
                  </div>
                ) : null}

                {mode === 'verify-otp' ? (
                  <div className="mt-8">
                    <div
                      className="flex justify-between gap-2"
                      style={otpShake ? { animation: 'auth-shake 0.42s ease-in-out' } : undefined}
                    >
                      {otpDigits.map((digit, index) => (
                        <input
                          key={index}
                          ref={(element) => {
                            otpRefs.current[index] = element;
                          }}
                          value={digit}
                          onChange={(event) => handleOtpChange(index, event)}
                          onKeyDown={(event) => handleOtpKeyDown(index, event)}
                          onPaste={handleOtpPaste}
                          inputMode="numeric"
                          maxLength={1}
                          className="h-14 w-12 rounded-xl border border-white/20 bg-white/5 text-center text-xl font-black text-white outline-none transition-all focus:border-[var(--brand)]"
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleVerifyOtp()}
                      disabled={joinedOtp.length !== 6 || isVerifying}
                      className="mt-6 w-full rounded-xl bg-[var(--brand)] px-5 py-4 text-sm font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(var(--brand-rgb),0.35)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isVerifying ? <SpinnerLabel label="Verifying..." /> : <span>Verify & Continue →</span>}
                    </button>

                    <div className="mt-5 text-center text-sm text-gray-400">
                      <p>Didn't receive code?</p>
                      <button
                        type="button"
                        onClick={() => void handleResendOtp()}
                        disabled={resendCooldown > 0 || isResending}
                        className="mt-2 font-semibold text-white/80 transition hover:text-white disabled:cursor-not-allowed disabled:text-gray-500"
                      >
                        {isResending ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s...` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="mt-6 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Change email
                    </button>
                  </div>
                ) : null}

                {mode === 'signin' ? (
                  <div className="mt-8 space-y-4">
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Email</span>
                      <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type="email"
                          value={signInForm.email}
                          onChange={(event) => updateSignInField('email', event.target.value)}
                          onBlur={() => handleSignInBlur('email')}
                          placeholder="your@email.com"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                      </div>
                      {touchedFields.email && signInErrors.email ? (
                        <p className="mt-2 text-xs text-red-400">{signInErrors.email}</p>
                      ) : null}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-white">Password</span>
                      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-[rgba(var(--brand-rgb),0.65)]">
                        <input
                          type={showSignInPassword ? 'text' : 'password'}
                          value={signInForm.password}
                          onChange={(event) => updateSignInField('password', event.target.value)}
                          onBlur={() => handleSignInBlur('password')}
                          placeholder="Enter your password"
                          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                        />
                        <button type="button" onClick={() => setShowSignInPassword((current) => !current)} className="text-gray-400 transition hover:text-white">
                          {showSignInPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {touchedFields.password && signInErrors.password ? (
                        <p className="mt-2 text-xs text-red-400">{signInErrors.password}</p>
                      ) : null}
                    </label>

                    <div className="flex justify-end">
                      <button type="button" onClick={() => void handleForgotPassword()} className="text-sm text-[var(--brand)] transition hover:text-white">
                        Forgot password?
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      disabled={isSubmitting}
                      className="w-full rounded-xl bg-[var(--brand)] px-5 py-4 text-sm font-black text-white transition hover:scale-[1.02] hover:shadow-[0_0_32px_rgba(var(--brand-rgb),0.35)] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSubmitting ? <SpinnerLabel label="Signing in..." /> : <span>Sign In →</span>}
                    </button>

                    <p className="text-center text-sm text-gray-400">
                      New here?{' '}
                      <button type="button" onClick={() => switchMode('signup')} className="font-semibold text-[var(--brand)]">
                        Create Account →
                      </button>
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
