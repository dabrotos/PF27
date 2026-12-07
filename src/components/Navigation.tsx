import {
  BarChart3,
  ClipboardList,
  Compass,
  Gavel,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import React from 'react';
import type {ThemeMode} from '../hooks/useTheme';
import type {AppView, AuthUser} from '../types';
import {Button} from './ui/button';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: AuthUser | null;
  isOwner: boolean;
  hasStaffAccess: boolean;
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
  hasStaffAccess,
  onOpenAuth,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
}) => {
  const navItems: Array<{id: AppView; label: string}> = [
    {id: 'catalog', label: 'Каталог'},
    {id: 'standings', label: 'Таблицы'},
    {id: 'cabinet', label: 'Кабинет'},
    ...(hasStaffAccess || isOwner || user
      ? [{id: 'organizer' as AppView, label: 'Организация'}]
      : []),
    ...(hasStaffAccess || isOwner
      ? [{id: 'analytics' as AppView, label: 'Аналитика'}]
      : []),
    ...(isOwner ? [{id: 'admin' as AppView, label: 'Портал'}] : []),
  ].slice(0, 5) as Array<{id: AppView; label: string}>;

  return (
    <header className="sticky top-4 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="liquid-glass flex h-14 items-center justify-between gap-2 sm:gap-3 lg:gap-4 rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-3 sm:px-4 backdrop-blur-2xl">
        {/* Logo */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="inline-flex items-center gap-2 sm:gap-2.5 text-base sm:text-lg font-bold tracking-tight text-foreground whitespace-nowrap shrink-0 cursor-pointer hover:text-brand transition-colors pl-1"
        >
          <img
            src="/assets/aistudio/Gemini_Generated_Image_adygqdadygqdadyg_d91adb22.png"
            alt="PlaceFest"
            className="h-7 w-7 rounded-full object-cover shrink-0 bg-white ring-1 ring-black/10"
          />
          <span>PlaceFest</span>
        </button>

        {/* Section Links */}
        <nav className="hidden md:flex items-center gap-3 lg:gap-5 text-xs lg:text-[13px] font-medium text-muted-foreground min-w-0">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'catalog' && currentView === 'event_detail') ||
              (item.id === 'organizer' && currentView === 'judging');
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

        {/* Search + Theme + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          <div className="relative hidden sm:flex md:hidden lg:flex items-center">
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
              placeholder="Поиск событий..."
              aria-label="Поиск по порталу"
              className="h-9 w-36 lg:w-44 xl:w-48 rounded-full border border-slate-900/12 dark:border-white/25 bg-white/60 dark:bg-white/12 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/80 backdrop-blur-xl transition-all focus:w-44 xl:focus:w-56 focus:border-primary focus:bg-white/85 dark:focus:bg-white/20 focus:outline-none"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="h-9 w-9 shrink-0"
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
            className="h-9 min-h-[36px] max-w-[118px] sm:max-w-[150px] px-3 sm:px-3.5"
          >
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {user ? user.full_name.split(' ')[0] : 'Профиль'}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  hasStaffAccess: boolean;
  isOwner: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onNavigate,
  hasStaffAccess,
  isOwner,
}) => {
  const tabs: Array<{id: AppView; label: string; icon: React.ReactNode}> = [
    {id: 'catalog', label: 'Каталог', icon: <Compass className="h-4 w-4" />},
    {id: 'standings', label: 'Таблицы', icon: <Trophy className="h-4 w-4" />},
    {id: 'cabinet', label: 'Кабинет', icon: <ClipboardList className="h-4 w-4" />},
    isOwner
      ? {id: 'admin', label: 'Портал', icon: <ShieldCheck className="h-4 w-4" />}
      : hasStaffAccess
        ? {id: 'judging', label: 'Судейство', icon: <Gavel className="h-4 w-4" />}
        : {id: 'organizer', label: 'События', icon: <BarChart3 className="h-4 w-4" />},
  ];

  return (
    <div className="pointer-events-none fixed bottom-3 inset-x-0 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6 md:hidden">
      <nav
        aria-label="Мобильная навигация"
        className="pointer-events-auto liquid-glass grid h-14 w-full grid-cols-4 rounded-full border border-white/65 dark:border-white/30 bg-white/70 dark:bg-white/15 px-1.5 backdrop-blur-2xl"
      >
        {tabs.map((tab) => {
          const active = currentView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer rounded-full ${
                active ? 'text-brand font-semibold' : 'text-muted-foreground'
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
