import { useEffect, useMemo, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { supabase } from '../../lib/supabase';

type AuthMode = 'signup' | 'verify-otp' | 'signin';

type AuthViewProps = {
  onSuccess: () => void;
  onBack?: () => void;
};

type SignUpForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type SignInForm = {
  email: string;
  password: string;
};

const PENDING_SIGNUP_EMAIL_KEY = 'vp_pending_signup_email';

export default function AuthView({ onSuccess, onBack }: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>('signup');

  const [signUpForm, setSignUpForm] = useState<SignUpForm>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [signInForm, setSignInForm] = useState<SignInForm>({
    email: '',
    password: '',
  });

  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const joinedOtp = useMemo(() => otpDigits.join(''), [otpDigits]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((current) => current - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const resetMessages = () => {
    setBannerError('');
    setBannerSuccess('');
  };

  const validateEmail = (email: string) => /\S+@\S+\.\S+/.test(email);

  const validateSignUp = (form: SignUpForm) => {
    const errors: Record<string, string> = {};

    if (!form.name.trim()) errors.name = 'Full name is required.';
    if (!form.email.trim()) errors.email = 'Email is required.';
    else if (!validateEmail(form.email.trim())) errors.email = 'Enter a valid email.';
    if (!form.password) errors.password = 'Password is required.';
    else if (form.password.length < 6) errors.password = 'Password must be at least 6 characters.';
    if (!form.confirmPassword) errors.confirmPassword = 'Confirm password is required.';
    else if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match.';

    return errors;
  };

  const validateSignIn = (form: SignInForm) => {
    const errors: Record<string, string> = {};

    if (!form.email.trim()) errors.email = 'Email is required.';
    else if (!validateEmail(form.email.trim())) errors.email = 'Enter a valid email.';
    if (!form.password) errors.password = 'Password is required.';

    return errors;
  };

  const handleSignUpChange =
    (field: keyof SignUpForm) => (event: ChangeEvent<HTMLInputElement>) => {
      setSignUpForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleSignInChange =
    (field: keyof SignInForm) => (event: ChangeEvent<HTMLInputElement>) => {
      setSignInForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    setOtpDigits((current) => {
      const next = [...current];
      next[index] = clean;
      return next;
    });

    if (clean && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`) as HTMLInputElement | null;
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`) as HTMLInputElement | null;
      prevInput?.focus();
    }
  };

  const handleSignUp = async () => {
    resetMessages();

    const errors = validateSignUp(signUpForm);
    if (Object.keys(errors).length > 0) {
      setBannerError(Object.values(errors)[0]);
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.auth.signUp({
      email: signUpForm.email.trim(),
      password: signUpForm.password,
      options: {
        data: {
          name: signUpForm.name.trim(),
        },
      },
    });

    setIsSubmitting(false);

    if (error) {
      setBannerError(error.message || 'Signup failed.');
      return;
    }

    localStorage.setItem(PENDING_SIGNUP_EMAIL_KEY, signUpForm.email.trim());
    setOtpDigits(Array(6).fill(''));
    setResendCooldown(60);
    setMode('verify-otp');
    setBannerSuccess('Account created. Check your email for the 6-digit OTP.');
  };

  const handleVerifyOtp = async () => {
    resetMessages();

    if (joinedOtp.length !== 6) {
      setBannerError('Enter the 6-digit OTP.');
      return;
    }

    setIsVerifying(true);

    const { error } = await supabase.auth.verifyOtp({
      email: signUpForm.email.trim(),
      token: joinedOtp,
      type: 'signup',
    });

    setIsVerifying(false);

    if (error) {
      setBannerError(error.message || 'Invalid or expired OTP. Try again.');
      return;
    }

    localStorage.removeItem(PENDING_SIGNUP_EMAIL_KEY);
    onSuccess();
  };

  const handleResendOtp = async () => {
    resetMessages();

    const email = signUpForm.email.trim();
    if (!email) {
      setBannerError('Email is missing.');
      return;
    }

    setIsResending(true);

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });

    setIsResending(false);

    if (error) {
      setBannerError(error.message || 'Could not resend OTP.');
      return;
    }

    setResendCooldown(60);
    setBannerSuccess('A fresh OTP was sent to your email.');
  };

  const handleSignIn = async () => {
    resetMessages();

    const errors = validateSignIn(signInForm);
    if (Object.keys(errors).length > 0) {
      setBannerError(Object.values(errors)[0]);
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: signInForm.email.trim(),
      password: signInForm.password,
    });

    setIsSubmitting(false);

    if (error) {
      setBannerError(error.message || 'Login failed.');
      return;
    }

    onSuccess();
  };

  const switchToSignIn = () => {
    resetMessages();
    setMode('signin');
  };

  const switchToSignUp = () => {
    resetMessages();
    setMode('signup');
  };

  const backToSignupFromOtp = () => {
    resetMessages();
    setMode('signup');
    setOtpDigits(Array(6).fill(''));
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {onBack ? (
          <button style={styles.backButton} onClick={onBack} type="button">
            ← Back
          </button>
        ) : null}

        {mode === 'signup' && (
          <>
            <h1 style={styles.title}>Create your smarter version</h1>
            <p style={styles.subtitle}>Create Account</p>

            {bannerError ? <div style={styles.errorBox}>{bannerError}</div> : null}
            {bannerSuccess ? <div style={styles.successBox}>{bannerSuccess}</div> : null}

            <label style={styles.label}>Full Name</label>
            <input
              style={styles.input}
              value={signUpForm.name}
              onChange={handleSignUpChange('name')}
              placeholder="Enter your name"
            />

            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              value={signUpForm.email}
              onChange={handleSignUpChange('email')}
              placeholder="Enter your email"
            />

            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              value={signUpForm.password}
              onChange={handleSignUpChange('password')}
              placeholder="Enter password"
            />

            <label style={styles.label}>Confirm Password</label>
            <input
              style={styles.input}
              type="password"
              value={signUpForm.confirmPassword}
              onChange={handleSignUpChange('confirmPassword')}
              placeholder="Confirm password"
            />

            <button style={styles.primaryButton} onClick={handleSignUp} disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>

            <p style={styles.footerText}>
              Already smarter?{' '}
              <button style={styles.linkButton} type="button" onClick={switchToSignIn}>
                Sign In
              </button>
            </p>
          </>
        )}

        {mode === 'verify-otp' && (
          <>
            <h1 style={styles.title}>Verify your email</h1>
            <p style={styles.subtitle}>We sent a 6-digit code to {signUpForm.email}</p>

            {bannerError ? <div style={styles.errorBox}>{bannerError}</div> : null}
            {bannerSuccess ? <div style={styles.successBox}>{bannerSuccess}</div> : null}

            <div style={styles.otpRow}>
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  style={styles.otpInput}
                  value={digit}
                  onChange={(event) => handleOtpChange(index, event.target.value)}
                  onKeyDown={(event) => handleOtpKeyDown(index, event)}
                  maxLength={1}
                  inputMode="numeric"
                />
              ))}
            </div>

            <button style={styles.primaryButton} onClick={handleVerifyOtp} disabled={isVerifying}>
              {isVerifying ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <button
              style={styles.secondaryButton}
              type="button"
              onClick={handleResendOtp}
              disabled={isResending || resendCooldown > 0}
            >
              {isResending
                ? 'Sending...'
                : resendCooldown > 0
                  ? `Resend OTP in ${resendCooldown}s`
                  : 'Resend OTP'}
            </button>

            <button style={styles.linkButton} type="button" onClick={backToSignupFromOtp}>
              Change email
            </button>
          </>
        )}

        {mode === 'signin' && (
          <>
            <h1 style={styles.title}>Already smarter</h1>
            <p style={styles.subtitle}>Login or sign in</p>

            {bannerError ? <div style={styles.errorBox}>{bannerError}</div> : null}
            {bannerSuccess ? <div style={styles.successBox}>{bannerSuccess}</div> : null}

            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              value={signInForm.email}
              onChange={handleSignInChange('email')}
              placeholder="Enter your email"
            />

            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              value={signInForm.password}
              onChange={handleSignInChange('password')}
              placeholder="Enter password"
            />

            <button style={styles.primaryButton} onClick={handleSignIn} disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Login'}
            </button>

            <p style={styles.footerText}>
              New here?{' '}
              <button style={styles.linkButton} type="button" onClick={switchToSignUp}>
                Create Account
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'grid',
    placeItems: 'center',
    background: '#0b1020',
    color: '#fff',
    padding: '24px',
  },
  card: {
    width: '100%',
    maxWidth: '460px',
    background: '#121a2b',
    border: '1px solid #26324d',
    borderRadius: '20px',
    padding: '28px',
    boxSizing: 'border-box',
  },
  backButton: {
    background: 'transparent',
    color: '#9fb3ff',
    border: 'none',
    marginBottom: '12px',
    cursor: 'pointer',
  },
  title: {
    margin: 0,
    fontSize: '36px',
    lineHeight: 1.1,
  },
  subtitle: {
    color: '#8ea1d4',
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginTop: '12px',
    marginBottom: '8px',
    fontWeight: 600,
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '14px',
    border: '1px solid #33405f',
    background: '#0f1627',
    color: '#fff',
    boxSizing: 'border-box',
    marginBottom: '8px',
  },
  otpRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(6, 1fr)',
    gap: '10px',
    marginBottom: '18px',
  },
  otpInput: {
    width: '100%',
    height: '56px',
    textAlign: 'center',
    fontSize: '22px',
    borderRadius: '14px',
    border: '1px solid #33405f',
    background: '#0f1627',
    color: '#fff',
    boxSizing: 'border-box',
  },
  primaryButton: {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '14px',
    border: 'none',
    background: '#78f7ff',
    color: '#06111a',
    fontWeight: 800,
    cursor: 'pointer',
    marginTop: '12px',
  },
  secondaryButton: {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '14px',
    border: '1px solid #33405f',
    background: 'transparent',
    color: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: '10px',
  },
  linkButton: {
    background: 'transparent',
    border: 'none',
    color: '#8ab4ff',
    cursor: 'pointer',
    padding: 0,
  },
  footerText: {
    textAlign: 'center',
    marginTop: '18px',
    color: '#c7d2f0',
  },
  errorBox: {
    background: '#3a1620',
    color: '#ffb3c0',
    border: '1px solid #6a2634',
    padding: '12px 14px',
    borderRadius: '14px',
    marginBottom: '14px',
  },
  successBox: {
    background: '#16392b',
    color: '#b7f5d1',
    border: '1px solid #2b6b4a',
    padding: '12px 14px',
    borderRadius: '14px',
    marginBottom: '14px',
  },
};