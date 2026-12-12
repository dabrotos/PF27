import {Image as ImageIcon, Monitor, RotateCcw, Smartphone, Upload} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {useLanguage} from '../i18n/LanguageContext';
import {Button} from './ui/button';
import {Input} from './ui/input';

export const DEFAULT_COVER_BY_FORMAT: Record<string, string> = {
  car_audio: '/src/assets/images/event_car_audio_1796582853863.jpg',
  tuning_expo: '/src/assets/images/event_auto_exhibition_1796582855289.jpg',
  city_quest: '/src/assets/images/event_city_quest_1796582855138.jpg',
  quiz: '/src/assets/images/event_quiz_arena_1796582855751.jpg',
  sport: '/src/assets/images/event_motorsport_sprint_1796582854963.jpg',
};

const COVER_PRESETS: Array<{format: string; src: string}> = [
  {format: 'sport', src: DEFAULT_COVER_BY_FORMAT.sport},
  {format: 'car_audio', src: DEFAULT_COVER_BY_FORMAT.car_audio},
  {format: 'city_quest', src: DEFAULT_COVER_BY_FORMAT.city_quest},
  {format: 'tuning_expo', src: DEFAULT_COVER_BY_FORMAT.tuning_expo},
  {format: 'quiz', src: DEFAULT_COVER_BY_FORMAT.quiz},
];

interface EventCoverPickerProps {
  format: string;
  imageUrl: string;
  mobileImageUrl: string;
  onChangeDesktop: (nextUrl: string) => void;
  onChangeMobile: (nextUrl: string) => void;
}

async function compressCoverFile(
  file: File,
  maxW: number,
  maxH: number,
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid file result'));
      }
    };
    reader.onerror = () => reject(new Error('Read failed'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image decode failed'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxW / img.width, maxH / img.height);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return dataUrl;
  }
  ctx.drawImage(img, 0, 0, w, h);

  return canvas.toDataURL('image/jpeg', 0.84);
}

export const EventCoverPicker: React.FC<EventCoverPickerProps> = ({
  format,
  imageUrl,
  mobileImageUrl,
  onChangeDesktop,
  onChangeMobile,
}) => {
  const {t, getFormatLabel} = useLanguage();
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const [desktopError, setDesktopError] = useState<string | null>(null);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [brokenDesktop, setBrokenDesktop] = useState(false);
  const [brokenMobile, setBrokenMobile] = useState(false);

const SAFE_CLIENT_IMG_RE =
  /^(?:https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$)/i;

function safePreviewImage(url: string, fallback: string): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  return SAFE_CLIENT_IMG_RE.test(trimmed) ? trimmed : fallback;
}

  const fallbackCover = DEFAULT_COVER_BY_FORMAT[format] ?? DEFAULT_COVER_BY_FORMAT.sport;
  const trimmedDesktop = imageUrl.trim();
  const effectiveDesktop = safePreviewImage(trimmedDesktop, fallbackCover);
  const isCustomDesktop = Boolean(trimmedDesktop && trimmedDesktop !== fallbackCover);

  const hasCustomMobile = Boolean(mobileImageUrl.trim());
  const effectiveMobile = hasCustomMobile
    ? safePreviewImage(mobileImageUrl, effectiveDesktop)
    : effectiveDesktop;

  const handleFileChange = async (
    target: 'desktop' | 'mobile',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (target === 'desktop') {
      setDesktopError(null);
      setBrokenDesktop(false);
    } else {
      setMobileError(null);
      setBrokenMobile(false);
    }

    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      if (target === 'desktop') setDesktopError(t.organizer.coverReadError);
      else setMobileError(t.organizer.coverReadError);
      return;
    }

    try {
      if (target === 'desktop') {
        const compressed = await compressCoverFile(file, 1600, 900);
        onChangeDesktop(compressed);
      } else {
        const compressed = await compressCoverFile(file, 800, 1000);
        onChangeMobile(compressed);
      }
    } catch {
      if (target === 'desktop') setDesktopError(t.organizer.coverReadError);
      else setMobileError(t.organizer.coverReadError);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-foreground/85">
          {t.organizer.coverSectionLabel}
        </label>
        <span className="text-[11px] font-semibold text-muted-foreground">
          {isCustomDesktop ? t.organizer.coverCustomBadge : t.organizer.coverDefaultBadge}
          {hasCustomMobile ? ` · ${t.organizer.coverMobileCustomBadge}` : ''}
        </span>
      </div>

      <div className="rounded-[20px] border border-slate-900/12 dark:border-white/20 bg-white/40 dark:bg-white/8 p-4 space-y-4">
        <p className="rounded-2xl border border-brand/25 bg-brand/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90">
          {t.organizer.coverSpecsHint}
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Desktop Cover Slot (16:9 · 1600x900) */}
          <div className="rounded-[16px] border border-slate-900/10 dark:border-white/15 bg-white/45 dark:bg-white/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-brand" />
                {t.organizer.coverDesktopSlotLabel}
              </span>
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[12px] border border-white/50 dark:border-white/20 bg-[#141517]">
              {!brokenDesktop ? (
                <img
                  src={effectiveDesktop}
                  alt={t.organizer.coverDesktopSlotLabel}
                  onError={() => setBrokenDesktop(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  <ImageIcon className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={desktopInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange('desktop', e)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => desktopInputRef.current?.click()}
                  className="h-[38px]"
                >
                  <Upload className="h-3.5 w-3.5 text-brand" />
                  {t.organizer.coverUploadBtn}
                </Button>
                {imageUrl.trim() && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setDesktopError(null);
                      setBrokenDesktop(false);
                      onChangeDesktop('');
                    }}
                    className="h-[38px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.organizer.coverResetBtn}
                  </Button>
                )}
              </div>

              <Input
                type="text"
                value={imageUrl.startsWith('data:image/') ? '' : imageUrl}
                onChange={(e) => {
                  setDesktopError(null);
                  setBrokenDesktop(false);
                  onChangeDesktop(e.target.value);
                }}
                placeholder={t.organizer.coverUrlPlaceholder}
              />

              {desktopError && (
                <div className="text-xs font-medium text-red-600 dark:text-red-400">
                  {desktopError}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Cover Slot (4:3 / 3:4 · 800x600 / 750x1000) */}
          <div className="rounded-[16px] border border-slate-900/10 dark:border-white/15 bg-white/45 dark:bg-white/5 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Smartphone className="h-3.5 w-3.5 text-brand" />
                {t.organizer.coverMobileSlotLabel}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                {hasCustomMobile
                  ? t.organizer.coverMobileCustomBadge
                  : t.organizer.coverMobileFallbackBadge}
              </span>
            </div>

            <div className="flex justify-center rounded-[12px] border border-white/50 dark:border-white/20 bg-[#141517]/90 py-2">
              <div className="relative aspect-[4/3] h-36 sm:h-40 overflow-hidden rounded-[10px] border border-white/25 bg-[#141517]">
                {!brokenMobile ? (
                  <img
                    src={effectiveMobile}
                    alt={t.organizer.coverMobileSlotLabel}
                    onError={() => setBrokenMobile(true)}
                    className={`h-full w-full object-cover ${
                      hasCustomMobile ? '' : 'opacity-70'
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={mobileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange('mobile', e)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => mobileInputRef.current?.click()}
                  className="h-[38px]"
                >
                  <Upload className="h-3.5 w-3.5 text-brand" />
                  {t.organizer.coverUploadBtn}
                </Button>
                {mobileImageUrl.trim() && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setMobileError(null);
                      setBrokenMobile(false);
                      onChangeMobile('');
                    }}
                    className="h-[38px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.organizer.coverMobileResetBtn}
                  </Button>
                )}
              </div>

              <Input
                type="text"
                value={mobileImageUrl.startsWith('data:image/') ? '' : mobileImageUrl}
                onChange={(e) => {
                  setMobileError(null);
                  setBrokenMobile(false);
                  onChangeMobile(e.target.value);
                }}
                placeholder={t.organizer.coverMobileUrlPlaceholder}
              />

              {mobileError && (
                <div className="text-xs font-medium text-red-600 dark:text-red-400">
                  {mobileError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Built-in format presets */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-900/8 dark:border-white/10">
          <span className="text-[11px] font-medium text-muted-foreground">
            {t.organizer.coverPresetsLabel}
          </span>
          {COVER_PRESETS.map((preset) => {
            const selected = effectiveDesktop === preset.src;
            return (
              <button
                key={preset.format}
                type="button"
                onClick={() => {
                  setDesktopError(null);
                  setBrokenDesktop(false);
                  onChangeDesktop(preset.src);
                }}
                title={getFormatLabel(preset.format)}
                className={`relative h-9 w-16 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                  selected
                    ? 'border-[#FF5F00] ring-2 ring-[#FF5F00]/30 scale-[1.03]'
                    : 'border-white/50 dark:border-white/20 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={preset.src}
                  alt={getFormatLabel(preset.format)}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
