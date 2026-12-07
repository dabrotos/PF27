import {Moon, Sun} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {AnalyticsView} from './components/AnalyticsView';
import {AuthModal} from './components/AuthModal';
import {CabinetView} from './components/CabinetView';
import {CatalogView} from './components/CatalogView';
import {EventDetailView} from './components/EventDetailView';
import {InviteLandingView} from './components/InviteLandingView';
import {JudgingView} from './components/JudgingView';
import {MobileBottomNav, TopBar} from './components/Navigation';
import {OrganizerStudioView} from './components/OrganizerStudioView';
import {OwnerAdminView} from './components/OwnerAdminView';
import {OfflineIndicator, PWAInstallButton} from './components/PWAControls';
import {SetupWizardView, type SetupStatusPayload} from './components/SetupWizardView';
import {StandingsView} from './components/StandingsView';
import {Button} from './components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './components/ui/dialog';
import {useTheme} from './hooks/useTheme';
import {useLanguage} from './i18n/LanguageContext';
import {apiRequest, setAuthToken} from './lib/api';
import type {AppView, AuthUser, UserRolesPayload} from './types';

export default function App() {
  const [view, setView] = useState<AppView>('catalog');
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [organizerStartCreate, setOrganizerStartCreate] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<UserRolesPayload | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<
    'login' | 'register' | 'reset' | 'owner'
  >('login');
  const [showLegalModal, setShowLegalModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const {theme, isDark, setTheme, toggleTheme} = useTheme();
  const {lang, setLang, t} = useLanguage();
  const [setupStatus, setSetupStatus] = useState<SetupStatusPayload | null>(null);
  const [setupChecked, setSetupChecked] = useState(false);

  // Check backend database / installer state & URL routes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsSetup =
      params.get('setup') === '1' || window.location.pathname === '/setup';

    apiRequest<SetupStatusPayload>('/setup/status')
      .then((res) => {
        setSetupStatus(res);
        if (res.setupRequired || wantsSetup) {
          setView('setup');
        }
      })
      .catch(() => {
        // Fallback if backend hasn't finished booting
      })
      .finally(() => {
        setSetupChecked(true);
      });

    const qInvite = params.get('invite');
    if (qInvite) {
      setInviteToken(qInvite);
      setView('invite');
      return;
    }
    const pathMatch = window.location.pathname.match(/^\/invite\/([^/]+)/);
    if (pathMatch) {
      setInviteToken(pathMatch[1]);
      setView('invite');
    }
  }, []);

  const refreshRoles = async () => {
    try {
      const res = await apiRequest<UserRolesPayload & {user: AuthUser}>('/users/me');
      setUser(res.user);
      setRoles({
        globalRoles: res.globalRoles,
        eventRoles: res.eventRoles,
        participationRoles: res.participationRoles,
      });
    } catch {
      // ignore
    }
  };

  const handleAuthenticated = (token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    setUser(nextUser);
    refreshRoles();
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setRoles(null);
    if (view === 'admin' || view === 'analytics') {
      setView('catalog');
    }
  };

  const isOwner = Boolean(
    roles?.globalRoles.some((r) => r.role_code === 'owner'),
  );
  const hasStaffAccess = Boolean(roles && roles.eventRoles.length > 0);

  const openEvent = (id: number) => {
    setSelectedEventId(id);
    setView('event_detail');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openStandings = (id: number) => {
    setSelectedEventId(id);
    setView('standings');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openOrganizer = (id: number) => {
    setOrganizerStartCreate(false);
    setSelectedEventId(id);
    setView('organizer');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openCreateEvent = () => {
    setOrganizerStartCreate(true);
    setView('organizer');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openJudging = (id: number) => {
    setSelectedEventId(id);
    setView('judging');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <div className="relative min-h-screen flex flex-col text-foreground">
      {/* Storm Grey / Matte Black / Safety Orange Mesh Backdrop with 4 blurred orbs */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      >
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: isDark
              ? 'radial-gradient(120% 100% at 15% 0%, #242830 0%, #121316 58%, #181B20 100%)'
              : 'radial-gradient(120% 100% at 15% 0%, #E7EAEE 0%, #D5D9DF 58%, #E2E5E9 100%)',
          }}
        />
        <div
          className={`mesh-orb mesh-orb-1 absolute -top-28 -left-24 h-[30rem] w-[30rem] rounded-full ${
            isDark ? 'bg-[#4B515A]/45' : 'bg-white/80'
          }`}
        />
        <div
          className={`mesh-orb mesh-orb-2 absolute top-12 -right-24 h-[28rem] w-[28rem] rounded-full ${
            isDark ? 'bg-[#FF5F00]/26' : 'bg-[#FF5F00]/22'
          }`}
        />
        <div
          className={`mesh-orb mesh-orb-3 absolute bottom-[-8rem] left-[16%] h-[32rem] w-[32rem] rounded-full ${
            isDark ? 'bg-[#3A4049]/50' : 'bg-[#9CA4B0]/45'
          }`}
        />
        <div
          className={`mesh-orb mesh-orb-1 absolute bottom-[10%] right-[12%] h-[22rem] w-[22rem] rounded-full ${
            isDark ? 'bg-[#FF6E1A]/20' : 'bg-[#FF7A2E]/18'
          }`}
        />
      </div>

      {!setupStatus?.setupRequired && (
        <TopBar
          currentView={view}
          onNavigate={(next) => {
            setOrganizerStartCreate(false);
            setView(next);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
          user={user}
          isOwner={isOwner}
          hasStaffAccess={hasStaffAccess}
          onOpenAuth={() => {
            setAuthModalMode('login');
            setAuthModalOpen(true);
          }}
          theme={theme}
          onToggleTheme={toggleTheme}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      )}

      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-clip px-4 sm:px-6 pt-8 sm:pt-10 pb-24 md:pb-12">
        {!setupChecked && (
          <div className="py-24 text-center text-sm text-muted-foreground">
            {t.loadingApp}
          </div>
        )}

        {setupChecked && view === 'setup' && setupStatus && (
          <SetupWizardView
            status={setupStatus}
            onInstalled={(token, nextUser) => {
              setSetupStatus({
                setupRequired: false,
                driver: 'postgres',
                locked: true,
                hasOwner: true,
              });
              window.history.replaceState({}, '', '/');
              handleAuthenticated(token, nextUser);
              setView('catalog');
            }}
            onBackToPortal={() => {
              window.history.replaceState({}, '', '/');
              setView('catalog');
            }}
          />
        )}

        {setupChecked && !setupStatus?.setupRequired && view === 'catalog' && (
          <CatalogView
            onSelectEvent={openEvent}
            onOpenStandings={openStandings}
            onOpenCabinet={() => setView('cabinet')}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isDark={isDark}
          />
        )}

        {view === 'event_detail' && selectedEventId && (
          <EventDetailView
            eventId={selectedEventId}
            user={user}
            onBack={() => setView('catalog')}
            onOpenStandings={openStandings}
            onOpenOrganizer={openOrganizer}
            onOpenJudging={openJudging}
            onAuthenticated={handleAuthenticated}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
          />
        )}

        {view === 'standings' && (
          <StandingsView initialEventId={selectedEventId} />
        )}

        {view === 'cabinet' && (
          <CabinetView
            user={user}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            onLogout={handleLogout}
            onSelectEvent={openEvent}
            onOpenOrganizer={openOrganizer}
            onCreateEvent={openCreateEvent}
            onOpenJudging={openJudging}
            onUserUpdated={refreshRoles}
          />
        )}

        {view === 'organizer' && (
          <OrganizerStudioView
            user={user}
            initialEventId={selectedEventId}
            initialCreateMode={organizerStartCreate}
            onConsumeCreateMode={() => setOrganizerStartCreate(false)}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            onOpenJudging={openJudging}
            onOpenStandings={openStandings}
          />
        )}

        {view === 'judging' && (
          <JudgingView
            user={user}
            initialEventId={selectedEventId}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            onOpenStandings={openStandings}
          />
        )}

        {view === 'analytics' && (
          <AnalyticsView
            user={user}
            isDark={isDark}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
          />
        )}

        {view === 'admin' && (
          <OwnerAdminView
            user={user}
            isOwner={isOwner}
            onOpenOwnerClaim={() => {
              setAuthModalMode('owner');
              setAuthModalOpen(true);
            }}
          />
        )}

        {view === 'invite' && inviteToken && (
          <InviteLandingView
            token={inviteToken}
            user={user}
            onAuthenticated={handleAuthenticated}
            onOpenAuth={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            onDone={(eventId) => {
              window.history.replaceState({}, '', '/');
              setInviteToken(null);
              openEvent(eventId);
            }}
          />
        )}
      </main>

      <footer className="relative hidden md:block mx-auto w-full max-w-6xl px-4 sm:px-6 pb-8">
        <div className="liquid-glass w-full h-14 flex items-center justify-between gap-3 rounded-full border border-white/65 dark:border-white/30 bg-white/60 dark:bg-white/15 px-4 sm:px-5 text-xs text-muted-foreground backdrop-blur-2xl">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-2 font-bold tracking-tight text-foreground shrink-0">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_adygqdadygqdadyg_d91adb22.png"
                alt="PlaceFest"
                className="h-5 w-5 rounded-full object-cover shrink-0 bg-white"
              />
              PlaceFest
            </span>
          </div>
          <div className="flex items-center gap-2.5 lg:gap-3 shrink-0 whitespace-nowrap">
            <div className="inline-flex items-center rounded-full border border-white/60 dark:border-white/25 bg-white/45 dark:bg-white/10 p-0.5 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`w-9 rounded-full py-1 text-center text-[11px] font-bold transition-colors cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`w-9 rounded-full py-1 text-center text-[11px] font-bold transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                EN
              </button>
            </div>
            <div className="inline-flex items-center rounded-full border border-white/60 dark:border-white/25 bg-white/45 dark:bg-white/10 p-0.5 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex min-w-[74px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Moon className="h-3 w-3 shrink-0" />
                {t.nav.darkShort}
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex min-w-[74px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sun className="h-3 w-3 shrink-0" />
                {t.nav.lightShort}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowLegalModal(true)}
              className="hover:text-foreground transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.footer.legal}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('owner');
                setAuthModalOpen(true);
              }}
              className="hover:text-foreground transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.footer.owner}
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </footer>

      {!setupStatus?.setupRequired && (
        <MobileBottomNav
          currentView={view}
          onNavigate={(next) => {
            setOrganizerStartCreate(false);
            setView(next);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
          hasStaffAccess={hasStaffAccess}
          isOwner={isOwner}
        />
      )}

      <OfflineIndicator />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        initialMode={authModalMode}
      />

      <Dialog open={showLegalModal} onOpenChange={setShowLegalModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">
              {t.footer.legalTitle}
            </DialogTitle>
            <DialogDescription className="pt-2 text-xs leading-relaxed text-muted-foreground">
              {t.footer.legalBody}
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            variant="default"
            className="mt-4 w-full"
            onClick={() => setShowLegalModal(false)}
          >
            {t.footer.close}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
