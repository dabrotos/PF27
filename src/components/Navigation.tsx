import {
  BarChart3,
  ClipboardList,
  Compass,
  Gavel,
  Globe,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import React from 'react';
import type {ThemeMode} from '../hooks/useTheme';
import {useLanguage} from '../i18n/LanguageContext';
import type {AppView, AuthUser} from '../types';
import {Button} from './ui/button';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: AuthUser | null;
  isOwner: boolean;
  hasOrganizerAccess: boolean;
  hasJudgingAccess: boolean;
  hasAnalyticsAccess: boolean;
  onOpenAuth: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  onNavigate,
  user,
  isOwner,
  hasOrganizerAccess,
  hasJudgingAccess,
  hasAnalyticsAccess,
  onOpenAuth,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
}) => {
  const {lang, toggleLang, t} = useLanguage();

  const navItems: Array<{id: AppView; label: string}> = [
    {id: 'catalog', label: t.nav.catalog},
    {id: 'standings', label: t.nav.standings},
    {id: 'cabinet', label: t.nav.cabinet},
    ...(hasOrganizerAccess ? [{id: 'organizer' as AppView, label: t.nav.organizer}] : []),
    ...(hasJudgingAccess && !isOwner
      ? [{id: 'judging' as AppView, label: t.nav.judging}]
      : []),
    ...(hasAnalyticsAccess ? [{id: 'analytics' as AppView, label: t.nav.analytics}] : []),
    ...(isOwner ? [{id: 'admin' as AppView, label: t.nav.admin}] : []),
  ].slice(0, 6) as Array<{id: AppView; label: string}>;

  return (
    <header className="pointer-events-none absolute top-0 inset-x-0 z-40 mx-auto w-full max-w-6xl box-border pt-[max(0.75rem,calc(env(safe-area-inset-top)+0.375rem))] sm:pt-[max(1rem,calc(env(safe-area-inset-top)+0.375rem))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
      <div className="pointer-events-auto liquid-glass flex h-14 w-full max-w-full min-w-0 items-center justify-between gap-1.5 sm:gap-3 lg:gap-4 overflow-hidden rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-2.5 sm:px-4 backdrop-blur-2xl">
        {/* Logo */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="inline-flex min-w-0 items-center gap-1.5 sm:gap-2.5 text-sm sm:text-lg font-bold tracking-tight text-foreground whitespace-nowrap shrink cursor-pointer hover:text-brand transition-colors pl-0.5 sm:pl-1 ios-press"
        >
          <img
            src="/logo.png"
            alt="PlaceFest"
            className="h-6 w-6 sm:h-7 sm:w-7 rounded-full object-cover shrink-0 bg-white ring-1 ring-black/10"
          />
          <span className="truncate">PlaceFest</span>
        </button>

        {/* Section Links */}
        <nav className="hidden md:flex flex-1 min-w-0 items-center justify-start lg:justify-center gap-2.5 lg:gap-3.5 xl:gap-4 text-[11px] lg:text-xs xl:text-[13px] font-medium text-muted-foreground overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-1">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'catalog' && currentView === 'event_detail') ||
              (item.id === 'organizer' &&
                currentView === 'judging' &&
                !navItems.some((n) => n.id === 'judging'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'border-primary text-foreground font-semibold'
                    : 'border-transparent hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Search + Lang + Theme + Profile */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
          <div className="relative hidden sm:flex md:hidden xl:flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (currentView !== 'catalog') {
                  onNavigate('catalog');
                }
              }}
              placeholder={t.nav.searchPlaceholder}
              aria-label={t.nav.searchAria}
              className="h-9 w-32 xl:w-40 rounded-full border border-slate-900/12 dark:border-white/25 bg-white/60 dark:bg-white/12 pl-8 pr-3 text-base md:text-xs text-foreground placeholder:text-muted-foreground/80 backdrop-blur-xl transition-all xl:focus:w-48 focus:border-primary focus:bg-white/85 dark:focus:bg-white/20 focus:outline-none"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleLang}
            aria-label={lang === 'ru' ? 'Switch to English' : 'Переключить на русский'}
            title={lang === 'ru' ? 'Switch to English (EN)' : 'Переключить на русский (RU)'}
            className="h-8 sm:h-9 min-h-[32px] sm:min-h-[36px] gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider"
          >
            <Globe className="h-3.5 w-3.5 text-brand" />
            <span>{lang.toUpperCase()}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
            title={theme === 'dark' ? t.nav.lightTheme : t.nav.darkTheme}
            className="h-8 w-8 sm:h-9 sm:w-9 shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-primary" />
            ) : (
              <Moon className="h-4 w-4 text-foreground" />
            )}
          </Button>

          <Button
            type="button"
            variant="default"
            onClick={user ? () => onNavigate('cabinet') : onOpenAuth}
            aria-label={user ? t.nav.profileAuthedAria : t.nav.profile}
            data-authenticated={user ? 'true' : 'false'}
            className={`h-8 sm:h-9 min-h-[32px] sm:min-h-[36px] gap-1 sm:gap-1.5 px-2 sm:px-3.5 shrink-0 ${
              user
                ? 'ring-2 ring-[#FF5F00]/55 ring-offset-1 ring-offset-white/80 dark:ring-offset-[#141517] shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_0_20px_rgba(255,95,0,0.55)]'
                : ''
            }`}
          >
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">{t.nav.profile}</span>
          </Button>
        </div>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  isOwner: boolean;
  hasOrganizerAccess: boolean;
  hasJudgingAccess: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onNavigate,
  isOwner,
  hasOrganizerAccess,
  hasJudgingAccess,
}) => {
  const {t} = useLanguage();

  const roleTab = isOwner
    ? {id: 'admin' as AppView, label: t.nav.admin, icon: <ShieldCheck className="h-4 w-4" />}
    : hasOrganizerAccess
      ? {id: 'organizer' as AppView, label: t.nav.organizer, icon: <BarChart3 className="h-4 w-4" />}
      : hasJudgingAccess
        ? {id: 'judging' as AppView, label: t.nav.judging, icon: <Gavel className="h-4 w-4" />}
        : null;

  const tabs: Array<{id: AppView; label: string; icon: React.ReactNode}> = [
    {id: 'catalog', label: t.nav.catalog, icon: <Compass className="h-4 w-4" />},
    {id: 'standings', label: t.nav.standings, icon: <Trophy className="h-4 w-4" />},
    {id: 'cabinet', label: t.nav.cabinet, icon: <ClipboardList className="h-4 w-4" />},
    ...(roleTab ? [roleTab] : []),
  ];

  return (
    <div className="pointer-events-none absolute bottom-0 inset-x-0 z-40 mx-auto w-full max-w-6xl box-border pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] md:hidden">
      <nav
        aria-label={t.nav.mobileNavAria}
        className={`pointer-events-auto liquid-glass grid h-14 w-full max-w-full min-w-0 overflow-hidden ${
          tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
        } gap-1 rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 p-1 backdrop-blur-2xl`}
      >
        {tabs.map((tab) => {
          const active =
            currentView === tab.id ||
            (tab.id === 'catalog' && currentView === 'event_detail');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex h-full min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] sm:text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ios-press cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_-4px_rgba(255,95,0,0.4)]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/45 dark:hover:bg-white/12'
              }`}
            >
              {tab.icon}
              <span className="max-w-full truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

