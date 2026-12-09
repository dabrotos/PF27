import {AlertTriangle, Check, Copy, KeyRound, ShieldCheck} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {ApiError, apiRequest} from '../lib/api';
import {Alert, AlertDescription} from './ui/alert';
import {Button} from './ui/button';
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog';
import {Input} from './ui/input';

export type TwoFactorModalMode = 'warn_prompt' | 'setup' | 'disable';

interface TwoFactorSetupModalProps {
  open: boolean;
  mode: TwoFactorModalMode;
  onClose: () => void;
  onStatusChanged: (enabled: boolean) => void;
}

export const TwoFactorSetupModal: React.FC<TwoFactorSetupModalProps> = ({
  open,
  mode,
  onClose,
  onStatusChanged,
}) => {
  const {t} = useLanguage();
  const [step, setStep] = useState<TwoFactorModalMode>(mode);
  const [secret, setSecret] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSetupSecret = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{secret: string; otpauthUrl: string; qrDataUrl: string}>(
        '/auth/2fa/setup',
        {method: 'POST'},
      );
      setSecret(res.secret);
      setQrDataUrl(res.qrDataUrl);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.twoFa.errSetup);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setStep(mode);
    setCode('');
    setPassword('');
    setError(null);
    setCopied(false);
    if (mode === 'setup') {
      loadSetupSecret();
    } else {
      setSecret('');
      setQrDataUrl('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  const handleStartSetupFromPrompt = () => {
    setStep('setup');
    setCode('');
    setError(null);
    loadSetupSecret();
  };

  const handleConfirmEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest<{ok: boolean; two_fa_enabled: number}>('/auth/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({code}),
      });
      onStatusChanged(true);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.twoFa.errEnable);
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest<{ok: boolean; two_fa_enabled: number}>('/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({password, code}),
      });
      onStatusChanged(false);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.twoFa.errDisable);
    } finally {
      setLoading(false);
    }
  };

  const handleCopySecret = () => {
    if (!secret) return;
    navigator.clipboard?.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {step === 'warn_prompt' ? (
              <AlertTriangle className="h-5 w-5 text-brand shrink-0" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-brand shrink-0" />
            )}
            <span>
              {step === 'warn_prompt' && t.twoFa.recommendTitle}
              {step === 'setup' && t.twoFa.setupTitle}
              {step === 'disable' && t.twoFa.disableTitle}
            </span>
          </DialogTitle>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === 'warn_prompt' && (
          <div className="mt-4 space-y-5">
            <Alert variant="info">
              <AlertDescription className="text-xs leading-relaxed">
                {t.twoFa.recommendWarning}
              </AlertDescription>
            </Alert>

            <div className="flex flex-col gap-2.5">
              <Button type="button" size="lg" onClick={handleStartSetupFromPrompt}>
                <KeyRound className="h-4 w-4" />
                {t.twoFa.enableNowBtn}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                {t.twoFa.declineRiskBtn}
              </Button>
            </div>
          </div>
        )}

        {step === 'setup' && (
          <form onSubmit={handleConfirmEnable} className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.twoFa.scanQrHint}
            </p>

            {qrDataUrl ? (
              <div className="flex justify-center">
                <div className="rounded-xl border border-border bg-white p-3">
                  <img src={qrDataUrl} alt="2FA QR" className="h-44 w-44" />
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground">
                {t.loadingApp}
              </div>
            )}

            {secret && (
              <div>
                <div className="text-[11px] font-semibold text-foreground/85 mb-1">
                  {t.twoFa.manualKeyLabel}
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
                  <code className="flex-1 break-all font-mono text-xs text-foreground">
                    {secret}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopySecret}
                    className="shrink-0 h-7 px-2.5 text-xs"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> {t.twoFa.keyCopied}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> {t.twoFa.copyKeyBtn}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.twoFa.confirmCodeLabel}
              </label>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center font-mono text-base tracking-[0.35em]"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="submit"
                size="lg"
                disabled={loading || code.length < 6}
                className="flex-1"
              >
                {t.twoFa.confirmEnableBtn}
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={onClose}>
                {t.twoFa.cancelBtn}
              </Button>
            </div>
          </form>
        )}

        {step === 'disable' && (
          <form onSubmit={handleDisable} className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.twoFa.disableHint}
            </p>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.twoFa.currentPasswordLabel}
              </label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground/85 mb-1.5">
                {t.twoFa.disableCodeLabel}
              </label>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center font-mono text-base tracking-[0.35em]"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="submit"
                variant="destructive"
                size="lg"
                disabled={loading || !password || code.length < 6}
                className="flex-1"
              >
                {t.twoFa.confirmDisableBtn}
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={onClose}>
                {t.twoFa.cancelBtn}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
