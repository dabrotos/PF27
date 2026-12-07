import {KeyRound, ShieldAlert} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import type {AuthUser} from '../types';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input} from './ui/input';
import {TabsList, TabsTrigger} from './ui/tabs';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
  initialMode?: 'login' | 'register' | 'reset' | 'owner';
}

interface DemoAccount {
  id: number;
  email: string;
  full_name: string;
  eventRoles: Array<{role_code: string; event_title: string; name_ru: string}>;
  participationRoles: Array<{role_code: string; event_title: string; name_ru: string}>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  initialMode = 'login',
}) => {
  const {t, getRoleLabel} = useLanguage();
  const [mode, setMode] = useState<'login' | 'register' | 'reset' | 'owner'>(initialMode);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [pdnConsent, setPdnConsent] = useState(true);
  const [resetCode, setResetCode] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [ownerStatus, setOwnerStatus] = useState<{
    ownerClaimed: boolean;
    envPasscodeConfigured: boolean;
  }>({ownerClaimed: false, envPasscodeConfigured: false});
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setInfo(null);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    apiRequest<{items: DemoAccount[]}>('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.items))
      .catch(() => {});
    apiRequest<{ownerClaimed: boolean; envPasscodeConfigured: boolean}>('/auth/owner-status')
      .then((res) => setOwnerStatus(res))
      .catch(() => {});
  }, [open]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{token: string; user: AuthUser}>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({email, password}),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.loginError);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: AuthUser;
        verificationCodePreview?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({email, fullName, password, pdnConsent}),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.registerError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{message: string; resetCodePreview?: string}>(
        '/auth/password-reset',
        {method: 'POST', body: JSON.stringify({email})},
      );
      setInfo(
        res.resetCodePreview
          ? `${res.message}. ${t.auth.codeLogPrefix} ${res.resetCodePreview}`
          : res.message,
      );
      setResetStep('confirm');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.resetError);
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({email, code: resetCode, newPassword: password}),
      });
      setInfo(t.auth.resetSuccess);
      setMode('login');
      setResetStep('request');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.confirmError);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{token: string; user: AuthUser}>(
        '/auth/claim-owner',
        {
          method: 'POST',
          body: JSON.stringify({
            email,
            fullName: fullName || t.auth.ownerNamePlaceholder,
            password,
            passcode: ownerPasscode,
          }),
        },
      );
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.auth.ownerError);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (userId: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{token: string; user: AuthUser}>(
        '/auth/demo-login',
        {method: 'POST', body: JSON.stringify({userId})},
      );
      onAuthenticated(res.token, res.user);
      onClose();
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
          <DialogTitle>
            {mode === 'login' && t.auth.loginTitle}
            {mode === 'register' && t.auth.registerTitle}
            {mode === 'reset' && t.auth.resetTitle}
            {mode === 'owner' && t.auth.ownerTitle}
          </DialogTitle>
        </DialogHeader>

        <TabsList className="mt-4 w-full justify-start">
          {[
            {id: 'login', label: t.auth.tabLogin},
            {id: 'register', label: t.auth.tabRegister},
            {id: 'reset', label: t.auth.tabReset},
            ...(!ownerStatus.ownerClaimed || ownerStatus.envPasscodeConfigured
              ? [{id: 'owner', label: t.auth.tabOwner}]
              : []),
          ].map((tab) => (
            <TabsTrigger
              key={tab.id}
              active={mode === tab.id}
              onClick={() => {
                setMode(tab.id as typeof mode);
                setError(null);
              }}
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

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

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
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
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.password}
              </label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading ? t.auth.loggingIn : t.auth.loginBtn}
            </Button>
          </form>
        )}

        {mode === 'register' && (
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

        {mode === 'reset' && (
          <form
            onSubmit={resetStep === 'request' ? handleResetRequest : handleResetConfirm}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.auth.accountEmail}
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {resetStep === 'confirm' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                    {t.auth.resetCode}
                  </label>
                  <Input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                    {t.auth.newPassword}
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </>
            )}
            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {resetStep === 'request' ? t.auth.sendResetCode : t.auth.saveNewPassword}
            </Button>
          </form>
        )}

        {mode === 'owner' && (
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

        {demoAccounts.length > 0 && mode === 'login' && (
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
