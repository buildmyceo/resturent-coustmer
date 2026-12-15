'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Loader2,
  Mail,
  Phone,
  User,
  X,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { recoverAuthenticatedUser, saveSessionToVault } from '@/lib/session-persistence';
import { OtpDigitBoxes } from '@/components/ui/OtpDigitBoxes';
import {
  getHybridRedirectUrl,
  isCapacitorNative,
  isElectronDesktop,
  openOAuthInSystemBrowser,
} from '@/lib/hybrid-shell';
import { isValidEmail, isValidPhone } from '@/lib/validation/customer';
import {
  isTesterEmail,
  isTesterSession,
  TESTER_PASSWORD,
  TESTER_CUSTOMER_USER,
  enableTesterSession,
  clearTesterSession,
} from '@/lib/tester-sandbox';

interface CustomerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: any) => void;
}

export function CustomerAuthModal({ isOpen, onClose, onSuccess }: CustomerAuthModalProps) {
  const supabase = createClient();

  const [mode, setMode] = useState<'signin' | 'signup' | 'complete_profile'>('signin');
  const [signinMethod, setSigninMethod] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (isTesterSession()) return;
    recoverAuthenticatedUser(supabase).then(({ user }) => {
      if (user) {
        const meta = user.user_metadata || {};
        setFullName(meta.full_name || meta.name || '');
        setPhone(meta.phone || '');
        setEmail(user.email || '');
        if (!meta.full_name || !meta.phone) {
          setMode('complete_profile');
        }
      }
    });
  }, [isOpen, supabase]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    clearTesterSession();
    const isHybrid = isCapacitorNative() || isElectronDesktop();
    const currentOrigin = window.location.origin;
    const isLocalOrVercel =
      currentOrigin.includes('localhost') ||
      currentOrigin.includes('127.0.0.1') ||
      currentOrigin.endsWith('.vercel.app');

    if (!isHybrid && !isLocalOrVercel) {
      const authRelayOrigin =
        process.env.NEXT_PUBLIC_PLATFORM_AUTH_ORIGIN || 'https://coustmer.restaurant.ceovaai.com';
      window.location.href = `${authRelayOrigin}/api/auth/google-start?returnTo=${encodeURIComponent(
        window.location.href
      )}`;
      return;
    }

    const redirectTo = getHybridRedirectUrl(
      'ceova-order',
      currentOrigin,
      `next=${encodeURIComponent(window.location.pathname)}`
    );
    const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: isHybrid,
      },
    });
    if (isHybrid && data?.url) {
      await openOAuthInSystemBrowser(data.url);
    }
    if (oauthErr) {
      setError(oauthErr.message);
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isTesterEmail(cleanEmail)) {
      setError('Tester account uses Password Sign In instead of email OTP.');
      return;
    }
    setLoading(true);
    try {
      clearTesterSession();
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: true },
      });
      if (otpErr) {
        setError(otpErr.message);
      } else {
        setOtpSent(true);
        setMessage(`8-digit OTP sent to ${cleanEmail}.`);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 8) {
      setError('Please enter the 8-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      clearTesterSession();
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanOtp,
        type: 'email',
      });
      if (verifyErr) {
        setError(verifyErr.message);
      } else if (data.user) {
        saveSessionToVault(data.session);
        const meta = data.user.user_metadata || {};
        if (!meta.full_name || !meta.phone) {
          setMode('complete_profile');
        } else {
          onSuccess?.(data.user);
          onClose();
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    // App-only read-only Tester sandbox (zero database writes)
    if (mode === 'signin' && isTesterEmail(cleanEmail)) {
      if (password !== TESTER_PASSWORD) {
        setError('Invalid password for the Tester account.');
        return;
      }
      enableTesterSession();
      try {
        localStorage.setItem(
          'ceova_customer_profile',
          JSON.stringify({
            name: TESTER_CUSTOMER_USER.user_metadata.full_name,
            email: TESTER_CUSTOMER_USER.email,
            phone: TESTER_CUSTOMER_USER.user_metadata.phone,
            savedAddresses: TESTER_CUSTOMER_USER.user_metadata.saved_addresses,
          })
        );
      } catch {}
      onSuccess?.(TESTER_CUSTOMER_USER);
      onClose();
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup') {
      if (isTesterEmail(cleanEmail)) {
        setError('Tester is reserved for Sign In only.');
        return;
      }
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!isValidPhone(phone)) {
        setError('Please enter a valid 10-15 digit phone number.');
        return;
      }
    }

    setLoading(true);
    try {
      clearTesterSession();
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
        } else if (data.user) {
          try {
            localStorage.setItem(
              'ceova_customer_profile',
              JSON.stringify({
                name: fullName.trim(),
                email: cleanEmail,
                phone: phone.trim(),
              })
            );
          } catch {}
          if (data.session) {
            saveSessionToVault(data.session);
            onSuccess?.(data.user);
            onClose();
          } else {
            setMessage('Account created! Please check your email to verify, then sign in.');
          }
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
        } else if (data.user) {
          saveSessionToVault(data.session);
          const meta = data.user.user_metadata || {};
          if (!meta.full_name || !meta.phone) {
            setMode('complete_profile');
          } else {
            try {
              localStorage.setItem(
                'ceova_customer_profile',
                JSON.stringify({
                  name: meta.full_name,
                  email: data.user.email,
                  phone: meta.phone,
                })
              );
            } catch {}
            onSuccess?.(data.user);
            onClose();
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid 10-15 digit phone number.');
      return;
    }
    setLoading(true);
    try {
      const { data, error: updErr } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
        },
      });
      if (updErr) {
        setError(updErr.message);
      } else {
        try {
          localStorage.setItem(
            'ceova_customer_profile',
            JSON.stringify({
              name: fullName.trim(),
              email: data.user?.email || email,
              phone: phone.trim(),
            })
          );
        } catch {}
        onSuccess?.(data.user);
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {mode === 'complete_profile'
              ? 'Complete Your Profile'
              : mode === 'signup'
              ? 'Create Customer Account'
              : signinMethod === 'otp'
              ? 'Login with 8-Digit OTP'
              : 'Sign In to Ceova'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'complete_profile'
              ? 'Add your name and phone number for faster ordering and receipts.'
              : mode === 'signup'
              ? 'Create your account to order online and save addresses.'
              : signinMethod === 'otp'
              ? 'Forgot your password? Enter your email to get an 8-digit login code.'
              : 'Sign in with Google or your Email ID & Password.'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {mode === 'complete_profile' ? (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                <User className="w-3.5 h-3.5 inline mr-1" />
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                <Phone className="w-3.5 h-3.5 inline mr-1" />
                Phone Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Save &amp; Continue
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="relative flex py-0.5 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                {mode === 'signin' && signinMethod === 'otp'
                  ? 'or 8-digit email otp'
                  : 'or email id & password'}
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {mode === 'signin' && signinMethod === 'otp' ? (
              !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Email ID
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-slate-900"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                    Send 8-Digit OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSigninMethod('password');
                      setError(null);
                      setMessage(null);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Password Sign In
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate font-medium">{email}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setError(null);
                        setMessage(null);
                      }}
                      className="font-semibold text-rose-600 hover:underline ml-2 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2 text-center">
                      Enter 8-Digit OTP
                    </label>
                    <OtpDigitBoxes value={otp} onChange={setOtp} length={8} disabled={loading} />
                  </div>
                  <button
                    type="submit"
                    disabled={loading || otp.trim().length < 8}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Verify &amp; Sign In
                  </button>
                  <div className="flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSendOtp}
                      className="font-semibold text-slate-500 hover:text-slate-900 underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSigninMethod('password');
                        setOtpSent(false);
                        setOtp('');
                        setError(null);
                        setMessage(null);
                      }}
                      className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Use Password Instead
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handleEmailAuth} className="space-y-3">
                {mode === 'signup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="John Doe"
                          className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Phone *
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 9876543210"
                          className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email ID *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-slate-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Password *
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSigninMethod('otp');
                          setOtpSent(false);
                          setOtp('');
                          setError(null);
                          setMessage(null);
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Forgot password? Login with OTP
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-9 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-slate-900"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {mode === 'signup' ? 'Create Account' : 'Sign In'}
                </button>
              </form>
            )}

            <p className="text-center text-xs text-slate-500">
              {mode === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setMessage(null);
                    }}
                    className="font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setSigninMethod('password');
                      setError(null);
                      setMessage(null);
                    }}
                    className="font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </>
              )}
            </p>

            <p className="text-center text-[11px] text-slate-400 leading-relaxed pt-1">
              By continuing, you agree to Ceova&apos;s{' '}
              <Link href="/terms" onClick={onClose} className="font-semibold text-slate-600 hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link href="/privacy" onClick={onClose} className="font-semibold text-slate-600 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </div>
  );
}
