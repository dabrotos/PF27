import {Download, Smartphone, WifiOff} from 'lucide-react';
import React, {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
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

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={install}>
        <Download className="h-3.5 w-3.5 text-brand" />
        {compact ? 'Приложение' : 'Установить приложение'}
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
          На экран «Домой»
        </Button>

        <Dialog open={showIOSGuide} onOpenChange={setShowIOSGuide}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base">
                Установка на iPhone / iPad
              </DialogTitle>
              <DialogDescription className="pt-2 text-sm leading-relaxed">
                1. Нажмите кнопку <strong>Поделиться</strong> в нижней панели Safari.
                <br />
                2. Выберите пункт <strong>На экран «Домой»</strong>.
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
              variant="default"
              className="mt-4 w-full"
              onClick={() => setShowIOSGuide(false)}
            >
              Понятно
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
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 md:bottom-4 md:left-auto md:right-4 z-50 flex items-center gap-2.5 rounded-lg border border-primary/50 bg-card px-4 py-2.5 text-xs font-medium text-foreground shadow-sm"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-brand" />
      <span>Автономный режим — показаны кэшированные таблицы и каталог</span>
    </div>
  );
};
