import {Download, Smartphone, WifiOff} from 'lucide-react';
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

export const PWAInstallButton: React.FC<{compact?: boolean}> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const {t} = useLanguage();

  if (isInstalled) return null;

  if (isInstallable) {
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowIOSGuide(true)}
        >
          <Smartphone className="h-3.5 w-3.5 text-brand" />
          {t.pwa.iosBtn}
        </Button>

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
