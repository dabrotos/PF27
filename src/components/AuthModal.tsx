import {ArrowLeft, Clock, KeyRound, MailCheck, ShieldAlert, ShieldCheck} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import type {AuthUser, UserRolesPayload} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input} from './ui/input';
import {TabsList, TabsTrigger} from './ui/tabs';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (
    token: string,
    user: AuthUser,
    opts?: {roles?: UserRolesPayload; fromLogin?: boolean},
  ) => void;
  initialMode?: 'login' | 'register' | 'reset' | 'owner';
}

interface DemoAccount {
  id: number;
  email: string;
  full_name: string;
  eventRoles: Array<{role_code: string; event_title: string; name_ru: string}>;
  participationRoles: Array<{role_code: string; event_title: string; name_ru: string}>;
}

type AuthResponse =
  | {
      requires2fa?: false;
      token: string;
      user: AuthUser;
      roles?: UserRolesPayload;
    }
  | {
      requires2fa: true;
      tempToken: string;
      userPreview: {email: string; full_name: string};
    };

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  initialMode = 'login',
}) => {
  const {t, getRoleLabel} = useLanguage();
  const [mode, setMode] = useState<'login' | 'register' | 'reset' | 'owner'>(
    initialMode === 'owner' ? 'login' : initialMode,
  );
  const [showResetTab, setShowResetTab] = useState(initialMode === 'reset');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [pdnConsent, setPdnConsent] = useState(true);
  const [resetCode, setResetCode] = useState('');
  const [resetProofToken, setResetProofToken] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify' | 'confirm'>('request');
  const [resetResendCooldown, setResetResendCooldown] = useState(0);
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [ownerStatus, setOwnerStatus] = useState<{
    ownerClaimed: boolean;
    envPasscodeConfigured: boolean;
  }>({ownerClaimed: true, envPasscodeConfigured: false});
  const [twoFaChallenge, setTwoFaChallenge] = useState<{
    tempToken: string;
    userPreview: {email: string; full_name: string};
  } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (resetResendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResetResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resetResendCooldown]);

  useEffect(() => {
    if (!open) return;
    setLoading(false);
    setError(null);
    setInfo(null);
    setTwoFaChallenge(null);
    setTwoFaCode('');
    setCooldownSeconds(0);
    setResetResendCooldown(0);
    setResetStep('request');
    setResetCode('');
    setResetProofToken('');
    setConfirmPassword('');
    setShowResetTab(initialMode === 'reset');
    setMode(initialMode === 'owner' ? 'login' : initialMode);

    apiRequest<{items: DemoAccount[]}>('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.items))
      .catch(() => {});
    apiRequest<{ownerClaimed: boolean; envPasscodeConfigured: boolean}>('/auth/owner-status')
      .then((res) => {
        setOwnerStatus(res);
        if (initialMode === 'owner' && !res.ownerClaimed) {
          setMode('owner');
        }
      })
      .catch(() => {});
  }, [initialMode, open]);

  const formatCountdown = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const checkAccountExists = async (rawEmail: string): Promise<boolean | null> => {
    const cleanEmail = rawEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) return null;
    try {
      const res = await apiRequest<{exists: boolean}>('/auth/check-email', {
        method: 'POST',
        timeoutMs: 6_000,
        body: JSON.stringify({email: cleanEmail}),
      });
      return Boolean(res.exists);
    } catch {
      return null;
    }
  };

  const redirectToRegisterWithHint = () => {
    setTwoFaChallenge(null);
    setTwoFaCode('');
    setShowResetTab(false);
    setMode('register');
    setResetStep('request');
    setResetCode('');
    setResetProofToken('');
    setPassword('');
    setConfirmPassword('');
    setError(null);
    setInfo(t.auth.accountNotFoundRegisterHint);
  };

  const switchToPasswordReset = async () => {
    setError(null);
    setInfo(null);
    const cleanEmail = email.trim();
    if (cleanEmail) {
      setLoading(true);
      const exists = await checkAccountExists(cleanEmail);
      setLoading(false);
      if (exists === false) {
        redirectToRegisterWithHint();
        return;
      }
    }
    setTwoFaChallenge(null);
    setTwoFaCode('');
    setShowResetTab(true);
    setMode('reset');
    setResetStep('request');
    setResetCode('');
    setResetProofToken('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({email, password}),
      });
      if ('requires2fa' in res && res.requires2fa) {
        setCooldownSeconds(0);
        setTwoFaChallenge({
          tempToken: res.tempToken,
          userPreview: res.userPreview,
        });
        setTwoFaCode('');
        return;
      }
      if ('token' in res) {
        setCooldownSeconds(0);
        onAuthenticated(res.token, res.user, {roles: res.roles, fromLogin: true});
        onClose();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code === 'ACCOUNT_LOCKED_COOLDOWN') {
          const secs = Number(err.data?.retryAfterSeconds || 300);
          setCooldownSeconds(Math.max(1, Math.round(secs)));
        }
      } else {
        setError(t.auth.loginError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTwoFa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFaChallenge || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: AuthUser;
        roles?: UserRolesPayload;
      }>('/auth/login/2fa', {
        method: 'POST',
        body: JSON.stringify({tempToken: twoFaChallenge.tempToken, code: twoFaCode}),
      });
      setCooldownSeconds(0);
      onAuthenticated(res.token, res.user, {roles: res.roles, fromLogin: true});
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.code === 'ACCOUNT_LOCKED_COOLDOWN') {
          const secs = Number(err.data?.retryAfterSeconds || 300);
          setCooldownSeconds(Math.max(1, Math.round(secs)));
        }
      } else {
        setError(t.auth.twoFaError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: AuthUser;
        roles?: UserRolesPayload;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({email, fullName, password, pdnConsent}),
      });
      onAuthenticated(res.token, res.user, {roles: res.roles, fromLogin: true});
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.registerError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      if (resetStep === 'request') {
        const exists = await checkAccountExists(email);
        if (exists === false) {
          redirectToRegisterWithHint();
          return;
        }
      }
      const res = await apiRequest<{message: string; cooldownSeconds?: number}>(
        '/auth/password-reset',
        {
          method: 'POST',
          body: JSON.stringify({email}),
        },
      );
      setInfo(res.message || t.auth.resetEmailNotice);
      setResetResendCooldown(Number(res.cooldownSeconds || 45));
      setResetStep('verify');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.resetError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ok: boolean; resetProofToken: string; message?: string}>(
        '/auth/password-reset/verify',
        {
          method: 'POST',
          body: JSON.stringify({email, code: resetCode}),
        },
      );
      setResetProofToken(res.resetProofToken);
      setInfo(res.message || t.auth.resetStepHintConfirm);
      setResetStep('confirm');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.confirmError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (password !== confirmPassword) {
      setError(t.auth.resetPasswordMismatch);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({
          email,
          code: resetCode,
          resetProofToken,
          newPassword: password,
        }),
      });
      setCooldownSeconds(0);
      setResetResendCooldown(0);
      setInfo(t.auth.resetSuccess);
      setShowResetTab(false);
      setMode('login');
      setResetStep('request');
      setResetCode('');
      setResetProofToken('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.confirmError);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: AuthUser;
        roles?: UserRolesPayload;
      }>('/auth/claim-owner', {
        method: 'POST',
        body: JSON.stringify({
          email,
          fullName: fullName || t.auth.ownerNamePlaceholder,
          password,
          passcode: ownerPasscode,
        }),
      });
      onAuthenticated(res.token, res.user, {roles: res.roles, fromLogin: true});
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.ownerError);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (userId: number) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AuthResponse>('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({userId}),
      });
      if ('requires2fa' in res && res.requires2fa) {
        setTwoFaChallenge({
          tempToken: res.tempToken,
          userPreview: res.userPreview,
        });
        setTwoFaCode('');
        return;
      }
      if ('token' in res) {
        onAuthenticated(res.token, res.user, {roles: res.roles, fromLogin: true});
        onClose();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.demoError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle
            className={!twoFaChallenge && mode === 'login' ? 'sr-only' : undefined}
          >
            {twoFaChallenge ? (
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand" />
                {t.auth.twoFaTitle}
              </span>
            ) : (
              <>
                {mode === 'login' && t.auth.loginTitle}
                {mode === 'register' && t.auth.registerTitle}
                {mode === 'reset' && t.auth.resetTitle}
                {mode === 'owner' && t.auth.ownerTitle}
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {!twoFaChallenge && (
          <TabsList
            className={`w-full justify-center ${mode === 'login' ? 'mt-8' : 'mt-4'}`}
          >
            {[
              {id: 'login', label: t.auth.tabLogin},
              {id: 'register', label: t.auth.tabRegister},
              ...(showResetTab || mode === 'reset'
                ? [{id: 'reset', label: t.auth.tabReset}]
                : []),
            ].map((tab) => (
              <TabsTrigger
                key={tab.id}
                active={mode === tab.id}
                className="flex-1"
                onClick={() => {
                  const nextMode = tab.id as typeof mode;
                  setMode(nextMode);
                  if (nextMode !== 'reset') {
                    setShowResetTab(false);
                  }
                  setError(null);
                  setInfo(null);
                }}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        )}

        {error && (
          <Alert variant="destructive" className="mt-4">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {info && (
          <Alert variant="info" className="mt-4">
            <AlertDescription>{info}</AlertDescription>
          </Alert>
        )}

        {cooldownSeconds > 0 && mode === 'login' && (
          <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2 font-semibold text-amber-700 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0" />
                {t.auth.cooldownLockedTitle}
              </span>
              <span className="font-mono tabular-nums">
                {t.auth.cooldownCountdownPrefix}: {formatCountdown(cooldownSeconds)}
              </span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void switchToPasswordReset()}
              className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline cursor-pointer disabled:opacity-50"
            >
              <MailCheck className="h-3.5 w-3.5" />
              {t.auth.recoverViaEmailBtn}
            </button>
          </div>
        )}

        {twoFaChallenge && (
          <form onSubmit={handleVerifyTwoFa} className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.auth.twoFaDesc}{' '}
              <strong className="text-foreground">
                {twoFaChallenge.userPreview.full_name} ({twoFaChallenge.userPreview.email})
              </strong>
              .
            </p>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.twoFaCodeLabel}
              </label>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                value={twoFaCode}
                onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={t.auth.twoFaCodePlaceholder}
                className="text-center font-mono text-base tracking-[0.35em]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                type="submit"
                size="lg"
                disabled={loading || cooldownSeconds > 0 || twoFaCode.length < 6}
                className="flex-1"
              >
                <ShieldCheck className="h-4 w-4" />
                {loading ? t.auth.loggingIn : t.auth.twoFaSubmit}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setTwoFaChallenge(null);
                  setTwoFaCode('');
                  setError(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                {t.auth.twoFaBack}
              </Button>
            </div>
          </form>
        )}

        {!twoFaChallenge && mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.auth.unifiedLoginDesc}
            </p>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.email}
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.ru"
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-semibold text-foreground/85">
                  {t.auth.password}
                </label>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void switchToPasswordReset()}
                  className="text-xs font-medium text-brand hover:underline cursor-pointer disabled:opacity-50"
                >
                  {t.auth.forgotPasswordLink}
                </button>
              </div>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={loading || cooldownSeconds > 0}
              className="w-full"
            >
              {cooldownSeconds > 0
                ? `${t.auth.cooldownCountdownPrefix} ${formatCountdown(cooldownSeconds)}`
                : loading
                  ? t.auth.loggingIn
                  : t.auth.loginBtn}
            </Button>
            {!ownerStatus.ownerClaimed && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('owner');
                    setError(null);
                  }}
                  className="text-xs font-medium text-brand hover:underline cursor-pointer"
                >
                  {t.auth.ownerInitLink}
                </button>
              </div>
            )}
          </form>
        )}

        {!twoFaChallenge && mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.fullName}
              </label>
              <Input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ivan Petrov"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.email}
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ivan@example.ru"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.passwordMin}
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={pdnConsent}
                onChange={(e) => setPdnConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
              />
              <span>{t.auth.pdnConsent}</span>
            </label>
            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? t.auth.registering : t.auth.registerBtn}
            </Button>
          </form>
        )}

        {!twoFaChallenge && mode === 'reset' && (
          <form
            onSubmit={
              resetStep === 'request'
                ? handleResetRequest
                : resetStep === 'verify'
                  ? handleResetVerify
                  : handleResetConfirm
            }
            className="mt-5 space-y-4"
          >
            <p className="text-xs leading-relaxed text-muted-foreground">
              {resetStep === 'request'
                ? t.auth.resetStepHintRequest
                : resetStep === 'verify'
                  ? t.auth.resetStepHintVerify
                  : t.auth.resetStepHintConfirm}
            </p>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-semibold text-foreground/85">
                  {t.auth.accountEmail}
                </label>
                {resetStep !== 'request' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetStep('request');
                      setResetCode('');
                      setResetProofToken('');
                      setError(null);
                    }}
                    className="text-xs font-medium text-brand hover:underline cursor-pointer"
                  >
                    {t.auth.changeEmailBtn}
                  </button>
                )}
              </div>
              <Input
                type="email"
                required
                readOnly={resetStep !== 'request'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.ru"
              />
            </div>

            {resetStep === 'verify' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-foreground/85">
                    {t.auth.resetCode}
                  </label>
                  <button
                    type="button"
                    disabled={loading || resetResendCooldown > 0}
                    onClick={() => handleResetRequest()}
                    className="text-xs font-medium text-brand hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {resetResendCooldown > 0
                      ? `${t.auth.resendWaitPrefix} ${resetResendCooldown}s`
                      : t.auth.resendCodeBtn}
                  </button>
                </div>
                <Input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                  autoFocus
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.trim().toUpperCase())}
                  placeholder="000000"
                  className="text-center font-mono text-base tracking-[0.25em] uppercase"
                />
              </div>
            )}

            {resetStep === 'confirm' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                    {t.auth.newPassword}
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                    {t.auth.confirmPassword}
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </>
            )}

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {resetStep === 'request'
                ? t.auth.sendResetCode
                : resetStep === 'verify'
                  ? loading
                    ? t.auth.verifyingResetCodeBtn
                    : t.auth.verifyResetCodeBtn
                  : t.auth.saveNewPassword}
            </Button>
          </form>
        )}

        {!twoFaChallenge && mode === 'owner' && (
          <form onSubmit={handleClaimOwner} className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ownerStatus.envPasscodeConfigured ? t.auth.ownerPasscodeHint : t.auth.ownerInitHint}
            </p>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.ownerName}
              </label>
              <Input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.auth.ownerNamePlaceholder}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.email}
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@placefest.ru"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.passwordMin}
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {ownerStatus.envPasscodeConfigured && (
              <div>
                <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                  {t.auth.ownerCodeLabel}
                </label>
                <Input
                  type="password"
                  required
                  value={ownerPasscode}
                  onChange={(e) => setOwnerPasscode(e.target.value)}
                />
              </div>
            )}
            <Button type="submit" size="lg" disabled={loading} className="w-full">
              <KeyRound className="h-4 w-4" />
              {t.auth.claimOwnerBtn}
            </Button>
          </form>
        )}

        {!twoFaChallenge && demoAccounts.length > 0 && mode === 'login' && (
          <div className="mt-6 border-t border-border pt-5">
            <div className="text-xs font-semibold text-muted-foreground mb-3">
              {t.auth.demoQuickLogin}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoAccounts.slice(0, 4).map((acc) => {
                const roleSummary = [
                  ...acc.eventRoles.map(
                    (r) => `${getRoleLabel(r.role_code, r.name_ru)}: ${r.event_title.slice(0, 18)}`,
                  ),
                  ...acc.participationRoles.map(
                    (p) => `${getRoleLabel(p.role_code, p.name_ru)}: ${p.event_title.slice(0, 18)}`,
                  ),
                ]
                  .slice(0, 2)
                  .join(' · ');
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.id)}
                    className="text-left rounded-lg border border-border bg-muted/50 p-3 hover:border-primary transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-foreground truncate">
                      {acc.full_name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                      {roleSummary || acc.email}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
