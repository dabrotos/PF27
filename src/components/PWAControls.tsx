import {ArrowUpRight, Download, Smartphone, WifiOff} from 'lucide-react';
import React, {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {useLanguage} from '../i18n/LanguageContext';
import {Button} from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

const TILE_BUTTON_CLASS =
  'flex w-full items-center justify-between gap-2 rounded-2xl border border-white/60 dark:border-white/20 bg-white/45 dark:bg-white/10 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:bg-white/75 dark:hover:bg-white/20 cursor-pointer';

export const PWAInstallButton: React.FC<{
  compact?: boolean;
  variant?: 'button' | 'tile';
}> = ({compact = false, variant = 'button'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const {t} = useLanguage();

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'tile') {
      return (
        <button type="button" onClick={install} className={TILE_BUTTON_CLASS}>
          <span className="inline-flex min-w-0 items-center gap-2.5">
            <Download className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{t.pwa.installApp}</span>
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      );
    }
    return (
      <Button type="button" variant="outline" size="sm" onClick={install}>
        <Download className="h-3.5 w-3.5 text-brand" />
        {compact ? t.pwa.appShort : t.pwa.installApp}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'tile' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className={TILE_BUTTON_CLASS}
          >
            <span className="inline-flex min-w-0 items-center gap-2.5">
              <Smartphone className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate">{t.pwa.iosBtn}</span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowIOSGuide(true)}
          >
            <Smartphone className="h-3.5 w-3.5 text-brand" />
            {t.pwa.iosBtn}
          </Button>
        )}

        <Dialog open={showIOSGuide} onOpenChange={setShowIOSGuide}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base">
                {t.pwa.iosTitle}
              </DialogTitle>
              <DialogDescription className="pt-2 text-sm leading-relaxed">
                {t.pwa.iosStep1}
                <br />
                {t.pwa.iosStep2}
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
              variant="default"
              className="mt-4 w-full"
              onClick={() => setShowIOSGuide(false)}
            >
              {t.pwa.gotIt}
            </Button>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  if (variant === 'tile') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowManualGuide(true)}
          className={TILE_BUTTON_CLASS}
        >
          <span className="inline-flex min-w-0 items-center gap-2.5">
            <Smartphone className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{t.pwa.installApp}</span>
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>

        <Dialog open={showManualGuide} onOpenChange={setShowManualGuide}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base">
                {t.pwa.guideTitle}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="space-y-2 pt-2 text-sm leading-relaxed text-muted-foreground">
                  <p>{t.pwa.guideIntro}</p>
                  <ul className="list-disc space-y-1.5 pl-4 text-foreground/90">
                    <li>{t.pwa.guideAndroid}</li>
                    <li>{t.pwa.guideIos}</li>
                    <li>{t.pwa.guideDesktop}</li>
                  </ul>
                </div>
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
              variant="default"
              className="mt-4 w-full"
              onClick={() => setShowManualGuide(false)}
            >
              {t.pwa.gotIt}
            </Button>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const {t} = useLanguage();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-4 right-4 md:bottom-4 md:left-auto md:right-4 z-50 flex items-center gap-2.5 rounded-lg border border-primary/50 bg-card px-4 py-2.5 text-xs font-medium text-foreground shadow-sm"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-brand" />
      <span>{t.pwa.offlineMsg}</span>
    </div>
  );
};
