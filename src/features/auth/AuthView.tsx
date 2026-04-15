import { useMemo, useState } from 'react';
import { Mail, ShieldCheck, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface AuthViewProps {
  onLogin: () => void;
}

const QUOTES = [
  'Learn. Prove. Earn.',
  'Turn every study session into verified progress.',
  'OTP login is enabled through Supabase Auth.',
];

export function AuthView({ onLogin }: AuthViewProps) {
  const { signInWithOtp, verifyOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const quote = useMemo(() => QUOTES[Math.floor(Date.now() / 5000) % QUOTES.length], []);

  const handleSendOtp = async () => {
    if (!email.trim()) {
      setError('Enter your email address to continue.');
      return;
    }

    setError('');
    setIsSending(true);
    const { error: sendError } = await signInWithOtp(email.trim());
    setIsSending(false);

    if (sendError) {
      setError(sendError.message);
      return;
    }

    setStep('otp');
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length < 6) {
      setError('Enter the 6-digit OTP sent to your email.');
      return;
    }

    setError('');
    setIsVerifying(true);
    const { error: verifyError } = await verifyOtp(email.trim(), otp.trim());
    setIsVerifying(false);

    if (verifyError) {
      setError(verifyError.message);
      return;
    }

    onLogin();
  };

  return (
    <div className="min-h-screen bg-[#05070d] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.18),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.18),transparent_35%),linear-gradient(135deg,#02040a_0%,#0a1220_45%,#05070d_100%)]" />
      <div className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(to_right,rgba(255,255,255,0.2)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.2)_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative z-10 min-h-screen grid lg:grid-cols-[1.15fr_0.85fr]">
        <section className="hidden lg:flex flex-col justify-between p-12 xl:p-16 border-r border-white/10">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-emerald-300/80 font-black">VPREPARE</p>
            <h1 className="mt-6 text-6xl font-black tracking-[-0.05em] max-w-xl leading-none">
              Real learning proof with live rewards.
            </h1>
            <p className="mt-6 max-w-lg text-base text-slate-300 leading-7">
              Supabase email OTP is now the entry point, so the session your learner opens here is the same one the wallet,
              streak, revision, and backend APIs will trust.
            </p>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/5 backdrop-blur-xl p-8 max-w-xl">
            <div className="flex items-center gap-3 text-emerald-300 mb-4">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs uppercase tracking-[0.3em] font-black">Auth Live</span>
            </div>
            <p className="text-3xl font-black tracking-tight">{quote}</p>
            <div className="mt-8 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-slate-400">Login</p>
                <p className="mt-2 font-black text-xl">OTP</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-slate-400">Session</p>
                <p className="mt-2 font-black text-xl">Supabase</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-slate-400">Backend</p>
                <p className="mt-2 font-black text-xl">JWT</p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[rgba(5,10,18,0.82)] backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,0.45)] p-7 sm:p-8">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400 font-black">
              {step === 'email' ? 'Sign In' : 'Verify OTP'}
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight">
              {step === 'email' ? 'Open your learning workspace' : 'Check your inbox'}
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-6">
              {step === 'email'
                ? 'We will send a one-time password using Supabase Auth. No demo code, no fake session.'
                : `Enter the 6-digit code sent to ${email}.`}
            </p>

            <div className="mt-8 space-y-5">
              {step === 'email' ? (
                <label className="block">
                  <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-500 font-black">Email</span>
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-4 focus-within:border-emerald-400/60 transition-colors">
                    <Mail className="h-5 w-5 text-emerald-300" />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-transparent outline-none text-white placeholder:text-slate-500"
                    />
                  </div>
                </label>
              ) : (
                <label className="block">
                  <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-500 font-black">OTP</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-4 outline-none focus:border-emerald-400/60 transition-colors tracking-[0.45em] text-center text-2xl font-black placeholder:tracking-normal placeholder:text-base placeholder:text-slate-500"
                  />
                </label>
              )}

              {error ? (
                <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </div>
              ) : null}

              {step === 'email' ? (
                <button
                  onClick={() => void handleSendOtp()}
                  disabled={isSending}
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-4 text-sm font-black uppercase tracking-[0.2em] text-slate-950 transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="inline-flex items-center gap-2">
                    {isSending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    Send OTP
                  </span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => void handleVerifyOtp()}
                    disabled={isVerifying}
                    className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-4 text-sm font-black uppercase tracking-[0.2em] text-slate-950 transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="inline-flex items-center gap-2">
                      {isVerifying ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                      Verify OTP
                    </span>
                  </button>
                  <button
                    onClick={() => void handleSendOtp()}
                    disabled={isSending}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm font-black uppercase tracking-[0.2em] text-white"
                  >
                    Resend OTP
                  </button>
                  <button
                    onClick={() => {
                      setStep('email');
                      setOtp('');
                      setError('');
                    }}
                    className="w-full text-sm text-slate-400"
                  >
                    Use a different email
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
