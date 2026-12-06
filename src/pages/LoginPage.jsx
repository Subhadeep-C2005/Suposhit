import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  Info,
  KeyRound,
  Sparkles,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { Button, Card, CardContent, Input, Label, Badge } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import { APP_CONFIG } from '../constants';
import { MOCK_USERS } from '../services/mockAuthService';
import { authService } from '../services/authService';

export const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [forgotPasswordNotice, setForgotPasswordNotice] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const { login, isLoading, error: authError, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/overview';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: false,
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data) => {
    clearError();
    try {
      await login({
        identifier: data.identifier,
        password: data.password,
        rememberMe: data.rememberMe,
      });
      // Redirect to target or role overview
      navigate(from, { replace: true });
    } catch {
      // Error surfaced in authError state
    }
  };

  const handleQuickFill = (user) => {
    setValue('identifier', user.identifier, { shouldValidate: true });
    setValue('password', user.password, { shouldValidate: true });
    clearError();
  };

  const validateIdentifier = (val) => {
    if (!val || !val.trim()) {
      return 'Email or registered mobile number is required';
    }
    const trimmed = val.trim();

    const isNumeric = /^\d+$/.test(trimmed);
    if (isNumeric) {
      if (!/^[6-9]\d{9}$/.test(trimmed)) {
        return 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9';
      }
      return true;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email address or 10-digit mobile number';
    }

    return true;
  };

  return (
    <div className="min-h-screen bg-[#F5F7F2] text-[#132A1E] flex flex-col justify-between p-4 sm:p-6 lg:p-8 antialiased selection:bg-[#167D52] selection:text-white">
      {/* Top Bar / Branding & Back Link */}
      <header className="max-w-md sm:max-w-xl w-full mx-auto flex items-center justify-between gap-2 pb-4 sm:pb-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52] rounded-lg p-0.5"
          aria-label="SUPOSHIT Home"
        >
          <img
            src="/logo.png"
            alt="SUPOSHIT Logo"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-contain bg-white border border-[#E8EEE6] p-0.5 shadow-sm shadow-[#167D52]/20 transition-transform group-hover:scale-105 shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-base sm:text-lg text-[#132A1E] tracking-tight leading-none">
              {APP_CONFIG.NAME}
            </span>
            <span className="text-[10px] text-[#64748B] font-medium tracking-wide truncate">
              Healthcare System
            </span>
          </div>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167D52] hover:text-[#126642] px-2.5 py-1.5 rounded-lg hover:bg-[#EAF6F0] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52] shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Overview</span>
        </Link>
      </header>

      {/* Main Login Card */}
      <main className="w-full max-w-md mx-auto my-auto py-2">
        <Card className="border border-[#E8EEE6] shadow-[0_10px_25px_-5px_rgba(19,42,30,0.06),0_8px_10px_-6px_rgba(19,42,30,0.04)] bg-white rounded-2xl overflow-hidden">
          <CardContent className="p-5 sm:p-8 space-y-5 sm:space-y-6">
            {/* Header / Intro */}
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start mb-3">
                <img
                  src="/logo.png"
                  alt="SUPOSHIT Logo"
                  className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-2xl bg-white shadow-xs border border-[#E8EEE6] p-1"
                />
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <Badge variant="primary" size="sm" dot>
                  Authorized Healthcare Access
                </Badge>
                {authService.isMockEnabled && (
                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Dev Mock Auth Mode
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#132A1E]">
                Sign in to your account
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Enter your credentials to access child records, growth charts, and screening portals.
              </p>
            </div>

            {/* Auth Mode Switcher (Sign In vs Create Account) */}
            <div className="grid grid-cols-2 p-1 bg-[#F5F7F2] rounded-xl border border-[#E8EEE6]">
              <span className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-white text-[#167D52] shadow-xs border border-[#E8EEE6]/60">
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </span>
              <Link
                to="/register"
                className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg text-[#64748B] hover:text-[#132A1E] transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </Link>
            </div>

            {/* Server Error Alert Banner */}
            {authError && (
              <div
                className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2.5"
                role="alert"
                aria-live="assertive"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-[#991B1B]">Authentication Notice</p>
                  <p className="text-[11px] leading-relaxed text-[#7F1D1D]">{authError}</p>
                </div>
              </div>
            )}

            {/* Forgot Password Helper Notice */}
            {forgotPasswordNotice && (
              <div
                className="p-3.5 rounded-xl bg-[#EAF6F0] border border-[#9DD2BC]/60 text-[#167D52] text-xs flex items-start gap-2.5"
                role="status"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#167D52]" />
                <div className="flex-1 space-y-1">
                  <p className="font-semibold text-[#167D52]">Credential Assistance</p>
                  <p className="text-[11px] leading-relaxed text-[#132A1E]">
                    Frontline staff credentials are reset through your designated Block Development / CDPO administrative office.
                  </p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5" noValidate>
              {/* Field 1: Email or Mobile Identifier */}
              <div className="space-y-1.5">
                <Label htmlFor="identifier" required>
                  Email or Registered Mobile Number
                </Label>
                <Input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="name@gov.in or 10-digit mobile"
                  icon={Mail}
                  disabled={isSubmitting || isLoading}
                  error={errors.identifier?.message}
                  {...register('identifier', {
                    validate: validateIdentifier,
                  })}
                />
              </div>

              {/* Field 2: Password with Show/Hide Toggle */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" required>
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => setForgotPasswordNotice(!forgotPasswordNotice)}
                    className="text-xs font-medium text-[#167D52] hover:text-[#126642] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52] rounded"
                  >
                    Forgot password?
                  </button>
                </div>

                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  icon={Lock}
                  disabled={isSubmitting || isLoading}
                  error={errors.password?.message}
                  rightAction={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 text-[#64748B] hover:text-[#132A1E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52] rounded-lg transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      tabIndex={0}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                  {...register('password', {
                    required: 'Password is required to sign in',
                    minLength: {
                      value: 6,
                      message: 'Password must be at least 6 characters',
                    },
                  })}
                />
              </div>

              {/* Remember Me Option */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="rememberMe"
                    className="w-4 h-4 rounded border-slate-300 text-[#167D52] focus:ring-[#167D52] focus:ring-offset-0 cursor-pointer accent-[#167D52]"
                    disabled={isSubmitting || isLoading}
                    {...register('rememberMe')}
                  />
                  <span className="text-xs text-[#334A3E] font-medium">
                    Keep me signed in on this device
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isSubmitting || isLoading}
                  disabled={isSubmitting || isLoading}
                  className="font-semibold text-sm shadow-sm"
                >
                  {isSubmitting || isLoading ? 'Verifying Credentials...' : 'Sign In to Portal'}
                </Button>
              </div>

              {/* Security & Confidentiality Assurance */}
              <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-[#167D52] shrink-0" />
                <span>Protected by Health Data Confidentiality Standard</span>
              </div>

              {/* Create Account Link (Phase 1 Entry Point) */}
              <div className="pt-3 border-t border-[#E8EEE6] text-center">
                <p className="text-xs text-[#64748B]">
                  Don&apos;t have an authorized account yet?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-[#167D52] hover:text-[#126642] hover:underline inline-flex items-center gap-1 ml-1"
                  >
                    <span>Create Account</span>
                    <UserPlus className="w-3.5 h-3.5" />
                  </Link>
                </p>
              </div>
            </form>

            {/* Quick-Fill Sample Roles (Development & Evaluation Aid) */}
            {authService.isMockEnabled && (
              <div className="pt-2 border-t border-[#E8EEE6] space-y-2">
                <button
                  type="button"
                  onClick={() => setShowDemoAccounts(!showDemoAccounts)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#167D52] hover:text-[#126642] p-1.5 rounded-lg hover:bg-[#EAF6F0] transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Quick-Fill Sample Accounts ({MOCK_USERS.length} Roles)</span>
                  </span>
                  <span className="text-[10px] text-[#64748B]">
                    {showDemoAccounts ? 'Hide' : 'Show'}
                  </span>
                </button>

                {showDemoAccounts && (
                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    {MOCK_USERS.map((usr) => (
                      <button
                        key={usr.id}
                        type="button"
                        onClick={() => handleQuickFill(usr)}
                        className="text-left p-2 rounded-xl border border-[#E8EEE6] bg-[#F9FAF7] hover:bg-[#EAF6F0] hover:border-[#167D52]/40 transition-all flex items-center justify-between group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#132A1E] group-hover:text-[#167D52]">
                            {usr.name} &bull; <span className="font-normal text-[#64748B]">{usr.designation}</span>
                          </p>
                          <p className="text-[10px] text-[#64748B] font-mono truncate">
                            {usr.identifier} / {usr.mobile}
                          </p>
                        </div>
                        <span className="text-[10px] font-semibold text-[#167D52] bg-white px-2 py-0.5 rounded-md border border-[#9DD2BC]/40 shrink-0 ml-2">
                          Use
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Phase 3B Boundary Notice */}
        <div className="mt-4 p-3 rounded-xl bg-white/70 border border-[#E8EEE6] text-center text-[11px] text-[#64748B]">
          <span className="font-semibold text-[#132A1E]">Phase 3B Mock Mode: </span>
          Authentication store and role-based routes are fully connected. Roles are extracted strictly from the mock backend response.
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-md sm:max-w-xl w-full mx-auto text-center pt-4 text-[11px] text-[#64748B]">
        <p>
          &copy; {new Date().getFullYear()} {APP_CONFIG.NAME} &bull; {APP_CONFIG.TAGLINE}
        </p>
        <p className="mt-1 text-slate-400">
          Official Nutrition &amp; Child Growth Intelligence Framework &bull; Version {APP_CONFIG.VERSION}
        </p>
      </footer>
    </div>
  );
};

export default LoginPage;
